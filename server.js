'use strict';

const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const TICK_MS = 50; // 20Hz simulation & broadcast rate
const WORLD_W = 1600;
const WORLD_H = 900;
const STARTER_COINS = 200;
const SQLITE_MAGIC = Buffer.from('SQLite format 3\0', 'ascii');
const REQUIRED_TABLES = ['office_meta', 'office_layout', 'users', 'user_inventory', 'coin_ledger'];
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, 'data', 'office.db');

// Allowed avatar options (sanitized server-side)
const VALID_HAIR_STYLES = new Set(['short', 'spiky', 'bob', 'ponytail', 'curly']);
const FREE_OUTFIT_STYLES = new Set(['tee', 'hoodie', 'shirt']);
const FREE_ACCESSORIES = new Set(['none', 'glasses', 'headphones', 'cat_ears', 'cap']);
const FREE_TRAILS = new Set(['none']);
const VALID_DIRS = new Set(['up', 'down', 'left', 'right']);
const VALID_STATES = new Set(['idle', 'walk', 'working', 'drinking_coffee', 'playing']);
const VALID_EMOTES = new Set(['wave', 'heart', 'coffee']);

// Coin economy constants
const DAILY_CHECKIN_REWARD = 145;
const DESK_WORK_REWARD = 20;
const DESK_WORK_INTERVAL_MS = parseInt(process.env.DESK_WORK_INTERVAL_MS, 10) || 180000; // 3 minutes
const DESK_WORK_DAILY_CAP = 240;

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

// Canonical Purchasable Furniture Specifications (34 designer & animated showpiece items)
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

const SHOP_BY_ID = new Map(SHOP_CATALOG.map((item) => [item.id, item]));
const SHOP_BY_TYPE_VALUE = new Map(SHOP_CATALOG.map((item) => [`${item.itemType}:${item.value}`, item]));

// Dynamic office layout limits & palettes
const GRID_SNAP = 20;
const MAX_DESKS = 36;
const MAX_DECOR = 120;
const MAX_NOTES = 24;
const VALID_PLANT_VARIANTS = new Set(['tall', 'round', 'cactus']);
const VALID_RUG_VARIANTS = new Set(['sage', 'terracotta', 'teal', 'indigo']);
const VALID_NOTE_STYLES = new Set(['dark', 'amber', 'cyan']);
const DESK_MUG_PALETTE = ['#e05a4f', '#3b7dd8', '#e5a93b', '#4fa872', '#ec7fa3'];

function snapToGrid(val, grid = GRID_SNAP) {
  return Math.round(Number(val) / grid) * grid;
}

function sanitizeDeskLabel(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 18);
}

function sanitizeNoteText(raw) {
  if (typeof raw !== 'string') return 'TEAM ZONE';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24);
  return cleaned || 'TEAM ZONE';
}

function buildDeskGeometry({ id, x, y, sitDir = 'down', label = '', mugColor, hasPlant, snap = false }) {
  const dir = VALID_DIRS.has(sitDir) ? sitDir : 'down';
  const vertical = dir === 'left' || dir === 'right';
  const w = vertical ? 52 : 124;
  const h = vertical ? 124 : 52;

  let nx = Number.isFinite(x) ? Number(x) : 340;
  let ny = Number.isFinite(y) ? Number(y) : 220;
  if (snap) {
    nx = snapToGrid(nx);
    ny = snapToGrid(ny);
  }

  // Clamp cleanly inside walkable office floor leaving room for swivel chair
  const minX = dir === 'right' ? 60 : 40;
  const maxX = WORLD_W - (dir === 'left' ? 60 : 40) - w;
  const minY = dir === 'down' ? 120 : 100;
  const maxY = WORLD_H - (dir === 'up' ? 60 : 40) - h;
  nx = Math.max(minX, Math.min(maxX, Math.round(nx)));
  ny = Math.max(minY, Math.min(maxY, Math.round(ny)));

  let chairX = nx + Math.round(w / 2);
  let chairY = ny - 18;
  if (dir === 'up') {
    chairX = nx + Math.round(w / 2);
    chairY = ny + h + 22;
  } else if (dir === 'right') {
    chairX = nx - 20;
    chairY = ny + Math.round(h / 2);
  } else if (dir === 'left') {
    chairX = nx + w + 20;
    chairY = ny + Math.round(h / 2);
  }

  const cleanId = Number.isInteger(id) && id >= 0 ? id : 0;
  return {
    id: cleanId,
    x: nx,
    y: ny,
    w,
    h,
    centerX: nx + Math.round(w / 2),
    centerY: ny + Math.round(h / 2),
    chairX,
    chairY,
    sitDir: dir,
    label: sanitizeDeskLabel(label),
    mugColor:
      typeof mugColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(mugColor.trim())
        ? mugColor.trim()
        : DESK_MUG_PALETTE[(cleanId + 1) % DESK_MUG_PALETTE.length],
    hasPlant: hasPlant !== undefined ? Boolean(hasPlant) : (cleanId + 1) % 3 === 0
  };
}

// Canonical 16 desk positions (matched identically in public/game-world.js)
function createDefaultDesks() {
  const list = [];
  const cols = [340, 472, 724, 856];
  const rows = [
    { deskY: 214, sitDir: 'down' },
    { deskY: 276, sitDir: 'up' },
    { deskY: 546, sitDir: 'down' },
    { deskY: 608, sitDir: 'up' }
  ];
  let id = 0;
  for (const r of rows) {
    for (const x of cols) {
      list.push(
        buildDeskGeometry({
          id: id++,
          x,
          y: r.deskY,
          sitDir: r.sitDir,
          label: '',
          snap: false
        })
      );
    }
  }
  return list;
}

// Seed default potted plants & cozy woven area rugs (editable in Build Mode)
function createDefaultDecor() {
  return [
    { id: 'rug_welcome', kind: 'rug', variant: 'sage', x: 140, y: 380, w: 120, h: 100 },
    { id: 'rug_nap', kind: 'rug', variant: 'terracotta', x: 600, y: 740, w: 120, h: 100 },
    { id: 'rug_lounge', kind: 'rug', variant: 'teal', x: 1320, y: 220, w: 240, h: 180 },
    { id: 'plant_1', kind: 'plant', variant: 'tall', x: 160, y: 120, w: 28, h: 28 },
    { id: 'plant_2', kind: 'plant', variant: 'round', x: 140, y: 340, w: 28, h: 28 },
    { id: 'plant_3', kind: 'plant', variant: 'round', x: 140, y: 540, w: 28, h: 28 },
    { id: 'plant_4', kind: 'plant', variant: 'tall', x: 640, y: 120, w: 28, h: 28 },
    { id: 'plant_5', kind: 'plant', variant: 'tall', x: 1080, y: 120, w: 28, h: 28 },
    { id: 'plant_6', kind: 'plant', variant: 'round', x: 1080, y: 440, w: 28, h: 28 },
    { id: 'plant_7', kind: 'plant', variant: 'cactus', x: 1540, y: 200, w: 28, h: 28 },
    { id: 'plant_8', kind: 'plant', variant: 'tall', x: 1540, y: 520, w: 28, h: 28 },
    { id: 'plant_9', kind: 'plant', variant: 'round', x: 1540, y: 840, w: 28, h: 28 },
    { id: 'plant_10', kind: 'plant', variant: 'round', x: 340, y: 840, w: 28, h: 28 },
    { id: 'plant_11', kind: 'plant', variant: 'cactus', x: 960, y: 840, w: 28, h: 28 }
  ];
}

