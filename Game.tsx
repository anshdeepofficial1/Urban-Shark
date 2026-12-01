import {VEHICLE_TUNING} from './constants';
import {smoothSteering,yawDelta,advanceSpeed,waterFloatHeight,waterDriveHeight,oceanWave} from './utils/driving';
import {Html} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Bloom, EffectComposer} from '@react-three/postprocessing';
import {
  CapsuleCollider,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';
import {
  BOOST_PADS,
  CRATE_SPAWN_POINTS,
  ISLAND_HALF_EXTENT,
  PEEL_SPOTS,
  RECOVERY_WAYPOINTS,
  WATER_LEVEL,
  findNextGraphPoint,
  getGroundSurfaceHeight,
  getRampSampleAt,
  getRegionName,
  getSurfaceType,
  getTerrainHeight,
} from './components/BananaBayMap';
import {BananaBayWorld} from './components/BananaBayWorld';
import {
  BananaCrateModel,
  CartoonVehicle,
  type VehicleAnimationState,
} from './components/CartoonVehicle';
import {GarageScene3D, PodiumScene3D} from './components/MenuScenes3D';
import type {MonkeyPose} from './components/MonkeyDriver';
import {
  DIFFICULTIES,
  MONKEYS,
  PLAYER_BASE_SLOTS,
  VEHICLES,
  getConfig,
} from './constants';
import {useInput, type InputSnapshot} from './input';
import type {
  DifficultyId,
  DriverStanding,
  GraphicsQuality,
  HudSnapshot,
  MatchSummary,
  MonkeyId,
  PlayerCustomization,
  ScreenMode,
  VehicleId,
} from './types';
import {gameAudio, isBodyAlive, toVec3} from './utils';
import type {GameState} from './utils/helper';

// Allocation-free temporaries for 60 FPS useFrame
const camDesired = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();
const tempColor = new THREE.Color();
const particleDummy = new THREE.Object3D();

const PARTICLE_POOL_SIZE = 140;
const MAX_WORLD_CRATES = CRATE_SPAWN_POINTS.length + 14;
const INITIAL_CAMERA_CONFIG = {
  fov: 60,
  near: 0.2,
  far: 1000,
  position: [0, 12, 18] as [number, number, number],
};
const SKY_COLOR = getConfig('backgroundColor');

interface CrateRuntime {
  id: number;
  active: boolean;
  dropped: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  respawnTimer: number;
  bobPhase: number;
}

interface DriverRuntime {
  id: string;
  name: string;
  isPlayer: boolean;
  slotIndex: number;
  monkeyId: MonkeyId;
  vehicleId: VehicleId;
  color: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  speed: number;
  rotY: number;
  smoothSteer: number;
  steerAngle: number;
  driftCharge: number;
  wasDrifting: boolean;
  cargo: number;
  score: number;
  deliveries: number;
  grounded: boolean;
  boostTimer: number;
  spinTimer: number;
  peelCooldown: number;
  hitCooldown: number;
  pickupLockTimer: number;
  recoverCooldown: number;
  stuckTimer: number;
  pose: MonkeyPose;
  poseTimer: number;
  aiGoalX: number;
  aiGoalZ: number;
  aiTargetX: number;
  aiTargetZ: number;
  aiRetargetTimer: number;
}

interface ParticleRuntime {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

function buildRoster(
  customization: PlayerCustomization,
): Omit<
  DriverRuntime,
  | 'x'
  | 'y'
  | 'z'
  | 'vx'
  | 'vz'
  | 'vy'
  | 'speed'
  | 'rotY'
  | 'smoothSteer'
  | 'steerAngle'
  | 'driftCharge'
  | 'wasDrifting'
  | 'cargo'
  | 'score'
  | 'deliveries'
  | 'grounded'
  | 'boostTimer'
  | 'spinTimer'
  | 'peelCooldown'
  | 'hitCooldown'
  | 'pickupLockTimer'
  | 'recoverCooldown'
  | 'stuckTimer'
  | 'pose'
  | 'poseTimer'
  | 'aiGoalX'
  | 'aiGoalZ'
  | 'aiTargetX'
  | 'aiTargetZ'
  | 'aiRetargetTimer'
>[] {
  const aiMonkeys = MONKEYS.filter((m) => m.id !== customization.monkeyId);
  const aiVehicles = VEHICLES.filter((v) => v.id !== customization.vehicleId);
  const fallbackColors = ['#F45B48', '#53C7EC', '#65BC68', '#FFD43B'];
  const aiColors = fallbackColors.filter(
    (c) => c.toLowerCase() !== customization.paintColor.toLowerCase(),
  );

  return [
    {
      id: 'player',
      name: 'YOU',
      isPlayer: true,
      slotIndex: 0,
      monkeyId: customization.monkeyId,
      vehicleId: customization.vehicleId,
      color: customization.paintColor,
    },
    ...[0, 1, 2].map((i) => ({
      id: `ai-${i + 1}`,
      name: aiMonkeys[i].name,
      isPlayer: false,
      slotIndex: i + 1,
      monkeyId: aiMonkeys[i].id,
      vehicleId: aiVehicles[i].id,
      color: aiColors[i] ?? aiMonkeys[i].outfitColor,
    })),
  ];
}

function CameraSetup() {
  const {camera} = useThree();
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = getConfig('fov');
      camera.updateProjectionMatrix();
    }
  }, [camera]);
  return null;
}

const sunFocus = new THREE.Vector3();
const sunForward = new THREE.Vector3();
const SUN_FOCUS_DISTANCE = 18;
const SUN_OFFSET: readonly [number, number, number] = [34, 56, 30];
const SUN_SHADOW_EXTENT = 54;

function SunLight({quality}: {quality: GraphicsQuality}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const {camera} = useThree();
  const mapSize = quality === 'high' ? 1024 : 512;

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    camera.getWorldDirection(sunForward);
    sunFocus
      .copy(camera.position)
      .addScaledVector(sunForward, SUN_FOCUS_DISTANCE);
    sunFocus.y = 0;

    light.position.set(
      sunFocus.x + SUN_OFFSET[0],
      sunFocus.y + SUN_OFFSET[1],
      sunFocus.z + SUN_OFFSET[2],
    );
    light.target.position.copy(sunFocus);
    light.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={getConfig('sunIntensity')}
      color={getConfig('sunColor')}
      castShadow
      shadow-mapSize={[mapSize, mapSize]}
      shadow-camera-near={1}
      shadow-camera-far={150}
      shadow-camera-left={-SUN_SHADOW_EXTENT}
      shadow-camera-right={SUN_SHADOW_EXTENT}
      shadow-camera-top={SUN_SHADOW_EXTENT}
      shadow-camera-bottom={-SUN_SHADOW_EXTENT}
      shadow-bias={-0.0005}
      shadow-normalBias={0.03}
    />
  );
}

interface MatchSceneProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  gameStateRef: MutableRefObject<GameState>;
  inputRef: MutableRefObject<InputSnapshot>;
  isPaused: boolean;
  customization: PlayerCustomization;
  difficulty: DifficultyId;
  freeRoam?: boolean;
  cameraShakeEnabled: boolean;
  quality: GraphicsQuality;
  onHudUpdate: (hud: HudSnapshot) => void;
  onMatchFinished: (summary: MatchSummary) => void;
}

