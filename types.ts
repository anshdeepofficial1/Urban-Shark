// tslint:disable
/* eslint-disable */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Position3D = [number, number, number];

export interface Entity3D {
  id: string | number;
  type?: string;
  position: Vec3 | Position3D;
  rotation?: Vec3 | Position3D;
  scale?: Vec3 | Position3D;
  velocity?: Vec3;
  active?: boolean;
  [key: string]: any;
}

export interface Particle {
  id: string | number;
  position: Vec3 | Position3D;
  velocity?: Vec3 | Position3D;
  life: number;
  maxLife: number;
  color?: string;
  size?: number;
  [key: string]: any;
}

export type VehicleId =
  | 'banana_express'
  | 'jungle_buggy'
  | 'turbo_tuk'
  | 'coconut_cruiser'
  | 'postal_rocket'
  | 'mango_monster'
  | 'island_mini'
  | 'harbor_hauler';

export type MonkeyId = 'sunny' | 'blaze' | 'bolt' | 'sprout';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export type ScreenMode =
  | 'MENU'
  | 'DIFFICULTY'
  | 'GARAGE'
  | 'HOW_TO_PLAY'
  | 'SETTINGS';

export type GraphicsQuality = 'high' | 'balanced';

export interface PlayerCustomization {
  monkeyId: MonkeyId;
  vehicleId: VehicleId;
  paintColor: string;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  musicMuted: boolean;
  sfxMuted: boolean;
  cameraShake: boolean;
  quality: GraphicsQuality;
}

export interface DriverStanding {
  id: string;
  name: string;
  isPlayer: boolean;
  monkeyId: MonkeyId;
  vehicleId: VehicleId;
  color: string;
  cargo: number;
  score: number;
  deliveries: number;
  rank: number;
}

export interface MinimapBlip {
  id: string;
  x: number;
  z: number;
  rotY: number;
  color: string;
  isPlayer: boolean;
  cargo: number;
}

export interface MinimapCrate {
  x: number;
  z: number;
  dropped: boolean;
}

export interface HudSnapshot {
  timeRemaining: number;
  countdownPhase: number; // 3, 2, 1, 0 (GO!), -1 (playing)
  speedKmh: number;
  isBoosting: boolean;
  isDrifting: boolean;
  zoneName: string;
  playerCargo: number;
  playerScore: number;
  playerDeliveries: number;
  standings: DriverStanding[];
  minimapDrivers: MinimapBlip[];
  minimapCrates: MinimapCrate[];
  playerBase: {x: number; z: number; color: string};
  floatingNotice: {text: string; color: string; id: number} | null;
}

export interface MatchSummary {
  standings: DriverStanding[];
  winnerIds: string[];
  playerWon: boolean;
  isSharedVictory: boolean;
  difficulty: DifficultyId;
}