function sanitizeDecorItem(raw, fallbackId) {
  if (!raw || typeof raw !== 'object') return null;
  const kind =
    raw.kind === 'rug'
      ? 'rug'
      : raw.kind === 'plant'
        ? 'plant'
        : raw.kind === 'furniture'
          ? 'furniture'
          : null;
  if (!kind) return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : fallbackId || `${kind}_${crypto.randomBytes(4).toString('hex')}`;

  if (kind === 'plant') {
    const variant = VALID_PLANT_VARIANTS.has(raw.variant) ? raw.variant : 'tall';
    const x = Math.max(40, Math.min(WORLD_W - 40, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
    const y = Math.max(104, Math.min(WORLD_H - 40, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
    return { id, kind: 'plant', variant, x, y, w: 28, h: 28 };
  }

  if (kind === 'furniture') {
    const variant = typeof raw.variant === 'string' ? raw.variant.trim() : '';
    const spec = FURNITURE_SPECS[variant];
    if (!spec) return null;
    const w = spec.w;
    const h = spec.h;
    const x = Math.max(30, Math.min(WORLD_W - 30 - w, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
    const y = Math.max(96, Math.min(WORLD_H - 30 - h, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
    const placedBy =
      typeof raw.placedBy === 'string' && raw.placedBy.trim()
        ? raw.placedBy.trim().slice(0, 20)
        : undefined;
    const out = { id, kind: 'furniture', variant, x, y, w, h };
    if (placedBy) out.placedBy = placedBy;
    return out;
  }

  const variant = VALID_RUG_VARIANTS.has(raw.variant) ? raw.variant : 'sage';
  const w = Math.max(80, Math.min(360, snapToGrid(Number.isFinite(raw.w) ? raw.w : 120)));
  const h = Math.max(60, Math.min(260, snapToGrid(Number.isFinite(raw.h) ? raw.h : 100)));
  const x = Math.max(30, Math.min(WORLD_W - 30 - w, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
  const y = Math.max(100, Math.min(WORLD_H - 30 - h, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
  return { id, kind: 'rug', variant, x, y, w, h };
}

function sanitizeNoteItem(raw, fallbackId) {
  if (!raw || typeof raw !== 'object') return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : fallbackId || `note_${crypto.randomBytes(4).toString('hex')}`;
  const text = sanitizeNoteText(raw.text);
  const style = VALID_NOTE_STYLES.has(raw.style) ? raw.style : 'dark';
  const x = Math.max(80, Math.min(WORLD_W - 80, Math.round(Number.isFinite(raw.x) ? raw.x : 660)));
  const y = Math.max(104, Math.min(WORLD_H - 40, Math.round(Number.isFinite(raw.y) ? raw.y : 440)));
  return { id, text, x, y, style };
}

let DESKS = createDefaultDesks();

// Static solid obstacle blocks (walls, glass, non-movable lounge/meeting furniture)
const STATIC_NPC_OBSTACLES = [
  { x: 10, y: 365, w: 114, h: 150 },
  { x: 46, y: 114, w: 78, h: 42 },
  { x: 1155, y: 94, w: 305, h: 62 },
  { x: 1472, y: 94, w: 74, h: 66 },
  { x: 1368, y: 244, w: 150, h: 48 },
  { x: 1380, y: 316, w: 100, h: 46 },
  { x: 1502, y: 302, w: 48, h: 104 },
  { x: 1168, y: 302, w: 66, h: 52 },
  { x: 1110, y: 472, w: 466, h: 16 },
  { x: 1110, y: 472, w: 14, h: 142 },
  { x: 1110, y: 734, w: 14, h: 142 },
  { x: 1248, y: 618, w: 214, h: 118 },
  { x: 82, y: 632, w: 136, h: 82 },
  { x: 34, y: 746, w: 44, h: 92 },
  { x: 94, y: 804, w: 60, h: 54 }
];

let NPC_OBSTACLES = [];

function rebuildDynamicObstacles(desksList = DESKS, decorList = []) {
  const next = STATIC_NPC_OBSTACLES.map((o) => ({ ...o }));
  for (const d of desksList || []) {
    next.push({ x: d.x, y: d.y, w: d.w, h: d.h });
  }
  for (const item of decorList || []) {
    if (!item) continue;
    if (item.kind === 'plant') {
      next.push({ x: item.x - 11, y: item.y - 10, w: 22, h: 20 });
    } else if (item.kind === 'furniture') {
      const spec = FURNITURE_SPECS[item.variant];
      if (spec && spec.collides) {
        const cw = spec.colliderW || spec.w;
        const ch = spec.colliderH || spec.h;
        const cx = spec.colliderW ? item.x + Math.round((spec.w - cw) / 2) : item.x;
        const cy = spec.colliderH ? item.y + (spec.h - ch) : item.y;
        next.push({ x: cx, y: cy, w: cw, h: ch });
      }
    }
  }
  NPC_OBSTACLES = next;
}

rebuildDynamicObstacles(DESKS, createDefaultDecor());

// Detect best local LAN IPv4 address when PUBLIC_URL is not provided
function detectLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      let score = 0;
      const lower = name.toLowerCase();
      // Prefer typical private LAN subnets
      if (addr.address.startsWith('192.168.')) score += 50;
      else if (addr.address.startsWith('10.')) score += 40;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(addr.address)) score += 30;
      else score += 10;

      // Prefer primary Ethernet / Wi-Fi NICs over virtual adapters
      if (/^(en0|eth0|wlan0|wi-fi|wifi|ethernet)/.test(lower)) score += 25;
      if (/(docker|veth|br-|utun|tun|tap|lo|vmnet|vbox|tailscale|wg)/.test(lower)) score -= 40;

      candidates.push({ address: addr.address, name, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.length > 0 ? candidates[0].address : 'localhost';
}

function getBaseUrl() {
  if (process.env.PUBLIC_URL && process.env.PUBLIC_URL.trim()) {
    return process.env.PUBLIC_URL.trim().replace(/\/+$/, '').replace(/\/play$/i, '');
  }
  const ip = detectLanIp();
  return `http://${ip}:${PORT}`;
}

const BASE_URL = getBaseUrl();
const JOIN_URL = `${BASE_URL}/play`;

// ---- Crypto & Auth Primitives (Node built-in crypto only) ----
function hashSecret(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(plain, stored) {
  if (typeof plain !== 'string' || typeof stored !== 'string') return false;
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== 64 || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }
  try {
    const derivedBuf = crypto.scryptSync(plain, salt, 32);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function isValidHashFormat(val) {
  return typeof val === 'string' && /^[0-9a-f]{16,64}:[0-9a-f]{64}$/i.test(val);
}

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const u = raw.trim().toLowerCase();
  return /^[a-z0-9_-]{2,20}$/.test(u) ? u : null;
}

function validateAdminPin(raw) {
  return typeof raw === 'string' && /^\d{4,6}$/.test(raw.trim()) ? raw.trim() : null;
}

function sanitizeOfficeName(raw) {
  if (typeof raw !== 'string') return 'Office Pixel World';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 48);
  return cleaned || 'Office Pixel World';
}

// ---- Built-In SQLite Database Layer (node:sqlite -> ./data/office.db) ----
let sqlite = null;
let officeMeta = null; // cached { name, adminPinHash, sessionSecret, createdAt, updatedAt }
const dirtyPositions = new Set(); // usernames with pending batched position writes
let positionFlushTimer = null;

function isDbInitialized() {
  return Boolean(sqlite && officeMeta);
}

function removeSqliteSidecars(filePath) {
  for (const suffix of ['-wal', '-shm', '-journal']) {
    try {
      fs.unlinkSync(`${filePath}${suffix}`);
    } catch {}
  }
}

function configureSqlitePragmas(conn) {
  conn.exec('PRAGMA journal_mode = WAL;');
  conn.exec('PRAGMA foreign_keys = ON;');
  conn.exec('PRAGMA busy_timeout = 5000;');
}

function createSchema(conn) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS office_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS office_layout (
      key TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      avatar_json TEXT NOT NULL,
      x REAL,
      y REAL,
      dir TEXT,
      state TEXT,
      desk_id INTEGER DEFAULT -1,
      coins INTEGER NOT NULL DEFAULT 200,
      in_office INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
      item_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      equipped INTEGER NOT NULL DEFAULT 0,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      acquired_at INTEGER NOT NULL,
      UNIQUE(username, item_id)
    );

    CREATE TABLE IF NOT EXISTS coin_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      ref_id TEXT,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_coin_ledger_user_time
      ON coin_ledger(username, created_at DESC);
  `);
}

function runInTransaction(conn, fn) {
  conn.exec('BEGIN IMMEDIATE');
  try {
    const res = fn();
    if (res && res.ok === false) {
      conn.exec('ROLLBACK');
      return res;
    }
    conn.exec('COMMIT');
    return res;
  } catch (err) {
    try {
      conn.exec('ROLLBACK');
    } catch {}
    throw err;
  }
}

function setMetaValue(conn, key, value) {
  conn
    .prepare('INSERT INTO office_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function touchOfficeUpdatedAt(conn = sqlite, ts = Date.now()) {
  if (!conn) return;
  setMetaValue(conn, 'updatedAt', ts);
  if (conn === sqlite && officeMeta) {
    officeMeta.updatedAt = ts;
  }
}

function readOfficeMeta(conn) {
  const rows = conn.prepare('SELECT key, value FROM office_meta').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  if (!isValidHashFormat(map.adminPinHash)) return null;
  const now = Date.now();
  let sessionSecret = map.sessionSecret;
  if (typeof sessionSecret !== 'string' || sessionSecret.length < 32) {
    sessionSecret = crypto.randomBytes(32).toString('hex');
    setMetaValue(conn, 'sessionSecret', sessionSecret);
  }
  return {
    schemaVersion: parseInt(map.schemaVersion, 10) || 2,
    name: sanitizeOfficeName(map.officeName),
    adminPinHash: map.adminPinHash,
    sessionSecret,
    createdAt: parseInt(map.createdAt, 10) || now,
    updatedAt: parseInt(map.updatedAt, 10) || now
  };
}

function closeSqliteSafely() {
  if (positionFlushTimer) {
    clearTimeout(positionFlushTimer);
    positionFlushTimer = null;
  }
  dirtyPositions.clear();
  if (sqlite) {
    try {
      sqlite.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch {}
    try {
      sqlite.close();
    } catch {}
    sqlite = null;
  }
  officeMeta = null;
}

function getRegisteredUserCount() {
  if (!isDbInitialized()) return 0;
  const row = sqlite.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  return row ? Number(row.cnt) : 0;
}

function getUserInventory(username) {
  if (!isDbInitialized()) return [];
  const rows = sqlite
    .prepare(
      'SELECT item_id, item_type, equipped, metadata_json, acquired_at FROM user_inventory WHERE username = ? ORDER BY acquired_at ASC, id ASC'
    )
    .all(username);
  return rows.map((r) => {
    let metadata = {};
    try {
      metadata = JSON.parse(r.metadata_json || '{}');
    } catch {}
    return {
      itemId: r.item_id,
      itemType: r.item_type,
      equipped: Boolean(r.equipped),
      metadata,
      acquiredAt: Number(r.acquired_at)
    };
  });
}

function getOwnedItemIdSet(username) {
  if (!isDbInitialized() || !username) return new Set();
  const rows = sqlite.prepare('SELECT item_id FROM user_inventory WHERE username = ?').all(username);
  return new Set(rows.map((r) => r.item_id));
}

function isAvatarChoiceAllowed(itemType, value, ownedItemIds = null) {
  if (typeof value !== 'string') return false;
  if (itemType === 'outfit') {
    if (FREE_OUTFIT_STYLES.has(value)) return true;
  } else if (itemType === 'accessory') {
    if (FREE_ACCESSORIES.has(value)) return true;
  } else if (itemType === 'trail') {
    if (FREE_TRAILS.has(value)) return true;
  } else {
    return false;
  }
  const shopItem = SHOP_BY_TYPE_VALUE.get(`${itemType}:${value}`);
  return Boolean(shopItem && ownedItemIds && ownedItemIds.has(shopItem.id));
}

function findDeskById(deskId, desksList = DESKS) {
  if (!Number.isInteger(deskId) || deskId < 0 || !Array.isArray(desksList)) return null;
  for (let i = 0; i < desksList.length; i++) {
    if (desksList[i].id === deskId) return desksList[i];
  }
  return null;
}

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hasCheckedInToday(username, dateKey = getLocalDateKey()) {
  if (!isDbInitialized() || !username) return false;
  const row = sqlite
    .prepare("SELECT id FROM coin_ledger WHERE username = ? AND reason = 'daily_checkin' AND ref_id = ? LIMIT 1")
    .get(username, dateKey);
  return Boolean(row);
}

function rowToUserRecord(row) {
  if (!row) return null;
  let parsedAvatar = {};
  try {
    parsedAvatar = JSON.parse(row.avatar_json || '{}');
  } catch {}
  const inventory = getUserInventory(row.username);
  const ownedSet = new Set(inventory.map((i) => i.itemId));
  const position =
    row.x !== null && row.y !== null && Number.isFinite(row.x) && Number.isFinite(row.y)
      ? {
          x: Number(row.x),
          y: Number(row.y),
          dir: VALID_DIRS.has(row.dir) ? row.dir : 'down',
          state: VALID_STATES.has(row.state) ? (row.state === 'walk' ? 'idle' : row.state) : 'idle',
          deskId: Number.isInteger(row.desk_id) ? row.desk_id : -1
        }
      : null;

  return {
    username: row.username,
    passwordHash: row.password_hash,
    avatar: sanitizeAvatar(parsedAvatar, row.username, ownedSet),
    position,
    coins: Number(row.coins),
    inventory,
    inOffice: Boolean(row.in_office),
    createdAt: Number(row.created_at),
    lastSeenAt: Number(row.last_seen_at)
  };
}

function getUserByUsername(username) {
  if (!isDbInitialized() || !username) return null;
  const row = sqlite.prepare('SELECT * FROM users WHERE username = ?').get(username);
  return rowToUserRecord(row);
}

function createSessionToken(username) {
  if (!isDbInitialized() || !officeMeta.sessionSecret) return null;
  const payloadStr = JSON.stringify({ u: username, iat: Date.now() });
  const payloadB64 = Buffer.from(payloadStr, 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', officeMeta.sessionSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifySessionToken(token) {
  if (!isDbInitialized() || !officeMeta.sessionSecret || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null;
  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', officeMeta.sessionSecret)
      .update(payloadB64)
      .digest();
    const providedSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || typeof payload.u !== 'string') return null;
    return getUserByUsername(payload.u);
  } catch {
    return null;
  }
}

function extractBearerToken(req) {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string') return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function extractAdminPin(req) {
  const headerPin = req.headers['x-admin-pin'];
  if (typeof headerPin === 'string' && headerPin.trim()) return headerPin.trim();
  if (req.body && !Buffer.isBuffer(req.body) && typeof req.body.adminPin === 'string' && req.body.adminPin.trim()) {
    return req.body.adminPin.trim();
  }
  return '';
}

function getActiveLayout() {
  if (!isDbInitialized()) {
    return { desks: DESKS, decor: createDefaultDecor(), notes: [] };
  }
  const rows = sqlite.prepare('SELECT key, data_json FROM office_layout').all();
  const map = {};
  for (const r of rows) {
    try {
      map[r.key] = JSON.parse(r.data_json);
    } catch {}
  }
  return {
    desks: Array.isArray(map.desks) ? map.desks : DESKS,
    decor: Array.isArray(map.decor) ? map.decor : createDefaultDecor(),
    notes: Array.isArray(map.notes) ? map.notes : []
  };
}

function sanitizeAvatar(raw, fallbackName = 'Coworker', ownedItemIds = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback =
    typeof fallbackName === 'string' && fallbackName.trim()
      ? fallbackName.trim().charAt(0).toUpperCase() + fallbackName.trim().slice(1, 18)
      : 'Coworker';
  const name =
    typeof src.name === 'string' && src.name.replace(/[\r\n\t]/g, ' ').trim()
      ? src.name.replace(/[\r\n\t]/g, ' ').trim().slice(0, 18)
      : fallback;
  const outfitStyle = isAvatarChoiceAllowed('outfit', src.outfitStyle, ownedItemIds)
    ? src.outfitStyle
    : 'tee';
  const accessory = isAvatarChoiceAllowed('accessory', src.accessory, ownedItemIds)
    ? src.accessory
    : 'none';
  const trail = isAvatarChoiceAllowed('trail', src.trail, ownedItemIds)
    ? src.trail
    : 'none';
  return {
    name,
    hairStyle: VALID_HAIR_STYLES.has(src.hairStyle) ? src.hairStyle : 'short',
    hairColor: sanitizeColor(src.hairColor, '#2b1d14'),
    shirtColor: sanitizeColor(src.shirtColor, '#3b7dd8'),
    skinColor: sanitizeColor(src.skinColor, '#f4c7a1'),
    outfitStyle,
    accessory,
    trail
  };
}

function sanitizePosition(raw, desksList = DESKS) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null;
  const x = Math.max(40, Math.min(WORLD_W - 40, Math.round(raw.x * 10) / 10));
  const y = Math.max(100, Math.min(WORLD_H - 40, Math.round(raw.y * 10) / 10));
  const dir = VALID_DIRS.has(raw.dir) ? raw.dir : 'down';
  let state = VALID_STATES.has(raw.state) ? raw.state : 'idle';
  if (state === 'walk') state = 'idle';
  let deskId = Number.isInteger(raw.deskId) && findDeskById(raw.deskId, desksList) ? raw.deskId : -1;
  if (state !== 'working') deskId = -1;
  if (state === 'working' && deskId < 0) state = 'idle';
  return { x, y, dir, state, deskId };
}

function publicUserProfile(user) {
  return {
    username: user.username,
    avatar: { ...user.avatar },
    position: user.position ? { ...user.position } : null,
    coins: user.coins,
    inventory: Array.isArray(user.inventory) ? [...user.inventory] : [],
    inOffice: !!user.inOffice,
    createdAt: user.createdAt,
    lastSeenAt: user.lastSeenAt
  };
}

// Validate & normalize JSON backups (supports both schemaVersion 2 and legacy schemaVersion 1)
function validateAndNormalizeJsonBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Backup file must be a JSON object.' };
  }
  if (raw.schemaVersion !== 1 && raw.schemaVersion !== 2) {
    return { ok: false, error: `Unsupported schemaVersion: ${String(raw.schemaVersion)} (expected 1 or 2).` };
  }
  if (!raw.office || typeof raw.office !== 'object') {
    return { ok: false, error: 'Missing "office" metadata section.' };
  }
  if (!isValidHashFormat(raw.office.adminPinHash)) {
    return { ok: false, error: 'Invalid or missing "office.adminPinHash".' };
  }
  if (!raw.layout || typeof raw.layout !== 'object') {
    return { ok: false, error: 'Missing "layout" section.' };
  }
  if (!raw.users || typeof raw.users !== 'object' || Array.isArray(raw.users)) {
    return { ok: false, error: 'Missing or invalid "users" object.' };
  }

  const now = Date.now();
  let normalizedDesks = createDefaultDesks();
  if (Array.isArray(raw.layout.desks)) {
    const parsedDesks = [];
    for (let i = 0; i < Math.min(raw.layout.desks.length, MAX_DESKS); i++) {
      const d = raw.layout.desks[i];
      if (
        !d ||
        typeof d !== 'object' ||
        !Number.isFinite(d.x) ||
        !Number.isFinite(d.y) ||
        !Number.isFinite(d.w) ||
        !Number.isFinite(d.h) ||
        !Number.isFinite(d.chairX) ||
        !Number.isFinite(d.chairY)
      ) {
        return { ok: false, error: `Invalid desk entry at layout.desks[${i}].` };
      }
      const deskId = Number.isInteger(d.id) && d.id >= 0 ? d.id : i;
      parsedDesks.push({
        id: deskId,
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h,
        centerX: Number.isFinite(d.centerX) ? d.centerX : d.x + d.w / 2,
        centerY: Number.isFinite(d.centerY) ? d.centerY : d.y + d.h / 2,
        chairX: d.chairX,
        chairY: d.chairY,
        sitDir: VALID_DIRS.has(d.sitDir) ? d.sitDir : 'down',
        label: sanitizeDeskLabel(d.label),
        mugColor: sanitizeColor(d.mugColor, DESK_MUG_PALETTE[(deskId + 1) % DESK_MUG_PALETTE.length]),
        hasPlant: d.hasPlant !== undefined ? Boolean(d.hasPlant) : (deskId + 1) % 3 === 0
      });
    }
    normalizedDesks = parsedDesks;
  }

  const normalizedDecor = [];
  if (Array.isArray(raw.layout.decor)) {
    for (let i = 0; i < Math.min(raw.layout.decor.length, MAX_DECOR); i++) {
      const clean = sanitizeDecorItem(raw.layout.decor[i], `decor_${i}`);
      if (clean) normalizedDecor.push(clean);
    }
  } else {
    normalizedDecor.push(...createDefaultDecor());
  }

  const normalizedNotes = [];
  if (Array.isArray(raw.layout.notes)) {
    for (let i = 0; i < Math.min(raw.layout.notes.length, MAX_NOTES); i++) {
      const clean = sanitizeNoteItem(raw.layout.notes[i], `note_${i}`);
      if (clean) normalizedNotes.push(clean);
    }
  }

  const normalizedUsers = {};
  const normalizedInventory = [];
  for (const [key, u] of Object.entries(raw.users)) {
    if (!u || typeof u !== 'object') {
      return { ok: false, error: `Invalid user record for "${key}".` };
    }
    const uname = normalizeUsername(u.username || key);
    if (!uname) {
      return { ok: false, error: `Invalid username "${key}" in backup.` };
    }
    if (!isValidHashFormat(u.passwordHash)) {
      return { ok: false, error: `Invalid passwordHash for user "${uname}".` };
    }
    const coins = Number.isInteger(u.coins) && u.coins >= 0 ? u.coins : STARTER_COINS;
    const createdAt = Number.isFinite(u.createdAt) ? u.createdAt : now;
    const lastSeenAt = Number.isFinite(u.lastSeenAt) ? u.lastSeenAt : now;

    // Parse user inventory first so sanitizeAvatar preserves owned shop outfits/accessories/trails
    const ownedItemIds = new Set();
    if (Array.isArray(u.inventory)) {
      for (const item of u.inventory.slice(0, 200)) {
        let itemId = null;
        let itemType = 'misc';
        let equipped = 0;
        let metadata = {};
        let acquiredAt = createdAt;
        if (typeof item === 'string' && item.trim()) {
          itemId = item.trim().slice(0, 64);
        } else if (item && typeof item === 'object' && typeof (item.itemId || item.item_id) === 'string') {
          itemId = String(item.itemId || item.item_id).trim().slice(0, 64);
          itemType = String(item.itemType || item.item_type || 'misc').trim().slice(0, 40) || 'misc';
          equipped = item.equipped ? 1 : 0;
          metadata = item.metadata && typeof item.metadata === 'object' ? item.metadata : {};
          acquiredAt = Number.isFinite(item.acquiredAt || item.acquired_at)
            ? Number(item.acquiredAt || item.acquired_at)
            : createdAt;
        }
        if (itemId && !ownedItemIds.has(itemId)) {
          ownedItemIds.add(itemId);
          normalizedInventory.push({
            username: uname,
            itemId,
            itemType,
            equipped,
            metadata,
            acquiredAt
          });
        }
      }
    }

    normalizedUsers[uname] = {
      username: uname,
      passwordHash: u.passwordHash,
      avatar: sanitizeAvatar(u.avatar, uname, ownedItemIds),
      position: sanitizePosition(u.position, normalizedDesks),
      coins,
      inOffice: u.inOffice === undefined ? !!u.position : !!u.inOffice,
      createdAt,
      lastSeenAt
    };
  }

  // Normalize coin ledger (or synthesize starter_bonus entries for v1 backups without a ledger)
  const normalizedLedger = [];
  if (Array.isArray(raw.coinLedger)) {
    for (const entry of raw.coinLedger) {
      if (!entry || typeof entry !== 'object') continue;
      const uname = normalizeUsername(entry.username);
      if (!uname || !normalizedUsers[uname]) continue;
      if (!Number.isInteger(entry.delta) || !Number.isInteger(entry.balanceAfter ?? entry.balance_after)) continue;
      normalizedLedger.push({
        username: uname,
        delta: entry.delta,
        balanceAfter: entry.balanceAfter ?? entry.balance_after,
        reason: String(entry.reason || 'adjustment').slice(0, 64),
        refId: entry.refId != null ? String(entry.refId).slice(0, 80) : entry.ref_id != null ? String(entry.ref_id).slice(0, 80) : null,
        metadata: entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {},
        createdAt: Number.isFinite(entry.createdAt || entry.created_at)
          ? Number(entry.createdAt || entry.created_at)
          : now
      });
    }
  } else {
    for (const u of Object.values(normalizedUsers)) {
      normalizedLedger.push({
        username: u.username,
        delta: u.coins,
        balanceAfter: u.coins,
        reason: 'starter_bonus',
        refId: 'migrated_v1',
        metadata: { migratedFromSchema: raw.schemaVersion },
        createdAt: u.createdAt
      });
    }
  }

  return {
    ok: true,
    data: {
      schemaVersion: 2,
      office: {
        name: sanitizeOfficeName(raw.office.name),
        adminPinHash: raw.office.adminPinHash,
        sessionSecret:
          typeof raw.office.sessionSecret === 'string' && raw.office.sessionSecret.length >= 32
            ? raw.office.sessionSecret
            : crypto.randomBytes(32).toString('hex'),
        createdAt: Number.isFinite(raw.office.createdAt) ? raw.office.createdAt : now,
        updatedAt: Number.isFinite(raw.office.updatedAt) ? raw.office.updatedAt : now
      },
      layout: {
        desks: normalizedDesks,
        decor: normalizedDecor,
        notes: normalizedNotes
      },
      users: normalizedUsers,
      inventory: normalizedInventory,
      coinLedger: normalizedLedger
    }
  };
}

function writeNormalizedDataIntoSqlite(conn, normalized) {
  const now = Date.now();
  runInTransaction(conn, () => {
    conn.exec('DELETE FROM coin_ledger;');
    conn.exec('DELETE FROM user_inventory;');
    conn.exec('DELETE FROM users;');
    conn.exec('DELETE FROM office_layout;');
    conn.exec('DELETE FROM office_meta;');

    setMetaValue(conn, 'schemaVersion', '2');
    setMetaValue(conn, 'officeName', normalized.office.name);
    setMetaValue(conn, 'adminPinHash', normalized.office.adminPinHash);
    setMetaValue(conn, 'sessionSecret', normalized.office.sessionSecret);
    setMetaValue(conn, 'createdAt', normalized.office.createdAt);
    setMetaValue(conn, 'updatedAt', normalized.office.updatedAt || now);
    setMetaValue(conn, 'decorSeeded', '1');

    const insLayout = conn.prepare(
      'INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?)'
    );
    insLayout.run('desks', JSON.stringify(normalized.layout.desks), now);
    insLayout.run('decor', JSON.stringify(normalized.layout.decor), now);
    insLayout.run('notes', JSON.stringify(normalized.layout.notes), now);

    const insUser = conn.prepare(`
      INSERT INTO users (
        username, password_hash, avatar_json,
        x, y, dir, state, desk_id,
        coins, in_office, created_at, last_seen_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of Object.values(normalized.users)) {
      const p = u.position;
      insUser.run(
        u.username,
        u.passwordHash,
        JSON.stringify(u.avatar),
        p ? p.x : null,
        p ? p.y : null,
        p ? p.dir : null,
        p ? p.state : null,
        p ? p.deskId : -1,
        u.coins,
        u.inOffice ? 1 : 0,
        u.createdAt,
        u.lastSeenAt
      );
    }

    const insInv = conn.prepare(`
      INSERT INTO user_inventory (username, item_id, item_type, equipped, metadata_json, acquired_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const item of normalized.inventory) {
      insInv.run(
        item.username,
        item.itemId,
        item.itemType,
        item.equipped ? 1 : 0,
        JSON.stringify(item.metadata || {}),
        item.acquiredAt
      );
    }

    const insLedger = conn.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const entry of normalized.coinLedger) {
      insLedger.run(
        entry.username,
        entry.delta,
        entry.balanceAfter,
        entry.reason,
        entry.refId,
        JSON.stringify(entry.metadata || {}),
        entry.createdAt
      );
    }
  });
}

function buildJsonBackupSnapshot() {
  const layout = getActiveLayout();
  const userRows = sqlite.prepare('SELECT * FROM users ORDER BY created_at ASC').all();
  const usersObj = {};
  for (const row of userRows) {
    const u = rowToUserRecord(row);
    usersObj[u.username] = {
      username: u.username,
      passwordHash: u.passwordHash,
      avatar: u.avatar,
      position: u.position,
      coins: u.coins,
      inventory: u.inventory,
      inOffice: u.inOffice,
      createdAt: u.createdAt,
      lastSeenAt: u.lastSeenAt
    };
  }
  const ledgerRows = sqlite
    .prepare(
      'SELECT id, username, delta, balance_after, reason, ref_id, metadata_json, created_at FROM coin_ledger ORDER BY id ASC'
    )
    .all();

  return {
    schemaVersion: 2,
    office: {
      name: officeMeta.name,
      adminPinHash: officeMeta.adminPinHash,
      sessionSecret: officeMeta.sessionSecret,
      createdAt: officeMeta.createdAt,
      updatedAt: officeMeta.updatedAt
    },
    layout,
    users: usersObj,
    coinLedger: ledgerRows.map((r) => {
      let metadata = {};
      try {
        metadata = JSON.parse(r.metadata_json || '{}');
      } catch {}
      return {
        id: Number(r.id),
        username: r.username,
        delta: Number(r.delta),
        balanceAfter: Number(r.balance_after),
        reason: r.reason,
        refId: r.ref_id,
        metadata,
        createdAt: Number(r.created_at)
      };
    })
  };
}

function validateTempSqliteFile(tmpPath) {
  let tempDb = null;
  try {
    tempDb = new DatabaseSync(tmpPath);
    const qc = tempDb.prepare('PRAGMA quick_check').get();
    if (!qc || qc.quick_check !== 'ok') {
      return { ok: false, error: 'SQLite integrity check failed.' };
    }

    const tables = new Set(
      tempDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((r) => r.name)
    );
    for (const reqTable of REQUIRED_TABLES) {
      if (!tables.has(reqTable)) {
        return { ok: false, error: `Uploaded SQLite file is missing required table "${reqTable}".` };
      }
    }

    const meta = readOfficeMeta(tempDb);
    if (!meta) {
      return { ok: false, error: 'Uploaded SQLite file has invalid or missing office_meta/adminPinHash.' };
    }

    // Verify users table & office_layout readability
    tempDb.prepare('SELECT username, password_hash, avatar_json, coins FROM users LIMIT 1').all();
    const desksRow = tempDb.prepare("SELECT data_json FROM office_layout WHERE key = 'desks'").get();
    if (!desksRow) {
      tempDb
        .prepare('INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?)')
        .run('desks', JSON.stringify(createDefaultDesks()), Date.now());
    } else {
      const parsed = JSON.parse(desksRow.data_json);
      if (!Array.isArray(parsed)) {
        return { ok: false, error: 'Uploaded SQLite file has corrupted office_layout desks.' };
      }
    }

    // Collapse WAL into single file cleanly before closing & swapping
    tempDb.exec('PRAGMA journal_mode = DELETE;');
    tempDb.close();
    tempDb = null;
    removeSqliteSidecars(tmpPath);
    return { ok: true };
  } catch (err) {
    if (tempDb) {
      try {
        tempDb.close();
      } catch {}
    }
    removeSqliteSidecars(tmpPath);
    return { ok: false, error: `Invalid SQLite database file: ${err.message}` };
  }
}

function openSqliteAt(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const conn = new DatabaseSync(filePath);
  configureSqlitePragmas(conn);
  createSchema(conn);
  const meta = readOfficeMeta(conn);
  if (!meta) {
    conn.close();
    return false;
  }
  // One-time seed of default movable plants & area rugs for legacy DBs created before Build Mode
  const seededRow = conn.prepare("SELECT value FROM office_meta WHERE key = 'decorSeeded'").get();
  if (!seededRow) {
    const decorRow = conn.prepare("SELECT data_json FROM office_layout WHERE key = 'decor'").get();
    let existingDecor = [];
    try {
      existingDecor = decorRow ? JSON.parse(decorRow.data_json) : [];
    } catch {}
    if (!Array.isArray(existingDecor) || existingDecor.length === 0) {
      const now = Date.now();
      conn
        .prepare('INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at')
        .run('decor', JSON.stringify(createDefaultDecor()), now);
    }
    setMetaValue(conn, 'decorSeeded', '1');
  }
  sqlite = conn;
  officeMeta = meta;
  return true;
}

// Express App & Static Hosting
const app = express();
const publicDir = path.join(__dirname, 'public');

// Support binary SQLite .db uploads on /api/db/import alongside JSON bodies
app.use(
  '/api/db/import',
  express.raw({
    type: ['application/octet-stream', 'application/x-sqlite3', 'application/vnd.sqlite3'],
    limit: '25mb'
  })
);
app.use(express.json({ limit: '25mb' }));
app.use(express.static(publicDir, { index: false }));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'onboarding.html'));
});

app.get('/play', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/tv', (req, res) => {
  res.sendFile(path.join(publicDir, 'tv.html'));
});

app.get('/api/config', (req, res) => {
  res.json({
    joinUrl: JOIN_URL,
    baseUrl: BASE_URL,
    onlineCount: players.size,
    initialized: isDbInitialized(),
    officeName: officeMeta ? officeMeta.name : 'Office Pixel World',
    userCount: getRegisteredUserCount(),
    serverTime: Date.now()
  });
});

// ---- Admin & Portable Database Endpoints (SQLite .db + JSON) ----
app.get('/api/db/status', (req, res) => {
  if (!isDbInitialized()) {
    return res.json({
      initialized: false,
      officeName: null,
      userCount: 0,
      updatedAt: null,
      createdAt: null,
      storageEngine: 'sqlite'
    });
  }
  res.json({
    initialized: true,
    officeName: officeMeta.name,
    userCount: getRegisteredUserCount(),
    updatedAt: officeMeta.updatedAt,
    createdAt: officeMeta.createdAt,
    storageEngine: 'sqlite'
  });
});

app.post('/api/db/init', (req, res) => {
  const { officeName, adminPin } = req.body || {};

  // If already initialized, require existing valid Admin PIN
  if (isDbInitialized()) {
    const existingPin = extractAdminPin(req);
    if (!verifySecret(existingPin, officeMeta.adminPinHash)) {
      return res.status(401).json({ error: 'Office is already initialized. Valid Admin PIN required.' });
    }
  }

  const validPin = validateAdminPin(adminPin);
  if (!validPin) {
    return res.status(400).json({ error: 'Admin PIN must be 4 to 6 numeric digits.' });
  }

  const now = Date.now();
  const normalized = {
    schemaVersion: 2,
    office: {
      name: sanitizeOfficeName(officeName),
      adminPinHash: hashSecret(validPin),
      sessionSecret: crypto.randomBytes(32).toString('hex'),
      createdAt: now,
      updatedAt: now
    },
    layout: {
      desks: createDefaultDesks(),
      decor: createDefaultDecor(),
      notes: []
    },
    users: {},
    inventory: [],
    coinLedger: []
  };

  try {
    closeSqliteSafely();
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    removeSqliteSidecars(DB_PATH);
    try {
      fs.unlinkSync(DB_PATH);
    } catch {}

    const conn = new DatabaseSync(DB_PATH);
    configureSqlitePragmas(conn);
    createSchema(conn);
    writeNormalizedDataIntoSqlite(conn, normalized);
    sqlite = conn;
    officeMeta = readOfficeMeta(conn);
    hydrateWorldFromDb(true);
  } catch (err) {
    console.error('[DB] SQLite init failed:', err);
    return res.status(500).json({ error: 'Failed to initialize SQLite database.' });
  }

  res.status(201).json({
    ok: true,
    initialized: true,
    officeName: officeMeta.name,
    userCount: 0,
    updatedAt: officeMeta.updatedAt
  });
});

app.post('/api/db/verify-pin', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(404).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, officeMeta.adminPinHash)) {
    return res.status(401).json({ error: 'Incorrect Admin PIN.' });
  }
  res.json({
    ok: true,
    officeName: officeMeta.name,
    userCount: getRegisteredUserCount(),
    updatedAt: officeMeta.updatedAt
  });
});

app.get('/api/db/export', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(404).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, officeMeta.adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }

  // Ensure every moving coworker's latest position is persisted before export
  flushDirtyPositions();

  const format = String(req.query.format || 'sqlite').toLowerCase();
  const dateStr = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const snapshot = buildJsonBackupSnapshot();
    const filename = `office-pixel-world-backup-${dateStr}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(JSON.stringify(snapshot, null, 2));
  }

  if (format !== 'sqlite') {
    return res.status(400).json({ error: 'Unsupported export format. Use "sqlite" or "json".' });
  }

  // Compact, WAL-free snapshot via VACUUM INTO (never raw-copy a live WAL DB!)
  const tempExportPath = path.join(
    path.dirname(DB_PATH),
    `.office-export-${Date.now()}-${process.pid}-${crypto.randomBytes(4).toString('hex')}.db`
  );
  try {
    sqlite.prepare('VACUUM INTO ?').run(tempExportPath);
    const bytes = fs.readFileSync(tempExportPath);
    const filename = `office-pixel-world-backup-${dateStr}.db`;
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(bytes.length));
    return res.send(bytes);
  } catch (err) {
    console.error('[DB] SQLite VACUUM INTO export failed:', err);
    return res.status(500).json({ error: 'Failed to export SQLite backup.' });
  } finally {
    try {
      fs.unlinkSync(tempExportPath);
    } catch {}
    removeSqliteSidecars(tempExportPath);
  }
});

app.post('/api/db/import', (req, res) => {
  // Require Admin PIN if DB already exists; allow without PIN during first-time onboarding
  if (isDbInitialized()) {
    const pin = extractAdminPin(req);
    if (!verifySecret(pin, officeMeta.adminPinHash)) {
      return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
    }
  }

  // Detect binary SQLite .db payload (raw Buffer OR JSON { sqliteBase64 })
  let sqliteBuffer = null;
  if (Buffer.isBuffer(req.body)) {
    sqliteBuffer = req.body;
  } else if (req.body && typeof req.body === 'object' && typeof req.body.sqliteBase64 === 'string') {
    try {
      sqliteBuffer = Buffer.from(req.body.sqliteBase64, 'base64');
    } catch {
      return res.status(400).json({ error: 'Invalid base64 SQLite payload.' });
    }
  }

  if (sqliteBuffer) {
    if (sqliteBuffer.length < 100 || !sqliteBuffer.subarray(0, 16).equals(SQLITE_MAGIC)) {
      return res.status(400).json({ error: 'Uploaded file is not a valid SQLite 3 database.' });
    }

    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const tmpPath = `${DB_PATH}.import.${Date.now()}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(tmpPath, sqliteBuffer);
      const check = validateTempSqliteFile(tmpPath);
      if (!check.ok) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {}
        return res.status(400).json({ error: check.error });
      }

      // Close live DB, clean old WAL/SHM, atomically swap in validated DB, reopen & hydrate
      closeSqliteSafely();
      removeSqliteSidecars(DB_PATH);
      fs.renameSync(tmpPath, DB_PATH);
      if (!openSqliteAt(DB_PATH)) {
        return res.status(500).json({ error: 'Imported database could not be reopened.' });
      }
      hydrateWorldFromDb(true);
    } catch (err) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {}
      removeSqliteSidecars(tmpPath);
      console.error('[DB] SQLite import failed:', err);
      return res.status(500).json({ error: 'Failed to import SQLite database.' });
    }

    return res.json({
      ok: true,
      initialized: true,
      format: 'sqlite',
      officeName: officeMeta.name,
      userCount: getRegisteredUserCount(),
      updatedAt: officeMeta.updatedAt
    });
  }

  // Otherwise handle JSON backup (supports both schemaVersion 2 & legacy schemaVersion 1)
  const rawPayload =
    req.body && req.body.backup && typeof req.body.backup === 'object' ? req.body.backup : req.body;
  const result = validateAndNormalizeJsonBackup(rawPayload);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  try {
    if (!sqlite) {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      const conn = new DatabaseSync(DB_PATH);
      configureSqlitePragmas(conn);
      createSchema(conn);
      sqlite = conn;
    }
    writeNormalizedDataIntoSqlite(sqlite, result.data);
    officeMeta = readOfficeMeta(sqlite);
    hydrateWorldFromDb(true);
  } catch (err) {
    console.error('[DB] JSON import into SQLite failed:', err);
    return res.status(500).json({ error: 'Failed to import JSON backup into SQLite.' });
  }

  return res.json({
    ok: true,
    initialized: true,
    format: 'json',
    officeName: officeMeta.name,
    userCount: getRegisteredUserCount(),
    updatedAt: officeMeta.updatedAt
  });
});

// ---- Coworker Account Auth & Coins Ledger Endpoints ----
app.post('/api/auth/register', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({
      error: 'Office database is not initialized yet. Ask the TV host to set up the office first.'
    });
  }

  const { username: rawUser, password, avatar: rawAvatar } = req.body || {};
  const username = normalizeUsername(rawUser);
  if (!username) {
    return res.status(400).json({
      error: 'Username must be 2–20 characters using only letters, numbers, "-" or "_".'
    });
  }
  if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be at least 4 characters long.' });
  }

  const avatar = sanitizeAvatar(rawAvatar, username);
  const passwordHash = hashSecret(password);
  const now = Date.now();

  try {
    // Strictly server-authoritative starter coins (100) + coin_ledger starter_bonus entry
    const outcome = runInTransaction(sqlite, () => {
      const exists = sqlite.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
      if (exists) {
        return { ok: false, status: 409, error: `Username "${username}" is already registered.` };
      }
      sqlite
        .prepare(`
          INSERT INTO users (
            username, password_hash, avatar_json,
            x, y, dir, state, desk_id,
            coins, in_office, created_at, last_seen_at
          ) VALUES (?, ?, ?, NULL, NULL, NULL, NULL, -1, ?, 0, ?, ?)
        `)
        .run(username, passwordHash, JSON.stringify(avatar), STARTER_COINS, now, now);

      sqlite
        .prepare(`
          INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .run(username, STARTER_COINS, STARTER_COINS, 'starter_bonus', null, '{}', now);

      touchOfficeUpdatedAt(sqlite, now);
      return { ok: true };
    });

    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }
  } catch (err) {
    console.error('[DB] Register failed:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }

  const user = getUserByUsername(username);
  const token = createSessionToken(username);
  res.status(201).json({
    token,
    user: publicUserProfile(user),
    officeName: officeMeta.name
  });
});

app.post('/api/auth/login', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({
      error: 'Office database is not initialized yet. Ask the TV host to set up the office first.'
    });
  }

  const { username: rawUser, password } = req.body || {};
  const username = normalizeUsername(rawUser);
  if (!username || typeof password !== 'string') {
    return res.status(400).json({ error: 'Please enter a valid username and password.' });
  }

  const user = getUserByUsername(username);
  if (!user || !verifySecret(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const now = Date.now();
  sqlite.prepare('UPDATE users SET last_seen_at = ? WHERE username = ?').run(now, username);
  user.lastSeenAt = now;

  const token = createSessionToken(username);
  res.json({
    token,
    user: publicUserProfile(user),
    officeName: officeMeta.name
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in.' });
  }

  res.json({
    user: publicUserProfile(user),
    officeName: officeMeta.name,
    layout: getActiveLayout()
  });
});

app.patch('/api/auth/avatar', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const ownedSet = getOwnedItemIdSet(user.username);
  const newAvatar = sanitizeAvatar(req.body && req.body.avatar ? req.body.avatar : req.body, user.username, ownedSet);
  const now = Date.now();

  runInTransaction(sqlite, () => {
    sqlite
      .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
      .run(JSON.stringify(newAvatar), now, user.username);
    syncInventoryEquippedFlags(sqlite, user.username, newAvatar);
    touchOfficeUpdatedAt(sqlite, now);
  });

  const live = players.get(user.username);
  if (live) {
    live.name = newAvatar.name;
    live.hairStyle = newAvatar.hairStyle;
    live.hairColor = newAvatar.hairColor;
    live.shirtColor = newAvatar.shirtColor;
    live.skinColor = newAvatar.skinColor;
    live.outfitStyle = newAvatar.outfitStyle;
    live.accessory = newAvatar.accessory;
    live.trail = newAvatar.trail;
  }

  notifyAccountUpdate(user.username);
  res.json({ user: publicUserProfile(getUserByUsername(user.username)) });
});

app.get('/api/coins/ledger', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const rawLimit = parseInt(req.query.limit, 10);
  const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(100, rawLimit)) : 30;
  const transactions = getRecentCoinLedger(user.username, limit);

  res.json({
    coins: user.coins,
    transactions
  });
});

app.post('/api/coins/checkin', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const todayKey = getLocalDateKey();
  const now = Date.now();
  const result = runInTransaction(sqlite, () => {
    const userRow = sqlite.prepare('SELECT coins FROM users WHERE username = ?').get(user.username);
    if (!userRow) return { ok: false, status: 404, error: 'User not found.' };

    const existing = sqlite
      .prepare("SELECT id FROM coin_ledger WHERE username = ? AND reason = 'daily_checkin' AND ref_id = ? LIMIT 1")
      .get(user.username, todayKey);
    if (existing) {
      return {
        ok: true,
        claimed: false,
        alreadyClaimed: true,
        coins: Number(userRow.coins),
        reward: DAILY_CHECKIN_REWARD,
        date: todayKey
      };
    }

    const nextBalance = Number(userRow.coins) + DAILY_CHECKIN_REWARD;
    sqlite.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, user.username);
    sqlite
      .prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, 'daily_checkin', ?, '{}', ?)
      `)
      .run(user.username, DAILY_CHECKIN_REWARD, nextBalance, todayKey, now);
    touchOfficeUpdatedAt(sqlite, now);
    return {
      ok: true,
      claimed: true,
      alreadyClaimed: false,
      coins: nextBalance,
      reward: DAILY_CHECKIN_REWARD,
      date: todayKey
    };
  });

  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  if (result.claimed) {
    notifyAccountUpdate(user.username);
  }
  res.json(result);
});

app.get('/api/shop/catalog', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const ownedSet = new Set((user.inventory || []).map((i) => i.itemId));
  const items = SHOP_CATALOG.map((item) => {
    const equipped =
      (item.itemType === 'outfit' && user.avatar.outfitStyle === item.value) ||
      (item.itemType === 'accessory' && user.avatar.accessory === item.value) ||
      (item.itemType === 'trail' && user.avatar.trail === item.value);
    return {
      ...item,
      owned: ownedSet.has(item.id),
      equipped
    };
  });

  res.json({
    coins: user.coins,
    checkedInToday: hasCheckedInToday(user.username),
    dailyReward: DAILY_CHECKIN_REWARD,
    avatar: user.avatar,
    items,
    ledger: getRecentCoinLedger(user.username, 30)
  });
});

app.post('/api/shop/buy', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const itemId = req.body && typeof req.body.itemId === 'string' ? req.body.itemId.trim() : '';
  const catalogItem = SHOP_BY_ID.get(itemId);
  if (!catalogItem) {
    return res.status(404).json({ error: 'Unknown shop item.' });
  }

  const purchase = purchaseInventoryItem(user.username, {
    itemId: catalogItem.id,
    itemType: catalogItem.itemType,
    price: catalogItem.price,
    metadata: { value: catalogItem.value, name: catalogItem.name }
  });

  if (!purchase.ok) {
    const status = purchase.error === 'Item already owned' ? 409 : 400;
    return res.status(status).json({ error: purchase.error });
  }

  res.json({
    ok: true,
    coins: purchase.coins,
    item: { ...catalogItem, owned: true, equipped: false },
    inventory: getUserInventory(user.username)
  });
});

app.post('/api/shop/equip', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const rawType = req.body && typeof req.body.itemType === 'string' ? req.body.itemType.trim() : '';
  const itemType = rawType === 'outfitStyle' ? 'outfit' : rawType;
  const value = req.body && typeof req.body.value === 'string' ? req.body.value.trim() : '';
  if (!['outfit', 'accessory', 'trail'].includes(itemType) || !value) {
    return res.status(400).json({ error: 'itemType (outfit|accessory|trail) and value are required.' });
  }

  const ownedSet = getOwnedItemIdSet(user.username);
  if (!isAvatarChoiceAllowed(itemType, value, ownedSet)) {
    return res.status(403).json({ error: 'You do not own this item yet.' });
  }

  const updatedAvatar = { ...user.avatar };
  if (itemType === 'outfit') updatedAvatar.outfitStyle = value;
  else if (itemType === 'accessory') updatedAvatar.accessory = value;
  else if (itemType === 'trail') updatedAvatar.trail = value;

  const now = Date.now();
  runInTransaction(sqlite, () => {
    sqlite
      .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
      .run(JSON.stringify(updatedAvatar), now, user.username);
    syncInventoryEquippedFlags(sqlite, user.username, updatedAvatar);
    touchOfficeUpdatedAt(sqlite, now);
  });

  const live = players.get(user.username);
  if (live) {
    live.outfitStyle = updatedAvatar.outfitStyle;
    live.accessory = updatedAvatar.accessory;
    live.trail = updatedAvatar.trail;
  }

  notifyAccountUpdate(user.username);
  res.json({
    ok: true,
    avatar: updatedAvatar,
    coins: user.coins,
    inventory: getUserInventory(user.username)
  });
});

app.post('/api/layout/action', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const adminPin = extractAdminPin(req);
  const outcome = applyLayoutAction(user.avatar.name || user.username, body, adminPin, user.username);
  if (!outcome.ok) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  res.json(outcome);
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// ---- World State ----
let nextPlayerSeq = 1;
let nextPlaneSeq = 1;
let nextEventSeq = 1;

const players = new Map(); // id -> player object
const planes = []; // active paper airplanes
const recentEvents = []; // last 8 ticker events
let elevatorOpenUntil = 0;

function pushEvent(kind, text, extra = {}) {
  const evt = {
    id: nextEventSeq++,
    kind,
    text,
    ts: Date.now(),
    ...extra
  };
  recentEvents.unshift(evt);
  if (recentEvents.length > 8) recentEvents.length = 8;
  broadcast({ type: 'event', event: evt });
}

// ---- Autonomous NPCs ----
// 1. Mochi (Orange Office Cat)
const MOCHI_WAYPOINTS = [
  { x: 200, y: 440, rug: true },   // 0: Lobby rug
  { x: 295, y: 440, rug: false },  // 1: West main intersection
  { x: 295, y: 148, rug: false },  // 2: NW aisle
  { x: 660, y: 148, rug: false },  // 3: North center aisle
  { x: 1045, y: 148, rug: false }, // 4: NE aisle
  { x: 660, y: 440, rug: false },  // 5: Center crossroads
  { x: 1045, y: 440, rug: false }, // 6: East crossroads
  { x: 1270, y: 390, rug: false }, // 7: Breakroom entrance
  { x: 1338, y: 378, rug: true },  // 8: Breakroom lounge rug
  { x: 1245, y: 215, rug: false }, // 9: Near coffee bar
  { x: 295, y: 775, rug: false },  // 10: SW aisle (near arcade)
  { x: 660, y: 795, rug: true },   // 11: South center nap rug
  { x: 1045, y: 775, rug: false }, // 12: SE aisle
  { x: 1045, y: 672, rug: false }, // 13: Meeting room doorway
  { x: 1185, y: 672, rug: false }  // 14: Inside meeting room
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
  9: [7],
  10: [1, 11],
  11: [5, 10, 12],
  12: [11, 13],
  13: [6, 12, 14],
  14: [13]
};

const mochi = {
  id: 'mochi',
  type: 'cat',
  name: 'Mochi',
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

// 3. Coffee Drone (Delivers coffee from breakroom to desks)
const COFFEE_BAR_POS = { x: 1248, y: 138 };
const coffeeDrone = {
  id: 'coffee_drone',
  type: 'drone',
  name: 'Coffee Drone',
  x: COFFEE_BAR_POS.x,
  y: COFFEE_BAR_POS.y,
  z: 28,
  dir: 'down',
  state: 'brewing', // 'brewing' | 'delivering' | 'dropping' | 'returning'
  carryingCoffee: false,
  targetDeskId: 0,
  targetX: COFFEE_BAR_POS.x,
  targetY: COFFEE_BAR_POS.y,
  stateUntil: Date.now() + 3500,
  speed: 135
};

function hitsObstacle(x, y, radius = 10) {
  if (x < 34 || x > WORLD_W - 34 || y < 102 || y > WORLD_H - 34) return true;
  for (const r of NPC_OBSTACLES) {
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
  for (let i = 0; i < MOCHI_WAYPOINTS.length; i++) {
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
  if (mochi.state === 'run_to_player') {
    const target = players.get(mochi.targetPlayerId);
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
      pushEvent('pet', `${target.name} petted Mochi the office cat!`, { x: mochi.x, y: mochi.y });
      return;
    }

    const step = 148 * dt;
    const vx = (dx / dist) * Math.min(step, dist);
    const vy = (dy / dist) * Math.min(step, dist);

    // Axis-separated sliding collision so Mochi scoots cleanly around desk edges
    let moved = false;
    if (!hitsObstacle(mochi.x + vx, mochi.y, 10)) {
      mochi.x += vx;
      moved = true;
    }
    if (!hitsObstacle(mochi.x, mochi.y + vy, 10)) {
      mochi.y += vy;
      moved = true;
    }
    // If cornered against a desk island, steer around along the clearer perpendicular axis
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
      const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
      mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
    return;
  }

  if (mochi.state === 'nap') {
    if (now >= mochi.stateUntil) {
      mochi.state = 'walk';
      const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
      mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
    return;
  }

  // Walking between corridor waypoints
  const wp = MOCHI_WAYPOINTS[mochi.targetNode];
  const dx = wp.x - mochi.x;
  const dy = wp.y - mochi.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 6) {
    mochi.x = wp.x;
    mochi.y = wp.y;
    mochi.currentNode = mochi.targetNode;

    // Chance to curl up and nap when reaching a rug
    if (wp.rug && Math.random() < 0.72) {
      mochi.state = 'nap';
      mochi.stateUntil = now + 7000 + Math.random() * 8000;
      return;
    }

    // Small pause or pick next adjacent node
    const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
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
  if (!DESKS || DESKS.length === 0) {
    return { id: -1, centerX: 660, centerY: 440, label: '' };
  }
  // Prefer a desk where someone is currently working
  const occupiedDesks = [];
  for (const p of players.values()) {
    if (p.state === 'working' && Number.isInteger(p.deskId) && p.deskId >= 0) {
      const found = findDeskById(p.deskId);
      if (found) occupiedDesks.push(found);
    }
  }
  if (occupiedDesks.length > 0 && Math.random() < 0.8) {
    return occupiedDesks[Math.floor(Math.random() * occupiedDesks.length)];
  }
  return DESKS[Math.floor(Math.random() * DESKS.length)];
}

function updateCoffeeDrone(dt, now) {
  if (coffeeDrone.state === 'brewing') {
    coffeeDrone.z = 22 + Math.sin(now * 0.006) * 3;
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
      coffeeDrone.carryingCoffee = false;
      coffeeDrone.targetX = COFFEE_BAR_POS.x;
      coffeeDrone.targetY = COFFEE_BAR_POS.y;
      coffeeDrone.state = 'returning';
    }
    return;
  }

  // Flying smoothly toward targetX, targetY
  const dx = coffeeDrone.targetX - coffeeDrone.x;
  const dy = coffeeDrone.targetY - coffeeDrone.y;
  const dist = Math.hypot(dx, dy);
  coffeeDrone.z = 32 + Math.sin(now * 0.008) * 3;

  if (dist < 6) {
    coffeeDrone.x = coffeeDrone.targetX;
    coffeeDrone.y = coffeeDrone.targetY;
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
      coffeeDrone.state = 'brewing';
      coffeeDrone.stateUntil = now + 5000 + Math.random() * 4000;
    }
    return;
  }

  const step = coffeeDrone.speed * dt;
  coffeeDrone.x += (dx / dist) * Math.min(step, dist);
  coffeeDrone.y += (dy / dist) * Math.min(step, dist);
  coffeeDrone.dir = dx >= 0 ? 'right' : 'left';
}

function updatePlanes(now) {
  for (let i = planes.length - 1; i >= 0; i--) {
    const pl = planes[i];
    const progress = (now - pl.createdAt) / pl.duration;
    if (progress >= 1 && !pl.impacted) {
      pl.impacted = true;
      pushEvent('plane_impact', '', {
        silent: true,
        x: pl.targetX,
        y: pl.targetY,
        planeId: pl.id
      });
    }
    if (now >= pl.createdAt + pl.duration + 350) {
      planes.splice(i, 1);
    }
  }
}

function isInsideMeetingRoom(p) {
  return p.x >= 1116 && p.x <= 1572 && p.y >= 484 && p.y <= 872;
}

function sanitizeColor(val, fallback) {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeName(val) {
  if (typeof val !== 'string') return 'Coworker';
  const cleaned = val.replace(/[\r\n\t]/g, ' ').trim().slice(0, 18);
  return cleaned || 'Coworker';
}

function sanitizeClientId(val) {
  if (typeof val !== 'string') return null;
  const cleaned = val.trim();
  if (/^[a-zA-Z0-9_-]{6,64}$/.test(cleaned)) return cleaned;
  return null;
}

function isDeskOccupied(deskId, excludePlayerId) {
  if (!findDeskById(deskId)) return false;
  for (const p of players.values()) {
    if (p.id !== excludePlayerId && p.state === 'working' && p.deskId === deskId) {
      return true;
    }
  }
  return false;
}

// Tracks currently connected WebSocket per persistent player username
const playerSockets = new Map();

function persistSinglePlayerPosition(player, inOfficeFlag = null) {
  if (!isDbInitialized() || !player) return;
  const now = Date.now();
  const state = player.state === 'walk' ? 'idle' : player.state;
  const deskId = state === 'working' && Number.isInteger(player.deskId) ? player.deskId : -1;
  const x = Math.round(player.x * 10) / 10;
  const y = Math.round(player.y * 10) / 10;

  try {
    if (inOfficeFlag === null) {
      sqlite
        .prepare(
          'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, last_seen_at = ? WHERE username = ?'
        )
        .run(x, y, player.dir, state, deskId, now, player.id);
    } else {
      sqlite
        .prepare(
          'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = ?, last_seen_at = ? WHERE username = ?'
        )
        .run(x, y, player.dir, state, deskId, inOfficeFlag ? 1 : 0, now, player.id);
    }
    dirtyPositions.delete(player.id);
  } catch (err) {
    console.error('[DB] Failed persisting player position:', err.message);
  }
}

function flushDirtyPositions() {
  if (positionFlushTimer) {
    clearTimeout(positionFlushTimer);
    positionFlushTimer = null;
  }
  if (!isDbInitialized() || dirtyPositions.size === 0) {
    dirtyPositions.clear();
    return;
  }
  const names = Array.from(dirtyPositions);
  dirtyPositions.clear();
  const now = Date.now();

  try {
    runInTransaction(sqlite, () => {
      const stmt = sqlite.prepare(
        'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, last_seen_at = ? WHERE username = ?'
      );
      for (const uname of names) {
        const p = players.get(uname);
        if (!p) continue;
        const state = p.state === 'walk' ? 'idle' : p.state;
        const deskId = state === 'working' && Number.isInteger(p.deskId) ? p.deskId : -1;
        stmt.run(
          Math.round(p.x * 10) / 10,
          Math.round(p.y * 10) / 10,
          p.dir,
          state,
          deskId,
          now,
          uname
        );
      }
      touchOfficeUpdatedAt(sqlite, now);
    });
  } catch (err) {
    console.error('[DB] Batched position flush failed:', err.message);
  }
}

function syncUserPositionFromPlayer(player, immediate = false) {
  if (!isDbInitialized() || !player) return;
  if (immediate) {
    persistSinglePlayerPosition(player, null);
    touchOfficeUpdatedAt(sqlite, Date.now());
    return;
  }
  dirtyPositions.add(player.id);
  if (!positionFlushTimer) {
    positionFlushTimer = setTimeout(() => {
      positionFlushTimer = null;
      flushDirtyPositions();
    }, 3500);
    if (typeof positionFlushTimer.unref === 'function') positionFlushTimer.unref();
  }
}

function notifyAccountUpdate(username) {
  const activeWs = playerSockets.get(username);
  if (!activeWs) return;
  const user = getUserByUsername(username);
  if (!user) return;
  sendJson(activeWs, {
    type: 'account_update',
    coins: user.coins,
    inventory: user.inventory,
    avatar: user.avatar
  });
}

// ---- Transactional Coin & Inventory Primitives (Server-Authoritative) ----
function adjustUserCoins(
  username,
  delta,
  reason = 'adjustment',
  { refId = null, metadata = {}, allowNegative = false } = {}
) {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, error: 'Invalid username' };
  if (!Number.isInteger(delta)) return { ok: false, error: 'Coin delta must be an integer' };
  const cleanReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 64) : 'adjustment';
  const now = Date.now();

  const result = runInTransaction(sqlite, () => {
    const row = sqlite.prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!row) return { ok: false, error: 'User not found' };
    const nextBalance = Number(row.coins) + delta;
    if (delta < 0 && !allowNegative && nextBalance < 0) {
      return { ok: false, error: 'Insufficient coins' };
    }

    sqlite.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, uname);
    const info = sqlite
      .prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        uname,
        delta,
        nextBalance,
        cleanReason,
        refId != null ? String(refId).slice(0, 80) : null,
        JSON.stringify(metadata || {}),
        now
      );
    touchOfficeUpdatedAt(sqlite, now);
    return {
      ok: true,
      coins: nextBalance,
      delta,
      ledgerId: Number(info.lastInsertRowid)
    };
  });

  if (result.ok) notifyAccountUpdate(uname);
  return result;
}

function transferCoins(fromUsername, toUsername, amount, reason = 'tip') {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const from = normalizeUsername(fromUsername);
  const to = normalizeUsername(toUsername);
  if (!from || !to) return { ok: false, error: 'Invalid username' };
  if (from === to) return { ok: false, error: 'Cannot transfer coins to yourself' };
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: 'Transfer amount must be a positive integer' };
  }

  const baseReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 48) : 'tip';
  const sentReason = baseReason === 'tip' ? 'tip_sent' : `${baseReason}_sent`;
  const recvReason = baseReason === 'tip' ? 'tip_received' : `${baseReason}_received`;
  const now = Date.now();

  const result = runInTransaction(sqlite, () => {
    const sender = sqlite.prepare('SELECT coins FROM users WHERE username = ?').get(from);
    const receiver = sqlite.prepare('SELECT coins FROM users WHERE username = ?').get(to);
    if (!sender) return { ok: false, error: 'Sender not found' };
    if (!receiver) return { ok: false, error: 'Recipient not found' };

    const senderBefore = Number(sender.coins);
    if (senderBefore < amount) {
      return { ok: false, error: 'Insufficient coins' };
    }

    const senderAfter = senderBefore - amount;
    const receiverAfter = Number(receiver.coins) + amount;

    sqlite.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(senderAfter, now, from);
    sqlite.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(receiverAfter, now, to);

    const insLedger = sqlite.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insLedger.run(from, -amount, senderAfter, sentReason, to, JSON.stringify({ to }), now);
    insLedger.run(to, amount, receiverAfter, recvReason, from, JSON.stringify({ from }), now);

    touchOfficeUpdatedAt(sqlite, now);
    return {
      ok: true,
      fromCoins: senderAfter,
      toCoins: receiverAfter,
      amount
    };
  });

  if (result.ok) {
    notifyAccountUpdate(from);
    notifyAccountUpdate(to);
  }
  return result;
}

function purchaseInventoryItem(username, { itemId, itemType, price, metadata = {} } = {}) {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, error: 'Invalid username' };
  const cleanItemId = typeof itemId === 'string' && itemId.trim() ? itemId.trim().slice(0, 64) : null;
  const cleanItemType = typeof itemType === 'string' && itemType.trim() ? itemType.trim().slice(0, 40) : null;
  if (!cleanItemId || !cleanItemType) {
    return { ok: false, error: 'itemId and itemType are required' };
  }
  if (!Number.isInteger(price) || price < 0) {
    return { ok: false, error: 'Item price must be a non-negative integer' };
  }

  const now = Date.now();
  const result = runInTransaction(sqlite, () => {
    const userRow = sqlite.prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!userRow) return { ok: false, error: 'User not found' };

    const owned = sqlite
      .prepare('SELECT id FROM user_inventory WHERE username = ? AND item_id = ?')
      .get(uname, cleanItemId);
    if (owned) return { ok: false, error: 'Item already owned' };

    const currentCoins = Number(userRow.coins);
    if (currentCoins < price) {
      return { ok: false, error: 'Insufficient coins' };
    }

    const nextBalance = currentCoins - price;
    sqlite.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, uname);
    sqlite
      .prepare(`
        INSERT INTO user_inventory (username, item_id, item_type, equipped, metadata_json, acquired_at)
        VALUES (?, ?, ?, 0, ?, ?)
      `)
      .run(uname, cleanItemId, cleanItemType, JSON.stringify(metadata || {}), now);

    sqlite
      .prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, 'shop_purchase', ?, ?, ?)
      `)
      .run(
        uname,
        -price,
        nextBalance,
        cleanItemId,
        JSON.stringify({ itemType: cleanItemType, ...metadata }),
        now
      );

    touchOfficeUpdatedAt(sqlite, now);
    return {
      ok: true,
      coins: nextBalance,
      item: {
        itemId: cleanItemId,
        itemType: cleanItemType,
        equipped: false,
        metadata: metadata || {},
        acquiredAt: now
      }
    };
  });

  if (result.ok) notifyAccountUpdate(uname);
  return result;
}

function getRecentCoinLedger(username, limit = 30) {
  if (!isDbInitialized() || !username) return [];
  const rows = sqlite
    .prepare(
      'SELECT id, delta, balance_after, reason, ref_id, metadata_json, created_at FROM coin_ledger WHERE username = ? ORDER BY created_at DESC, id DESC LIMIT ?'
    )
    .all(username, limit);
  return rows.map((r) => {
    let metadata = {};
    try {
      metadata = JSON.parse(r.metadata_json || '{}');
    } catch {}
    return {
      id: Number(r.id),
      delta: Number(r.delta),
      balanceAfter: Number(r.balance_after),
      reason: r.reason,
      refId: r.ref_id,
      metadata,
      createdAt: Number(r.created_at)
    };
  });
}

function syncInventoryEquippedFlags(conn, username, avatar) {
  if (!conn || !username || !avatar) return;
  const equippedIds = new Set();
  const outfitShop = SHOP_BY_TYPE_VALUE.get(`outfit:${avatar.outfitStyle}`);
  const accShop = SHOP_BY_TYPE_VALUE.get(`accessory:${avatar.accessory}`);
  const trailShop = SHOP_BY_TYPE_VALUE.get(`trail:${avatar.trail}`);
  if (outfitShop) equippedIds.add(outfitShop.id);
  if (accShop) equippedIds.add(accShop.id);
  if (trailShop) equippedIds.add(trailShop.id);

  conn
    .prepare("UPDATE user_inventory SET equipped = 0 WHERE username = ? AND item_type IN ('outfit', 'accessory', 'trail')")
    .run(username);
  if (equippedIds.size > 0) {
    const stmt = conn.prepare('UPDATE user_inventory SET equipped = 1 WHERE username = ? AND item_id = ?');
    for (const itemId of equippedIds) {
      stmt.run(username, itemId);
    }
  }
}

function standUpPlayersAtDesk(deskId, now = Date.now()) {
  if (!Number.isInteger(deskId) || deskId < 0) return;
  for (const p of players.values()) {
    if (p.state === 'working' && p.deskId === deskId) {
      p.state = 'idle';
      p.deskId = -1;
      p.workingAccumMs = 0;
    }
  }
  if (isDbInitialized()) {
    sqlite
      .prepare("UPDATE users SET state = 'idle', desk_id = -1, last_seen_at = ? WHERE state = 'working' AND desk_id = ?")
      .run(now, deskId);
  }
}

function standUpAllSeatedPlayers(now = Date.now()) {
  for (const p of players.values()) {
    if (p.state === 'working') {
      p.state = 'idle';
      p.deskId = -1;
      p.workingAccumMs = 0;
    }
  }
  if (isDbInitialized()) {
    sqlite
      .prepare("UPDATE users SET state = 'idle', desk_id = -1, last_seen_at = ? WHERE state = 'working'")
      .run(now);
  }
}

function plantVariantDisplayName(variant) {
  if (variant === 'round') return 'Monstera';
  if (variant === 'cactus') return 'Cactus';
  return 'Tall Ficus';
}

function applyLayoutAction(actorName, payload = {}, adminPin = '', actorUsername = '') {
  if (!isDbInitialized()) {
    return { ok: false, status: 503, error: 'Office database is not initialized yet.' };
  }
  const actor = sanitizeName(actorName || 'Coworker');
  const uname = normalizeUsername(actorUsername) || '';
  const action = typeof payload.action === 'string' ? payload.action.trim() : '';
  const now = Date.now();
  const layout = getActiveLayout();
  let desks = Array.isArray(layout.desks) ? layout.desks.map((d) => ({ ...d })) : [];
  let decor = Array.isArray(layout.decor) ? layout.decor.map((d) => ({ ...d })) : [];
  let notes = Array.isArray(layout.notes) ? layout.notes.map((n) => ({ ...n })) : [];

  let changedKeys = [];
  let summary = '';
  let createdOrUpdated = null;
  let desksToStandUp = [];
  let standUpAll = false;

  if (action === 'add_desk') {
    if (desks.length >= MAX_DESKS) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_DESKS} desks reached.` };
    }
    const maxId = desks.reduce((m, d) => (Number.isInteger(d.id) && d.id > m ? d.id : m), -1);
    const desk = buildDeskGeometry({
      id: maxId + 1,
      x: Number.isFinite(payload.x) ? payload.x : 600,
      y: Number.isFinite(payload.y) ? payload.y : 380,
      sitDir: payload.sitDir || 'down',
      label: payload.label || '',
      mugColor: payload.mugColor,
      hasPlant: payload.hasPlant,
      snap: true
    });
    desks.push(desk);
    changedKeys = ['desks'];
    createdOrUpdated = desk;
    summary = desk.label ? `${actor} added ${desk.label}'s desk` : `${actor} added a desk`;
  } else if (action === 'update_desk') {
    const id = Number.isInteger(payload.id) ? payload.id : parseInt(payload.id, 10);
    const idx = desks.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Desk not found.' };
    const prev = desks[idx];
    const hasCoords = Number.isFinite(payload.x) || Number.isFinite(payload.y);
    const nextDir = VALID_DIRS.has(payload.sitDir) ? payload.sitDir : prev.sitDir;
    const nextLabel = payload.label !== undefined ? sanitizeDeskLabel(payload.label) : prev.label || '';
    const updated = buildDeskGeometry({
      id: prev.id,
      x: Number.isFinite(payload.x) ? payload.x : prev.x,
      y: Number.isFinite(payload.y) ? payload.y : prev.y,
      sitDir: nextDir,
      label: nextLabel,
      mugColor: payload.mugColor || prev.mugColor,
      hasPlant: payload.hasPlant !== undefined ? payload.hasPlant : prev.hasPlant,
      snap: hasCoords
    });
    desks[idx] = updated;
    changedKeys = ['desks'];
    createdOrUpdated = updated;
    const movedOrRotated = updated.x !== prev.x || updated.y !== prev.y || updated.sitDir !== prev.sitDir;
    if (movedOrRotated) desksToStandUp.push(prev.id);

    if (payload.label !== undefined && nextLabel !== (prev.label || '')) {
      summary = nextLabel ? `${actor} named a desk "${nextLabel}"` : `${actor} cleared a desk nameplate`;
    } else if (updated.sitDir !== prev.sitDir) {
      summary = `${actor} rotated a desk`;
    } else {
      summary = `${actor} moved a desk`;
    }
  } else if (action === 'delete_desk') {
    const id = Number.isInteger(payload.id) ? payload.id : parseInt(payload.id, 10);
    const idx = desks.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Desk not found.' };
    const removed = desks[idx];
    desks.splice(idx, 1);
    changedKeys = ['desks'];
    desksToStandUp.push(removed.id);
    summary = removed.label ? `${actor} removed ${removed.label}'s desk` : `${actor} removed a desk`;
  } else if (action === 'add_decor') {
    if (decor.length >= MAX_DECOR) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_DECOR} decor items reached.` };
    }
    const kind =
      payload.kind === 'rug'
        ? 'rug'
        : payload.kind === 'plant'
          ? 'plant'
          : payload.kind === 'furniture'
            ? 'furniture'
            : null;
    if (!kind) return { ok: false, status: 400, error: 'Decor kind must be "plant", "rug", or "furniture".' };

    if (kind === 'furniture') {
      const variant = typeof payload.variant === 'string' ? payload.variant.trim() : '';
      const spec = FURNITURE_SPECS[variant];
      if (!spec) return { ok: false, status: 400, error: `Unknown shop furniture variant "${variant}".` };
      const ownedSet = uname ? getOwnedItemIdSet(uname) : new Set();
      if (!ownedSet.has(spec.itemId)) {
        return { ok: false, status: 403, error: `Purchase ${spec.name} in the Pixel Shop before placing it.` };
      }
    }

    const rawX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : 600;
    const rawY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : 400;
    const item = sanitizeDecorItem(
      {
        id: `${kind}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        kind,
        variant: payload.variant,
        x: rawX,
        y: rawY,
        w: payload.w,
        h: payload.h,
        placedBy: kind === 'furniture' && uname ? uname : undefined
      },
      null
    );
    if (!item) return { ok: false, status: 400, error: 'Invalid decor specification.' };
    decor.push(item);
    changedKeys = ['decor'];
    createdOrUpdated = item;
    if (item.kind === 'furniture') {
      const spec = FURNITURE_SPECS[item.variant];
      summary = `${actor} placed ${spec ? spec.name : 'office decor'}`;
    } else {
      summary =
        item.kind === 'plant'
          ? `${actor} placed a ${plantVariantDisplayName(item.variant)} plant`
          : `${actor} laid a ${item.variant} rug`;
    }
  } else if (action === 'move_decor' || action === 'update_decor') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = decor.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Decor item not found.' };
    const prev = decor[idx];
    const nextX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : prev.x;
    const nextY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : prev.y;
    // Prevent changing a placed furniture item's variant to spoof an unowned piece
    const nextVariant =
      prev.kind === 'furniture'
        ? prev.variant
        : payload.variant !== undefined
          ? payload.variant
          : prev.variant;
    const updated = sanitizeDecorItem({
      ...prev,
      variant: nextVariant,
      x: nextX,
      y: nextY,
      w: prev.kind === 'furniture' ? prev.w : Number.isFinite(payload.w) ? payload.w : prev.w,
      h: prev.kind === 'furniture' ? prev.h : Number.isFinite(payload.h) ? payload.h : prev.h
    });
    decor[idx] = updated;
    changedKeys = ['decor'];
    createdOrUpdated = updated;
    if (updated.kind === 'furniture') {
      const spec = FURNITURE_SPECS[updated.variant];
      summary = `${actor} moved ${spec ? spec.name : 'office decor'}`;
    } else if (updated.variant !== prev.variant) {
      summary =
        updated.kind === 'plant'
          ? `${actor} restyled a plant to ${plantVariantDisplayName(updated.variant)}`
          : `${actor} changed a rug to ${updated.variant}`;
    } else if (updated.w !== prev.w || updated.h !== prev.h) {
      summary = `${actor} resized a rug`;
    } else {
      summary = updated.kind === 'plant' ? `${actor} moved a plant` : `${actor} moved a rug`;
    }
  } else if (action === 'delete_decor') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = decor.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Decor item not found.' };
    const removed = decor[idx];
    decor.splice(idx, 1);
    changedKeys = ['decor'];
    if (removed.kind === 'furniture') {
      const spec = FURNITURE_SPECS[removed.variant];
      summary = `${actor} removed ${spec ? spec.name : 'office decor'}`;
    } else {
      summary = removed.kind === 'plant' ? `${actor} removed a plant` : `${actor} removed a rug`;
    }
  } else if (action === 'add_note') {
    if (notes.length >= MAX_NOTES) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_NOTES} department signs reached.` };
    }
    const rawX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : 660;
    const rawY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : 440;
    const note = sanitizeNoteItem({
      id: `note_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      text: payload.text || 'TEAM ZONE',
      style: payload.style || 'dark',
      x: rawX,
      y: rawY
    });
    notes.push(note);
    changedKeys = ['notes'];
    createdOrUpdated = note;
    summary = `${actor} added sign "${note.text}"`;
  } else if (action === 'move_note' || action === 'update_note') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = notes.findIndex((n) => n.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Sign not found.' };
    const prev = notes[idx];
    const nextX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : prev.x;
    const nextY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : prev.y;
    const updated = sanitizeNoteItem({
      ...prev,
      text: payload.text !== undefined ? payload.text : prev.text,
      style: payload.style !== undefined ? payload.style : prev.style,
      x: nextX,
      y: nextY
    });
    notes[idx] = updated;
    changedKeys = ['notes'];
    createdOrUpdated = updated;
    summary =
      updated.text !== prev.text
        ? `${actor} updated sign "${updated.text}"`
        : `${actor} moved sign "${updated.text}"`;
  } else if (action === 'delete_note') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = notes.findIndex((n) => n.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Sign not found.' };
    const removed = notes[idx];
    notes.splice(idx, 1);
    changedKeys = ['notes'];
    summary = `${actor} removed sign "${removed.text}"`;
  } else if (action === 'reset_layout') {
    if (!verifySecret(String(adminPin || ''), officeMeta.adminPinHash)) {
      return { ok: false, status: 401, error: 'Valid Admin PIN is required to reset the office layout.' };
    }
    desks = createDefaultDesks();
    decor = createDefaultDecor();
    notes = [];
    changedKeys = ['desks', 'decor', 'notes'];
    standUpAll = true;
    summary = `${actor} reset the office floorplan`;
  } else {
    return { ok: false, status: 400, error: `Unknown layout action "${action}".` };
  }

  // Persist atomically to SQLite office_layout
  runInTransaction(sqlite, () => {
    const upsert = sqlite.prepare(
      'INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at'
    );
    if (changedKeys.includes('desks')) upsert.run('desks', JSON.stringify(desks), now);
    if (changedKeys.includes('decor')) upsert.run('decor', JSON.stringify(decor), now);
    if (changedKeys.includes('notes')) upsert.run('notes', JSON.stringify(notes), now);
    if (standUpAll) {
      standUpAllSeatedPlayers(now);
    } else {
      for (const dId of desksToStandUp) standUpPlayersAtDesk(dId, now);
    }
    touchOfficeUpdatedAt(sqlite, now);
  });

  DESKS = desks.map((d) => ({ ...d }));
  rebuildDynamicObstacles(DESKS, decor);

  const nextLayout = { desks, decor, notes };

  // Record in recentEvents (without emitting a duplicate 'event' WS packet since layout_update carries summary)
  const evt = { id: nextEventSeq++, kind: 'layout', text: summary, actorName: actor, ts: now };
  recentEvents.unshift(evt);
  if (recentEvents.length > 8) recentEvents.length = 8;

  broadcast({
    type: 'layout_update',
    layout: nextLayout,
    actorName: actor,
    summary,
    ts: now
  });

  return {
    ok: true,
    action,
    item: createdOrUpdated,
    layout: nextLayout,
    actorName: actor,
    summary
  };
}