function MatchScene({
  setGameState,
  gameStateRef,
  inputRef,
  isPaused,
  customization,
  difficulty,
  freeRoam = false,
  cameraShakeEnabled,
  quality,
  onHudUpdate,
  onMatchFinished,
}: MatchSceneProps) {
  const {camera} = useThree();

  const roster = useMemo(() => buildRoster(customization), [customization]);
  const driverColors = useMemo(() => roster.map((r) => r.color), [roster]);

  const driversRef = useRef<DriverRuntime[]>(
    roster.map((r) => {
      const slot = PLAYER_BASE_SLOTS[r.slotIndex];
      const spawnY = getGroundSurfaceHeight(slot.x, slot.z);
      return {
        ...r,
        x: slot.x,
        y: spawnY,
        z: slot.z,
        vx: 0,
        vz: 0,
        vy: 0,
        speed: 0,
        rotY: slot.rotY,
        smoothSteer: 0,
        steerAngle: 0,
        driftCharge: 0,
        wasDrifting: false,
        cargo: 0,
        score: 0,
        deliveries: 0,
        grounded: true,
        boostTimer: 0,
        spinTimer: 0,
        peelCooldown: 0,
        hitCooldown: 0,
        pickupLockTimer: 0,
        recoverCooldown: 0,
        stuckTimer: 0,
        pose: 'idle',
        poseTimer: 0,
        aiGoalX: 0,
        aiGoalZ: 0,
        aiTargetX: 0,
        aiTargetZ: 0,
        aiRetargetTimer: 0,
      };
    }),
  );

  const bodyRefs = useRef<(RapierRigidBody | null)[]>([null, null, null, null]);
  const visualGroupRefs = useRef<(THREE.Group | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const animRefs = useRef<VehicleAnimationState[]>([
    {
      speed: 0,
      steerAngle: 0,
      roll: 0,
      pitch: 0,
      suspensionOffset: 0,
      wheelSpin: 0,
      isBoosting: false,
      pose: 'idle',
    },
    {
      speed: 0,
      steerAngle: 0,
      roll: 0,
      pitch: 0,
      suspensionOffset: 0,
      wheelSpin: 0,
      isBoosting: false,
      pose: 'idle',
    },
    {
      speed: 0,
      steerAngle: 0,
      roll: 0,
      pitch: 0,
      suspensionOffset: 0,
      wheelSpin: 0,
      isBoosting: false,
      pose: 'idle',
    },
    {
      speed: 0,
      steerAngle: 0,
      roll: 0,
      pitch: 0,
      suspensionOffset: 0,
      wheelSpin: 0,
      isBoosting: false,
      pose: 'idle',
    },
  ]);
  const animWrappers = useMemo(
    () => animRefs.current.map((a) => ({current: a})),
    [],
  );

  const [driverCargos, setDriverCargos] = useState<number[]>([0, 0, 0, 0]);
  const [crateVisibilities, setCrateVisibilities] = useState<boolean[]>(() =>
    Array.from(
      {length: MAX_WORLD_CRATES},
      (_, i) => i < CRATE_SPAWN_POINTS.length,
    ),
  );
  const [aiTagCargos, setAiTagCargos] = useState<number[]>([0, 0, 0, 0]);

  const cratesRef = useRef<CrateRuntime[]>(
    Array.from({length: MAX_WORLD_CRATES}, (_, i) => {
      if (i < CRATE_SPAWN_POINTS.length) {
        const pt = CRATE_SPAWN_POINTS[i];
        return {
          id: i,
          active: true,
          dropped: false,
          x: pt.x,
          y: getGroundSurfaceHeight(pt.x, pt.z) + 0.38,
          z: pt.z,
          vx: 0,
          vy: 0,
          vz: 0,
          respawnTimer: 0,
          bobPhase: i * 0.7,
        };
      }
      return {
        id: i,
        active: false,
        dropped: true,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        respawnTimer: 0,
        bobPhase: i * 0.7,
      };
    }),
  );

  const crateMeshRefs = useRef<(THREE.Group | null)[]>([]);
  const deliveryArrowRef = useRef<THREE.Group>(null);
  const particleMeshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<ParticleRuntime[]>(
    Array.from({length: PARTICLE_POOL_SIZE}, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 0.25,
      color: '#FFD43B',
    })),
  );

  const matchStateRef = useRef({
    elapsedIntro: 0,
    timeRemaining: getConfig('matchDurationSec'),
    countdownPhase: 3,
    matchStarted: false,
    matchEnded: false,
    safePeriodTimer: 2.5,
    cameraShake: 0,
    hudTimer: 0,
    lastSecondTick: -1,
    floatingNotice: null as {text: string; color: string; id: number} | null,
    noticeTimer: 0,
    noticeCounter: 0,
    wheelDustTimer: 0,
    engineSfxTimer: 0,
    driftSfxTimer: 0,
  });

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      z: number,
      color: string,
      count: number,
      speed = 5,
      size = 0.28,
      maxLife = 0.65,
    ) => {
      const pool = particlesRef.current;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < count; i++) {
        if (!pool[i].active) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (0.4 + Math.random() * 0.8) * speed;
          pool[i].active = true;
          pool[i].x = x;
          pool[i].y = y;
          pool[i].z = z;
          pool[i].vx = Math.cos(ang) * spd;
          pool[i].vy = 2.0 + Math.random() * speed * 0.8;
          pool[i].vz = Math.sin(ang) * spd;
          pool[i].life = 0;
          pool[i].maxLife = maxLife * (0.7 + Math.random() * 0.5);
          pool[i].size = size * (0.8 + Math.random() * 0.5);
          pool[i].color = color;
          spawned++;
        }
      }
    },
    [],
  );

  const pushNotice = useCallback((text: string, color: string) => {
    const ms = matchStateRef.current;
    ms.noticeCounter += 1;
    ms.floatingNotice = {text, color, id: ms.noticeCounter};
    ms.noticeTimer = 2.1;
  }, []);

  const syncCrateVisibilities = useCallback(() => {
    setCrateVisibilities(cratesRef.current.map((c) => c.active));
  }, []);

  const syncDriverCargos = useCallback(() => {
    const counts = driversRef.current.map((d) => d.cargo);
    setDriverCargos(counts);
    setAiTagCargos(counts);
  }, []);

  const recoverDriverToSafeRoad = useCallback(
    (d: DriverRuntime, idx: number, penalty: boolean) => {
      let best = RECOVERY_WAYPOINTS[0];
      let bestDist = Infinity;
      for (const wp of RECOVERY_WAYPOINTS) {
        const dist = Math.hypot(wp.x - d.x, wp.z - d.z);
        if (dist < bestDist) {
          bestDist = dist;
          best = wp;
        }
      }
      const rx = best.x + (idx - 1.5) * 1.6;
      const rz = best.z;
      const ry = getGroundSurfaceHeight(rx, rz);
      d.x = rx;
      d.y = ry + 0.5;
      d.z = rz;
      d.vx = 0;
      d.vz = 0;
      d.vy = 0;
      d.speed = 0;
      d.smoothSteer = 0;
      d.driftCharge = 0;
      d.spinTimer = 0;
      d.stuckTimer = 0;
      d.recoverCooldown = 1.6;

      const body = bodyRefs.current[idx];
      if (body && isBodyAlive(body)) {
        body.setTranslation(toVec3({x: rx, y: 0, z: rz}), true);
        body.setLinvel({x: 0, y: 0, z: 0}, true);
      }

      if (penalty && d.cargo > 0) {
        d.cargo = Math.max(0, d.cargo - 1);
        syncDriverCargos();
      }
      spawnBurst(rx, ry + 0.9, rz, '#53C7EC', 12, 6, 0.34, 0.75);
      if (d.isPlayer) {
        if (penalty) gameAudio.playWaterSplash();
        else gameAudio.playConfirmSelect();
        pushNotice(
          penalty ? 'SPLASH! RESCUED (-1 BANANA)' : 'RECOVERED TO ROAD!',
          '#53C7EC',
        );
      }
    },
    [pushNotice, spawnBurst, syncDriverCargos],
  );

  // Initialize panoramic overview camera looking across expanded Banana Bay
  useEffect(() => {
    camera.position.set(12, 42, 92);
    camera.lookAt(0, 2, 10);
    camLookTarget.set(0, 2, 10);
  }, [camera]);

  useFrame(({clock}, delta) => {
    if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
    const dt = Math.min(delta, 0.05);
    const ms = matchStateRef.current;
    const drivers = driversRef.current;
    const crates = cratesRef.current;
    const t = clock.getElapsedTime();

    if (ms.matchEnded) return;

    // --- 1. CINEMATIC ISLAND FLYOVER & 3-2-1-GO COUNTDOWN ---
    if (!ms.matchStarted) {
      ms.elapsedIntro += dt;
      const pSlot = PLAYER_BASE_SLOTS[0];
      const flyT = Math.min(1, ms.elapsedIntro / 3.2);
      const ease = 1 - Math.pow(1 - flyT, 3);

      const targetCamX = pSlot.x + Math.sin(pSlot.rotY) * getConfig('cameraZ');
      const targetCamY =
        getGroundSurfaceHeight(pSlot.x, pSlot.z) + getConfig('cameraY');
      const targetCamZ = pSlot.z + Math.cos(pSlot.rotY) * getConfig('cameraZ');

      camera.position.set(
        THREE.MathUtils.lerp(14, targetCamX, ease),
        THREE.MathUtils.lerp(44, targetCamY, ease),
        THREE.MathUtils.lerp(94, targetCamZ, ease),
      );
      camLookAt.set(
        THREE.MathUtils.lerp(0, pSlot.x - Math.sin(pSlot.rotY) * 5.0, ease),
        THREE.MathUtils.lerp(2.0, getGroundSurfaceHeight(pSlot.x, pSlot.z) + 1.5, ease),
        THREE.MathUtils.lerp(10, pSlot.z - Math.cos(pSlot.rotY) * 5.0, ease),
      );
      camLookTarget.copy(camLookAt);
      camera.lookAt(camLookAt);

      let newPhase = 3;
      if (ms.elapsedIntro >= 2.7) newPhase = 0;
      else if (ms.elapsedIntro >= 1.8) newPhase = 1;
      else if (ms.elapsedIntro >= 0.9) newPhase = 2;

      if (newPhase !== ms.countdownPhase) {
        ms.countdownPhase = newPhase;
        if (newPhase > 0) {
          gameAudio.playCrispClick();
        } else {
          gameAudio.playConfirmSelect();
          ms.matchStarted = true;
          ms.countdownPhase = -1;
        }
      }

      for (let i = 0; i < drivers.length; i++) {
        const d = drivers[i];
        const vg = visualGroupRefs.current[i];
        if (vg) {
          vg.position.y = d.y;
          vg.rotation.y = d.rotY;
        }
      }

      ms.hudTimer += dt;
      if (ms.hudTimer >= 0.08) {
        ms.hudTimer = 0;
        onHudUpdate({
          timeRemaining: ms.timeRemaining,
          countdownPhase: newPhase,
          speedKmh: 0,
          isBoosting: false,
          isDrifting: false,
          zoneName: getRegionName(drivers[0].x, drivers[0].z),
          playerCargo: 0,
          playerScore: 0,
          playerDeliveries: 0,
          standings: drivers.map((d, idx) => ({
            id: d.id,
            name: d.name,
            isPlayer: d.isPlayer,
            monkeyId: d.monkeyId,
            vehicleId: d.vehicleId,
            color: d.color,
            cargo: d.cargo,
            score: d.score,
            deliveries: d.deliveries,
            rank: idx + 1,
          })),
          minimapDrivers: drivers.map((d) => ({
            id: d.id,
            x: d.x,
            z: d.z,
            rotY: d.rotY,
            color: d.color,
            isPlayer: d.isPlayer,
            cargo: d.cargo,
          })),
          minimapCrates: crates
            .filter((c) => c.active)
            .map((c) => ({x: c.x, z: c.z, dropped: c.dropped})),
          playerBase: {
            x: pSlot.x,
            z: pSlot.z,
            color: customization.paintColor,
          },
          floatingNotice: null,
        });
      }
      return;
    }

    // --- 2. MATCH TIMER & END CHECK ---
    if(!freeRoam) ms.timeRemaining = Math.max(0, ms.timeRemaining - dt);
    if (ms.safePeriodTimer > 0) ms.safePeriodTimer = Math.max(0, ms.safePeriodTimer - dt);
    if (ms.noticeTimer > 0) {
      ms.noticeTimer -= dt;
      if (ms.noticeTimer <= 0) ms.floatingNotice = null;
    }

    const wholeSec = Math.ceil(ms.timeRemaining);
    if (wholeSec <= 10 && wholeSec > 0 && wholeSec !== ms.lastSecondTick) {
      ms.lastSecondTick = wholeSec;
      gameAudio.playCrispClick();
    }

    if (ms.timeRemaining <= 0 && !ms.matchEnded) {
      ms.matchEnded = true;
      const sorted = [...drivers].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.deliveries - a.deliveries;
      });
      const top = sorted[0];
      const winners = sorted.filter(
        (d) => d.score === top.score && d.deliveries === top.deliveries,
      );
      const playerWon = winners.some((w) => w.isPlayer);
      const standings: DriverStanding[] = sorted.map((d, idx) => ({
        id: d.id,
        name: d.name,
        isPlayer: d.isPlayer,
        monkeyId: d.monkeyId,
        vehicleId: d.vehicleId,
        color: d.color,
        cargo: d.cargo,
        score: d.score,
        deliveries: d.deliveries,
        rank: idx + 1,
      }));

      setGameState((prev) => ({
        ...prev,
        score: drivers[0].score,
        status: playerWon ? 'VICTORY' : 'GAME_OVER',
      }));
      onMatchFinished({
        standings,
        winnerIds: winners.map((w) => w.id),
        playerWon,
        isSharedVictory: winners.length > 1,
        difficulty,
      });
      return;
    }

    // --- 3. SMOOTH CONTROLLABLE VEHICLE PHYSICS & ROAD-GRAPH AI ---
    const maxCargo = getConfig('maxCargo');
    const baseMaxSpeed = getConfig('maxSpeed');
    const baseAccel = getConfig('acceleration');
    const baseTurnRate = getConfig('turnRate');
    const gravity = getConfig('gravity');
    const diffCfg = DIFFICULTIES[difficulty];

    const actions = inputRef.current?.actions;
    const analog = inputRef.current?.analogMove;

    let anyCrateVisibilityChanged = false;
    let anyCargoChanged = false;

    for (let i = 0; i < drivers.length; i++) {
      const d = drivers[i];
      const body = bodyRefs.current[i];
      const vg = visualGroupRefs.current[i];
      if (!body || !isBodyAlive(body)) continue;

      if (d.boostTimer > 0) d.boostTimer = Math.max(0, d.boostTimer - dt);
      if (d.spinTimer > 0) d.spinTimer = Math.max(0, d.spinTimer - dt);
      if (d.peelCooldown > 0) d.peelCooldown = Math.max(0, d.peelCooldown - dt);
      if (d.hitCooldown > 0) d.hitCooldown = Math.max(0, d.hitCooldown - dt);
      if (d.pickupLockTimer > 0)
        d.pickupLockTimer = Math.max(0, d.pickupLockTimer - dt);
      if (d.recoverCooldown > 0)
        d.recoverCooldown = Math.max(0, d.recoverCooldown - dt);
      if (d.poseTimer > 0) {
        d.poseTimer -= dt;
        if (d.poseTimer <= 0) d.pose = 'driving';
      }

      const bt = body.translation();
      d.x = bt.x;
      d.z = bt.z;

      let throttle = 0;
      let rawSteer = 0;
      let drifting = false;

      if (d.isPlayer) {
        if (actions?.up) throttle += 1;
        if (actions?.down) throttle -= 1;
        if (actions?.left) rawSteer -= 1;
        if (actions?.right) rawSteer += 1;
        if (analog && Math.abs(analog.x) > 0.08) {
          rawSteer = THREE.MathUtils.clamp(rawSteer + analog.x, -1, 1);
        }
        // Intentional drift only when moving forward meaningfully
        drifting = Boolean(actions?.drift) && d.speed > 7.5;
        if (actions?.recover && d.recoverCooldown <= 0) {
          recoverDriverToSafeRoad(d, i, false);
        }
      } else {
        // Smart Multi-Region Road-Graph AI
        d.aiRetargetTimer -= dt;
        const home = PLAYER_BASE_SLOTS[d.slotIndex];
        const mustDeliver =
          d.cargo >= maxCargo ||
          (d.cargo >= 3 && Math.hypot(home.x - d.x, home.z - d.z) < 65) ||
          (d.cargo >= 2 && ms.timeRemaining < 26) ||
          (d.cargo >= 1 && ms.timeRemaining < 12);

        if (mustDeliver) {
          d.aiGoalX = home.x;
          d.aiGoalZ = home.z;
        } else if (d.aiRetargetTimer <= 0) {
          d.aiRetargetTimer = 0.65 + Math.random() * 0.45;
          let foundTarget = false;

          if (Math.random() < diffCfg.aiAggression && d.cargo < maxCargo) {
            let bestRival: DriverRuntime | null = null;
            let bestDist = 28;
            for (const other of drivers) {
              if (other.id === d.id || other.cargo < 2) continue;
              const dist = Math.hypot(other.x - d.x, other.z - d.z);
              if (dist < bestDist) {
                bestDist = dist;
                bestRival = other;
              }
            }
            if (bestRival) {
              d.aiGoalX = bestRival.x;
              d.aiGoalZ = bestRival.z;
              foundTarget = true;
            }
          }

          if (!foundTarget) {
            let bestDist = Infinity;
            for (const c of crates) {
              if (!c.active) continue;
              const dist =
                Math.hypot(c.x - d.x, c.z - d.z) * (c.dropped ? 0.72 : 1.0);
              if (dist < bestDist) {
                bestDist = dist;
                d.aiGoalX = c.x;
                d.aiGoalZ = c.z;
              }
            }
          }
        }

        // Route via road/bridge/shortcut graph so AI follows streets & avoids water
        const nextPt = findNextGraphPoint(
          d.x,
          d.z,
          d.aiGoalX,
          d.aiGoalZ,
          difficulty !== 'easy',
        );
        d.aiTargetX = nextPt.x;
        d.aiTargetZ = nextPt.z;

        const dx = d.aiTargetX - d.x;
        const dz = d.aiTargetZ - d.z;
        let desiredRotY = Math.atan2(-dx, -dz);

        // Lookahead shoreline/water protection
        const lookDist = 8.0;
        const aheadX = d.x - Math.sin(d.rotY) * lookDist;
        const aheadZ = d.z - Math.cos(d.rotY) * lookDist;
        const aheadSurf = getSurfaceType(aheadX, aheadZ);
        if (
          aheadSurf === 'water' ||
          Math.hypot(aheadX, aheadZ) > ISLAND_HALF_EXTENT - 10
        ) {
          desiredRotY = Math.atan2(d.x, d.z);
        }

        const angleDiff =
          THREE.MathUtils.euclideanModulo(
            desiredRotY - d.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;

        rawSteer = THREE.MathUtils.clamp(-angleDiff * 1.45, -1, 1);
        throttle = Math.abs(angleDiff) > 1.75 ? 0.45 : 1.0;
        drifting = Math.abs(angleDiff) > 0.95 && d.speed > 13.5;

        if (Math.abs(d.speed) < 2.0) {
          d.stuckTimer += dt;
          if (d.stuckTimer > 2.4 && d.recoverCooldown <= 0) {
            recoverDriverToSafeRoad(d, i, false);
          }
        } else {
          d.stuckTimer = 0;
        }
      }

      // Surface traction & speed balance
      const surface = getSurfaceType(d.x, d.z);
      let surfaceSpeedMult = d.isPlayer ? 1.0 : diffCfg.aiSpeedFactor;
      let lateralGrip = drifting ? 2.65 : 8.4;

      const onWater = surface === 'water';
      const enteringWater = onWater && !animRefs.current[i].onWater;
      if (onWater) {
        surfaceSpeedMult *= .72;
        lateralGrip = 2.8;
        drifting = false;
        if (enteringWater) {
          d.driftCharge=0; d.wasDrifting=false;
          spawnBurst(d.x,WATER_LEVEL+.18,d.z,'#dffbff',12,4,.23,.65);
          if(d.isPlayer){gameAudio.playWaterSplash();pushNotice('AMPHIBIOUS MODE — EXPLORE THE OCEAN!','#53C7EC');}
        }
      } else if (surface === 'dirt') {
        surfaceSpeedMult *= 0.92;
        lateralGrip = drifting ? 2.4 : 6.6;
      } else if (surface === 'grass') {
        surfaceSpeedMult *= 0.88;
        lateralGrip = drifting ? 2.4 : 6.4;
      } else if (surface === 'sand') {
        surfaceSpeedMult *= 0.82;
        lateralGrip = drifting ? 2.2 : 5.4;
      } else if (surface === 'mud') {
        surfaceSpeedMult *= d.boostTimer > 0 ? 0.95 : 0.62;
        lateralGrip = 4.2;
      }

      // Boost Pads
      for (const bp of BOOST_PADS) {
        if (Math.hypot(d.x - bp.x, d.z - bp.z) < 3.6) {
          if (d.boostTimer <= 0.8) {
            d.boostTimer = 1.65;
            if (d.isPlayer) gameAudio.playPowerupChime();
            spawnBurst(d.x, d.y + 0.5, d.z, '#53C7EC', 8, 5, 0.25, 0.5);
          }
        }
      }

      // Banana Peels
      if (d.peelCooldown <= 0) {
        for (const p of PEEL_SPOTS) {
          if (Math.hypot(d.x - p.x, d.z - p.z) < 1.65) {
            d.spinTimer = 0.78;
            d.peelCooldown = 3.4;
            d.pose = 'stunned';
            d.poseTimer = 0.95;
            if (d.isPlayer) {
              gameAudio.playErrorBuzz();
              pushNotice('SLIPPERY BANANA PEEL!', '#FFD43B');
            }
            spawnBurst(d.x, d.y + 0.4, d.z, '#FFD43B', 8, 5, 0.22, 0.5);
            break;
          }
        }
      }

      // Drift mini-turbo charge & release reward
      if (drifting && Math.abs(rawSteer) > 0.25) {
        d.driftCharge += dt;
        d.wasDrifting = true;
      } else {
        if (d.wasDrifting && d.driftCharge >= 0.75) {
          d.boostTimer = Math.max(d.boostTimer, 0.9);
          if (d.isPlayer) {
            gameAudio.playConfirmSelect();
            pushNotice('DRIFT BOOST!', '#53C7EC');
          }
          spawnBurst(d.x, d.y + 0.4, d.z, '#53C7EC', 8, 5, 0.24, 0.45);
        }
        d.driftCharge = 0;
        d.wasDrifting = false;
      }

      // Smooth input, progressively damp yaw at speed, and brake before reversing.
      d.smoothSteer = smoothSteering(d.smoothSteer,rawSteer,dt,drifting);
      if(d.spinTimer>0){d.rotY+=dt*7.8;d.speed*=Math.max(0,1-dt*1.9);}
      else {
        const tune=VEHICLE_TUNING[d.vehicleId]??{speed:1,accel:1,turn:1};
        d.rotY -= yawDelta(d.smoothSteer,d.speed,baseTurnRate*tune.turn*(onWater?.78:1),dt,drifting,d.isPlayer?1:diffCfg.aiTurnEfficiency);
        const cap=baseMaxSpeed*surfaceSpeedMult*tune.speed;
        if(onWater && throttle>=0 && Math.abs(d.speed)>cap*(d.boostTimer>0?1.16:1)) {
          const target=Math.sign(d.speed)*cap*(d.boostTimer>0?1.16:1);
          d.speed=THREE.MathUtils.lerp(d.speed,target,1-Math.exp(-dt*2.4));
        } else d.speed=advanceSpeed(d.speed,throttle,cap,baseAccel*tune.accel*(onWater?.78:1),dt,surface==='mud',d.boostTimer>0);
      }

      // Align velocity smoothly along -Z heading (balanced traction vs intentional drift)
      const fwdX = -Math.sin(d.rotY);
      const fwdZ = -Math.cos(d.rotY);
      const targetVx = fwdX * d.speed;
      const targetVz = fwdZ * d.speed;
      const blend = 1 - Math.exp(-lateralGrip * dt);
      d.vx = THREE.MathUtils.lerp(d.vx, targetVx, blend);
      d.vz = THREE.MathUtils.lerp(d.vz, targetVz, blend);

      body.setLinvel(toVec3({x: d.vx, y: 0, z: d.vz}), true);

      // Vertical Terrain, Bridge, Overlook Slope & Ramp Jump Physics
      const groundY = onWater ? waterFloatHeight(WATER_LEVEL,d.x,d.z,t) : getGroundSurfaceHeight(d.x,d.z);
      const ramp = getRampSampleAt(d.x, d.z);
      if (d.grounded && ramp && ramp.boostUp && d.speed > 9.0) {
        d.vy = 7.2 + d.speed * 0.16;
        d.grounded = false;
        if (d.isPlayer) gameAudio.playRetroJump();
      }

      if (onWater) {
        d.y=waterDriveHeight(d.y,groundY,dt);
        d.vy=0;d.grounded=true;
      } else if (!d.grounded || d.y > groundY + 0.12) {
        d.vy += gravity * dt;
        d.y += d.vy * dt;
        if (d.y <= groundY) {
          if (d.vy < -5.8 && d.isPlayer) {
            gameAudio.playJumpLandingThud();
            if (cameraShakeEnabled)
              ms.cameraShake = Math.max(ms.cameraShake, 0.22);
          }
          d.y = groundY;
          d.vy = 0;
          d.grounded = true;
        }
      } else {
        d.y = THREE.MathUtils.lerp(d.y, groundY, Math.min(1, dt * 18));
        d.vy = 0;
        d.grounded = true;
      }

      // Amphibious mode retains cargo and position. Manual road recovery remains available.

      // Suspension, Wheel Steering & Chassis Pitch/Roll
      const terrainSlopePitch = onWater ? Math.sin(t*1.4+d.z*.11)*.045 : THREE.MathUtils.clamp(
        (getGroundSurfaceHeight(d.x - fwdX * 1.4, d.z - fwdZ * 1.4) - groundY) *
          0.32,
        -0.28,
        0.28,
      );
      d.steerAngle = THREE.MathUtils.lerp(
        d.steerAngle,
        -d.smoothSteer * 0.38,
        Math.min(1, dt * 10),
      );
      const anim = animRefs.current[i];
      anim.onWater=onWater;
      anim.waterline=WATER_LEVEL+oceanWave(d.x,d.z,t)-d.y;
      anim.speed = d.speed;
      anim.steerAngle = d.steerAngle;
      anim.wheelSpin += (d.speed * dt) / 0.42;
      anim.isBoosting = d.boostTimer > 0;
      anim.pose = d.pose;

      const targetRoll = THREE.MathUtils.clamp(
        d.smoothSteer *
          (d.speed / baseMaxSpeed) *
          (drifting ? 0.19 : 0.11),
        -0.2,
        0.2,
      );
      const targetPitch = THREE.MathUtils.clamp(
        -throttle * 0.045 +
          terrainSlopePitch +
          (!d.grounded ? -d.vy * 0.018 : 0),
        -0.28,
        0.28,
      );
      anim.roll = THREE.MathUtils.lerp(anim.roll, targetRoll+(onWater?Math.sin(t*1.7+d.x*.08)*.065:0), Math.min(1, dt * 9));
      anim.pitch = THREE.MathUtils.lerp(
        anim.pitch,
        targetPitch,
        Math.min(1, dt * 9),
      );
      anim.suspensionOffset =
        Math.sin(t * 12 + i) * (Math.abs(d.speed) * 0.0014) +
        (d.grounded ? 0 : 0.06);

      if (vg) {
        vg.position.y = d.y;
        vg.rotation.y = d.rotY;
      }

      // Player Ambient Engine & Drift Skid Audio
      if (d.isPlayer) {
        ms.engineSfxTimer -= dt;
        if (ms.engineSfxTimer <= 0 && Math.abs(d.speed) > 1.5) {
          ms.engineSfxTimer = 0.11;
          gameAudio.playEnginePulse(Math.abs(d.speed) / baseMaxSpeed);
        }
        ms.driftSfxTimer -= dt;
        if (drifting && Math.abs(d.smoothSteer) > 0.25 && ms.driftSfxTimer <= 0) {
          ms.driftSfxTimer = 0.16;
          gameAudio.playDriftSkid();
        }
      }

      // Tire Smoke & Surface Dust Particles
      if (onWater && Math.abs(d.speed)>1.8 && ms.wheelDustTimer<=0) {
        spawnBurst(d.x-fwdX*1.5,WATER_LEVEL+.10,d.z-fwdZ*1.5,'#e5fcff',2,2.4,.18,.55);
      } else if (d.grounded && Math.abs(d.speed) > 6.5 && ms.wheelDustTimer <= 0) {
        if (
          drifting ||
          surface === 'dirt' ||
          surface === 'sand' ||
          surface === 'mud' ||
          d.boostTimer > 0
        ) {
          const dustCol =
            d.boostTimer > 0
              ? '#53C7EC'
              : drifting
                ? '#FFF9E8'
                : surface === 'mud'
                  ? '#6E4B2E'
                  : surface === 'dirt'
                    ? '#CA945D'
                    : '#F4D58D';
          spawnBurst(
            d.x + Math.sin(d.rotY) * 1.45,
            d.y + 0.22,
            d.z + Math.cos(d.rotY) * 1.45,
            dustCol,
            drifting ? 2 : 1,
            2.1,
            drifting ? 0.34 : 0.24,
            0.44,
          );
        }
      }

      // Collect Banana Crates
      if (d.cargo < maxCargo && d.pickupLockTimer <= 0) {
        for (let ci = 0; ci < crates.length; ci++) {
          const c = crates[ci];
          if (!c.active) continue;
          if (
            Math.hypot(c.x - d.x, c.z - d.z) < 2.35 &&
            Math.abs(c.y - d.y) < 2.6
          ) {
            c.active = false;
            c.respawnTimer = c.dropped ? 0 : 7.5;
            d.cargo += 1;
            d.pose = 'happy';
            d.poseTimer = 0.7;
            anyCrateVisibilityChanged = true;
            anyCargoChanged = true;
            spawnBurst(c.x, c.y + 0.5, c.z, '#FFD43B', 8, 5, 0.26, 0.55);
            if (d.isPlayer) {
              gameAudio.playCoinPickup();
              if (d.cargo >= maxCargo) {
                pushNotice('CARGO FULL! RETURN TO BASE!', '#FFD43B');
              }
            }
            if (d.cargo >= maxCargo) break;
          }
        }
      }

      // Bank Cargo at Home Delivery Base
      if (d.cargo > 0) {
        const home = PLAYER_BASE_SLOTS[d.slotIndex];
        if (Math.hypot(d.x - home.x, d.z - home.z) < 5.0) {
          const delivered = d.cargo;
          d.score += delivered;
          d.deliveries += 1;
          d.cargo = 0;
          d.pose = 'victory';
          d.poseTimer = 1.4;
          anyCargoChanged = true;
          spawnBurst(home.x, d.y + 1.0, home.z, d.color, 16, 7.5, 0.34, 0.85);
          if (d.isPlayer) {
            gameAudio.playLevelUpStinger();
            pushNotice(
              `+${delivered} BANANA${delivered > 1 ? 'S' : ''} BANKED!`,
              '#65BC68',
            );
            setGameState((prev) => ({...prev, score: d.score}));
          }
        }
      }
    }

    if (ms.wheelDustTimer <= 0) ms.wheelDustTimer = 0.08;
    else ms.wheelDustTimer -= dt;

    // --- 4. WEIGHTY VEHICLE COLLISIONS & CARGO SPILLS ---
    if (ms.safePeriodTimer <= 0) {
      for (let i = 0; i < drivers.length; i++) {
        for (let j = i + 1; j < drivers.length; j++) {
          const a = drivers[i];
          const b = drivers[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.01 && dist < 2.55) {
            const nx = dx / dist;
            const nz = dz / dist;
            const relSpeed = Math.hypot(a.vx - b.vx, a.vz - b.vz);

            if (relSpeed > 10.5) {
              const push = Math.min(14, relSpeed * 0.58);
              a.vx -= nx * push;
              a.vz -= nz * push;
              b.vx += nx * push;
              b.vz += nz * push;
              a.speed *= 0.72;
              b.speed *= 0.72;

              const aSpeed = Math.abs(a.speed);
              const bSpeed = Math.abs(b.speed);
              const victim = aSpeed < bSpeed ? a : b;
              const attacker = victim === a ? b : a;

              if (victim.hitCooldown <= 0 && victim.cargo > 0) {
                const spillCount = relSpeed > 17 && victim.cargo >= 2 ? 2 : 1;
                victim.cargo -= spillCount;
                victim.hitCooldown = 2.2;
                victim.pickupLockTimer = 1.1;
                victim.pose = 'stunned';
                victim.poseTimer = 1.0;
                anyCargoChanged = true;

                for (let sc = 0; sc < spillCount; sc++) {
                  const slot = crates.find((c) => !c.active && c.dropped);
                  if (slot) {
                    const ang = Math.random() * Math.PI * 2;
                    slot.active = true;
                    slot.x = victim.x + Math.cos(ang) * 2.5;
                    slot.y = victim.y + 1.4;
                    slot.z = victim.z + Math.sin(ang) * 2.5;
                    slot.vx = Math.cos(ang) * 6.5;
                    slot.vy = 6.2;
                    slot.vz = Math.sin(ang) * 6.5;
                    anyCrateVisibilityChanged = true;
                  }
                }

                if (attacker.isPlayer || victim.isPlayer) {
                  gameAudio.playMeleePunch();
                  if (cameraShakeEnabled) ms.cameraShake = 0.34;
                  if (attacker.isPlayer) {
                    pushNotice('CARGO KNOCKED LOOSE!', '#FFD43B');
                  } else if (victim.isPlayer) {
                    pushNotice('BUMPED! CARGO SPILLED!', '#F45B48');
                  }
                }
              } else if (a.hitCooldown <= 0 || b.hitCooldown <= 0) {
                if (a.isPlayer || b.isPlayer) {
                  gameAudio.playMeleePunch();
                  if (cameraShakeEnabled) ms.cameraShake = 0.16;
                }
                a.hitCooldown = Math.max(a.hitCooldown, 0.55);
                b.hitCooldown = Math.max(b.hitCooldown, 0.55);
              }
              spawnBurst(
                (a.x + b.x) * 0.5,
                Math.max(a.y, b.y) + 1.0,
                (a.z + b.z) * 0.5,
                '#FFF9E8',
                10,
                6.0,
                0.3,
                0.5,
              );
            }
          }
        }
      }
    }

    // --- 5. CRATE BOBBING & RESPAWN ---
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (!c.active) {
        if (!c.dropped && c.respawnTimer > 0) {
          c.respawnTimer -= dt;
          if (c.respawnTimer <= 0) {
            c.active = true;
            anyCrateVisibilityChanged = true;
          }
        }
        continue;
      }

      if (c.dropped) {
        const gH = getGroundSurfaceHeight(c.x, c.z) + 0.38;
        if (c.y > gH || c.vy > 0) {
          c.x = THREE.MathUtils.clamp(c.x + c.vx * dt, -ISLAND_HALF_EXTENT, ISLAND_HALF_EXTENT);
          c.z = THREE.MathUtils.clamp(c.z + c.vz * dt, -ISLAND_HALF_EXTENT, ISLAND_HALF_EXTENT);
          c.vy += gravity * dt;
          c.y += c.vy * dt;
          if (c.y <= gH) {
            c.y = gH;
            c.vy = 0;
            c.vx = 0;
            c.vz = 0;
          }
        }
      }

      const cm = crateMeshRefs.current[i];
      if (cm) {
        cm.position.set(
          c.x,
          c.y + Math.sin(t * 3.2 + c.bobPhase) * 0.16,
          c.z,
        );
        cm.rotation.y = t * 1.4 + c.bobPhase;
      }
    }

    if (anyCrateVisibilityChanged) syncCrateVisibilities();
    if (anyCargoChanged) syncDriverCargos();

    // --- 6. DELIVERY GUIDE ARROW ---
    const player = drivers[0];
    if (deliveryArrowRef.current) {
      const arrow = deliveryArrowRef.current;
      if (player.cargo > 0) {
        const home = PLAYER_BASE_SLOTS[0];
        arrow.visible = true;
        arrow.position.set(
          player.x,
          player.y + 2.8 + Math.sin(t * 5) * 0.12,
          player.z,
        );
        arrow.rotation.y = Math.atan2(-(home.x - player.x), -(home.z - player.z));
      } else {
        arrow.visible = false;
      }
    }

    // --- 7. POOLED PARTICLES ---
    if (particleMeshRef.current) {
      const pm = particleMeshRef.current;
      const pool = particlesRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) {
          particleDummy.position.set(0, -100, 0);
          particleDummy.scale.set(0, 0, 0);
          particleDummy.updateMatrix();
          pm.setMatrixAt(i, particleDummy.matrix);
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy -= 12 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = p.size * (1 - p.life / p.maxLife);
        particleDummy.position.set(p.x, p.y, p.z);
        particleDummy.scale.set(s, s, s);
        particleDummy.updateMatrix();
        pm.setMatrixAt(i, particleDummy.matrix);
        tempColor.set(p.color);
        pm.setColorAt(i, tempColor);
      }
      pm.instanceMatrix.needsUpdate = true;
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    }

    // --- 8. REFINED SMOOTH THIRD-PERSON DRIVING CAMERA ---
    const camDist = getConfig('cameraZ') + (player.boostTimer > 0 ? 1.4 : 0);
    const camHeight = getConfig('cameraY');
    camDesired.set(
      player.x + Math.sin(player.rotY) * camDist,
      player.y + camHeight,
      player.z + Math.cos(player.rotY) * camDist,
    );
    const terrainAtCam = Math.max(
      WATER_LEVEL + 1.8,
      getTerrainHeight(camDesired.x, camDesired.z) + 2.6,
    );
    if (camDesired.y < terrainAtCam) camDesired.y = terrainAtCam;

    if (ms.cameraShake > 0) {
      ms.cameraShake = Math.max(0, ms.cameraShake - dt * 1.4);
      camDesired.x += (Math.random() - 0.5) * ms.cameraShake * 0.9;
      camDesired.y += (Math.random() - 0.5) * ms.cameraShake * 0.75;
    }

    camera.position.lerp(camDesired, 1-Math.exp(-dt*3.8));
    camLookAt.set(
      player.x - Math.sin(player.rotY) * 5.2,
      player.y + 1.55,
      player.z - Math.cos(player.rotY) * 5.2,
    );
    camLookTarget.lerp(camLookAt, 1-Math.exp(-dt*5.8));
    camera.lookAt(camLookTarget);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov =
        getConfig('fov') +
        Math.min(8, Math.abs(player.speed) * 0.18) +
        (player.boostTimer > 0 ? 6 : 0);
      if (Math.abs(camera.fov - targetFov) > 0.15) {
        camera.fov = THREE.MathUtils.lerp(
          camera.fov,
          targetFov,
          Math.min(1, dt * 5),
        );
        camera.updateProjectionMatrix();
      }
    }

    // --- 9. THROTTLED HUD SNAPSHOT ---
    ms.hudTimer += dt;
    if (ms.hudTimer >= 0.08) {
      ms.hudTimer = 0;
      const sorted = [...drivers].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.deliveries !== a.deliveries) return b.deliveries - a.deliveries;
        return b.cargo - a.cargo;
      });
      onHudUpdate({
        timeRemaining: ms.timeRemaining,
        countdownPhase: -1,
        speedKmh: Math.round(Math.abs(player.speed) * 3.6),
        isBoosting: player.boostTimer > 0,
        isDrifting: Boolean(actions?.drift) && Math.abs(player.speed) > 7.5,
        zoneName: getRegionName(player.x, player.z),
        playerCargo: player.cargo,
        playerScore: player.score,
        playerDeliveries: player.deliveries,
        standings: sorted.map((d, idx) => ({
          id: d.id,
          name: d.name,
          isPlayer: d.isPlayer,
          monkeyId: d.monkeyId,
          vehicleId: d.vehicleId,
          color: d.color,
          cargo: d.cargo,
          score: d.score,
          deliveries: d.deliveries,
          rank: idx + 1,
        })),
        minimapDrivers: drivers.map((d) => ({
          id: d.id,
          x: d.x,
          z: d.z,
          rotY: d.rotY,
          color: d.color,
          isPlayer: d.isPlayer,
          cargo: d.cargo,
        })),
        minimapCrates: crates
          .filter((c) => c.active)
          .map((c) => ({x: c.x, z: c.z, dropped: c.dropped})),
        playerBase: {
          x: PLAYER_BASE_SLOTS[0].x,
          z: PLAYER_BASE_SLOTS[0].z,
          color: customization.paintColor,
        },
        floatingNotice: ms.floatingNotice,
      });
    }
  });

  return (
    <group>
      <BananaBayWorld
        playerColor={customization.paintColor}
        playerSlotIndex={0}
        driverColors={driverColors}
        castShadow={quality === 'high'}
      />

      {/* Four Physical Vehicle RigidBodies */}
      {roster.map((r, idx) => {
        const slot = PLAYER_BASE_SLOTS[r.slotIndex];
        return (
          <RigidBody
            key={r.id}
            ref={(el) => {
              bodyRefs.current[idx] = el;
            }}
            colliders={false}
            type="dynamic"
            mass={1.8}
            linearDamping={0}
            position={[slot.x, 0, slot.z]}
            enabledTranslations={[true, false, true]}
            lockRotations>
            <CapsuleCollider
              args={[0.3, 0.8]}
              position={[0, 1.08, 0]}
              friction={0}
              restitution={0.42}
            />
            <group
              ref={(el) => {
                visualGroupRefs.current[idx] = el;
              }}
              rotation={[0, slot.rotY, 0]}>
              <CartoonVehicle
                vehicleId={r.vehicleId}
                monkeyId={r.monkeyId}
                paintColor={r.color}
                cargoCount={driverCargos[idx]}
                animRef={animWrappers[idx]}
                castShadow={quality === 'high'}
              />
              {!r.isPlayer && (
                <Html
                  position={[0, 2.55, 0]}
                  center
                  distanceFactor={20}
                  style={{pointerEvents: 'none'}}>
                  <div
                    className="px-2 py-0.5 rounded font-black text-[10px] tracking-wide whitespace-nowrap border-2 border-[#20252B] shadow-sm"
                    style={{
                      backgroundColor: r.color,
                      color: '#20252B',
                    }}>
                    {r.name}{' '}
                    {aiTagCargos[idx] > 0 ? `(${aiTagCargos[idx]}/5)` : ''}
                  </div>
                </Html>
              )}
            </group>
          </RigidBody>
        );
      })}

      {/* Floating Delivery Arrow above Player Vehicle */}
      <group ref={deliveryArrowRef} visible={false}>
        <mesh position={[0, 0, -0.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.38, 0.72, 6]} />
          <meshStandardMaterial
            color="#FFD43B"
            emissive="#FFD43B"
            emissiveIntensity={0.45}
          />
        </mesh>
        <mesh position={[0, 0, 0.25]}>
          <boxGeometry args={[0.26, 0.2, 0.65]} />
          <meshStandardMaterial
            color="#FFD43B"
            emissive="#FFD43B"
            emissiveIntensity={0.45}
          />
        </mesh>
      </group>

      {/* Banana Crates */}
      {cratesRef.current.map((c, idx) => (
        <group
          key={c.id}
          ref={(el) => {
            crateMeshRefs.current[idx] = el;
          }}
          position={[c.x, c.y, c.z]}
          visible={crateVisibilities[idx]}>
          <BananaCrateModel scale={1.4} castShadow={quality === 'high'} />
          <mesh position={[0, -0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.64, 0.9, 16]} />
            <meshBasicMaterial color="#FFD43B" transparent opacity={0.78} />
          </mesh>
        </group>
      ))}

      {/* Pooled VFX Particles */}
      <instancedMesh
        ref={particleMeshRef}
        args={[undefined, undefined, PARTICLE_POOL_SIZE]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial vertexColors roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

function canCreateWebGLContext(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

function WebGlUnavailableFallback() {
  return (
    <div
      role="alert"
      className="w-full h-full flex items-center justify-center bg-[#20252B] text-[#FFF9E8] p-6 text-center text-sm font-bold">
      3D graphics unavailable on this device or browser tab.
    </div>
  );
}

const WEBGL_CONTEXT_ERROR_RE = /webgl2? context/i;

class CanvasErrorBoundary extends Component<
  {readonly children: React.ReactNode},
  {readonly error: Error | null}
> {
  state: {readonly error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error) {
    if (WEBGL_CONTEXT_ERROR_RE.test(error?.message ?? '')) {
      console.error(error);
    }
  }

  render() {
    if (this.state.error) {
      if (!WEBGL_CONTEXT_ERROR_RE.test(this.state.error.message ?? '')) {
        throw this.state.error;
      }
      return <WebGlUnavailableFallback />;
    }
    return this.props.children;
  }
}

export interface GameProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  gameStateRef: MutableRefObject<GameState>;
  externalInputRef?: MutableRefObject<InputSnapshot>;
  screenMode: ScreenMode;
  isPaused: boolean;
  onTogglePause: () => void;
  customization: PlayerCustomization;
  difficulty: DifficultyId;
  freeRoam?: boolean;
  cameraShakeEnabled: boolean;
  quality: GraphicsQuality;
  matchStandings: DriverStanding[];
  onHudUpdate: (hud: HudSnapshot) => void;
  onMatchFinished: (summary: MatchSummary) => void;
}

export function Game({
  gameState,
  setGameState,
  gameStateRef,
  externalInputRef,
  screenMode,
  isPaused,
  onTogglePause,
  customization,
  difficulty,
  freeRoam = false,
  cameraShakeEnabled,
  quality,
  matchStandings,
  onHudUpdate,
  onMatchFinished,
}: GameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useInput(containerRef, {enabled: true, externalInputRef});
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);
  const lastCancelRef = useRef(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && gameStateRef.current.status === 'PLAYING') {
        e.preventDefault();
        onTogglePause();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameStateRef, onTogglePause]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const cancelNow = Boolean(inputRef.current?.actions?.cancel);
      if (
        cancelNow &&
        !lastCancelRef.current &&
        gameStateRef.current.status === 'PLAYING'
      ) {
        onTogglePause();
      }
      lastCancelRef.current = cancelNow;
    }, 50);
    return () => window.clearInterval(id);
  }, [gameStateRef, inputRef, onTogglePause]);

  const createGlRenderer = useCallback(
    (defaultProps: Record<string, unknown>) => {
      try {
        const renderer = new THREE.WebGLRenderer({
          ...defaultProps,
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        return renderer;
      } catch (err) {
        console.error(err);
        setWebGlAvailable(false);
        return new Promise<never>(() => {});
      }
    },
    [],
  );

  const isInMatch = gameState.status === 'PLAYING';
  const isResults =
    gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER';

  return (
    <div ref={containerRef} className="w-full h-full canvas-wrapper">
      {webGlAvailable ? (
        <CanvasErrorBoundary>
          <Canvas
            shadows={quality === 'high'}
            dpr={quality === 'high' ? [1, 1.5] : 1}
            camera={INITIAL_CAMERA_CONFIG}
            gl={createGlRenderer}>
            <color attach="background" args={[SKY_COLOR]} />
            <fog attach="fog" args={[SKY_COLOR, 160, 550]} />
            <Suspense fallback={null}>
              <CameraSetup />

              <ambientLight
                color={getConfig('ambientColor')}
                intensity={getConfig('ambientIntensity')}
              />
              <SunLight quality={quality} />
              <hemisphereLight
                color={getConfig('hemiSkyColor')}
                groundColor={getConfig('hemiGroundColor')}
                intensity={getConfig('hemiIntensity')}
              />

              {isInMatch && (
                <Physics
                  gravity={[0, getConfig('gravity'), 0]}
                  timeStep={1 / 60}
                  interpolate={false}
                  paused={isPaused}>
                  <MatchScene
                    gameState={gameState}
                    setGameState={setGameState}
                    gameStateRef={gameStateRef}
                    inputRef={inputRef}
                    isPaused={isPaused}
                    customization={customization}
                    difficulty={difficulty}
                    freeRoam={freeRoam}
                    cameraShakeEnabled={cameraShakeEnabled}
                    quality={quality}
                    onHudUpdate={onHudUpdate}
                    onMatchFinished={onMatchFinished}
                  />
                </Physics>
              )}

              {gameState.status === 'START' && (
                <GarageScene3D
                  screenMode={screenMode}
                  vehicleId={customization.vehicleId}
                  monkeyId={customization.monkeyId}
                  paintColor={customization.paintColor}
                />
              )}

              {isResults && <PodiumScene3D standings={matchStandings} />}

              {quality === 'high' && (
                <EffectComposer>
                  <Bloom
                    luminanceThreshold={1.08}
                    luminanceSmoothing={0.8}
                    intensity={0.32}
                    mipmapBlur
                  />
                </EffectComposer>
              )}
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback />
      )}
    </div>
  );
}
