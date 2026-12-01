import type {DifficultyId, MonkeyId, VehicleId} from './types';
import type {MusicTrack} from './utils/helper';

/** DEADLINE DELIVERY-inspired tropical arcade UI & world palette */
export const THEME = {
  bananaYellow: '#FFD43B',
  deepCharcoal: '#20252B',
  warmWhite: '#FFF9E8',
  tropicalBlue: '#53C7EC',
  coralRed: '#F45B48',
  jungleGreen: '#65BC68',
  sandGold: '#F4D58D',
  oceanDeep: '#1276A8',
  oceanMid: '#1D9FD4',
  oceanShallow: '#4EE2F2',
  asphalt: '#343B46',
  dirtRoad: '#B9834E',
  mudBrown: '#68472A',
  fontDisplay: "'Titan One', 'Barlow Condensed', sans-serif",
  fontUi: "'Barlow Condensed', system-ui, sans-serif",
  version: 'v3.0.0',
} as const;

/** Game configuration schema. */
export const CONFIG = {
  // --- Game ---
  title: {
    value: 'Banana Bandits',
    type: 'string',
    label: 'Game Title',
    group: 'Game',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'Game',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'Game',
  },

  // --- Camera ---
  fov: {
    value: 60,
    type: 'number',
    label: 'Field of View',
    group: 'Camera',
    min: 45,
    max: 85,
    step: 1,
  },
  cameraX: {
    value: 0,
    type: 'number',
    label: 'Camera Offset X',
    group: 'Camera',
  },
  cameraY: {
    value: 5.9,
    type: 'number',
    label: 'Camera Height',
    group: 'Camera',
    min: 3.5,
    max: 12,
    step: 0.2,
  },
  cameraZ: {
    value: 11.4,
    type: 'number',
    label: 'Camera Follow Distance',
    group: 'Camera',
    min: 7,
    max: 18,
    step: 0.5,
  },

  // --- Visuals ---
  backgroundColor: {
    value: '#76DCFA',
    type: 'color',
    label: 'Sky Color',
    group: 'Visuals',
  },
  primaryColor: {
    value: '#FFD43B',
    type: 'color',
    label: 'Primary Color',
    group: 'Visuals',
  },
  fontFamily: {
    value: "'Barlow Condensed', sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'Visuals',
  },
  ambientColor: {
    value: '#FFF4D8',
    type: 'color',
    label: 'Ambient Light Color',
    group: 'Visuals',
  },
  ambientIntensity: {
    value: 0.85,
    type: 'number',
    label: 'Ambient Intensity',
    group: 'Visuals',
    min: 1.5,
    max: 4,
    step: 0.1,
  },
  sunColor: {
    value: '#FFF7DA',
    type: 'color',
    label: 'Sun Color',
    group: 'Visuals',
  },
  sunIntensity: {
    value: 2.7,
    type: 'number',
    label: 'Sun Intensity',
    group: 'Visuals',
    min: 3.0,
    max: 8,
    step: 0.2,
  },
  hemiSkyColor: {
    value: '#82D9FF',
    type: 'color',
    label: 'Hemisphere Sky Color',
    group: 'Visuals',
  },
  hemiGroundColor: {
    value: '#AD824F',
    type: 'color',
    label: 'Hemisphere Ground Color',
    group: 'Visuals',
  },
  hemiIntensity: {
    value: 0.95,
    type: 'number',
    label: 'Hemisphere Intensity',
    group: 'Visuals',
    min: 0.4,
    max: 2.5,
    step: 0.1,
  },

  // --- Rules & Driving (Balanced, Stable, Controllable Arcade Feel) ---
  matchDurationSec: {
    value: 300,
    type: 'number',
    label: 'Match Duration (sec)',
    group: 'Rules',
    min: 60,
    max: 300,
    step: 30,
  },
  maxCargo: {
    value: 5,
    type: 'number',
    label: 'Max Cargo Capacity',
    group: 'Rules',
    min: 3,
    max: 8,
    step: 1,
  },
  maxSpeed: {
    value: 16.5,
    type: 'number',
    label: 'Top Vehicle Speed',
    group: 'Physics',
    min: 16,
    max: 34,
    step: 0.5,
  },
  acceleration: {
    value: 5.4,
    type: 'number',
    label: 'Vehicle Acceleration',
    group: 'Physics',
    min: 3,
    max: 16,
    step: 0.5,
  },
  turnRate: {
    value: 1.25,
    type: 'number',
    label: 'Steering Turn Rate',
    group: 'Physics',
    min: 1.1,
    max: 3.0,
    step: 0.05,
  },
  cameraShakeEnabled: {
    value: true,
    type: 'boolean',
    label: 'Camera Shake',
    group: 'Camera',
  },

  // --- Physics ---
  gravity: {
    value: -24,
    type: 'number',
    label: 'Gravity',
    group: 'Physics',
    min: -35,
    max: -9.8,
    step: 1,
  },

  // --- System ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'System',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'System',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'System',
  },

  // --- Audio ---
  defaultMusicVolume: {
    value: 0.35,
    type: 'number',
    label: 'Default Music Volume',
    group: 'Audio',
    min: 0,
    max: 1,
    step: 0.05,
  },
  defaultSfxVolume: {
    value: 0.7,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'Audio',
    min: 0,
    max: 1,
    step: 0.05,
  },
  backgroundMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/island_breeze.mp3',
    type: 'string',
    label: 'Background Music URL',
    group: 'Audio',
  },
};

