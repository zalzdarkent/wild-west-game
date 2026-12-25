import { getGameById, type GameId } from './games';

export type SkinRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface SkinPalette {
  primary: string;
  secondary: string;
  accent: string;
  surface: string;
  highlight: string;
  particle: string;
}

export interface SkinDefinition {
  id: string;
  gameId: GameId;
  name: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  rarity: SkinRarity;
  priceStars: number; // 0 for default starter skin, 2★ to 12★ for shop skins
  isDefault?: boolean;
  palette: SkinPalette;
}

export const SKINS: SkinDefinition[] = [
  // ================= Cafe Billiard 8-Ball =================
  {
    id: 'billiard-classic-green',
    gameId: 'cafe-billiard',
    name: { id: 'Meja Turnamen Hijau', en: 'Classic Tournament Green' },
    description: {
      id: 'Kain laken hijau zamrud klasik dengan bingkai kayu walnut & stik maple.',
      en: 'Classic emerald tournament felt with walnut rails and a maple cue.',
    },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: {
      primary: '#4A2C1D',
      secondary: '#D99B26',
      accent: '#E6C280',
      surface: '#1C5D3E',
      highlight: '#277850',
      particle: '#F5E6C8',
    },
  },
  {
    id: 'billiard-burgundy-lounge',
    gameId: 'cafe-billiard',
    name: { id: 'Lounge Merah Anggur', en: 'Burgundy Lounge Felt' },
    description: {
      id: 'Kain merah marun ala kafe vintage dengan sudut kuningan hangat.',
      en: 'Vintage cafe burgundy cloth paired with brushed brass corners.',
    },
    rarity: 'rare',
    priceStars: 4,
    palette: {
      primary: '#3B231A',
      secondary: '#D99B26',
      accent: '#F0D399',
      surface: '#6B242B',
      highlight: '#853038',
      particle: '#F2C14E',
    },
  },
  {
    id: 'billiard-midnight-navy',
    gameId: 'cafe-billiard',
    name: { id: 'Biru Turnamen Malam', en: 'Midnight Tournament Navy' },
    description: {
      id: 'Laken biru dongker profesional dengan rel espresso gelap & inlay gading.',
      en: 'Pro slate-navy tournament cloth with dark espresso rails and ivory inlays.',
    },
    rarity: 'epic',
    priceStars: 7,
    palette: {
      primary: '#2A1D17',
      secondary: '#C9D6E3',
      accent: '#EAB344',
      surface: '#1D3B55',
      highlight: '#295073',
      particle: '#9EC5E8',
    },
  },
  {
    id: 'billiard-royal-velvet',
    gameId: 'cafe-billiard',
    name: { id: 'Beludru Emas VIP', en: 'Royal Gold & Velvet' },
    description: {
      id: 'Meja eksklusif laken arang beludru dengan kantong emas & stik berlapis kuningan.',
      en: 'Exclusive charcoal-velvet deck with gilded pockets and brass-inlaid cue.',
    },
    rarity: 'legendary',
    priceStars: 12,
    palette: {
      primary: '#1E1511',
      secondary: '#EAB344',
      accent: '#FFF0C2',
      surface: '#262220',
      highlight: '#36302D',
      particle: '#FFD25A',
    },
  },

  // ================= Hexa Territory =================
  {
    id: 'hexa-terracotta-matcha',
    gameId: 'hexa-territory',
    name: { id: 'Terracotta & Matcha', en: 'Terracotta & Matcha' },
    description: {
      id: 'Ubin keramik kafe klasik berwarna terracotta vs matcha.',
      en: 'Classic cafe ceramic tiles in terracotta vs matcha.',
    },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: {
      primary: '#C85A32',
      secondary: '#5A7D5B',
      accent: '#D99B26',
      surface: '#EFE5D3',
      highlight: '#FFFBF2',
      particle: '#C85A32',
    },
  },
  {
    id: 'hexa-espresso-oat',
    gameId: 'hexa-territory',
    name: { id: 'Espresso & Susu Oat', en: 'Espresso & Oat Milk' },
    description: {
      id: 'Kontras biji kopi panggang gelap melawan busa susu hangat.',
      en: 'Dark roasted espresso tiles against warm oat foam.',
    },
    rarity: 'rare',
    priceStars: 3,
    palette: {
      primary: '#3C261D',
      secondary: '#C99E6B',
      accent: '#D99B26',
      surface: '#E9DFD1',
      highlight: '#FAF4EB',
      particle: '#C99E6B',
    },
  },
  {
    id: 'hexa-diner-berry',
    gameId: 'hexa-territory',
    name: { id: 'Diner Berry & Mint', en: 'Diner Berry & Mint' },
    description: {
      id: 'Nuansa milkshake stroberi retro dan es krim mint.',
      en: 'Retro strawberry milkshake vs cool diner mint tiles.',
    },
    rarity: 'epic',
    priceStars: 6,
    palette: {
      primary: '#B8405E',
      secondary: '#3F8E7F',
      accent: '#E8B84B',
      surface: '#F4E9E6',
      highlight: '#FFF8F7',
      particle: '#E06C88',
    },
  },
  {
    id: 'hexa-royal-brass',
    gameId: 'hexa-territory',
    name: { id: 'Kuningan & Beludru', en: 'Royal Brass & Velvet' },
    description: {
      id: 'Ubin kuningan antik berpadu hijau zamrud mewah.',
      en: 'Antique brushed brass tiles paired with deep emerald.',
    },
    rarity: 'legendary',
    priceStars: 11,
    palette: {
      primary: '#D99B26',
      secondary: '#28594E',
      accent: '#F5D37E',
      surface: '#2A201B',
      highlight: '#FFF3D1',
      particle: '#EAB344',
    },
  },

  // ================= Bounce Pinball =================
  {
    id: 'pinball-chrome-oak',
    gameId: 'bounce-pinball',
    name: { id: 'Krom & Kayu Ek', en: 'Chrome & Oak Table' },
    description: {
      id: 'Meja pinball kayu ek hangat dengan bola baja krom.',
      en: 'Warm oak wood playfield with classic chrome steel ball.',
    },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: {
      primary: '#C85A32',
      secondary: '#5A7D5B',
      accent: '#D99B26',
      surface: '#2B1F19',
      highlight: '#E8EDF0',
      particle: '#F0B654',
    },
  },
  {
    id: 'pinball-matcha-mint',
    gameId: 'bounce-pinball',
    name: { id: 'Kabinet Matcha Mint', en: 'Matcha Mint Cabinet' },
    description: {
      id: 'Meja hijau teh lembut dengan bumper krim & bola giok.',
      en: 'Soft tea-green table with cream bumpers and jade ball.',
    },
    rarity: 'rare',
    priceStars: 4,
    palette: {
      primary: '#5A7D5B',
      secondary: '#E6B566',
      accent: '#D97B59',
      surface: '#1F2B22',
      highlight: '#DDF2DF',
      particle: '#8FC490',
    },
  },
  {
    id: 'pinball-ruby-jukebox',
    gameId: 'bounce-pinball',
    name: { id: 'Jukebox Rubi 1958', en: '1958 Ruby Jukebox' },
    description: {
      id: 'Merah marun klasik ala jukebox diner dengan kilau hangat.',
      en: 'Classic diner burgundy cabinet with warm brass trims.',
    },
    rarity: 'epic',
    priceStars: 8,
    palette: {
      primary: '#B83A3A',
      secondary: '#D99B26',
      accent: '#F2D399',
      surface: '#2A1618',
      highlight: '#FFE6E6',
      particle: '#E86A58',
    },
  },
  {
    id: 'pinball-golden-roast',
    gameId: 'bounce-pinball',
    name: { id: 'Master Roast Emas', en: 'Golden Roast Master' },
    description: {
      id: 'Bola emas murni dengan percikan bara kopi dan meja espresso.',
      en: 'Solid gold pinball with ember trails on a dark roast deck.',
    },
    rarity: 'legendary',
    priceStars: 12,
    palette: {
      primary: '#EAB344',
      secondary: '#C85A32',
      accent: '#FFF0C2',
      surface: '#1A130F',
      highlight: '#FFE28A',
      particle: '#FFD25A',
    },
  },

  // ================= Saloon Quick Draw =================
  {
    id: 'quickdraw-oak-saloon',
    gameId: 'saloon-quick-draw',
    name: { id: 'Saloon Kayu Ek', en: 'Oak Saloon Gallery' },
    description: { id: 'Panggung kayu ek hangat dengan revolver besi klasik.', en: 'Warm oak saloon stage with a classic iron revolver.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#8F4C2E', secondary: '#D99B26', accent: '#C85A32', surface: '#3B271D', highlight: '#F7E7CE', particle: '#F2C14E' },
  },
  {
    id: 'quickdraw-sunset-mesa',
    gameId: 'saloon-quick-draw',
    name: { id: 'Senja Mesa Merah', en: 'Red Mesa Sunset' },
    description: { id: 'Langit senja ngarai barat dengan target terracotta.', en: 'Crimson canyon dusk backdrop with terracotta targets.' },
    rarity: 'rare',
    priceStars: 4,
    palette: { primary: '#B84A32', secondary: '#E8A85C', accent: '#5A7D5B', surface: '#4A231E', highlight: '#FFE4C4', particle: '#FFAA5A' },
  },
  {
    id: 'quickdraw-gold-sheriff',
    gameId: 'saloon-quick-draw',
    name: { id: 'Sheriff Emas 1889', en: '1889 Gold Sheriff' },
    description: { id: 'Nuansa hitam-emas mewah dengan percikan tembakan terang.', en: 'Luxury dark walnut & brass sheriff edition.' },
    rarity: 'legendary',
    priceStars: 10,
    palette: { primary: '#D99B26', secondary: '#FFF0C2', accent: '#C85A32', surface: '#1E1612', highlight: '#FFE28A', particle: '#FFD25A' },
  },

  // ================= Saloon Dart Throw =================
  {
    id: 'dart-classic-pub',
    gameId: 'saloon-dart-throw',
    name: { id: 'Papan Saloon Klasik', en: 'Classic Saloon Board' },
    description: { id: 'Papan serat alami krem-hitam dengan ring merah & hijau.', en: 'Traditional bristle board with crimson & sage rings.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#B83A3A', secondary: '#3E6B48', accent: '#D99B26', surface: '#2E2019', highlight: '#F2E6D2', particle: '#EAB344' },
  },
  {
    id: 'dart-copper-west',
    gameId: 'saloon-dart-throw',
    name: { id: 'Tembaga & Gurun', en: 'Copper & Desert' },
    description: { id: 'Cincin tembaga antik berpadu pasir ngarai hangat.', en: 'Antique copper rings paired with warm desert sandstone.' },
    rarity: 'rare',
    priceStars: 4,
    palette: { primary: '#C85A32', secondary: '#5A7D5B', accent: '#EAB344', surface: '#261B15', highlight: '#F5E8D6', particle: '#F0B654' },
  },

  // ================= Prairie Archery =================
  {
    id: 'archery-high-noon',
    gameId: 'prairie-archery',
    name: { id: 'Padang Siang Terik', en: 'High Noon Prairie' },
    description: { id: 'Langit siang hangat & target jerami klasik Wild West.', en: 'Warm golden-hour prairie sky & classic straw target.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#C85A32', secondary: '#5A7D5B', accent: '#D99B26', surface: '#E8CFA8', highlight: '#FFF6E5', particle: '#EAB344' },
  },
  {
    id: 'archery-canyon-dusk',
    gameId: 'prairie-archery',
    name: { id: 'Senja Ngarai Kaktus', en: 'Canyon Dusk Range' },
    description: { id: 'Siluet kaktus & langit jingga kemerahan saat senja.', en: 'Warm sunset canyon range with amber target rings.' },
    rarity: 'epic',
    priceStars: 6,
    palette: { primary: '#B83E2E', secondary: '#D99B26', accent: '#3D5E45', surface: '#D99566', highlight: '#FFE8CC', particle: '#FFD25A' },
  },

  // ================= Starter & Shop Skins for Unlockable Games =================
  {
    id: 'c4-wood-classic',
    gameId: 'connect-4',
    name: { id: 'Rak Kayu Kafe', en: 'Cafe Wood Rack' },
    description: { id: 'Koin terracotta dan krem oat klasik.', en: 'Classic terracotta and oat cream tokens.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#C85A32', secondary: '#E6B566', accent: '#5A7D5B', surface: '#3C281E', highlight: '#FFFBF2', particle: '#E6B566' },
  },
  {
    id: 'c4-copper-mint',
    gameId: 'connect-4',
    name: { id: 'Tembaga & Mint', en: 'Copper & Mint' },
    description: { id: 'Koin tembaga mengkilap vs koin hijau mint.', en: 'Polished copper tokens vs fresh mint tokens.' },
    rarity: 'rare',
    priceStars: 2,
    palette: { primary: '#B86B3E', secondary: '#5A7D5B', accent: '#EAB344', surface: '#2B221D', highlight: '#FFF6E8', particle: '#739E74' },
  },
  {
    id: 'rhythm-vinyl-classic',
    gameId: 'rhythm-barista',
    name: { id: 'Vinyl Lo-Fi Kafe', en: 'Lo-Fi Cafe Vinyl' },
    description: { id: 'Piringan hitam hangat dengan ketukan emas.', en: 'Warm vinyl platter with golden beat notes.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#C85A32', secondary: '#D99B26', accent: '#5A7D5B', surface: '#261D18', highlight: '#F7F1E5', particle: '#D99B26' },
  },
  {
    id: 'drift-retro-coupe',
    gameId: 'drift-meja-mini',
    name: { id: 'RC Retro Coupe', en: 'Retro RC Coupe' },
    description: { id: 'Mobil RC merah bata dengan garis balap krem.', en: 'Terracotta RC coupe with cream racing stripes.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#C85A32', secondary: '#5A7D5B', accent: '#D99B26', surface: '#EFE5D3', highlight: '#FFFBF2', particle: '#C85A32' },
  },
  {
    id: 'laser-brass-prism',
    gameId: 'laser-mirror',
    name: { id: 'Prisma Kuningan', en: 'Brass Prism' },
    description: { id: 'Cermin kuningan retro dengan sinar amber hangat.', en: 'Retro brass mirrors with warm amber light.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#D99B26', secondary: '#C85A32', accent: '#5A7D5B', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'high-noon-sunset',
    gameId: 'high-noon-duel',
    name: { id: 'Senja High Noon', en: 'High Noon Sunset' },
    description: { id: 'Jalan berdebu bernuansa senja keemasan.', en: 'Golden-hour dusty frontier street showdown.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#B84A32', secondary: '#7A5835', accent: '#D99B26', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'fillet-oak-table',
    gameId: 'five-finger-fillet',
    name: { id: 'Meja Oak Saloon', en: 'Saloon Oak Table' },
    description: { id: 'Meja kayu ek tua dengan pisau baja.', en: 'Weathered oak tabletop with steel Bowie knife.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#8C1F1A', secondary: '#7A5835', accent: '#D99B26', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'horseshoe-forged-iron',
    gameId: 'horseshoe-toss',
    name: { id: 'Besi Tempa', en: 'Forged Iron' },
    description: { id: 'Tapal kuda besi klasik di kotak pasir.', en: 'Classic forged-iron horseshoes on dusty sand.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#A6632C', secondary: '#567350', accent: '#D99B26', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'liars-leather-cup',
    gameId: 'liars-dice',
    name: { id: 'Gelas Kulit Koboi', en: 'Cowboy Leather Cup' },
    description: { id: 'Gelas kulit cokelat dan dadu gading.', en: 'Stitched brown leather cup with ivory dice.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#7A5835', secondary: '#8C1F1A', accent: '#D99B26', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'lasso-hemp-rope',
    gameId: 'lasso-wrangler',
    name: { id: 'Tali Rami Klasik', en: 'Classic Hemp Rope' },
    description: { id: 'Tali laso rami di kandang peternakan.', en: 'Traditional hemp rope in a sunlit ranch corral.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#C87A32', secondary: '#567350', accent: '#D99B26', surface: '#241B17', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'blackjack-green-felt',
    gameId: 'saloon-blackjack',
    name: { id: 'Felt Hijau Saloon', en: 'Saloon Green Felt' },
    description: { id: 'Meja kartu felt hijau klasik.', en: 'Classic green felt saloon card table.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#3E6B48', secondary: '#8C1F1A', accent: '#D99B26', surface: '#1E2D22', highlight: '#FFF3C4', particle: '#EAB344' },
  },
  {
    id: 'memory-pastry-deck',
    gameId: 'memory-flip-duel',
    name: { id: 'Dek Coaster Kue', en: 'Pastry Coaster Deck' },
    description: { id: 'Coaster kertas karton bergambar sajian kafe.', en: 'Cardboard coasters stamped with bakery emblems.' },
    rarity: 'common',
    priceStars: 0,
    isDefault: true,
    palette: { primary: '#5A7D5B', secondary: '#C85A32', accent: '#D99B26', surface: '#FFFBF2', highlight: '#F7F1E5', particle: '#5A7D5B' },
  },
];

export const DEFAULT_OWNED_SKIN_IDS: string[] = SKINS.filter((s) => s.isDefault).map((s) => s.id);

export const DEFAULT_EQUIPPED_SKINS: Record<GameId, string> = {
  'cafe-billiard': 'billiard-classic-green',
  'hexa-territory': 'hexa-terracotta-matcha',
  'bounce-pinball': 'pinball-chrome-oak',
  'saloon-quick-draw': 'quickdraw-oak-saloon',
  'saloon-dart-throw': 'dart-classic-pub',
  'prairie-archery': 'archery-high-noon',
  'high-noon-duel': 'high-noon-sunset',
  'five-finger-fillet': 'fillet-oak-table',
  'horseshoe-toss': 'horseshoe-forged-iron',
  'liars-dice': 'liars-leather-cup',
  'lasso-wrangler': 'lasso-hemp-rope',
  'saloon-blackjack': 'blackjack-green-felt',
  'connect-4': 'c4-wood-classic',
  'rhythm-barista': 'rhythm-vinyl-classic',
  'drift-meja-mini': 'drift-retro-coupe',
  'laser-mirror': 'laser-brass-prism',
  'memory-flip-duel': 'memory-pastry-deck',
};

export const GACHA_POOL_SKINS: SkinDefinition[] = SKINS.filter(
  (s) => !s.isDefault && getGameById(s.gameId).isFullPlayable
);

export function getSkinsForGame(gameId: GameId): SkinDefinition[] {
  return SKINS.filter((s) => s.gameId === gameId);
}

export function getSkinById(skinId: string): SkinDefinition | undefined {
  return SKINS.find((s) => s.id === skinId);
}
