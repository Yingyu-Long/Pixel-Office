// 117-item Pixel Shop catalog (outfits, accessories, trails, furniture).
function getShopRarity(price) {
  if (price >= 1000) return 'legendary';
  if (price >= 600) return 'epic';
  if (price >= 341) return 'rare';
  return 'common';
}

// Canonical Server-Authoritative Pixel Shop Catalog (67 paid items: 17 original + 50 expansion)
const SHOP_CATALOG = [
  // ---- Original 17 Shop Items ----
  // Outfits (6)
  {
    id: 'outfit_sweater',
    itemType: 'outfit',
    value: 'sweater',
    name: 'Knit Sweater',
    price: 260,
    description: 'Cozy striped knit sweater tinted to your shirt color.'
  },
  {
    id: 'outfit_blazer',
    itemType: 'outfit',
    value: 'blazer',
    name: 'Executive Blazer',
    price: 340,
    description: 'Tailored office blazer with crisp lapel and pocket square.'
  },
  {
    id: 'outfit_overalls',
    itemType: 'outfit',
    value: 'overalls',
    name: 'Studio Overalls',
    price: 420,
    description: 'Workshop denim overalls finished with brass clasps.'
  },
  {
    id: 'outfit_cardigan',
    itemType: 'outfit',
    value: 'cardigan',
    name: 'Layered Cardigan',
    price: 480,
    description: 'Open studio cardigan draped cleanly over a crisp tee.'
  },
  {
    id: 'outfit_cyber_jacket',
    itemType: 'outfit',
    value: 'cyber_jacket',
    name: 'Cyber Bomber',
    price: 720,
    description: 'Structured neon bomber jacket with cyan and magenta trim.'
  },
  {
    id: 'outfit_astronaut',
    itemType: 'outfit',
    value: 'astronaut',
    name: 'Astronaut Suit',
    price: 960,
    description: 'Pixel orbital suit with chest panel and gold visor trim.'
  },
  // Accessories (8)
  {
    id: 'acc_flower',
    itemType: 'accessory',
    value: 'flower',
    name: 'Head Sprout',
    price: 180,
    description: 'Cute blooming pixel sprout perched atop your head.'
  },
  {
    id: 'acc_sunglasses',
    itemType: 'accessory',
    value: 'sunglasses',
    name: 'Retro Shades',
    price: 220,
    description: 'Dark pixel sunglasses with a sharp diagonal glint.'
  },
  {
    id: 'acc_beanie',
    itemType: 'accessory',
    value: 'beanie',
    name: 'Knit Beanie',
    price: 250,
    description: 'Ribbed cuff beanie topped with a soft pixel pom-pom.'
  },
  {
    id: 'acc_beret',
    itemType: 'accessory',
    value: 'beret',
    name: 'Artist Beret',
    price: 300,
    description: 'Angled studio beret built for whiteboard sessions.'
  },
  {
    id: 'acc_coffee_hat',
    itemType: 'accessory',
    value: 'coffee_hat',
    name: 'Coffee Headband',
    price: 360,
    description: 'Mini steaming espresso mug balanced on a headband.'
  },
  {
    id: 'acc_wizard_hat',
    itemType: 'accessory',
    value: 'wizard_hat',
    name: 'Starry Wizard Hat',
    price: 620,
    description: 'Midnight pointed hat dusted with golden pixel stars.'
  },
  {
    id: 'acc_crown',
    itemType: 'accessory',
    value: 'crown',
    name: 'Golden Crown',
    price: 750,
    description: 'Polished pixel gold crown inlaid with a bright ruby gem.'
  },
  {
    id: 'acc_halo',
    itemType: 'accessory',
    value: 'halo',
    name: 'Floating Halo',
    price: 880,
    description: 'Warm glowing golden halo bobbing gently overhead.'
  },
  // Walking Trails (3)
  {
    id: 'trail_sparkles',
    itemType: 'trail',
    value: 'sparkles',
    name: 'Sparkle Trail',
    price: 450,
    description: 'Scatters twinkling pixel starlight behind your footsteps.'
  },
  {
    id: 'trail_hearts',
    itemType: 'trail',
    value: 'hearts',
    name: 'Heart Trail',
    price: 450,
    description: 'Floats soft pixel hearts behind you while walking.'
  },
  {
    id: 'trail_rainbow',
    itemType: 'trail',
    value: 'rainbow',
    name: 'Rainbow Trail',
    price: 820,
    description: 'Leaves a crisp 16-bit prismatic ribbon in your wake.'
  },

  // ---- Expansion: 20 New Outfits ----
  {
    id: 'outfit_flannel',
    itemType: 'outfit',
    value: 'flannel',
    name: 'Dev Flannel',
    price: 240,
    description: 'Checkered plaid flannel worn open over a crisp white tee.'
  },
  {
    id: 'outfit_apron',
    itemType: 'outfit',
    value: 'apron',
    name: 'Barista Apron',
    price: 260,
    description: 'Forest-green cafe apron over shirt with pocket and order pad.'
  },
  {
    id: 'outfit_vest',
    itemType: 'outfit',
    value: 'vest',
    name: 'Sweater Vest',
    price: 280,
    description: 'Preppy knit diamond-pattern vest layered over a collared shirt.'
  },
  {
    id: 'outfit_windbreaker',
    itemType: 'outfit',
    value: 'windbreaker',
    name: 'Tech Windbreaker',
    price: 320,
    description: 'Two-tone zip shell jacket with contrast shoulder panels.'
  },
  {
    id: 'outfit_chef',
    itemType: 'outfit',
    value: 'chef',
    name: 'Master Chef Coat',
    price: 340,
    description: 'Double-breasted white chef coat with twin button rows and neckerchief.'
  },
  {
    id: 'outfit_tracksuit',
    itemType: 'outfit',
    value: 'tracksuit',
    name: 'Retro Tracksuit',
    price: 360,
    description: 'Athletic zip jacket with twin white racing stripes down sleeves.'
  },
  {
    id: 'outfit_denim',
    itemType: 'outfit',
    value: 'denim',
    name: 'Denim Jacket',
    price: 390,
    description: 'Indigo jean jacket with chest pocket flaps and metallic buttons.'
  },
  {
    id: 'outfit_labcoat',
    itemType: 'outfit',
    value: 'labcoat',
    name: 'Lab Coat',
    price: 420,
    description: 'Clean white researcher coat with colored shirt and pocket pens.'
  },
  {
    id: 'outfit_pajamas',
    itemType: 'outfit',
    value: 'pajamas',
    name: 'Starry Pajamas',
    price: 440,
    description: 'Cozy midnight sleepwear patterned with tiny golden pixel stars.'
  },
  {
    id: 'outfit_trench',
    itemType: 'outfit',
    value: 'trench',
    name: 'Detective Trench',
    price: 480,
    description: 'Warm khaki double-breasted trench coat with waist belt and lapel.'
  },
  {
    id: 'outfit_varsity',
    itemType: 'outfit',
    value: 'varsity',
    name: 'Varsity Jacket',
    price: 520,
    description: 'Classic letterman jacket with cream sleeves and chest patch.'
  },
  {
    id: 'outfit_dino_onesie',
    itemType: 'outfit',
    value: 'dino_onesie',
    name: 'Dino Onesie',
    price: 560,
    description: 'Mint-green dinosaur kigurumi with pale yellow belly and tiny back spines.'
  },
  {
    id: 'outfit_panda_onesie',
    itemType: 'outfit',
    value: 'panda_onesie',
    name: 'Panda Onesie',
    price: 580,
    description: 'Plush black-and-white panda romper with cozy sleeves.'
  },
  {
    id: 'outfit_kimono',
    itemType: 'outfit',
    value: 'kimono',
    name: 'Festival Kimono',
    price: 620,
    description: 'Wrapped studio robe cinched with a golden pixel obi sash.'
  },
  {
    id: 'outfit_tuxedo',
    itemType: 'outfit',
    value: 'tuxedo',
    name: 'Gala Tuxedo',
    price: 680,
    description: 'Sharp black evening tuxedo with crisp white front and red bow tie.'
  },
  {
    id: 'outfit_pirate',
    itemType: 'outfit',
    value: 'pirate',
    name: 'Pirate Captain',
    price: 740,
    description: 'Crimson captain coat with gold cuffs and diagonal leather belt.'
  },
  {
    id: 'outfit_wizard_robe',
    itemType: 'outfit',
    value: 'wizard_robe',
    name: 'Arcane Robe',
    price: 840,
    description: 'Deep indigo mage robe trimmed with glowing golden runes.'
  },
  {
    id: 'outfit_knight',
    itemType: 'outfit',
    value: 'knight',
    name: 'Pixel Knight',
    price: 920,
    description: 'Brushed steel breastplate, armored shoulders, and crimson capelet.'
  },
  {
    id: 'outfit_samurai',
    itemType: 'outfit',
    value: 'samurai',
    name: 'Shogun Armor',
    price: 1180,
    description: 'Lacquered crimson-and-gold layered armor plates with dark sash.'
  },
  {
    id: 'outfit_mecha',
    itemType: 'outfit',
    value: 'mecha',
    name: 'Mecha Exosuit',
    price: 1550,
    description: 'White and slate armored exosuit with animated pulsing cyan chest reactor.'
  },

  // ---- Expansion: 22 New Accessories ----
  {
    id: 'acc_bandaid',
    itemType: 'accessory',
    value: 'bandaid',
    name: 'Cheek Band-Aid',
    price: 160,
    description: 'Cute pixel bandage stuck neatly on the cheek.'
  },
  {
    id: 'acc_blush_stickers',
    itemType: 'accessory',
    value: 'blush_stickers',
    name: 'Star Stickers',
    price: 190,
    description: 'Tiny golden pixel star stickers sparkling on cheeks.'
  },
  {
    id: 'acc_headband',
    itemType: 'accessory',
    value: 'headband',
    name: 'Focus Headband',
    price: 210,
    description: 'Crimson ribbon tied around the forehead with trailing tails.'
  },
  {
    id: 'acc_bucket_hat',
    itemType: 'accessory',
    value: 'bucket_hat',
    name: 'Bucket Hat',
    price: 240,
    description: 'Relaxed cream-sage canvas bucket hat with sloped brim.'
  },
  {
    id: 'acc_monocle',
    itemType: 'accessory',
    value: 'monocle',
    name: 'Gold Monocle',
    price: 290,
    description: 'Polished golden single eyepiece with delicate pixel chain.'
  },
  {
    id: 'acc_glasses_3d',
    itemType: 'accessory',
    value: 'glasses_3d',
    name: 'Retro 3D Glasses',
    price: 310,
    description: 'Classic white frames with red left and cyan right lenses.'
  },
  {
    id: 'acc_pixel_shades',
    itemType: 'accessory',
    value: 'pixel_shades',
    name: '8-Bit Shades',
    price: 340,
    description: 'Bold stepped blocky black shades with bright white specular pixels.'
  },
  {
    id: 'acc_chef_hat',
    itemType: 'accessory',
    value: 'chef_hat',
    name: 'Chef Toque',
    price: 350,
    description: 'Tall pleated puffy white pixel chef hat.'
  },
  {
    id: 'acc_bunny_ears',
    itemType: 'accessory',
    value: 'bunny_ears',
    name: 'Bunny Ears',
    price: 380,
    description: 'Tall white rabbit ears with pink inner pixels and subtle sway.'
  },
  {
    id: 'acc_cowboy_hat',
    itemType: 'accessory',
    value: 'cowboy_hat',
    name: 'Cowboy Hat',
    price: 410,
    description: 'Warm leather wide-brim hat accented with a gold band.'
  },
  {
    id: 'acc_shiba_ears',
    itemType: 'accessory',
    value: 'shiba_ears',
    name: 'Shiba Ears',
    price: 420,
    description: 'Fluffy golden-tan Shiba Inu dog ears with cream inner fur.'
  },
  {
    id: 'acc_grad_cap',
    itemType: 'accessory',
    value: 'grad_cap',
    name: 'Mortarboard Cap',
    price: 430,
    description: 'Flat academic cap with a dangling golden tassel.'
  },
  {
    id: 'acc_santa_hat',
    itemType: 'accessory',
    value: 'santa_hat',
    name: 'Festive Hat',
    price: 460,
    description: 'Crimson winter hat with fluffy white trim and hanging pom-pom.'
  },
  {
    id: 'acc_frog_hood',
    itemType: 'accessory',
    value: 'frog_hood',
    name: 'Frog Hat',
    price: 470,
    description: 'Cute bright green frog hat with twin white pixel eyes on top.'
  },
  {
    id: 'acc_top_hat',
    itemType: 'accessory',
    value: 'top_hat',
    name: 'Gentleman Top Hat',
    price: 490,
    description: 'Tall sleek charcoal top hat wrapped with a crimson band.'
  },
  {
    id: 'acc_duck_hat',
    itemType: 'accessory',
    value: 'duck_hat',
    name: 'Head Duck',
    price: 520,
    description: 'Tiny yellow pixel rubber duck perched happily atop the head.'
  },
  {
    id: 'acc_pirate_hat',
    itemType: 'accessory',
    value: 'pirate_hat',
    name: 'Captain Tricorne',
    price: 540,
    description: 'Dark curved pirate hat with gold edging and white pixel emblem.'
  },
  {
    id: 'acc_viking_helm',
    itemType: 'accessory',
    value: 'viking_helm',
    name: 'Viking Helmet',
    price: 590,
    description: 'Iron dome helmet fitted with twin curved pixel ivory horns.'
  },
  {
    id: 'acc_vr_headset',
    itemType: 'accessory',
    value: 'vr_headset',
    name: 'VR Visor',
    price: 640,
    description: 'Sleek charcoal headset with animated glowing cyan front light bar.'
  },
  {
    id: 'acc_devil_horns',
    itemType: 'accessory',
    value: 'devil_horns',
    name: 'Devil Horns',
    price: 680,
    description: 'Curved crimson pixel horns with bright highlight tips.'
  },
  {
    id: 'acc_astro_helmet',
    itemType: 'accessory',
    value: 'astro_helmet',
    name: 'Space Bubble Helmet',
    price: 980,
    description: 'Translucent glass dome helmet with sky-blue reflective visor arc.'
  },
  {
    id: 'acc_orbit_planet',
    itemType: 'accessory',
    value: 'orbit_planet',
    name: 'Mini Orbit Planet',
    price: 1380,
    description: 'Tiny ringed pixel planet smoothly orbiting around the avatar head.'
  },

  // ---- Expansion: 8 New Walking Trails ----
  {
    id: 'trail_bubbles',
    itemType: 'trail',
    value: 'bubbles',
    name: 'Soap Bubbles',
    price: 320,
    description: 'Translucent pastel cyan and white pixel bubbles floating upward.'
  },
  {
    id: 'trail_leaves',
    itemType: 'trail',
    value: 'leaves',
    name: 'Autumn Leaves',
    price: 380,
    description: 'Drifting amber, rust, and golden pixel autumn leaves.'
  },
  {
    id: 'trail_pawprints',
    itemType: 'trail',
    value: 'pawprints',
    name: 'Mochi Pawprints',
    price: 460,
    description: 'Cute orange tabby pixel paw prints fading behind your footsteps.'
  },
  {
    id: 'trail_petals',
    itemType: 'trail',
    value: 'petals',
    name: 'Sakura Petals',
    price: 540,
    description: 'Soft pink cherry blossom pixel petals fluttering in the air.'
  },
  {
    id: 'trail_snow',
    itemType: 'trail',
    value: 'snow',
    name: 'Winter Snowflakes',
    price: 560,
    description: 'Crisp twinkling icy-white pixel snowflakes drifting softly.'
  },
  {
    id: 'trail_notes',
    itemType: 'trail',
    value: 'notes',
    name: 'Music Notes',
    price: 680,
    description: 'Tiny bouncing pastel-neon pixel musical notes rising from footsteps.'
  },
  {
    id: 'trail_glitch',
    itemType: 'trail',
    value: 'glitch',
    name: 'Cyber Glitch',
    price: 920,
    description: 'Electric cyan and magenta horizontal digital scanline fragments.'
  },
  {
    id: 'trail_flames',
    itemType: 'trail',
    value: 'flames',
    name: 'Rocket Flames',
    price: 1280,
    animated: true,
    description: 'Vibrant amber-to-white fiery pixel embers bursting behind each step.'
  },

  // ---- Expansion #2: 8 Fancy Outfits (4 Static + 4 Animated) ----
  {
    id: 'outfit_velvet_suit',
    itemType: 'outfit',
    value: 'velvet_suit',
    name: 'Royal Velvet Suit',
    price: 540,
    animated: false,
    description: 'Deep burgundy velvet jacket with gold lapel trim, white lace cravat, and brass cuff buttons.'
  },
  {
    id: 'outfit_steampunk',
    itemType: 'outfit',
    value: 'steampunk',
    name: 'Clockwork Coat',
    price: 620,
    animated: false,
    description: 'Copper-brown Victorian tailcoat with brass gear clasps, leather cross-straps, and gold pocket-watch chain.'
  },
  {
    id: 'outfit_hanfu',
    itemType: 'outfit',
    value: 'hanfu',
    name: 'Cloud Silk Hanfu',
    price: 660,
    animated: false,
    description: 'Flowing crossover jade-and-cream silk robes with wide draped sleeves and a hanging jade waist pendant.'
  },
  {
    id: 'outfit_pharaoh',
    itemType: 'outfit',
    value: 'pharaoh',
    name: 'Pharaoh Regalia',
    price: 760,
    animated: false,
    description: 'Crisp white pleated linen tunic with a broad gold-and-lapis collar and royal gold sash.'
  },
  {
    id: 'outfit_cyber_samurai',
    itemType: 'outfit',
    value: 'cyber_samurai',
    name: 'Neon Ronin Armor',
    price: 1280,
    animated: true,
    description: 'Matte-obsidian armor inlaid with oscillating cyan-to-rose energy seams and a blinking katana hilt.'
  },
  {
    id: 'outfit_celestial_robe',
    itemType: 'outfit',
    value: 'celestial_robe',
    name: 'Nebula Starweaver Robe',
    price: 1450,
    animated: true,
    description: 'Midnight-indigo cloak trimmed in violet with independently twinkling constellation stars.'
  },
  {
    id: 'outfit_lava_plate',
    itemType: 'outfit',
    value: 'lava_plate',
    name: 'Molten Dragonplate',
    price: 1680,
    animated: true,
    description: 'Cracked basalt armor glowing with pulsing magma veins and rising ember sparks.'
  },
  {
    id: 'outfit_hologram_suit',
    itemType: 'outfit',
    value: 'hologram_suit',
    name: 'Prismatic Holo-Suit',
    price: 1950,
    animated: true,
    description: 'Iridescent cyan-and-violet cyber suit with a sweeping scanline and periodic holographic glitch.'
  },

  // ---- Expansion #2: 8 Fancy Accessories & Animated Wings (3 Static + 5 Animated) ----
  {
    id: 'acc_opera_mask',
    itemType: 'accessory',
    value: 'opera_mask',
    name: 'Phantom Half-Mask',
    price: 420,
    animated: false,
    description: 'Porcelain-white masquerade half-mask covering the right half of the face with gold trim.'
  },
  {
    id: 'acc_steampunk_goggles',
    itemType: 'accessory',
    value: 'steampunk_goggles',
    name: 'Brass Aviator Goggles',
    price: 480,
    animated: false,
    description: 'Forehead-strapped brass goggles fitted with emerald-green asymmetrical lenses.'
  },
  {
    id: 'acc_laurel_wreath',
    itemType: 'accessory',
    value: 'laurel_wreath',
    name: 'Golden Laurel Wreath',
    price: 560,
    animated: false,
    description: 'Sculpted golden olive-leaf crown wrapping cleanly around the head in all directions.'
  },
  {
    id: 'acc_butterfly_wings',
    itemType: 'accessory',
    value: 'butterfly_wings',
    name: 'Morpho Fairy Wings',
    price: 1180,
    animated: true,
    description: 'Azure-and-violet pixel wings fluttering smoothly behind your shoulders.'
  },
  {
    id: 'acc_angel_wings',
    itemType: 'accessory',
    value: 'angel_wings',
    name: 'Seraphim Feather Wings',
    price: 1350,
    animated: true,
    description: 'Crisp layered white feather wings that flap softly and shed drifting feathers as you walk.'
  },
  {
    id: 'acc_floating_candles',
    itemType: 'accessory',
    value: 'floating_candles',
    name: 'Arcane Floating Candles',
    price: 1420,
    animated: true,
    description: 'Three miniature wax candles orbiting above your head with flickering golden flames.'
  },
  {
    id: 'acc_storm_cloud',
    itemType: 'accessory',
    value: 'storm_cloud',
    name: 'Personal Raincloud',
    price: 1520,
    animated: true,
    description: 'Puffy slate raincloud bobbing overhead with falling raindrops and periodic yellow lightning flashes.'
  },
  {
    id: 'acc_cyber_wings',
    itemType: 'accessory',
    value: 'cyber_wings',
    name: 'Hard-Light Neon Wings',
    price: 1650,
    animated: true,
    description: 'Six detached floating neon-cyan energy blades hovering in a V-spread behind your back.'
  },

  // ---- Expansion #2: 16 Static Designer Furniture & Floor Pieces ----
  {
    id: 'furn_sakura_bonsai',
    itemType: 'furniture',
    value: 'sakura_bonsai',
    name: 'Pink Sakura Bonsai',
    price: 340,
    animated: false,
    description: 'Twisted dark trunk in a cobalt ceramic pot topped with layered pink blossom clusters.'
  },
  {
    id: 'furn_golden_monstera',
    itemType: 'furniture',
    value: 'golden_monstera',
    name: 'Golden Pot Monstera',
    price: 360,
    animated: false,
    description: 'Variegated emerald-and-cream split leaves planted in a brushed-gold cylinder pot.'
  },
  {
    id: 'furn_checkered_rug',
    itemType: 'furniture',
    value: 'checkered_rug',
    name: 'Retro Checker Rug',
    price: 380,
    animated: false,
    description: 'Walkable monochrome and pastel-mint checkerboard floor mat.'
  },
  {
    id: 'furn_bamboo_screen',
    itemType: 'furniture',
    value: 'bamboo_screen',
    name: 'Zen Bamboo Divider',
    price: 420,
    animated: false,
    description: 'Honey-bamboo partition screen with shoji lattice panels for carving out desk pods.'
  },
  {
    id: 'furn_glass_partition',
    itemType: 'furniture',
    value: 'glass_partition',
    name: 'Frosted Glass Divider',
    price: 460,
    animated: false,
    description: 'Matte-black frame with translucent cyan glass and crisp specular sheen.'
  },
  {
    id: 'furn_persian_rug',
    itemType: 'furniture',
    value: 'persian_rug',
    name: 'Royal Persian Carpet',
    price: 480,
    animated: false,
    description: 'Walkable crimson, navy, and gold medallion rug finished with knotted fringe.'
  },
  {
    id: 'furn_marble_table',
    itemType: 'furniture',
    value: 'marble_table',
    name: 'Carrara Marble Table',
    price: 520,
    animated: false,
    description: 'White veined marble lounge table on gold legs styled with an art book and vase.'
  },
  {
    id: 'furn_velvet_sofa',
    itemType: 'furniture',
    value: 'velvet_sofa',
    name: 'Emerald Velvet Loveseat',
    price: 540,
    animated: false,
    description: 'Tufted emerald velvet sofa with brass legs and mustard throw pillows.'
  },
  {
    id: 'furn_zen_sand_garden',
    itemType: 'furniture',
    value: 'zen_sand_garden',
    name: 'Zen Sand & Stone Mat',
    price: 540,
    animated: false,
    description: 'Walkable timber-framed raked cream gravel bed with concentric ripples and mossy stones.'
  },
  {
    id: 'furn_bookshelf_grand',
    itemType: 'furniture',
    value: 'bookshelf_grand',
    name: 'Mahogany Library Case',
    price: 560,
    animated: false,
    description: 'Tall mahogany bookcase packed with colorful books, a brass rail, and a mini globe.'
  },
  {
    id: 'furn_leather_chesterfield',
    itemType: 'furniture',
    value: 'leather_chesterfield',
    name: 'Cognac Leather Sofa',
    price: 580,
    animated: false,
    description: 'Vintage button-tufted cognac leather couch with classic rolled arms.'
  },
  {
    id: 'furn_kotatsu',
    itemType: 'furniture',
    value: 'kotatsu',
    name: 'Cozy Kotatsu Table',
    price: 620,
    animated: false,
    description: 'Low table draped in a crimson quilted blanket with mandarins and floor cushions.'
  },
  {
    id: 'furn_trophy_cabinet',
    itemType: 'furniture',
    value: 'trophy_cabinet',
    name: 'Glass Trophy Case',
    price: 640,
    animated: false,
    description: 'Illuminated glass cabinet displaying golden trophies, medals, and team plaques.'
  },
  {
    id: 'furn_cat_tree',
    itemType: 'furniture',
    value: 'cat_tree',
    name: 'Multi-Tier Cat Condo',
    price: 660,
    animated: false,
    description: 'Sisal scratching posts, cream plush perches, dangling pom-pom, and cozy cubby.'
  },
  {
    id: 'furn_snack_vending',
    itemType: 'furniture',
    value: 'snack_vending',
    name: 'Retro Snack Machine',
    price: 680,
    animated: false,
    description: 'Coral-and-cream vending machine stocked with snacks, sodas, and a dispenser slot.'
  },
  {
    id: 'furn_espresso_cart',
    itemType: 'furniture',
    value: 'espresso_cart',
    name: 'Artisan Coffee Cart',
    price: 720,
    animated: false,
    description: 'Striped-awning wooden barista cart with brass grinder, carafes, and chalk menu.'
  },

  // ---- Expansion #2: 18 Animated High-Tier Showpiece Furniture & Decor ----
  {
    id: 'furn_lava_lamp',
    itemType: 'furniture',
    value: 'lava_lamp',
    name: 'Giant Retro Lava Lamp',
    price: 880,
    animated: true,
    description: 'Chrome retro lamp with rising neon-orange wax blobs casting a soft pink evening glow.'
  },
  {
    id: 'furn_neon_flamingo',
    itemType: 'furniture',
    value: 'neon_flamingo',
    name: 'Neon Flamingo Stand',
    price: 920,
    animated: true,
    description: 'Pedestal-mounted hot-pink neon tube flamingo with smooth breathing glow and tube flicker.'
  },
  {
    id: 'furn_kinetic_sculpture',
    itemType: 'furniture',
    value: 'kinetic_sculpture',
    name: "Giant Newton's Cradle",
    price: 960,
    animated: true,
    description: 'Steel desk sculpture with five silver spheres swinging in endless momentum arcs.'
  },
  {
    id: 'furn_grandfather_clock',
    itemType: 'furniture',
    value: 'grandfather_clock',
    name: 'Grandfather Clock',
    price: 1040,
    animated: true,
    description: 'Carved walnut tower showing live clock time with a rhythmic golden swinging pendulum.'
  },
  {
    id: 'furn_vinyl_jukebox',
    itemType: 'furniture',
    value: 'vinyl_jukebox',
    name: 'Neon Vinyl Jukebox',
    price: 1180,
    animated: true,
    description: 'Arch-top rainbow neon jukebox with a spinning vinyl record and drifting music notes.'
  },
  {
    id: 'furn_pixel_fireplace',
    itemType: 'furniture',
    value: 'pixel_fireplace',
    name: 'Cozy Brick Hearth',
    price: 1250,
    animated: true,
    description: 'Red-brick fireplace with dancing 3-tier flames, rising sparks, and a warm night light pool.'
  },
  {
    id: 'furn_server_rack',
    itemType: 'furniture',
    value: 'server_rack',
    name: 'Blinking AI Server Rack',
    price: 1320,
    animated: true,
    description: 'Six-blade compute cabinet with asynchronous blinking status LEDs and cyan cooling bar.'
  },
  {
    id: 'furn_arcane_rug',
    itemType: 'furniture',
    value: 'arcane_rug',
    name: 'Glowing Runic Portal Rug',
    price: 1360,
    animated: true,
    description: 'Walkable arcane floor sigil with counter-rotating rune circles and rising mana motes.'
  },
  {
    id: 'furn_indoor_firepit',
    itemType: 'furniture',
    value: 'indoor_firepit',
    name: 'Sunken Glass Firepit',
    price: 1380,
    animated: true,
    description: 'Circular fire bowl with translucent wind guard, 5 dancing flame tongues, and golden glow.'
  },
  {
    id: 'furn_dance_floor',
    itemType: 'furniture',
    value: 'dance_floor',
    name: 'LED Disco Dance Floor',
    price: 1420,
    animated: true,
    description: 'Interactive walkable 7x5 neon glass grid that flashes bright white beneath footsteps.'
  },
  {
    id: 'furn_coral_aquarium',
    itemType: 'furniture',
    value: 'coral_aquarium',
    name: 'Panoramic Reef Aquarium',
    price: 1480,
    animated: true,
    description: 'Teak-framed reef tank with swaying kelp, rising air bubbles, and three swimming fish.'
  },
  {
    id: 'furn_marble_fountain',
    itemType: 'furniture',
    value: 'marble_fountain',
    name: 'Tiered Plaza Fountain',
    price: 1560,
    animated: true,
    description: 'Circular white-stone fountain with cascading water arcs and expanding basin ripples.'
  },
  {
    id: 'furn_indoor_koi_pond',
    itemType: 'furniture',
    value: 'indoor_koi_pond',
    name: 'Indoor Zen Koi Pond',
    price: 1620,
    animated: true,
    description: 'Stone-rimmed emerald basin with lily pads and two koi gliding along smooth figure-8 paths.'
  },
  {
    id: 'furn_desk_train_set',
    itemType: 'furniture',
    value: 'desk_train_set',
    name: 'Model Pixel Train Table',
    price: 1680,
    animated: true,
    description: 'Miniature alpine railway table with a chugging 3-car pixel train puffing white steam.'
  },
  {
    id: 'furn_tesla_coil',
    itemType: 'furniture',
    value: 'tesla_coil',
    name: 'Lab Tesla Coil',
    price: 1740,
    animated: true,
    description: 'Copper coil tower firing procedural jagged lightning arcs with violet electric glow.'
  },
  {
    id: 'furn_hologram_table',
    itemType: 'furniture',
    value: 'hologram_table',
    name: 'Sci-Fi Hologram War Table',
    price: 1850,
    animated: true,
    description: 'Hexagonal metal console projecting a rotating holographic pixel globe and orbiting satellite.'
  },
  {
    id: 'furn_indoor_sakura_tree',
    itemType: 'furniture',
    value: 'indoor_sakura_tree',
    name: 'Grand Indoor Sakura Tree',
    price: 2100,
    animated: true,
    description: 'Sculptural courtyard cherry tree with gently swaying canopy and falling pink blossom petals.'
  },
  {
    id: 'furn_golden_mochi_statue',
    itemType: 'furniture',
    value: 'golden_mochi_statue',
    name: 'Golden Mochi Shrine Fountain',
    price: 2600,
    animated: true,
    description: '24k pixel-gold beckoning Mochi cat shrine with sparkling jade cascade and sweeping shine.'
  }
].map((item) => ({
  ...item,
  animated: Boolean(item.animated),
  rarity: getShopRarity(item.price)
}));

const SHOP_BY_ID = new Map(SHOP_CATALOG.map((item) => [item.id, item]));
const SHOP_BY_TYPE_VALUE = new Map(SHOP_CATALOG.map((item) => [`${item.itemType}:${item.value}`, item]));

module.exports = {
  getShopRarity,
  SHOP_CATALOG,
  SHOP_BY_ID,
  SHOP_BY_TYPE_VALUE,
};