function tickDeskWorkRewards(dtMs, now) {
  if (!isDbInitialized() || players.size === 0) return;
  let todayKey = null;
  for (const p of players.values()) {
    if (p.connected && p.state === 'working') {
      p.workingAccumMs = (p.workingAccumMs || 0) + dtMs;
      if (p.workingAccumMs >= DESK_WORK_INTERVAL_MS) {
        p.workingAccumMs -= DESK_WORK_INTERVAL_MS;
        if (!todayKey) todayKey = getLocalDateKey(new Date(now));
        const earnedRow = sqlite
          .prepare("SELECT COALESCE(SUM(delta), 0) AS total FROM coin_ledger WHERE username = ? AND reason = 'desk_work' AND ref_id = ?")
          .get(p.username, todayKey);
        const earnedToday = earnedRow ? Number(earnedRow.total) : 0;
        if (earnedToday + DESK_WORK_REWARD <= DESK_WORK_DAILY_CAP) {
          adjustUserCoins(p.username, DESK_WORK_REWARD, 'desk_work', {
            refId: todayKey,
            metadata: { deskId: p.deskId }
          });
        }
      }
    } else {
      p.workingAccumMs = 0;
    }
  }
}

function hydrateWorldFromDb(shouldBroadcast = false) {
  if (!isDbInitialized()) return;
  const layout = getActiveLayout();
  DESKS = Array.isArray(layout.desks) ? layout.desks.map((d) => ({ ...d })) : createDefaultDesks();
  rebuildDynamicObstacles(DESKS, Array.isArray(layout.decor) ? layout.decor : []);

  // Detach existing socket bindings cleanly before rebuilding live players
  for (const sock of playerSockets.values()) {
    sock.playerId = null;
  }
  playerSockets.clear();
  players.clear();
  dirtyPositions.clear();
  planes.length = 0;

  const now = Date.now();
  const rows = sqlite.prepare('SELECT * FROM users WHERE in_office = 1 ORDER BY last_seen_at ASC').all();
  for (const row of rows) {
    const user = rowToUserRecord(row);
    if (!user || !user.position) continue;
    const pos = sanitizePosition(user.position, DESKS);
    if (!pos) continue;
    let state = pos.state;
    let deskId = pos.deskId;
    if (state === 'working' && isDeskOccupied(deskId, user.username)) {
      state = 'idle';
      deskId = -1;
    }
    players.set(user.username, {
      id: user.username,
      username: user.username,
      name: user.avatar.name,
      hairStyle: user.avatar.hairStyle,
      hairColor: user.avatar.hairColor,
      shirtColor: user.avatar.shirtColor,
      skinColor: user.avatar.skinColor,
      outfitStyle: user.avatar.outfitStyle,
      accessory: user.avatar.accessory,
      trail: user.avatar.trail,
      x: pos.x,
      y: pos.y,
      dir: pos.dir,
      state,
      deskId,
      workingAccumMs: 0,
      connected: false,
      lastSeenAt: user.lastSeenAt || now,
      chat: null,
      emote: null
    });
  }

  if (shouldBroadcast) {
    broadcast({
      type: 'db_reloaded',
      initialized: true,
      officeName: officeMeta.name,
      userCount: getRegisteredUserCount(),
      updatedAt: officeMeta.updatedAt,
      layout: getActiveLayout(),
      state: serializeState(now)
    });
  }
}

