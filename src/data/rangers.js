export const RANGERS = [
  {
    id: 'red',
    name: 'Red Samurai Ranger',
    civilianName: 'Jayden Shiba',
    shortName: 'Red',
    element: 'Fire',
    kanji: '火',
    romaji: 'HI (FIRE)',
    color: '#e6192e',
    accent: '#ff7b00',
    glow: '#ff4500',
    suitHex: 0xd91424,
    glowHex: 0xff5500,
    unlockedByDefault: true,
    unlockWave: 1,
    unlockCost: 0,
    weaponName: 'Spin Sword + Fire Smasher',
    weaponType: 'greatsword',
    specialName: 'Blazing Strike',
    specialDesc: 'Spins the Fire Disk to unleash a scorching 3D Fire Tornado & Flaming Wave.',
    zordName: 'Lion Folding Zord',
    stats: {
      hp: 120,
      atk: 26,
      speed: 1.05,
      symbolRate: 1.15
    },
    // Normalized [0..1] stroke polyline coordinates for 火 (Fire)
    strokes: [
      [[0.26, 0.36], [0.18, 0.54]],
      [[0.76, 0.34], [0.64, 0.52]],
      [[0.50, 0.16], [0.50, 0.52], [0.36, 0.72], [0.18, 0.86]],
      [[0.50, 0.54], [0.66, 0.72], [0.84, 0.86]]
    ]
  },
  {
    id: 'blue',
    name: 'Blue Samurai Ranger',
    civilianName: 'Kevin',
    shortName: 'Blue',
    element: 'Water',
    kanji: '水',
    romaji: 'MIZU (WATER)',
    color: '#0066ff',
    accent: '#00d4ff',
    glow: '#00bfff',
    suitHex: 0x0b57d0,
    glowHex: 0x00d9ff,
    unlockedByDefault: false,
    unlockWave: 2,
    unlockCost: 150,
    weaponName: 'Spin Sword + Hydro Bow',
    weaponType: 'bow',
    specialName: 'Dragon Splash',
    specialDesc: 'Summons a spiraling Water Dragon vortex and piercing hydro arrows.',
    zordName: 'Dragon Folding Zord',
    stats: {
      hp: 115,
      atk: 24,
      speed: 1.12,
      symbolRate: 1.2
    },
    // 水 (Water)
    strokes: [
      [[0.50, 0.15], [0.50, 0.84], [0.42, 0.78]],
      [[0.18, 0.44], [0.38, 0.40], [0.28, 0.64], [0.16, 0.78]],
      [[0.80, 0.32], [0.56, 0.50]],
      [[0.52, 0.50], [0.70, 0.68], [0.86, 0.80]]
    ]
  },
  {
    id: 'pink',
    name: 'Pink Samurai Ranger',
    civilianName: 'Mia Watanabe',
    shortName: 'Pink',
    element: 'Sky',
    kanji: '天',
    romaji: 'TEN (SKY)',
    color: '#ff2a8d',
    accent: '#ff99cc',
    glow: '#ff55b8',
    suitHex: 0xe61c79,
    glowHex: 0xff66c4,
    unlockedByDefault: false,
    unlockWave: 2,
    unlockCost: 200,
    weaponName: 'Spin Sword + Sky Fan',
    weaponType: 'fan',
    specialName: 'Air Way Cyclone',
    specialDesc: 'Creates a high-velocity Sky Cyclone that lifts and slices nearby Nighloks.',
    zordName: 'Turtle Folding Zord',
    stats: {
      hp: 110,
      atk: 23,
      speed: 1.18,
      symbolRate: 1.28
    },
    // 天 (Sky / Heaven)
    strokes: [
      [[0.24, 0.25], [0.76, 0.25]],
      [[0.20, 0.48], [0.80, 0.48]],
      [[0.50, 0.25], [0.48, 0.54], [0.34, 0.74], [0.16, 0.86]],
      [[0.50, 0.52], [0.68, 0.72], [0.86, 0.86]]
    ]
  },
  {
    id: 'green',
    name: 'Green Samurai Ranger',
    civilianName: 'Mike',
    shortName: 'Green',
    element: 'Forest',
    kanji: '木',
    romaji: 'KI (FOREST)',
    color: '#10b949',
    accent: '#7dff9b',
    glow: '#22ff66',
    suitHex: 0x0f9d40,
    glowHex: 0x33ff77,
    unlockedByDefault: false,
    unlockWave: 3,
    unlockCost: 250,
    weaponName: 'Spin Sword + Forest Spear',
    weaponType: 'spear',
    specialName: 'Leaf Storm',
    specialDesc: 'Extended spear thrust that erupts razor-sharp emerald leaves and roots.',
    zordName: 'Bear Folding Zord',
    stats: {
      hp: 125,
      atk: 25,
      speed: 1.08,
      symbolRate: 1.15
    },
    // 木 (Forest / Tree)
    strokes: [
      [[0.18, 0.38], [0.82, 0.38]],
      [[0.50, 0.14], [0.50, 0.88]],
      [[0.50, 0.40], [0.34, 0.64], [0.16, 0.82]],
      [[0.50, 0.40], [0.66, 0.64], [0.84, 0.82]]
    ]
  },
  {
    id: 'yellow',
    name: 'Yellow Samurai Ranger',
    civilianName: 'Emily',
    shortName: 'Yellow',
    element: 'Earth',
    kanji: '土',
    romaji: 'TSUCHI (EARTH)',
    color: '#f5b800',
    accent: '#ffe666',
    glow: '#ffcc00',
    suitHex: 0xebb000,
    glowHex: 0xffd700,
    unlockedByDefault: false,
    unlockWave: 3,
    unlockCost: 300,
    weaponName: 'Spin Sword + Earth Slicer',
    weaponType: 'boomerang',
    specialName: 'Seismic Swing',
    specialDesc: 'Smashes the ground to erupt 3D stone pillars and shockwaves around you.',
    zordName: 'Ape Folding Zord',
    stats: {
      hp: 135,
      atk: 26,
      speed: 1.04,
      symbolRate: 1.12
    },
    // 土 (Earth)
    strokes: [
      [[0.26, 0.44], [0.74, 0.44]],
      [[0.50, 0.18], [0.50, 0.80]],
      [[0.14, 0.80], [0.86, 0.80]]
    ]
  },
  {
    id: 'gold',
    name: 'Gold Samurai Ranger',
    civilianName: 'Antonio Garcia',
    shortName: 'Gold',
    element: 'Light',
    kanji: '光',
    romaji: 'HIKARI (LIGHT)',
    color: '#ffd03b',
    accent: '#2c5cff',
    glow: '#fff088',
    suitHex: 0xd4af37,
    secondarySuitHex: 0x102248,
    glowHex: 0xffe866,
    unlockedByDefault: false,
    unlockWave: 4,
    unlockCost: 450,
    weaponName: 'Barracuda Blade',
    weaponType: 'katana_fast',
    specialName: 'Barracuda Bite',
    specialDesc: 'Blinding light-speed criss-cross sheath slash that hits all enemies in range.',
    zordName: 'ClawZord (OctoZord)',
    stats: {
      hp: 130,
      atk: 30,
      speed: 1.25,
      symbolRate: 1.35
    },
    // 光 (Light)
    strokes: [
      [[0.50, 0.14], [0.50, 0.46]],
      [[0.24, 0.26], [0.34, 0.42]],
      [[0.76, 0.24], [0.64, 0.42]],
      [[0.16, 0.48], [0.84, 0.48]],
      [[0.42, 0.48], [0.34, 0.72], [0.18, 0.86]],
      [[0.58, 0.48], [0.58, 0.78], [0.72, 0.84], [0.86, 0.82]]
    ]
  }
];

