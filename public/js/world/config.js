// World dimensions, avatar customization catalog, default layout & furniture specifications.
const BASE_WORLD_W = 1600;
const TERRACE_WORLD_W = 2080;
let WORLD_W = BASE_WORLD_W;
const WORLD_H = 900;
let TERRACE_UNLOCKED = false;
const terraceListeners = new Set();

const TERRACE_EAST_WALL_SEGMENTS = [
  { x: 1576, y: 92, w: 16, h: 108, tag: "terrace_wall" },
  { x: 1576, y: 320, w: 16, h: 290, tag: "terrace_wall" },
  { x: 1576, y: 730, w: 16, h: 146, tag: "terrace_wall" },
];

function getWorldW() {
  return WORLD_W;
}

function isTerraceUnlocked() {
  return TERRACE_UNLOCKED;
}

function onTerraceChange(fn) {
  if (typeof fn === "function") terraceListeners.add(fn);
}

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
      COLLIDERS[i].tag === "furniture" ||
      COLLIDERS[i].tag === "terrace_wall"
    ) {
      COLLIDERS.splice(i, 1);
    }
  }
  if (TERRACE_UNLOCKED) {
    for (const seg of TERRACE_EAST_WALL_SEGMENTS) {
      COLLIDERS.push({ ...seg });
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

function setTerraceUnlocked(unlocked) {
  const next = Boolean(unlocked);
  if (next === TERRACE_UNLOCKED) return false;
  TERRACE_UNLOCKED = next;
  WORLD_W = TERRACE_UNLOCKED ? TERRACE_WORLD_W : BASE_WORLD_W;
  rebuildLayoutColliders();
  for (const fn of terraceListeners) {
    try {
      fn(TERRACE_UNLOCKED, WORLD_W);
    } catch {}
  }
  return true;
}

rebuildLayoutColliders();

export {
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_W,
  WORLD_H,
  getWorldW,
  isTerraceUnlocked,
  setTerraceUnlocked,
  onTerraceChange,
  AVATAR_OPTIONS,
  DESKS,
  createDefaultDecor,
  RUG_THEMES,
  COLLIDERS,
  ZONES,
  WINDOWS,
  FURNITURE_SPECS,
  LAYOUT_EXTRAS,
  rebuildLayoutColliders,
};
