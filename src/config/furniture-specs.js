// Canonical 34 Shop Furniture & Showpiece Decor Specs (dimensions, collision, layering).
const FURNITURE_SPECS = {
  // 16 Static Designer Pieces
  sakura_bonsai: { itemId: 'furn_sakura_bonsai', name: 'Pink Sakura Bonsai', w: 28, h: 28, collides: true, layer: 'sorted', animated: false },
  golden_monstera: { itemId: 'furn_golden_monstera', name: 'Golden Pot Monstera', w: 28, h: 28, collides: true, layer: 'sorted', animated: false },
  checkered_rug: { itemId: 'furn_checkered_rug', name: 'Retro Checker Rug', w: 140, h: 100, collides: false, layer: 'floor', animated: false },
  bamboo_screen: { itemId: 'furn_bamboo_screen', name: 'Zen Bamboo Divider', w: 80, h: 20, collides: true, layer: 'sorted', animated: false },
  glass_partition: { itemId: 'furn_glass_partition', name: 'Frosted Glass Divider', w: 80, h: 18, collides: true, layer: 'sorted', animated: false },
  persian_rug: { itemId: 'furn_persian_rug', name: 'Royal Persian Carpet', w: 160, h: 120, collides: false, layer: 'floor', animated: false },
  marble_table: { itemId: 'furn_marble_table', name: 'Carrara Marble Table', w: 88, h: 48, collides: true, layer: 'sorted', animated: false },
  velvet_sofa: { itemId: 'furn_velvet_sofa', name: 'Emerald Velvet Loveseat', w: 96, h: 44, collides: true, layer: 'sorted', animated: false },
  zen_sand_garden: { itemId: 'furn_zen_sand_garden', name: 'Zen Sand & Stone Mat', w: 140, h: 100, collides: false, layer: 'floor', animated: false },
  bookshelf_grand: { itemId: 'furn_bookshelf_grand', name: 'Mahogany Library Case', w: 96, h: 36, collides: true, layer: 'sorted', animated: false },
  leather_chesterfield: { itemId: 'furn_leather_chesterfield', name: 'Cognac Leather Sofa', w: 100, h: 46, collides: true, layer: 'sorted', animated: false },
  kotatsu: { itemId: 'furn_kotatsu', name: 'Cozy Kotatsu Table', w: 84, h: 68, collides: true, layer: 'sorted', animated: false },
  trophy_cabinet: { itemId: 'furn_trophy_cabinet', name: 'Glass Trophy Case', w: 76, h: 36, collides: true, layer: 'sorted', animated: false },
  cat_tree: { itemId: 'furn_cat_tree', name: 'Multi-Tier Cat Condo', w: 44, h: 56, collides: true, layer: 'sorted', animated: false },
  snack_vending: { itemId: 'furn_snack_vending', name: 'Retro Snack Machine', w: 52, h: 64, collides: true, layer: 'sorted', animated: false },
  espresso_cart: { itemId: 'furn_espresso_cart', name: 'Artisan Coffee Cart', w: 76, h: 48, collides: true, layer: 'sorted', animated: false },
  // 18 Animated Showpieces
  lava_lamp: { itemId: 'furn_lava_lamp', name: 'Giant Retro Lava Lamp', w: 28, h: 44, collides: true, layer: 'sorted', animated: true },
  neon_flamingo: { itemId: 'furn_neon_flamingo', name: 'Neon Flamingo Stand', w: 32, h: 48, collides: true, layer: 'sorted', animated: true },
  kinetic_sculpture: { itemId: 'furn_kinetic_sculpture', name: "Giant Newton's Cradle", w: 48, h: 38, collides: true, layer: 'sorted', animated: true },
  grandfather_clock: { itemId: 'furn_grandfather_clock', name: 'Grandfather Clock', w: 38, h: 64, collides: true, layer: 'sorted', animated: true },
  vinyl_jukebox: { itemId: 'furn_vinyl_jukebox', name: 'Neon Vinyl Jukebox', w: 52, h: 64, collides: true, layer: 'sorted', animated: true },
  pixel_fireplace: { itemId: 'furn_pixel_fireplace', name: 'Cozy Brick Hearth', w: 84, h: 48, collides: true, layer: 'sorted', animated: true },
  server_rack: { itemId: 'furn_server_rack', name: 'Blinking AI Server Rack', w: 52, h: 64, collides: true, layer: 'sorted', animated: true },
  arcane_rug: { itemId: 'furn_arcane_rug', name: 'Glowing Runic Portal Rug', w: 120, h: 120, collides: false, layer: 'floor', animated: true },
  indoor_firepit: { itemId: 'furn_indoor_firepit', name: 'Sunken Glass Firepit', w: 76, h: 76, collides: true, layer: 'sorted', animated: true },
  dance_floor: { itemId: 'furn_dance_floor', name: 'LED Disco Dance Floor', w: 140, h: 100, collides: false, layer: 'floor', animated: true },
  coral_aquarium: { itemId: 'furn_coral_aquarium', name: 'Panoramic Reef Aquarium', w: 96, h: 48, collides: true, layer: 'sorted', animated: true },
  marble_fountain: { itemId: 'furn_marble_fountain', name: 'Tiered Plaza Fountain', w: 84, h: 84, collides: true, layer: 'sorted', animated: true },
  indoor_koi_pond: { itemId: 'furn_indoor_koi_pond', name: 'Indoor Zen Koi Pond', w: 120, h: 88, collides: true, layer: 'sorted', animated: true },
  desk_train_set: { itemId: 'furn_desk_train_set', name: 'Model Pixel Train Table', w: 96, h: 64, collides: true, layer: 'sorted', animated: true },
  tesla_coil: { itemId: 'furn_tesla_coil', name: 'Lab Tesla Coil', w: 40, h: 64, collides: true, layer: 'sorted', animated: true },
  hologram_table: { itemId: 'furn_hologram_table', name: 'Sci-Fi Hologram War Table', w: 88, h: 64, collides: true, layer: 'sorted', animated: true },
  indoor_sakura_tree: { itemId: 'furn_indoor_sakura_tree', name: 'Grand Indoor Sakura Tree', w: 88, h: 84, collides: true, colliderW: 36, colliderH: 30, layer: 'sorted', animated: true },
  golden_mochi_statue: { itemId: 'furn_golden_mochi_statue', name: 'Golden Mochi Shrine Fountain', w: 76, h: 76, collides: true, layer: 'sorted', animated: true }
};

module.exports = { FURNITURE_SPECS };