export const POWER_DISKS = [
  {
    id: 'standard_disk',
    name: 'Common Samurai Disk',
    kanji: '侍',
    color: '#e6192e',
    desc: 'Standard Shiba Clan Spin Sword disk. Balanced slash speed & Symbol Power.',
    atkMult: 1.0,
    speedMult: 1.0,
    unlockedByDefault: true,
    cost: 0
  },
  {
    id: 'beetle_disk',
    name: 'Beetle Disk',
    kanji: '兜',
    color: '#ff6a00',
    desc: 'Auxiliary Zord Disk! Boosts Spin Sword damage by +20% and adds fiery sparks.',
    atkMult: 1.2,
    speedMult: 1.02,
    unlockedByDefault: false,
    cost: 180
  },
  {
    id: 'swordfish_disk',
    name: 'Swordfish Disk',
    kanji: '剣',
    color: '#00c3ff',
    desc: 'Twin-blade hydro resonance! Boosts attack speed & movement by +18%.',
    atkMult: 1.15,
    speedMult: 1.18,
    unlockedByDefault: false,
    cost: 240
  },
  {
    id: 'tiger_disk',
    name: 'Tiger Disk',
    kanji: '虎',
    color: '#ffffff',
    desc: 'White Tiger drilling energy! Increases Attack by +30% & Zord charge speed.',
    atkMult: 1.3,
    speedMult: 1.1,
    unlockedByDefault: false,
    cost: 350
  },
  {
    id: 'black_box_disk',
    name: 'Black Box (Super Samurai)',
    kanji: '超',
    color: '#ffd700',
    desc: 'Legendary talisman created by the first Red Ranger. Grants +50% Attack & auto-charges Super Samurai Mode!',
    atkMult: 1.5,
    speedMult: 1.2,
    unlockedByDefault: false,
    cost: 600
  }
];