const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export interface MonkeyDefinition {
  id: MonkeyId;
  name: string;
  role: string;
  furColor: string;
  skinColor: string;
  outfitColor: string;
  accentColor: string;
  hatStyle: 'cap' | 'helmet' | 'goggles' | 'safari';
}

export const MONKEYS: readonly MonkeyDefinition[] = [
  {
    id: 'sunny',
    name: 'SUNNY',
    role: 'Delivery Ace',
    furColor: '#8B5A2B',
    skinColor: '#F5CBA7',
    outfitColor: '#FFD43B',
    accentColor: '#20252B',
    hatStyle: 'cap',
  },
  {
    id: 'blaze',
    name: 'BLAZE',
    role: 'Turbo Daredevil',
    furColor: '#6E3B2B',
    skinColor: '#F2C19E',
    outfitColor: '#F45B48',
    accentColor: '#FFF9E8',
    hatStyle: 'helmet',
  },
  {
    id: 'bolt',
    name: 'BOLT',
    role: 'Grease Monkey',
    furColor: '#5C4636',
    skinColor: '#EBC2A0',
    outfitColor: '#53C7EC',
    accentColor: '#FFD43B',
    hatStyle: 'goggles',
  },
  {
    id: 'sprout',
    name: 'SPROUT',
    role: 'Jungle Scout',
    furColor: '#7A5230',
    skinColor: '#F7D2B1',
    outfitColor: '#65BC68',
    accentColor: '#F4D58D',
    hatStyle: 'safari',
  },
];

export interface VehicleDefinition {
  id: VehicleId;
  name: string;
  tagline: string;
  defaultColor: string;
  badge: string;
}

export const VEHICLES: readonly VehicleDefinition[] = [
  {
    id: 'banana_express',
    name: 'BANANA EXPRESS',
    tagline: 'Chunky tropical parcel van with oversized cargo rack',
    defaultColor: '#FFD43B',
    badge: 'DELIVERY VAN',
  },
  {
    id: 'jungle_buggy',
    name: 'JUNGLE BUGGY',
    tagline: 'Bouncy open-cage rig built for sand & island shortcuts',
    defaultColor: '#65BC68',
    badge: 'OFF-ROAD 4X4',
  },
  {
    id: 'turbo_tuk',
    name: 'TURBO TUK',
    tagline: 'Nimble three-wheeled island rocket with striped awning',
    defaultColor: '#F45B48',
    badge: '3-WHEEL TRIKE',
  },
  {
    id: 'coconut_cruiser',
    name: 'COCONUT CRUISER',
    tagline: 'Sturdy beach pickup truck with surf-side wood bed',
    defaultColor: '#53C7EC',
    badge: 'MINI PICKUP',
  },
{id:'postal_rocket',name:'POSTAL ROCKET',tagline:'Retro sports courier with racing stripes and rear wing',defaultColor:'#ef715c',badge:'SPORT COUPE'},
{id:'mango_monster',name:'MANGO MONSTER',tagline:'Lifted monster pickup with huge all-terrain tires',defaultColor:'#82a848',badge:'MONSTER 4X4'},
{id:'island_mini',name:'ISLAND MINI',tagline:'Compact vintage city courier with two-tone roof',defaultColor:'#d994e6',badge:'CITY COMPACT'},
{id:'harbor_hauler',name:'HARBOR HAULER',tagline:'Heavy industrial flatbed with amber beacon',defaultColor:'#edb24d',badge:'HEAVY TRUCK'},
];

