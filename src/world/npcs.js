const { WORLD_W, WORLD_H } = require('../config/constants');
const { findDeskById } = require('../config/layout-helpers');

function createNpcSystem({
  getObstacles,
  getDesks,
  getPlayers,
  isDeskOccupied,
  pushEvent,
  broadcast,
  getWorldW = () => WORLD_W,
  isTerraceUnlocked = () => false,
}) {
  // ---- Autonomous NPCs ----
  // 1. mqtt Broker (Orange Office Cat, internal id: 'mochi')
  const MOCHI_WAYPOINTS = [
    { x: 200, y: 440, rug: true },    // 0: Lobby rug
    { x: 295, y: 440, rug: false },   // 1: West main intersection
    { x: 295, y: 148, rug: false },   // 2: NW aisle
    { x: 660, y: 148, rug: false },   // 3: North center aisle
    { x: 1045, y: 148, rug: false },  // 4: NE aisle
    { x: 660, y: 440, rug: false },   // 5: Center crossroads
    { x: 1045, y: 440, rug: false },  // 6: East crossroads
    { x: 1270, y: 390, rug: false },  // 7: Breakroom entrance
    { x: 1338, y: 378, rug: true },   // 8: Breakroom lounge rug
    { x: 1245, y: 215, rug: false },  // 9: Near coffee bar
    { x: 295, y: 775, rug: false },   // 10: SW aisle (near arcade)
    { x: 660, y: 795, rug: true },    // 11: South center nap rug
    { x: 1045, y: 775, rug: false },  // 12: SE aisle
    { x: 1045, y: 672, rug: false },  // 13: Meeting room doorway
    { x: 1185, y: 672, rug: false },  // 14: Inside meeting room
    // Terrace waypoints (only traversed when Rooftop Garden Terrace is unlocked!)
    { x: 1556, y: 235, rug: false, terrace: true }, // 15: Breakroom terrace doorway
    { x: 1740, y: 250, rug: false, terrace: true }, // 16: North terrace cedar deck
    { x: 1840, y: 460, rug: true, terrace: true },  // 17: Sunny rooftop garden lawn
    { x: 1740, y: 670, rug: false, terrace: true }, // 18: South terrace deck
    { x: 1556, y: 670, rug: false, terrace: true }, // 19: Meeting room terrace doorway
  ];

  const MOCHI_EDGES = {
    0: [1],
    1: [0, 2, 5, 10],
    2: [1, 3],
    3: [2, 4, 5],
    4: [3, 6],
    5: [1, 3, 6, 11],
    6: [4, 5, 7, 13],
    7: [6, 8, 9],
    8: [7],
    9: [7, 15],
    10: [1, 11],
    11: [5, 10, 12],
    12: [11, 13],
    13: [6, 12, 14],
    14: [13, 19],
    15: [9, 16],
    16: [15, 17],
    17: [16, 18],
    18: [17, 19],
    19: [14, 18],
  };

  function getAllowedNeighbors(nodeIdx) {
    const raw = MOCHI_EDGES[nodeIdx] || [5];
    if (isTerraceUnlocked()) return raw;
    const filtered = raw.filter((n) => !MOCHI_WAYPOINTS[n] || !MOCHI_WAYPOINTS[n].terrace);
    return filtered.length > 0 ? filtered : [5];
  }

  const mochi = {
    id: 'mochi',
    type: 'cat',
    name: 'mqtt Broker',
    x: 660,
    y: 795,
    dir: 'right',
    state: 'nap', // 'walk' | 'nap' | 'run_to_player' | 'purr'
    currentNode: 11,
    targetNode: 11,
    targetPlayerId: null,
    stateUntil: Date.now() + 4500,
    speed: 62
  };

  // 2. Roomba Bot (Smooth Hallway Patrol)
  const ROOMBA_PATH = [
    { x: 295, y: 148 },
    { x: 1045, y: 148 },
    { x: 1045, y: 440 },
    { x: 1270, y: 440 },
    { x: 1045, y: 440 },
    { x: 1045, y: 775 },
    { x: 295, y: 775 },
    { x: 295, y: 440 },
    { x: 660, y: 440 },
    { x: 660, y: 148 },
    { x: 660, y: 440 },
    { x: 295, y: 440 }
  ];

  const roomba = {
    id: 'roomba',
    type: 'roomba',
    name: 'Roomba Bot',
    x: 295,
    y: 148,
    angle: 0,
    pathIdx: 1,
    state: 'patrol',
    speed: 58
  };

  // 3. Coffee Drone (Delivers coffee from breakroom to desks & live coworker treats)
  const COFFEE_BAR_POS = { x: 1248, y: 138 };
  const treatQueue = [];
  const coffeeDrone = {
    id: 'coffee_drone',
    type: 'drone',
    name: 'Coffee Drone',
    x: COFFEE_BAR_POS.x,
    y: COFFEE_BAR_POS.y,
    z: 28,
    dir: 'down',
    state: 'brewing', // 'brewing' | 'pickup_treat' | 'delivering' | 'delivering_treat' | 'dropping' | 'returning'
    carryingCoffee: false,
    targetDeskId: 0,
    targetDeskLabel: '',
    activeTreat: null,
    targetX: COFFEE_BAR_POS.x,
    targetY: COFFEE_BAR_POS.y,
    stateUntil: Date.now() + 3500,
    speed: 135
  };

  function startNextTreatOrReturn(now) {
    if (treatQueue.length > 0) {
      const next = treatQueue.shift();
      coffeeDrone.activeTreat = next;
      const distBar = Math.hypot(coffeeDrone.x - COFFEE_BAR_POS.x, coffeeDrone.y - COFFEE_BAR_POS.y);
      if (distBar < 24) {
        const target = getPlayers().get(next.toUsername);
        coffeeDrone.carryingCoffee = true;
        coffeeDrone.state = 'delivering_treat';
        coffeeDrone.targetX = target ? target.x : next.fallbackX || 660;
        coffeeDrone.targetY = target ? target.y : next.fallbackY || 440;
      } else {
        coffeeDrone.carryingCoffee = false;
        coffeeDrone.state = 'pickup_treat';
        coffeeDrone.targetX = COFFEE_BAR_POS.x;
        coffeeDrone.targetY = COFFEE_BAR_POS.y;
      }
      return true;
    }
    coffeeDrone.activeTreat = null;
    coffeeDrone.carryingCoffee = false;
    coffeeDrone.targetX = COFFEE_BAR_POS.x;
    coffeeDrone.targetY = COFFEE_BAR_POS.y;
    coffeeDrone.state = 'returning';
    return false;
  }

  function dispatchCoffeeTreat({ fromUsername, fromName, toUsername, toName, fallbackX = 660, fallbackY = 440 }) {
    const entry = { fromUsername, fromName, toUsername, toName, fallbackX, fallbackY };
    // If drone is already actively serving a paid treat, queue cleanly
    if (coffeeDrone.activeTreat && (coffeeDrone.state === 'pickup_treat' || coffeeDrone.state === 'delivering_treat')) {
      treatQueue.push(entry);
      return;
    }
    // Otherwise preempt ambient desk flight immediately
    coffeeDrone.activeTreat = entry;
    const distBar = Math.hypot(coffeeDrone.x - COFFEE_BAR_POS.x, coffeeDrone.y - COFFEE_BAR_POS.y);
    if (distBar < 28) {
      const target = getPlayers().get(toUsername);
      coffeeDrone.carryingCoffee = true;
      coffeeDrone.state = 'delivering_treat';
      coffeeDrone.targetX = target ? target.x : fallbackX;
      coffeeDrone.targetY = target ? target.y : fallbackY;
    } else {
      coffeeDrone.carryingCoffee = false;
      coffeeDrone.state = 'pickup_treat';
      coffeeDrone.targetX = COFFEE_BAR_POS.x;
      coffeeDrone.targetY = COFFEE_BAR_POS.y;
    }
  }

  function hitsObstacle(x, y, radius = 10) {
    const worldW = getWorldW();
    if (x < 34 || x > worldW - 34 || y < 102 || y > WORLD_H - 34) return true;
    for (const r of getObstacles()) {
      if (
        x + radius > r.x &&
        x - radius < r.x + r.w &&
        y + radius > r.y &&
        y - radius < r.y + r.h
      ) {
        return true;
      }
    }
    return false;
  }

  function nearestMochiNode(x, y) {
    let best = 0;
    let bestDist = Infinity;
    const allowTerrace = isTerraceUnlocked();
    for (let i = 0; i < MOCHI_WAYPOINTS.length; i++) {
      if (!allowTerrace && MOCHI_WAYPOINTS[i].terrace) continue;
      const dx = MOCHI_WAYPOINTS[i].x - x;
      const dy = MOCHI_WAYPOINTS[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  function updateMochi(dt, now) {
    // If terrace was locked again (e.g. after DB restore), pull cat safely back inside
    if (!isTerraceUnlocked() && mochi.x > WORLD_W - 40) {
      mochi.x = 660;
      mochi.y = 795;
      mochi.currentNode = 11;
      mochi.targetNode = 11;
      mochi.state = 'nap';
      mochi.stateUntil = now + 4000;
      return;
    }

    if (mochi.state === 'run_to_player') {
      const target = getPlayers().get(mochi.targetPlayerId);
      if (!target) {
        mochi.state = 'walk';
        mochi.currentNode = nearestMochiNode(mochi.x, mochi.y);
        mochi.targetNode = mochi.currentNode;
        return;
      }

      const dx = target.x - mochi.x;
      const dy = target.y - mochi.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 34) {
        mochi.state = 'purr';
        mochi.stateUntil = now + 4200;
        mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
        pushEvent('pet', `${target.name} petted mqtt Broker!`, { x: mochi.x, y: mochi.y });
        return;
      }

      const step = 148 * dt;
      const vx = (dx / dist) * Math.min(step, dist);
      const vy = (dy / dist) * Math.min(step, dist);

      let moved = false;
      if (!hitsObstacle(mochi.x + vx, mochi.y, 10)) {
        mochi.x += vx;
        moved = true;
      }
      if (!hitsObstacle(mochi.x, mochi.y + vy, 10)) {
        mochi.y += vy;
        moved = true;
      }
      if (!moved) {
        const nudgeX = dx >= 0 ? step : -step;
        const nudgeY = dy >= 0 ? step : -step;
        if (!hitsObstacle(mochi.x, mochi.y + nudgeY, 10)) mochi.y += nudgeY;
        else if (!hitsObstacle(mochi.x, mochi.y - nudgeY, 10)) mochi.y -= nudgeY;
        else if (!hitsObstacle(mochi.x + nudgeX, mochi.y, 10)) mochi.x += nudgeX;
        else if (!hitsObstacle(mochi.x - nudgeX, mochi.y, 10)) mochi.x -= nudgeX;
      }

      mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
      return;
    }

    if (mochi.state === 'purr') {
      if (now >= mochi.stateUntil) {
        mochi.state = 'walk';
        mochi.targetPlayerId = null;
        mochi.currentNode = nearestMochiNode(mochi.x, mochi.y);
        const neighbors = getAllowedNeighbors(mochi.currentNode);
        mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
      }
      return;
    }

    if (mochi.state === 'nap') {
      if (now >= mochi.stateUntil) {
        mochi.state = 'walk';
        const neighbors = getAllowedNeighbors(mochi.currentNode);
        mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
      }
      return;
    }

    const wp = MOCHI_WAYPOINTS[mochi.targetNode] || MOCHI_WAYPOINTS[5];
    const dx = wp.x - mochi.x;
    const dy = wp.y - mochi.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 6) {
      mochi.x = wp.x;
      mochi.y = wp.y;
      mochi.currentNode = mochi.targetNode;

      if (wp.rug && Math.random() < 0.72) {
        mochi.state = 'nap';
        mochi.stateUntil = now + 7000 + Math.random() * 8000;
        return;
      }

      const neighbors = getAllowedNeighbors(mochi.currentNode);
      mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
      return;
    }

    const step = mochi.speed * dt;
    mochi.x += (dx / dist) * Math.min(step, dist);
    mochi.y += (dy / dist) * Math.min(step, dist);
    mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
  }

  function updateRoomba(dt) {
    const wp = ROOMBA_PATH[roomba.pathIdx];
    const dx = wp.x - roomba.x;
    const dy = wp.y - roomba.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 5) {
      roomba.x = wp.x;
      roomba.y = wp.y;
      roomba.pathIdx = (roomba.pathIdx + 1) % ROOMBA_PATH.length;
      return;
    }

    const step = roomba.speed * dt;
    roomba.x += (dx / dist) * Math.min(step, dist);
    roomba.y += (dy / dist) * Math.min(step, dist);
    roomba.angle = Math.atan2(dy, dx);
  }

  function pickCoffeeDesk() {
    const desks = getDesks();
    if (!desks || desks.length === 0) {
      return { id: -1, centerX: 660, centerY: 440, label: '' };
    }
    const occupiedDesks = [];
    for (const p of getPlayers().values()) {
      if (p.state === 'working' && Number.isInteger(p.deskId) && p.deskId >= 0) {
        const found = findDeskById(p.deskId, desks);
        if (found) occupiedDesks.push(found);
      }
    }
    if (occupiedDesks.length > 0 && Math.random() < 0.8) {
      return occupiedDesks[Math.floor(Math.random() * occupiedDesks.length)];
    }
    return desks[Math.floor(Math.random() * desks.length)];
  }

  function updateCoffeeDrone(dt, now) {
    if (coffeeDrone.state === 'brewing') {
      coffeeDrone.z = 22 + Math.sin(now * 0.006) * 3;
      if (treatQueue.length > 0) {
        startNextTreatOrReturn(now);
        return;
      }
      if (now >= coffeeDrone.stateUntil) {
        const desk = pickCoffeeDesk();
        coffeeDrone.targetDeskId = desk.id;
        coffeeDrone.targetDeskLabel = desk.label || '';
        coffeeDrone.targetX = desk.centerX;
        coffeeDrone.targetY = desk.centerY;
        coffeeDrone.carryingCoffee = true;
        coffeeDrone.state = 'delivering';
      }
      return;
    }

    if (coffeeDrone.state === 'dropping') {
      coffeeDrone.z = 16 + Math.sin(now * 0.01) * 2;
      if (now >= coffeeDrone.stateUntil) {
        startNextTreatOrReturn(now);
      }
      return;
    }

    // Live-track recipient while delivering a paid coffee treat!
    if (coffeeDrone.state === 'delivering_treat' && coffeeDrone.activeTreat) {
      const target = getPlayers().get(coffeeDrone.activeTreat.toUsername);
      if (target) {
        coffeeDrone.targetX = target.x;
        coffeeDrone.targetY = target.y;
      }
    }

    const dx = coffeeDrone.targetX - coffeeDrone.x;
    const dy = coffeeDrone.targetY - coffeeDrone.y;
    const dist = Math.hypot(dx, dy);
    coffeeDrone.z = 32 + Math.sin(now * 0.008) * 3;

    const arriveRadius = coffeeDrone.state === 'delivering_treat' ? 14 : 6;
    if (dist < arriveRadius) {
      coffeeDrone.x = coffeeDrone.targetX;
      coffeeDrone.y = coffeeDrone.targetY;

      if (coffeeDrone.state === 'pickup_treat' && coffeeDrone.activeTreat) {
        const target = getPlayers().get(coffeeDrone.activeTreat.toUsername);
        coffeeDrone.carryingCoffee = true;
        coffeeDrone.state = 'delivering_treat';
        coffeeDrone.targetX = target ? target.x : coffeeDrone.activeTreat.fallbackX || 660;
        coffeeDrone.targetY = target ? target.y : coffeeDrone.activeTreat.fallbackY || 440;
        return;
      }

      if (coffeeDrone.state === 'delivering_treat' && coffeeDrone.activeTreat) {
        const tr = coffeeDrone.activeTreat;
        coffeeDrone.activeTreat = null;
        coffeeDrone.state = 'dropping';
        coffeeDrone.stateUntil = now + 2200;
        const recipient = getPlayers().get(tr.toUsername);
        if (recipient) {
          recipient.emote = { type: 'coffee', expiresAt: now + 5000 };
        }
        pushEvent('coffee_delivery', `${tr.fromName} treated ${tr.toName} to coffee via Drone!`, {
          x: coffeeDrone.x,
          y: coffeeDrone.y,
          isTreat: true,
          fromName: tr.fromName,
          toName: tr.toName,
        });
        return;
      }

      if (coffeeDrone.state === 'delivering') {
        coffeeDrone.state = 'dropping';
        coffeeDrone.stateUntil = now + 2200;
        const destLabel = coffeeDrone.targetDeskLabel
          ? `${coffeeDrone.targetDeskLabel}'s desk`
          : coffeeDrone.targetDeskId >= 0
            ? `Desk #${coffeeDrone.targetDeskId + 1}`
            : 'the workspace';
        pushEvent('coffee_delivery', `Coffee Drone delivered fresh espresso to ${destLabel}!`, {
          x: coffeeDrone.x,
          y: coffeeDrone.y
        });
      } else {
        if (treatQueue.length > 0) {
          startNextTreatOrReturn(now);
        } else {
          coffeeDrone.state = 'brewing';
          coffeeDrone.stateUntil = now + 5000 + Math.random() * 4000;
        }
      }
      return;
    }

    const speed = coffeeDrone.state === 'delivering_treat' || coffeeDrone.state === 'pickup_treat'
      ? 210
      : coffeeDrone.speed;
    const step = speed * dt;
    coffeeDrone.x += (dx / dist) * Math.min(step, dist);
    coffeeDrone.y += (dy / dist) * Math.min(step, dist);
    coffeeDrone.dir = dx >= 0 ? 'right' : 'left';
  }

  return {
    mochi,
    roomba,
    coffeeDrone,
    COFFEE_BAR_POS,
    dispatchCoffeeTreat,
    hitsObstacle,
    nearestMochiNode,
    updateMochi,
    updateRoomba,
    pickCoffeeDesk,
    updateCoffeeDrone,
  };
}

module.exports = { createNpcSystem };