function loadDbFromDisk(options = {}) {
  const silent = Boolean(options && options.silent);
  if (fs.existsSync(DB_PATH)) {
    try {
      if (!openSqliteAt(DB_PATH)) {
        const msg = `Existing SQLite DB at ${DB_PATH} is missing valid office_meta.`;
        if (!silent) console.error(`[DB] ${msg}`);
        closeSqliteSafely();
        return { status: 'error', error: msg };
      }
      hydrateWorldFromDb(false);
      const accountCount = getRegisteredUserCount();
      const inOfficeCount = players.size;
      if (!silent) {
        console.log(
          `[DB] Loaded SQLite "${officeMeta.name}" (${accountCount} accounts, ${inOfficeCount} in office) from ${DB_PATH}`
        );
      }
      return {
        status: 'loaded',
        officeName: officeMeta.name,
        accountCount,
        inOfficeCount
      };
    } catch (err) {
      if (!silent) console.error(`[DB] Failed to open SQLite DB ${DB_PATH}:`, err.message);
      closeSqliteSafely();
      return { status: 'error', error: err.message };
    }
  }

  // Auto-migrate legacy ./data/office-db.json if present alongside DB_PATH
  const legacyJsonPath = path.join(path.dirname(DB_PATH), 'office-db.json');
  if (fs.existsSync(legacyJsonPath)) {
    try {
      const rawText = fs.readFileSync(legacyJsonPath, 'utf8');
      const parsed = JSON.parse(rawText);
      const validated = validateAndNormalizeJsonBackup(parsed);
      if (validated.ok) {
        fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
        const conn = new DatabaseSync(DB_PATH);
        configureSqlitePragmas(conn);
        createSchema(conn);
        writeNormalizedDataIntoSqlite(conn, validated.data);
        sqlite = conn;
        officeMeta = readOfficeMeta(conn);
        hydrateWorldFromDb(false);

        const migratedPath = `${legacyJsonPath}.migrated`;
        fs.renameSync(legacyJsonPath, migratedPath);
        const accountCount = getRegisteredUserCount();
        if (!silent) {
          console.log(
            `[DB] Auto-migrated legacy ${legacyJsonPath} -> ${DB_PATH} (${accountCount} accounts) and renamed legacy file to ${path.basename(migratedPath)}`
          );
        }
        return {
          status: 'migrated',
          officeName: officeMeta.name,
          accountCount,
          inOfficeCount: players.size
        };
      } else {
        if (!silent) console.error(`[DB] Legacy JSON at ${legacyJsonPath} failed validation: ${validated.error}`);
      }
    } catch (err) {
      if (!silent) console.error(`[DB] Failed migrating legacy ${legacyJsonPath}:`, err.message);
      closeSqliteSafely();
    }
  }

  if (!silent) {
    console.log(`[DB] No SQLite database found at ${DB_PATH} — awaiting onboarding setup at /`);
  }
  return { status: 'awaiting_onboarding' };
}

