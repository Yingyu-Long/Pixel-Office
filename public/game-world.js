/* Office Pixel World - Shared Procedural 16-Bit Pixel Engine (1600x900)
 * Pure HTML5 Canvas procedural art, collision detection, A* click-to-walk,
 * dynamic time-of-day lighting, and smooth 60fps entity interpolation.
 * Zero external image or library dependencies.
 */
(function (global) {
  "use strict";

  const WORLD_W = 1600;
  const WORLD_H = 900;

  const AVATAR_OPTIONS = {
    hairStyles: [
      { id: "short", label: "Short" },
      { id: "spiky", label: "Spiky" },
      { id: "bob", label: "Bob" },
      { id: "ponytail", label: "Ponytail" },
      { id: "curly", label: "Curly" },
    ],
    hairColors: [
      { hex: "#2b1d14", name: "Espresso" },
      { hex: "#6d4329", name: "Chestnut" },
      { hex: "#e0b04b", name: "Honey" },
      { hex: "#c95a2b", name: "Ginger" },
      { hex: "#1c1e26", name: "Midnight" },
      { hex: "#b8c2cc", name: "Silver" },
      { hex: "#e57fa6", name: "Sakura" },
      { hex: "#2d8a8a", name: "Teal" },
    ],
    shirtColors: [
      { hex: "#3b7dd8", name: "Cobalt" },
      { hex: "#e05a4f", name: "Coral" },
      { hex: "#4fa872", name: "Sage" },
      { hex: "#e5a93b", name: "Mustard" },
      { hex: "#8c63cc", name: "Lavender" },
      { hex: "#4a5568", name: "Charcoal" },
      { hex: "#ec7fa3", name: "Blush" },
      { hex: "#2fa4a9", name: "Mint" },
    ],
    skinColors: [
      { hex: "#fce0c8", name: "Porcelain" },
      { hex: "#f4c7a1", name: "Warm Peach" },
      { hex: "#dfa578", name: "Golden" },
      { hex: "#b57b52", name: "Caramel" },
      { hex: "#7c4e32", name: "Deep Espresso" },
    ],
    outfitStyles: [
      { id: "tee", label: "Crew Tee", free: true },
      { id: "hoodie", label: "Hoodie", free: true },
      { id: "shirt", label: "Office Shirt", free: true },
      {
        id: "sweater",
        label: "Knit Sweater",
        free: false,
        shopId: "outfit_sweater",
      },
      {
        id: "blazer",
        label: "Executive Blazer",
        free: false,
        shopId: "outfit_blazer",
      },
      {
        id: "overalls",
        label: "Studio Overalls",
        free: false,
        shopId: "outfit_overalls",
      },
      {
        id: "cardigan",
        label: "Layered Cardigan",
        free: false,
        shopId: "outfit_cardigan",
      },
      {
        id: "cyber_jacket",
        label: "Cyber Bomber",
        free: false,
        shopId: "outfit_cyber_jacket",
      },
      {
        id: "astronaut",
        label: "Astronaut Suit",
        free: false,
        shopId: "outfit_astronaut",
      },
      {
        id: "flannel",
        label: "Dev Flannel",
        free: false,
        shopId: "outfit_flannel",
      },
      {
        id: "apron",
        label: "Barista Apron",
        free: false,
        shopId: "outfit_apron",
      },
      { id: "vest", label: "Sweater Vest", free: false, shopId: "outfit_vest" },
      {
        id: "windbreaker",
        label: "Tech Windbreaker",
        free: false,
        shopId: "outfit_windbreaker",
      },
      {
        id: "chef",
        label: "Master Chef Coat",
        free: false,
        shopId: "outfit_chef",
      },
      {
        id: "tracksuit",
        label: "Retro Tracksuit",
        free: false,
        shopId: "outfit_tracksuit",
      },
      {
        id: "denim",
        label: "Denim Jacket",
        free: false,
        shopId: "outfit_denim",
      },
      {
        id: "labcoat",
        label: "Lab Coat",
        free: false,
        shopId: "outfit_labcoat",
      },
      {
        id: "pajamas",
        label: "Starry Pajamas",
        free: false,
        shopId: "outfit_pajamas",
      },
      {
        id: "trench",
        label: "Detective Trench",
        free: false,
        shopId: "outfit_trench",
      },
      {
        id: "varsity",
        label: "Varsity Jacket",
        free: false,
        shopId: "outfit_varsity",
      },
      {
        id: "dino_onesie",
        label: "Dino Onesie",
        free: false,
        shopId: "outfit_dino_onesie",
      },
      {
        id: "panda_onesie",
        label: "Panda Onesie",
        free: false,
        shopId: "outfit_panda_onesie",
      },
      {
        id: "kimono",
        label: "Festival Kimono",
        free: false,
        shopId: "outfit_kimono",
      },
      {
        id: "tuxedo",
        label: "Gala Tuxedo",
        free: false,
        shopId: "outfit_tuxedo",
      },
      {
        id: "pirate",
        label: "Pirate Captain",
        free: false,
        shopId: "outfit_pirate",
      },
      {
        id: "wizard_robe",
        label: "Arcane Robe",
        free: false,
        shopId: "outfit_wizard_robe",
      },
      {
        id: "knight",
        label: "Pixel Knight",
        free: false,
        shopId: "outfit_knight",
      },
      {
        id: "samurai",
        label: "Shogun Armor",
        free: false,
        shopId: "outfit_samurai",
      },
      {
        id: "mecha",
        label: "Mecha Exosuit",
        free: false,
        shopId: "outfit_mecha",
      },
      {
        id: "velvet_suit",
        label: "Royal Velvet Suit",
        free: false,
        shopId: "outfit_velvet_suit",
      },
      {
        id: "steampunk",
        label: "Clockwork Coat",
        free: false,
        shopId: "outfit_steampunk",
      },
      {
        id: "hanfu",
        label: "Cloud Silk Hanfu",
        free: false,
        shopId: "outfit_hanfu",
      },
      {
        id: "pharaoh",
        label: "Pharaoh Regalia",
        free: false,
        shopId: "outfit_pharaoh",
      },
      {
        id: "cyber_samurai",
        label: "Neon Ronin Armor",
        free: false,
        shopId: "outfit_cyber_samurai",
      },
      {
        id: "celestial_robe",
        label: "Nebula Starweaver Robe",
        free: false,
        shopId: "outfit_celestial_robe",
      },
      {
        id: "lava_plate",
        label: "Molten Dragonplate",
        free: false,
        shopId: "outfit_lava_plate",
      },
      {
        id: "hologram_suit",
        label: "Prismatic Holo-Suit",
        free: false,
        shopId: "outfit_hologram_suit",
      },
    ],
    accessories: [
      { id: "none", label: "None", free: true },
      { id: "glasses", label: "Glasses", free: true },
      { id: "headphones", label: "Headphones", free: true },
      { id: "cat_ears", label: "Cat Ears", free: true },
      { id: "cap", label: "Cap", free: true },
      { id: "flower", label: "Head Sprout", free: false, shopId: "acc_flower" },
      {
        id: "sunglasses",
        label: "Retro Shades",
        free: false,
        shopId: "acc_sunglasses",
      },
      { id: "beanie", label: "Knit Beanie", free: false, shopId: "acc_beanie" },
      { id: "beret", label: "Artist Beret", free: false, shopId: "acc_beret" },
      {
        id: "coffee_hat",
        label: "Coffee Headband",
        free: false,
        shopId: "acc_coffee_hat",
      },
      {
        id: "wizard_hat",
        label: "Starry Wizard Hat",
        free: false,
        shopId: "acc_wizard_hat",
      },
      { id: "crown", label: "Golden Crown", free: false, shopId: "acc_crown" },
      { id: "halo", label: "Floating Halo", free: false, shopId: "acc_halo" },
      {
        id: "bandaid",
        label: "Cheek Band-Aid",
        free: false,
        shopId: "acc_bandaid",
      },
      {
        id: "blush_stickers",
        label: "Star Stickers",
        free: false,
        shopId: "acc_blush_stickers",
      },
      {
        id: "headband",
        label: "Focus Headband",
        free: false,
        shopId: "acc_headband",
      },
      {
        id: "bucket_hat",
        label: "Bucket Hat",
        free: false,
        shopId: "acc_bucket_hat",
      },
      {
        id: "monocle",
        label: "Gold Monocle",
        free: false,
        shopId: "acc_monocle",
      },
      {
        id: "glasses_3d",
        label: "Retro 3D Glasses",
        free: false,
        shopId: "acc_glasses_3d",
      },
      {
        id: "pixel_shades",
        label: "8-Bit Shades",
        free: false,
        shopId: "acc_pixel_shades",
      },
      {
        id: "chef_hat",
        label: "Chef Toque",
        free: false,
        shopId: "acc_chef_hat",
      },
      {
        id: "bunny_ears",
        label: "Bunny Ears",
        free: false,
        shopId: "acc_bunny_ears",
      },
      {
        id: "cowboy_hat",
        label: "Cowboy Hat",
        free: false,
        shopId: "acc_cowboy_hat",
      },
      {
        id: "shiba_ears",
        label: "Shiba Ears",
        free: false,
        shopId: "acc_shiba_ears",
      },
      {
        id: "grad_cap",
        label: "Mortarboard Cap",
        free: false,
        shopId: "acc_grad_cap",
      },
      {
        id: "santa_hat",
        label: "Festive Hat",
        free: false,
        shopId: "acc_santa_hat",
      },
      {
        id: "frog_hood",
        label: "Frog Hat",
        free: false,
        shopId: "acc_frog_hood",
      },
      {
        id: "top_hat",
        label: "Gentleman Top Hat",
        free: false,
        shopId: "acc_top_hat",
      },
      {
        id: "duck_hat",
        label: "Head Duck",
        free: false,
        shopId: "acc_duck_hat",
      },
      {
        id: "pirate_hat",
        label: "Captain Tricorne",
        free: false,
        shopId: "acc_pirate_hat",
      },
      {
        id: "viking_helm",
        label: "Viking Helmet",
        free: false,
        shopId: "acc_viking_helm",
      },
      {
        id: "vr_headset",
        label: "VR Visor",
        free: false,
        shopId: "acc_vr_headset",
      },
      {
        id: "devil_horns",
        label: "Devil Horns",
        free: false,
        shopId: "acc_devil_horns",
      },
      {
        id: "astro_helmet",
        label: "Space Bubble Helmet",
        free: false,
        shopId: "acc_astro_helmet",
      },
      {
        id: "orbit_planet",
        label: "Mini Orbit Planet",
        free: false,
        shopId: "acc_orbit_planet",
      },
      {
        id: "opera_mask",
        label: "Phantom Half-Mask",
        free: false,
        shopId: "acc_opera_mask",
      },
      {
        id: "steampunk_goggles",
        label: "Brass Aviator Goggles",
        free: false,
        shopId: "acc_steampunk_goggles",
      },
      {
        id: "laurel_wreath",
        label: "Golden Laurel Wreath",
        free: false,
        shopId: "acc_laurel_wreath",
      },
      {
        id: "butterfly_wings",
        label: "Morpho Fairy Wings",
        free: false,
        shopId: "acc_butterfly_wings",
      },
      {
        id: "angel_wings",
        label: "Seraphim Feather Wings",
        free: false,
        shopId: "acc_angel_wings",
      },
      {
        id: "floating_candles",
        label: "Arcane Floating Candles",
        free: false,
        shopId: "acc_floating_candles",
      },
      {
        id: "storm_cloud",
        label: "Personal Raincloud",
        free: false,
        shopId: "acc_storm_cloud",
      },
      {
        id: "cyber_wings",
        label: "Hard-Light Neon Wings",
        free: false,
        shopId: "acc_cyber_wings",
      },
    ],
    trails: [
      { id: "none", label: "None", free: true },
      {
        id: "sparkles",
        label: "Sparkle Trail",
        free: false,
        shopId: "trail_sparkles",
      },
      {
        id: "hearts",
        label: "Heart Trail",
        free: false,
        shopId: "trail_hearts",
      },
      {
        id: "rainbow",
        label: "Rainbow Trail",
        free: false,
        shopId: "trail_rainbow",
      },
      {
        id: "bubbles",
        label: "Soap Bubbles",
        free: false,
        shopId: "trail_bubbles",
      },
      {
        id: "leaves",
        label: "Autumn Leaves",
        free: false,
        shopId: "trail_leaves",
      },
      {
        id: "pawprints",
        label: "Mochi Pawprints",
        free: false,
        shopId: "trail_pawprints",
      },
      {
        id: "petals",
        label: "Sakura Petals",
        free: false,
        shopId: "trail_petals",
      },
      {
        id: "snow",
        label: "Winter Snowflakes",
        free: false,
        shopId: "trail_snow",
      },
      { id: "notes", label: "Music Notes", free: false, shopId: "trail_notes" },
      {
        id: "glitch",
        label: "Cyber Glitch",
        free: false,
        shopId: "trail_glitch",
      },
      {
        id: "flames",
        label: "Rocket Flames",
        free: false,
        shopId: "trail_flames",
      },
    ],
  };

  // Canonical 16 Desks (4 islands x 4 desks, matched identically with server.js)
  const DESKS = (() => {
    const list = [];
    const cols = [340, 472, 724, 856];
    const rows = [
      { deskY: 214, chairY: 196, sitDir: "down" },
      { deskY: 276, chairY: 350, sitDir: "up" },
      { deskY: 546, chairY: 528, sitDir: "down" },
      { deskY: 608, chairY: 682, sitDir: "up" },
    ];
    let id = 0;
    for (const r of rows) {
      for (const x of cols) {
        const curId = id++;
        list.push({
          id: curId,
          x,
          y: r.deskY,
          w: 124,
          h: 52,
          chairX: x + 62,
          chairY: r.chairY,
          sitDir: r.sitDir,
          label: "",
          mugColor: ["#e05a4f", "#3b7dd8", "#e5a93b", "#4fa872", "#ec7fa3"][
            (curId + 1) % 5
          ],
          hasPlant: (curId + 1) % 3 === 0,
        });
      }
    }
    return list;
  })();

  // Default editable plants & woven area rugs (matched identically with server.js)
  function createDefaultDecor() {
    return [
      {
        id: "rug_welcome",
        kind: "rug",
        variant: "sage",
        x: 140,
        y: 380,
        w: 120,
        h: 100,
      },
      {
        id: "rug_nap",
        kind: "rug",
        variant: "terracotta",
        x: 600,
        y: 740,
        w: 120,
        h: 100,
      },
      {
        id: "rug_lounge",
        kind: "rug",
        variant: "teal",
        x: 1320,
        y: 220,
        w: 240,
        h: 180,
      },
      {
        id: "plant_1",
        kind: "plant",
        variant: "tall",
        x: 160,
        y: 120,
        w: 28,
        h: 28,
      },
      {
        id: "plant_2",
        kind: "plant",
        variant: "round",
        x: 140,
        y: 340,
        w: 28,
        h: 28,
      },
      {
        id: "plant_3",
        kind: "plant",
        variant: "round",
        x: 140,
        y: 540,
        w: 28,
        h: 28,
      },
      {
        id: "plant_4",
        kind: "plant",
        variant: "tall",
        x: 640,
        y: 120,
        w: 28,
        h: 28,
      },
      {
        id: "plant_5",
        kind: "plant",
        variant: "tall",
        x: 1080,
        y: 120,
        w: 28,
        h: 28,
      },
      {
        id: "plant_6",
        kind: "plant",
        variant: "round",
        x: 1080,
        y: 440,
        w: 28,
        h: 28,
      },
      {
        id: "plant_7",
        kind: "plant",
        variant: "cactus",
        x: 1540,
        y: 200,
        w: 28,
        h: 28,
      },
      {
        id: "plant_8",
        kind: "plant",
        variant: "tall",
        x: 1540,
        y: 520,
        w: 28,
        h: 28,
      },
      {
        id: "plant_9",
        kind: "plant",
        variant: "round",
        x: 1540,
        y: 840,
        w: 28,
        h: 28,
      },
      {
        id: "plant_10",
        kind: "plant",
        variant: "round",
        x: 340,
        y: 840,
        w: 28,
        h: 28,
      },
      {
        id: "plant_11",
        kind: "plant",
        variant: "cactus",
        x: 960,
        y: 840,
        w: 28,
        h: 28,
      },
    ];
  }

  const RUG_THEMES = {
    sage: { main: "#4a7c66", border: "#699f86", accent: "#f2e3c6" },
    terracotta: { main: "#c86448", border: "#e0895e", accent: "#f7d794" },
    teal: { main: "#3a6e78", border: "#528d98", accent: "#f0dec1" },
    indigo: { main: "#394678", border: "#5567a8", accent: "#c7d2fe" },
  };

  // Solid static collision rectangles (dynamic desk & plant colliders are appended via rebuildLayoutColliders)
  const COLLIDERS = [
    // Entrance elevator recessed housing (openable doorway edge at x=124)
    { x: 0, y: 365, w: 124, h: 150, tag: "elevator" },
    // Lobby waiting bench & water cooler
    { x: 46, y: 114, w: 78, h: 42, tag: "bench" },
    { x: 218, y: 98, w: 36, h: 46, tag: "cooler" },
    // Breakroom Coffee Counter & Fridge
    { x: 1155, y: 94, w: 305, h: 62, tag: "counter" },
    { x: 1472, y: 94, w: 74, h: 66, tag: "fridge" },
    // Breakroom Lounge Furniture
    { x: 1368, y: 244, w: 150, h: 48, tag: "sofa" },
    { x: 1380, y: 316, w: 100, h: 46, tag: "table" },
    { x: 1502, y: 302, w: 48, h: 104, tag: "sofa" },
    { x: 1168, y: 302, w: 66, h: 52, tag: "bistro" },
    // Glass Meeting Room Walls (wide 120px doorway gap at y=614..734)
    { x: 1110, y: 472, w: 466, h: 16, tag: "glass" },
    { x: 1110, y: 472, w: 14, h: 142, tag: "glass" },
    { x: 1110, y: 734, w: 14, h: 142, tag: "glass" },
    // Conference Table
    { x: 1248, y: 618, w: 214, h: 118, tag: "conference" },
    // Ping-Pong Table & Arcade Cabinets (Bottom-Left Chill Zone)
    { x: 82, y: 632, w: 136, h: 82, tag: "pingpong" },
    { x: 34, y: 746, w: 44, h: 92, tag: "arcade" },
    { x: 94, y: 804, w: 60, h: 54, tag: "arcade" },
    // Decorative Bookshelf along bottom wall
    { x: 380, y: 836, w: 160, h: 36, tag: "shelf" },
    { x: 780, y: 836, w: 160, h: 36, tag: "shelf" },
  ];

  // Interactive Zone Definitions
  const ZONES = {
    coffeeTrigger: { x: 1185, y: 156, w: 130, h: 66 },
    meetingRoom: { x: 1118, y: 486, w: 454, h: 386 },
    arcadeZone: { x: 26, y: 575, w: 268, h: 298 },
    pingPongNear: { x: 52, y: 600, w: 198, h: 148 },
  };

  // North Panoramic Windows
  const WINDOWS = [
    { x: 156, w: 170 },
    { x: 374, w: 196 },
    { x: 620, w: 204 },
    { x: 874, w: 196 },
    { x: 1168, w: 284 },
  ];

  // Canonical 34 Shop Furniture & Showpiece Decor Specs (matched identically with server.js)
  const FURNITURE_SPECS = {
    sakura_bonsai: { itemId: "furn_sakura_bonsai", name: "Pink Sakura Bonsai", w: 28, h: 28, collides: true, layer: "sorted", animated: false },
    golden_monstera: { itemId: "furn_golden_monstera", name: "Golden Pot Monstera", w: 28, h: 28, collides: true, layer: "sorted", animated: false },
    checkered_rug: { itemId: "furn_checkered_rug", name: "Retro Checker Rug", w: 140, h: 100, collides: false, layer: "floor", animated: false },
    bamboo_screen: { itemId: "furn_bamboo_screen", name: "Zen Bamboo Divider", w: 80, h: 20, collides: true, layer: "sorted", animated: false },
    glass_partition: { itemId: "furn_glass_partition", name: "Frosted Glass Divider", w: 80, h: 18, collides: true, layer: "sorted", animated: false },
    persian_rug: { itemId: "furn_persian_rug", name: "Royal Persian Carpet", w: 160, h: 120, collides: false, layer: "floor", animated: false },
    marble_table: { itemId: "furn_marble_table", name: "Carrara Marble Table", w: 88, h: 48, collides: true, layer: "sorted", animated: false },
    velvet_sofa: { itemId: "furn_velvet_sofa", name: "Emerald Velvet Loveseat", w: 96, h: 44, collides: true, layer: "sorted", animated: false },
    zen_sand_garden: { itemId: "furn_zen_sand_garden", name: "Zen Sand & Stone Mat", w: 140, h: 100, collides: false, layer: "floor", animated: false },
    bookshelf_grand: { itemId: "furn_bookshelf_grand", name: "Mahogany Library Case", w: 96, h: 36, collides: true, layer: "sorted", animated: false },
    leather_chesterfield: { itemId: "furn_leather_chesterfield", name: "Cognac Leather Sofa", w: 100, h: 46, collides: true, layer: "sorted", animated: false },
    kotatsu: { itemId: "furn_kotatsu", name: "Cozy Kotatsu Table", w: 84, h: 68, collides: true, layer: "sorted", animated: false },
    trophy_cabinet: { itemId: "furn_trophy_cabinet", name: "Glass Trophy Case", w: 76, h: 36, collides: true, layer: "sorted", animated: false },
    cat_tree: { itemId: "furn_cat_tree", name: "Multi-Tier Cat Condo", w: 44, h: 56, collides: true, layer: "sorted", animated: false },
    snack_vending: { itemId: "furn_snack_vending", name: "Retro Snack Machine", w: 52, h: 64, collides: true, layer: "sorted", animated: false },
    espresso_cart: { itemId: "furn_espresso_cart", name: "Artisan Coffee Cart", w: 76, h: 48, collides: true, layer: "sorted", animated: false },
    lava_lamp: { itemId: "furn_lava_lamp", name: "Giant Retro Lava Lamp", w: 28, h: 44, collides: true, layer: "sorted", animated: true },
    neon_flamingo: { itemId: "furn_neon_flamingo", name: "Neon Flamingo Stand", w: 32, h: 48, collides: true, layer: "sorted", animated: true },
    kinetic_sculpture: { itemId: "furn_kinetic_sculpture", name: "Giant Newton's Cradle", w: 48, h: 38, collides: true, layer: "sorted", animated: true },
    grandfather_clock: { itemId: "furn_grandfather_clock", name: "Grandfather Clock", w: 38, h: 64, collides: true, layer: "sorted", animated: true },
    vinyl_jukebox: { itemId: "furn_vinyl_jukebox", name: "Neon Vinyl Jukebox", w: 52, h: 64, collides: true, layer: "sorted", animated: true },
    pixel_fireplace: { itemId: "furn_pixel_fireplace", name: "Cozy Brick Hearth", w: 84, h: 48, collides: true, layer: "sorted", animated: true },
    server_rack: { itemId: "furn_server_rack", name: "Blinking AI Server Rack", w: 52, h: 64, collides: true, layer: "sorted", animated: true },
    arcane_rug: { itemId: "furn_arcane_rug", name: "Glowing Runic Portal Rug", w: 120, h: 120, collides: false, layer: "floor", animated: true },
    indoor_firepit: { itemId: "furn_indoor_firepit", name: "Sunken Glass Firepit", w: 76, h: 76, collides: true, layer: "sorted", animated: true },
    dance_floor: { itemId: "furn_dance_floor", name: "LED Disco Dance Floor", w: 140, h: 100, collides: false, layer: "floor", animated: true },
    coral_aquarium: { itemId: "furn_coral_aquarium", name: "Panoramic Reef Aquarium", w: 96, h: 48, collides: true, layer: "sorted", animated: true },
    marble_fountain: { itemId: "furn_marble_fountain", name: "Tiered Plaza Fountain", w: 84, h: 84, collides: true, layer: "sorted", animated: true },
    indoor_koi_pond: { itemId: "furn_indoor_koi_pond", name: "Indoor Zen Koi Pond", w: 120, h: 88, collides: true, layer: "sorted", animated: true },
    desk_train_set: { itemId: "furn_desk_train_set", name: "Model Pixel Train Table", w: 96, h: 64, collides: true, layer: "sorted", animated: true },
    tesla_coil: { itemId: "furn_tesla_coil", name: "Lab Tesla Coil", w: 40, h: 64, collides: true, layer: "sorted", animated: true },
    hologram_table: { itemId: "furn_hologram_table", name: "Sci-Fi Hologram War Table", w: 88, h: 64, collides: true, layer: "sorted", animated: true },
    indoor_sakura_tree: { itemId: "furn_indoor_sakura_tree", name: "Grand Indoor Sakura Tree", w: 88, h: 84, collides: true, colliderW: 36, colliderH: 30, layer: "sorted", animated: true },
    golden_mochi_statue: { itemId: "furn_golden_mochi_statue", name: "Golden Mochi Shrine Fountain", w: 76, h: 76, collides: true, layer: "sorted", animated: true },
  };

  // Dynamic persisted office layout extras (rugs, potted plants, shop furniture, department plaques)
  const LAYOUT_EXTRAS = { decor: createDefaultDecor(), notes: [] };

  function rebuildLayoutColliders() {
    for (let i = COLLIDERS.length - 1; i >= 0; i--) {
      if (
        COLLIDERS[i].tag === "desk" ||
        COLLIDERS[i].tag === "plant" ||
        COLLIDERS[i].tag === "furniture"
      ) {
        COLLIDERS.splice(i, 1);
      }
    }
    for (const d of DESKS) {
      COLLIDERS.push({ x: d.x, y: d.y, w: d.w, h: d.h, tag: "desk" });
    }
    for (const item of LAYOUT_EXTRAS.decor) {
      if (!item) continue;
      if (item.kind === "plant") {
        COLLIDERS.push({
          x: item.x - 11,
          y: item.y - 10,
          w: 22,
          h: 20,
          tag: "plant",
        });
      } else if (item.kind === "furniture") {
        const spec = FURNITURE_SPECS[item.variant];
        if (spec && spec.collides) {
          const cw = spec.colliderW || spec.w;
          const ch = spec.colliderH || spec.h;
          const cx = spec.colliderW
            ? item.x + Math.round((spec.w - cw) / 2)
            : item.x;
          const cy = spec.colliderH ? item.y + (spec.h - ch) : item.y;
          COLLIDERS.push({ x: cx, y: cy, w: cw, h: ch, tag: "furniture" });
        }
      }
    }
  }
  rebuildLayoutColliders();

  // ---- Color Manipulation Helpers ----
  function shadeColor(hex, factor) {
    const clean = (hex || "#888888").replace("#", "");
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return hex;
    const r = Math.max(
      0,
      Math.min(255, Math.round(((num >> 16) & 255) * factor)),
    );
    const g = Math.max(
      0,
      Math.min(255, Math.round(((num >> 8) & 255) * factor)),
    );
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  // ---- Collision Detection (Smooth & Forgiving Sliding) ----
  const PLAYER_RADIUS = 12;

  function isBlocked(x, y, radius = PLAYER_RADIUS) {
    if (
      x - radius < 24 ||
      x + radius > WORLD_W - 24 ||
      y - radius < 96 ||
      y + radius > WORLD_H - 24
    ) {
      return true;
    }
    for (let i = 0; i < COLLIDERS.length; i++) {
      const c = COLLIDERS[i];
      if (
        x + radius > c.x &&
        x - radius < c.x + c.w &&
        y + radius > c.y &&
        y - radius < c.y + c.h
      ) {
        return true;
      }
    }
    return false;
  }

  function resolveMovement(x, y, dx, dy) {
    let nx = x;
    let ny = y;

    // Attempt X movement first
    if (dx !== 0) {
      if (!isBlocked(nx + dx, ny)) {
        nx += dx;
      } else {
        // Gentle corner-nudge if barely clipping top/bottom edge of an obstacle
        const step = Math.min(Math.abs(dx), 3);
        if (!isBlocked(nx + dx, ny - 10)) ny -= step * 0.7;
        else if (!isBlocked(nx + dx, ny + 10)) ny += step * 0.7;
      }
    }

    // Attempt Y movement independently for smooth wall/desk sliding
    if (dy !== 0) {
      if (!isBlocked(nx, ny + dy)) {
        ny += dy;
      } else {
        const step = Math.min(Math.abs(dy), 3);
        if (!isBlocked(nx - 10, ny + dy)) nx -= step * 0.7;
        else if (!isBlocked(nx + 10, ny + dy)) nx += step * 0.7;
      }
    }

    return {
      x: Math.max(36, Math.min(WORLD_W - 36, nx)),
      y: Math.max(108, Math.min(WORLD_H - 36, ny)),
    };
  }

  // ---- Lightweight A* Pathfinding for Click-to-Walk ----
  const NAV_CELL = 20;
  const NAV_COLS = WORLD_W / NAV_CELL; // 80
  const NAV_ROWS = WORLD_H / NAV_CELL; // 45
  let navGrid = null;

  function buildNavGrid() {
    navGrid = new Uint8Array(NAV_COLS * NAV_ROWS);
    for (let gy = 0; gy < NAV_ROWS; gy++) {
      for (let gx = 0; gx < NAV_COLS; gx++) {
        const wx = gx * NAV_CELL + NAV_CELL * 0.5;
        const wy = gy * NAV_CELL + NAV_CELL * 0.5;
        navGrid[gy * NAV_COLS + gx] = isBlocked(wx, wy, 11) ? 1 : 0;
      }
    }
  }

  function findNearestWalkableCell(gx, gy) {
    if (!navGrid) buildNavGrid();
    gx = Math.max(1, Math.min(NAV_COLS - 2, gx));
    gy = Math.max(5, Math.min(NAV_ROWS - 2, gy));
    if (navGrid[gy * NAV_COLS + gx] === 0) return { gx, gy };

    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx > 0 && cx < NAV_COLS - 1 && cy > 4 && cy < NAV_ROWS - 1) {
            if (navGrid[cy * NAV_COLS + cx] === 0) {
              return { gx: cx, gy: cy };
            }
          }
        }
      }
    }
    return null;
  }

  function computePath(startX, startY, goalX, goalY) {
    if (!navGrid) buildNavGrid();

    // Check if user clicked right near a desk chair -> snap goal directly to chair!
    let finalGoalX = goalX;
    let finalGoalY = goalY;
    for (const d of DESKS) {
      if (Math.hypot(goalX - d.chairX, goalY - d.chairY) < 26) {
        finalGoalX = d.chairX;
        finalGoalY = d.chairY;
        break;
      }
    }

    const startCell = findNearestWalkableCell(
      Math.floor(startX / NAV_CELL),
      Math.floor(startY / NAV_CELL),
    );
    const goalCell = findNearestWalkableCell(
      Math.floor(finalGoalX / NAV_CELL),
      Math.floor(finalGoalY / NAV_CELL),
    );
    if (!startCell || !goalCell) return [];

    const total = NAV_COLS * NAV_ROWS;
    const startIdx = startCell.gy * NAV_COLS + startCell.gx;
    const goalIdx = goalCell.gy * NAV_COLS + goalCell.gx;
    if (startIdx === goalIdx) {
      return [{ x: finalGoalX, y: finalGoalY }];
    }

    const gScore = new Float32Array(total);
    gScore.fill(Infinity);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    const open = [];
    gScore[startIdx] = 0;
    open.push({
      idx: startIdx,
      f: Math.hypot(goalCell.gx - startCell.gx, goalCell.gy - startCell.gy),
    });
    inOpen[startIdx] = 1;

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    let found = false;
    while (open.length > 0) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestI].f) bestI = i;
      }
      const current = open[bestI];
      open[bestI] = open[open.length - 1];
      open.pop();

      const cIdx = current.idx;
      if (cIdx === goalIdx) {
        found = true;
        break;
      }
      if (closed[cIdx]) continue;
      closed[cIdx] = 1;

      const cx = cIdx % NAV_COLS;
      const cy = (cIdx / NAV_COLS) | 0;

      for (let d = 0; d < dirs.length; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx <= 0 || nx >= NAV_COLS - 1 || ny <= 4 || ny >= NAV_ROWS - 1)
          continue;
        const nIdx = ny * NAV_COLS + nx;
        if (closed[nIdx] || navGrid[nIdx] === 1) continue;

        // Prevent diagonal corner cutting through obstacles
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (
            navGrid[cy * NAV_COLS + nx] === 1 ||
            navGrid[ny * NAV_COLS + cx] === 1
          )
            continue;
        }

        const tentativeG = gScore[cIdx] + dirs[d][2];
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cIdx;
          gScore[nIdx] = tentativeG;
          const h = Math.hypot(goalCell.gx - nx, goalCell.gy - ny);
          open.push({ idx: nIdx, f: tentativeG + h });
          inOpen[nIdx] = 1;
        }
      }
    }

    if (!found) return [];

    const rawPoints = [];
    let cur = goalIdx;
    while (cur !== -1 && cur !== startIdx) {
      const gx = cur % NAV_COLS;
      const gy = (cur / NAV_COLS) | 0;
      rawPoints.push({
        x: gx * NAV_CELL + NAV_CELL * 0.5,
        y: gy * NAV_CELL + NAV_CELL * 0.5,
      });
      cur = cameFrom[cur];
    }
    rawPoints.reverse();

    if (rawPoints.length > 0 && !isBlocked(finalGoalX, finalGoalY, 10)) {
      rawPoints[rawPoints.length - 1] = { x: finalGoalX, y: finalGoalY };
    }

    // Simple path thinning (keep turns + goal)
    if (rawPoints.length <= 2) return rawPoints;
    const smoothed = [];
    for (let i = 0; i < rawPoints.length; i++) {
      if (i === 0 || i === rawPoints.length - 1 || i % 2 === 0) {
        smoothed.push(rawPoints[i]);
      }
    }
    return smoothed;
  }

  // Detect zone/chair interaction for local player
  function detectInteraction(x, y, playersList, localId, ignoreDeskId) {
    // Check if near any unoccupied chair
    for (const d of DESKS) {
      if (d.id === ignoreDeskId) continue;
      if (Math.hypot(x - d.chairX, y - d.chairY) <= 22) {
        // Check if occupied by someone else
        let taken = false;
        if (Array.isArray(playersList)) {
          for (const p of playersList) {
            if (
              p.id !== localId &&
              p.state === "working" &&
              p.deskId === d.id
            ) {
              taken = true;
              break;
            }
          }
        }
        if (!taken) {
          return {
            type: "chair",
            deskId: d.id,
            x: d.chairX,
            y: d.chairY,
            dir: d.sitDir,
          };
        }
      }
    }

    // Check Breakroom coffee machine trigger
    if (pointInRect(x, y, ZONES.coffeeTrigger)) {
      return { type: "coffee" };
    }

    // Check Ping-Pong / Arcade chill zone
    if (pointInRect(x, y, ZONES.arcadeZone)) {
      return { type: "arcade" };
    }

    return null;
  }

  // ---- Time-of-Day Lighting Computation ----
  function getDaylightInfo(date) {
    const d = date || new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 6 && h < 11.5) {
      return {
        phase: "morning",
        label: "Morning",
        icon: "☀️",
        skyTop: "#5ca9e6",
        skyBottom: "#c9e8fb",
        rayColor: "rgba(255, 252, 232, 0.14)",
        tint: "rgba(235, 248, 255, 0.04)",
        lampStrength: 0.12,
        stars: 0,
      };
    }
    if (h >= 11.5 && h < 17) {
      return {
        phase: "afternoon",
        label: "Afternoon",
        icon: "🌤️",
        skyTop: "#4a90d9",
        skyBottom: "#b8dff5",
        rayColor: "rgba(255, 238, 188, 0.16)",
        tint: "rgba(255, 236, 195, 0.06)",
        lampStrength: 0.15,
        stars: 0,
      };
    }
    if (h >= 17 && h < 20) {
      return {
        phase: "evening",
        label: "Sunset",
        icon: "🌅",
        skyTop: "#57467b",
        skyBottom: "#f29563",
        rayColor: "rgba(255, 166, 94, 0.20)",
        tint: "rgba(225, 118, 66, 0.11)",
        lampStrength: 0.45,
        stars: 0.25,
      };
    }
    return {
      phase: "night",
      label: "Night",
      icon: "🌙",
      skyTop: "#101830",
      skyBottom: "#23325a",
      rayColor: "rgba(130, 165, 235, 0.10)",
      tint: "rgba(16, 26, 56, 0.27)",
      lampStrength: 0.85,
      stars: 1,
    };
  }

  // ---- Pure Procedural 16-Bit Pixel Avatar Renderer ----
  // ---- Modular Procedural 16-Bit Avatar Helpers (29 Outfits, 35 Accessories) ----
  function getOutfitPalette(outfitStyle, shirt, shirtDark, shirtLight, skin) {
    let pants = "#384152";
    let pantsDark = "#262d3a";
    let shoe = "#241b17";
    let armCol = shirt;
    let armDark = shirtDark;
    let armLight = shirtLight;
    let handCol = skin;
    let cuffCol = null;
    let sleeveStripe = null;

    switch (outfitStyle) {
      case "overalls":
      case "denim":
        pants = "#36558f";
        pantsDark = "#263d69";
        if (outfitStyle === "denim") {
          armCol = "#3b5998";
          armDark = "#294073";
          armLight = "#5072b8";
        }
        break;
      case "astronaut":
        pants = "#d8e0ea";
        pantsDark = "#aeb9c9";
        shoe = "#475569";
        armCol = "#edf2f7";
        armDark = "#cbd5e1";
        armLight = "#ffffff";
        handCol = "#cbd5e1";
        break;
      case "cyber_jacket":
        pants = "#1d2433";
        pantsDark = "#121824";
        armCol = "#242c40";
        armDark = "#181e2d";
        armLight = "#334155";
        cuffCol = "#22d3ee";
        break;
      case "flannel":
        armCol = shirt;
        armDark = shirtDark;
        armLight = shirtLight;
        cuffCol = "#1e2430";
        break;
      case "vest":
        armCol = "#f8fafc";
        armDark = "#cbd5e1";
        armLight = "#ffffff";
        break;
      case "chef":
        pants = "#1e293b";
        pantsDark = "#0f172a";
        armCol = "#f8fafc";
        armDark = "#cbd5e1";
        armLight = "#ffffff";
        break;
      case "tracksuit":
        pants = shirtDark;
        pantsDark = shadeColor(shirt, 0.6);
        shoe = "#f8fafc";
        sleeveStripe = "#ffffff";
        break;
      case "labcoat":
        armCol = "#f8fafc";
        armDark = "#cbd5e1";
        armLight = "#ffffff";
        break;
      case "pajamas":
        pants = "#1e2952";
        pantsDark = "#141c3a";
        shoe = "#93c5fd";
        armCol = "#1e2952";
        armDark = "#141c3a";
        armLight = "#2c3d75";
        cuffCol = "#93c5fd";
        break;
      case "trench":
        pants = "#473c33";
        pantsDark = "#302720";
        armCol = "#c6a477";
        armDark = "#a68459";
        armLight = "#d8bc94";
        break;
      case "varsity":
        armCol = "#f5efe6";
        armDark = "#d8ccb8";
        armLight = "#ffffff";
        cuffCol = shirtDark;
        break;
      case "dino_onesie":
        pants = "#4ade80";
        pantsDark = "#22c55e";
        shoe = "#16a34a";
        armCol = "#4ade80";
        armDark = "#22c55e";
        armLight = "#86efac";
        break;
      case "panda_onesie":
        pants = "#1e222a";
        pantsDark = "#11141a";
        shoe = "#11141a";
        armCol = "#1e222a";
        armDark = "#11141a";
        armLight = "#333a47";
        break;
      case "kimono":
        pants = shirtDark;
        pantsDark = shadeColor(shirt, 0.62);
        shoe = "#7c5334";
        cuffCol = "#f5b942";
        break;
      case "tuxedo":
        pants = "#171a21";
        pantsDark = "#0d0f14";
        shoe = "#090a0e";
        armCol = "#171a21";
        armDark = "#0d0f14";
        armLight = "#2c3342";
        cuffCol = "#f8fafc";
        break;
      case "pirate":
        pants = "#26232a";
        pantsDark = "#161419";
        shoe = "#45281a";
        armCol = "#b91c1c";
        armDark = "#7f1d1d";
        armLight = "#dc2626";
        cuffCol = "#f5b942";
        break;
      case "wizard_robe":
        pants = "#1d1348";
        pantsDark = "#120b30";
        shoe = "#312e81";
        armCol = "#2e1f6b";
        armDark = "#1d1348";
        armLight = "#4338ca";
        cuffCol = "#facc15";
        break;
      case "knight":
        pants = "#94a3b8";
        pantsDark = "#64748b";
        shoe = "#475569";
        armCol = "#cbd5e1";
        armDark = "#94a3b8";
        armLight = "#f1f5f9";
        handCol = "#94a3b8";
        break;
      case "samurai":
        pants = "#1e222b";
        pantsDark = "#12151c";
        shoe = "#45281a";
        armCol = "#b91c1c";
        armDark = "#7f1d1d";
        armLight = "#dc2626";
        cuffCol = "#f5b942";
        break;
      case "mecha":
        pants = "#334155";
        pantsDark = "#1e293b";
        shoe = "#0f172a";
        armCol = "#eef2f7";
        armDark = "#94a3b8";
        armLight = "#ffffff";
        handCol = "#334155";
        cuffCol = "#22d3ee";
        break;
      case "velvet_suit":
        pants = "#3b0a18";
        pantsDark = "#26050f";
        shoe = "#1a1110";
        armCol = "#6b122b";
        armDark = "#4a0b1d";
        armLight = "#8f1d3d";
        cuffCol = "#f5b942";
        break;
      case "steampunk":
        pants = "#3b2416";
        pantsDark = "#26160d";
        shoe = "#1f120b";
        armCol = "#8c4a27";
        armDark = "#633219";
        armLight = "#ad6239";
        cuffCol = "#f5b942";
        break;
      case "hanfu":
        pants = "#e8f3ee";
        pantsDark = "#c6dfd5";
        shoe = "#34a889";
        armCol = "#34a889";
        armDark = "#247d65";
        armLight = "#6ee7c8";
        cuffCol = "#f8f4e8";
        break;
      case "pharaoh":
        pants = "#f1f5f9";
        pantsDark = "#cbd5e1";
        shoe = "#d97706";
        armCol = "#f8fafc";
        armDark = "#e2e8f0";
        armLight = "#ffffff";
        cuffCol = "#facc15";
        break;
      case "cyber_samurai":
        pants = "#11131b";
        pantsDark = "#090b10";
        shoe = "#0f172a";
        armCol = "#181a24";
        armDark = "#0f1118";
        armLight = "#272b3b";
        cuffCol = "#22d3ee";
        break;
      case "celestial_robe":
        pants = "#11132b";
        pantsDark = "#090a1a";
        shoe = "#312e81";
        armCol = "#191c40";
        armDark = "#11132b";
        armLight = "#2a2e63";
        cuffCol = "#a855f7";
        break;
      case "lava_plate":
        pants = "#1f1d24";
        pantsDark = "#121016";
        shoe = "#0e0c11";
        armCol = "#26232d";
        armDark = "#17151c";
        armLight = "#3a3545";
        handCol = "#26232d";
        cuffCol = "#ea580c";
        break;
      case "hologram_suit":
        pants = "#1e274a";
        pantsDark = "#131933";
        shoe = "#0e7490";
        armCol = "#22d3ee";
        armDark = "#6366f1";
        armLight = "#a5f3fc";
        cuffCol = "#e0f2fe";
        break;
      default:
        break;
    }

    return {
      pants,
      pantsDark,
      shoe,
      armCol,
      armDark,
      armLight,
      handCol,
      cuffCol,
      sleeveStripe,
    };
  }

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

  // Wing accessory layer drawn behind torso on down/left/right and across back on up
  function drawWingLayer(px, acc, dir, torsoY, isMoving, time) {
    if (acc === "butterfly_wings") {
      // Morpho Fairy Wings: oscillating wing width for smooth 3-stage flap cycle
      const wingW = Math.max(
        2,
        Math.round(4 + Math.sin(time * (isMoving ? 0.024 : 0.013)) * 2.5),
      );
      if (dir === "left" || dir === "right") {
        const backDir = dir === "right" ? -1 : 1;
        const bx = backDir < 0 ? -4 - wingW : 4;
        px(bx - 0.5, torsoY - 2.4, wingW + 1, 7.6, "#0f172a");
        px(bx, torsoY - 1.8, wingW, 4, "#0ea5e9");
        px(bx + 0.5, torsoY + 2.2, Math.max(1.5, wingW - 1), 2.5, "#8b5cf6");
        px(bx + (backDir < 0 ? 0.4 : wingW - 1.4), torsoY - 1.3, 1, 1, "#ffffff");
      } else {
        // Twin symmetrical morpho wings
        px(-5.2 - wingW, torsoY - 2.4, wingW + 0.8, 7.8, "#0f172a");
        px(4.4, torsoY - 2.4, wingW + 0.8, 7.8, "#0f172a");
        px(-4.8 - wingW, torsoY - 1.8, wingW, 4, "#0ea5e9");
        px(4.8, torsoY - 1.8, wingW, 4, "#0ea5e9");
        px(-4.4 - wingW * 0.8, torsoY + 2.2, Math.max(1.5, wingW * 0.8), 2.6, "#8b5cf6");
        px(4.8, torsoY + 2.2, Math.max(1.5, wingW * 0.8), 2.6, "#8b5cf6");
        // White corner wing dots
        px(-4.4 - wingW, torsoY - 1.4, 1.1, 1.1, "#ffffff");
        px(3.3 + wingW, torsoY - 1.4, 1.1, 1.1, "#ffffff");
      }
    } else if (acc === "angel_wings") {
      // Seraphim Feather Wings: crisp layered white feathers with gentle bob & flap
      const bobY = Math.sin(time * 0.006) * 1.2;
      const flap = Math.sin(time * 0.011) * 1.6;
      const wy = torsoY - 2.6 + bobY;
      if (dir === "left" || dir === "right") {
        const bx = dir === "right" ? -10 - flap * 0.6 : 4;
        px(bx, wy, 6 + flap * 0.6, 4.4, "#ffffff");
        px(bx + (dir === "right" ? 0.5 : 1), wy + 4.2, 4.5, 2.2, "#cbd5e1");
        px(bx + (dir === "right" ? 1.5 : 1.5), wy + 6, 3, 1.4, "#e2e8f0");
      } else {
        const span = 5.4 + flap;
        // Left feathered wing
        px(-4.6 - span, wy, span, 3.6, "#ffffff");
        px(-4.6 - span * 0.85, wy + 3.4, span * 0.85, 2.2, "#e2e8f0");
        px(-4.6 - span * 0.65, wy + 5.4, span * 0.65, 1.8, "#cbd5e1");
        // Right feathered wing
        px(4.6, wy, span, 3.6, "#ffffff");
        px(4.6, wy + 3.4, span * 0.85, 2.2, "#e2e8f0");
        px(4.6, wy + 5.4, span * 0.65, 1.8, "#cbd5e1");
      }
    } else if (acc === "cyber_wings") {
      // Hard-Light Neon Wings: 6 detached floating diagonal cyan energy blades
      const alpha = 0.65 + 0.35 * Math.sin(time * 0.007);
      const outer = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
      const core = `rgba(224, 242, 254, ${Math.min(1, alpha + 0.15).toFixed(2)})`;
      for (let i = 0; i < 3; i++) {
        const hover = Math.sin(time * 0.009 + i * 0.6) * 1.5;
        const by = torsoY - 2.8 + i * 2.5 + hover;
        const len = 5.4 - i * 0.9;
        if (dir === "left" || dir === "right") {
          const sx = dir === "right" ? -5.5 - len - i * 0.4 : 5.5 + i * 0.4;
          px(sx, by, len, 1.5, outer);
          px(sx + 0.7, by + 0.35, len - 1.4, 0.7, core);
        } else {
          // Left 3 blades
          const lx = -5.6 - len - (2 - i) * 0.6;
          px(lx, by, len, 1.5, outer);
          px(lx + 0.7, by + 0.35, len - 1.4, 0.7, core);
          // Right 3 blades
          const rx = 5.6 + (2 - i) * 0.6;
          px(rx, by, len, 1.5, outer);
          px(rx + 0.7, by + 0.35, len - 1.4, 0.7, core);
        }
      }
    }
  }

  // Back accessory layer drawn behind head (orbit_planet, floating_candles back arc, headband tails)
  function drawAccessoryBack(px, acc, dir, headY, time) {
    if (acc === "orbit_planet") {
      const ang = time * 0.0032;
      if (Math.sin(ang) < 0) {
        const ox = Math.cos(ang) * 9.5;
        const oy = headY + 1.8 + Math.sin(ang) * 3.4;
        px(ox - 2.6, oy - 0.5, 5.2, 1, "#fde047");
        px(ox - 1.5, oy - 1.5, 3, 3, "#38bdf8");
        px(ox - 1, oy - 1, 1.2, 1, "#bae6fd");
      }
    } else if (acc === "floating_candles") {
      for (let i = 0; i < 3; i++) {
        const ang = time * 0.0022 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) < 0) {
          const cx = Math.cos(ang) * 8.4;
          const cy = headY - 4.2 + Math.sin(ang) * 2.4;
          const flick = Math.floor(time / 110 + i) % 2 === 0;
          px(cx - 0.9, cy, 1.8, 3.2, "#f8fafc");
          px(cx - 0.6, cy - 1.6, 1.2, 1.6, flick ? "#facc15" : "#f97316");
          px(cx - 0.3, cy - 1.2, 0.6, 0.8, "#ffffff");
        }
      }
    } else if (acc === "headband" && dir === "down") {
      const fl = Math.sin(time * 0.01) * 0.7;
      px(5, headY + 1.8, 2.4, 1.2, "#b91c1c");
      px(6.2 + fl, headY + 2.8, 1.8, 2, "#dc2626");
    }
  }

  // Front accessory layer (12 existing + 22 new = 34 non-'none' accessories)
  function drawAccessory(px, acc, dir, headY, time) {
    if (!acc || acc === "none") return;

    if (acc === "glasses") {
      if (dir === "down") {
        px(-4.2, headY + 3.4, 3.6, 3.2, "#222630");
        px(0.6, headY + 3.4, 3.6, 3.2, "#222630");
        px(-0.8, headY + 4.4, 1.6, 1, "#222630");
        px(-3.5, headY + 4, 2.2, 2, "rgba(180, 232, 255, 0.55)");
        px(1.3, headY + 4, 2.2, 2, "rgba(180, 232, 255, 0.55)");
        px(-3.3, headY + 4.1, 0.9, 0.8, "#ffffff");
        px(1.5, headY + 4.1, 0.9, 0.8, "#ffffff");
      } else if (dir === "left") {
        px(-5, headY + 3.5, 3.4, 3, "#222630");
        px(-4.3, headY + 4.1, 2, 1.8, "rgba(180, 232, 255, 0.55)");
        px(-1.6, headY + 4.3, 3, 0.9, "#222630");
      } else if (dir === "right") {
        px(1.6, headY + 3.5, 3.4, 3, "#222630");
        px(2.3, headY + 4.1, 2, 1.8, "rgba(180, 232, 255, 0.55)");
        px(-1.4, headY + 4.3, 3, 0.9, "#222630");
      }
    } else if (acc === "sunglasses") {
      if (dir === "down") {
        px(-4.6, headY + 3.4, 4.1, 3.1, "#0f172a");
        px(0.5, headY + 3.4, 4.1, 3.1, "#0f172a");
        px(-0.6, headY + 4.1, 1.2, 1, "#0f172a");
        px(-3.9, headY + 3.9, 1.4, 0.8, "#38bdf8");
        px(-3.1, headY + 4.7, 0.9, 0.7, "#ffffff");
        px(1.2, headY + 3.9, 1.4, 0.8, "#38bdf8");
        px(2, headY + 4.7, 0.9, 0.7, "#ffffff");
      } else if (dir === "left") {
        px(-5.2, headY + 3.4, 3.8, 3, "#0f172a");
        px(-4.5, headY + 4, 1.3, 0.9, "#38bdf8");
        px(-1.4, headY + 4.1, 3.2, 1, "#0f172a");
      } else if (dir === "right") {
        px(1.4, headY + 3.4, 3.8, 3, "#0f172a");
        px(2.3, headY + 4, 1.3, 0.9, "#38bdf8");
        px(-1.8, headY + 4.1, 3.2, 1, "#0f172a");
      }
    } else if (acc === "headphones") {
      px(-6, headY - 2.6, 12, 1.6, "#2d3748");
      px(-4.5, headY - 3.2, 9, 1.2, "#4a5568");
      if (dir === "down" || dir === "up") {
        px(-6.8, headY + 2, 2, 4.5, "#2d3748");
        px(4.8, headY + 2, 2, 4.5, "#2d3748");
        px(-6.5, headY + 3, 1.2, 2.5, "#38d9a9");
        px(5.3, headY + 3, 1.2, 2.5, "#38d9a9");
      } else {
        px(-1.5, headY + 2, 3.2, 4.4, "#2d3748");
        px(-0.8, headY + 2.8, 1.8, 2.8, "#38d9a9");
      }
    } else if (acc === "cat_ears") {
      px(-5, headY - 2, 10, 1, "#26232a");
      px(-5.5, headY - 4.8, 3.2, 3, "#26232a");
      px(-4.8, headY - 5.6, 1.8, 1.2, "#26232a");
      px(-4.7, headY - 4, 1.6, 1.8, "#f79cb4");
      px(2.3, headY - 4.8, 3.2, 3, "#26232a");
      px(3, headY - 5.6, 1.8, 1.2, "#26232a");
      px(3.1, headY - 4, 1.6, 1.8, "#f79cb4");
    } else if (acc === "cap") {
      const capColor = "#d94848";
      const capDark = "#a62c2c";
      px(-5.8, headY - 2.8, 11.6, 3.6, capColor);
      px(-4, headY - 3.4, 8, 1.2, "#f06565");
      if (dir === "down") {
        px(-6.5, headY + 0.4, 13, 1.8, capDark);
        px(-1.5, headY - 1.8, 3, 1.6, "#fff3bf");
      } else if (dir === "up") {
        px(-5.8, headY + 0.2, 11.6, 1.6, capDark);
        px(-1.5, headY + 0.3, 3, 1.2, "#e9ecef");
      } else if (dir === "left") {
        px(-8.4, headY + 0.4, 7, 1.6, capDark);
      } else {
        px(1.4, headY + 0.4, 7, 1.6, capDark);
      }
    } else if (acc === "flower") {
      const sway = Math.sin(time * 0.008) * 0.5;
      px(-0.6, headY - 5.2, 1.2, 3.6, "#22c55e");
      px(-2.8 + sway * 0.4, headY - 4.2, 2.4, 1.2, "#4ade80");
      px(0.5 + sway * 0.4, headY - 4.2, 2.4, 1.2, "#16a34a");
      px(-2.2 + sway, headY - 7.6, 4.4, 2.4, "#fef08a");
      px(-1.1 + sway, headY - 8.4, 2.2, 4, "#fef08a");
      px(-0.9 + sway, headY - 7, 1.8, 1.6, "#f97316");
    } else if (acc === "beanie") {
      px(-5.8, headY - 3.6, 11.6, 3.8, "#e06c4b");
      px(-4.5, headY - 4.6, 9, 1.6, "#ef8566");
      px(-6.2, headY - 0.5, 12.4, 2, "#f5efe6");
      px(-4.2, headY - 0.5, 1.1, 2, "#d8ccb8");
      px(-1, headY - 0.5, 1.1, 2, "#d8ccb8");
      px(2.4, headY - 0.5, 1.1, 2, "#d8ccb8");
      px(-1.8, headY - 6.8, 3.6, 2.4, "#f8fafc");
      px(-1.1, headY - 7.3, 2.2, 1, "#e2e8f0");
    } else if (acc === "beret") {
      const tilt = dir === "left" ? -1.2 : 1.2;
      px(-6.4 + tilt * 0.5, headY - 3.4, 12.8, 2.6, "#7c3aed");
      px(-5 + tilt, headY - 4.6, 10, 2, "#8b5cf6");
      px(-2.6 + tilt, headY - 4.2, 4.6, 1, "#c4b5fd");
      px(-5.4, headY - 1.1, 10.8, 1.3, "#5b21b6");
      px(-0.5 + tilt, headY - 5.6, 1.2, 1.3, "#5b21b6");
    } else if (acc === "coffee_hat") {
      px(-5.6, headY - 1.8, 11.2, 1.1, "#334155");
      px(-2.6, headY - 6.2, 5.2, 4.6, "#fff7ed");
      px(-2.2, headY - 5.6, 4.4, 1.1, "#6f4225");
      px(-2.6, headY - 2.6, 5.2, 1, "#e2e8f0");
      px(2.5, headY - 5.2, 1.4, 2.6, "#fff7ed");
      px(2.7, headY - 4.7, 0.7, 1.6, "#334155");
      const stOff = (time * 0.008) % 3.4;
      px(
        -0.8 + Math.sin(time * 0.01) * 0.6,
        headY - 7.4 - stOff,
        1.3,
        1.3,
        "rgba(255,255,255,0.85)",
      );
    } else if (acc === "wizard_hat") {
      px(-7.4, headY - 1.4, 14.8, 2, "#1e1b4b");
      px(-5.6, headY - 2.5, 11.2, 1.4, "#f5b942");
      px(-4.6, headY - 5.2, 9.2, 3, "#312e81");
      px(-3.2, headY - 7.6, 6.4, 2.8, "#312e81");
      px(-1.8, headY - 9.6, 4.2, 2.4, "#1e1b4b");
      px(0.8, headY - 10.6, 2.6, 1.6, "#312e81");
      px(-2.4, headY - 4.6, 1.3, 1.3, "#fde047");
      px(1.5, headY - 6.4, 1.2, 1.2, "#fef08a");
      if (Math.floor(time / 400) % 2 === 0) {
        px(-0.6, headY - 8.2, 1.1, 1.1, "#fde047");
      }
    } else if (acc === "crown") {
      px(-4.8, headY - 3.2, 9.6, 2.2, "#eab308");
      px(-4.8, headY - 5.4, 2.1, 2.6, "#facc15");
      px(-1.2, headY - 6.2, 2.4, 3.4, "#fef08a");
      px(2.7, headY - 5.4, 2.1, 2.6, "#facc15");
      px(-4.8, headY - 1.8, 9.6, 1, "#ca8a04");
      px(-0.8, headY - 3.6, 1.6, 1.6, "#ef4444");
      px(-3.6, headY - 3.3, 1.1, 1.1, "#38bdf8");
      px(2.5, headY - 3.3, 1.1, 1.1, "#38bdf8");
    } else if (acc === "halo") {
      const hBob = Math.sin(time * 0.006) * 0.9;
      px(-5.2, headY - 6.8 + hBob, 10.4, 2.4, "rgba(253, 224, 71, 0.32)");
      px(-4.4, headY - 6.4 + hBob, 8.8, 1.6, "#facc15");
      px(-3.2, headY - 6.2 + hBob, 6.4, 1, "#fffbeb");
      px(-2.4, headY - 5.7 + hBob, 4.8, 0.7, "rgba(30, 27, 41, 0.45)");
    } else if (acc === "bandaid") {
      // Cute pixel bandage stuck neatly on cheek
      if (dir === "down") {
        px(1.6, headY + 5.7, 3.1, 1.5, "#e8b482");
        px(2.6, headY + 5.9, 1.1, 1.1, "#fef3c7");
      } else if (dir === "left") {
        px(-4.4, headY + 5.7, 2.8, 1.5, "#e8b482");
        px(-3.5, headY + 5.9, 1, 1.1, "#fef3c7");
      } else if (dir === "right") {
        px(1.6, headY + 5.7, 2.8, 1.5, "#e8b482");
        px(2.5, headY + 5.9, 1, 1.1, "#fef3c7");
      }
    } else if (acc === "blush_stickers") {
      // Tiny golden pixel star stickers sparkling on cheeks
      const col = Math.floor(time / 350) % 2 === 0 ? "#facc15" : "#fef08a";
      if (dir === "down") {
        px(-4.4, headY + 5.5, 1.8, 1.8, col);
        px(-3.9, headY + 5.1, 0.8, 2.6, col);
        px(2.6, headY + 5.5, 1.8, 1.8, col);
        px(3.1, headY + 5.1, 0.8, 2.6, col);
      } else if (dir === "left") {
        px(-4.4, headY + 5.5, 1.8, 1.8, col);
        px(-3.9, headY + 5.1, 0.8, 2.6, col);
      } else if (dir === "right") {
        px(2.6, headY + 5.5, 1.8, 1.8, col);
        px(3.1, headY + 5.1, 0.8, 2.6, col);
      }
    } else if (acc === "headband") {
      // Crimson focus headband tied around forehead with fluttering tails
      const fl = Math.sin(time * 0.01) * 0.8;
      px(-5.5, headY + 1.1, 11, 1.6, "#dc2626");
      px(-4, headY + 1.3, 8, 0.7, "#f87171");
      if (dir === "up") {
        px(-1.3, headY + 0.9, 2.6, 2, "#991b1b");
        px(-3 + fl * 0.5, headY + 2.6, 1.6, 3.2, "#dc2626");
        px(1.4 + fl * 0.5, headY + 2.6, 1.6, 3.6, "#b91c1c");
      } else if (dir === "left") {
        px(4.8, headY + 1.1, 2.4, 1.5, "#b91c1c");
        px(6.6, headY + 1.8 + fl, 2.2, 1.4, "#dc2626");
      } else if (dir === "right") {
        px(-7.2, headY + 1.1, 2.4, 1.5, "#b91c1c");
        px(-8.8, headY + 1.8 + fl, 2.2, 1.4, "#dc2626");
      }
    } else if (acc === "bucket_hat") {
      // Relaxed cream-sage canvas bucket hat with sloped brim
      px(-5.2, headY - 3.6, 10.4, 3.2, "#8fa888");
      px(-4.6, headY - 4.2, 9.2, 1.2, "#a8bf9f");
      px(-5.4, headY - 1.2, 10.8, 1, "#f5efe6");
      px(-7.4, headY - 0.3, 14.8, 1.9, "#748f6e");
      px(-6.8, headY + 0.8, 13.6, 0.9, "#5e7659");
    } else if (acc === "monocle") {
      // Polished golden single eyepiece with delicate pixel chain
      if (dir === "down") {
        px(0.6, headY + 3.2, 3.6, 3.4, "#f5b942");
        px(1.3, headY + 3.9, 2.2, 2, "rgba(186, 230, 253, 0.5)");
        px(1.5, headY + 4, 0.8, 0.8, "#ffffff");
        // Hanging gold chain
        px(4.2, headY + 5.6, 0.8, 1.6, "#f5b942");
        px(4.6, headY + 7, 0.8, 1.6, "#eab308");
      } else if (dir === "right") {
        px(1.6, headY + 3.2, 3.4, 3.2, "#f5b942");
        px(2.2, headY + 3.8, 2.1, 2, "rgba(186, 230, 253, 0.5)");
        px(1.4, headY + 6, 0.8, 2.2, "#f5b942");
      } else if (dir === "left") {
        px(-5, headY + 3.2, 3.4, 3.2, "#f5b942");
        px(-4.3, headY + 3.8, 2.1, 2, "rgba(186, 230, 253, 0.5)");
        px(-2.2, headY + 6, 0.8, 2.2, "#f5b942");
      }
    } else if (acc === "glasses_3d") {
      // Classic white frames with red left & cyan right lenses
      if (dir === "down") {
        px(-4.8, headY + 3.2, 9.6, 3.3, "#f8fafc");
        px(-4.1, headY + 3.8, 3.3, 2.1, "#ef4444");
        px(0.8, headY + 3.8, 3.3, 2.1, "#06b6d4");
        px(-0.8, headY + 5, 1.6, 1.5, "rgba(0,0,0,0)");
      } else if (dir === "left") {
        px(-5.2, headY + 3.2, 4, 3.2, "#f8fafc");
        px(-4.6, headY + 3.8, 2.8, 2, "#ef4444");
        px(-1.2, headY + 4, 3.6, 1.1, "#f8fafc");
      } else if (dir === "right") {
        px(1.2, headY + 3.2, 4, 3.2, "#f8fafc");
        px(1.8, headY + 3.8, 2.8, 2, "#06b6d4");
        px(-2.4, headY + 4, 3.6, 1.1, "#f8fafc");
      }
    } else if (acc === "pixel_shades") {
      // Bold stepped blocky 8-bit black shades with white specular pixels
      if (dir === "down") {
        px(-5.2, headY + 3.2, 10.4, 1.3, "#090b10");
        px(-4.6, headY + 4.3, 3.8, 1.8, "#090b10");
        px(0.8, headY + 4.3, 3.8, 1.8, "#090b10");
        px(-3.6, headY + 5.7, 2.2, 0.9, "#090b10");
        px(1.4, headY + 5.7, 2.2, 0.9, "#090b10");
        // Stepped white specular pixels
        px(-3.9, headY + 3.8, 1.1, 1.1, "#ffffff");
        px(-2.8, headY + 4.8, 1.1, 1.1, "#ffffff");
        px(1.5, headY + 3.8, 1.1, 1.1, "#ffffff");
        px(2.6, headY + 4.8, 1.1, 1.1, "#ffffff");
      } else if (dir === "left") {
        px(-5.4, headY + 3.2, 4.4, 2.8, "#090b10");
        px(-4.6, headY + 3.8, 1.1, 1.1, "#ffffff");
        px(-1, headY + 3.7, 3.4, 1.1, "#090b10");
      } else if (dir === "right") {
        px(1, headY + 3.2, 4.4, 2.8, "#090b10");
        px(3.5, headY + 3.8, 1.1, 1.1, "#ffffff");
        px(-2.4, headY + 3.7, 3.4, 1.1, "#090b10");
      }
    } else if (acc === "chef_hat") {
      // Tall pleated puffy white pixel chef toque
      px(-5.4, headY - 2.6, 10.8, 2.6, "#e2e8f0");
      px(-6.4, headY - 6.6, 12.8, 4.4, "#ffffff");
      px(-5.2, headY - 8.2, 10.4, 2.4, "#ffffff");
      px(-3.2, headY - 9, 6.4, 1.4, "#f8fafc");
      // Subtle vertical pleat lines
      px(-2.8, headY - 6.4, 0.9, 3.4, "#cbd5e1");
      px(0, headY - 7.2, 0.9, 4.2, "#cbd5e1");
      px(2.4, headY - 6.4, 0.9, 3.4, "#cbd5e1");
    } else if (acc === "bunny_ears") {
      // Tall white rabbit ears with pink inner pixels & gentle sway
      const sway = Math.sin(time * 0.007) * 0.7;
      px(-4.8, headY - 2, 9.6, 1, "#e2e8f0");
      // Left ear (upright)
      px(-4.5 + sway * 0.4, headY - 9.2, 2.8, 7.6, "#f8fafc");
      px(-3.8 + sway * 0.4, headY - 8.2, 1.4, 5.4, "#fda4af");
      // Right ear (playfully tipped)
      px(1.7 - sway * 0.4, headY - 8.8, 2.8, 7.2, "#f8fafc");
      px(2.4 - sway * 0.4, headY - 7.8, 1.4, 5, "#fda4af");
      px(3.2 - sway * 0.6, headY - 9.2, 2.1, 2, "#f8fafc");
    } else if (acc === "cowboy_hat") {
      // Warm saddle-leather wide-brim hat accented with gold band
      px(-8.2, headY - 1.3, 16.4, 1.8, "#6f3f1d");
      px(-8.4, headY - 2.1, 2.2, 1.2, "#92582c");
      px(6.2, headY - 2.1, 2.2, 1.2, "#92582c");
      px(-5.2, headY - 4.8, 10.4, 3.6, "#92582c");
      px(-4.2, headY - 5.6, 3.2, 1.4, "#a66838");
      px(1, headY - 5.6, 3.2, 1.4, "#a66838");
      px(-5.2, headY - 2.2, 10.4, 1.1, "#f5b942"); // Gold band
    } else if (acc === "shiba_ears") {
      // Fluffy golden-tan Shiba Inu dog ears with cream inner fur
      px(-5.8, headY - 4.8, 3.6, 3.4, "#d98a3c");
      px(-5, headY - 5.8, 2, 1.4, "#b96b24");
      px(-4.8, headY - 4, 1.8, 2, "#fef3c7");
      px(2.2, headY - 4.8, 3.6, 3.4, "#d98a3c");
      px(3, headY - 5.8, 2, 1.4, "#b96b24");
      px(3, headY - 4, 1.8, 2, "#fef3c7");
    } else if (acc === "grad_cap") {
      // Flat academic mortarboard cap with dangling golden tassel
      const sw = Math.sin(time * 0.008) * 0.6;
      px(-5, headY - 2.4, 10, 2.2, "#1e2430");
      px(-7.4, headY - 4.2, 14.8, 2, "#0f172a");
      px(-5.6, headY - 4.8, 11.2, 1.1, "#334155");
      px(-0.8, headY - 4.5, 1.6, 1, "#facc15"); // Center button
      // Dangling tassel
      px(4.8, headY - 3.6, 1.1, 3.2, "#facc15");
      px(4.6 + sw, headY - 0.8, 1.5, 2.4, "#eab308");
    } else if (acc === "santa_hat") {
      // Crimson winter hat with fluffy white trim & hanging pom-pom
      const side = dir === "left" ? 1 : -1;
      px(-6.2, headY - 1.6, 12.4, 2.3, "#f8fafc");
      px(-5.4, headY - 4.6, 10.8, 3.2, "#dc2626");
      px(-3.6, headY - 6.8, 7.6, 2.6, "#dc2626");
      px(side * -1 - 1.4, headY - 7.8, 5, 2.2, "#b91c1c");
      // Drooping tip + pom-pom
      px(side < 0 ? 3.2 : -6.4, headY - 5.8, 3.2, 2.6, "#dc2626");
      px(side < 0 ? 4.8 : -7.6, headY - 4.2, 2.8, 2.8, "#ffffff");
    } else if (acc === "frog_hood") {
      // Cute bright green frog hat with twin white pixel eyes on top
      px(-6, headY - 3.2, 12, 3.4, "#22c55e");
      px(-4.8, headY - 4, 9.6, 1.6, "#4ade80");
      // Twin raised frog eye domes
      px(-4.8, headY - 6.4, 3.4, 3, "#22c55e");
      px(1.4, headY - 6.4, 3.4, 3, "#22c55e");
      if (dir !== "up") {
        px(-4.2, headY - 5.8, 2.2, 2, "#ffffff");
        px(2, headY - 5.8, 2.2, 2, "#ffffff");
        px(-3.4, headY - 5.2, 1.1, 1.1, "#0f172a");
        px(2.4, headY - 5.2, 1.1, 1.1, "#0f172a");
        px(-5.2, headY - 2, 1.4, 1, "#fda4af");
        px(3.8, headY - 2, 1.4, 1, "#fda4af");
      }
    } else if (acc === "top_hat") {
      // Tall sleek charcoal gentleman top hat with crimson ribbon band
      px(-7.4, headY - 1.3, 14.8, 1.8, "#1e2430");
      px(-4.8, headY - 8.2, 9.6, 7.2, "#1e2430");
      px(-3.6, headY - 7.8, 2, 6, "#334155"); // Silk sheen
      px(-4.8, headY - 2.8, 9.6, 1.6, "#dc2626"); // Crimson band
    } else if (acc === "duck_hat") {
      // Tiny yellow pixel rubber duck perched atop the head
      const flip = dir === "left" ? -1 : 1;
      px(-3.2, headY - 4.4, 6.4, 3, "#facc15"); // Duck body
      px(-2.2, headY - 3.8, 4.4, 1.6, "#eab308"); // Wing shading
      px(flip > 0 ? 0 : -3.4, headY - 7.2, 3.4, 3.2, "#facc15"); // Duck head
      // Orange bill
      px(flip > 0 ? 3.2 : -5, headY - 5.9, 1.8, 1.3, "#f97316");
      if (dir !== "up") {
        px(flip > 0 ? 1.8 : -2.6, headY - 6.3, 0.9, 0.9, "#0f172a");
      }
    } else if (acc === "pirate_hat") {
      // Dark curved Captain Tricorne with gold trim & white pixel emblem
      px(-7.6, headY - 2.6, 15.2, 2.8, "#1e1b24");
      px(-5.8, headY - 5.4, 11.6, 3.2, "#1e1b24");
      px(-4.2, headY - 6.4, 8.4, 1.4, "#2d2938");
      // Gold edging
      px(-7.6, headY - 3, 15.2, 0.9, "#f5b942");
      px(-4.2, headY - 6.4, 8.4, 0.8, "#f5b942");
      if (dir !== "up") {
        // White pixel skull emblem
        px(-1.3, headY - 4.8, 2.6, 2, "#f8fafc");
        px(-0.8, headY - 4.2, 0.6, 0.6, "#1e1b24");
        px(0.2, headY - 4.2, 0.6, 0.6, "#1e1b24");
      }
    } else if (acc === "viking_helm") {
      // Iron dome helmet fitted with twin curved ivory horns
      px(-5.6, headY - 4.2, 11.2, 4.4, "#94a3b8");
      px(-4.4, headY - 5.4, 8.8, 1.8, "#cbd5e1");
      px(-6, headY - 0.6, 12, 1.5, "#64748b");
      px(-0.8, headY - 5.2, 1.6, 5.8, "#64748b");
      // Curved ivory horns
      px(-7.8, headY - 3.4, 2.4, 2, "#f8f4e3");
      px(-9, headY - 5.8, 2.2, 3, "#f8f4e3");
      px(-8.2, headY - 7.4, 1.8, 2, "#e2dac2");
      px(5.4, headY - 3.4, 2.4, 2, "#f8f4e3");
      px(6.8, headY - 5.8, 2.2, 3, "#f8f4e3");
      px(6.4, headY - 7.4, 1.8, 2, "#e2dac2");
    } else if (acc === "vr_headset") {
      // Sleek charcoal VR visor with animated glowing cyan light bar
      const scan = Math.sin(time * 0.008) * 2.2;
      px(-5.8, headY + 3.1, 11.6, 2.6, "#334155");
      if (dir === "down") {
        px(-5.4, headY + 2.6, 10.8, 4.2, "#1e293b");
        px(-4.6, headY + 3.2, 9.2, 3, "#0f172a");
        px(-4.2, headY + 4.2, 8.4, 1.1, "#0891b2");
        px(-1.4 + scan, headY + 4, 2.8, 1.4, "#67e8f9");
      } else if (dir === "left") {
        px(-6.4, headY + 2.6, 4.8, 4.2, "#1e293b");
        px(-6.2, headY + 4, 2.2, 1.4, "#22d3ee");
      } else if (dir === "right") {
        px(1.6, headY + 2.6, 4.8, 4.2, "#1e293b");
        px(4, headY + 4, 2.2, 1.4, "#22d3ee");
      }
    } else if (acc === "devil_horns") {
      // Curved crimson pixel horns with bright highlight tips
      px(-5.4, headY - 4.4, 2.4, 2.6, "#b91c1c");
      px(-6.2, headY - 6.4, 2.2, 2.4, "#dc2626");
      px(-5.2, headY - 7.4, 1.6, 1.4, "#fb7185");
      px(3, headY - 4.4, 2.4, 2.6, "#b91c1c");
      px(4, headY - 6.4, 2.2, 2.4, "#dc2626");
      px(3.6, headY - 7.4, 1.6, 1.4, "#fb7185");
    } else if (acc === "astro_helmet") {
      // Translucent glass bubble dome with sky-blue reflective visor arc & gold collar
      px(-6.8, headY - 2.6, 13.6, 12, "rgba(186, 230, 253, 0.22)");
      px(-5.6, headY - 3.6, 11.2, 1.4, "rgba(224, 242, 254, 0.62)");
      px(-7.2, headY - 1.8, 1.2, 10.6, "rgba(224, 242, 254, 0.56)");
      px(6, headY - 1.8, 1.2, 10.6, "rgba(224, 242, 254, 0.56)");
      // Specular glass curved arc highlight
      px(-4.8, headY - 1.8, 3.6, 1.2, "rgba(255, 255, 255, 0.72)");
      px(-5.4, headY - 0.6, 1.4, 2.8, "rgba(186, 230, 253, 0.65)");
      // Gold collar seal
      px(-5.8, headY + 8.6, 11.6, 1.5, "#f5b942");
    } else if (acc === "orbit_planet") {
      // Front half of smooth elliptical planetary orbit around avatar head
      const ang = time * 0.0032;
      if (Math.sin(ang) >= 0) {
        const ox = Math.cos(ang) * 9.5;
        const oy = headY + 1.8 + Math.sin(ang) * 3.4;
        px(ox - 3.1, oy - 0.4, 6.2, 1.1, "#fde047");
        px(ox - 1.7, oy - 1.7, 3.4, 3.4, "#38bdf8");
        px(ox - 1, oy - 1.1, 1.3, 1.1, "#e0f2fe");
        px(ox - 2.4, oy + 0.2, 4.8, 0.9, "#facc15");
      }
    } else if (acc === "opera_mask") {
      // Porcelain-white masquerade half-mask covering right half of face with gold trim
      if (dir === "down") {
        px(0, headY + 2, 5.1, 5.2, "#f8fafc");
        px(0, headY + 2, 0.8, 5.2, "#f5b942");
        px(0.8, headY + 2, 4.2, 0.8, "#f5b942");
        px(1.3, headY + 4, 1.9, 1.7, "#1e293b"); // Eye cutout
      } else if (dir === "right") {
        px(0.8, headY + 2, 4.3, 5.2, "#f8fafc");
        px(0.8, headY + 2, 0.9, 5.2, "#f5b942");
        px(2.1, headY + 4, 1.8, 1.7, "#1e293b");
      }
    } else if (acc === "steampunk_goggles") {
      // Forehead-strapped brass goggles with emerald-green asymmetrical lenses
      px(-5.6, headY + 0.4, 11.2, 1.4, "#633219");
      if (dir === "down") {
        px(-4.4, headY - 0.6, 3.8, 3.2, "#d97706");
        px(0.7, headY - 0.8, 4.1, 3.5, "#f5b942");
        px(-3.6, headY + 0.1, 2.2, 1.8, "#10b981");
        px(1.5, headY, 2.5, 2, "#34d399");
        px(-3.3, headY + 0.3, 0.8, 0.7, "#d1fae5");
        px(1.8, headY + 0.2, 0.9, 0.8, "#ffffff");
      } else if (dir === "left") {
        px(-5.4, headY - 0.6, 3.8, 3.2, "#d97706");
        px(-4.6, headY + 0.1, 2.2, 1.8, "#10b981");
      } else if (dir === "right") {
        px(1.6, headY - 0.6, 3.8, 3.2, "#f5b942");
        px(2.4, headY + 0.1, 2.2, 1.8, "#34d399");
      }
    } else if (acc === "laurel_wreath") {
      // Sculpted golden olive-leaf crown wrapping cleanly around head in all 4 directions
      px(-5.8, headY - 1.2, 11.6, 1.4, "#ca8a04");
      px(-6.2, headY - 2.6, 2.2, 2.2, "#facc15");
      px(4, headY - 2.6, 2.2, 2.2, "#facc15");
      px(-3.8, headY - 2.8, 2, 1.8, "#fde047");
      px(1.8, headY - 2.8, 2, 1.8, "#fde047");
      px(-1.2, headY - 2.1, 2.4, 1.3, "#f5b942");
    } else if (acc === "floating_candles") {
      // Front half of 3 orbiting miniature white wax candles with 2-frame flickering flames
      for (let i = 0; i < 3; i++) {
        const ang = time * 0.0022 + (i * Math.PI * 2) / 3;
        if (Math.sin(ang) >= 0) {
          const cx = Math.cos(ang) * 8.4;
          const cy = headY - 4.2 + Math.sin(ang) * 2.4;
          const flick = Math.floor(time / 110 + i) % 2 === 0;
          px(cx - 1, cy, 2, 3.4, "#ffffff");
          px(cx - 1, cy + 2.4, 2, 1, "#cbd5e1");
          px(cx - 0.7, cy - 1.8, 1.4, 1.8, flick ? "#facc15" : "#f97316");
          px(cx - 0.35, cy - 1.2, 0.7, 0.9, "#fef9c3");
        }
      }
    } else if (acc === "storm_cloud") {
      // Puffy dark-slate pixel cloud bobbing overhead with falling raindrops & periodic lightning flash
      const cBob = Math.sin(time * 0.005) * 1.5;
      const cy = headY - 8.2 + cBob;
      const flashOn = time % 2800 < 90;
      px(-6.6, cy + 1.2, 13.2, 3.4, "#475569");
      px(-4.8, cy - 0.6, 9.6, 2.6, "#64748b");
      px(-2.2, cy - 1.4, 4.8, 1.6, "#94a3b8");
      // Underside lighting up bright yellow during 90ms lightning flash
      px(-5.8, cy + 3.6, 11.6, 1.2, flashOn ? "#fde047" : "#334155");
      if (flashOn) {
        // Crisp tiny lightning bolt pixel below cloud
        px(-0.6, cy + 4.8, 1.6, 1.8, "#fde047");
        px(-1.4, cy + 6.4, 1.6, 1.6, "#fef08a");
        px(-0.6, cy + 7.8, 1.2, 1.4, "#ffffff");
      }
      // 3 staggered 1x2 sky-blue raindrops falling 10px below cloud
      for (let r = 0; r < 3; r++) {
        const dropOff = ((time * 0.014 + r * 3.4) % 9.5);
        px(-3.6 + r * 3.4, cy + 4.8 + dropOff, 0.9, 1.8, "#38bdf8");
      }
    }
  }

  // ---- Pure Procedural 16-Bit Pixel Avatar Renderer ----
  // Draws centered around foot anchor (cx, cy) at pixel unit scale `s` (default 2 = crisp 2px blocks)
  function drawAvatarSprite(ctx, avatar, cx, cy, opts = {}) {
    const s = opts.scale || 2;
    const dir = opts.dir || avatar.dir || "down";
    const state = opts.state || avatar.state || "idle";
    const time = opts.time || 0;
    const emote = opts.emote || null;
    const isMoving = state === "walk";
    const isWorking = state === "working";
    const isCoffee = state === "drinking_coffee";
    const isWaving = emote === "wave";

    const skin = avatar.skinColor || "#f4c7a1";
    const skinDark = shadeColor(skin, 0.86);
    const shirt = avatar.shirtColor || "#3b7dd8";
    const shirtDark = shadeColor(shirt, 0.78);
    const shirtLight = shadeColor(shirt, 1.15);
    const hair = avatar.hairColor || "#2b1d14";
    const hairDark = shadeColor(hair, 0.74);
    const hairLight = shadeColor(hair, 1.22);
    const outfitStyle = avatar.outfitStyle || "tee";
    const outline = "#1b1615";
    const pal = getOutfitPalette(
      outfitStyle,
      shirt,
      shirtDark,
      shirtLight,
      skin,
    );

    // Animation offsets
    const walkPhase = isMoving ? Math.sin(time * 0.015) : 0;
    const bob = isMoving
      ? Math.abs(Math.sin(time * 0.015)) * -1.4
      : isWorking
        ? Math.sin(time * 0.022) * 0.35
        : Math.sin(time * 0.004) * 0.4;

    const px = (gx, gy, gw, gh, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(cx + gx * s),
        Math.round(cy + (gy + bob) * s),
        Math.round(gw * s),
        Math.round(gh * s),
      );
    };

    // Soft elliptical ground shadow (doesn't bob)
    if (!opts.noShadow) {
      ctx.fillStyle = "rgba(20, 14, 12, 0.26)";
      ctx.beginPath();
      ctx.ellipse(
        Math.round(cx),
        Math.round(cy + 1 * s),
        6.5 * s,
        2.7 * s,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    const leftLegOff = isMoving ? Math.round(walkPhase * 1.6) : 0;
    const rightLegOff = isMoving ? Math.round(-walkPhase * 1.6) : 0;

    // 1. Legs & Shoes (shortened/tucked if sitting at desk)
    if (!isWorking) {
      if (dir === "left" || dir === "right") {
        px(-2 + leftLegOff, -4, 4, 3, pal.pantsDark);
        px(-2 + leftLegOff, -1, 4, 1.5, pal.shoe);
        px(-2 + rightLegOff, -4, 4, 3, pal.pants);
        px(-2 + rightLegOff, -1, 4, 1.5, pal.shoe);
      } else {
        px(-4, -4 + Math.min(0, leftLegOff), 3.5, 3, pal.pants);
        px(-4, -1 + Math.min(0, leftLegOff), 3.5, 1.5, pal.shoe);
        px(0.5, -4 + Math.min(0, rightLegOff), 3.5, 3, pal.pantsDark);
        px(0.5, -1 + Math.min(0, rightLegOff), 3.5, 1.5, pal.shoe);
      }
    } else {
      // Seated knees
      px(-4, -3, 3.5, 2.5, pal.pants);
      px(0.5, -3, 3.5, 2.5, pal.pantsDark);
    }

    // 2. Back hair layer for long styles (ponytail / bob / curly behind torso when facing down)
    const hairStyle = avatar.hairStyle || "short";
    if (dir === "down") {
      if (hairStyle === "bob") {
        px(-6, -15, 12, 8, hairDark);
      } else if (hairStyle === "ponytail") {
        const sway = Math.round(Math.sin(time * 0.008) * 0.6);
        px(4 + sway, -15, 3, 6, hairDark);
      } else if (hairStyle === "curly") {
        px(-7, -18, 14, 9, hairDark);
      }
    }

    // 3. Torso / Procedural Outfit Style (37 designs) + Wing Layer
    const torsoY = isWorking ? -9 : -10;
    const acc = avatar.accessory || "none";
    if (dir !== "up") {
      drawWingLayer(px, acc, dir, torsoY, isMoving, time);
    }
    drawOutfit(
      px,
      outfitStyle,
      dir,
      torsoY,
      shirt,
      shirtDark,
      shirtLight,
      time,
    );
    if (dir === "up") {
      drawWingLayer(px, acc, dir, torsoY, isMoving, time);
    }

    // 4. Arms (idle, walking swing, rapid typing, waving, or holding coffee)
    const typeL = isWorking ? (Math.floor(time / 95) % 2 === 0 ? -1 : 0) : 0;
    const typeR = isWorking ? (Math.floor(time / 95) % 2 === 1 ? -1 : 0) : 0;

    if (dir === "down" || dir === "up") {
      // Left arm
      if (isWorking) {
        px(-6.5, torsoY + 1, 2, 4, pal.armDark);
        if (pal.sleeveStripe)
          px(-6.1, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
        px(-5.5, torsoY + 4 + typeL, 2.2, 2, pal.handCol);
      } else {
        const armSwingL = isMoving ? Math.round(-walkPhase * 1.2) : 0;
        px(-6.5, torsoY + 0.5 + armSwingL, 2, 4.5, pal.armDark);
        if (pal.sleeveStripe)
          px(-6.1, torsoY + 0.8 + armSwingL, 0.7, 3.6, pal.sleeveStripe);
        if (pal.cuffCol)
          px(-6.5, torsoY + 3.6 + armSwingL, 2, 0.9, pal.cuffCol);
        px(-6.5, torsoY + 4.5 + armSwingL, 2, 1.5, pal.handCol);
      }

      // Right arm
      if (isWaving) {
        const waveOff = Math.sin(time * 0.025) * 1.4;
        px(4.5, torsoY - 3, 2, 4.5, pal.armCol);
        px(4.5 + waveOff * 0.5, torsoY - 5, 2.2, 2.2, pal.handCol);
      } else if (isCoffee && dir === "down") {
        const sip = Math.sin(time * 0.006) > 0.45 ? -1.5 : 0;
        px(4.5, torsoY + 0.5, 2, 4, pal.armCol);
        px(3.5, torsoY + 2 + sip, 2.5, 2, pal.handCol);
        px(4.2, torsoY + 0.8 + sip, 3, 3, "#fff7ed");
        px(4.7, torsoY + 1.1 + sip, 2, 0.9, "#6f4225");
        px(7.0, torsoY + 1.5 + sip, 1, 1.6, "#fff7ed");
      } else if (isWorking) {
        px(4.5, torsoY + 1, 2, 4, pal.armCol);
        if (pal.sleeveStripe) px(5.3, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
        px(3.3, torsoY + 4 + typeR, 2.2, 2, pal.handCol);
      } else {
        const armSwingR = isMoving ? Math.round(walkPhase * 1.2) : 0;
        px(4.5, torsoY + 0.5 + armSwingR, 2, 4.5, pal.armCol);
        if (pal.sleeveStripe)
          px(5.3, torsoY + 0.8 + armSwingR, 0.7, 3.6, pal.sleeveStripe);
        if (pal.cuffCol) px(4.5, torsoY + 3.6 + armSwingR, 2, 0.9, pal.cuffCol);
        px(4.5, torsoY + 4.5 + armSwingR, 2, 1.5, pal.handCol);
      }
    } else {
      // Side arm
      const swing = isMoving ? Math.round(walkPhase * 1.5) : 0;
      const ax = dir === "right" ? -1 + swing : -1 - swing;
      if (isWaving) {
        const waveOff = Math.sin(time * 0.025) * 1.4;
        px(dir === "right" ? 2 : -4, torsoY - 3, 2, 4, pal.armLight);
        px(
          (dir === "right" ? 2.5 : -4.5) + waveOff * 0.4,
          torsoY - 5,
          2,
          2,
          pal.handCol,
        );
      } else if (isCoffee) {
        const fx = dir === "right" ? 3 : -6;
        px(fx, torsoY + 1, 3, 2, pal.handCol);
        px(dir === "right" ? 4.8 : -7.6, torsoY - 0.2, 3, 3, "#fff7ed");
        px(dir === "right" ? 5.2 : -7.2, torsoY + 0.2, 2, 0.9, "#6f4225");
      } else if (isWorking) {
        const fx = dir === "right" ? 2.6 : -5.1;
        px(fx, torsoY + 1.2, 2.5, 3.2, pal.armLight);
        px(
          dir === "right" ? 4.2 : -6.2,
          torsoY + 3.2 + typeL,
          2,
          1.8,
          pal.handCol,
        );
      } else {
        px(ax, torsoY + 1, 2.5, 4, pal.armLight);
        if (pal.sleeveStripe)
          px(ax + 0.9, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
        if (pal.cuffCol) px(ax, torsoY + 3.8, 2.5, 0.8, pal.cuffCol);
        px(ax, torsoY + 4.5, 2.5, 1.5, pal.handCol);
      }
    }

    // 5. Head (+ back accessory layer for 3D orbital effects)
    const headY = torsoY - 9;
    drawAccessoryBack(px, acc, dir, headY, time);

    px(-5, headY, 10, 9, skin);
    px(-5, headY + 7.8, 10, 1.2, skinDark); // chin shading

    // 6. Facial features (eyes & cozy pixel blush)
    const blink = Math.floor(time / 160) % 28 === 0;
    if (dir === "down") {
      if (blink) {
        px(-3.2, headY + 4.8, 2, 0.8, outline);
        px(1.2, headY + 4.8, 2, 0.8, outline);
      } else {
        px(-3, headY + 4, 1.6, 2.1, outline);
        px(1.4, headY + 4, 1.6, 2.1, outline);
        px(-3, headY + 4, 0.7, 0.7, "#ffffff");
        px(1.4, headY + 4, 0.7, 0.7, "#ffffff");
      }
      px(-4.4, headY + 6, 1.5, 1, "rgba(235, 120, 120, 0.42)");
      px(2.9, headY + 6, 1.5, 1, "rgba(235, 120, 120, 0.42)");
    } else if (dir === "left") {
      if (blink) {
        px(-4, headY + 4.8, 1.8, 0.8, outline);
      } else {
        px(-3.8, headY + 4, 1.5, 2.1, outline);
        px(-3.8, headY + 4, 0.6, 0.6, "#ffffff");
      }
      px(-4.5, headY + 6, 1.3, 1, "rgba(235, 120, 120, 0.42)");
    } else if (dir === "right") {
      if (blink) {
        px(2.2, headY + 4.8, 1.8, 0.8, outline);
      } else {
        px(2.3, headY + 4, 1.5, 2.1, outline);
        px(2.9, headY + 4, 0.6, 0.6, "#ffffff");
      }
      px(3.2, headY + 6, 1.3, 1, "rgba(235, 120, 120, 0.42)");
    }

    // 7. Hair Styles (5 distinct silhouettes)
    if (hairStyle === "short") {
      px(-5.5, headY - 1.5, 11, 4, hair);
      px(-4, headY - 1, 6, 1.2, hairLight);
      if (dir === "up") {
        px(-5.5, headY + 1, 11, 7, hair);
        px(-5.5, headY + 6, 11, 2, hairDark);
      } else if (dir === "down") {
        px(-5.5, headY + 1.5, 2, 2.5, hair);
        px(3.5, headY + 1.5, 2, 2.5, hair);
        px(-2, headY + 1.5, 3, 1.4, hair);
      } else if (dir === "left") {
        px(-1, headY + 1, 6.5, 5.5, hair);
        px(2, headY + 5, 3.5, 2, hairDark);
      } else {
        px(-5.5, headY + 1, 6.5, 5.5, hair);
        px(-5.5, headY + 5, 3.5, 2, hairDark);
      }
    } else if (hairStyle === "spiky") {
      px(-5.5, headY - 1.5, 11, 3.8, hair);
      px(-5, headY - 3.5, 2.5, 2.5, hair);
      px(-1.5, headY - 4.3, 3, 3.2, hair);
      px(2.5, headY - 3.3, 2.5, 2.3, hair);
      px(-1, headY - 3.2, 2, 1.2, hairLight);
      if (dir === "up") {
        px(-5.5, headY + 1, 11, 7, hair);
        px(-5.5, headY + 6, 11, 2, hairDark);
      } else if (dir === "down") {
        px(-5.5, headY + 1.5, 1.8, 3, hair);
        px(3.7, headY + 1.5, 1.8, 3, hair);
        px(-2.5, headY + 1.8, 2, 1.5, hair);
        px(1, headY + 1.8, 2, 1.2, hair);
      } else if (dir === "left") {
        px(0, headY + 1, 5.5, 6, hair);
        px(4.5, headY - 1, 2.2, 2.5, hairDark);
      } else {
        px(-5.5, headY + 1, 5.5, 6, hair);
        px(-6.7, headY - 1, 2.2, 2.5, hairDark);
      }
    } else if (hairStyle === "bob") {
      px(-6, headY - 1.5, 12, 4.2, hair);
      px(-4, headY - 1, 7, 1.2, hairLight);
      if (dir === "up") {
        px(-6, headY + 1.5, 12, 8.5, hair);
        px(-6, headY + 8, 12, 2, hairDark);
      } else if (dir === "down") {
        px(-6, headY + 1.5, 2.3, 8, hair);
        px(3.7, headY + 1.5, 2.3, 8, hair);
        px(-3.5, headY + 1.5, 7, 1.4, hair);
      } else if (dir === "left") {
        px(-1.5, headY + 1.5, 7.5, 8, hair);
        px(1, headY + 7.5, 5, 2, hairDark);
      } else {
        px(-6, headY + 1.5, 7.5, 8, hair);
        px(-6, headY + 7.5, 5, 2, hairDark);
      }
    } else if (hairStyle === "ponytail") {
      const sway = Math.round(Math.sin(time * 0.01) * 0.7);
      px(-5.5, headY - 1.5, 11, 4, hair);
      px(-3.5, headY - 1, 6, 1.2, hairLight);
      if (dir === "up") {
        px(-5.5, headY + 1, 11, 7, hair);
        px(-1.5, headY + 2, 3, 1.3, "#f26d7d");
        px(-2 + sway * 0.5, headY + 3.2, 4, 6.5, hairDark);
        px(-1.2 + sway * 0.5, headY + 3.5, 2.4, 5, hair);
      } else if (dir === "down") {
        px(-5.5, headY + 1.5, 2, 3, hair);
        px(3.5, headY + 1.5, 2, 3, hair);
        px(4.5, headY - 0.5, 2.5, 2, "#f26d7d");
      } else if (dir === "left") {
        px(-0.5, headY + 1, 6, 6, hair);
        px(5, headY + 0.5, 1.5, 2, "#f26d7d");
        px(6, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
      } else {
        px(-5.5, headY + 1, 6, 6, hair);
        px(-6.5, headY + 0.5, 1.5, 2, "#f26d7d");
        px(-9, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
      }
    } else if (hairStyle === "curly") {
      px(-6.5, headY - 2.5, 13, 5, hair);
      px(-5, headY - 3.5, 10, 2, hair);
      px(-4, headY - 2.5, 3, 1.5, hairLight);
      px(1, headY - 2, 3, 1.5, hairLight);
      if (dir === "up") {
        px(-6.8, headY + 1, 13.6, 8, hair);
        px(-5.5, headY + 7, 11, 2, hairDark);
      } else if (dir === "down") {
        px(-6.8, headY + 1, 2.6, 6.5, hair);
        px(4.2, headY + 1, 2.6, 6.5, hair);
      } else if (dir === "left") {
        px(-1, headY + 1, 7.8, 7, hair);
      } else {
        px(-6.8, headY + 1, 7.8, 7, hair);
      }
    }

    // 8. Front Accessory Layer (34 distinct designs)
    drawAccessory(px, acc, dir, headY, time);
  }

  // Shared 16-bit particle glyph renderer (used by both live OfficeRenderer & Shop Try-On Preview)
  function drawStyledParticle(ctx, kind, x, y, size, color, lifeRatio = 0) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (kind === "heart") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 3, py - 2, 3, 3);
      ctx.fillRect(px + 1, py - 2, 3, 3);
      ctx.fillRect(px - 2, py, 5, 3);
      ctx.fillRect(px - 1, py + 2, 3, 2);
    } else if (kind === "bubble") {
      const r = Math.max(3, Math.round(size));
      ctx.fillStyle = "rgba(186, 230, 253, 0.25)";
      ctx.fillRect(px - r + 1, py - r + 1, r * 2 - 2, r * 2 - 2);
      ctx.fillStyle = color;
      ctx.fillRect(px - r + 1, py - r, r * 2 - 2, 1);
      ctx.fillRect(px - r + 1, py + r - 1, r * 2 - 2, 1);
      ctx.fillRect(px - r, py - r + 1, 1, r * 2 - 2);
      ctx.fillRect(px + r - 1, py - r + 1, 1, r * 2 - 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - r + 2, py - r + 2, 2, 2);
    } else if (kind === "leaf") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 3, py - 1, 6, 3);
      ctx.fillRect(px - 2, py - 2, 4, 5);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px - 4, py, 2, 1);
    } else if (kind === "paw") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 2, py, 4, 3);
      ctx.fillRect(px - 3, py - 3, 2, 2);
      ctx.fillRect(px - 1, py - 4, 2, 2);
      ctx.fillRect(px + 1, py - 3, 2, 2);
    } else if (kind === "petal") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 2, py - 1, 5, 3);
      ctx.fillRect(px - 1, py - 2, 3, 2);
      ctx.fillStyle = "#fff1f2";
      ctx.fillRect(px - 1, py - 1, 2, 1);
    } else if (kind === "snow") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 3, py, 7, 1);
      ctx.fillRect(px, py - 3, 1, 7);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(px - 1, py - 1, 3, 3);
    } else if (kind === "note") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 2, py + 1, 3, 3);
      ctx.fillRect(px, py - 4, 1, 6);
      ctx.fillRect(px + 1, py - 4, 3, 2);
    } else if (kind === "glitch") {
      const w = Math.max(8, Math.round(size * 2.6));
      ctx.fillStyle = color;
      ctx.fillRect(px - Math.round(w / 2), py, w, 2);
      ctx.fillStyle = color === "#22d3ee" ? "#f472b6" : "#22d3ee";
      ctx.fillRect(px - Math.round(w / 2) + 3, py + 2, Math.max(4, w - 4), 1);
    } else if (kind === "flame") {
      const fc =
        lifeRatio < 0.25
          ? "#fef9c3"
          : lifeRatio < 0.55
            ? "#facc15"
            : lifeRatio < 0.8
              ? "#fb923c"
              : "#ef4444";
      const sz = Math.max(2, Math.round(size * (1.15 - lifeRatio * 0.55)));
      ctx.fillStyle = fc;
      ctx.fillRect(px - Math.round(sz / 2), py - Math.round(sz / 2), sz, sz);
      if (lifeRatio < 0.45) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    } else if (kind === "steam") {
      ctx.fillStyle = color;
      const sz = Math.round(size * (0.7 + lifeRatio * 0.8));
      ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
    } else if (kind === "feather") {
      ctx.fillStyle = color;
      ctx.fillRect(px - 2, py, 5, 2);
      ctx.fillStyle = "#dbeafe";
      ctx.fillRect(px - 1, py + 1, 3, 1);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(px, py, size, size);
    }
  }

  // Standalone avatar preview helper for Avatar Studio & Pixel Shop modals
  function drawAvatarPreview(ctx, avatar, time, dir = "down") {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Cozy studio pedestal backdrop
    const grad = ctx.createRadialGradient(
      w / 2,
      h * 0.56,
      10,
      w / 2,
      h * 0.56,
      w * 0.48,
    );
    grad.addColorStop(0, "#2a3448");
    grad.addColorStop(1, "#111622");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pixel tile floor circle
    ctx.fillStyle = "#c89b6e";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.78, w * 0.32, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8b6240";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated walking trail preview behind avatar (supports all 11 paid walking trails!)
    const trail = avatar && avatar.trail ? avatar.trail : "none";
    if (trail !== "none") {
      const palettes = {
        sparkles: {
          kind: "sparkle",
          cols: ["#fef08a", "#38bdf8", "#ffffff", "#f5b942"],
          size: 5,
        },
        hearts: { kind: "heart", cols: ["#fb7185", "#fda4af"], size: 6 },
        rainbow: {
          kind: "sparkle",
          cols: [
            "#f87171",
            "#fb923c",
            "#facc15",
            "#4ade80",
            "#38bdf8",
            "#c084fc",
          ],
          size: 7,
        },
        bubbles: {
          kind: "bubble",
          cols: ["#bae6fd", "#67e8f9", "#e0f2fe"],
          size: 5,
        },
        leaves: {
          kind: "leaf",
          cols: ["#f59e0b", "#ea580c", "#b45309", "#facc15"],
          size: 6,
        },
        pawprints: { kind: "paw", cols: ["#eb8934", "#d97706"], size: 5 },
        petals: {
          kind: "petal",
          cols: ["#fbcfe8", "#f9a8d4", "#f472b6"],
          size: 5,
        },
        snow: { kind: "snow", cols: ["#ffffff", "#e0f2fe"], size: 5 },
        notes: {
          kind: "note",
          cols: ["#38bdf8", "#f472b6", "#a78bfa", "#4ade80"],
          size: 5,
        },
        glitch: { kind: "glitch", cols: ["#22d3ee", "#f472b6"], size: 6 },
        flames: {
          kind: "flame",
          cols: ["#facc15", "#fb923c", "#ef4444"],
          size: 7,
        },
      };
      const cfg = palettes[trail];
      if (cfg) {
        for (let i = 0; i < 6; i++) {
          const phase = (time * 0.0018 + i * 0.17) % 1;
          const isGround = trail === "pawprints";
          const tx =
            w / 2 -
            18 -
            phase * 42 +
            (isGround ? 0 : Math.sin(time * 0.005 + i) * 6);
          const ty = isGround
            ? h * 0.77 + (i % 2 === 0 ? -4 : 4)
            : h * 0.73 - i * 4 - phase * 26;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - phase);
          drawStyledParticle(
            ctx,
            cfg.kind,
            tx,
            ty,
            cfg.size,
            cfg.cols[i % cfg.cols.length],
            phase,
          );
          ctx.restore();
        }
      }
    }

    const scale = Math.max(3, Math.floor(Math.min(w, h) / 30));
    drawAvatarSprite(ctx, avatar, w / 2, h * 0.77, {
      scale,
      dir,
      state: "walk",
      time,
    });
  }

  // ---- Pure Procedural 16-Bit Custom Furniture & Animated Showpiece Renderer (34 Designs) ----
  function drawFurnitureItem(ctx, item, time = 0, floorWalkers = []) {
    if (!item || !item.variant) return;
    const spec = FURNITURE_SPECS[item.variant];
    if (!spec) return;
    const x = Math.round(item.x || 0);
    const y = Math.round(item.y || 0);
    const w = Math.round(item.w || spec.w);
    const h = Math.round(item.h || spec.h);
    const cx = Math.round(x + w / 2);
    const cy = Math.round(y + h / 2);
    const v = item.variant;

    const r = (rx, ry, rw, rh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
    };

    const shadowRect = (sx, sy, sw, sh, alpha = 0.22) => {
      ctx.fillStyle = `rgba(18, 14, 12, ${alpha})`;
      ctx.fillRect(Math.round(sx + 3), Math.round(sy + 4), Math.round(sw), Math.round(sh));
    };

    const shadowEllipse = (ex, ey, rx, ry, alpha = 0.24) => {
      ctx.fillStyle = `rgba(18, 14, 12, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(Math.round(ex), Math.round(ey), rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // ==================== 16 STATIC DESIGNER PIECES ====================
    if (v === "sakura_bonsai") {
      shadowEllipse(cx, y + h - 2, 14, 6);
      // Glazed cobalt ceramic rectangular bonsai pot
      r(x + 3, y + 14, 22, 12, "#1d4ed8");
      r(x + 2, y + 12, 24, 4, "#2563eb");
      r(x + 4, y + 13, 8, 2, "#93c5fd");
      r(x + 5, y + 14, 18, 3, "#451a03");
      r(x + 6, y + 25, 4, 2, "#1e3a8a");
      r(x + 18, y + 25, 4, 2, "#1e3a8a");
      // Twisted dark bonsai trunk & branches
      r(cx - 2, y + 4, 5, 11, "#5c3317");
      r(cx - 5, y + 1, 5, 5, "#451a03");
      r(cx + 1, y + 3, 6, 3, "#5c3317");
      // Layered sakura blossom clouds
      r(x - 1, y - 10, 18, 12, "#db2777");
      r(x + 10, y - 6, 17, 10, "#ec4899");
      r(x + 2, y - 14, 16, 10, "#f472b6");
      r(x + 12, y - 9, 12, 7, "#fbcfe8");
      r(x + 4, y - 12, 7, 5, "#fbcfe8");
      r(x + 7, y - 13, 3, 2, "#fff1f2");
      r(x + 17, y - 7, 3, 2, "#fff1f2");
    } else if (v === "golden_monstera") {
      shadowEllipse(cx, y + h - 2, 13, 6);
      // Brushed gold cylinder planter
      r(x + 5, y + 11, 18, 15, "#ca8a04");
      r(x + 4, y + 9, 20, 4, "#eab308");
      r(x + 6, y + 12, 5, 13, "#facc15");
      r(x + 7, y + 10, 4, 14, "#fef08a");
      r(x + 6, y + 11, 16, 2, "#3f281a");
      // Lush variegated emerald & cream split monstera foliage
      r(x + 1, y - 10, 14, 14, "#15803d");
      r(x + 13, y - 8, 14, 12, "#166534");
      r(x + 5, y - 15, 18, 14, "#22c55e");
      // Variegated cream patches & split notches
      r(x + 7, y - 13, 6, 6, "#fef3c7");
      r(x + 16, y - 5, 5, 5, "#fef9c3");
      r(x + 3, y - 5, 3, 2, "#14532d");
      r(x + 11, y - 10, 3, 2, "#14532d");
      r(x + 20, y - 3, 3, 2, "#14532d");
    } else if (v === "checkered_rug") {
      // Walkable retro 20x20 checkerboard rug (#1e293b / #a7f3d0)
      r(x + 2, y + 2, w, h, "rgba(18, 14, 12, 0.14)");
      r(x, y, w, h, "#334155");
      const tile = 20;
      const cols = Math.floor((w - 8) / tile);
      const rows = Math.floor((h - 8) / tile);
      const ox = x + Math.floor((w - cols * tile) / 2);
      const oy = y + Math.floor((h - rows * tile) / 2);
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const isMint = (rr + cc) % 2 === 0;
          r(ox + cc * tile, oy + rr * tile, tile, tile, isMint ? "#a7f3d0" : "#1e293b");
          if (isMint) {
            r(ox + cc * tile + 2, oy + rr * tile + 2, tile - 4, 2, "#d1fae5");
          }
        }
      }
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    } else if (v === "bamboo_screen") {
      shadowRect(x, y + 4, w, h - 2);
      // 3-panel Japanese shoji divider extending cleanly upward for 2.5D height
      const topY = y - 28;
      const totalH = h + 28;
      const panelW = Math.floor((w - 4) / 3);
      for (let p = 0; p < 3; p++) {
        const px = x + p * (panelW + 2);
        const tiltOff = p === 1 ? -2 : 0;
        r(px, topY + tiltOff, panelW, totalH, "#92400e");
        r(px + 2, topY + 2 + tiltOff, panelW - 4, totalH - 6, "#d9a05b");
        r(px + 4, topY + 4 + tiltOff, panelW - 8, totalH - 12, "#fef3c7");
        // Crisp shoji lattice grid
        r(px + Math.floor(panelW / 2), topY + 4 + tiltOff, 2, totalH - 12, "#b45309");
        for (let ly = topY + 12; ly < y + h - 10; ly += 10) {
          r(px + 4, ly + tiltOff, panelW - 8, 2, "#b45309");
        }
        // Subtle bamboo leaf artwork on center panel
        if (p === 1) {
          r(px + 8, topY + 18, 2, 16, "#15803d");
          r(px + 10, topY + 20, 5, 2, "#22c55e");
          r(px + 5, topY + 25, 4, 2, "#22c55e");
        }
        // Wooden foot stand
        r(px + 2, y + h - 4, panelW - 4, 4, "#78350f");
      }
    } else if (v === "glass_partition") {
      shadowRect(x, y + 4, w, h - 2);
      const topY = y - 26;
      const totalH = h + 26;
      // Matte black architectural metal frame
      r(x, topY, w, totalH, "#0f172a");
      r(x + 2, topY + 2, w - 4, totalH - 5, "#1e293b");
      // Frosted translucent cyan glass panes
      const paneW = Math.floor((w - 12) / 2);
      for (let p = 0; p < 2; p++) {
        const px = x + 4 + p * (paneW + 4);
        r(px, topY + 4, paneW, totalH - 10, "rgba(125, 211, 252, 0.36)");
        // Frosted privacy center band
        r(px, topY + 14, paneW, 14, "rgba(224, 242, 254, 0.34)");
        // Diagonal glass specular reflection
        r(px + 4, topY + 6, 6, 4, "rgba(255, 255, 255, 0.45)");
        r(px + 10, topY + 10, 6, 4, "rgba(255, 255, 255, 0.35)");
        r(px + 16, topY + 14, 6, 4, "rgba(255, 255, 255, 0.28)");
      }
      // Matte steel feet
      r(x + 4, y + h - 3, 12, 4, "#334155");
      r(x + w - 16, y + h - 3, 12, 4, "#334155");
    } else if (v === "persian_rug") {
      // Walkable Royal Persian Carpet with crimson, navy, gold medallion & knotted fringes
      r(x + 2, y + 2, w, h, "rgba(18, 12, 10, 0.16)");
      // Knotted cream pixel fringe along left & right edges
      for (let fy = y + 4; fy < y + h - 4; fy += 6) {
        r(x - 5, fy, 5, 2, "#f5ebd6");
        r(x + w, fy, 5, 2, "#f5ebd6");
      }
      // Outer crimson carpet field
      r(x, y, w, h, "#7f1d1d");
      r(x + 4, y + 4, w - 8, h - 8, "#991b1b");
      // Ornate gold & navy inner borders
      ctx.strokeStyle = "#f5b942";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      r(x + 14, y + 14, w - 28, h - 28, "#1e3a5f");
      r(x + 20, y + 20, w - 40, h - 40, "#991b1b");
      // Corner floral gold motifs
      const corners = [
        [x + 24, y + 24],
        [x + w - 34, y + 24],
        [x + 24, y + h - 34],
        [x + w - 34, y + h - 34],
      ];
      for (const [kx, ky] of corners) {
        r(kx, ky, 10, 10, "#f5b942");
        r(kx + 3, ky + 3, 4, 4, "#1e3a5f");
      }
      // Stepped diamond center medallion
      r(cx - 28, cy - 16, 56, 32, "#1e3a5f");
      r(cx - 20, cy - 22, 40, 44, "#1e3a5f");
      r(cx - 22, cy - 12, 44, 24, "#f5b942");
      r(cx - 14, cy - 18, 28, 36, "#f5b942");
      r(cx - 14, cy - 8, 28, 16, "#fef3c7");
      r(cx - 8, cy - 12, 16, 24, "#fef3c7");
      r(cx - 6, cy - 6, 12, 12, "#0d9488");
      r(cx - 2, cy - 2, 4, 4, "#facc15");
    } else if (v === "marble_table") {
      shadowRect(x, y + 4, w, h - 2);
      // Brushed gold frame & 4 corner legs
      r(x + 4, y + h - 10, 5, 10, "#ca8a04");
      r(x + w - 9, y + h - 10, 5, 10, "#ca8a04");
      r(x + 4, y + 4, 5, 8, "#eab308");
      r(x + w - 9, y + 4, 5, 8, "#eab308");
      r(x, y, w, h - 6, "#eab308");
      // White Carrara marble slab with soft cool grey veins
      r(x + 2, y + 2, w - 4, h - 10, "#f8fafc");
      r(x + 2, y + h - 10, w - 4, 2, "#e2e8f0");
      r(x + 12, y + 8, 18, 2, "#cbd5e1");
      r(x + 26, y + 10, 14, 2, "#cbd5e1");
      r(x + 38, y + 12, 16, 2, "#e2e8f0");
      r(x + 56, y + 22, 20, 2, "#cbd5e1");
      r(x + 16, y + 26, 22, 2, "#e2e8f0");
      // Designer coffee-table art book
      r(x + 14, y + 12, 22, 16, "#0f766e");
      r(x + 16, y + 14, 18, 12, "#14b8a6");
      r(x + 18, y + 16, 14, 4, "#fef3c7");
      // Tiny cobalt bud vase & white flower
      r(x + w - 26, y + 13, 10, 10, "#2563eb");
      r(x + w - 24, y + 10, 6, 4, "#60a5fa");
      r(x + w - 22, y + 6, 2, 5, "#22c55e");
      r(x + w - 24, y + 4, 6, 4, "#fda4af");
    } else if (v === "velvet_sofa") {
      shadowRect(x, y + 4, w, h - 2);
      // Brass legs
      r(x + 6, y + h - 5, 5, 6, "#eab308");
      r(x + w - 11, y + h - 5, 5, 6, "#eab308");
      // Emerald velvet frame & backrest
      r(x, y, w, h - 4, "#064e3b");
      r(x + 2, y + 2, w - 4, 14, "#065f46");
      // Rolled armrests
      r(x + 2, y + 6, 12, h - 12, "#047857");
      r(x + w - 14, y + 6, 12, h - 12, "#047857");
      r(x + 4, y + 8, 4, h - 18, "#10b981");
      r(x + w - 10, y + 8, 4, h - 18, "#10b981");
      // Tufted emerald seat cushions
      const cw = Math.floor((w - 32) / 2);
      r(x + 15, y + 15, cw, h - 21, "#10b981");
      r(x + 17 + cw, y + 15, cw, h - 21, "#10b981");
      r(x + 15, y + h - 9, w - 30, 3, "#059669");
      // Tuft dimples on backrest
      for (let tx = x + 20; tx < x + w - 18; tx += 14) {
        r(tx, y + 7, 2, 2, "#022c22");
      }
      // Twin mustard velvet throw pillows
      r(x + 16, y + 12, 13, 13, "#d97706");
      r(x + 18, y + 14, 9, 9, "#f5b942");
      r(x + w - 29, y + 12, 13, 13, "#d97706");
      r(x + w - 27, y + 14, 9, 9, "#f5b942");
    } else if (v === "zen_sand_garden") {
      // Walkable Zen Sand & Stone Mat
      r(x + 2, y + 2, w, h, "rgba(20, 14, 10, 0.14)");
      // Walnut timber border frame
      r(x, y, w, h, "#5c3c24");
      r(x + 4, y + 4, w - 8, h - 8, "#7c5334");
      // Cream fine gravel bed
      r(x + 8, y + 8, w - 16, h - 16, "#f5ebd6");
      // Crisp horizontal raked sand grooves
      for (let gy = y + 14; gy < y + h - 12; gy += 6) {
        r(x + 10, gy, w - 20, 2, "#e5d5b5");
      }
      // Concentric ripple rings around zen rocks
      const rocks = [
        { rx: x + 42, ry: y + 40, rw: 20, rh: 15 },
        { rx: x + 98, ry: y + 60, rw: 18, rh: 13 },
        { rx: x + 76, ry: y + 32, rw: 12, rh: 10 },
      ];
      ctx.strokeStyle = "#dfd0b0";
      ctx.lineWidth = 2;
      for (const rk of rocks) {
        ctx.beginPath();
        ctx.ellipse(rk.rx + rk.rw / 2, rk.ry + rk.rh / 2, rk.rw * 0.9, rk.rh * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(rk.rx + rk.rw / 2, rk.ry + rk.rh / 2, rk.rw * 1.25, rk.rh * 1.25, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 3 Mossy zen slate stones
      for (const rk of rocks) {
        r(rk.rx + 2, rk.ry + 3, rk.rw, rk.rh, "rgba(30,24,20,0.22)");
        r(rk.rx, rk.ry, rk.rw, rk.rh, "#475569");
        r(rk.rx + 2, rk.ry + 2, rk.rw - 4, rk.rh - 5, "#64748b");
        r(rk.rx + 3, rk.ry + 2, 6, 4, "#94a3b8");
        r(rk.rx + rk.rw - 7, rk.ry + 2, 5, 4, "#4ade80");
      }
      // Tiny wooden sand rake resting along bottom-left corner
      r(x + 14, y + h - 18, 22, 2, "#92400e");
      r(x + 34, y + h - 22, 3, 10, "#92400e");
    } else if (v === "bookshelf_grand") {
      shadowRect(x, y + 4, w, h - 2);
      const topY = y - 30;
      const totalH = h + 30;
      // Rich tall mahogany library case
      r(x, topY, w, totalH, "#3b1708");
      r(x + 3, topY + 3, w - 6, totalH - 6, "#5c2d1c");
      r(x - 2, topY, w + 4, 5, "#78350f"); // Crown cornice
      const bookCols = ["#dc2626", "#2563eb", "#16a34a", "#eab308", "#9333ea", "#f8fafc", "#0891b2", "#ea580c"];
      // 3 packed shelves of colorful books
      for (let sh = 0; sh < 3; sh++) {
        const sy = topY + 9 + sh * 17;
        r(x + 6, sy, w - 12, 14, "#291006");
        for (let bx = x + 8; bx < x + w - 14; bx += 7) {
          const idx = (bx * 3 + sh * 5) % bookCols.length;
          const bh = 10 + ((bx + sh) % 4);
          r(bx, sy + 14 - bh, 5, bh, bookCols[idx]);
          r(bx + 1, sy + 16 - bh, 3, 2, "rgba(255,255,255,0.28)");
        }
        r(x + 5, sy + 14, w - 10, 3, "#7c3f26");
      }
      // Brass rolling library ladder rail & ladder on right
      r(x + 4, topY + 6, w - 8, 2, "#f5b942");
      const lx = x + w - 22;
      r(lx, topY + 6, 2, totalH - 8, "#f5b942");
      r(lx + 11, topY + 6, 2, totalH - 8, "#eab308");
      for (let ry = topY + 14; ry < y + h - 4; ry += 9) {
        r(lx, ry, 13, 2, "#fef08a");
      }
      // Tiny desk globe perched atop left cornice
      r(x + 12, topY - 11, 10, 10, "#38bdf8");
      r(x + 14, topY - 9, 4, 4, "#4ade80");
      r(x + 18, topY - 6, 3, 3, "#22c55e");
      r(x + 14, topY - 1, 6, 2, "#f5b942");
    } else if (v === "leather_chesterfield") {
      shadowRect(x, y + 4, w, h - 2);
      // Dark carved wooden bun feet
      r(x + 5, y + h - 4, 6, 5, "#3f281a");
      r(x + w - 11, y + h - 4, 6, 5, "#3f281a");
      // Rolled-arm cognac leather Chesterfield body
      r(x, y, w, h - 4, "#5c240c");
      r(x + 2, y + 2, w - 4, 15, "#9a4b24");
      // Prominent rolled armrests
      r(x + 1, y + 4, 14, h - 10, "#853d1b");
      r(x + 3, y + 6, 10, h - 16, "#b85d30");
      r(x + w - 15, y + 4, 14, h - 10, "#853d1b");
      r(x + w - 13, y + 6, 10, h - 16, "#b85d30");
      // 3 plush leather seat cushions
      const cw = Math.floor((w - 34) / 3);
      for (let c = 0; c < 3; c++) {
        const sx = x + 16 + c * (cw + 1);
        r(sx, y + 16, cw, h - 22, "#b85d30");
        r(sx + 2, y + 18, cw - 4, 4, "#d97742");
      }
      // Classic diamond button-tufting along backrest & front skirt
      for (let tx = x + 20; tx < x + w - 18; tx += 12) {
        r(tx, y + 6, 2, 2, "#451a03");
        r(tx + 6, y + 11, 2, 2, "#451a03");
        r(tx, y + h - 8, 2, 2, "#451a03");
      }
    } else if (v === "kotatsu") {
      shadowRect(x + 4, y + 4, w - 8, h - 8, 0.2);
      // 4 cozy zabuton floor cushions tucked on all 4 sides
      r(cx - 12, y - 4, 24, 10, "#1e3a5f");
      r(cx - 10, y - 2, 20, 6, "#2b5d66");
      r(cx - 12, y + h - 6, 24, 10, "#1e3a5f");
      r(cx - 10, y + h - 4, 20, 6, "#2b5d66");
      r(x - 4, cy - 12, 10, 24, "#1e3a5f");
      r(x - 2, cy - 10, 6, 20, "#2b5d66");
      r(x + w - 6, cy - 12, 10, 24, "#1e3a5f");
      r(x + w - 4, cy - 10, 6, 20, "#2b5d66");
      // Draped quilted crimson futon blanket
      r(x + 4, y + 4, w - 8, h - 8, "#991b1b");
      r(x + 6, y + 6, w - 12, h - 12, "#b91c1c");
      // Quilted blanket diamond stitch hints
      ctx.fillStyle = "#dc2626";
      for (let qx = x + 10; qx < x + w - 12; qx += 12) {
        ctx.fillRect(qx, y + 8, 8, 4);
        ctx.fillRect(qx, y + h - 12, 8, 4);
      }
      // Square warm oak kotatsu tabletop
      r(x + 14, y + 12, w - 28, h - 24, "#7c5334");
      r(x + 17, y + 15, w - 34, h - 30, "#d9b084");
      // Woven basket bowl of bright orange mandarins in center
      r(cx - 11, cy - 8, 22, 16, "#78350f");
      r(cx - 9, cy - 6, 18, 12, "#b45309");
      r(cx - 7, cy - 4, 6, 6, "#f97316");
      r(cx, cy - 5, 6, 6, "#fb923c");
      r(cx - 3, cy, 6, 5, "#f97316");
      r(cx + 2, cy - 2, 5, 5, "#ea580c");
      r(cx - 1, cy - 6, 3, 2, "#22c55e"); // Mandarin leaf
      // Two tiny matcha teacups
      r(x + 21, y + 18, 6, 6, "#f8fafc");
      r(x + 22, y + 19, 4, 4, "#4ade80");
      r(x + w - 27, y + h - 24, 6, 6, "#f8fafc");
      r(x + w - 26, y + h - 23, 4, 4, "#4ade80");
    } else if (v === "trophy_cabinet") {
      shadowRect(x, y + 4, w, h - 2);
      const topY = y - 28;
      const totalH = h + 28;
      // Dark walnut pedestal base + upper glass display frame
      r(x, topY, w, totalH, "#3f281a");
      r(x + 3, y + 12, w - 6, h - 15, "#5c3c24");
      r(x + 6, y + 18, w - 12, 2, "#92400e");
      // Illuminated glass cabinet upper section
      r(x + 4, topY + 4, w - 8, 34, "#1e293b");
      r(x + 6, topY + 6, w - 12, 30, "rgba(254, 243, 199, 0.2)");
      // Glass shelf divider
      r(x + 6, topY + 21, w - 12, 2, "rgba(186, 230, 253, 0.55)");
      // Top shelf: Golden Champion Trophy Cup + Silver Cup
      r(cx - 7, topY + 8, 14, 7, "#facc15");
      r(cx - 9, topY + 9, 2, 4, "#eab308");
      r(cx + 7, topY + 9, 2, 4, "#eab308");
      r(cx - 2, topY + 15, 4, 4, "#eab308");
      r(cx - 5, topY + 18, 10, 3, "#ca8a04");
      r(cx - 4, topY + 9, 4, 4, "#fef08a");
      // Left silver trophy
      r(x + 12, topY + 11, 8, 6, "#cbd5e1");
      r(x + 14, topY + 17, 4, 4, "#94a3b8");
      // Right framed team plaque
      r(x + w - 24, topY + 9, 14, 11, "#78350f");
      r(x + w - 22, topY + 11, 10, 7, "#fde047");
      // Lower shelf: Medals & golden star award
      r(x + 14, topY + 25, 4, 5, "#ef4444");
      r(x + 13, topY + 29, 6, 6, "#facc15");
      r(cx - 4, topY + 25, 8, 8, "#fbbf24");
      r(x + w - 22, topY + 25, 4, 5, "#38bdf8");
      r(x + w - 23, topY + 29, 6, 6, "#e2e8f0");
      // Diagonal glass glare
      r(x + 8, topY + 6, 8, 28, "rgba(255, 255, 255, 0.14)");
    } else if (v === "cat_tree") {
      shadowRect(x + 2, y + 6, w - 4, h - 6);
      // Cream plush base pad
      r(x + 2, y + h - 14, w - 4, 14, "#d6ccb8");
      r(x + 4, y + h - 12, w - 8, 10, "#f5efe6");
      // Sisal scratching posts
      r(x + 9, y + 8, 7, h - 20, "#c7a572");
      r(x + 28, y - 4, 7, h - 10, "#d6b888");
      for (let sy = y + 2; sy < y + h - 14; sy += 4) {
        r(x + 9, sy, 7, 1, "#a68553");
        r(x + 28, sy, 7, 1, "#a68553");
      }
      // Cozy cat cubby condo mid-level
      r(x + 4, y + 22, 22, 20, "#e7dcc8");
      r(x + 6, y + 20, 18, 3, "#f5efe6");
      r(x + 9, y + 27, 12, 12, "#2d2420"); // Dark cozy entry hole
      // Mid-right plush perch
      r(x + 22, y + 14, 20, 7, "#f5efe6");
      r(x + 22, y + 19, 20, 2, "#fda4af");
      // Top plush crow's nest bed
      r(x + 14, y - 10, 26, 10, "#e7dcc8");
      r(x + 16, y - 8, 22, 6, "#f5efe6");
      r(x + 18, y - 7, 18, 4, "#fbcfe8");
      // Dangling pink pom-pom on string
      r(x + 18, y, 1, 9, "#94a3b8");
      r(x + 16, y + 8, 5, 5, "#f472b6");
      r(x + 17, y + 9, 2, 2, "#fbcfe8");
    } else if (v === "snack_vending") {
      shadowRect(x, y + 4, w, h - 2);
      // Retro coral-and-cream vending cabinet
      r(x, y, w, h, "#be123c");
      r(x + 3, y + 3, w - 6, h - 6, "#fb7185");
      r(x + 4, y + 4, w - 8, 9, "#fef3c7"); // Retro cream marquee top
      r(x + 10, y + 7, w - 20, 3, "#e11d48");
      // Illuminated glass snack window
      r(x + 5, y + 15, 29, 32, "#0f172a");
      r(x + 6, y + 16, 27, 30, "#1e293b");
      const snackCols = [
        ["#facc15", "#ef4444", "#38bdf8"],
        ["#4ade80", "#fb923c", "#c084fc"],
        ["#f472b6", "#22d3ee", "#f59e0b"],
      ];
      for (let row = 0; row < 3; row++) {
        const sy = y + 18 + row * 9;
        for (let col = 0; col < 3; col++) {
          r(x + 8 + col * 8, sy, 6, 6, snackCols[row][col]);
        }
        r(x + 6, sy + 7, 27, 1, "#64748b");
      }
      // Glass highlight
      r(x + 7, y + 17, 4, 26, "rgba(255,255,255,0.14)");
      // Right control panel (digital readout, keypad & coin slot)
      r(x + 37, y + 16, 10, 30, "#334155");
      r(x + 38, y + 18, 8, 4, "#4ade80"); // Green LED price screen
      r(x + 38, y + 24, 8, 10, "#94a3b8"); // Keypad
      r(x + 40, y + 37, 4, 5, "#0f172a"); // Coin slot
      // Lower dispenser flap
      r(x + 7, y + 50, 32, 10, "#1e293b");
      r(x + 9, y + 52, 28, 6, "#090d16");
    } else if (v === "espresso_cart") {
      shadowRect(x, y + 5, w, h - 2);
      // Spoked cart wheels peeking below
      r(x + 8, y + h - 4, 12, 6, "#1e293b");
      r(x + w - 20, y + h - 4, 12, 6, "#1e293b");
      // Cedar wood barista cart counter
      r(x + 4, y + 10, w - 8, h - 12, "#5c3c24");
      r(x + 6, y + 12, w - 12, h - 16, "#a4754d");
      // Vertical wood slat lines
      for (let sx = x + 14; sx < x + w - 10; sx += 10) {
        r(sx, y + 24, 2, h - 28, "#7c5334");
      }
      // Marble counter deck
      r(x + 4, y + 10, w - 8, 14, "#f3e5d0");
      // Brass grinder & glass carafes
      r(x + 12, y + 4, 11, 14, "#ca8a04");
      r(x + 14, y + 2, 7, 5, "#fef08a");
      r(x + 28, y + 10, 8, 9, "#bae6fd");
      r(x + 29, y + 14, 6, 4, "#5c3317");
      r(x + 40, y + 10, 8, 9, "#bae6fd");
      r(x + 41, y + 15, 6, 3, "#78350f");
      // Mini chalk menu sign on right side
      r(x + w - 22, y + 26, 14, 15, "#1e293b");
      r(x + w - 20, y + 29, 10, 2, "#f8fafc");
      r(x + w - 20, y + 33, 8, 2, "#fde047");
      r(x + w - 20, y + 37, 9, 2, "#94a3b8");
      // Canopy poles + coral & cream striped awning overhead
      r(x + 6, y - 16, 3, 28, "#334155");
      r(x + w - 9, y - 16, 3, 28, "#334155");
      for (let ax = x + 2; ax < x + w - 4; ax += 12) {
        const isCoral = Math.floor((ax - x) / 12) % 2 === 0;
        r(ax, y - 18, 12, 13, isCoral ? "#fb7185" : "#fef3c7");
        r(ax, y - 6, 12, 3, isCoral ? "#e11d48" : "#fde68a");
      }

      // ==================== 18 ANIMATED SHOWPIECES ====================
    } else if (v === "lava_lamp") {
      shadowEllipse(cx, y + h - 2, 12, 5);
      // Brushed chrome pedestal base
      r(cx - 10, y + h - 8, 20, 7, "#64748b");
      r(cx - 8, y + h - 12, 16, 5, "#94a3b8");
      r(cx - 5, y + h - 11, 4, 9, "#e2e8f0");
      // Glowing violet glass body
      r(cx - 7, y + 6, 14, h - 18, "#581c87");
      r(cx - 6, y + 7, 12, h - 20, "#7e22ce");
      // 3 smoothly rising/sinking neon-orange & pink wax blobs
      const blobCols = ["#fb923c", "#f472b6", "#facc15"];
      const midY = y + 18;
      for (let i = 0; i < 3; i++) {
        const by = midY + Math.sin(time * 0.0018 + i * 2.1) * 10;
        const bx = cx - 4 + Math.cos(time * 0.0014 + i * 2.3) * 2.5;
        r(bx, by - 3, 7, 7, blobCols[i]);
        r(bx + 1, by - 2, 3, 3, "#fef9c3");
      }
      // Glass reflection highlight + chrome cap
      r(cx - 5, y + 8, 2, h - 22, "rgba(255,255,255,0.34)");
      r(cx - 6, y + 1, 12, 6, "#94a3b8");
      r(cx - 4, y - 1, 8, 3, "#e2e8f0");
    } else if (v === "neon_flamingo") {
      shadowEllipse(cx, y + h - 3, 12, 5);
      // Matte-black cylindrical stand
      r(cx - 10, y + h - 10, 20, 8, "#0f172a");
      r(cx - 8, y + h - 12, 16, 4, "#334155");
      // Realistic neon breathing glow + 70ms flicker every 4.5s
      const isFlicker = time % 4500 < 70;
      const neonAlpha = isFlicker ? 0.35 : 0.75 + 0.25 * Math.sin(time * 0.006);
      ctx.save();
      ctx.globalAlpha = neonAlpha;
      // Outer soft hot-pink neon halo
      r(cx - 3, y + 22, 6, 16, "rgba(244, 114, 182, 0.45)");
      r(cx - 10, y + 14, 19, 12, "rgba(244, 114, 182, 0.45)");
      r(cx + 2, y + 2, 10, 14, "rgba(244, 114, 182, 0.45)");
      // Main hot-pink glass tube flamingo
      r(cx - 1, y + 23, 3, 15, "#f472b6"); // Standing leg
      r(cx + 2, y + 26, 5, 2, "#f472b6"); // Bent knee
      r(cx - 8, y + 16, 15, 8, "#ec4899"); // Flamingo body
      r(cx - 10, y + 18, 4, 4, "#f472b6"); // Tail plume
      r(cx + 4, y + 4, 4, 14, "#f472b6"); // Graceful curved neck
      r(cx + 3, y + 2, 8, 5, "#f472b6"); // Head
      r(cx + 9, y + 4, 4, 4, "#fb7185"); // Curved beak
      // Bright luminous pastel-pink core tube
      r(cx, y + 24, 1, 13, "#fbcfe8");
      r(cx - 6, y + 18, 11, 4, "#fbcfe8");
      r(cx + 5, y + 4, 2, 13, "#ffffff");
      ctx.restore();
    } else if (v === "kinetic_sculpture") {
      shadowRect(x + 2, y + h - 8, w - 4, 8);
      // Sleek slate wooden base + brushed steel twin arch frame
      r(x + 2, y + h - 10, w - 4, 10, "#1e293b");
      r(x + 4, y + h - 8, w - 8, 6, "#334155");
      // Vertical steel legs & top crossbars
      r(x + 6, y + 4, 3, h - 14, "#94a3b8");
      r(x + w - 9, y + 4, 3, h - 14, "#94a3b8");
      r(x + 6, y + 3, w - 12, 3, "#cbd5e1");
      // 5 silver spheres — exact Newton's Cradle outer-ball impulse physics!
      const s = Math.sin(time * 0.006);
      const startX = cx - 12;
      const restY = y + 20;
      for (let i = 0; i < 5; i++) {
        const anchorX = startX + i * 6;
        let bx = anchorX;
        let by = restY;
        if (i === 0 && s < 0) {
          bx += s * 9;
          by -= Math.abs(s) * 4;
        } else if (i === 4 && s > 0) {
          bx += s * 9;
          by -= Math.abs(s) * 4;
        }
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(anchorX, y + 6);
        ctx.lineTo(bx, by);
        ctx.stroke();
        // Silver sphere + specular glint
        r(bx - 3, by - 3, 6, 6, "#94a3b8");
        r(bx - 2, by - 2, 4, 4, "#e2e8f0");
        r(bx - 2, by - 2, 2, 2, "#ffffff");
      }
    } else if (v === "grandfather_clock") {
      shadowRect(x + 2, y + 4, w - 4, h - 2);
      // Ornate tall walnut grandfather clock case
      r(x + 2, y + 2, w - 4, h - 2, "#3b1708");
      r(x + 4, y + 4, w - 8, h - 6, "#78350f");
      r(x, y, w, 6, "#5c2d1c"); // Top pediment crown
      r(x + 6, y - 4, w - 12, 5, "#92400e"); // Arch finial
      r(cx - 2, y - 7, 4, 4, "#facc15"); // Brass spire
      r(x, y + h - 8, w, 8, "#5c2d1c"); // Plinth base
      // Cream dial clock face displaying REAL current system hour & minute hands!
      r(cx - 11, y + 9, 22, 20, "#f5b942");
      r(cx - 9, y + 11, 18, 16, "#fefce8");
      const nowDate = new Date();
      const hr = (nowDate.getHours() % 12) + nowDate.getMinutes() / 60;
      const mn = nowDate.getMinutes();
      const hrAng = (hr / 12) * Math.PI * 2 - Math.PI / 2;
      const mnAng = (mn / 60) * Math.PI * 2 - Math.PI / 2;
      const dialY = y + 19;
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, dialY);
      ctx.lineTo(cx + Math.cos(hrAng) * 5, dialY + Math.sin(hrAng) * 5);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, dialY);
      ctx.lineTo(cx + Math.cos(mnAng) * 7, dialY + Math.sin(mnAng) * 7);
      ctx.stroke();
      r(cx - 1, dialY - 1, 2, 2, "#b91c1c");
      // Lower glass pendulum cabinet
      r(cx - 9, y + 32, 18, 22, "#1c1917");
      r(cx - 8, y + 33, 16, 20, "#292524");
      // Smoothly swinging 1Hz golden pendulum
      const pendX = cx + Math.round(Math.sin(time * 0.00314) * 5);
      ctx.strokeStyle = "#f5b942";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, y + 33);
      ctx.lineTo(pendX, y + 48);
      ctx.stroke();
      r(pendX - 3, y + 45, 6, 6, "#facc15");
      r(pendX - 2, y + 46, 2, 2, "#fef9c3");
      // Glass pane glint
      r(cx - 7, y + 34, 3, 18, "rgba(255,255,255,0.14)");
    } else if (v === "vinyl_jukebox") {
      shadowRect(x, y + 4, w, h - 2);
      // Retro arch-top mahogany & chrome jukebox
      r(x + 2, y + 6, w - 4, h - 6, "#5c240c");
      r(x + 6, y, w - 12, 8, "#7c2d12");
      // Cycling rainbow neon arch border tubes!
      const hue = Math.floor((time * 0.08) % 360);
      const neonCol = `hsl(${hue}, 85%, 62%)`;
      const neonCol2 = `hsl(${(hue + 140) % 360}, 85%, 62%)`;
      r(x + 2, y + 8, 4, h - 16, neonCol);
      r(x + w - 6, y + 8, 4, h - 16, neonCol2);
      r(x + 6, y + 2, w - 12, 4, neonCol);
      // Illuminated vinyl playback window
      r(x + 9, y + 10, w - 18, 22, "#0f172a");
      r(x + 11, y + 12, w - 22, 18, "#1e293b");
      // Spinning vinyl record inside window
      const recX = cx;
      const recY = y + 21;
      ctx.fillStyle = "#090b10";
      ctx.beginPath();
      ctx.arc(recX, recY, 8, 0, Math.PI * 2);
      ctx.fill();
      r(recX - 3, recY - 3, 6, 6, "#ef4444");
      r(recX - 1, recY - 1, 2, 2, "#f8fafc");
      const spinAng = time * 0.008;
      r(recX + Math.cos(spinAng) * 5 - 1, recY + Math.sin(spinAng) * 5 - 1, 2, 2, "#e2e8f0");
      // Chrome button strip & speaker grille
      r(x + 8, y + 34, w - 16, 4, "#cbd5e1");
      r(x + 9, y + 40, w - 18, 18, "#92400e");
      for (let gx = x + 12; gx < x + w - 12; gx += 5) {
        r(gx, y + 42, 2, 14, "#f5b942");
      }
      // Floating pixel musical note rising above jukebox every 700ms!
      const notePhase = (time % 700) / 700;
      const ny = y - 2 - notePhase * 18;
      const nx = cx + Math.sin(time * 0.008) * 6;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - notePhase);
      drawStyledParticle(ctx, "note", nx, ny, 5, neonCol, notePhase);
      ctx.restore();
    } else if (v === "pixel_fireplace") {
      shadowRect(x, y + 4, w, h - 2);
      // Red-brick masonry hearth & warm oak mantle
      r(x, y + 4, w, h - 4, "#7f1d1d");
      r(x + 2, y + 6, w - 4, h - 8, "#b91c1c");
      // Crisp pixel brickwork mortar pattern
      for (let by = y + 10; by < y + h - 4; by += 8) {
        r(x + 2, by, w - 4, 1, "#94a3b8");
        const off = ((by - y) / 8) % 2 === 0 ? 0 : 7;
        for (let bx = x + 6 + off; bx < x + w - 6; bx += 14) {
          r(bx, by, 1, 8, "#94a3b8");
        }
      }
      // Heavy oak mantlepiece on top
      r(x - 3, y, w + 6, 8, "#5c3c24");
      r(x - 2, y + 1, w + 4, 4, "#8b5a2b");
      // Dark arched firebox & crossed logs
      r(x + 16, y + 14, w - 32, h - 18, "#181010");
      r(x + 22, y + h - 12, w - 44, 6, "#451a03");
      r(x + 26, y + h - 14, w - 52, 4, "#78350f");
      // 3-tier dancing flames across 7 columns!
      for (let col = 0; col < 7; col++) {
        const wave = Math.sin(time * 0.018 + col * 1.9);
        const fx = x + 21 + col * 6;
        const fhRed = Math.round(13 + wave * 4);
        const fhOrg = Math.round(9 + wave * 3);
        const fhYel = Math.round(5 + wave * 2);
        r(fx, y + h - 12 - fhRed, 6, fhRed, "#dc2626");
        r(fx + 1, y + h - 11 - fhOrg, 4, fhOrg, "#f97316");
        r(fx + 2, y + h - 10 - fhYel, 2, fhYel, "#fde047");
      }
      // Rising 2x2 glowing orange embers inside hearth
      for (let sp = 0; sp < 3; sp++) {
        const spPhase = ((time * 0.0014 + sp * 0.37) % 1);
        const sx = x + 28 + sp * 13 + Math.sin(time * 0.01 + sp) * 3;
        const sy = y + h - 18 - spPhase * 16;
        ctx.save();
        ctx.globalAlpha = 1 - spPhase;
        r(sx, sy, 2, 2, "#fb923c");
        ctx.restore();
      }
    } else if (v === "server_rack") {
      shadowRect(x, y + 4, w, h - 2);
      // Matte-black enterprise AI server rack cabinet
      r(x, y, w, h, "#090d16");
      r(x + 2, y + 2, w - 4, h - 4, "#1e293b");
      // 6 horizontal server blades with 6x4 async blinking LEDs
      const ledCols = ["#4ade80", "#38bdf8", "#fbbf24", "#4ade80"];
      const tick = Math.floor(time / 140);
      for (let row = 0; row < 6; row++) {
        const by = y + 5 + row * 9;
        r(x + 5, by, w - 15, 7, "#0f172a");
        r(x + 7, by + 2, 10, 3, "#334155"); // Vent grille
        for (let col = 0; col < 4; col++) {
          const isOn = (tick * 17 + row * 7 + col * 13) % 5 !== 0;
          r(x + 20 + col * 4, by + 2, 2, 2, isOn ? ledCols[(row + col) % 4] : "#1e293b");
        }
      }
      // Pulsing cyan liquid-cooling vertical bar along right rail
      const coolAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.005));
      r(x + w - 8, y + 5, 4, h - 10, "#0c4a6e");
      ctx.save();
      ctx.globalAlpha = coolAlpha;
      r(x + w - 7, y + 6, 2, h - 12, "#38bdf8");
      ctx.restore();
    } else if (v === "arcane_rug") {
      // Walkable glowing arcane portal sigil rug
      ctx.save();
      ctx.translate(cx, cy);
      const rad = Math.min(w, h) / 2 - 4;
      // Deep obsidian indigo portal circle
      ctx.fillStyle = "rgba(15, 12, 34, 0.86)";
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
      const sigilCol = pulse > 0.5 ? "#a855f7" : "#38bdf8";
      const altCol = pulse > 0.5 ? "#38bdf8" : "#c084fc";
      // Outer rotating rune ring (+time * 0.0008)
      ctx.save();
      ctx.rotate(time * 0.0008);
      ctx.strokeStyle = sigilCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad - 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rad - 14, 0, Math.PI * 2);
      ctx.stroke();
      // 12 crisp pixel rune glyphs around outer ring
      ctx.fillStyle = altCol;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const rx = Math.round(Math.cos(a) * (rad - 9));
        const ry = Math.round(Math.sin(a) * (rad - 9));
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
      ctx.restore();
      // Counter-rotating inner 6-point hexagram star (-time * 0.0012)
      ctx.save();
      ctx.rotate(-time * 0.0012);
      ctx.strokeStyle = altCol;
      ctx.lineWidth = 2;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3 + (tri * Math.PI) / 3;
          const px = Math.cos(a) * (rad - 20);
          const py = Math.sin(a) * (rad - 20);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      // Rising glowing 2x2 mana motes
      for (let m = 0; m < 5; m++) {
        const mp = (time * 0.0009 + m * 0.21) % 1;
        const mx = Math.cos(m * 1.9 + time * 0.001) * (rad * 0.55);
        const my = Math.sin(m * 2.3) * (rad * 0.35) - mp * 20;
        ctx.globalAlpha = 1 - mp;
        ctx.fillStyle = m % 2 === 0 ? "#c084fc" : "#7dd3fc";
        ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
      }
      ctx.restore();
    } else if (v === "indoor_firepit") {
      shadowEllipse(cx, cy + 4, 38, 34);
      // Circular matte-black stone pit rim
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      // Glowing lava-stone ember bed
      ctx.fillStyle = "#450a0a";
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      for (let e = 0; e < 8; e++) {
        const ea = (e * Math.PI * 2) / 8;
        r(cx + Math.cos(ea) * 12 - 2, cy + Math.sin(ea) * 10 - 2, 5, 4, e % 2 === 0 ? "#ea580c" : "#dc2626");
      }
      // 5 staggered flickering flame tongues (~10Hz)
      const ftick = Math.floor(time / 100);
      const offsets = [-10, -5, 0, 5, 10];
      for (let i = 0; i < 5; i++) {
        const fh = 12 + ((ftick + i * 3) % 4) * 3;
        const fx = cx + offsets[i] - 2;
        r(fx, cy + 4 - fh, 5, fh, "#dc2626");
        r(fx + 1, cy + 4 - Math.round(fh * 0.72), 3, Math.round(fh * 0.72), "#f97316");
        r(fx + 1, cy + 4 - Math.round(fh * 0.38), 2, Math.round(fh * 0.38), "#fef08a");
      }
      // Translucent glass wind-guard octagon rim
      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v === "dance_floor") {
      // Walkable 7x5 interactive LED Disco Dance Floor!
      r(x - 2, y - 2, w + 4, h + 4, "#0f172a");
      const tile = 20;
      const cols = Math.max(1, Math.floor(w / tile));
      const rows = Math.max(1, Math.floor(h / tile));
      const beat = Math.floor(time / 320);
      const palette = ["#f43f5e", "#a855f7", "#38bdf8", "#2dd4bf", "#facc15", "#fb923c"];
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const tx = x + cc * tile;
          const ty = y + rr * tile;
          let stepped = false;
          if (Array.isArray(floorWalkers)) {
            for (let wi = 0; wi < floorWalkers.length; wi++) {
              const wk = floorWalkers[wi];
              if (wk && wk.x >= tx && wk.x < tx + tile && wk.y >= ty && wk.y < ty + tile) {
                stepped = true;
                break;
              }
            }
          }
          const baseCol = stepped
            ? "#ffffff"
            : palette[(cc + rr + beat) % palette.length];
          r(tx + 1, ty + 1, tile - 2, tile - 2, baseCol);
          r(tx + 3, ty + 3, tile - 6, tile - 6, stepped ? "#e0f2fe" : "rgba(255,255,255,0.22)");
        }
      }
    } else if (v === "coral_aquarium") {
      shadowRect(x, y + 4, w, h - 2);
      // Teak cabinet stand & upper trim
      r(x, y + h - 12, w, 12, "#5c3c24");
      r(x + 3, y + h - 10, w - 6, 8, "#78350f");
      // Panoramic glass tank frame
      r(x, y - 10, w, h - 2, "#1e293b");
      const tx = x + 3;
      const ty = y - 7;
      const tw = w - 6;
      const th = h - 8;
      // Azure gradient water
      const wGrad = ctx.createLinearGradient(0, ty, 0, ty + th);
      wGrad.addColorStop(0, "#38bdf8");
      wGrad.addColorStop(1, "#0369a1");
      ctx.fillStyle = wGrad;
      ctx.fillRect(tx, ty, tw, th);
      // Warm sandy seabed + pink/purple reef coral
      r(tx, ty + th - 6, tw, 6, "#fde68a");
      r(tx + 10, ty + th - 14, 10, 9, "#f472b6");
      r(tx + 14, ty + th - 18, 4, 6, "#fbcfe8");
      r(tx + tw - 22, ty + th - 13, 12, 8, "#c084fc");
      // Swaying green kelp blades
      for (let k = 0; k < 4; k++) {
        const kx = tx + 26 + k * 14;
        const sway = Math.round(Math.sin(time * 0.003 + k) * 2);
        r(kx, ty + th - 14, 3, 9, "#16a34a");
        r(kx + sway, ty + th - 22, 3, 9, "#22c55e");
      }
      // 3 distinct swimming tropical fish flipping smoothly at glass walls!
      const fishDefs = [
        { speed: 0.022, yOff: 10, col: "#f97316", stripe: "#ffffff", phase: 0.1 }, // Clownfish
        { speed: 0.031, yOff: 19, col: "#38bdf8", stripe: "#ef4444", phase: 0.55 }, // Neon tetra
        { speed: 0.018, yOff: 26, col: "#facc15", stripe: "#eab308", phase: 0.8 }, // Yellow tang
      ];
      for (const f of fishDefs) {
        const span = tw - 16;
        const cycle = ((time * f.speed * 0.02 + f.phase) % 2);
        const goingRight = cycle < 1;
        const prog = goingRight ? cycle : 2 - cycle;
        const fx = tx + 6 + prog * span;
        const fy = ty + f.yOff + Math.sin(time * 0.005 + f.phase * 9) * 2;
        r(fx, fy, 7, 4, f.col);
        r(fx + 3, fy, 2, 4, f.stripe);
        r(goingRight ? fx - 3 : fx + 7, fy + 1, 3, 2, f.col); // Tail fin
      }
      // Rising 2x2 white bubbles
      for (let b = 0; b < 4; b++) {
        const bp = (time * 0.0007 + b * 0.27) % 1;
        r(tx + 14 + b * 22, ty + th - 8 - bp * (th - 10), 2, 2, "rgba(255,255,255,0.8)");
      }
      // Top tank lid & glass glint
      r(x, y - 11, w, 4, "#334155");
      r(tx + 4, ty + 2, 14, 2, "rgba(255,255,255,0.38)");
    } else if (v === "marble_fountain") {
      shadowEllipse(cx, cy + 4, 42, 38);
      // Circular sculpted white marble outer basin
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 37, 0, Math.PI * 2);
      ctx.fill();
      // Shimmering turquoise basin water
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc(cx, cy - 1, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 27, 0, Math.PI * 2);
      ctx.fill();
      // Expanding concentric pixel water ripples
      for (let rp = 0; rp < 2; rp++) {
        const prog = (time * 0.00075 + rp * 0.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - prog).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 10 + prog * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Sculpted center marble pedestal & upper bowl
      r(cx - 8, cy - 14, 16, 18, "#e2e8f0");
      r(cx - 12, cy - 18, 24, 6, "#f8fafc");
      r(cx - 4, cy - 28, 8, 12, "#cbd5e1");
      // Animated cascading pixel water arcs (4-frame cycle every 90ms)
      const frame = Math.floor(time / 90) % 4;
      const jetCol = frame % 2 === 0 ? "#ffffff" : "#bae6fd";
      r(cx - 2, cy - 33 - (frame % 2), 4, 6, jetCol);
      for (const dir of [-1, 1]) {
        r(cx + dir * 4, cy - 30 + frame, 3, 4, jetCol);
        r(cx + dir * 9, cy - 25 + frame * 2, 3, 5, "#bae6fd");
        r(cx + dir * 13, cy - 14 + frame * 2, 3, 6, "#e0f2fe");
      }
    } else if (v === "indoor_koi_pond") {
      shadowEllipse(cx, cy + 4, 58, 42);
      // Emerald pond water basin
      ctx.fillStyle = "#115e59";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f766e";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48, 33, 0, 0, Math.PI * 2);
      ctx.fill();
      // Mossy river-stone cobbled border rim
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI * 2) / 18;
        const sx = cx + Math.cos(a) * 52;
        const sy = cy + Math.sin(a) * 36;
        r(sx - 6, sy - 5, 12, 10, i % 3 === 0 ? "#64748b" : "#94a3b8");
        if (i % 4 === 0) r(sx - 3, sy - 4, 5, 3, "#4ade80");
      }
      // Expanding white ripple ring every 1600ms
      const ripProg = (time % 1600) / 1600;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 * (1 - ripProg)).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx - 12, cy + 4, 5 + ripProg * 22, 4 + ripProg * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // 2 articulated koi swimming smooth Lissajous figure-8 curves!
      const koiDefs = [
        { phase: 0, speed: 0.00095, body: "#f97316", spot: "#ffffff" },
        { phase: Math.PI, speed: 0.0008, body: "#ffffff", spot: "#ef4444" },
      ];
      for (const k of koiDefs) {
        const t = time * k.speed + k.phase;
        const kx = cx + Math.sin(t) * 34;
        const ky = cy + Math.sin(t * 2) * 20;
        const vx = Math.cos(t) * 34;
        const vy = Math.cos(t * 2) * 40;
        const ang = Math.atan2(vy, vx);
        const wag = Math.sin(time * 0.014 + k.phase) * 2;
        ctx.save();
        ctx.translate(Math.round(kx), Math.round(ky));
        ctx.rotate(ang);
        ctx.fillStyle = k.body;
        ctx.fillRect(-5, -3, 11, 6);
        ctx.fillStyle = k.spot;
        ctx.fillRect(-1, -2, 4, 4);
        ctx.fillStyle = k.body;
        ctx.fillRect(-10, -2 + wag * 0.5, 5, 4);
        ctx.restore();
      }
      // Floating emerald lily pads & blooming pink lotus
      const pads = [
        [cx - 28, cy - 16],
        [cx + 26, cy + 12],
        [cx + 18, cy - 18],
      ];
      for (let p = 0; p < pads.length; p++) {
        const [px, py] = pads[p];
        r(px - 6, py - 5, 12, 10, "#15803d");
        r(px - 4, py - 3, 8, 6, "#22c55e");
        r(px + 2, py - 1, 4, 2, "#0f766e"); // Notch
        if (p === 0) {
          r(px - 3, py - 4, 6, 6, "#f472b6");
          r(px - 1, py - 2, 2, 2, "#fef08a");
        }
      }
    } else if (v === "desk_train_set") {
      shadowRect(x, y + 4, w, h - 2);
      // Walnut diorama table & lush alpine grass meadow
      r(x, y, w, h, "#5c3c24");
      r(x + 4, y + 4, w - 8, h - 8, "#15803d");
      r(x + 6, y + 6, w - 12, h - 12, "#22c55e");
      // Oval railway loop (radius rx=34, ry=20)
      const rx = 34;
      const ry = 20;
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Tiny alpine village cabin & miniature pine trees in center
      r(cx - 10, cy - 4, 12, 9, "#fef3c7");
      r(cx - 12, cy - 8, 16, 5, "#dc2626");
      const pines = [[cx + 10, cy - 6], [cx + 18, cy + 2], [cx - 20, cy + 4]];
      for (const [px, py] of pines) {
        r(px, py + 4, 2, 4, "#78350f");
        r(px - 3, py - 2, 8, 6, "#14532d");
        r(px - 2, py - 5, 6, 4, "#166534");
      }
      // 3-car pixel train orbiting oval track smoothly!
      const baseProg = (time * 0.00025) % 1;
      const carCols = ["#dc2626", "#2563eb", "#eab308"];
      for (let car = 2; car >= 0; car--) {
        const p = (baseProg - car * 0.065 + 1) % 1;
        const a = p * Math.PI * 2;
        const tx = cx + Math.cos(a) * rx;
        const ty = cy + Math.sin(a) * ry;
        const ang = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx);
        ctx.save();
        ctx.translate(Math.round(tx), Math.round(ty));
        ctx.rotate(ang);
        ctx.fillStyle = carCols[car];
        ctx.fillRect(-5, -3, 10, 6);
        ctx.fillStyle = car === 0 ? "#1e293b" : "#fef3c7";
        ctx.fillRect(car === 0 ? 1 : -3, -2, 3, 4);
        ctx.restore();
        // Rising white steam puffs from locomotive smokestack!
        if (car === 0) {
          const stPhase = (time * 0.003) % 1;
          ctx.save();
          ctx.globalAlpha = 1 - stPhase;
          r(tx - 1, ty - 5 - stPhase * 12, 3, 3, "#ffffff");
          ctx.restore();
        }
      }
      // Snow-capped rock mountain tunnel over north edge of track!
      r(cx - 16, y + 3, 32, 16, "#64748b");
      r(cx - 12, y + 1, 24, 9, "#94a3b8");
      r(cx - 8, y + 1, 16, 4, "#f8fafc");
    } else if (v === "tesla_coil") {
      shadowEllipse(cx, y + h - 3, 18, 7);
      // Heavy insulated slate base
      r(x + 4, y + h - 14, w - 8, 12, "#1e293b");
      r(x + 6, y + h - 16, w - 12, 4, "#334155");
      r(cx - 4, y + h - 10, 8, 3, "#38bdf8");
      // Wound copper secondary cylinder
      r(cx - 7, y + 18, 14, h - 34, "#92400e");
      for (let cyy = y + 20; cyy < y + h - 16; cyy += 4) {
        r(cx - 7, cyy, 14, 2, "#d97706");
        r(cx - 4, cyy, 4, 2, "#fbbf24");
      }
      // Chrome top toroid capacitor ring
      r(cx - 15, y + 8, 30, 10, "#94a3b8");
      r(cx - 13, y + 9, 26, 6, "#cbd5e1");
      r(cx - 10, y + 10, 14, 3, "#f8fafc");
      // Every 85ms: 3 procedural jagged 4-segment pixel lightning bolts!
      const step = Math.floor(time / 85);
      for (let b = 0; b < 3; b++) {
        const hash = (n) => Math.sin(step * 12.9898 + b * 78.233 + n * 43.123) * 43758.5453;
        const rand = (n) => hash(n) - Math.floor(hash(n));
        const ang = (b * Math.PI * 2) / 3 + rand(1) * 1.4;
        const pts = [[cx + Math.cos(ang) * 12, y + 13]];
        for (let seg = 1; seg <= 4; seg++) {
          const dist = 12 + seg * 7;
          const jitterX = (rand(seg * 2) - 0.5) * 9;
          const jitterY = (rand(seg * 2 + 1) - 0.5) * 9;
          pts.push([cx + Math.cos(ang) * dist + jitterX, y + 13 + Math.sin(ang) * (dist * 0.55) + jitterY]);
        }
        // Indigo outer arc halo
        ctx.strokeStyle = "#818cf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
        ctx.stroke();
        // Crisp ice-white inner arc core
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
        ctx.stroke();
      }
    } else if (v === "hologram_table") {
      shadowEllipse(cx, cy + 8, 44, 28);
      // Dark hexagonal sci-fi war table chassis
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 6);
      ctx.lineTo(x + w - 16, y + 6);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(x + w - 16, y + h - 6);
      ctx.lineTo(x + 16, y + h - 6);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Inner projector emitter ring
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Translucent cyan holographic light cone
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.lineTo(cx + 28, cy - 34);
      ctx.lineTo(cx - 28, cy - 34);
      ctx.closePath();
      ctx.fill();
      // Floating rotating pixel Earth globe with scrolling continents inside clipped circle!
      const gy = cy - 22 + Math.sin(time * 0.004) * 2.5;
      const gr = 15;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, gy, gr, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(14, 165, 233, 0.72)";
      ctx.fillRect(cx - gr, gy - gr, gr * 2, gr * 2);
      // Horizontally scrolling pixel landmass blocks
      const scroll = ((time * 0.014) % 44) - 22;
      ctx.fillStyle = "#4ade80";
      const landmasses = [
        [-22, -8, 12, 8],
        [-4, -10, 14, 10],
        [14, -4, 10, 9],
        [-14, 4, 12, 7],
        [8, 6, 11, 6],
      ];
      for (const [lx, ly, lw, lh] of landmasses) {
        for (const wrap of [-44, 0, 44]) {
          ctx.fillRect(Math.round(cx + lx + scroll + wrap), Math.round(gy + ly), lw, lh);
        }
      }
      // Sweeping holographic scanline across globe
      const scanY = gy - gr + ((time * 0.025) % (gr * 2));
      ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
      ctx.fillRect(cx - gr, Math.round(scanY), gr * 2, 2);
      ctx.restore();
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();
      // Orbiting bright pixel satellite
      const satA = time * 0.0036;
      const sx = cx + Math.cos(satA) * 22;
      const sy = gy + Math.sin(satA) * 7;
      r(sx - 2, sy - 2, 4, 4, "#ffffff");
      r(sx - 5, sy - 1, 2, 2, "#38bdf8");
      r(sx + 3, sy - 1, 2, 2, "#38bdf8");
    } else if (v === "indoor_sakura_tree") {
      // Grand Indoor Sakura Tree (88x84, trunk collider 36x30 at bottom center)
      shadowEllipse(cx, y + h - 8, 36, 14, 0.22);
      // Fallen decorative pink petals resting around trunk base
      r(cx - 24, y + h - 10, 4, 2, "#fbcfe8");
      r(cx + 18, y + h - 7, 4, 2, "#f9a8d4");
      r(cx - 12, y + h - 4, 3, 2, "#f472b6");
      // Sturdy gnarled dark-cherry tree trunk & flaring roots
      r(cx - 14, y + h - 14, 28, 8, "#451a03");
      r(cx - 9, y + h - 42, 18, 32, "#5c2d1c");
      r(cx - 6, y + h - 38, 5, 24, "#7c3f26");
      r(cx - 20, y + h - 48, 16, 8, "#5c2d1c");
      r(cx + 4, y + h - 50, 18, 8, "#5c2d1c");
      // Lush multi-tiered sakura blossom canopy swaying gently!
      const sway = Math.sin(time * 0.002) * 2;
      const cyTop = y + 8;
      r(x + 2 + sway, cyTop + 8, 84, 32, "#be185d");
      r(x + 8 + sway, cyTop - 6, 72, 34, "#ec4899");
      r(x + 16 + sway * 1.2, cyTop - 16, 56, 26, "#f472b6");
      r(x + 6 + sway, cyTop + 4, 32, 20, "#f472b6");
      r(x + 50 + sway, cyTop + 2, 30, 20, "#f472b6");
      // Bright sun-dappled pastel pink highlights
      r(x + 18 + sway * 1.2, cyTop - 12, 26, 12, "#fbcfe8");
      r(x + 48 + sway, cyTop - 4, 20, 12, "#fbcfe8");
      r(x + 12 + sway, cyTop + 8, 18, 8, "#fbcfe8");
      r(x + 24 + sway * 1.2, cyTop - 10, 10, 5, "#fff1f2");
      r(x + 54 + sway, cyTop - 1, 8, 4, "#fff1f2");
      // 5 continuously drifting 3x2 pink petals fluttering downward!
      for (let p = 0; p < 5; p++) {
        const prog = (time * 0.00045 + p * 0.21) % 1;
        const px = x + 12 + p * 16 + Math.sin(time * 0.003 + p * 2.4) * 8;
        const py = cyTop + 6 + prog * 68;
        ctx.save();
        ctx.globalAlpha = prog > 0.85 ? (1 - prog) / 0.15 : 0.95;
        r(px, py, 3, 2, p % 2 === 0 ? "#fbcfe8" : "#f9a8d4");
        ctx.restore();
      }
    } else if (v === "golden_mochi_statue") {
      // Legendary Golden Mochi Shrine Fountain (76x76)!
      shadowEllipse(cx, cy + 5, 38, 34);
      // Carved stone shrine basin rim + jade water pool
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 33, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f766e";
      ctx.beginPath();
      ctx.arc(cx, cy - 1, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#14b8a6";
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2);
      ctx.fill();
      // Golden center pedestal
      r(cx - 14, cy - 4, 28, 12, "#a16207");
      r(cx - 12, cy - 6, 24, 6, "#eab308");
      // Gleaming 24k Gold Mochi Cat Statue!
      r(cx - 11, cy - 20, 22, 16, "#ca8a04"); // Seated chubby body
      r(cx - 9, cy - 19, 18, 14, "#facc15");
      r(cx - 5, cy - 14, 10, 8, "#fef08a"); // Belly shine
      // Red shrine collar with tiny bell
      r(cx - 10, cy - 21, 20, 3, "#dc2626");
      r(cx - 2, cy - 19, 4, 4, "#fef08a");
      // Golden Mochi head & pointy ears
      r(cx - 10, cy - 34, 20, 14, "#eab308");
      r(cx - 8, cy - 33, 16, 12, "#facc15");
      r(cx - 10, cy - 39, 6, 6, "#eab308"); // Left ear
      r(cx + 4, cy - 39, 6, 6, "#eab308"); // Right ear
      r(cx - 9, cy - 37, 3, 3, "#fef08a");
      r(cx + 6, cy - 37, 3, 3, "#fef08a");
      // Happy smiling golden shrine cat face
      r(cx - 6, cy - 28, 3, 2, "#78350f");
      r(cx + 3, cy - 28, 3, 2, "#78350f");
      r(cx - 1, cy - 25, 2, 2, "#b45309");
      // Beckoning raised left lucky paw oscillating smoothly!
      const pawWave = Math.round(Math.sin(time * 0.005) * 3);
      r(cx - 14, cy - 28 + pawWave, 6, 9, "#facc15");
      r(cx - 13, cy - 27 + pawWave, 3, 4, "#fef08a");
      // Cascading golden fountain water jets pouring into jade basin
      const jetStep = Math.floor(time / 100) % 3;
      for (const side of [-1, 1]) {
        r(cx + side * 12, cy - 6 + jetStep, 3, 6, "#fde047");
        r(cx + side * 16, cy + jetStep * 2, 3, 5, "#fef9c3");
      }
      // Sweeping diagonal metallic white shine every 2200ms
      const shinePhase = (time % 2200) / 2200;
      if (shinePhase < 0.25) {
        const sOff = (shinePhase / 0.25) * 24 - 12;
        ctx.save();
        ctx.globalAlpha = 0.72;
        r(cx + sOff, cy - 34, 4, 26, "#ffffff");
        ctx.restore();
      }
      // 4 twinkling golden stars around fountain base
      for (let st = 0; st < 4; st++) {
        const a = (st * Math.PI) / 2 + Math.PI / 4;
        const tw = Math.floor(time / 240 + st) % 2 === 0;
        const sx = cx + Math.cos(a) * 29;
        const sy = cy + Math.sin(a) * 26;
        if (tw) {
          r(sx - 1, sy - 3, 2, 6, "#fef08a");
          r(sx - 3, sy - 1, 6, 2, "#fef08a");
        } else {
          r(sx - 1, sy - 1, 2, 2, "#facc15");
        }
      }
    }
  }

  // Standalone animated furniture preview helper for Pixel Shop try-on stage
  function drawFurniturePreview(ctx, variant, time = 0) {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Cozy studio pedestal backdrop matching drawAvatarPreview
    const grad = ctx.createRadialGradient(
      w / 2,
      h * 0.56,
      10,
      w / 2,
      h * 0.56,
      w * 0.52,
    );
    grad.addColorStop(0, "#2a3448");
    grad.addColorStop(1, "#111622");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm oak preview floor circle
    ctx.fillStyle = "#c89b6e";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.78, w * 0.38, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8b6240";
    ctx.lineWidth = 3;
    ctx.stroke();

    const spec = FURNITURE_SPECS[variant];
    if (!spec) return;

    // Account for 2.5D vertical headroom on tall pieces so nothing clips at top
    const topHeadroomMap = {
      sakura_bonsai: 16,
      golden_monstera: 18,
      bamboo_screen: 30,
      glass_partition: 28,
      bookshelf_grand: 36,
      trophy_cabinet: 32,
      cat_tree: 14,
      espresso_cart: 22,
      grandfather_clock: 10,
      coral_aquarium: 14,
      hologram_table: 24,
      indoor_sakura_tree: 16,
    };
    const headroom = topHeadroomMap[variant] || 6;
    const visualW = spec.w + (variant === "persian_rug" ? 14 : 6);
    const visualH = spec.h + headroom;
    const scale = Math.min((w - 28) / visualW, (h - 32) / visualH, 2.2);

    ctx.save();
    const drawX = (w - spec.w * scale) / 2;
    const drawY = (h - visualH * scale) / 2 + headroom * scale;
    ctx.translate(Math.round(drawX), Math.round(drawY));
    ctx.scale(scale, scale);
    drawFurnitureItem(
      ctx,
      { kind: "furniture", variant, x: 0, y: 0, w: spec.w, h: spec.h },
      time,
      [],
    );
    ctx.restore();
  }

  // ---- Main Procedural Office Renderer Class ----
  class OfficeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;

      // Offscreen static map canvas (rendered once for blazing 60fps)
      this.staticCanvas = document.createElement("canvas");
      this.staticCanvas.width = WORLD_W;
      this.staticCanvas.height = WORLD_H;
      this.staticCtx = this.staticCanvas.getContext("2d");
      this.staticCtx.imageSmoothingEnabled = false;

      this.buildStaticMap();

      // Smooth interpolation caches for remote players & NPCs
      this.interpPlayers = new Map();
      this.interpNpcs = new Map();
      this.particles = [];
      this.clickRipple = null;
      this.elevatorOpenRatio = 0;
      this.whiteboardProgress = 0;
      this.lastTickTime = performance.now();
      this.lastAmbientSpawn = 0;
      this.lastTrailSpawn = 0;
      this.lastFeatherSpawn = 0;
      this.rainbowIdx = 0;
      this.buildOverlay = null;

      // Pre-generate deterministic twinkling stars for night windows
      this.stars = [];
      for (let i = 0; i < 42; i++) {
        const win = WINDOWS[i % WINDOWS.length];
        this.stars.push({
          x: win.x + 8 + ((i * 53) % (win.w - 16)),
          y: 22 + ((i * 29) % 30),
          phase: i * 1.17,
        });
      }
    }

    // Pre-draw static floor tiles, walls, rugs, and non-depth-sorted decor
    buildStaticMap() {
      const ctx = this.staticCtx;

      // 1. Base Wood Plank Floor (Warm Kairosoft / Gather Town oak planks)
      ctx.fillStyle = "#cfa376";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const plankH = 16;
      const plankW = 64;
      for (let y = 84; y < WORLD_H - 24; y += plankH) {
        const row = (y / plankH) | 0;
        const offset = (row % 2) * (plankW / 2);
        for (let x = 16 - offset; x < WORLD_W - 16; x += plankW) {
          const hash = ((x * 73 + y * 137) >>> 0) % 5;
          const colors = [
            "#cfa376",
            "#c89b6e",
            "#d5ab7f",
            "#c59668",
            "#d1a679",
          ];
          ctx.fillStyle = colors[hash];
          ctx.fillRect(x, y, plankW, plankH);
          // Subtle plank seam
          ctx.fillStyle = "rgba(122, 82, 46, 0.22)";
          ctx.fillRect(x, y + plankH - 1, plankW, 1);
          ctx.fillRect(x + plankW - 1, y, 1, plankH);
        }
      }

      // 2. Zone Floor Treatments
      // Breakroom Checkered Kitchen Tile (Top-Right: 1110..1576, 88..452)
      const tileSize = 24;
      for (let y = 88; y < 462; y += tileSize) {
        for (let x = 1110; x < WORLD_W - 24; x += tileSize) {
          const isAlt = (((x / tileSize) | 0) + ((y / tileSize) | 0)) % 2 === 0;
          ctx.fillStyle = isAlt ? "#eadac3" : "#dcc3a1";
          ctx.fillRect(x, y, tileSize, tileSize);
        }
      }
      // Subtle floor transition strip between workspace wood and breakroom tile
      ctx.fillStyle = "#9d7450";
      ctx.fillRect(1108, 88, 4, 384);

      // Glass Meeting Room Carpet (Bottom-Right: 1116..1576, 480..876)
      ctx.fillStyle = "#9aaec2";
      ctx.fillRect(1116, 480, 460, 396);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let y = 480; y < 876; y += 20) {
        ctx.fillRect(1116, y, 460, 1);
      }
      for (let x = 1116; x < 1576; x += 20) {
        ctx.fillRect(x, 480, 1, 396);
      }

      // Ping-Pong / Arcade Corner Chill Mat (Bottom-Left: 32..292, 582..868)
      this.drawPixelRug(
        ctx,
        32,
        582,
        260,
        286,
        "#2d354f",
        "#3d4a70",
        "#4fd1c5",
      );
      // Subtle retro grid lines on arcade zone rug
      ctx.fillStyle = "rgba(79, 209, 197, 0.08)";
      for (let gx = 48; gx < 280; gx += 24) ctx.fillRect(gx, 594, 2, 262);
      for (let gy = 598; gy < 856; gy += 24) ctx.fillRect(44, gy, 236, 2);

      // Subtle Zone Floor Labels (ultra clean, low contrast architectural stencils)
      ctx.save();
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(82, 56, 36, 0.35)";
      ctx.fillText("OPEN WORKSPACE", 660, 444);
      ctx.fillStyle = "rgba(92, 68, 46, 0.42)";
      ctx.fillText("COFFEE BAR & LOUNGE", 1295, 222);
      ctx.fillStyle = "rgba(35, 52, 72, 0.42)";
      ctx.fillText("MEETING ROOM", 1355, 856);
      ctx.fillStyle = "rgba(130, 230, 220, 0.45)";
      ctx.fillText("ARCADE & PING-PONG", 162, 606);
      ctx.restore();

      // 3. Outer Architectural Walls
      // Top interior wall panel (y: 0..92)
      ctx.fillStyle = "#262124";
      ctx.fillRect(0, 0, WORLD_W, 14);
      ctx.fillStyle = "#e7dcc8";
      ctx.fillRect(24, 14, WORLD_W - 48, 66);
      // Wainscoting / Baseboard along top wall
      ctx.fillStyle = "#a47d58";
      ctx.fillRect(24, 76, WORLD_W - 48, 12);
      ctx.fillStyle = "#75553a";
      ctx.fillRect(24, 88, WORLD_W - 48, 4);
      // Soft shadow cast onto floor by top wall
      ctx.fillStyle = "rgba(38, 26, 18, 0.16)";
      ctx.fillRect(24, 92, WORLD_W - 48, 8);

      // Left, Right & Bottom solid walls
      ctx.fillStyle = "#2c2529";
      ctx.fillRect(0, 0, 24, WORLD_H);
      ctx.fillRect(WORLD_W - 24, 0, 24, WORLD_H);
      ctx.fillRect(0, WORLD_H - 24, WORLD_W, 24);

      // Inner warm trim along walls
      ctx.fillStyle = "#5c493e";
      ctx.fillRect(20, 14, 4, WORLD_H - 34);
      ctx.fillRect(WORLD_W - 24, 14, 4, WORLD_H - 34);
      ctx.fillRect(20, WORLD_H - 24, WORLD_W - 40, 4);

      // 4. Wall Decor along Top Wall
      // Bulletin Board in Lobby (x: 42..126, y: 24..68)
      ctx.fillStyle = "#7d5533";
      ctx.fillRect(42, 24, 84, 44);
      ctx.fillStyle = "#c4925c";
      ctx.fillRect(46, 28, 76, 36);
      // Tiny colorful sticky notes on bulletin board
      const notes = [
        [52, 33, "#ffe066"],
        [66, 35, "#ff8787"],
        [82, 32, "#74c0fc"],
        [98, 36, "#8ce99a"],
        [58, 47, "#ffd8a8"],
        [78, 48, "#e599f7"],
        [96, 49, "#ffe066"],
      ];
      for (const [nx, ny, col] of notes) {
        ctx.fillStyle = col;
        ctx.fillRect(nx, ny, 10, 10);
      }

      // Breakroom CAFE neon/wood sign
      ctx.fillStyle = "#3d281f";
      ctx.fillRect(1474, 26, 72, 30);
      ctx.strokeStyle = "#f4a261";
      ctx.lineWidth = 2;
      ctx.strokeRect(1476, 28, 68, 26);
      ctx.fillStyle = "#ffe8c2";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("CAFE", 1510, 46);

      // 5. Static Lobby Furniture
      // Lobby Waiting Bench (46..124, 114..156)
      this.drawShadowRect(ctx, 46, 114, 78, 42);
      ctx.fillStyle = "#6c4932";
      ctx.fillRect(46, 114, 78, 40);
      ctx.fillStyle = "#d4825a";
      ctx.fillRect(50, 120, 70, 28);
      ctx.fillStyle = "#b96943";
      ctx.fillRect(50, 142, 70, 6);
      ctx.fillStyle = "#e39a75";
      ctx.fillRect(52, 122, 20, 16);
      ctx.fillRect(75, 122, 20, 16);
      ctx.fillRect(98, 122, 20, 16);

      // Water Cooler (218..254, 98..144)
      this.drawShadowRect(ctx, 218, 98, 34, 44);
      ctx.fillStyle = "#e9ecef";
      ctx.fillRect(220, 114, 30, 28);
      ctx.fillStyle = "#ced4da";
      ctx.fillRect(220, 134, 30, 8);
      ctx.fillStyle = "#74c0fc";
      ctx.fillRect(224, 98, 22, 18);
      ctx.fillStyle = "#a5d8ff";
      ctx.fillRect(226, 100, 8, 12);
      ctx.fillStyle = "#e05a4f";
      ctx.fillRect(228, 122, 5, 4);
      ctx.fillStyle = "#3b7dd8";
      ctx.fillRect(237, 122, 5, 4);

      // 6. Breakroom Static Counter, Snacks, Fridge, Sofas & Tables
      // Countertop (1155..1460, 94..156)
      this.drawShadowRect(ctx, 1155, 94, 305, 62);
      ctx.fillStyle = "#6f4e37";
      ctx.fillRect(1155, 94, 305, 62);
      ctx.fillStyle = "#f3e5d0";
      ctx.fillRect(1159, 98, 297, 44);
      ctx.fillStyle = "#d9c2a3";
      ctx.fillRect(1159, 138, 297, 4);
      ctx.fillStyle = "#583b28";
      ctx.fillRect(1155, 144, 305, 12);
      // Counter cabinets
      for (let cx = 1165; cx < 1445; cx += 48) {
        ctx.strokeStyle = "#3f281a";
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, 146, 42, 8);
      }
      // Stacked coffee mugs left of espresso machine
      for (let m = 0; m < 3; m++) {
        ctx.fillStyle = ["#ffffff", "#ffe066", "#ff8787"][m];
        ctx.fillRect(1172 + m * 11, 112, 8, 10);
      }
      // Snack pastry tray & colorful pixel donuts (1302..1372)
      ctx.fillStyle = "#8b5e3c";
      ctx.fillRect(1306, 108, 62, 26);
      const donutCols = [
        "#f783ac",
        "#ffd43b",
        "#8d5524",
        "#74c0fc",
        "#ffa94d",
        "#b197fc",
      ];
      for (let i = 0; i < 6; i++) {
        const dx = 1314 + (i % 3) * 18;
        const dy = 114 + ((i / 3) | 0) * 12;
        ctx.fillStyle = "#e0ac69";
        ctx.fillRect(dx, dy, 10, 8);
        ctx.fillStyle = donutCols[i];
        ctx.fillRect(dx + 1, dy, 8, 5);
        ctx.fillStyle = "#8b5e3c";
        ctx.fillRect(dx + 4, dy + 2, 2, 2);
      }
      // Microwave / Toaster oven (1384..1444)
      ctx.fillStyle = "#495057";
      ctx.fillRect(1386, 104, 56, 30);
      ctx.fillStyle = "#212529";
      ctx.fillRect(1390, 108, 36, 22);
      ctx.fillStyle = "#63e6be";
      ctx.fillRect(1430, 110, 8, 5);

      // Breakroom Mini/Full Fridge (1472..1546, 94..160)
      this.drawShadowRect(ctx, 1472, 94, 74, 66);
      ctx.fillStyle = "#dee2e6";
      ctx.fillRect(1472, 94, 74, 64);
      ctx.fillStyle = "#f8f9fa";
      ctx.fillRect(1476, 98, 66, 54);
      ctx.fillStyle = "#adb5bd";
      ctx.fillRect(1476, 144, 66, 10);
      // Fridge handle & cute colorful magnets
      ctx.fillStyle = "#495057";
      ctx.fillRect(1480, 112, 4, 24);
      ctx.fillStyle = "#ff6b6b";
      ctx.fillRect(1502, 110, 6, 6);
      ctx.fillStyle = "#339af0";
      ctx.fillRect(1516, 118, 6, 6);
      ctx.fillStyle = "#51cf66";
      ctx.fillRect(1506, 126, 8, 6);

      // Breakroom Bistro Table & Stools (1168..1234, 302..354)
      this.drawShadowRect(ctx, 1168, 302, 66, 52);
      // Stools
      ctx.fillStyle = "#d98a4e";
      ctx.fillRect(1148, 318, 16, 18);
      ctx.fillRect(1238, 318, 16, 18);
      ctx.fillStyle = "#7f5539";
      ctx.fillRect(1168, 302, 66, 52);
      ctx.fillStyle = "#b07d52";
      ctx.fillRect(1172, 306, 58, 42);
      // Coffee mug on bistro table
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(1196, 320, 8, 8);
      ctx.fillStyle = "#6f4225";
      ctx.fillRect(1198, 322, 4, 4);

      // Breakroom Cozy Lounge Sofas & Coffee Table
      // Top Sofa (1368..1518, 244..292)
      this.drawShadowRect(ctx, 1368, 244, 150, 48);
      ctx.fillStyle = "#2b5d66";
      ctx.fillRect(1368, 244, 150, 46);
      ctx.fillStyle = "#3e7f8a";
      ctx.fillRect(1376, 256, 134, 30);
      // Cushions
      ctx.fillStyle = "#4c96a2";
      ctx.fillRect(1380, 260, 40, 22);
      ctx.fillRect(1423, 260, 40, 22);
      ctx.fillRect(1466, 260, 40, 22);
      // Throw pillow
      ctx.fillStyle = "#f4a261";
      ctx.fillRect(1384, 258, 14, 14);

      // Right Sofa (1502..1550, 302..406)
      this.drawShadowRect(ctx, 1502, 302, 48, 104);
      ctx.fillStyle = "#2b5d66";
      ctx.fillRect(1502, 302, 46, 104);
      ctx.fillStyle = "#3e7f8a";
      ctx.fillRect(1506, 310, 32, 88);
      ctx.fillStyle = "#4c96a2";
      ctx.fillRect(1508, 314, 24, 38);
      ctx.fillRect(1508, 356, 24, 38);
      ctx.fillStyle = "#e9c46a";
      ctx.fillRect(1514, 376, 14, 14);

      // Low Coffee Table (1380..1480, 316..362)
      this.drawShadowRect(ctx, 1380, 316, 100, 46);
      ctx.fillStyle = "#6f4a2d";
      ctx.fillRect(1380, 316, 100, 46);
      ctx.fillStyle = "#9c6e46";
      ctx.fillRect(1384, 320, 92, 36);
      // Magazine & mug
      ctx.fillStyle = "#f8f9fa";
      ctx.fillRect(1396, 328, 20, 14);
      ctx.fillStyle = "#ff6b6b";
      ctx.fillRect(1398, 330, 16, 5);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(1450, 334, 8, 8);

      // 7. Glass Meeting Room Conference Table & Chairs (1248..1462, 618..736)
      // Conference chairs around table
      const confChairs = [
        [1276, 594],
        [1346, 594],
        [1416, 594],
        [1276, 742],
        [1346, 742],
        [1416, 742],
        [1220, 666],
        [1470, 666],
      ];
      for (const [cx, cy] of confChairs) {
        ctx.fillStyle = "rgba(20, 26, 36, 0.22)";
        ctx.fillRect(cx + 2, cy + 4, 24, 20);
        ctx.fillStyle = "#334155";
        ctx.fillRect(cx, cy, 24, 20);
        ctx.fillStyle = "#475569";
        ctx.fillRect(cx + 3, cy + 3, 18, 14);
      }

      // Conference Table
      this.drawShadowRect(ctx, 1248, 618, 214, 118);
      ctx.fillStyle = "#6b472b";
      ctx.fillRect(1248, 618, 214, 118);
      ctx.fillStyle = "#a4754d";
      ctx.fillRect(1254, 624, 202, 102);
      ctx.fillStyle = "#b4845a";
      ctx.fillRect(1260, 630, 190, 90);
      // Center conference spider phone + closed laptops + notepad
      ctx.fillStyle = "#262b33";
      ctx.fillRect(1344, 666, 22, 18);
      ctx.fillStyle = "#38d9a9";
      ctx.fillRect(1352, 673, 6, 4);
      // Laptops on conference table
      ctx.fillStyle = "#ced4da";
      ctx.fillRect(1278, 638, 26, 18);
      ctx.fillRect(1408, 694, 26, 18);
      ctx.fillStyle = "#fff9db";
      ctx.fillRect(1414, 638, 16, 20);

      // 8. Ping-Pong Table Base & Beanbag (Bottom-Left)
      // Ping-Pong Table (82..218, 632..714)
      this.drawShadowRect(ctx, 82, 632, 136, 82);
      ctx.fillStyle = "#1b3d6e";
      ctx.fillRect(82, 632, 136, 82);
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(86, 636, 128, 70);
      // Crisp white court lines
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(88, 638, 124, 2);
      ctx.fillRect(88, 702, 124, 2);
      ctx.fillRect(88, 638, 2, 66);
      ctx.fillRect(210, 638, 2, 66);
      ctx.fillRect(88, 670, 124, 2);
      // Center Net
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(148, 630, 4, 82);
      ctx.fillStyle = "#94a3b8";
      for (let ny = 634; ny < 708; ny += 6) {
        ctx.fillRect(149, ny, 2, 3);
      }
      // Resting Ping-Pong Paddles
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(94, 650, 10, 12);
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(91, 658, 4, 6);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(196, 676, 10, 12);
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(205, 682, 4, 6);

      // Cozy Beanbag Chair (226..274, 792..842)
      ctx.fillStyle = "rgba(15, 18, 30, 0.35)";
      ctx.beginPath();
      ctx.ellipse(250, 826, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e05a4f";
      ctx.beginPath();
      ctx.ellipse(250, 818, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0796f";
      ctx.beginPath();
      ctx.ellipse(246, 813, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // 9. Bottom Decorative Bookshelves (380..540 & 780..940, y: 836..872)
      this.drawBookshelf(ctx, 380, 836, 160, 36);
      this.drawBookshelf(ctx, 780, 836, 160, 36);

      // 10. Elevator Lobby Frame Trim
      ctx.fillStyle = "#3f4552";
      ctx.fillRect(10, 362, 118, 156);
      ctx.fillStyle = "#60697a";
      ctx.fillRect(14, 366, 110, 148);
    }

    setBuildOverlay(cfg) {
      this.buildOverlay = cfg && cfg.active ? cfg : null;
    }

    drawDynamicRug(ctx, rug) {
      const theme = RUG_THEMES[rug.variant] || RUG_THEMES.sage;
      this.drawPixelRug(
        ctx,
        rug.x,
        rug.y,
        rug.w,
        rug.h,
        theme.main,
        theme.border,
        theme.accent,
      );
      if (rug.id === "rug_welcome" && rug.w >= 100 && rug.h >= 60) {
        ctx.fillStyle = theme.accent;
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          "WELCOME",
          Math.round(rug.x + rug.w / 2),
          Math.round(rug.y + rug.h / 2 + 4),
        );
      }
    }

    drawNotePlaque(ctx, note) {
      const text = String(note.text || "TEAM ZONE").toUpperCase();
      ctx.save();
      ctx.font = "bold 11px monospace";
      const tw = ctx.measureText(text).width;
      const pw = Math.max(82, Math.round(tw + 24));
      const ph = 24;
      const px = Math.round(note.x - pw / 2);
      const py = Math.round(note.y - ph / 2);

      const palettes = {
        dark: {
          bg: "rgba(15, 23, 42, 0.88)",
          border: "#64748b",
          text: "#f1f5f9",
          dot: "#94a3b8",
        },
        amber: {
          bg: "rgba(42, 27, 12, 0.9)",
          border: "#f5b942",
          text: "#fef3c7",
          dot: "#fbbf24",
        },
        cyan: {
          bg: "rgba(10, 32, 46, 0.9)",
          border: "#38bdf8",
          text: "#e0f2fe",
          dot: "#38bdf8",
        },
      };
      const pal = palettes[note.style] || palettes.dark;

      ctx.fillStyle = "rgba(12, 16, 26, 0.28)";
      this.roundRect(ctx, px + 2, py + 3, pw, ph, 5);
      ctx.fill();

      ctx.fillStyle = pal.bg;
      this.roundRect(ctx, px, py, pw, ph, 5);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Corner architectural rivets
      ctx.fillStyle = pal.dot;
      ctx.fillRect(px + 5, py + Math.round(ph / 2) - 1, 2, 2);
      ctx.fillRect(px + pw - 7, py + Math.round(ph / 2) - 1, 2, 2);

      ctx.fillStyle = pal.text;
      ctx.textAlign = "center";
      ctx.fillText(text, Math.round(note.x), Math.round(py + 15.5));
      ctx.restore();
    }

    drawPixelRug(ctx, x, y, w, h, mainCol, borderCol, accentCol) {
      ctx.fillStyle = "rgba(30, 20, 14, 0.14)";
      ctx.fillRect(x + 3, y + 3, w, h);
      ctx.fillStyle = borderCol;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = mainCol;
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = accentCol;
      ctx.fillRect(x + 10, y + 10, w - 20, 2);
      ctx.fillRect(x + 10, y + h - 12, w - 20, 2);
      ctx.fillRect(x + 10, y + 10, 2, h - 20);
      ctx.fillRect(x + w - 12, y + 10, 2, h - 20);
    }

    drawShadowRect(ctx, x, y, w, h) {
      ctx.fillStyle = "rgba(32, 20, 12, 0.22)";
      ctx.fillRect(x + 4, y + 6, w, h);
    }

    drawBookshelf(ctx, x, y, w, h) {
      this.drawShadowRect(ctx, x, y, w, h);
      ctx.fillStyle = "#5c3c24";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#7c5334";
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      const bookCols = [
        "#e05a4f",
        "#3b7dd8",
        "#4fa872",
        "#e5a93b",
        "#8c63cc",
        "#f8f9fa",
        "#2fa4a9",
      ];
      for (let bx = x + 8; bx < x + w - 12; bx += 10) {
        const col = bookCols[((bx * 13) >>> 0) % bookCols.length];
        ctx.fillStyle = col;
        ctx.fillRect(bx, y + 6, 8, h - 14);
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(bx + 6, y + 6, 2, h - 14);
      }
    }

    drawPlant(ctx, cx, cy, style) {
      ctx.fillStyle = "rgba(20, 14, 10, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Terracotta pot
      ctx.fillStyle = "#b55d3b";
      ctx.fillRect(cx - 10, cy, 20, 14);
      ctx.fillStyle = "#cc704b";
      ctx.fillRect(cx - 12, cy - 3, 24, 5);
      ctx.fillStyle = "#523624";
      ctx.fillRect(cx - 8, cy - 1, 16, 3);

      // Crisp pixel foliage (tall ficus, round monstera, or desert cactus)
      if (style === "tall") {
        ctx.fillStyle = "#2d6a4f";
        ctx.fillRect(cx - 12, cy - 22, 24, 18);
        ctx.fillRect(cx - 8, cy - 30, 16, 12);
        ctx.fillStyle = "#40916c";
        ctx.fillRect(cx - 14, cy - 16, 12, 10);
        ctx.fillRect(cx + 2, cy - 20, 12, 12);
        ctx.fillStyle = "#74c69d";
        ctx.fillRect(cx - 6, cy - 26, 8, 8);
        ctx.fillRect(cx + 4, cy - 18, 6, 6);
      } else if (style === "cactus") {
        // Ribbed pixel saguaro cactus with twin arms and tiny coral blossom
        ctx.fillStyle = "#2f855a";
        ctx.fillRect(cx - 5, cy - 26, 10, 26);
        ctx.fillRect(cx - 12, cy - 18, 7, 5);
        ctx.fillRect(cx - 12, cy - 24, 5, 8);
        ctx.fillRect(cx + 5, cy - 15, 7, 5);
        ctx.fillRect(cx + 7, cy - 22, 5, 9);
        // Lighter green vertical highlights & spines
        ctx.fillStyle = "#48bb78";
        ctx.fillRect(cx - 2, cy - 25, 3, 23);
        ctx.fillRect(cx - 10, cy - 23, 2, 6);
        ctx.fillRect(cx + 9, cy - 21, 2, 6);
        // Tiny pink/coral blossom atop cactus
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(cx - 3, cy - 30, 6, 4);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(cx - 1, cy - 29, 2, 2);
      } else {
        // Monstera / lush broad-leaf potted plant
        ctx.fillStyle = "#2d6a4f";
        ctx.fillRect(cx - 14, cy - 16, 28, 15);
        ctx.fillStyle = "#40916c";
        ctx.fillRect(cx - 11, cy - 20, 22, 12);
        ctx.fillStyle = "#74c69d";
        ctx.fillRect(cx - 7, cy - 18, 8, 5);
        ctx.fillRect(cx + 2, cy - 14, 7, 4);
        // Leaf split notches
        ctx.fillStyle = "#1b4332";
        ctx.fillRect(cx - 10, cy - 12, 3, 2);
        ctx.fillRect(cx + 7, cy - 11, 3, 2);
      }
    }

    // ---- Dynamic North Windows Sky (Time of Day) ----
    drawWindows(ctx, time, daylight) {
      for (const win of WINDOWS) {
        const y = 18;
        const h = 50;

        // Sky vertical gradient
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, daylight.skyTop);
        grad.addColorStop(1, daylight.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(win.x, y, win.w, h);

        // Distant pixel city skyline silhouette at bottom of window
        ctx.fillStyle =
          daylight.phase === "night" ? "#131b33" : "rgba(55, 72, 102, 0.35)";
        for (let bx = win.x + 6; bx < win.x + win.w - 14; bx += 22) {
          const bh = 12 + (((bx * 17) >>> 0) % 18);
          ctx.fillRect(bx, y + h - bh, 16, bh);
          // Warm tiny city building windows at night / evening
          if (daylight.stars > 0) {
            ctx.fillStyle = "rgba(255, 224, 130, 0.75)";
            for (let wy = y + h - bh + 4; wy < y + h - 4; wy += 6) {
              if ((bx + wy) % 3 !== 0) ctx.fillRect(bx + 3, wy, 3, 3);
              if ((bx + wy) % 2 === 0) ctx.fillRect(bx + 10, wy, 3, 3);
            }
            ctx.fillStyle =
              daylight.phase === "night"
                ? "#131b33"
                : "rgba(55, 72, 102, 0.35)";
          }
        }

        // Drifting pixel clouds (day/sunset) or twinkling stars & moon (night)
        if (daylight.stars > 0.5) {
          for (const st of this.stars) {
            if (st.x >= win.x + 4 && st.x <= win.x + win.w - 4) {
              const twinkle = 0.45 + 0.55 * Math.sin(time * 0.004 + st.phase);
              ctx.fillStyle = `rgba(255, 250, 220, ${twinkle.toFixed(2)})`;
              ctx.fillRect(st.x, st.y, 2, 2);
            }
          }
          // Crescent moon in middle window
          if (win.x === 620) {
            ctx.fillStyle = "#fff3bf";
            ctx.fillRect(win.x + 148, y + 8, 12, 12);
            ctx.fillStyle = daylight.skyTop;
            ctx.fillRect(win.x + 152, y + 6, 10, 10);
          }
        } else {
          // Drifting clouds
          const drift = ((time * 0.008) % (win.w + 48)) - 40;
          const cx = win.x + drift;
          ctx.save();
          ctx.beginPath();
          ctx.rect(win.x, y, win.w, h);
          ctx.clip();
          ctx.fillStyle =
            daylight.phase === "evening"
              ? "rgba(255, 214, 175, 0.75)"
              : "rgba(255, 255, 255, 0.78)";
          ctx.fillRect(Math.round(cx), y + 10, 32, 8);
          ctx.fillRect(Math.round(cx + 6), y + 6, 18, 6);
          const cx2 = win.x + ((drift + win.w * 0.55) % (win.w + 48)) - 40;
          ctx.fillRect(Math.round(cx2), y + 20, 26, 7);
          ctx.fillRect(Math.round(cx2 + 5), y + 17, 14, 5);
          ctx.restore();
        }

        // Crisp Window Frame & Mullions
        ctx.strokeStyle = "#5c493e";
        ctx.lineWidth = 4;
        ctx.strokeRect(win.x, y, win.w, h);
        ctx.fillStyle = "#5c493e";
        ctx.fillRect(win.x + Math.floor(win.w / 2) - 2, y, 4, h);
        // Glass sheen
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(win.x + 8, y + 4, 14, h - 8);
        // Sill
        ctx.fillStyle = "#c4a684";
        ctx.fillRect(win.x - 4, y + h, win.w + 8, 5);
      }
    }

    // ---- Entrance Elevator (Sliding Steel Doors) ----
    drawElevator(ctx, dt, isOpen, time) {
      const target = isOpen ? 1 : 0;
      this.elevatorOpenRatio +=
        (target - this.elevatorOpenRatio) * Math.min(1, dt * 6.5);

      const x = 18;
      const y = 374;
      const w = 104;
      const h = 132;

      // Elevator warm carpeted cab interior
      ctx.fillStyle = "#3f352f";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#e9d8a6";
      ctx.fillRect(x + 8, y + 12, w - 16, h - 24);
      // Warm interior glow when open
      if (this.elevatorOpenRatio > 0.05) {
        ctx.fillStyle = `rgba(255, 241, 184, ${(this.elevatorOpenRatio * 0.35).toFixed(2)})`;
        ctx.fillRect(x + w - 4, y + 10, 50, h - 20);
      }

      // Sliding twin metallic steel doors on right side (slide apart vertically!)
      const doorHalfH = 54;
      const slideOffset = Math.round(this.elevatorOpenRatio * 44);
      // Upper door leaf
      ctx.fillStyle = "#9aa5b4";
      ctx.fillRect(
        x + w - 16,
        y + 12 - slideOffset * 0.25,
        16,
        Math.max(8, doorHalfH - slideOffset),
      );
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(
        x + w - 13,
        y + 14 - slideOffset * 0.25,
        4,
        Math.max(4, doorHalfH - slideOffset - 4),
      );
      // Lower door leaf
      const lowerH = Math.max(8, doorHalfH - slideOffset);
      ctx.fillStyle = "#9aa5b4";
      ctx.fillRect(
        x + w - 16,
        y + h - 12 - lowerH + slideOffset * 0.25,
        16,
        lowerH,
      );
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(
        x + w - 13,
        y + h - 10 - lowerH + slideOffset * 0.25,
        4,
        Math.max(4, lowerH - 4),
      );

      // Elevator floor indicator header above cab
      ctx.fillStyle = "#1e242e";
      ctx.fillRect(36, 352, 68, 18);
      ctx.fillStyle = isOpen ? "#51cf66" : "#ffd43b";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(isOpen ? "▲ F12" : "• F12", 70, 365);

      // Call button LED beside door
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(126, 492, 10, 16);
      ctx.fillStyle =
        isOpen || Math.sin(time * 0.005) > 0.3 ? "#51cf66" : "#f59f00";
      ctx.fillRect(129, 496, 4, 4);
    }

    // ---- Breakroom Espresso Machine ----
    drawEspressoMachine(ctx, time) {
      const x = 1214;
      const y = 96;
      // Red/Chrome retro commercial espresso bar
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(x, y, 68, 42);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(x + 4, y + 2, 60, 16);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x + 6, y + 18, 56, 20);
      // Twin group heads
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 14, y + 20, 14, 8);
      ctx.fillRect(x + 40, y + 20, 14, 8);
      // Waiting cups underneath
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 17, y + 30, 8, 7);
      ctx.fillRect(x + 43, y + 30, 8, 7);
      // Dripping espresso stream
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(x + 20, y + 28, 2, 3);
      // Blinking ready LED
      ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? "#4ade80" : "#16a34a";
      ctx.fillRect(x + 56, y + 7, 5, 5);
    }

    // ---- Glass Meeting Room Whiteboard (Dynamic Diagrams when 2+ Players!) ----
    drawWhiteboard(ctx, dt, meetingActive, time) {
      const target = meetingActive ? 1 : 0;
      this.whiteboardProgress +=
        (target - this.whiteboardProgress) * Math.min(1, dt * 3.5);

      const x = 1218;
      const y = 486;
      const w = 274;
      const h = 50;

      // Board aluminum frame
      ctx.fillStyle = "#475569";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
      // Marker tray
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(x + 30, y + h - 5, w - 60, 4);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + 46, y + h - 6, 12, 3);
      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(x + 64, y + h - 6, 12, 3);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x + 82, y + h - 6, 12, 3);

      if (this.whiteboardProgress < 0.06) {
        // Subtle idle doodle when room has <2 people
        ctx.fillStyle = "rgba(100, 116, 139, 0.35)";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "left";
        ctx.fillText("MEETING BOARD • WALK IN WITH 2+ TO SYNC", x + 16, y + 27);
        return;
      }

      // Animated pixel architecture diagrams when 2+ players are inside!
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.whiteboardProgress);

      // 1. Flowchart boxes + arrows (Left side)
      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(x + 14, y + 10, 28, 12);
      ctx.fillStyle = "#8b5cf6";
      ctx.fillRect(x + 56, y + 10, 28, 12);
      ctx.fillStyle = "#10b981";
      ctx.fillRect(x + 36, y + 28, 32, 11);
      // Connectors
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 42, y + 15, 14, 2);
      ctx.fillRect(x + 68, y + 22, 2, 11);
      ctx.fillRect(x + 26, y + 22, 2, 11);
      ctx.fillRect(x + 26, y + 32, 10, 2);

      // 2. Live Ascending Bar Chart (Center)
      const bars = [12, 18, 15, 24, 29];
      const barCols = ["#f59e0b", "#fb923c", "#38bdf8", "#4ade80", "#22c55e"];
      for (let i = 0; i < bars.length; i++) {
        const pulse = Math.round(Math.sin(time * 0.005 + i) * 2);
        const bh = Math.max(
          6,
          Math.round((bars[i] + pulse) * this.whiteboardProgress),
        );
        ctx.fillStyle = barCols[i];
        ctx.fillRect(x + 114 + i * 13, y + 40 - bh, 9, bh);
      }
      ctx.fillStyle = "#64748b";
      ctx.fillRect(x + 110, y + 40, 70, 2);

      // 3. Sprint Sticky Notes + Live Indicator (Right)
      ctx.fillStyle = "#fde047";
      ctx.fillRect(x + 196, y + 10, 14, 12);
      ctx.fillStyle = "#fca5a5";
      ctx.fillRect(x + 214, y + 10, 14, 12);
      ctx.fillStyle = "#86efac";
      ctx.fillRect(x + 196, y + 25, 14, 12);
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(x + 214, y + 25, 14, 12);

      // Pulsing LIVE badge
      if (Math.floor(time / 450) % 2 === 0) {
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(x + 240, y + 12, 22, 10);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.fillText("SYNC", x + 251, y + 20);
      }

      ctx.restore();
    }

    // ---- Ping-Pong Rally & Retro Arcade Cabinets ----
    drawArcadeAndPingPong(ctx, players, time) {
      // Check if anyone is near Ping-Pong table
      let playingPingPong = false;
      for (const p of players) {
        if (pointInRect(p.x, p.y, ZONES.pingPongNear)) {
          playingPingPong = true;
          break;
        }
      }

      // Ping-Pong Ball
      if (playingPingPong) {
        const rally = (time * 0.0048) % 2;
        const t = rally <= 1 ? rally : 2 - rally;
        const bx = lerp(96, 204, t);
        const by = 668 + Math.sin(time * 0.009) * 18;
        const bounce = Math.abs(Math.sin(t * Math.PI * 2)) * 10;
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(Math.round(bx), Math.round(by + 3), 5, 3);
        ctx.fillStyle = "#fffbeb";
        ctx.fillRect(Math.round(bx), Math.round(by - bounce), 5, 5);
      } else {
        ctx.fillStyle = "#fffbeb";
        ctx.fillRect(128, 658, 5, 5);
      }

      // Arcade Cabinet 1 (Vertical along left wall: 34..78, 746..838)
      this.drawArcadeCabinet(
        ctx,
        34,
        746,
        44,
        92,
        "#7c3aed",
        "#38bdf8",
        time,
        0,
      );
      // Arcade Cabinet 2 (Bottom-left facing up: 94..154, 804..858)
      this.drawArcadeCabinet(
        ctx,
        94,
        804,
        60,
        54,
        "#db2777",
        "#facc15",
        time,
        1,
      );
    }

    drawArcadeCabinet(ctx, x, y, w, h, bodyCol, accentCol, time, variant) {
      this.drawShadowRect(ctx, x, y, w, h);
      ctx.fillStyle = "#1e1b2e";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      // Glowing CRT Screen
      const sx = x + 8;
      const sy = y + 10;
      const sw = w - 16;
      const sh = Math.min(28, h - 24);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(sx, sy, sw, sh);

      // Animated pixel mini-game inside CRT!
      const frame = Math.floor(time / 240);
      if (variant === 0) {
        // Tiny space invaders marching
        const ox = (frame % 4) * 2;
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(sx + 4 + ox, sy + 5, 4, 3);
        ctx.fillRect(sx + 12 + ox, sy + 5, 4, 3);
        ctx.fillStyle = "#f472b6";
        ctx.fillRect(sx + 8 + ox, sy + 11, 4, 3);
        ctx.fillStyle = accentCol;
        ctx.fillRect(sx + Math.floor(sw / 2) - 3, sy + sh - 5, 6, 3);
      } else {
        // Pixel Pac-Man chomping pellets
        const px = sx + 4 + ((frame * 4) % Math.max(8, sw - 12));
        ctx.fillStyle = "#facc15";
        ctx.fillRect(px, sy + 10, 6, 6);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx + sw - 12, sy + 12, 2, 2);
        ctx.fillRect(sx + sw - 6, sy + 12, 2, 2);
      }

      // Joysticks & neon buttons
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 6, y + h - 12, w - 12, 8);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + 10, y + h - 10, 4, 4);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x + 18, y + h - 10, 4, 4);
      ctx.fillStyle = accentCol;
      ctx.fillRect(x + 6, y + 4, w - 12, 3);
    }

    // ---- Glass Meeting Room Translucent Walls ----
    drawGlassWalls(ctx, meetingActive) {
      // Top horizontal glass wall (1110..1576, 472..486)
      ctx.fillStyle = "rgba(147, 224, 248, 0.34)";
      ctx.fillRect(1110, 472, 466, 14);
      ctx.fillStyle = "#334155";
      ctx.fillRect(1110, 472, 466, 3);
      ctx.fillRect(1110, 483, 466, 3);
      for (let gx = 1110; gx <= 1570; gx += 76) {
        ctx.fillRect(gx, 472, 4, 14);
      }

      // Left glass wall (upper 472..614 & lower 734..876, leaving 614..734 open doorway!)
      const drawVertGlass = (gy, gh) => {
        ctx.fillStyle = "rgba(147, 224, 248, 0.34)";
        ctx.fillRect(1110, gy, 14, gh);
        ctx.fillStyle = "#334155";
        ctx.fillRect(1110, gy, 3, gh);
        ctx.fillRect(1121, gy, 3, gh);
        // Glass specular sheen
        ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
        ctx.fillRect(1114, gy + 10, 3, gh - 20);
      };
      drawVertGlass(472, 142);
      drawVertGlass(734, 142);

      // Doorway threshold & meeting status LED
      ctx.fillStyle = "#64748b";
      ctx.fillRect(1114, 614, 6, 120);
      ctx.fillStyle = meetingActive ? "#22c55e" : "#94a3b8";
      ctx.fillRect(1108, 602, 10, 8);
    }

    // ---- Desk & Ergonomic Chair Renderers (4 Orientations, Depth-Sorted!) ----
    drawChair(ctx, desk) {
      const cx = desk.chairX;
      const cy = desk.chairY;
      const dir = desk.sitDir || "down";
      const vertical = dir === "left" || dir === "right";

      ctx.fillStyle = "rgba(24, 18, 14, 0.2)";
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + 4,
        vertical ? 11 : 14,
        vertical ? 10 : 7,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      if (vertical) {
        // Side-facing ergonomic swivel chair
        ctx.fillStyle = "#2d3748";
        ctx.fillRect(cx - 8, cy - 12, 16, 24);
        ctx.fillStyle = "#4a5568";
        ctx.fillRect(cx - 6, cy - 10, 12, 20);
        ctx.fillStyle = "#1e293b";
        if (dir === "right") {
          ctx.fillRect(cx - 11, cy - 12, 5, 24);
        } else {
          ctx.fillRect(cx + 6, cy - 12, 5, 24);
        }
      } else {
        // North / South facing ergonomic swivel chair
        ctx.fillStyle = "#2d3748";
        ctx.fillRect(cx - 12, cy - 8, 24, 16);
        ctx.fillStyle = "#4a5568";
        ctx.fillRect(cx - 10, cy - 6, 20, 12);
        ctx.fillStyle = "#1e293b";
        if (dir === "down") {
          ctx.fillRect(cx - 12, cy - 11, 24, 5);
        } else {
          ctx.fillRect(cx - 12, cy + 5, 24, 5);
        }
      }
    }

    drawDesk(ctx, desk, isOccupied, time) {
      const { x, y, w, h } = desk;
      const sitDir = desk.sitDir || "down";
      const vertical = sitDir === "left" || sitDir === "right";

      // Ground shadow
      ctx.fillStyle = "rgba(30, 18, 10, 0.2)";
      ctx.fillRect(x + 3, y + 5, w, h);

      // Warm oak desktop
      ctx.fillStyle = "#7c5334";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#d9b084";
      ctx.fillRect(x + 3, y + 3, w - 6, h - 8);
      ctx.fillStyle = "#c49668";
      ctx.fillRect(x + 3, y + h - 8, w - 6, 4);

      if (vertical) {
        // Vertical Desk (left / right facing)
        const chairOnLeft = sitDir === "right";
        // Subtle acoustic edge spine on monitor side
        ctx.fillStyle = "#5f6f82";
        ctx.fillRect(chairOnLeft ? x + w - 4 : x, y, 4, h);
        ctx.fillStyle = "#8fa3b8";
        ctx.fillRect(chairOnLeft ? x + w - 3 : x + 1, y + 2, 2, h - 4);

        // Keyboard & Mouse on seated side
        const kbX = chairOnLeft ? x + 8 : x + w - 16;
        ctx.fillStyle = "#2d3748";
        ctx.fillRect(kbX, y + 42, 8, 34);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(kbX + 2, y + 44, 4, 30);
        ctx.fillStyle = "#334155";
        ctx.fillRect(kbX + 1, y + 82, 7, 6);

        // Personal Coffee Mug & Mini Desk Succulent
        ctx.fillStyle = desk.mugColor || "#e05a4f";
        ctx.fillRect(chairOnLeft ? x + 10 : x + w - 19, y + 12, 8, 9);
        ctx.fillStyle = "#5c3317";
        ctx.fillRect(chairOnLeft ? x + 12 : x + w - 17, y + 14, 4, 4);
        if (desk.hasPlant) {
          ctx.fillStyle = "#c26a4a";
          ctx.fillRect(chairOnLeft ? x + 10 : x + w - 20, y + h - 22, 9, 8);
          ctx.fillStyle = "#40916c";
          ctx.fillRect(chairOnLeft ? x + 9 : x + w - 21, y + h - 27, 11, 6);
        }

        // Vertical Dual Monitors
        const monX = chairOnLeft ? x + 24 : x + 8;
        const monYs = [y + 24, y + 64];
        for (let m = 0; m < 2; m++) {
          const my = monYs[m];
          ctx.fillStyle = "#334155";
          ctx.fillRect(chairOnLeft ? monX + 14 : monX - 2, my + 14, 4, 8);
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(monX, my, 17, 36);
          if (isOccupied) {
            ctx.fillStyle = m === 0 ? "#0f2942" : "#132a2e";
            ctx.fillRect(monX + 2, my + 2, 13, 32);
            const scroll = Math.floor(time / 180 + desk.id + m) % 4;
            const lineCols =
              m === 0
                ? ["#38bdf8", "#4ade80", "#facc15", "#c084fc"]
                : ["#2dd4bf", "#60a5fa", "#f472b6", "#a3e635"];
            for (let ln = 0; ln < 4; ln++) {
              const lh = 10 + (((ln + scroll + m * 2) * 7) % 16);
              ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
              ctx.fillRect(monX + 4 + ln * 3, my + 4, 2, lh);
            }
            ctx.fillStyle = "rgba(96, 200, 255, 0.16)";
            ctx.fillRect(chairOnLeft ? monX - 10 : monX + 16, my - 2, 11, 40);
          } else {
            ctx.fillStyle = "#162032";
            ctx.fillRect(monX + 2, my + 2, 13, 32);
            ctx.fillStyle = "#2b4060";
            ctx.fillRect(monX + 5, my + 6, 2, 14);
            ctx.fillRect(monX + 9, my + 6, 2, 9);
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(monX + 13, my + 31, 2, 2);
          }
        }
        return;
      }

      // Horizontal Desk (down / up facing)
      if (sitDir === "down") {
        ctx.fillStyle = "#5f6f82";
        ctx.fillRect(x, y + h - 3, w, 6);
        ctx.fillStyle = "#8fa3b8";
        ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
      }

      // Keyboard & Mouse
      const kbY = sitDir === "down" ? y + 10 : y + h - 18;
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(x + 42, kbY, 34, 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(x + 44, kbY + 2, 30, 4);
      // Mouse
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 82, kbY + 1, 6, 7);

      // Personal Coffee Mug & Mini Desk Succulent
      ctx.fillStyle = desk.mugColor || "#e05a4f";
      ctx.fillRect(x + 12, sitDir === "down" ? y + 12 : y + 28, 8, 9);
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(x + 14, sitDir === "down" ? y + 14 : y + 30, 4, 4);
      if (desk.hasPlant) {
        ctx.fillStyle = "#c26a4a";
        ctx.fillRect(x + w - 20, sitDir === "down" ? y + 12 : y + 28, 9, 8);
        ctx.fillStyle = "#40916c";
        ctx.fillRect(x + w - 21, sitDir === "down" ? y + 7 : y + 23, 11, 6);
      }

      // Dual Monitors!
      const monY = sitDir === "down" ? y + 26 : y + 6;
      const monPositions = [x + 24, x + 64];
      for (let m = 0; m < 2; m++) {
        const mx = monPositions[m];
        // Stand
        ctx.fillStyle = "#334155";
        ctx.fillRect(mx + 14, sitDir === "down" ? monY + 14 : monY + 15, 8, 4);
        // Bezel
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(mx, monY, 36, 17);

        if (isOccupied) {
          // Bright active coding / analytics glow!
          ctx.fillStyle = m === 0 ? "#0f2942" : "#132a2e";
          ctx.fillRect(mx + 2, monY + 2, 32, 13);

          const scroll = Math.floor(time / 180 + desk.id + m) % 4;
          const lineCols =
            m === 0
              ? ["#38bdf8", "#4ade80", "#facc15", "#c084fc"]
              : ["#2dd4bf", "#60a5fa", "#f472b6", "#a3e635"];
          for (let ln = 0; ln < 4; ln++) {
            const lw = 10 + (((ln + scroll + m * 2) * 7) % 18);
            ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
            ctx.fillRect(mx + 4, monY + 4 + ln * 3, lw, 2);
          }

          // Subtle monitor glow cast onto desk surface
          ctx.fillStyle = "rgba(96, 200, 255, 0.16)";
          ctx.fillRect(
            mx - 4,
            sitDir === "down" ? monY - 10 : monY + 16,
            44,
            12,
          );
        } else {
          // Calm dim screensaver
          ctx.fillStyle = "#162032";
          ctx.fillRect(mx + 2, monY + 2, 32, 13);
          ctx.fillStyle = "#2b4060";
          ctx.fillRect(mx + 5, monY + 6, 14, 2);
          ctx.fillRect(mx + 5, monY + 10, 9, 2);
          // Standby amber/blue LED
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(mx + 31, monY + 14, 2, 2);
        }
      }
    }

    // Crisp real teammate desk nameplate plaque (drawn above lighting for high readability on /play and /tv)
    drawDeskNameplate(ctx, desk) {
      if (!desk.label || !desk.label.trim()) return;
      const text = desk.label.trim();
      ctx.save();
      ctx.font = "bold 10px monospace";
      const tw = ctx.measureText(text).width;
      const bw = Math.max(38, Math.round(tw + 14));
      const bh = 15;
      const cx = Math.round(desk.x + desk.w / 2);
      // Place cleanly on the opposite edge from the chair so it never hides seated players
      let bx = Math.round(cx - bw / 2);
      let by = Math.round(desk.y + desk.h - bh + 4);
      if (desk.sitDir === "up") {
        by = Math.round(desk.y - 5);
      } else if (desk.sitDir === "left" || desk.sitDir === "right") {
        by = Math.round(desk.y - 7);
      }
      bx = Math.max(26, Math.min(WORLD_W - bw - 26, bx));
      by = Math.max(92, Math.min(WORLD_H - bh - 26, by));

      ctx.fillStyle = "rgba(13, 18, 30, 0.9)";
      this.roundRect(ctx, bx, by, bw, bh, 4);
      ctx.fill();
      ctx.strokeStyle = "#f5b942";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.textAlign = "center";
      ctx.fillText(text, Math.round(bx + bw / 2), by + 11);
      ctx.restore();
    }

    // ---- Autonomous NPC Renderers ----
    // 1. Mochi (Orange Office Cat)
    drawMochi(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);
      const isNap = npc.state === "nap";
      const isPurr = npc.state === "purr";
      const isRunning = npc.state === "run_to_player";
      const bob = isNap
        ? 0
        : Math.abs(Math.sin(time * (isRunning ? 0.022 : 0.012))) * -2.5;

      // Ground shadow
      ctx.fillStyle = "rgba(20, 14, 10, 0.24)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, isNap ? 14 : 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isNap) {
        // Curled-up sleeping orange tabby croissant
        const breathe = Math.sin(time * 0.004) > 0 ? 1 : 0;
        ctx.fillStyle = "#eb8934";
        ctx.fillRect(cx - 12, cy - 6 - breathe, 24, 12 + breathe);
        ctx.fillStyle = "#c4631c"; // Tabby stripes
        ctx.fillRect(cx - 6, cy - 6 - breathe, 3, 6);
        ctx.fillRect(cx, cy - 6 - breathe, 3, 6);
        ctx.fillRect(cx + 6, cy - 5 - breathe, 3, 5);
        // Cute tucked ears & face
        ctx.fillStyle = "#eb8934";
        ctx.fillRect(cx - 10, cy - 9, 4, 4);
        ctx.fillRect(cx - 3, cy - 9, 4, 4);
        ctx.fillStyle = "#ffd6e0";
        ctx.fillRect(cx - 9, cy - 8, 2, 2);
        ctx.fillRect(cx - 2, cy - 8, 2, 2);
        // Closed sleepy eyes
        ctx.fillStyle = "#2b1b12";
        ctx.fillRect(cx - 8, cy - 2, 3, 1);
        ctx.fillRect(cx - 3, cy - 2, 3, 1);
        // White tail tip curled around
        ctx.fillStyle = "#fff3e0";
        ctx.fillRect(cx + 8, cy + 1, 5, 4);

        // Floating pixel Zzz
        const zOff = (time * 0.016) % 18;
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - zOff / 18).toFixed(2)})`;
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("z", cx + 12, Math.round(cy - 10 - zOff));
      } else {
        const flip = npc.dir === "left" ? -1 : 1;
        const y = Math.round(cy + bob);
        const tailWag = Math.round(Math.sin(time * 0.014) * 3);

        // Wagging Tail
        ctx.fillStyle = "#eb8934";
        ctx.fillRect(cx - flip * 12, y - 10 + tailWag * 0.4, 4, 9);
        ctx.fillStyle = "#fff3e0";
        ctx.fillRect(cx - flip * 12, y - 12 + tailWag * 0.4, 4, 3);

        // Body
        ctx.fillStyle = "#eb8934";
        ctx.fillRect(cx - 9, y - 8, 18, 10);
        ctx.fillStyle = "#c4631c";
        ctx.fillRect(cx - 4, y - 8, 3, 5);
        ctx.fillRect(cx + 2, y - 8, 3, 5);
        // White paws
        const pawStep = Math.sin(time * 0.018) > 0 ? 1 : 0;
        ctx.fillStyle = "#fff3e0";
        ctx.fillRect(cx - 7, y + 1 - pawStep, 4, 3);
        ctx.fillRect(cx + 3, y + 1 + pawStep - 1, 4, 3);

        // Head
        const hx = cx + flip * 6;
        ctx.fillStyle = "#f2994a";
        ctx.fillRect(hx - 6, y - 14, 12, 10);
        // Ears
        ctx.fillRect(hx - 6, y - 18, 4, 4);
        ctx.fillRect(hx + 2, y - 18, 4, 4);
        ctx.fillStyle = "#ffb3c6";
        ctx.fillRect(hx - 5, y - 17, 2, 2);
        ctx.fillRect(hx + 3, y - 17, 2, 2);
        // Eyes & pink nose
        ctx.fillStyle = "#1f1612";
        if (isPurr) {
          ctx.fillRect(hx - 4, y - 10, 3, 1);
          ctx.fillRect(hx + 1, y - 10, 3, 1);
        } else {
          ctx.fillRect(hx - 4, y - 11, 2, 3);
          ctx.fillRect(hx + 2, y - 11, 2, 3);
        }
        ctx.fillStyle = "#ff8fa3";
        ctx.fillRect(hx - 1, y - 8, 2, 2);

        // Excited indicator when running to player
        if (isRunning) {
          ctx.fillStyle = "#ff6b6b";
          ctx.font = "bold 12px monospace";
          ctx.textAlign = "center";
          ctx.fillText("♥!", cx, y - 22);
        }
      }

      // Subtle Mochi tag
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(20, 16, 14, 0.62)";
      ctx.fillRect(cx - 20, cy + 8, 40, 13);
      ctx.fillStyle = "#ffd8a8";
      ctx.fillText("Mochi", cx, cy + 18);
    }

    // 2. Roomba Bot
    drawRoomba(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);

      // Subtle shadow
      ctx.fillStyle = "rgba(15, 20, 28, 0.28)";
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + 3, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning corner sweeper bristles
      const ang = time * 0.015;
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = ang + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(
          cx + Math.cos(npc.angle || 0) * 8,
          cy + Math.sin(npc.angle || 0) * 6,
        );
        ctx.lineTo(
          cx + Math.cos(npc.angle || 0) * 8 + Math.cos(a) * 9,
          cy + Math.sin(npc.angle || 0) * 6 + Math.sin(a) * 7,
        );
        ctx.stroke();
      }

      // Main matte dark-slate chassis
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner brushed metal lid
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Teal bumper arc
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        12,
        9,
        0,
        (npc.angle || 0) - 0.9,
        (npc.angle || 0) + 0.9,
      );
      ctx.stroke();

      // Blinking Clean status LED
      ctx.fillStyle = Math.floor(time / 400) % 2 === 0 ? "#4ade80" : "#22c55e";
      ctx.fillRect(cx - 2, cy - 3, 4, 4);
    }

    // 3. Coffee Drone (Airborne above furniture!)
    drawCoffeeDrone(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);
      const z = npc.z || 28;
      const dy = Math.round(cy - z);

      // Ground shadow directly below drone
      ctx.fillStyle = "rgba(15, 20, 28, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carried steaming coffee cup hanging underneath!
      if (npc.carryingCoffee) {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(cx - 1, dy + 6, 2, 7);
        ctx.fillStyle = "#fffbeb";
        ctx.fillRect(cx - 5, dy + 12, 10, 10);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(cx - 5, dy + 15, 10, 4);
        ctx.fillStyle = "#451a03";
        ctx.fillRect(cx - 4, dy + 11, 8, 2);
      }

      // Quadcopter arms
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx - 16, dy - 2, 32, 4);
      ctx.fillRect(cx - 12, dy - 6, 24, 10);

      // Sleek white & amber body
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(cx - 9, dy - 6, 18, 11);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(cx - 7, dy - 4, 14, 4);
      // Glowing cyan belly sensor
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 3, dy + 3, 6, 2);

      // Spinning pixel propellers (4 rotors)
      const bladeW = Math.floor(time / 40) % 2 === 0 ? 12 : 6;
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.fillRect(cx - 15 - bladeW / 2, dy - 7, bladeW, 2);
      ctx.fillRect(cx + 15 - bladeW / 2, dy - 7, bladeW, 2);
      ctx.fillRect(cx - 13 - bladeW / 2, dy + 2, bladeW, 2);
      ctx.fillRect(cx + 13 - bladeW / 2, dy + 2, bladeW, 2);
    }

    // ---- Paper Airplanes ----
    drawPaperAirplanes(ctx, planes) {
      if (!Array.isArray(planes)) return;
      for (const pl of planes) {
        const t = Math.max(0, Math.min(1, pl.progress || 0));
        const gx = lerp(pl.startX, pl.targetX, t);
        const gy = lerp(pl.startY, pl.targetY, t);
        const arcH = Math.sin(t * Math.PI) * 56;
        const px = gx;
        const py = gy - arcH;

        // Calculate flight tangent angle
        const tPrev = Math.max(0, t - 0.04);
        const prevX = lerp(pl.startX, pl.targetX, tPrev);
        const prevY =
          lerp(pl.startY, pl.targetY, tPrev) - Math.sin(tPrev * Math.PI) * 56;
        const angle = Math.atan2(py - prevY, px - prevX);

        // Dotted slipstream trail
        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        for (let k = 1; k <= 5; k++) {
          const kt = Math.max(0, t - k * 0.035);
          const tx = lerp(pl.startX, pl.targetX, kt);
          const ty =
            lerp(pl.startY, pl.targetY, kt) - Math.sin(kt * Math.PI) * 56;
          ctx.fillRect(Math.round(tx - 1), Math.round(ty - 1), 3, 3);
        }

        // Ground shadow
        ctx.fillStyle = "rgba(20, 20, 30, 0.2)";
        ctx.beginPath();
        ctx.ellipse(gx, gy + 16, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp folded origami paper dart
        ctx.save();
        ctx.translate(Math.round(px), Math.round(py));
        ctx.rotate(angle);
        // Main upper wing
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        // Lower wing
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-9, 8);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        // Center crease fold
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-7, 2);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // ---- Particles (Confetti, Steam, Hearts, Sparkles) ----
    spawnConfetti(x, y) {
      const colors = [
        "#ff6b6b",
        "#ffd43b",
        "#51cf66",
        "#339af0",
        "#cc5de8",
        "#ff922b",
        "#20c997",
      ];
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.4;
        const speed = 45 + Math.random() * 95;
        this.particles.push({
          kind: "confetti",
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 50,
          gravity: 170,
          size: 4 + (i % 3),
          color: colors[i % colors.length],
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5,
        });
      }
    }

    spawnSparkle(x, y, color = "#ffe066") {
      this.particles.push({
        kind: "sparkle",
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 12,
        vy: -18 - Math.random() * 14,
        gravity: 0,
        size: 4,
        color,
        life: 0,
        maxLife: 0.75,
      });
    }

    spawnSteam(x, y) {
      this.particles.push({
        kind: "steam",
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: -22 - Math.random() * 10,
        gravity: 0,
        size: 5,
        color: "#ffffff",
        life: 0,
        maxLife: 1.15,
      });
    }

    spawnHeart(x, y) {
      this.particles.push({
        kind: "heart",
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: -28,
        gravity: 0,
        size: 6,
        color: "#ff6b8b",
        life: 0,
        maxLife: 1.25,
      });
    }

    spawnTrailParticle(x, y, trail) {
      if (this.particles.length > 260) return;
      if (trail === "sparkles") {
        const cols = ["#fef08a", "#38bdf8", "#ffffff", "#f5b942"];
        this.particles.push({
          kind: "sparkle",
          x: x + (Math.random() - 0.5) * 12,
          y: y - 2 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: -14 - Math.random() * 14,
          gravity: 0,
          size: Math.random() < 0.5 ? 3 : 4,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.55,
        });
      } else if (trail === "hearts") {
        this.particles.push({
          kind: "heart",
          x: x + (Math.random() - 0.5) * 10,
          y: y - 4,
          vx: (Math.random() - 0.5) * 10,
          vy: -20 - Math.random() * 10,
          gravity: 0,
          size: 5,
          color: Math.random() < 0.5 ? "#fb7185" : "#fda4af",
          life: 0,
          maxLife: 0.72,
        });
      } else if (trail === "rainbow") {
        const rainbow = [
          "#f87171",
          "#fb923c",
          "#facc15",
          "#4ade80",
          "#38bdf8",
          "#c084fc",
        ];
        const color = rainbow[this.rainbowIdx++ % rainbow.length];
        this.particles.push({
          kind: "sparkle",
          x: x + (Math.random() - 0.5) * 6,
          y: y - 1 + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 6,
          vy: -5,
          gravity: 0,
          size: 5,
          color,
          life: 0,
          maxLife: 0.62,
        });
      } else if (trail === "bubbles") {
        const cols = ["#bae6fd", "#67e8f9", "#e0f2fe"];
        this.particles.push({
          kind: "bubble",
          x: x + (Math.random() - 0.5) * 12,
          y: y - 2,
          vx: (Math.random() - 0.5) * 14,
          vy: -22 - Math.random() * 14,
          gravity: 0,
          size: 3 + (Math.random() < 0.45 ? 1 : 0),
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.85,
        });
      } else if (trail === "leaves") {
        const cols = ["#f59e0b", "#ea580c", "#b45309", "#facc15"];
        this.particles.push({
          kind: "leaf",
          x: x + (Math.random() - 0.5) * 12,
          y: y - 6,
          vx: (Math.random() - 0.5) * 26,
          vy: -12 + Math.random() * 10,
          gravity: 28,
          size: 5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.82,
        });
      } else if (trail === "pawprints") {
        // Mochi orange tabby paw prints lingering neatly along floor
        this.particles.push({
          kind: "paw",
          x: x + (Math.random() - 0.5) * 8,
          y: y + 1 + (Math.random() - 0.5) * 4,
          vx: 0,
          vy: 0,
          gravity: 0,
          size: 5,
          color: Math.random() < 0.5 ? "#eb8934" : "#d97706",
          life: 0,
          maxLife: 1.05,
        });
      } else if (trail === "petals") {
        const cols = ["#fbcfe8", "#f9a8d4", "#f472b6"];
        this.particles.push({
          kind: "petal",
          x: x + (Math.random() - 0.5) * 14,
          y: y - 8,
          vx: 10 + (Math.random() - 0.5) * 20,
          vy: -16 + Math.random() * 8,
          gravity: 16,
          size: 5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.92,
        });
      } else if (trail === "snow") {
        const cols = ["#ffffff", "#e0f2fe"];
        this.particles.push({
          kind: "snow",
          x: x + (Math.random() - 0.5) * 16,
          y: y - 10 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: 10 + Math.random() * 12,
          gravity: 0,
          size: 5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.9,
        });
      } else if (trail === "notes") {
        const cols = ["#38bdf8", "#f472b6", "#a78bfa", "#4ade80"];
        this.particles.push({
          kind: "note",
          x: x + (Math.random() - 0.5) * 12,
          y: y - 6,
          vx: (Math.random() - 0.5) * 12,
          vy: -26 - Math.random() * 10,
          gravity: 0,
          size: 5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.8,
        });
      } else if (trail === "glitch") {
        this.particles.push({
          kind: "glitch",
          x: x + (Math.random() - 0.5) * 16,
          y: y - 4 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 8,
          gravity: 0,
          size: 4 + Math.random() * 3,
          color: Math.random() < 0.5 ? "#22d3ee" : "#f472b6",
          life: 0,
          maxLife: 0.36,
        });
      } else if (trail === "flames") {
        this.particles.push({
          kind: "flame",
          x: x + (Math.random() - 0.5) * 10,
          y: y - 1,
          vx: (Math.random() - 0.5) * 20,
          vy: -24 - Math.random() * 18,
          gravity: 0,
          size: 6,
          color: "#facc15",
          life: 0,
          maxLife: 0.48,
        });
      }
    }

    setClickRipple(x, y) {
      this.clickRipple = { x, y, life: 0, maxLife: 0.55 };
    }

    updateAndDrawParticles(ctx, dt) {
      // Click-to-walk ground ripple
      if (this.clickRipple) {
        this.clickRipple.life += dt;
        const p = this.clickRipple.life / this.clickRipple.maxLife;
        if (p >= 1) {
          this.clickRipple = null;
        } else {
          ctx.save();
          ctx.strokeStyle = `rgba(96, 215, 255, ${(1 - p).toFixed(2)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(
            this.clickRipple.x,
            this.clickRipple.y,
            6 + p * 22,
            3 + p * 10,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        const lifeRatio = pt.life / pt.maxLife;
        const alpha = 1 - lifeRatio;
        ctx.save();
        ctx.globalAlpha = alpha;
        drawStyledParticle(
          ctx,
          pt.kind,
          pt.x,
          pt.y,
          pt.size,
          pt.color,
          lifeRatio,
        );
        ctx.restore();
      }
    }

    // ---- Ambient Window Lighting Overlay ----
    drawLightingOverlay(ctx, daylight, occupiedDesks, time = 0) {
      // 1. Soft overall ambient time-of-day tint
      ctx.fillStyle = daylight.tint;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 2. Diagonal window light shafts streaming from North windows
      ctx.save();
      ctx.fillStyle = daylight.rayColor;
      for (const win of WINDOWS) {
        ctx.beginPath();
        ctx.moveTo(win.x + 4, 72);
        ctx.lineTo(win.x + win.w - 4, 72);
        ctx.lineTo(win.x + win.w + 48, 250);
        ctx.lineTo(win.x + 28, 250);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Cozy warm lamp, monitor & illuminated furniture pools in Evening / Night
      if (daylight.lampStrength > 0.25) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const s = daylight.lampStrength;

        const addGlow = (gx, gy, r, rgb, a) => {
          const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
          grad.addColorStop(0, `rgba(${rgb}, ${(a * s).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        };

        // Breakroom warm Edison pendant glow
        addGlow(1310, 170, 140, "255, 198, 120", 0.26);
        addGlow(1430, 320, 125, "255, 190, 110", 0.22);
        // Meeting room soft overhead glow
        addGlow(1355, 670, 165, "190, 230, 255", 0.18);
        // Arcade neon glow
        addGlow(85, 800, 110, "180, 110, 255", 0.24);
        // Active working desk monitor pools
        for (const d of DESKS) {
          if (occupiedDesks.has(d.id)) {
            addGlow(d.x + d.w / 2, d.y + d.h / 2, 72, "100, 210, 255", 0.26);
          }
        }
        // Illuminated custom shop furniture pools
        for (const item of LAYOUT_EXTRAS.decor) {
          if (!item || item.kind !== "furniture") continue;
          const spec = FURNITURE_SPECS[item.variant];
          if (!spec) continue;
          const fx = item.x + (item.w || spec.w) / 2;
          const fy = item.y + (item.h || spec.h) / 2;
          if (item.variant === "pixel_fireplace") {
            addGlow(fx, fy, 130 + Math.sin(time * 0.015) * 8, "255, 162, 72", 0.34);
          } else if (item.variant === "indoor_firepit") {
            addGlow(fx, fy, 118 + Math.sin(time * 0.017) * 6, "255, 148, 64", 0.32);
          } else if (item.variant === "lava_lamp") {
            addGlow(fx, fy, 82, "192, 110, 255", 0.26);
          } else if (item.variant === "neon_flamingo") {
            const flickA = time % 4500 < 70 ? 0.1 : 0.28;
            addGlow(fx, fy, 88, "244, 114, 182", flickA);
          } else if (item.variant === "vinyl_jukebox") {
            addGlow(fx, fy, 105, "216, 120, 255", 0.26);
          } else if (item.variant === "hologram_table") {
            addGlow(fx, fy - 12, 115, "56, 189, 248", 0.3);
          } else if (item.variant === "tesla_coil") {
            addGlow(fx, fy - 14, 102, "129, 140, 248", 0.28);
          } else if (item.variant === "dance_floor") {
            addGlow(fx, fy, 148, "168, 85, 247", 0.24);
          } else if (item.variant === "golden_mochi_statue") {
            addGlow(fx, fy - 8, 112, "250, 204, 21", 0.28);
          } else if (item.variant === "arcane_rug") {
            addGlow(fx, fy, 110, "168, 85, 247", 0.24);
          } else if (item.variant === "coral_aquarium") {
            addGlow(fx, fy, 96, "56, 189, 248", 0.22);
          } else if (item.variant === "server_rack") {
            addGlow(fx, fy, 82, "74, 222, 128", 0.2);
          }
        }
        ctx.restore();
      }
    }

    // ---- Build Mode Architectural Grid, Selection Frame & Snapped Ghost ----
    drawBuildOverlay(ctx, time) {
      const ov = this.buildOverlay;
      if (!ov || !ov.active) return;

      ctx.save();
      // 1. Crisp 20x20px architectural snap grid across playable office interior
      ctx.lineWidth = 1;
      for (let gx = 40; gx <= WORLD_W - 40; gx += 20) {
        ctx.strokeStyle =
          gx % 100 === 0
            ? "rgba(56, 189, 248, 0.2)"
            : "rgba(56, 189, 248, 0.09)";
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 96);
        ctx.lineTo(gx + 0.5, WORLD_H - 24);
        ctx.stroke();
      }
      for (let gy = 100; gy <= WORLD_H - 40; gy += 20) {
        ctx.strokeStyle =
          gy % 100 === 0
            ? "rgba(56, 189, 248, 0.2)"
            : "rgba(56, 189, 248, 0.09)";
        ctx.beginPath();
        ctx.moveTo(24, gy + 0.5);
        ctx.lineTo(WORLD_W - 24, gy + 0.5);
        ctx.stroke();
      }

      const pulse = 0.65 + 0.35 * Math.sin(time * 0.008);

      // 2. Highlight box around currently selected item
      if (ov.selected && ov.selected.kind && ov.selected.id !== undefined) {
        const sel = ov.selected;
        let box = null;
        let chairPos = null;
        if (sel.kind === "desk") {
          const d = DESKS.find((x) => x.id === sel.id);
          if (d) {
            box = { x: d.x - 4, y: d.y - 4, w: d.w + 8, h: d.h + 8 };
            chairPos = { x: d.chairX, y: d.chairY, dir: d.sitDir || "down" };
          }
        } else if (sel.kind === "plant") {
          const pl = LAYOUT_EXTRAS.decor.find(
            (x) => x.id === sel.id && x.kind === "plant",
          );
          if (pl) box = { x: pl.x - 18, y: pl.y - 32, w: 36, h: 48 };
        } else if (sel.kind === "rug") {
          const rg = LAYOUT_EXTRAS.decor.find(
            (x) => x.id === sel.id && x.kind === "rug",
          );
          if (rg) box = { x: rg.x - 4, y: rg.y - 4, w: rg.w + 8, h: rg.h + 8 };
        } else if (sel.kind === "furniture") {
          const fn = LAYOUT_EXTRAS.decor.find(
            (x) => x.id === sel.id && x.kind === "furniture",
          );
          if (fn) {
            const spec = FURNITURE_SPECS[fn.variant] || { w: 40, h: 40 };
            const fw = fn.w || spec.w;
            const fh = fn.h || spec.h;
            box = { x: fn.x - 4, y: fn.y - 4, w: fw + 8, h: fh + 8 };
          }
        } else if (sel.kind === "note") {
          const nt = LAYOUT_EXTRAS.notes.find((x) => x.id === sel.id);
          if (nt) {
            const pw = Math.max(
              82,
              Math.round(String(nt.text || "").length * 7 + 26),
            );
            box = { x: nt.x - pw / 2 - 4, y: nt.y - 16, w: pw + 8, h: 32 };
          }
        }

        if (box) {
          ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 * pulse).toFixed(2)})`;
          ctx.fillRect(box.x, box.y, box.w, box.h);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(box.x, box.y, box.w, box.h);
          ctx.setLineDash([]);

          // Corner handles
          ctx.fillStyle = "#e0f2fe";
          const handles = [
            [box.x - 3, box.y - 3],
            [box.x + box.w - 3, box.y - 3],
            [box.x - 3, box.y + box.h - 3],
            [box.x + box.w - 3, box.y + box.h - 3],
          ];
          for (const [hx, hy] of handles) ctx.fillRect(hx, hy, 6, 6);

          // Chair placement & orientation indicator for selected desk
          if (chairPos) {
            ctx.strokeStyle = "#f5b942";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(chairPos.x, chairPos.y, 13, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 3. Translucent snapped ghost when placing or dragging an item
      const ghost = ov.hoverGhost;
      if (ghost && Number.isFinite(ghost.x) && Number.isFinite(ghost.y)) {
        ctx.globalAlpha = 0.68;
        if (ghost.kind === "desk") {
          const dir = ghost.sitDir || "down";
          const vertical = dir === "left" || dir === "right";
          const w = vertical ? 52 : 124;
          const h = vertical ? 124 : 52;
          let chairX = ghost.x + Math.round(w / 2);
          let chairY = ghost.y - 18;
          if (dir === "up") chairY = ghost.y + h + 22;
          else if (dir === "right") {
            chairX = ghost.x - 20;
            chairY = ghost.y + Math.round(h / 2);
          } else if (dir === "left") {
            chairX = ghost.x + w + 20;
            chairY = ghost.y + Math.round(h / 2);
          }
          const gDesk = {
            id: -1,
            x: ghost.x,
            y: ghost.y,
            w,
            h,
            chairX,
            chairY,
            sitDir: dir,
            mugColor: "#38bdf8",
            hasPlant: false,
          };
          this.drawChair(ctx, gDesk);
          this.drawDesk(ctx, gDesk, false, time);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 2, ghost.y - 2, w + 4, h + 4);
        } else if (ghost.kind === "plant") {
          this.drawPlant(ctx, ghost.x, ghost.y, ghost.variant || "tall");
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 16, ghost.y - 30, 32, 44);
        } else if (ghost.kind === "rug") {
          const rw = ghost.w || 120;
          const rh = ghost.h || 100;
          this.drawDynamicRug(ctx, {
            id: "ghost",
            kind: "rug",
            variant: ghost.variant || "sage",
            x: ghost.x,
            y: ghost.y,
            w: rw,
            h: rh,
          });
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 2, ghost.y - 2, rw + 4, rh + 4);
        } else if (ghost.kind === "furniture") {
          const spec = FURNITURE_SPECS[ghost.variant];
          if (spec) {
            drawFurnitureItem(
              ctx,
              {
                id: "ghost",
                kind: "furniture",
                variant: ghost.variant,
                x: ghost.x,
                y: ghost.y,
                w: spec.w,
                h: spec.h,
              },
              time,
              [],
            );
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.strokeRect(ghost.x - 2, ghost.y - 2, spec.w + 4, spec.h + 4);
          }
        } else if (ghost.kind === "note") {
          this.drawNotePlaque(ctx, {
            text: ghost.text || "TEAM ZONE",
            style: ghost.style || "dark",
            x: ghost.x,
            y: ghost.y,
          });
        }
      }

      ctx.restore();
    }

    // ---- Floating Name Badges, Speech Bubbles & Emotes ----
    drawPlayerOverlays(ctx, p, isLocal, time) {
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);

      // 1. Crisp Name Badge below avatar
      const stateIcon =
        p.state === "working"
          ? "💻 "
          : p.state === "drinking_coffee"
            ? "☕ "
            : "";
      const label = stateIcon + (p.name || "Coworker");
      ctx.font = "bold 11px monospace";
      const tw = ctx.measureText(label).width;
      const bw = Math.max(44, tw + 14);
      const bx = Math.round(cx - bw / 2);
      const by = cy + 7;

      ctx.fillStyle = isLocal
        ? "rgba(30, 64, 130, 0.86)"
        : "rgba(18, 22, 32, 0.78)";
      this.roundRect(ctx, bx, by, bw, 16, 4);
      ctx.fill();
      ctx.strokeStyle = isLocal ? "#60a5fa" : "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isLocal ? "#eff6ff" : "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(label, cx, by + 11.5);

      // 2. Floating Emote Badge
      if (p.emote && p.emote.type) {
        const map = { wave: "👋", heart: "❤️", coffee: "☕" };
        const icon = map[p.emote.type] || "✨";
        const bounce = Math.sin(time * 0.012) * 3;
        const ey = cy - 58 + bounce;
        ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
        this.roundRect(ctx, cx - 14, ey - 14, 28, 24, 7);
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = "14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(icon, cx, ey + 3);
      }

      // 3. Rounded Pixel Speech Bubble (6 seconds, auto-wrapping)
      if (p.chat && p.chat.text) {
        const rem = p.chat.remainingMs != null ? p.chat.remainingMs : 3000;
        const alpha = rem < 500 ? Math.max(0, rem / 500) : 1;
        const lines = this.wrapText(ctx, p.chat.text, 168);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "bold 12px monospace";
        let maxW = 46;
        for (const line of lines) {
          maxW = Math.max(maxW, ctx.measureText(line).width);
        }
        const padX = 10;
        const padY = 7;
        const lineH = 15;
        const boxW = Math.round(maxW + padX * 2);
        const boxH = Math.round(lines.length * lineH + padY * 2);
        const bubbleX = Math.max(
          12,
          Math.min(WORLD_W - boxW - 12, Math.round(cx - boxW / 2)),
        );
        const bubbleY = Math.max(
          10,
          Math.round(cy - (p.emote ? 86 : 54) - boxH),
        );

        // Shadow
        ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
        this.roundRect(ctx, bubbleX + 2, bubbleY + 3, boxW, boxH, 7);
        ctx.fill();

        // White pixel speech box
        ctx.fillStyle = "#ffffff";
        this.roundRect(ctx, bubbleX, bubbleY, boxW, boxH, 7);
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pointer triangle
        const tipX = Math.max(bubbleX + 10, Math.min(bubbleX + boxW - 10, cx));
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(tipX - 5, bubbleY + boxH - 1);
        ctx.lineTo(tipX + 5, bubbleY + boxH - 1);
        ctx.lineTo(tipX, bubbleY + boxH + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(tipX - 5, bubbleY + boxH);
        ctx.lineTo(tipX, bubbleY + boxH + 6);
        ctx.lineTo(tipX + 5, bubbleY + boxH);
        ctx.stroke();

        // Text lines
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "left";
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(
            lines[i],
            bubbleX + padX,
            bubbleY + padY + 11 + i * lineH,
          );
        }
        ctx.restore();
      }
    }

    wrapText(ctx, text, maxWidth) {
      ctx.font = "bold 12px monospace";
      const words = String(text).split(" ");
      const lines = [];
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines.slice(0, 3);
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // ---- Main 60fps Render Entry Point ----
    // camera: { mode: 'full' | 'follow', x, y, zoom }
    render(worldState, options = {}) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTickTime) / 1000);
      this.lastTickTime = now;

      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Dark outer frame
      ctx.fillStyle = "#0e1118";
      ctx.fillRect(0, 0, cw, ch);

      // Compute responsive transform (either full 1600x900 fit or Follow-Me zoomed camera)
      const fitScale = Math.min(cw / WORLD_W, ch / WORLD_H);
      let scale = fitScale;
      let offsetX = (cw - WORLD_W * scale) / 2;
      let offsetY = (ch - WORLD_H * scale) / 2;

      const cam = options.camera;
      if (
        cam &&
        cam.mode === "follow" &&
        Number.isFinite(cam.x) &&
        Number.isFinite(cam.y)
      ) {
        const desiredZoom = cam.zoom || 1.9;
        scale = fitScale * desiredZoom;
        const viewW = cw / scale;
        const viewH = ch / scale;
        const halfW = viewW / 2;
        const halfH = viewH / 2;

        const clampedX =
          viewW >= WORLD_W
            ? WORLD_W / 2
            : Math.max(halfW, Math.min(WORLD_W - halfW, cam.x));
        const clampedY =
          viewH >= WORLD_H
            ? WORLD_H / 2
            : Math.max(halfH, Math.min(WORLD_H - halfH, cam.y));
        offsetX = cw / 2 - clampedX * scale;
        offsetY = ch / 2 - clampedY * scale;
      }

      // Store last transform for accurate click-to-walk screen->world projection
      this.lastTransform = { scale, offsetX, offsetY };

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_W, WORLD_H);
      ctx.clip();

      const state = worldState || {
        players: [],
        npcs: [],
        planes: [],
        elevatorOpen: false,
        meetingActive: false,
      };
      const localPlayer = options.localPlayer || null;
      const localId = localPlayer ? localPlayer.id : null;
      const daylight = getDaylightInfo(new Date());

      // 1. Blit pre-rendered static map
      ctx.drawImage(this.staticCanvas, 0, 0);

      // 2. Dynamic architectural elements & Floor-layer Decor (Editable Rugs + Department Signs)
      this.drawWindows(ctx, now, daylight);
      this.drawElevator(ctx, dt, !!state.elevatorOpen, now);
      this.drawEspressoMachine(ctx, now);
      this.drawWhiteboard(ctx, dt, !!state.meetingActive, now);
      for (const item of LAYOUT_EXTRAS.decor) {
        if (item && item.kind === "rug") this.drawDynamicRug(ctx, item);
      }

      // 3. Smoothly interpolate remote players & merge local predicted player
      const renderPlayers = [];
      const seenIds = new Set();
      const occupiedDesks = new Set();

      if (localPlayer) {
        seenIds.add(localPlayer.id);
        renderPlayers.push(localPlayer);
        if (localPlayer.state === "working" && localPlayer.deskId >= 0) {
          occupiedDesks.add(localPlayer.deskId);
        }
      }

      for (const rp of state.players || []) {
        if (rp.id === localId) {
          // Attach server-confirmed chat/emote onto local rendered player
          if (localPlayer) {
            localPlayer.chat = rp.chat;
            localPlayer.emote = rp.emote;
          }
          continue;
        }
        seenIds.add(rp.id);
        let ip = this.interpPlayers.get(rp.id);
        if (!ip) {
          ip = { ...rp };
          this.interpPlayers.set(rp.id, ip);
        } else {
          const factor = Math.min(1, dt * 15);
          ip.x = lerp(ip.x, rp.x, factor);
          ip.y = lerp(ip.y, rp.y, factor);
          ip.dir = rp.dir;
          ip.state = rp.state;
          ip.deskId = rp.deskId;
          ip.name = rp.name;
          ip.hairStyle = rp.hairStyle;
          ip.hairColor = rp.hairColor;
          ip.shirtColor = rp.shirtColor;
          ip.skinColor = rp.skinColor;
          ip.outfitStyle = rp.outfitStyle || "tee";
          ip.accessory = rp.accessory || "none";
          ip.trail = rp.trail || "none";
          ip.chat = rp.chat;
          ip.emote = rp.emote;
        }
        renderPlayers.push(ip);
        if (ip.state === "working" && ip.deskId >= 0) {
          occupiedDesks.add(ip.deskId);
        }
      }

      // Prune disconnected players from interpolation map
      for (const id of this.interpPlayers.keys()) {
        if (!seenIds.has(id)) this.interpPlayers.delete(id);
      }

      // Smoothly interpolate NPCs
      const renderNpcs = [];
      for (const rn of state.npcs || []) {
        let inp = this.interpNpcs.get(rn.id);
        if (!inp) {
          inp = { ...rn };
          this.interpNpcs.set(rn.id, inp);
        } else {
          const factor = Math.min(1, dt * 14);
          inp.x = lerp(inp.x, rn.x, factor);
          inp.y = lerp(inp.y, rn.y, factor);
          if (rn.z != null) inp.z = lerp(inp.z || rn.z, rn.z, factor);
          inp.dir = rn.dir;
          inp.state = rn.state;
          inp.angle = rn.angle;
          inp.carryingCoffee = rn.carryingCoffee;
        }
        renderNpcs.push(inp);
      }

      // Floor-layer Custom Shop Furniture (rugs, zen garden, arcane sigil, interactive LED dance floor) + Signs
      const floorWalkers = renderPlayers.concat(
        renderNpcs.filter((n) => n && n.type !== "drone"),
      );
      for (const item of LAYOUT_EXTRAS.decor) {
        if (item && item.kind === "furniture") {
          const spec = FURNITURE_SPECS[item.variant];
          if (spec && spec.layer === "floor") {
            drawFurnitureItem(ctx, item, now, floorWalkers);
          }
        }
      }
      for (const note of LAYOUT_EXTRAS.notes) {
        if (note) this.drawNotePlaque(ctx, note);
      }

      // Draw Ping-Pong & Arcade animations
      this.drawArcadeAndPingPong(ctx, renderPlayers, now);

      // Lightweight walking trail particle emissions (~13Hz while walking)
      if (now - this.lastTrailSpawn > 75) {
        this.lastTrailSpawn = now;
        for (const p of renderPlayers) {
          if (p.state === "walk" && p.trail && p.trail !== "none") {
            this.spawnTrailParticle(p.x, p.y, p.trail);
          }
        }
      }

      // Angel Wings slow-falling white pixel feather drop every ~900ms while walking
      if (now - this.lastFeatherSpawn > 900) {
        this.lastFeatherSpawn = now;
        for (const p of renderPlayers) {
          if (
            p.state === "walk" &&
            p.accessory === "angel_wings" &&
            this.particles.length < 260
          ) {
            this.particles.push({
              kind: "feather",
              x: p.x + (Math.random() - 0.5) * 14,
              y: p.y - 16,
              vx: (Math.random() - 0.5) * 8,
              vy: 14,
              gravity: 0,
              size: 5,
              color: "#ffffff",
              life: 0,
              maxLife: 1.35,
            });
          }
        }
      }

      // Ambient periodic particle emissions (espresso steam, coffee drinker hearts, Mochi purr hearts)
      if (now - this.lastAmbientSpawn > 340) {
        this.lastAmbientSpawn = now;
        this.spawnSteam(1235, 96);
        this.spawnSteam(1260, 96);
        for (const p of renderPlayers) {
          if (p.state === "drinking_coffee") {
            this.spawnSteam(p.x + 10, p.y - 26);
            if (Math.random() < 0.45) this.spawnHeart(p.x, p.y - 38);
          } else if (p.state === "working" && Math.random() < 0.25) {
            this.spawnSparkle(p.x, p.y - 24, "#74c0fc");
          }
        }
        for (const n of renderNpcs) {
          if (n.type === "cat" && n.state === "purr") {
            this.spawnHeart(n.x, n.y - 20);
          } else if (n.type === "roomba" && Math.random() < 0.35) {
            this.spawnSparkle(n.x, n.y + 4, "#5eead4");
          } else if (n.type === "drone" && n.carryingCoffee) {
            this.spawnSteam(n.x, n.y - (n.z || 28) + 8);
          }
        }
      }

      // 4. Floor-level NPC (Roomba) & Chairs
      for (const d of DESKS) {
        this.drawChair(ctx, d);
      }
      for (const n of renderNpcs) {
        if (n.type === "roomba") this.drawRoomba(ctx, n, now);
      }

      // 5. Depth-Sorted 2.5D Layer (Desks + Editable Plants + Players + Mochi)
      const drawables = [];
      for (const d of DESKS) {
        const sortY =
          d.sitDir === "down"
            ? d.y + 20
            : d.sitDir === "up"
              ? d.y + d.h - 4
              : d.y + d.h / 2;
        drawables.push({
          sortY,
          draw: () => this.drawDesk(ctx, d, occupiedDesks.has(d.id), now),
        });
      }
      for (const item of LAYOUT_EXTRAS.decor) {
        if (item && item.kind === "plant") {
          drawables.push({
            sortY: item.y + 8,
            draw: () =>
              this.drawPlant(ctx, item.x, item.y, item.variant || "tall"),
          });
        } else if (item && item.kind === "furniture") {
          const spec = FURNITURE_SPECS[item.variant];
          if (spec && spec.layer !== "floor") {
            const fh = item.h || spec.h;
            const sortY =
              item.variant === "indoor_sakura_tree"
                ? item.y + fh - 10
                : item.y + fh / 2;
            drawables.push({
              sortY,
              draw: () => drawFurnitureItem(ctx, item, now),
            });
          }
        }
      }
      for (const p of renderPlayers) {
        drawables.push({
          sortY: p.y,
          draw: () =>
            drawAvatarSprite(ctx, p, p.x, p.y, {
              scale: 2,
              dir: p.dir,
              state: p.state,
              emote: p.emote ? p.emote.type : null,
              time: now,
            }),
        });
      }
      for (const n of renderNpcs) {
        if (n.type === "cat") {
          drawables.push({
            sortY: n.y,
            draw: () => this.drawMochi(ctx, n, now),
          });
        }
      }

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (let i = 0; i < drawables.length; i++) {
        drawables[i].draw();
      }

      // 6. Translucent Glass Meeting Room Partition Walls
      this.drawGlassWalls(ctx, !!state.meetingActive);

      // 7. Airborne Entities (Coffee Drone & Paper Airplanes)
      for (const n of renderNpcs) {
        if (n.type === "drone") this.drawCoffeeDrone(ctx, n, now);
      }
      this.drawPaperAirplanes(ctx, state.planes);

      // 8. World Particles (Steam, Hearts, Trails, Confetti, Click Ripple)
      this.updateAndDrawParticles(ctx, dt);

      // 9. Dynamic Time-of-Day Ambient Lighting Overlay
      this.drawLightingOverlay(ctx, daylight, occupiedDesks, now);

      // 10. Crisp Desk Nameplates (drawn after lighting for sharp legibility on /play and /tv)
      for (const d of DESKS) {
        if (d.label) this.drawDeskNameplate(ctx, d);
      }

      // 11. Build Mode Architectural Grid, Selection & Placement Ghost
      if (this.buildOverlay && this.buildOverlay.active) {
        this.drawBuildOverlay(ctx, now);
      }

      // 12. Crisp Floating Name Badges, Emotes & Speech Bubbles (drawn on top)
      for (const p of renderPlayers) {
        this.drawPlayerOverlays(ctx, p, p.id === localId, now);
      }

      ctx.restore();
    }

    // Convert canvas mouse/touch client coordinates -> logical 1600x900 world coordinates
    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const dprX = this.canvas.width / rect.width;
      const dprY = this.canvas.height / rect.height;
      const cx = (clientX - rect.left) * dprX;
      const cy = (clientY - rect.top) * dprY;
      const tf = this.lastTransform || { scale: 1, offsetX: 0, offsetY: 0 };
      return {
        x: (cx - tf.offsetX) / tf.scale,
        y: (cy - tf.offsetY) / tf.scale,
      };
    }
  }

  // Sync persisted office layout (desks, decor, notes) sent from host database
  function applyLayout(layout) {
    if (!layout || typeof layout !== "object") return;
    if (Array.isArray(layout.desks)) {
      const mugPalette = [
        "#e05a4f",
        "#3b7dd8",
        "#e5a93b",
        "#4fa872",
        "#ec7fa3",
      ];
      DESKS.length = 0;
      for (let i = 0; i < layout.desks.length; i++) {
        const d = layout.desks[i];
        const id = Number.isInteger(d.id) ? d.id : i;
        DESKS.push({
          id,
          x: d.x,
          y: d.y,
          w: d.w,
          h: d.h,
          chairX: d.chairX,
          chairY: d.chairY,
          sitDir: d.sitDir || "down",
          label: typeof d.label === "string" ? d.label : "",
          mugColor: d.mugColor || mugPalette[(id + 1) % mugPalette.length],
          hasPlant:
            d.hasPlant !== undefined ? !!d.hasPlant : (id + 1) % 3 === 0,
        });
      }
    }
    if (Array.isArray(layout.decor)) {
      LAYOUT_EXTRAS.decor = layout.decor.map((item) => ({ ...item }));
    }
    if (Array.isArray(layout.notes)) {
      LAYOUT_EXTRAS.notes = layout.notes.map((n) => ({ ...n }));
    }
    rebuildLayoutColliders();
    navGrid = null;
  }

  // Hit-test Build Mode interactive objects in clean top-down visual priority
  function hitTestLayout(wx, wy) {
    // 1. Department / Zone Plaques
    for (let i = LAYOUT_EXTRAS.notes.length - 1; i >= 0; i--) {
      const nt = LAYOUT_EXTRAS.notes[i];
      const pw = Math.max(
        82,
        Math.round(String(nt.text || "").length * 7 + 26),
      );
      if (
        wx >= nt.x - pw / 2 - 4 &&
        wx <= nt.x + pw / 2 + 4 &&
        wy >= nt.y - 16 &&
        wy <= nt.y + 16
      ) {
        return { kind: "note", id: nt.id, item: nt };
      }
    }
    // 2. Potted Plants
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const pl = LAYOUT_EXTRAS.decor[i];
      if (!pl || pl.kind !== "plant") continue;
      if (Math.hypot(wx - pl.x, wy - (pl.y - 6)) <= 22) {
        return { kind: "plant", id: pl.id, item: pl };
      }
    }
    // 3. Sorted Custom Shop Furniture & Showpieces
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const fn = LAYOUT_EXTRAS.decor[i];
      if (!fn || fn.kind !== "furniture") continue;
      const spec = FURNITURE_SPECS[fn.variant];
      if (!spec || spec.layer === "floor") continue;
      const fw = fn.w || spec.w;
      const fh = fn.h || spec.h;
      if (
        wx >= fn.x - 4 &&
        wx <= fn.x + fw + 4 &&
        wy >= fn.y - 8 &&
        wy <= fn.y + fh + 4
      ) {
        return { kind: "furniture", id: fn.id, item: fn };
      }
    }
    // 4. Desks & their Swivel Chairs
    for (let i = DESKS.length - 1; i >= 0; i--) {
      const d = DESKS[i];
      if (
        (wx >= d.x - 4 &&
          wx <= d.x + d.w + 4 &&
          wy >= d.y - 4 &&
          wy <= d.y + d.h + 4) ||
        Math.hypot(wx - d.chairX, wy - d.chairY) <= 18
      ) {
        return { kind: "desk", id: d.id, item: d };
      }
    }
    // 5. Floor-Layer Custom Shop Furniture (rugs, zen garden, arcane sigil, dance floor)
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const fn = LAYOUT_EXTRAS.decor[i];
      if (!fn || fn.kind !== "furniture") continue;
      const spec = FURNITURE_SPECS[fn.variant];
      if (!spec || spec.layer !== "floor") continue;
      const fw = fn.w || spec.w;
      const fh = fn.h || spec.h;
      if (wx >= fn.x && wx <= fn.x + fw && wy >= fn.y && wy <= fn.y + fh) {
        return { kind: "furniture", id: fn.id, item: fn };
      }
    }
    // 6. Area Rugs (checked last because desks & plants sit on top of them)
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const rg = LAYOUT_EXTRAS.decor[i];
      if (!rg || rg.kind !== "rug") continue;
      if (wx >= rg.x && wx <= rg.x + rg.w && wy >= rg.y && wy <= rg.y + rg.h) {
        return { kind: "rug", id: rg.id, item: rg };
      }
    }
    return null;
  }

  global.OfficeWorld = {
    WORLD_W,
    WORLD_H,
    AVATAR_OPTIONS,
    FURNITURE_SPECS,
    DESKS,
    COLLIDERS,
    ZONES,
    LAYOUT_EXTRAS,
    OfficeRenderer,
    drawAvatarSprite,
    drawAvatarPreview,
    drawFurnitureItem,
    drawFurniturePreview,
    isBlocked,
    resolveMovement,
    computePath,
    detectInteraction,
    getDaylightInfo,
    applyLayout,
    hitTestLayout,
    createDefaultDecor,
  };
})(window);
