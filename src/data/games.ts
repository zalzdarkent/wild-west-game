export type GameId =
  | 'cafe-billiard'
  | 'hexa-territory'
  | 'bounce-pinball'
  | 'saloon-quick-draw'
  | 'saloon-dart-throw'
  | 'prairie-archery'
  | 'high-noon-duel'
  | 'five-finger-fillet'
  | 'horseshoe-toss'
  | 'liars-dice'
  | 'lasso-wrangler'
  | 'saloon-blackjack'
  | 'connect-4'
  | 'rhythm-barista'
  | 'drift-meja-mini'
  | 'laser-mirror'
  | 'memory-flip-duel';

export type PlayerSupport = '1P' | '2P' | '1P/2P';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface GameDefinition {
  id: GameId;
  title: string;
  subtitle: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  controlsHint: {
    id: string;
    en: string;
  };
  players: PlayerSupport;
  supports2P: boolean;
  unlockedByDefault: boolean;
  isFullPlayable: boolean;
  hidden?: boolean;
  accentColor: string;
  category: {
    id: string;
    en: string;
  };
}

export const GAMES: GameDefinition[] = [
  {
    id: 'cafe-billiard',
    title: 'Cafe Billiard 8-Ball',
    subtitle: {
      id: 'Billiard 8-Ball klasik di meja kafe',
      en: 'Classic 8-Ball pool on a cafe table',
    },
    description: {
      id: 'Mainkan billiard 8-Ball autentik dengan fisika pantulan realistis, panduan bidikan ghost-ball, sistem Solids vs Stripes, dan Ball-in-Hand.',
      en: 'Play authentic 8-Ball pool with realistic ball physics, ghost-ball aim guides, Solids vs Stripes rules, and Ball-in-Hand.',
    },
    controlsHint: {
      id: 'Tarik & arahkan stik dari bola putih untuk mengatur kekuatan pukulan, lalu lepas untuk menyodok!',
      en: 'Drag back from the cue ball to aim and set shot power, then release to strike!',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: true,
    hidden: true,
    accentColor: '#1B5E3F',
    category: { id: 'Olahraga Meja', en: 'Table Sports' },
  },
  {
    id: 'hexa-territory',
    title: 'Hexa Territory',
    subtitle: {
      id: 'Rebut wilayah papan heksagonal',
      en: 'Claim the hexagonal board',
    },
    description: {
      id: 'Strategi giliran di papan heksagonal. Gandakan atau lompatkan bidak untuk merebut semua petak lawan di sekitarnya.',
      en: 'Turn-based strategy on a hex grid. Clone or jump your tile to convert all adjacent opponent tiles.',
    },
    controlsHint: {
      id: 'Pilih bidak milikmu lalu klik petak hijau (ganda) atau kuning (lompat)',
      en: 'Select your tile, then click a green hex (clone) or amber hex (jump)',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: true,
    hidden: true,
    accentColor: '#5A7D5B',
    category: { id: 'Strategi Papan', en: 'Board Strategy' },
  },
  {
    id: 'bounce-pinball',
    title: 'Bounce Pinball',
    subtitle: {
      id: 'Pinball meja retro & kombo bumper',
      en: 'Retro tabletop pinball & combos',
    },
    description: {
      id: 'Tarik pelontar, kendalikan flipper kiri & kanan, hantam bumper kopi untuk pengganda skor dengan 3 bola per ronde.',
      en: 'Pull the plunger, control left & right flippers, and chain cafe bumper multipliers across 3 balls.',
    },
    controlsHint: {
      id: 'A / Panah Kiri = Flipper Kiri • D / Panah Kanan = Flipper Kanan • Spasi = Pelontar',
      en: 'A / Left Arrow = Left Flipper • D / Right Arrow = Right Flipper • Space = Plunger',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: true,
    isFullPlayable: true,
    hidden: true,
    accentColor: '#D99B26',
    category: { id: 'Arcade Klasik', en: 'Classic Arcade' },
  },
  {
    id: 'saloon-quick-draw',
    title: 'Saloon Quick Draw',
    subtitle: {
      id: 'Tembak target koboi di bar Wild West',
      en: 'Wild West saloon shooting gallery',
    },
    description: {
      id: 'Tembak target papan kayu bandit & botol kaca sebelum waktu habis! Hindari papan bintang sheriff dan isi ulang peluru tepat waktu.',
      en: 'Shoot pop-up bandit boards & glass bottles before time runs out! Spare sheriff badges and reload cleanly to keep your streak.',
    },
    controlsHint: {
      id: 'Klik / Tap target untuk menembak • R atau tombol Reload untuk isi ulang 6 peluru',
      en: 'Click / Tap targets to fire • Press R or Reload button to refill 6 rounds',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: true,
    isFullPlayable: true,
    accentColor: '#B84A32',
    category: { id: 'Wild West • Tembak', en: 'Wild West • Shooter' },
  },
  {
    id: 'saloon-dart-throw',
    title: 'Saloon Dart Throw',
    subtitle: {
      id: 'Lempar arrow ke papan target bar',
      en: 'Tavern dartboard arrow throw',
    },
    description: {
      id: 'Lempar anak panah (dart) ke papan target kayu 20-sektor! Incar Bullseye emas & ring Double/Triple di mode 1P atau duel 2P.',
      en: 'Throw arrows at a classic 20-sector saloon dartboard! Aim for the gold Bullseye & Double/Triple rings solo or in 2P duel.',
    },
    controlsHint: {
      id: 'Klik / Tap / Spasi saat bidikan tepat di tengah untuk melempar arrow (6 lemparan)',
      en: 'Click / Tap / Space when the crosshair aligns to throw your arrow (6 throws)',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: true,
    accentColor: '#A6632C',
    category: { id: 'Wild West • Dart', en: 'Wild West • Darts' },
  },
  {
    id: 'prairie-archery',
    title: 'Prairie Archery',
    subtitle: {
      id: 'Memanah target di padang rumput barat',
      en: 'Wild West wind-arc bow & arrow',
    },
    description: {
      id: 'Tarik tali busur untuk mengatur sudut & kekuatan tembakan! Perhitungkan arah angin padang rumput untuk menembus tengah target.',
      en: 'Draw the bowstring to control angle and power! Read the prairie wind carefully to land dead-center bullseyes.',
    },
    controlsHint: {
      id: 'Tekan & tarik mundur di area kiri layar untuk membidik busur, lalu lepas untuk memanah!',
      en: 'Press & pull back on the screen to aim your bow, then release to shoot!',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: true,
    isFullPlayable: true,
    accentColor: '#7A5835',
    category: { id: 'Wild West • Panah', en: 'Wild West • Archery' },
  },
  {
    id: 'high-noon-duel',
    title: 'High Noon Duel',
    subtitle: {
      id: 'Duel tembak cepat 1v1 di jalan kota koboi',
      en: '1v1 sunset street quick-draw duel',
    },
    description: {
      id: 'Berdiri berhadapan di jalan berdebu, tunggu sinyal DRAW!, lalu adu cepat menarik pelatuk sebelum lawan menembak duluan.',
      en: 'Face off on a dusty frontier street, wait for the DRAW! bell, and out-draw your rival in a split-second showdown.',
    },
    controlsHint: {
      id: 'WASD gerak/lompat/tunduk • Shift Roll menghindar • Klik Mouse bidik & tembak • E Dead-Eye • R Reload',
      en: 'WASD move/jump/crouch • Shift Dodge-Roll • Click aim & shoot • E Dead-Eye • R Reload',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: true,
    accentColor: '#B84A32',
    category: { id: 'Wild West • Duel', en: 'Wild West • Duel' },
  },
  {
    id: 'five-finger-fillet',
    title: 'Five Finger Fillet',
    subtitle: {
      id: 'Tusuk sela jari ritmis di meja bar saloon',
      en: 'Rhythmic saloon table knife-between-fingers',
    },
    description: {
      id: 'Tusukkan pisau ke sela-sela jari sesuai irama pola secepat mungkin tanpa mengenai tangan!',
      en: 'Tap the rhythm pattern to stab between your spread fingers faster each round without nicking a finger!',
    },
    controlsHint: {
      id: 'Tombol 1–5 atau tap celah jari yang menyala tepat pada ketukan',
      en: 'Press 1–5 or tap the highlighted finger gaps on the beat',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: false,
    accentColor: '#8C1F1A',
    category: { id: 'Wild West • Ritme', en: 'Wild West • Rhythm' },
  },
  {
    id: 'horseshoe-toss',
    title: 'Horseshoe Toss',
    subtitle: {
      id: 'Lempar tapal kuda ke pasak pasir saloon',
      en: 'Backyard saloon horseshoe ringer toss',
    },
    description: {
      id: 'Lempar tapal kuda besi agar melingkari pasak (Ringer) di halaman belakang saloon sambil membaca arah angin.',
      en: 'Toss iron horseshoes onto the sandy saloon pit stake and score Ringers across 5 rounds.',
    },
    controlsHint: {
      id: 'Tarik & lepas ke arah pasak untuk mengatur arah dan tenaga lemparan',
      en: 'Drag & release toward the stake to aim and set throw power',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: false,
    accentColor: '#A6632C',
    category: { id: 'Wild West • Lempar', en: 'Wild West • Toss' },
  },
  {
    id: 'liars-dice',
    title: "Liar's Dice",
    subtitle: {
      id: 'Adu gertak dadu khas bar Wild West',
      en: 'Classic saloon bluffing dice showdown',
    },
    description: {
      id: 'Kocok 5 dadu di balik gelas kulit, tebak jumlah mata dadu di meja, atau tuduh lawan berbohong (LIAR!).',
      en: 'Shake 5 dice under your leather cup, bid on table totals, or call LIAR! on your rival.',
    },
    controlsHint: {
      id: 'Kocok gelas, pilih tebakan jumlah & angka dadu, atau tekan LIAR!',
      en: 'Shake cup, raise the bid, or call LIAR!',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: true,
    isFullPlayable: false,
    accentColor: '#7A5835',
    category: { id: 'Wild West • Strategi', en: 'Wild West • Bluff' },
  },
  {
    id: 'lasso-wrangler',
    title: 'Lasso Wrangler',
    subtitle: {
      id: 'Putar & lempar laso menjerat target bergerak',
      en: 'Spin & throw your lasso at moving ranch targets',
    },
    description: {
      id: 'Putar tali laso untuk mengatur jangkauan lalu lempar tepat waktu untuk menangkap target sapi kayu & kuda liar.',
      en: 'Hold to spin your rope lasso and release at the right moment to rope moving ranch targets.',
    },
    controlsHint: {
      id: 'Tahan untuk memutar laso, arahkan ke depan target, lalu lepas',
      en: 'Hold to spin lasso, lead the target, and release to throw',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: true,
    isFullPlayable: false,
    accentColor: '#C87A32',
    category: { id: 'Wild West • Ketangkasan', en: 'Wild West • Arcade' },
  },
  {
    id: 'saloon-blackjack',
    title: 'Saloon Blackjack 21',
    subtitle: {
      id: 'Adu kartu 21 melawan bandar koboi',
      en: 'Classic 21 card game vs saloon dealer',
    },
    description: {
      id: 'Dapatkan nilai kartu mendekati 21 tanpa bust melawan bandar saloon dengan taruhan koin simulasi.',
      en: 'Beat the saloon dealer to 21 without busting using simulated frontier chips.',
    },
    controlsHint: {
      id: 'Pilih HIT, STAND, atau DOUBLE untuk mengalahkan bandar',
      en: 'Choose HIT, STAND, or DOUBLE to beat the dealer',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: true,
    isFullPlayable: false,
    accentColor: '#3E6B48',
    category: { id: 'Wild West • Kartu', en: 'Wild West • Cards' },
  },
  {
    id: 'connect-4',
    title: 'Connect 4',
    subtitle: {
      id: 'Susun 4 koin kafe sejajar',
      en: 'Align 4 cafe tokens in a row',
    },
    description: {
      id: 'Adu cepat menyusun 4 koin sejajar secara vertikal, horizontal, atau diagonal di rak kayu kafe.',
      en: 'Race to line up 4 wooden cafe tokens vertically, horizontally, or diagonally.',
    },
    controlsHint: {
      id: 'Klik kolom untuk menjatuhkan koin (1P vs AI / 2P Lokal)',
      en: 'Click a column to drop your token (1P vs AI / 2P Local)',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: false,
    isFullPlayable: false,
    hidden: true,
    accentColor: '#C85A32',
    category: { id: 'Strategi Cepat', en: 'Quick Strategy' },
  },
  {
    id: 'rhythm-barista',
    title: 'Rhythm Barista',
    subtitle: {
      id: 'Racik kopi sesuai ketukan musik',
      en: 'Brew coffee to the diner beat',
    },
    description: {
      id: 'Ketuk irama yang tepat saat biji kopi dan susu jatuh ke cangkir untuk menciptakan latte sempurna.',
      en: 'Tap on the beat as espresso shots and milk pours align with the cafe groove.',
    },
    controlsHint: {
      id: 'Tombol D / F / J / K atau ketuk jalur irama saat tepat di garis',
      en: 'Press D / F / J / K or tap lanes right on the beat line',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: false,
    isFullPlayable: false,
    hidden: true,
    accentColor: '#8A5A44',
    category: { id: 'Ritme Musik', en: 'Music Rhythm' },
  },
  {
    id: 'drift-meja-mini',
    title: 'Drift Meja Mini',
    subtitle: {
      id: 'Balap mobil RC di meja kafe',
      en: 'Top-down RC racing on cafe tables',
    },
    description: {
      id: 'Nge-drift keliling lintasan meja kayu melewati rintangan cangkir, piring donat, dan buku menu.',
      en: 'Drift around wooden tabletop tracks dodging coffee mugs, pastry plates, and menu stands.',
    },
    controlsHint: {
      id: 'Panah / WASD untuk belok & gas (2P: WASD vs Panah)',
      en: 'Arrow keys / WASD to steer & accelerate (2P: WASD vs Arrows)',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: false,
    isFullPlayable: false,
    hidden: true,
    accentColor: '#B84A39',
    category: { id: 'Balap Mini', en: 'Mini Racing' },
  },
  {
    id: 'laser-mirror',
    title: 'Laser Mirror',
    subtitle: {
      id: 'Pantulkan sinar ke kristal target',
      en: 'Reflect the amber beam to target',
    },
    description: {
      id: 'Putar cermin kuningan di atas papan untuk memantulkan cahaya hangat menuju lentera target.',
      en: 'Rotate brass mirrors across the board to guide the warm light beam into the target lantern.',
    },
    controlsHint: {
      id: 'Klik cermin untuk memutar sudut pantulan 45 derajat',
      en: 'Click mirrors to rotate reflection angles by 45 degrees',
    },
    players: '1P',
    supports2P: false,
    unlockedByDefault: false,
    isFullPlayable: false,
    hidden: true,
    accentColor: '#D99B26',
    category: { id: 'Puzzle Logika', en: 'Logic Puzzle' },
  },
  {
    id: 'memory-flip-duel',
    title: 'Memory Flip Duel',
    subtitle: {
      id: 'Adu cepat cocokkan kartu coaster',
      en: 'Match cafe coaster pairs fast',
    },
    description: {
      id: 'Buka dan ingat posisi ilustrasi kue & kopi di balik coaster. Adu cepat melawan waktu atau duel 2 pemain.',
      en: 'Flip and remember pastry & coffee coasters. Beat the clock solo or duel a friend.',
    },
    controlsHint: {
      id: 'Klik dua coaster untuk mencari pasangan gambar yang sama',
      en: 'Click two coasters to uncover matching cafe emblems',
    },
    players: '1P/2P',
    supports2P: true,
    unlockedByDefault: false,
    isFullPlayable: false,
    hidden: true,
    accentColor: '#5A7D5B',
    category: { id: 'Memori & Duel', en: 'Memory & Duel' },
  },
];

export const VISIBLE_GAMES: GameDefinition[] = GAMES.filter((g) => !g.hidden);

export const DEFAULT_UNLOCKED_GAME_IDS: GameId[] = GAMES.filter(
  (g) => g.unlockedByDefault
).map((g) => g.id);

export function getGameById(id: GameId): GameDefinition {
  const found = GAMES.find((g) => g.id === id);
  if (!found) {
    throw new Error(`Unknown game id: ${id}`);
  }
  return found;
}