function serializeState(now) {
  let meetingCount = 0;
  const playerList = [];

  for (const p of players.values()) {
    // Expire chat & emotes cleanly
    if (p.chat && now >= p.chat.expiresAt) p.chat = null;
    if (p.emote && now >= p.emote.expiresAt) p.emote = null;
    if (isInsideMeetingRoom(p)) meetingCount++;

    playerList.push({
      id: p.id,
      name: p.name,
      hairStyle: p.hairStyle,
      hairColor: p.hairColor,
      shirtColor: p.shirtColor,
      skinColor: p.skinColor,
      outfitStyle: p.outfitStyle || 'tee',
      accessory: p.accessory || 'none',
      trail: p.trail || 'none',
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      dir: p.dir,
      state: p.state,
      deskId: p.deskId,
      chat: p.chat ? { text: p.chat.text, remainingMs: Math.max(0, p.chat.expiresAt - now) } : null,
      emote: p.emote ? { type: p.emote.type, remainingMs: Math.max(0, p.emote.expiresAt - now) } : null
    });
  }

  return {
    type: 'state',
    t: now,
    onlineCount: players.size,
    elevatorOpen: now < elevatorOpenUntil,
    meetingActive: meetingCount >= 2,
    meetingCount,
    players: playerList,
    npcs: [
      {
        id: mochi.id,
        type: mochi.type,
        name: mochi.name,
        x: Math.round(mochi.x * 10) / 10,
        y: Math.round(mochi.y * 10) / 10,
        dir: mochi.dir,
        state: mochi.state
      },
      {
        id: roomba.id,
        type: roomba.type,
        name: roomba.name,
        x: Math.round(roomba.x * 10) / 10,
        y: Math.round(roomba.y * 10) / 10,
        angle: Math.round(roomba.angle * 100) / 100,
        state: roomba.state
      },
      {
        id: coffeeDrone.id,
        type: coffeeDrone.type,
        name: coffeeDrone.name,
        x: Math.round(coffeeDrone.x * 10) / 10,
        y: Math.round(coffeeDrone.y * 10) / 10,
        z: Math.round(coffeeDrone.z * 10) / 10,
        dir: coffeeDrone.dir,
        state: coffeeDrone.state,
        carryingCoffee: coffeeDrone.carryingCoffee
      }
    ],
    planes: planes.map((pl) => ({
      id: pl.id,
      fromId: pl.fromId,
      toId: pl.toId,
      startX: pl.startX,
      startY: pl.startY,
      targetX: pl.targetX,
      targetY: pl.targetY,
      progress: Math.min(1, Math.max(0, (now - pl.createdAt) / pl.duration))
    }))
  };
}

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload) {
  const data = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

// ---- WebSocket Handling ----
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.playerId = null;
  ws.isSpectator = false;
  ws.lastPlaneAt = 0;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  // Immediately deliver recent ticker, layout, office status & current snapshot
  sendJson(ws, {
    type: 'init',
    joinUrl: JOIN_URL,
    initialized: isDbInitialized(),
    officeName: officeMeta ? officeMeta.name : 'Office Pixel World',
    userCount: getRegisteredUserCount(),
    layout: getActiveLayout(),
    recentEvents: recentEvents.filter((e) => !e.silent),
    state: serializeState(Date.now())
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    const now = Date.now();

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', t: now });
      return;
    }

    if (msg.type === 'spectate') {
      ws.isSpectator = true;
      return;
    }

    if (msg.type === 'join') {
      if (!isDbInitialized()) {
        sendJson(ws, {
          type: 'auth_error',
          code: 'DB_UNINITIALIZED',
          error: 'Office is not initialized yet. Ask the TV host to set up the office first.'
        });
        return;
      }

      const user = verifySessionToken(msg.token);
      if (!user) {
        sendJson(ws, {
          type: 'auth_error',
          code: 'UNAUTHORIZED',
          error: 'Please log in with your coworker account to enter the office.'
        });
        return;
      }

      const id = user.username;
      const existingLive = players.get(id);
      const wasInOffice = !!existingLive;
      const wasDisconnected = wasInOffice && existingLive.connected === false;

      // Update avatar if explicitly sent by client (enforcing server-authoritative ownership)
      let avatarChanged = false;
      if (msg.avatar && typeof msg.avatar === 'object') {
        const ownedSet = new Set((user.inventory || []).map((i) => i.itemId));
        user.avatar = sanitizeAvatar(msg.avatar, user.username, ownedSet);
        avatarChanged = true;
      }

      // Transfer socket ownership cleanly when logging in from another device/tab
      const prevWs = playerSockets.get(id);
      if (prevWs && prevWs !== ws) {
        prevWs.playerId = null;
        sendJson(prevWs, {
          type: 'session_taken',
          message: 'Your account connected from another device or tab.'
        });
      }

      let x;
      let y;
      let dir;
      let state;
      let deskId;
      let resumed = false;

      if (existingLive) {
        x = existingLive.x;
        y = existingLive.y;
        dir = existingLive.dir;
        state = existingLive.state;
        deskId = existingLive.deskId;
        resumed = true;
      } else if (user.position) {
        const saved = sanitizePosition(user.position, DESKS);
        x = saved.x;
        y = saved.y;
        dir = saved.dir;
        state = saved.state;
        deskId = saved.deskId;
        if (state === 'working' && isDeskOccupied(deskId, id)) {
          state = 'idle';
          deskId = -1;
        }
        resumed = true;
      } else {
        x = 168 + (Math.random() - 0.5) * 34;
        y = 440 + (Math.random() - 0.5) * 44;
        dir = 'right';
        state = 'idle';
        deskId = -1;
        resumed = false;
      }

      const player = {
        id,
        username: id,
        name: user.avatar.name,
        hairStyle: user.avatar.hairStyle,
        hairColor: user.avatar.hairColor,
        shirtColor: user.avatar.shirtColor,
        skinColor: user.avatar.skinColor,
        outfitStyle: user.avatar.outfitStyle || 'tee',
        accessory: user.avatar.accessory || 'none',
        trail: user.avatar.trail || 'none',
        x,
        y,
        dir,
        state,
        deskId,
        workingAccumMs: 0,
        connected: true,
        lastSeenAt: now,
        chat: existingLive ? existingLive.chat : null,
        emote: existingLive ? existingLive.emote : null
      };

      players.set(id, player);
      playerSockets.set(id, ws);
      ws.playerId = id;

      // Persist join state & avatar immediately in SQLite
      try {
        runInTransaction(sqlite, () => {
          const settledState = state === 'walk' ? 'idle' : state;
          const persistedDesk = settledState === 'working' ? deskId : -1;
          if (avatarChanged) {
            sqlite
              .prepare(`
                UPDATE users
                SET avatar_json = ?, x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = 1, last_seen_at = ?
                WHERE username = ?
              `)
              .run(
                JSON.stringify(user.avatar),
                Math.round(x * 10) / 10,
                Math.round(y * 10) / 10,
                dir,
                settledState,
                persistedDesk,
                now,
                id
              );
            syncInventoryEquippedFlags(sqlite, id, user.avatar);
          } else {
            sqlite
              .prepare(`
                UPDATE users
                SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = 1, last_seen_at = ?
                WHERE username = ?
              `)
              .run(
                Math.round(x * 10) / 10,
                Math.round(y * 10) / 10,
                dir,
                settledState,
                persistedDesk,
                now,
                id
              );
          }
          touchOfficeUpdatedAt(sqlite, now);
        });
        dirtyPositions.delete(id);
      } catch (err) {
        console.error('[DB] Join persistence failed:', err.message);
      }

      sendJson(ws, {
        type: 'welcome',
        id,
        username: id,
        player,
        coins: user.coins,
        inventory: [...(user.inventory || [])],
        resumed,
        officeName: officeMeta.name,
        layout: getActiveLayout(),
        joinUrl: JOIN_URL
      });

      if (!resumed && !msg.silentRejoin) {
        elevatorOpenUntil = now + 2600;
        pushEvent('join', `${player.name} arrived on the elevator!`, { playerId: id });
      } else if ((wasDisconnected || !wasInOffice) && !msg.silentRejoin) {
        pushEvent('rejoin', `${player.name} is back in the office!`, { playerId: id });
      }
      return;
    }

    if (msg.type === 'leave') {
      if (ws.playerId && players.has(ws.playerId)) {
        const id = ws.playerId;
        const leaving = players.get(id);
        persistSinglePlayerPosition(leaving, false);
        touchOfficeUpdatedAt(sqlite, now);
        players.delete(id);
        if (playerSockets.get(id) === ws) {
          playerSockets.delete(id);
        }
        ws.playerId = null;
        pushEvent('leave', `${leaving.name} clocked out of the office.`);
        sendJson(ws, { type: 'left' });
      }
      return;
    }

    // All subsequent commands require an authenticated, joined coworker
    const player = ws.playerId ? players.get(ws.playerId) : null;
    if (!player) return;

    if (msg.type === 'update_avatar') {
      if (!isDbInitialized()) return;
      const ownedSet = getOwnedItemIdSet(player.id);
      const newAvatar = sanitizeAvatar(msg.avatar || msg, player.id, ownedSet);

      player.name = newAvatar.name;
      player.hairStyle = newAvatar.hairStyle;
      player.hairColor = newAvatar.hairColor;
      player.shirtColor = newAvatar.shirtColor;
      player.skinColor = newAvatar.skinColor;
      player.outfitStyle = newAvatar.outfitStyle;
      player.accessory = newAvatar.accessory;
      player.trail = newAvatar.trail;

      try {
        runInTransaction(sqlite, () => {
          sqlite
            .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
            .run(JSON.stringify(newAvatar), now, player.id);
          syncInventoryEquippedFlags(sqlite, player.id, newAvatar);
          touchOfficeUpdatedAt(sqlite, now);
        });
      } catch (err) {
        console.error('[DB] Avatar update failed:', err.message);
      }

      notifyAccountUpdate(player.id);
      return;
    }

    if (msg.type === 'layout_action') {
      if (!isDbInitialized()) return;
      const outcome = applyLayoutAction(player.name || player.id, msg, msg.adminPin || '', player.username || player.id);
      if (!outcome.ok) {
        sendJson(ws, { type: 'layout_error', error: outcome.error });
      }
      return;
    }

    if (msg.type === 'move') {
      if (Number.isFinite(msg.x)) {
        player.x = Math.max(30, Math.min(WORLD_W - 30, msg.x));
      }
      if (Number.isFinite(msg.y)) {
        player.y = Math.max(98, Math.min(WORLD_H - 30, msg.y));
      }
      if (VALID_DIRS.has(msg.dir)) player.dir = msg.dir;
      if (VALID_STATES.has(msg.state)) player.state = msg.state;
      player.deskId =
        player.state === 'working' && Number.isInteger(msg.deskId) && findDeskById(msg.deskId)
          ? msg.deskId
          : -1;
      syncUserPositionFromPlayer(player, false);
      return;
    }

    if (msg.type === 'chat') {
      if (typeof msg.text !== 'string') return;
      const text = msg.text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100);
      if (!text) return;
      player.chat = {
        text,
        expiresAt: now + 6000 // exact 6-second speech bubble
      };
      pushEvent('chat', `${player.name}: "${text.slice(0, 46)}${text.length > 46 ? '…' : ''}"`, {
        playerId: player.id
      });
      return;
    }

    if (msg.type === 'emote') {
      if (msg.emote === 'pet_cat') {
        mochi.state = 'run_to_player';
        mochi.targetPlayerId = player.id;
        player.emote = { type: 'heart', expiresAt: now + 3000 };
        pushEvent('call_cat', `${player.name} called Mochi over!`, { playerId: player.id });
        return;
      }
      if (!VALID_EMOTES.has(msg.emote)) return;
      player.emote = {
        type: msg.emote,
        expiresAt: now + 3500
      };
      if (msg.emote === 'coffee') {
        pushEvent('emote', `${player.name} is craving coffee!`, { playerId: player.id });
      } else if (msg.emote === 'wave') {
        pushEvent('emote', `${player.name} waved hello!`, { playerId: player.id });
      }
      return;
    }

    if (msg.type === 'pet_cat') {
      mochi.state = 'run_to_player';
      mochi.targetPlayerId = player.id;
      player.emote = { type: 'heart', expiresAt: now + 3000 };
      pushEvent('call_cat', `${player.name} called Mochi over!`, { playerId: player.id });
      return;
    }

    if (msg.type === 'throw_plane') {
      if (now - ws.lastPlaneAt < 500) return;
      ws.lastPlaneAt = now;

      let targetX;
      let targetY;
      let toId = null;
      let toName = 'Mochi';

      if (msg.targetId && players.has(msg.targetId) && msg.targetId !== player.id) {
        const target = players.get(msg.targetId);
        targetX = target.x;
        targetY = target.y - 16;
        toId = target.id;
        toName = target.name;
      } else if (msg.targetId === 'mochi') {
        targetX = mochi.x;
        targetY = mochi.y;
        toId = 'mochi';
        toName = 'Mochi';
      } else {
        // Fallback: pick another online player, or toss toward Mochi
        const others = [...players.values()].filter((p) => p.id !== player.id);
        if (others.length > 0) {
          const target = others[Math.floor(Math.random() * others.length)];
          targetX = target.x;
          targetY = target.y - 16;
          toId = target.id;
          toName = target.name;
        } else {
          targetX = mochi.x;
          targetY = mochi.y;
          toId = 'mochi';
          toName = 'Mochi';
        }
      }

      const dist = Math.hypot(targetX - player.x, targetY - player.y);
      const duration = Math.max(700, Math.min(1800, dist * 1.45));

      const plane = {
        id: `pl_${nextPlaneSeq++}`,
        fromId: player.id,
        fromName: player.name,
        toId,
        toName,
        startX: player.x,
        startY: player.y - 20,
        targetX,
        targetY,
        createdAt: now,
        duration,
        impacted: false
      };
      planes.push(plane);

      pushEvent('plane', `${player.name} threw a paper airplane at ${toName}!`, {
        fromId: player.id,
        toId
      });
    }
  });

  ws.on('close', () => {
    // Keep the coworker's pixel avatar right where they left it on TV mode & persist immediately
    if (ws.playerId && players.has(ws.playerId)) {
      if (playerSockets.get(ws.playerId) === ws) {
        playerSockets.delete(ws.playerId);
        const p = players.get(ws.playerId);
        p.connected = false;
        p.lastSeenAt = Date.now();
        if (p.state === 'walk') {
          p.state = 'idle';
        }
        persistSinglePlayerPosition(p, true);
      }
    }
  });
});