export const VEHICLE_TUNING: Partial<Record<VehicleId,{speed:number;accel:number;turn:number}>> = {postal_rocket:{speed:1.16,accel:1.14,turn:0.92},mango_monster:{speed:0.84,accel:0.9,turn:0.83},island_mini:{speed:0.93,accel:1.12,turn:1.15},harbor_hauler:{speed:0.83,accel:0.76,turn:0.86}};

export const PAINT_SWATCHES: readonly {name: string; hex: string}[] = [
  {name: 'Banana Gold', hex: '#FFD43B'},
  {name: 'Coral Rush', hex: '#F45B48'},
  {name: 'Lagoon Blue', hex: '#53C7EC'},
  {name: 'Jungle Lime', hex: '#65BC68'},
  {name: 'Tangerine', hex: '#FF8A2B'},
  {name: 'Berry Pop', hex: '#C75CE6'},
];

export const DIFFICULTIES: Record<
  DifficultyId,
  {
    id: DifficultyId;
    label: string;
    subtitle: string;
    aiSpeedFactor: number;
    aiAggression: number;
    aiTurnEfficiency: number;
    badgeColor: string;
  }
> = {
  easy: {
    id: 'easy',
    label: 'CHILL BAY',
    subtitle: 'Relaxed island pace & forgiving rival drivers',
    aiSpeedFactor: 0.78,
    aiAggression: 0.25,
    aiTurnEfficiency: 0.82,
    badgeColor: '#65BC68',
  },
  normal: {
    id: 'normal',
    label: 'BANDIT BRAWL',
    subtitle: 'Balanced tropical mayhem & smart cargo thieves',
    aiSpeedFactor: 0.92,
    aiAggression: 0.55,
    aiTurnEfficiency: 0.94,
    badgeColor: '#FFD43B',
  },
  hard: {
    id: 'hard',
    label: 'CHAOS KING',
    subtitle: 'Relentless ramming, tight shortcuts & ruthless rivals',
    aiSpeedFactor: 1.02,
    aiAggression: 0.85,
    aiTurnEfficiency: 1.0,
    badgeColor: '#F45B48',
  },
};

export const PLAYER_BASE_SLOTS: readonly {
  slotIndex: number;
  x: number;
  z: number;
  rotY: number;
  label: string;
  defaultColor: string;
}[] = [
  {
    slotIndex: 0,
    x: -24,
    z: 66,
    rotY: Math.PI,
    label: 'CITY PLAZA DEPOT',
    defaultColor: '#FFD43B',
  },
  {
    slotIndex: 1,
    x: 68,
    z: -56,
    rotY: Math.PI * 0.25,
    label: 'PLANTATION BARN',
    defaultColor: '#F45B48',
  },
  {
    slotIndex: 2,
    x: -72,
    z: -34,
    rotY: -Math.PI * 0.35,
    label: 'OLD HARBOR PIER',
    defaultColor: '#53C7EC',
  },
  {
    slotIndex: 3,
    x: 68,
    z: 48,
    rotY: Math.PI * 0.75,
    label: 'OVERLOOK CAMP',
    defaultColor: '#65BC68',
  },
];

export const ISLAND_TIPS: readonly string[] = [
  'Tap SPACE (or DRIFT) into sharp corners to slide smoothly with extra grip on exit!',
  'Follow the top-left Banana Bay map to spot crates across the City, Harbor, Farm & Overlook!',
  'Undelivered cargo does NOT count—drive through your glowing home base before 0:00!',
  'Take dirt shortcuts through the Jungle Interior to outflank rival trucks!',
  'Climb the Scenic Overlook switchback for high-value crates and a giant launch ramp!',
];

export const AVAILABLE_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    name: 'island_breeze',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/island_breeze.mp3',
    description: 'Carefree steel drums and ukulele for tropical island racing.',
  },
  {
    name: 'stadium_rush',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/stadium_rush.mp3',
    description: 'High-energy brass and percussion competitive anthem.',
  },
  {
    name: 'funk_riff_emin',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/funk_riff_emin.mp3',
    description: 'Playful groovy funk riff.',
  },
];
