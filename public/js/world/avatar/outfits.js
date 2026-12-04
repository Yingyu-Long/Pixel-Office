import { shadeColor } from "../physics.js";

// Procedural 16-bit torso outfit renderer (37 styles).
function drawOutfit(
  px,
  outfitStyle,
  dir,
  torsoY,
  shirt,
  shirtDark,
  shirtLight,
  time,
) {
  const isSide = dir === "left" || dir === "right";
  const tx = isSide ? -4 : -5;
  const tw = isSide ? 8 : 10;

  if (outfitStyle === "astronaut") {
    if (dir === "left") px(3.2, torsoY + 0.4, 2.4, 4.8, "#cbd5e1");
    else if (dir === "right") px(-5.6, torsoY + 0.4, 2.4, 4.8, "#cbd5e1");
    px(tx, torsoY, tw, 6, "#eef2f7");
    px(tx, torsoY + 4.4, tw, 1.6, "#cbd5e1");
    px(tx + 1, torsoY - 0.6, tw - 2, 1.2, "#f5b942");
    px(tx, torsoY + 4.2, tw, 1, shirt);
    if (dir === "down") {
      px(-2.4, torsoY + 1.2, 4.8, 2.6, "#334155");
      px(-1.6, torsoY + 1.8, 1.2, 1.2, "#38bdf8");
      px(0, torsoY + 1.8, 1, 1.2, "#4ade80");
      px(1.2, torsoY + 1.8, 0.8, 1.2, "#fb7185");
    } else if (dir === "up") {
      px(-3.5, torsoY + 0.8, 7, 4.4, "#cbd5e1");
      px(-2.6, torsoY + 1.4, 5.2, 2.6, "#94a3b8");
      px(-1.8, torsoY + 2, 3.6, 1, shirt);
    } else {
      px(dir === "right" ? 1.2 : -2.6, torsoY + 1.4, 1.6, 2.2, "#334155");
      px(dir === "right" ? 1.5 : -2.3, torsoY + 1.8, 1, 1, "#38bdf8");
    }
  } else if (outfitStyle === "cyber_jacket") {
    px(tx, torsoY, tw, 6, "#1e2436");
    px(tx, torsoY + 4.5, tw, 1.5, "#131724");
    px(tx + 0.5, torsoY - 0.5, tw - 1, 1.3, "#22d3ee");
    px(tx, torsoY + 1, tw, 0.9, shirt);
    if (dir === "down") {
      px(-0.6, torsoY + 0.8, 1.2, 4.8, "#22d3ee");
      px(-4.2, torsoY + 2.4, 2.4, 1, "#f472b6");
      px(1.8, torsoY + 2.4, 2.4, 1, "#f472b6");
    } else if (dir === "up") {
      px(-2.4, torsoY + 1.8, 4.8, 1, "#22d3ee");
      px(-1.4, torsoY + 3.1, 2.8, 1, "#f472b6");
    } else {
      px(dir === "right" ? 1.2 : -3.2, torsoY + 2.2, 2, 1.2, "#f472b6");
      px(tx, torsoY + 4, tw, 0.8, "#22d3ee");
    }
  } else if (outfitStyle === "hoodie") {
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.5, tw, 1.5, shirtDark);
    if (dir === "down") {
      px(-3.6, torsoY - 0.5, 7.2, 1.5, shirtDark);
      px(-2.4, torsoY, 4.8, 1.1, shirtLight);
      px(-1.6, torsoY + 1, 0.8, 2.3, "#f8fafc");
      px(0.8, torsoY + 1, 0.8, 2.3, "#f8fafc");
      px(-3.2, torsoY + 3.3, 6.4, 1.9, shirtDark);
      px(-2.6, torsoY + 3.7, 5.2, 1.1, shirt);
    } else if (dir === "up") {
      px(-3.8, torsoY - 0.4, 7.6, 2.8, shirtDark);
      px(-3, torsoY + 0.1, 6, 1.8, shirtLight);
    } else {
      px(dir === "right" ? -4.2 : 1.2, torsoY - 0.4, 3, 2, shirtDark);
      px(dir === "right" ? 1 : -3.5, torsoY + 3.4, 2.5, 1.6, shirtDark);
    }
  } else if (outfitStyle === "shirt") {
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.6, tw, 1.4, shirtDark);
    if (dir === "down") {
      px(-3.4, torsoY - 0.3, 2.4, 1.4, "#f8fafc");
      px(1, torsoY - 0.3, 2.4, 1.4, "#f8fafc");
      px(-0.8, torsoY + 0.6, 1.6, 4.2, "#1e293b");
      px(-0.6, torsoY + 1.6, 1.2, 0.8, "#38bdf8");
      px(1.8, torsoY + 2.5, 1.8, 1.5, "#f8fafc");
    } else if (dir === "up") {
      px(-3.5, torsoY - 0.3, 7, 1.2, "#f8fafc");
      px(-4, torsoY + 1.8, 8, 0.8, shirtDark);
    } else {
      px(tx + 1, torsoY - 0.3, tw - 2, 1.1, "#f8fafc");
      px(dir === "right" ? 1.5 : -2.6, torsoY + 1, 1.1, 3.6, "#1e293b");
    }
  } else if (outfitStyle === "sweater") {
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 1.4, tw, 1.2, "#f7f0e6");
    px(tx, torsoY + 3.2, tw, 1.1, shirtDark);
    px(tx, torsoY + 4.8, tw, 1.2, "#f7f0e6");
    px(tx + 1.5, torsoY - 0.3, tw - 3, 1.1, shirtDark);
  } else if (outfitStyle === "blazer") {
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.7, tw, 1.3, shirtDark);
    if (dir === "down") {
      px(-1.8, torsoY, 3.6, 3.6, "#f8fafc");
      px(-3.2, torsoY + 0.2, 1.6, 3.4, shirtDark);
      px(1.6, torsoY + 0.2, 1.6, 3.4, shirtDark);
      px(2.1, torsoY + 2.2, 1.6, 1.1, "#fde68a");
      px(-0.5, torsoY + 4, 1, 1, "#1e293b");
    } else if (dir === "up") {
      px(-4.4, torsoY + 0.2, 8.8, 1, shirtDark);
      px(-0.4, torsoY + 3.6, 0.8, 2.2, shirtDark);
    } else {
      px(dir === "right" ? 1.6 : -3.4, torsoY + 0.3, 1.8, 3, shirtDark);
      px(dir === "right" ? 0.6 : -2.2, torsoY + 2.2, 1.4, 1, "#fde68a");
    }
  } else if (outfitStyle === "overalls") {
    const denim = "#3b5998";
    const denimDark = "#294073";
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 3.2, tw, 2.8, denim);
    px(tx, torsoY + 4.8, tw, 1.2, denimDark);
    if (dir === "down") {
      px(-3.2, torsoY + 1.2, 6.4, 2.4, denim);
      px(-3.2, torsoY, 1.5, 1.8, denim);
      px(1.7, torsoY, 1.5, 1.8, denim);
      px(-3.1, torsoY + 1.2, 1.3, 1.1, "#f5b942");
      px(1.8, torsoY + 1.2, 1.3, 1.1, "#f5b942");
      px(-1.6, torsoY + 2.3, 3.2, 1.6, denimDark);
    } else if (dir === "up") {
      px(-3.2, torsoY, 1.5, 3.4, denim);
      px(1.7, torsoY, 1.5, 3.4, denim);
      px(-2, torsoY + 1.4, 4, 1.2, denimDark);
    } else {
      px(-1.4, torsoY, 2.8, 3.4, denim);
      px(-0.7, torsoY + 1.2, 1.4, 1.1, "#f5b942");
    }
  } else if (outfitStyle === "cardigan") {
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.7, tw, 1.3, shirtDark);
    if (dir === "down") {
      px(-1.9, torsoY, 3.8, 5.6, "#f8f4ec");
      px(-3.4, torsoY, 1.6, 5.8, shirtDark);
      px(1.8, torsoY, 1.6, 5.8, shirtDark);
      px(-4.8, torsoY + 3.4, 1.6, 1.2, shirtLight);
      px(3.2, torsoY + 3.4, 1.6, 1.2, shirtLight);
    } else if (dir === "up") {
      px(-5, torsoY + 0.5, 10, 1.2, shirtLight);
      px(-5, torsoY + 4.8, 10, 1.2, shirtDark);
    } else {
      px(dir === "right" ? 2 : -4, torsoY, 2, 5.4, "#f8f4ec");
      px(dir === "right" ? 0.5 : -2.2, torsoY, 1.6, 5.8, shirtDark);
    }
  } else if (outfitStyle === "flannel") {
    // Checkered plaid flannel worn open over crisp white tee
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 1.6, tw, 1, shirtDark);
    px(tx, torsoY + 4.1, tw, 1, "#1e2430");
    px(tx + 1.4, torsoY, 1.2, 6, shirtDark);
    px(tx + tw - 2.6, torsoY, 1.2, 6, shirtDark);
    px(tx + 1.4, torsoY + 1.6, 1.2, 1, "#1e2430");
    px(tx + tw - 2.6, torsoY + 4.1, 1.2, 1, shirtLight);
    if (dir === "down") {
      px(-1.6, torsoY, 3.2, 5.8, "#f8fafc");
      px(-2.2, torsoY, 0.8, 5.8, "#1e2430");
      px(1.4, torsoY, 0.8, 5.8, "#1e2430");
    } else if (dir === "up") {
      px(-0.6, torsoY, 1.2, 6, "#1e2430");
    } else {
      px(dir === "right" ? 2.4 : -4, torsoY, 1.6, 5.6, "#f8fafc");
    }
  } else if (outfitStyle === "apron") {
    // Forest-green cafe barista apron over shirt with pocket & order pad
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.6, tw, 1.4, shirtDark);
    if (dir === "down") {
      px(-3.4, torsoY + 1.2, 6.8, 4.8, "#1f6f4a");
      px(-2.6, torsoY, 1.1, 1.6, "#165236");
      px(1.5, torsoY, 1.1, 1.6, "#165236");
      px(-3.4, torsoY + 4.8, 6.8, 1.2, "#165236");
      // Order pad & pocket
      px(-2.2, torsoY + 3, 4.4, 1.7, "#165236");
      px(0.5, torsoY + 2.2, 1.7, 1.6, "#fef3c7");
      px(0.8, torsoY + 1.8, 0.5, 1.2, "#1e293b");
    } else if (dir === "up") {
      px(-4.5, torsoY + 3.2, 9, 1, "#1f6f4a");
      px(-1.4, torsoY + 3, 2.8, 1.8, "#165236");
      px(-1.8, torsoY + 4.4, 1, 1.5, "#1f6f4a");
      px(0.8, torsoY + 4.4, 1, 1.5, "#1f6f4a");
    } else {
      px(dir === "right" ? 0.5 : -3.8, torsoY + 1.2, 3.3, 4.8, "#1f6f4a");
      px(tx, torsoY + 3.3, tw, 1, "#165236");
    }
  } else if (outfitStyle === "vest") {
    // Preppy knit diamond-pattern sweater vest over collared white shirt
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.7, tw, 1.3, shirtDark);
    if (dir === "down") {
      px(-2.6, torsoY - 0.3, 5.2, 1.6, "#f8fafc");
      px(-1.3, torsoY + 0.6, 2.6, 1.1, "#f8fafc");
      // Argyle diamond pattern
      px(-2.8, torsoY + 2.4, 1.6, 1.4, "#f5efe6");
      px(1.2, torsoY + 2.4, 1.6, 1.4, "#f5efe6");
      px(-0.8, torsoY + 2, 1.6, 2, shirtDark);
      px(-0.4, torsoY + 2.6, 0.8, 0.8, "#f5b942");
    } else if (dir === "up") {
      px(-3.2, torsoY - 0.3, 6.4, 1.1, "#f8fafc");
      px(-2, torsoY + 2.2, 4, 1.4, shirtDark);
    } else {
      px(tx + 1, torsoY - 0.3, tw - 2, 1.1, "#f8fafc");
      px(-1.2, torsoY + 2.3, 2.4, 1.4, "#f5efe6");
    }
  } else if (outfitStyle === "windbreaker") {
    // Two-tone zip shell jacket with contrast shoulder panels
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY, tw, 2.1, "#1e293b");
    px(tx, torsoY + 2.1, tw, 0.8, "#e2e8f0");
    px(tx, torsoY + 4.8, tw, 1.2, shirtDark);
    if (dir === "down") {
      px(-0.5, torsoY, 1, 5.8, "#f8fafc");
      px(-4, torsoY + 3.4, 2.2, 1, shirtLight);
      px(1.8, torsoY + 3.4, 2.2, 1, shirtLight);
    } else if (dir === "up") {
      px(-3.5, torsoY + 0.6, 7, 0.9, "#38bdf8");
    }
  } else if (outfitStyle === "chef") {
    // Double-breasted white chef coat with twin button rows & crimson neckerchief
    px(tx, torsoY, tw, 6, "#f8fafc");
    px(tx, torsoY + 4.7, tw, 1.3, "#cbd5e1");
    if (dir === "down") {
      px(-2.2, torsoY - 0.3, 4.4, 1.3, "#dc2626");
      px(-0.8, torsoY + 0.8, 1.6, 1.1, "#ef4444");
      // Twin button columns
      px(-2.1, torsoY + 2.1, 0.9, 0.9, "#1e293b");
      px(1.2, torsoY + 2.1, 0.9, 0.9, "#1e293b");
      px(-2.1, torsoY + 3.6, 0.9, 0.9, "#1e293b");
      px(1.2, torsoY + 3.6, 0.9, 0.9, "#1e293b");
      px(0, torsoY + 1.4, 0.8, 4.4, "#e2e8f0");
    } else if (dir === "up") {
      px(-2.6, torsoY - 0.3, 5.2, 1.1, "#dc2626");
    } else {
      px(tx + 1, torsoY - 0.3, tw - 2, 1.1, "#dc2626");
      px(dir === "right" ? 1.5 : -2.5, torsoY + 2.2, 1, 1, "#1e293b");
      px(dir === "right" ? 1.5 : -2.5, torsoY + 3.8, 1, 1, "#1e293b");
    }
  } else if (outfitStyle === "tracksuit") {
    // Athletic zip jacket with stand collar & crisp white racing stripes
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.8, tw, 1.2, "#ffffff");
    px(tx + 1, torsoY - 0.5, tw - 2, 1.2, shirtDark);
    px(tx, torsoY + 0.8, tw, 0.9, "#ffffff");
    if (dir === "down") {
      px(-0.5, torsoY + 0.2, 1, 5.6, "#ffffff");
      px(-4.4, torsoY + 2.4, 2, 1.2, shirtLight);
      px(2.4, torsoY + 2.4, 2, 1.2, shirtLight);
    } else if (dir === "up") {
      px(-3.6, torsoY + 2.2, 7.2, 0.9, "#ffffff");
    } else {
      px(-0.6, torsoY + 0.6, 1.2, 4.6, "#ffffff");
    }
  } else if (outfitStyle === "denim") {
    // Indigo jean jacket with pocket flaps & metallic buttons
    px(tx, torsoY, tw, 6, "#3b5998");
    px(tx, torsoY + 4.7, tw, 1.3, "#294073");
    if (dir === "down") {
      px(-1.4, torsoY, 2.8, 5.6, shirt);
      px(-4.5, torsoY + 1.6, 2.6, 1.8, "#294073");
      px(1.9, torsoY + 1.6, 2.6, 1.8, "#294073");
      px(-3.6, torsoY + 2, 0.9, 0.8, "#cbd5e1");
      px(2.7, torsoY + 2, 0.9, 0.8, "#cbd5e1");
      px(-1.9, torsoY + 1.2, 0.8, 0.8, "#e2e8f0");
      px(-1.9, torsoY + 3.3, 0.8, 0.8, "#e2e8f0");
    } else if (dir === "up") {
      px(-4.2, torsoY + 1.4, 8.4, 0.8, "#294073");
      px(-2.6, torsoY + 1.4, 0.9, 4, "#294073");
      px(1.7, torsoY + 1.4, 0.9, 4, "#294073");
    } else {
      px(-1.6, torsoY + 1.8, 3.2, 1.6, "#294073");
      px(-0.4, torsoY + 2.1, 0.9, 0.8, "#cbd5e1");
    }
  } else if (outfitStyle === "labcoat") {
    // Clean white researcher coat worn open over colored shirt with pocket pens
    px(tx, torsoY, tw, 6, "#f8fafc");
    px(tx, torsoY + 4.8, tw, 1.2, "#cbd5e1");
    if (dir === "down") {
      px(-2, torsoY, 4, 5.6, shirt);
      px(-3.2, torsoY + 0.2, 1.4, 3.2, "#e2e8f0");
      px(1.8, torsoY + 0.2, 1.4, 3.2, "#e2e8f0");
      // Pocket pens
      px(2.2, torsoY + 2.4, 2, 1.4, "#cbd5e1");
      px(2.4, torsoY + 1.7, 0.6, 1.2, "#38bdf8");
      px(3.3, torsoY + 1.7, 0.6, 1.2, "#ef4444");
    } else if (dir === "up") {
      px(-4, torsoY + 3.2, 8, 0.9, "#cbd5e1");
    } else {
      px(dir === "right" ? 2.2 : -3.8, torsoY, 1.6, 5.6, shirt);
      px(dir === "right" ? -0.5 : -1.4, torsoY + 2.2, 1.8, 1.4, "#cbd5e1");
    }
  } else if (outfitStyle === "pajamas") {
    // Cozy midnight sleepwear patterned with tiny golden pixel stars
    px(tx, torsoY, tw, 6, "#1e2952");
    px(tx, torsoY + 4.7, tw, 1.3, "#141c3a");
    px(tx + 1, torsoY - 0.2, tw - 2, 1, "#93c5fd");
    // Twinkling golden stars
    px(tx + 1.2, torsoY + 1.5, 1.1, 1.1, "#fde047");
    px(tx + tw - 2.6, torsoY + 2.8, 1.1, 1.1, "#fef08a");
    px(tx + 3.5, torsoY + 3.9, 1, 1, "#fde047");
    if (dir === "down") {
      px(-0.5, torsoY + 0.6, 1, 4.8, "#93c5fd");
    }
  } else if (outfitStyle === "trench") {
    // Warm khaki double-breasted detective trench coat with waist belt
    px(tx, torsoY, tw, 6, "#c6a477");
    px(tx, torsoY + 4.8, tw, 1.2, "#a68459");
    px(tx, torsoY + 3.5, tw, 1.1, "#5c3d28"); // Belt
    if (dir === "down") {
      px(-1.6, torsoY, 3.2, 2, "#f8fafc");
      px(-3.4, torsoY + 0.2, 2, 2.8, "#a68459");
      px(1.4, torsoY + 0.2, 2, 2.8, "#a68459");
      px(-1, torsoY + 3.4, 2, 1.3, "#f5b942"); // Brass buckle
      px(-2, torsoY + 2.1, 0.8, 0.8, "#473c33");
      px(1.2, torsoY + 2.1, 0.8, 0.8, "#473c33");
    } else if (dir === "up") {
      px(-4.4, torsoY + 0.5, 8.8, 1.8, "#a68459"); // Storm flap
    } else {
      px(dir === "right" ? 1.4 : -3.4, torsoY + 0.3, 2, 2.4, "#a68459");
      px(dir === "right" ? 1.2 : -2.6, torsoY + 3.4, 1.5, 1.2, "#f5b942");
    }
  } else if (outfitStyle === "varsity") {
    // Classic letterman jacket with striped collar/waist and chest patch
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 4.7, tw, 1.3, "#f5efe6");
    px(tx, torsoY + 5.1, tw, 0.5, shirtDark);
    px(tx + 1, torsoY - 0.3, tw - 2, 1.1, "#f5efe6");
    if (dir === "down") {
      px(-0.5, torsoY + 0.8, 1, 4.2, "#f5efe6");
      // Letterman chest patch
      px(1.5, torsoY + 1.4, 2.3, 2.3, "#f5efe6");
      px(2, torsoY + 1.9, 1.3, 1.3, "#f5b942");
    } else if (dir === "up") {
      px(-2.6, torsoY + 1.6, 5.2, 2, "#f5efe6");
    }
  } else if (outfitStyle === "dino_onesie") {
    // Mint-green dinosaur kigurumi with pale yellow belly & tiny back spines
    px(tx, torsoY, tw, 6, "#4ade80");
    px(tx, torsoY + 4.6, tw, 1.4, "#22c55e");
    if (dir === "down") {
      px(-3.2, torsoY + 1, 6.4, 4.4, "#fef08a");
      px(-2.4, torsoY + 2.2, 4.8, 0.7, "#fde047");
      px(-2.4, torsoY + 3.8, 4.8, 0.7, "#fde047");
    } else if (dir === "up") {
      // Cute dorsal spine plates down the back
      px(-1.1, torsoY + 0.4, 2.2, 1.3, "#fef08a");
      px(-1.1, torsoY + 2.3, 2.2, 1.3, "#fef08a");
      px(-1.1, torsoY + 4.2, 2.2, 1.3, "#fef08a");
    } else {
      // Side profile belly + protruding back spines
      const spineX = dir === "right" ? -5.5 : 3.9;
      px(spineX, torsoY + 0.8, 1.6, 1.3, "#fef08a");
      px(spineX, torsoY + 2.8, 1.6, 1.3, "#fef08a");
      px(dir === "right" ? 1.8 : -3.8, torsoY + 1.2, 2, 4, "#fef08a");
    }
  } else if (outfitStyle === "panda_onesie") {
    // Plush black-and-white panda romper
    px(tx, torsoY, tw, 6, "#f8fafc");
    px(tx, torsoY, tw, 1.9, "#1e222a");
    px(tx, torsoY + 4.8, tw, 1.2, "#cbd5e1");
    if (dir === "up") {
      // Cute little round panda tail nub
      px(-1.3, torsoY + 4.2, 2.6, 1.8, "#1e222a");
    } else if (dir === "left" || dir === "right") {
      px(dir === "right" ? -5.1 : 3.7, torsoY + 4.1, 1.5, 1.6, "#1e222a");
    }
  } else if (outfitStyle === "kimono") {
    // Wrapped festival robe cinched with a golden pixel obi sash
    px(tx, torsoY, tw, 6, shirt);
    px(tx, torsoY + 3.2, tw, 1.8, "#f5b942"); // Golden obi sash
    px(tx, torsoY + 3.8, tw, 0.7, "#dc2626"); // Obijime cord
    if (dir === "down") {
      // Classic Y-shaped folded kimono collar
      px(-2.4, torsoY, 4.8, 1.3, "#f8fafc");
      px(-3, torsoY + 0.4, 2.6, 2.2, shirtLight);
      px(0.2, torsoY + 0.8, 2.6, 2, shirtDark);
    } else if (dir === "up") {
      // Sculpted obi bow knot on back
      px(-3, torsoY + 2.6, 6, 2.6, "#f5b942");
      px(-1, torsoY + 3, 2, 1.8, "#dc2626");
    } else {
      px(dir === "right" ? -5 : 3.5, torsoY + 2.8, 1.6, 2.4, "#f5b942");
    }
  } else if (outfitStyle === "tuxedo") {
    // Sharp black evening tuxedo with white dress front & red bow tie
    px(tx, torsoY, tw, 6, "#171a21");
    px(tx, torsoY + 4.8, tw, 1.2, "#0d0f14");
    if (dir === "down") {
      px(-2, torsoY, 4, 4.2, "#f8fafc");
      px(-3.3, torsoY + 0.3, 1.5, 3.6, "#2c3342");
      px(1.8, torsoY + 0.3, 1.5, 3.6, "#2c3342");
      // Crisp red bow tie
      px(-1.7, torsoY + 0.6, 1.3, 1.3, "#ef4444");
      px(0.4, torsoY + 0.6, 1.3, 1.3, "#ef4444");
      px(-0.5, torsoY + 0.8, 1, 0.9, "#b91c1c");
      px(-0.4, torsoY + 2.6, 0.8, 0.8, "#171a21");
    } else if (dir === "up") {
      px(-0.4, torsoY + 3.4, 0.8, 2.4, "#2c3342");
    } else {
      px(dir === "right" ? 2.1 : -3.8, torsoY + 0.4, 1.7, 3.2, "#f8fafc");
      px(dir === "right" ? 2.4 : -3.6, torsoY + 0.7, 1.2, 1.1, "#ef4444");
    }
  } else if (outfitStyle === "pirate") {
    // Crimson captain coat with gold cuffs & diagonal leather baldric belt
    px(tx, torsoY, tw, 6, "#b91c1c");
    px(tx, torsoY + 4.7, tw, 1.3, "#7f1d1d");
    px(tx, torsoY + 4.5, tw, 0.7, "#f5b942");
    if (dir === "down") {
      px(-1.6, torsoY, 3.2, 2.6, "#fef3c7"); // Ruffled shirt
      // Diagonal baldric belt + gold buckle
      px(-4.4, torsoY + 0.6, 2.2, 1.4, "#45281a");
      px(-2.2, torsoY + 1.8, 2.4, 1.4, "#45281a");
      px(0.2, torsoY + 3, 2.6, 1.4, "#45281a");
      px(2.4, torsoY + 4, 2.2, 1.3, "#45281a");
      px(-0.9, torsoY + 2.1, 1.5, 1.3, "#f5b942");
    } else if (dir === "up") {
      px(-4, torsoY + 3.6, 8, 1, "#45281a");
      px(-4.5, torsoY + 0.3, 9, 0.8, "#f5b942");
    } else {
      px(tx, torsoY + 3.2, tw, 1.1, "#45281a");
      px(-0.8, torsoY + 3, 1.6, 1.4, "#f5b942");
    }
  } else if (outfitStyle === "wizard_robe") {
    // Deep indigo mage robe trimmed with glowing golden runes
    px(tx, torsoY, tw, 6, "#2e1f6b");
    px(tx, torsoY + 4.8, tw, 1.2, "#1d1348");
    px(tx, torsoY + 4.4, tw, 0.8, "#facc15");
    if (dir === "down") {
      px(-1.2, torsoY, 2.4, 5.8, "#1d1348");
      px(-1.7, torsoY, 0.7, 5.8, "#facc15");
      px(1, torsoY, 0.7, 5.8, "#facc15");
      const glow = Math.floor(time / 350) % 2 === 0 ? "#fef08a" : "#38bdf8";
      px(-0.5, torsoY + 1.4, 1, 1, glow);
      px(-0.5, torsoY + 3.2, 1, 1, glow);
    } else if (dir === "up") {
      px(-3.6, torsoY + 0.4, 7.2, 1.2, "#facc15");
      px(-1.1, torsoY + 2.2, 2.2, 1.4, "#fde047");
    } else {
      px(-0.6, torsoY + 1.2, 1.2, 3.6, "#facc15");
    }
  } else if (outfitStyle === "knight") {
    // Brushed steel breastplate, pauldrons & crimson capelet
    if (dir === "up") {
      px(-5.4, torsoY + 0.2, 10.8, 5.8, "#dc2626");
      px(-4.8, torsoY + 4.6, 9.6, 1.4, "#991b1b");
      px(-4.4, torsoY - 0.2, 8.8, 1.2, "#cbd5e1");
    } else {
      if (dir === "left") px(3, torsoY + 0.4, 2.4, 5.4, "#dc2626");
      else if (dir === "right") px(-5.4, torsoY + 0.4, 2.4, 5.4, "#dc2626");
      px(tx, torsoY, tw, 6, "#cbd5e1");
      px(tx, torsoY + 4.6, tw, 1.4, "#64748b");
      px(tx, torsoY + 3.8, tw, 1, "#334155");
      // Steel specular shine & crimson shoulder clasp
      px(tx + 1.2, torsoY + 0.8, 2.2, 2.2, "#f8fafc");
      if (dir === "down") {
        px(-5, torsoY - 0.3, 2.4, 1.4, "#94a3b8");
        px(2.6, torsoY - 0.3, 2.4, 1.4, "#94a3b8");
        px(-0.8, torsoY + 1.2, 1.6, 2.2, "#dc2626");
      }
    }
  } else if (outfitStyle === "samurai") {
    // Lacquered crimson-and-gold layered armor plates with dark sash
    px(tx, torsoY, tw, 6, "#1e222b");
    px(tx, torsoY + 0.3, tw, 1.3, "#b91c1c");
    px(tx, torsoY + 1.9, tw, 1.2, "#b91c1c");
    px(tx, torsoY + 3.5, tw, 1.1, "#11141a"); // Dark sash
    px(tx, torsoY + 4.8, tw, 1.2, "#991b1b");
    // Gold lacing highlights
    px(tx + 0.8, torsoY + 1.5, tw - 1.6, 0.6, "#f5b942");
    px(tx + 0.8, torsoY + 3.1, tw - 1.6, 0.6, "#f5b942");
    if (dir === "down") {
      px(-1.1, torsoY + 0.6, 2.2, 1.4, "#f5b942"); // Gold crest
    } else if (dir === "up") {
      px(-1.6, torsoY + 1.4, 3.2, 1.4, "#f5b942");
    }
  } else if (outfitStyle === "mecha") {
    // White & slate armored exosuit with animated pulsing cyan chest reactor
    const pulse = 0.55 + 0.45 * Math.sin(time * 0.009);
    const reactorCol = pulse > 0.78 ? "#a5f3fc" : "#22d3ee";
    px(tx, torsoY, tw, 6, "#eef2f7");
    px(tx, torsoY + 3.6, tw, 2.4, "#334155");
    // High armored shoulder pauldrons
    px(tx - 0.6, torsoY - 0.6, 2.8, 2, "#cbd5e1");
    px(tx + tw - 2.2, torsoY - 0.6, 2.8, 2, "#cbd5e1");
    px(tx - 0.3, torsoY - 0.4, 2.2, 0.7, "#22d3ee");
    px(tx + tw - 1.9, torsoY - 0.4, 2.2, 0.7, "#22d3ee");
    if (dir === "down") {
      px(-2.2, torsoY + 0.9, 4.4, 2.6, "#0f172a");
      px(-1.5, torsoY + 1.3, 3, 1.8, reactorCol);
      px(-0.7, torsoY + 1.7, 1.4, 1, "#ffffff");
    } else if (dir === "up") {
      // Glowing twin back thruster vents
      px(-3.2, torsoY + 1, 2.4, 2.8, "#1e293b");
      px(0.8, torsoY + 1, 2.4, 2.8, "#1e293b");
      px(-2.6, torsoY + 1.6, 1.2, 1.6, reactorCol);
      px(1.4, torsoY + 1.6, 1.2, 1.6, reactorCol);
    } else {
      px(dir === "right" ? 1.4 : -3.4, torsoY + 1.1, 2, 2.2, "#0f172a");
      px(dir === "right" ? 1.8 : -3, torsoY + 1.5, 1.2, 1.4, reactorCol);
    }
  } else if (outfitStyle === "velvet_suit") {
    // Deep burgundy velvet jacket with gold lapel trim & white lace cravat
    px(tx, torsoY, tw, 6, "#6b122b");
    px(tx, torsoY + 4.7, tw, 1.3, "#4a0b1d");
    if (dir === "down") {
      px(-1.9, torsoY, 3.8, 3.6, "#f8fafc");
      px(-1.1, torsoY + 0.8, 2.2, 1.6, "#e2e8f0"); // Lace cravat
      px(-3.1, torsoY + 0.1, 1.3, 3.8, "#f5b942"); // Gold lapels
      px(1.8, torsoY + 0.1, 1.3, 3.8, "#f5b942");
      px(-0.5, torsoY + 4.1, 1, 1, "#f5b942");
    } else if (dir === "up") {
      px(-4.5, torsoY + 0.2, 9, 0.9, "#f5b942");
      px(-0.4, torsoY + 3.4, 0.8, 2.4, "#4a0b1d");
    } else {
      px(dir === "right" ? 1.8 : -3.4, torsoY + 0.3, 1.6, 3.4, "#f5b942");
      px(dir === "right" ? 2.4 : -3.6, torsoY + 0.5, 1.2, 2.2, "#f8fafc");
    }
  } else if (outfitStyle === "steampunk") {
    // Copper-brown Victorian tailcoat with brass gear clasps, leather cross-straps & pocket watch chain
    px(tx, torsoY, tw, 6, "#8c4a27");
    px(tx, torsoY + 4.6, tw, 1.4, "#633219");
    if (dir === "down") {
      px(-2.2, torsoY, 4.4, 4.4, "#d6b892"); // Cream waistcoat
      // Diagonal leather cross-strap + brass gear clasp
      px(-4.2, torsoY + 0.4, 2.2, 1.3, "#452414");
      px(-2, torsoY + 1.6, 2.2, 1.3, "#452414");
      px(0.2, torsoY + 2.8, 2.4, 1.3, "#452414");
      px(2.4, torsoY + 3.8, 2, 1.2, "#452414");
      px(-0.7, torsoY + 1.8, 1.5, 1.5, "#f5b942"); // Brass gear clasp
      // Gold pocket-watch chain drape
      px(-2.4, torsoY + 3.6, 2, 0.8, "#facc15");
      px(-1.4, torsoY + 4.2, 1.8, 0.8, "#f5b942");
    } else if (dir === "up") {
      px(-4.2, torsoY + 3.4, 8.4, 1.1, "#452414");
      px(-1.2, torsoY + 3.2, 2.4, 1.4, "#f5b942");
    } else {
      px(tx, torsoY + 3.1, tw, 1.1, "#452414");
      px(-0.8, torsoY + 2.9, 1.6, 1.4, "#f5b942");
    }
  } else if (outfitStyle === "hanfu") {
    // Flowing crossover jade-and-cream silk robes with hanging jade waist pendant
    px(tx, torsoY, tw, 6, "#34a889");
    px(tx, torsoY + 3.6, tw, 1.2, "#f8f4e8"); // Silk waist sash
    px(tx, torsoY + 4.8, tw, 1.2, "#247d65");
    if (dir === "down") {
      px(-3.4, torsoY, 6.8, 2.8, "#f8f4e8");
      px(-3.6, torsoY + 0.5, 3.2, 2.6, "#34a889");
      px(0.4, torsoY + 0.8, 3.2, 2.4, "#6ee7c8");
      // Hanging jade waist pendant
      px(1.2, torsoY + 4.1, 1.4, 2.1, "#10b981");
      px(1.5, torsoY + 5.6, 0.8, 1, "#f5b942");
    } else if (dir === "up") {
      px(-2.8, torsoY + 3.4, 5.6, 1.6, "#f8f4e8");
      px(-1.2, torsoY + 4.6, 2.4, 1.4, "#6ee7c8");
    } else {
      px(dir === "right" ? 1 : -3.4, torsoY + 0.4, 2.4, 2.4, "#f8f4e8");
      px(dir === "right" ? 0.5 : -2, torsoY + 4.1, 1.4, 1.9, "#10b981");
    }
  } else if (outfitStyle === "pharaoh") {
    // Crisp white pleated linen tunic with gold-and-lapis usekh collar & royal sash
    px(tx, torsoY, tw, 6, "#f8fafc");
    px(tx, torsoY + 4.6, tw, 1.4, "#e2e8f0");
    // Broad gold-and-lapis usekh collar
    px(tx + 0.4, torsoY - 0.3, tw - 0.8, 2.2, "#facc15");
    px(tx + 1.2, torsoY + 0.3, tw - 2.4, 0.9, "#1d4ed8");
    // Royal gold waist belt
    px(tx, torsoY + 3.6, tw, 1.1, "#eab308");
    if (dir === "down") {
      px(-1.2, torsoY + 3.6, 2.4, 2.5, "#1d4ed8");
      px(-0.6, torsoY + 3.9, 1.2, 1.8, "#facc15");
    }
  } else if (outfitStyle === "cyber_samurai") {
    // ANIMATED Neon Ronin Armor: obsidian plates with cyan-to-rose oscillating seams + blinking katana hilt
    const osc = 0.55 + 0.45 * Math.sin(time * 0.006);
    const seamCol = osc > 0.55 ? "#22d3ee" : "#f43f5e";
    const hiltBlink = Math.floor(time / 600) % 2 === 0;
    px(tx, torsoY, tw, 6, "#181a24");
    px(tx, torsoY + 4.7, tw, 1.3, "#0d0f16");
    // Obsidian shoulder guards
    px(tx - 0.7, torsoY - 0.5, 2.7, 1.8, "#25293a");
    px(tx + tw - 2, torsoY - 0.5, 2.7, 1.8, "#25293a");
    // Oscillating 1px energy seams
    px(tx + 0.5, torsoY + 1.4, tw - 1, 0.8, seamCol);
    px(tx + 0.5, torsoY + 3.4, tw - 1, 0.8, seamCol);
    if (dir === "down") {
      px(-0.5, torsoY + 0.2, 1, 5.2, seamCol);
      // Hip-mounted pixel katana hilt & blinking pommel LED
      px(4.2, torsoY + 3.8, 2.4, 1.1, "#334155");
      px(6.1, torsoY + 3.9, 0.9, 0.9, hiltBlink ? "#f43f5e" : "#22d3ee");
    } else if (dir === "up") {
      px(-2.2, torsoY + 2, 4.4, 1.1, seamCol);
      px(-6.4, torsoY + 3.8, 2.4, 1.1, "#334155");
      px(-6.6, torsoY + 3.9, 0.9, 0.9, hiltBlink ? "#f43f5e" : "#22d3ee");
    } else {
      px(dir === "right" ? -5.6 : 3.4, torsoY + 3.6, 2.4, 1.1, "#334155");
      px(dir === "right" ? -5.8 : 5.1, torsoY + 3.7, 0.9, 0.9, hiltBlink ? "#f43f5e" : "#22d3ee");
    }
  } else if (outfitStyle === "celestial_robe") {
    // ANIMATED Nebula Starweaver Robe: midnight cloak with violet trim & 6 independently twinkling stars
    px(tx, torsoY, tw, 6, "#11132b");
    px(tx, torsoY + 4.9, tw, 1.1, "#a855f7");
    px(tx + 0.8, torsoY - 0.2, tw - 1.6, 0.9, "#7e22ce");
    const stars = [
      [-3.6, 1.1],
      [2.6, 0.9],
      [-1.8, 2.6],
      [1.1, 2.1],
      [-3.2, 3.8],
      [2.8, 3.6],
    ];
    for (let i = 0; i < stars.length; i++) {
      const sx = isSide ? stars[i][0] * 0.72 : stars[i][0];
      const sy = torsoY + stars[i][1];
      const a = 0.2 + 0.8 * Math.abs(Math.sin(time * 0.004 + i * 1.7));
      px(sx, sy, 0.95, 0.95, `rgba(254, 240, 138, ${a.toFixed(2)})`);
    }
  } else if (outfitStyle === "lava_plate") {
    // ANIMATED Molten Dragonplate: dark basalt armor with pulsing magma veins & rising ember
    const glow = 0.5 + 0.5 * Math.sin(time * 0.007);
    const magma = glow > 0.65 ? "#facc15" : glow > 0.3 ? "#f97316" : "#ea580c";
    px(tx, torsoY, tw, 6, "#1f1d24");
    px(tx, torsoY + 4.7, tw, 1.3, "#141218");
    // Cracked glowing magma fissures
    px(tx + 1.2, torsoY + 0.9, 2.4, 0.9, magma);
    px(tx + 2.8, torsoY + 1.8, 1.1, 2.4, magma);
    px(tx + tw - 3.6, torsoY + 2.5, 2.4, 0.9, magma);
    px(tx + 0.8, torsoY + 3.9, tw - 1.6, 0.8, "#ea580c");
    // Tiny rising 2x2 orange ember pixel every 450ms
    const ePhase = (time % 450) / 450;
    const eSide = Math.floor(time / 450) % 2 === 0 ? -4.8 : 3.8;
    px(eSide, torsoY - 0.8 - ePhase * 4.5, 1.1, 1.1, ePhase < 0.5 ? "#facc15" : "#fb923c");
  } else if (outfitStyle === "hologram_suit") {
    // ANIMATED Prismatic Holo-Suit: iridescent cyan/violet suit with sweeping scanline & periodic glitch
    const glitchCycle = time % 2400;
    const gx = glitchCycle < 110 ? (Math.floor(time / 35) % 2 === 0 ? 0.8 : -0.8) : 0;
    px(tx + gx, torsoY, tw, 6, "#1d3557");
    px(tx + gx, torsoY + 0.4, tw, 2.4, "rgba(34, 211, 238, 0.65)");
    px(tx + gx, torsoY + 2.8, tw, 2.2, "rgba(168, 85, 247, 0.65)");
    px(tx + gx, torsoY + 4.8, tw, 1.2, "#0e7490");
    // Sweeping 1px white-cyan scanline top-to-bottom
    const scanY = torsoY + ((time * 0.012) % 5.5);
    px(tx + gx, scanY, tw, 0.9, "#e0f2fe");
    if (glitchCycle < 110) {
      px(tx - gx, torsoY + 2, tw, 0.8, "rgba(244, 114, 182, 0.85)");
    }
  } else {
    // Classic Crew Tee (default)
    if (isSide) {
      px(-4, torsoY, 8, 6, shirt);
      px(-4, torsoY + 4, 8, 2, shirtDark);
      px(-2, torsoY, 4, 1.5, shirtLight);
    } else {
      px(-5, torsoY, 10, 6, shirt);
      px(-5, torsoY + 4.5, 10, 1.5, shirtDark);
      if (dir === "down") {
        px(-2, torsoY, 4, 1.2, "#f5efe6");
        px(-1, torsoY + 1, 2, 1, shirtLight);
      }
    }
  }
}

export { drawOutfit };