// Clean up silently dropped connections (e.g. mobile sleep)
const heartbeatInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 15000);
if (typeof heartbeatInterval.unref === 'function') heartbeatInterval.unref();

// 20Hz Simulation & World State Broadcast Loop
let lastTick = Date.now();
const simInterval = setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.15, (now - lastTick) / 1000);
  lastTick = now;

  updateMochi(dt, now);
  updateRoomba(dt);
  updateCoffeeDrone(dt, now);
  updatePlanes(now);
  tickDeskWorkRewards(dt * 1000, now);

  if (wss.clients.size > 0) {
    broadcast(serializeState(now));
  }
}, TICK_MS);
if (typeof simInterval.unref === 'function') simInterval.unref();

wss.on('close', () => {
  clearInterval(heartbeatInterval);
  clearInterval(simInterval);
});

// Load persistent SQLite database (or auto-migrate legacy office-db.json)
const startupDbInfo = loadDbFromDisk({ silent: require.main === module });

// Graceful shutdown: flush positions, WAL checkpoint TRUNCATE, and close SQLite cleanly
function gracefulShutdown(signal) {
  console.log(`\n[Server] Received ${signal}, flushing SQLite database...`);
  try {
    flushDirtyPositions();
    closeSqliteSafely();
  } catch (err) {
    console.error('[DB] Shutdown flush failed:', err.message);
  }
  clearInterval(heartbeatInterval);
  clearInterval(simInterval);
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 2000).unref();
}

if (require.main === module) {
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  server.listen(PORT, '0.0.0.0', () => {
    const { showStartupDashboard } = require('./banner');
    showStartupDashboard({
      port: PORT,
      baseUrl: BASE_URL,
      joinUrl: JOIN_URL,
      dbPath: DB_PATH,
      dbInfo: startupDbInfo
    });
  });
}

module.exports = {
  app,
  server,
  wss,
  DB_PATH,
  SHOP_CATALOG,
  FURNITURE_SPECS,
  getNpcObstacles: () => NPC_OBSTACLES,
  loadDbFromDisk,
  closeSqliteSafely,
  flushDirtyPositions,
  adjustUserCoins,
  transferCoins,
  purchaseInventoryItem,
  applyLayoutAction,
  getUserByUsername,
  getUserInventory
};