export const WAVE_DEFINITIONS = [
  {
    wave: 1,
    title: 'Sanzu Scout Vanguard',
    subtitle: 'Defend the Shiba House Gates from Mooger Foot Soldiers!',
    moogers: 6,
    spitfangs: 0,
    boss: null,
    rewardHonor: 140
  },
  {
    wave: 2,
    title: 'Octoroo & The Spitfang Pack',
    subtitle: 'Sanzu Beasts emerge from the crevices!',
    moogers: 6,
    spitfangs: 3,
    boss: {
      id: 'octoroo',
      name: 'Octoroo',
      title: 'Sanzu Strategist',
      hp: 260,
      atk: 14,
      color: 0xd9383a,
      accent: 0xffe0b2,
      scale: 1.25,
      canGrowGiant: true
    },
    rewardHonor: 220
  },
  {
    wave: 3,
    title: 'Dayu\'s Melancholy Shamisen',
    subtitle: 'Sonic shockwaves echo across the battlefield!',
    moogers: 7,
    spitfangs: 3,
    boss: {
      id: 'dayu',
      name: 'Dayu',
      title: 'Shamisen Warrior',
      hp: 360,
      atk: 18,
      color: 0x991155,
      accent: 0xffb3d9,
      scale: 1.3,
      canGrowGiant: true
    },
    rewardHonor: 300
  },
  {
    wave: 4,
    title: 'Deker & The Cursed Uramasa',
    subtitle: '"Finally, a worthy Samurai duel!"',
    moogers: 6,
    spitfangs: 4,
    boss: {
      id: 'deker',
      name: 'Deker',
      title: 'Wielder of Uramasa',
      hp: 480,
      atk: 22,
      color: 0xeeeeee,
      accent: 0xb71c1c,
      scale: 1.38,
      canGrowGiant: true
    },
    rewardHonor: 420
  },
  {
    wave: 5,
    title: 'Master Xandred\'s Wrath',
    subtitle: 'Commander of the Sanzu River steps onto the field!',
    moogers: 8,
    spitfangs: 4,
    boss: {
      id: 'xandred',
      name: 'Master Xandred',
      title: 'Lord of the Nighlok',
      hp: 680,
      atk: 26,
      color: 0xb00018,
      accent: 0x22d8ff,
      scale: 1.55,
      canGrowGiant: true
    },
    rewardHonor: 650
  }
];

// App Store / Google Play Copyright-Safe Original IP Names
export const STORE_SAFE_NAMES = {
  rangers: {
    red: { name: 'Crimson Blaze Warrior', civilianName: 'Ren Kurenai', weaponName: 'Katana Spinner + Inferno Greatblade' },
    blue: { name: 'Azure Tide Warrior', civilianName: 'Kai Mizuno', weaponName: 'Katana Spinner + Torrent Bow' },
    pink: { name: 'Sakura Gale Warrior', civilianName: 'Hana Sora', weaponName: 'Katana Spinner + Tempest War Fan' },
    green: { name: 'Emerald Timber Warrior', civilianName: 'Shin Mori', weaponName: 'Katana Spinner + Verdant Pike' },
    yellow: { name: 'Terra Quake Warrior', civilianName: 'Mei Daichi', weaponName: 'Katana Spinner + Tectonic Edge' },
    gold: { name: 'Solar Flash Warrior', civilianName: 'Leo Hikari', weaponName: 'Lightning Wakizashi' }
  },
  bosses: {
    octoroo: { name: 'Krakenos', title: 'Abyssal Tactician' },
    dayu: { name: 'Nocturna', title: 'Phantom Biwa Ronin' },
    deker: { name: 'Kagero', title: 'Cursed Blood-Blade Ronin' },
    xandred: { name: 'Shogun Akuma', title: 'Overlord of the Nether Rift' }
  }
};

