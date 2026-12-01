// tslint:disable
/* eslint-disable */
import {
  Activity,
  Gamepad,
  Home,
  Info,
  Pause,
  Play,
  RotateCw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ISLAND_HALF_EXTENT, OUTER_ISLANDS,
  ROAD_SEGMENTS,
  getIslandShoreRadius,
} from './components/BananaBayMap';
import {
  DIFFICULTIES,
  ISLAND_TIPS,
  MONKEYS,
  PAINT_SWATCHES,
  PLAYER_BASE_SLOTS,
  THEME,
  VEHICLES,
  getConfig,
} from './constants';
import {Game} from './Game';
import {createInitialInputSnapshot, type InputSnapshot} from './input';
import type {
  DifficultyId,
  GameSettings,
  HudSnapshot,
  MatchSummary,
  PlayerCustomization,
  ScreenMode,
} from './types';
import {
  BackgroundMusic,
  formatTime,
  gameAudio,
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
} from './utils';
import {GameState, MenuOverlay, useIsMobile} from './utils/helper';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

const STORAGE_CUSTOMIZATION_KEY = 'banana_bandits_customization_v1';
const STORAGE_SETTINGS_KEY = 'banana_bandits_settings_v1';

function loadCustomization(): PlayerCustomization {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOMIZATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.monkeyId && parsed?.vehicleId && parsed?.paintColor) {
        return parsed;
      }
    }
  } catch {}
  return {
    monkeyId: 'sunny',
    vehicleId: 'banana_express',
    paintColor: '#FFD43B',
  };
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.musicVolume === 'number') {
        return parsed;
      }
    }
  } catch {}
  return {
    musicVolume: getConfig('defaultMusicVolume'),
    sfxVolume: getConfig('defaultSfxVolume'),
    musicMuted: false,
    sfxMuted: false,
    cameraShake: getConfig('cameraShakeEnabled'),
    quality: window.matchMedia('(pointer: coarse)').matches ? 'balanced' : 'high',
  };
}

function createInitialHud(): HudSnapshot {
  return {
    timeRemaining: getConfig('matchDurationSec'),
    countdownPhase: 3,
    speedKmh: 0,
    isBoosting: false,
    isDrifting: false,
    zoneName: 'BANANA BAY CITY',
    playerCargo: 0,
    playerScore: 0,
    playerDeliveries: 0,
    standings: [],
    minimapDrivers: [],
    minimapCrates: [],
    playerBase: {
      x: PLAYER_BASE_SLOTS[0].x,
      z: PLAYER_BASE_SLOTS[0].z,
      color: '#FFD43B',
    },
    floatingNotice: null,
  };
}

/** Crisp Top-Area Navigation Map reflecting real Banana Bay shoreline, roads, bases, crates & drivers */
function IslandMinimap({
  hud,
  compact,
}: {
  hud: HudSnapshot;
  compact: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [expanded,setExpanded]=useState(false);
  const size = expanded ? Math.min(420,window.innerWidth*.7,window.innerHeight*.78) : compact ? 118 : 200;
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.code==='KeyM'&&!e.repeat)setExpanded(v=>!v);};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = size;
    const h = size;
    ctx.clearRect(0, 0, w, h);

    // Rich Ocean Backdrop + Shallow Coast Glow
    ctx.fillStyle = '#1276A8';
    ctx.fillRect(0, 0, w, h);

    const toPx = (wx: number, wz: number) => ({
      x: ((wx + ISLAND_HALF_EXTENT) / (2*ISLAND_HALF_EXTENT)) * w,
      y: ((wz + ISLAND_HALF_EXTENT) / (2*ISLAND_HALF_EXTENT)) * h,
    });

    // Organic Island Coastline Silhouette
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const r = getIslandShoreRadius(cos * 90, sin * 90);
      const p = toPx(cos * r, sin * r);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = '#5CB95F';
    ctx.fill();
    ctx.strokeStyle = '#F4D58D';
    ctx.lineWidth = compact ? 2.5 : 3.5;
    ctx.stroke();

    // Overlook Hill & Jungle Interior accents
    const hillP = toPx(72, 50);
    ctx.fillStyle = '#7FD066';
    ctx.beginPath();
    ctx.arc(hillP.x, hillP.y, w * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Offshore Coral Key and its neighboring uninhabited sandbar.
    for (const {x,z,r} of OUTER_ISLANDS) {
      const c=toPx(x,z); ctx.beginPath(); ctx.arc(c.x,c.y,r*w/(2*ISLAND_HALF_EXTENT),0,Math.PI*2);
      ctx.fillStyle='#61b76b';ctx.fill();ctx.strokeStyle='#f4d58d';ctx.lineWidth=2;ctx.stroke();
    }
    // Connected Roads (Asphalt vs Dirt Shortcuts)
    ctx.lineCap = 'round';
    for (const seg of ROAD_SEGMENTS) {
      const a = toPx(seg.ax, seg.az);
      const b = toPx(seg.bx, seg.bz);
      ctx.strokeStyle = seg.kind === 'asphalt' ? '#2A3038' : '#B9834E';
      ctx.lineWidth =
        seg.kind === 'asphalt' ? (compact ? 2.5 : 3.6) : compact ? 1.6 : 2.3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    if (!compact) {ctx.font='bold 7px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff9e8';ctx.strokeStyle='#203a37';ctx.lineWidth=2;
      for(const [label,x,z] of [['NORTH TOWN',0,-115],['BANANA CITY',-20,75],['JUNGLE',0,6],['CORAL KEY',235,-12],['MANGO PORT',-232,-4],['CLOUDTOP',0,-222],['SUNSET',12,254]] as const){const a=toPx(x,z);ctx.strokeText(label,a.x,a.y);ctx.fillText(label,a.x,a.y);}
      ctx.fillText('N ↑',w-15,12);}
    // All 4 Delivery Bases
    PLAYER_BASE_SLOTS.forEach((slot, idx) => {
      const bp = toPx(slot.x, slot.z);
      const col = idx === 0 ? hud.playerBase.color : slot.defaultColor;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, idx === 0 ? (compact ? 4.5 : 6) : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? '#FFF9E8' : '#20252B';
      ctx.lineWidth = idx === 0 ? 1.8 : 1;
      ctx.stroke();
    });

    // Active Banana Pickup Crates
    for (const c of hud.minimapCrates) {
      const cp = toPx(c.x, c.z);
      ctx.fillStyle = c.dropped ? '#FF8A2B' : '#FFD43B';
      ctx.fillRect(cp.x - 1.5, cp.y - 1.5, 3, 3);
    }

    // AI Drivers & Directional Player Arrow
    for (const d of hud.minimapDrivers) {
      const dp = toPx(d.x, d.z);
      if (d.isPlayer) {
        ctx.save();
        ctx.translate(dp.x, dp.y);
        // -Z forward on screen is UP (-Y), +rotY is CCW
        ctx.rotate(-d.rotY);
        ctx.fillStyle = d.color;
        ctx.strokeStyle = '#FFF9E8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const r = compact ? 5 : 6.2;
        ctx.moveTo(0, -r * 1.25);
        ctx.lineTo(r * 0.85, r);
        ctx.lineTo(0, r * 0.5);
        ctx.lineTo(-r * 0.85, r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, compact ? 3 : 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#20252B';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }, [hud, size, compact]);

  return (
    <button type="button" aria-label={expanded?"Close island map":"Expand island map"} onClick={()=>setExpanded(v=>!v)}
      className="rounded-xl border-[3px] border-[#FFD43B] overflow-hidden shadow-[4px_4px_0_#20252B] bg-[#1276A8] relative pointer-events-auto"
      style={{width: size, height: size}}>
      <canvas ref={canvasRef} width={size} height={size} />
      <span className="absolute bottom-0.5 right-1 text-[8px] font-black tracking-wider text-[#FFF9E8]/85 drop-shadow">
        {expanded?"CLOSE MAP":"MAP · M"}
      </span>
    </button>
  );
}

/**
 * Multi-touch landscape mobile driving controls (Steer Left/Right + Gas/Brake/Drift/Recover).
 * Always rendered when useIsMobile() is true, keeping >= 32px safe margin from screen edges.
 */
function MobileControls({
  inputRef,
}: {
  inputRef: React.MutableRefObject<InputSnapshot>;
}) {
  const activeButtonsRef = useRef<Map<number, string>>(new Map());

  const setAction = useCallback(
    (action: 'left' | 'right' | 'up' | 'down' | 'drift' | 'recover', on: boolean) => {
      inputRef.current.actions[action] = on;
    },
    [inputRef],
  );

  useEffect(() => {
    const clearAll = () => {
      activeButtonsRef.current.clear();
      inputRef.current.actions.left = false;
      inputRef.current.actions.right = false;
      inputRef.current.actions.up = false;
      inputRef.current.actions.down = false;
      inputRef.current.actions.drift = false;
      inputRef.current.actions.recover = false;
    };
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('blur', clearAll);
      clearAll();
    };
  }, [inputRef]);

  const bindBtn = (
    action: 'left' | 'right' | 'up' | 'down' | 'drift' | 'recover',
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      activeButtonsRef.current.set(e.pointerId, action);
      if (e.currentTarget.isConnected) {
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {}
      }
      setAction(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      activeButtonsRef.current.delete(e.pointerId);
      setAction(action, false);
    },
    onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (activeButtonsRef.current.has(e.pointerId)) {
        activeButtonsRef.current.delete(e.pointerId);
        setAction(action, false);
      }
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      activeButtonsRef.current.delete(e.pointerId);
      setAction(action, false);
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      activeButtonsRef.current.delete(e.pointerId);
      setAction(action, false);
    },
  });

  const btnBase =
    'w-14 h-14 min-w-[48px] min-h-[48px] rounded-xl border-2 border-[#20252B] shadow-[3px_3px_0_#20252B] font-black text-xs flex items-center justify-center pointer-events-auto touch-none select-none active:scale-95 transition-transform';

  return (
    <div className="absolute inset-0 pointer-events-none z-20 select-none">
      {/* Left Steering Cluster (>= 32px from left edge) */}
      <div className="absolute left-8 bottom-6 flex items-center gap-3">
        <button
          type="button"
          aria-label="Steer Left"
          {...bindBtn('left')}
          className={`${btnBase} bg-[#20252B]/90 text-[#FFF9E8] active:bg-[#FFD43B] active:text-[#20252B]`}>
          ◀
        </button>
        <button
          type="button"
          aria-label="Steer Right"
          {...bindBtn('right')}
          className={`${btnBase} bg-[#20252B]/90 text-[#FFF9E8] active:bg-[#FFD43B] active:text-[#20252B]`}>
          ▶
        </button>
      </div>

      {/* Right Pedals, Drift & Recover Cluster (>= 32px from right edge) */}
      <div className="absolute right-8 bottom-6 flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Recover Vehicle"
            {...bindBtn('recover')}
            className={`${btnBase} bg-[#53C7EC]/90 text-[#20252B]`}>
            ↺
          </button>
          <button
            type="button"
            aria-label="Handbrake Drift"
            {...bindBtn('drift')}
            className={`${btnBase} bg-[#F45B48]/95 text-[#FFF9E8]`}>
            DRIFT
          </button>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Accelerate"
            {...bindBtn('up')}
            className={`${btnBase} bg-[#FFD43B] text-[#20252B]`}>
            GAS
          </button>
          <button
            type="button"
            aria-label="Brake or Reverse"
            {...bindBtn('down')}
            className={`${btnBase} bg-[#20252B]/90 text-[#FFF9E8]`}>
            REV
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const {sdk, isReady} = usePlayground({enabled: Boolean((window as any).PlaygroundSDK || (window as any).__PLAYGROUND_PREVIEW__)});
  const isMobile = useIsMobile();
  const sharedInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());

  // Load Google Fonts matching DEADLINE DELIVERY playful arcade typography
  useEffect(() => {
    if (document.getElementById('banana-bandits-fonts')) return;
    const link = document.createElement('link');
    link.id = 'banana-bandits-fonts';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,900;1,800&family=Titan+One&display=swap';
    document.head.appendChild(link);
  }, []);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = initialLevel;
  const startScore = initialScore;
  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [gameKey, setGameKey] = useState(0);
  const [screenMode, setScreenMode] = useState<ScreenMode>('MENU');
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [freeRoam,setFreeRoam]=useState(false);
  const [customization, setCustomization] =
    useState<PlayerCustomization>(loadCustomization);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);

  // Pause & secondary modal states (kept separate from primary gameState!)
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(createInitialHud);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [bootReady, setBootReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setBootReady(true), 450);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % ISLAND_TIPS.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  // Sync audio volume & mute to gameAudio singleton and persist settings
  useEffect(() => {
    gameAudio.setVolume(settings.sfxVolume);
    gameAudio.setMuted(settings.sfxMuted);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOMIZATION_KEY,
        JSON.stringify(customization),
      );
    } catch {}
  }, [customization]);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey = ['PLAYING', 'PAUSED'].includes(gameState.status);
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  const startRun = useCallback(
    (level: number, score: number) => {
      levelStartScoreRef.current = score;
      prevLevelRef.current = level;
      runWonRef.current = false;
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsSettingsOpen(false);
      setMatchSummary(null);
      setHud(createInitialHud());
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level,
        score,
      }));
      setGameKey((prev) => prev + 1);
      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk],
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  const togglePauseMenu = useCallback(() => {
    gameAudio.playCrispClick();
    if (isHowToPlayOpen) {
      setIsHowToPlayOpen(false);
      return;
    }
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return;
    }
    setIsGameMenuOpen((prev) => !prev);
  }, [isHowToPlayOpen, isSettingsOpen]);

  const quitToMainMenu = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsSettingsOpen(false);
    setScreenMode('MENU');
    setMatchSummary(null);
    setGameState((prev) => ({...prev, status: 'START', score: 0}));
    setGameKey((prev) => prev + 1);
  }, []);

  const currentVehicleIdx = useMemo(
    () =>
      Math.max(
        0,
        VEHICLES.findIndex((v) => v.id === customization.vehicleId),
      ),
    [customization.vehicleId],
  );
  const currentVehicle = VEHICLES[currentVehicleIdx];
  const currentMonkey =
    MONKEYS.find((m) => m.id === customization.monkeyId) ?? MONKEYS[0];

  const cycleVehicle = (dir: -1 | 1) => {
    gameAudio.playConfirmSelect();
    const nextIdx = (currentVehicleIdx + dir + VEHICLES.length) % VEHICLES.length;
    setCustomization((prev) => ({
      ...prev,
      vehicleId: VEHICLES[nextIdx].id,
      paintColor: VEHICLES[nextIdx].defaultColor,
    }));
  };

  const isMusicPlaying =
    ['PLAYING', 'START', 'VICTORY', 'GAME_OVER'].includes(gameState.status) &&
    bootReady;

  const isUrgentTimer = !freeRoam && hud.timeRemaining <= 30 && hud.countdownPhase < 0;
  const isResults =
    gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER';

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex flex-col bg-[#20252B] text-[#FFF9E8] select-none"
      style={{fontFamily: THEME.fontUi}}>
      <BackgroundMusic
        url={getConfig('backgroundMusicUrl')}
        isPlaying={isMusicPlaying}
        isMuted={settings.musicMuted}
        volume={settings.musicVolume}
      />

      {/* 3D R3F Canvas Viewport */}
      <div className="flex-1 w-full min-h-0 relative flex items-center justify-center">
        <Game
          key={gameKey}
          gameState={gameState}
          setGameState={setGameState}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          screenMode={screenMode}
          isPaused={isGameMenuOpen || isHowToPlayOpen || isSettingsOpen}
          onTogglePause={togglePauseMenu}
          customization={customization}
          difficulty={difficulty}
          freeRoam={freeRoam}
          cameraShakeEnabled={settings.cameraShake}
          quality={settings.quality}
          matchStandings={matchSummary?.standings ?? []}
          onHudUpdate={setHud}
          onMatchFinished={setMatchSummary}
        />

        {/* --- IN-GAME HUD (Compact, High-Contrast, Safe-Zoned) --- */}
        {gameState.status === 'PLAYING' && (
          <>
            {/* Top-Left: Real-Time Banana Bay Navigation Map + Cargo / Score / Standings */}
            <div className="absolute top-3 left-6 flex items-start gap-2.5 pointer-events-none z-10">
              <IslandMinimap hud={hud} compact={isMobile} />

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Cargo Slots */}
                  <div className="bg-[#20252B]/92 border-2 border-[#FFD43B] px-2.5 py-1 rounded-md shadow-[3px_3px_0_#20252B] flex items-center gap-1.5 -skew-x-6">
                    <span className="text-[#FFD43B] font-black text-xs tracking-wider skew-x-6">
                      CARGO {hud.playerCargo}/{getConfig('maxCargo')}
                    </span>
                    <div className="flex gap-1 skew-x-6">
                      {Array.from(
                        {length: getConfig('maxCargo')},
                        (_, idx) => (
                          <span
                            key={idx}
                            className={`w-2.5 h-3.5 rounded-sm border border-[#20252B] ${
                              idx < hud.playerCargo
                                ? 'bg-[#FFD43B]'
                                : 'bg-[#FFF9E8]/20'
                            }`}
                          />
                        ),
                      )}
                    </div>
                  </div>

                  {/* Banked Score */}
                  <div className="bg-[#FFD43B] text-[#20252B] border-2 border-[#20252B] px-2.5 py-1 rounded-md shadow-[3px_3px_0_#20252B] font-black text-xs tracking-wider -skew-x-6">
                    <span className="inline-block skew-x-6">
                      BANKED: {hud.playerScore}
                    </span>
                  </div>
                </div>

                {/* Compact Live Standings */}
                {hud.standings.length > 0 && (
                  <div className="bg-[#20252B]/85 border border-[#FFF9E8]/20 rounded-md px-2.5 py-1 flex flex-col gap-0.5 w-36 shadow-[2px_2px_0_#20252B]">
                    {hud.standings.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-[10px] font-bold leading-tight">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="text-[#FFD43B] w-3">#{s.rank}</span>
                          <span
                            className="w-2 h-2 rounded-full shrink-0 border border-[#FFF9E8]/60"
                            style={{backgroundColor: s.color}}
                          />
                          <span
                            className={
                              s.isPlayer
                                ? 'text-[#FFD43B] font-black'
                                : 'text-[#FFF9E8]/90'
                            }>
                            {s.name}
                          </span>
                        </div>
                        <span className="font-black text-[#FFF9E8]">
                          {s.score}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Top-Center: Shared 3:00 Match Timer + Current Island Zone */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 flex flex-col items-center gap-1">
              <div
                className={`px-5 py-1 border-2 border-[#20252B] rounded-md shadow-[3px_3px_0_#20252B] -skew-x-6 font-black text-base tracking-widest ${
                  isUrgentTimer
                    ? 'bg-[#F45B48] text-[#FFF9E8] animate-pulse'
                    : 'bg-[#20252B]/92 text-[#FFD43B]'
                }`}>
                <span className="inline-block skew-x-6">
                  {freeRoam ? "FREE ROAM" : formatTime(hud.timeRemaining)}
                </span>
              </div>
              <div className="bg-[#20252B]/80 border border-[#53C7EC]/40 px-2.5 py-0.5 rounded text-[10px] font-black tracking-widest text-[#53C7EC]">
                {hud.zoneName}
              </div>
            </div>

            {/* Top-Right: EXCLUSIVELY the Persistent Menu / Pause Button */}
            <div className="absolute top-3 right-6 z-20 pointer-events-auto">
              <button
                type="button"
                aria-label="Open Game Menu"
                onClick={togglePauseMenu}
                className="min-w-[48px] min-h-[48px] px-3 py-1.5 bg-[#20252B]/95 hover:bg-[#FFD43B] text-[#FFF9E8] hover:text-[#20252B] border-2 border-[#FFD43B] rounded-lg shadow-[3px_3px_0_#20252B] font-black text-xs tracking-wider flex items-center gap-1.5 active:scale-95 transition-all">
                <Pause size={16} />
                MENU
              </button>
            </div>

            {/* Floating Event Notice */}
            {hud.floatingNotice && (
              <div
                key={hud.floatingNotice.id}
                className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none z-10">
                <div
                  className="px-3.5 py-1 border-2 border-[#20252B] rounded shadow-[3px_3px_0_#20252B] -skew-x-6 font-black text-xs tracking-wider"
                  style={{
                    backgroundColor: hud.floatingNotice.color,
                    color: '#20252B',
                  }}>
                  <span className="inline-block skew-x-6">
                    {hud.floatingNotice.text}
                  </span>
                </div>
              </div>
            )}

            {/* Cinematic 3-2-1-GO! Countdown Banner */}
            {hud.countdownPhase >= 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <div
                  className="px-10 py-4 bg-[#FFD43B] text-[#20252B] border-4 border-[#20252B] shadow-[8px_8px_0_#20252B] -skew-x-12 animate-bounce"
                  style={{fontFamily: THEME.fontDisplay}}>
                  <div className="text-5xl md:text-7xl tracking-wider skew-x-12">
                    {hud.countdownPhase === 0 ? 'GO!' : hud.countdownPhase}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom-Right: Upgraded Stylized Skewed Arcade Speedometer */}
            <div
              className={`absolute right-8 pointer-events-none z-10 ${
                isMobile ? 'bottom-36' : 'bottom-5'
              }`}>
              <div className="bg-[#20252B]/92 border-2 border-[#FFD43B] px-3.5 py-2 rounded-lg shadow-[4px_4px_0_#20252B] -skew-x-6 flex flex-col items-end min-w-[92px]">
                <div className="flex items-baseline gap-1 skew-x-6">
                  <span className="text-lg font-black text-[#FFF9E8] leading-none">
                    {hud.speedKmh}
                  </span>
                  <span className="text-[10px] font-bold text-[#FFD43B]">
                    KM/H
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#FFF9E8]/15 rounded-full overflow-hidden mt-1 skew-x-6">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${Math.min(100, (hud.speedKmh / 100) * 100)}%`,
                      backgroundColor: hud.isBoosting
                        ? '#53C7EC'
                        : hud.isDrifting
                          ? '#F45B48'
                          : '#FFD43B',
                    }}
                  />
                </div>
                <div className="flex items-center gap-1 skew-x-6 mt-1">
                  {hud.isBoosting && (
                    <span className="px-1.5 py-0.2 bg-[#53C7EC] text-[#20252B] rounded text-[9px] font-black flex items-center gap-0.5">
                      <Zap size={10} /> TURBO
                    </span>
                  )}
                  {hud.isDrifting && (
                    <span className="px-1.5 py-0.2 bg-[#F45B48] text-[#FFF9E8] rounded text-[9px] font-black">
                      DRIFT
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Desktop Bottom Control Hint Bar */}
            {!isMobile && hud.countdownPhase < 0 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none z-10">
                <div className="bg-[#20252B]/75 px-3 py-1 rounded text-[11px] font-bold text-[#FFF9E8]/85 tracking-wide border border-[#FFF9E8]/15">
                  WASD / Arrows: Drive · Space: Drift · R: Recover · Esc: Menu
                </div>
              </div>
            )}

            {/* Mobile Portrait Rotation Recommendation Banner */}
            {isMobile && (
              <div className="hidden portrait:flex absolute top-14 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <div className="bg-[#20252B]/90 border-2 border-[#FFD43B] px-3 py-1 rounded text-[10px] font-bold text-[#FFD43B] whitespace-nowrap">
                  Rotate device to landscape for best driving view!
                </div>
              </div>
            )}

            {/* Unconditional Mobile Touch Controls */}
            {isMobile && !isGameMenuOpen && (
              <MobileControls inputRef={sharedInputRef} />
            )}
          </>
        )}

        {/* --- BRANDED LOADING OVERLAY (Briefly settles boot) --- */}
        {!bootReady && (
          <div className="absolute inset-0 z-50 bg-[#20252B] flex flex-col items-center justify-center p-6">
            <div
              className="text-4xl md:text-6xl text-[#FFD43B] tracking-wide mb-3 -skew-x-6"
              style={{
                fontFamily: THEME.fontDisplay,
                textShadow: '4px 4px 0 #F45B48',
              }}>
              BANANA BANDITS
            </div>
            <div className="w-48 h-2.5 bg-[#FFF9E8]/20 rounded-full overflow-hidden mb-4 border border-[#FFD43B]">
              <div className="h-full bg-[#FFD43B] w-3/4 animate-pulse" />
            </div>
            <p className="text-xs md:text-sm text-[#FFF9E8]/80 font-bold text-center max-w-sm">
              TIP: {ISLAND_TIPS[tipIndex]}
            </p>
          </div>
        )}

        {/* --- CINEMATIC MAIN MENU (Asymmetrical Left Nav + Right 3D Showcase) --- */}
        {bootReady &&
          gameState.status === 'START' &&
          !autoStartPending &&
          screenMode === 'MENU' && (
            <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 md:p-10 overflow-y-auto main-menu">
              {/* Upper-Left Oversized Logo */}
              <div className="pointer-events-auto max-w-md">
                <div className="inline-block bg-[#F45B48] text-[#FFF9E8] border-2 border-[#20252B] px-3 py-0.5 text-xs font-black tracking-widest -skew-x-12 shadow-[3px_3px_0_#20252B] mb-2">
                  ISLAND RUSH · 3.0
                </div>
                <h1
                  className="text-4xl md:text-6xl leading-none text-[#FFD43B] tracking-wide -skew-x-6"
                  style={{
                    fontFamily: THEME.fontDisplay,
                    WebkitTextStroke: '2px #20252B',
                    textShadow: '5px 5px 0 #20252B',
                  }}>
                  BANANA
                  <br />
                  BANDITS
                </h1>
              </div>

              {/* Left Vertical Navigation Stack */}
              <div className="flex flex-col gap-3 max-w-xs pointer-events-auto my-auto">
                <button
                  type="button"
                  autoFocus
                  data-testid="start-button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setFreeRoam(false);
                    setScreenMode('DIFFICULTY');
                  }}
                  className="group flex items-center justify-between px-5 py-3 bg-[#FFD43B] text-[#20252B] border-4 border-[#20252B] shadow-[6px_6px_0_#20252B] -skew-x-6 font-black text-xl md:text-2xl tracking-wider hover:translate-x-2 hover:bg-[#FFF9E8] active:scale-95 transition-all">
                  <span className="flex items-center gap-2 skew-x-6">
                    <span className="text-[#F45B48] animate-pulse">▶</span>
                    <Play size={22} />
                    PLAY RACE
                  </span>
                </button>
                <button type="button" onClick={()=>{gameAudio.playConfirmSelect();setFreeRoam(true);startRun(1,0);}} className="group flex items-center justify-between px-5 py-2.5 bg-[#53C7EC] text-[#20252B] border-[3px] border-[#20252B] shadow-[5px_5px_0_#20252B] -skew-x-6 font-black text-lg md:text-xl tracking-wider hover:translate-x-2 active:scale-95 transition-all"><span className="skew-x-6">EXPLORE ISLANDS</span><span className="text-xs skew-x-6">NO TIMER</span></button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setScreenMode('GARAGE');
                  }}
                  className="group flex items-center justify-between px-5 py-2.5 bg-[#20252B]/95 text-[#FFF9E8] border-2 border-[#FFF9E8]/30 hover:border-[#FFD43B] hover:text-[#FFD43B] shadow-[4px_4px_0_#20252B] -skew-x-6 font-black text-lg md:text-xl tracking-wider hover:translate-x-2 active:scale-95 transition-all">
                  <span className="flex items-center gap-2 skew-x-6">
                    <Gamepad size={20} />
                    GARAGE
                  </span>
                  <span className="text-xs text-[#FFD43B] skew-x-6">
                    {currentMonkey.name}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setScreenMode('HOW_TO_PLAY');
                  }}
                  className="group flex items-center justify-between px-5 py-2.5 bg-[#20252B]/95 text-[#FFF9E8] border-2 border-[#FFF9E8]/30 hover:border-[#53C7EC] hover:text-[#53C7EC] shadow-[4px_4px_0_#20252B] -skew-x-6 font-black text-lg md:text-xl tracking-wider hover:translate-x-2 active:scale-95 transition-all">
                  <span className="flex items-center gap-2 skew-x-6">
                    <Info size={20} />
                    HOW TO PLAY
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setScreenMode('SETTINGS');
                  }}
                  className="group flex items-center justify-between px-5 py-2.5 bg-[#20252B]/95 text-[#FFF9E8] border-2 border-[#FFF9E8]/30 hover:border-[#65BC68] hover:text-[#65BC68] shadow-[4px_4px_0_#20252B] -skew-x-6 font-black text-lg md:text-xl tracking-wider hover:translate-x-2 active:scale-95 transition-all">
                  <span className="flex items-center gap-2 skew-x-6">
                    <Settings size={20} />
                    SETTINGS
                  </span>
                </button>
              </div>

              {/* Bottom Unobtrusive Version & Selected Loadout Tag */}
              <div className="flex items-end justify-between pointer-events-none">
                <div className="bg-[#20252B]/85 border border-[#FFD43B]/40 px-3 py-1.5 rounded -skew-x-6 text-xs font-bold text-[#FFF9E8]/90">
                  <span className="inline-block skew-x-6">
                    DRIVER: <strong className="text-[#FFD43B]">{currentMonkey.name}</strong> ·{' '}
                    RIG: <strong className="text-[#53C7EC]">{currentVehicle.name}</strong>
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[#20252B]/80 bg-[#FFF9E8]/75 px-2 py-0.5 rounded">
                  {THEME.version}
                </span>
              </div>
            </div>
          )}

        {/* --- DIFFICULTY SELECTION SCREEN --- */}
        {bootReady &&
          gameState.status === 'START' &&
          screenMode === 'DIFFICULTY' && (
            <MenuOverlay tone="neutral" zIndex={35}>
              <div className="w-full max-w-md bg-[#20252B] border-4 border-[#FFD43B] rounded-xl p-6 shadow-[8px_8px_0_#000] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2
                    className="text-3xl text-[#FFD43B] -skew-x-6"
                    style={{fontFamily: THEME.fontDisplay}}>
                    CHOOSE RIVAL PACE
                  </h2>
                  <span className="px-2 py-0.5 bg-[#53C7EC] text-[#20252B] text-xs font-black rounded">
                    5:00 MATCH
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {(['easy', 'normal', 'hard'] as DifficultyId[]).map((dId) => {
                    const d = DIFFICULTIES[dId];
                    const selected = difficulty === dId;
                    return (
                      <button
                        key={dId}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setDifficulty(dId);
                        }}
                        className={`text-left p-3 rounded-lg border-2 transition-all -skew-x-3 active:scale-95 ${
                          selected
                            ? 'bg-[#FFD43B] text-[#20252B] border-[#FFF9E8] shadow-[4px_4px_0_#F45B48]'
                            : 'bg-[#2B313A] text-[#FFF9E8] border-[#FFF9E8]/20 hover:border-[#FFD43B]'
                        }`}>
                        <div className="flex items-center justify-between skew-x-3">
                          <span className="font-black text-lg tracking-wider">
                            {d.label}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-black text-[#20252B]"
                            style={{backgroundColor: d.badgeColor}}>
                            3 AI BANDITS
                          </span>
                        </div>
                        <p className="text-xs font-semibold opacity-85 mt-0.5 skew-x-3">
                          {d.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setScreenMode('MENU');
                    }}
                    className="px-4 py-3 bg-[#2B313A] hover:bg-[#3A424E] text-[#FFF9E8] border-2 border-[#FFF9E8]/30 rounded-lg font-black text-sm tracking-wider">
                    BACK
                  </button>
                  <button
                    type="button"
                    autoFocus
                    data-testid="start-button"
                    onClick={() => {
                      gameAudio.resume();
                      gameAudio.playConfirmSelect();
                      initGame();
                    }}
                    className="flex-1 py-3 bg-[#65BC68] hover:bg-[#FFD43B] text-[#20252B] border-2 border-[#20252B] shadow-[4px_4px_0_#000] rounded-lg font-black text-xl tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-all">
                    <Play size={20} />
                    START RACE!
                  </button>
                </div>
              </div>
            </MenuOverlay>
          )}

        {/* --- 3D GARAGE CUSTOMIZATION OVERLAY (Leaves center clear for turntable!) --- */}
        {bootReady &&
          gameState.status === 'START' &&
          screenMode === 'GARAGE' && (
            <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 md:p-8">
              {/* Top Garage Header */}
              <div className="flex items-start justify-between gap-4 pointer-events-auto">
                <div className="bg-[#20252B]/95 border-2 border-[#FFD43B] px-4 py-2 rounded-lg shadow-[4px_4px_0_#20252B] -skew-x-6">
                  <div className="text-[10px] font-black text-[#53C7EC] skew-x-6 tracking-widest">
                    {currentVehicle.badge}
                  </div>
                  <h2
                    className="text-2xl md:text-3xl text-[#FFD43B] skew-x-6"
                    style={{fontFamily: THEME.fontDisplay}}>
                    {currentVehicle.name}
                  </h2>
                  <p className="text-xs text-[#FFF9E8]/80 font-semibold skew-x-6">
                    {currentVehicle.tagline}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setScreenMode('MENU');
                  }}
                  className="px-5 py-2.5 bg-[#FFD43B] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] shadow-[4px_4px_0_#20252B] rounded-lg font-black text-sm tracking-wider -skew-x-6 active:scale-95">
                  <span className="inline-block skew-x-6">SAVE &amp; BACK</span>
                </button>
              </div>

              {/* Left / Right Vehicle Switch Arrows */}
              <div className="flex items-center justify-between my-auto pointer-events-none">
                <button
                  type="button"
                  aria-label="Previous Vehicle"
                  onClick={() => cycleVehicle(-1)}
                  className="pointer-events-auto w-12 h-12 min-w-[48px] min-h-[48px] bg-[#20252B]/95 hover:bg-[#FFD43B] text-[#FFD43B] hover:text-[#20252B] border-2 border-[#FFD43B] rounded-lg shadow-[4px_4px_0_#20252B] font-black text-2xl active:scale-95">
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Next Vehicle"
                  onClick={() => cycleVehicle(1)}
                  className="pointer-events-auto w-12 h-12 min-w-[48px] min-h-[48px] bg-[#20252B]/95 hover:bg-[#FFD43B] text-[#FFD43B] hover:text-[#20252B] border-2 border-[#FFD43B] rounded-lg shadow-[4px_4px_0_#20252B] font-black text-2xl active:scale-95">
                  ▶
                </button>
              </div>

              {/* Bottom Monkey & Paint Color Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#20252B]/95 border-2 border-[#FFD43B] rounded-xl p-3 shadow-[5px_5px_0_#20252B] pointer-events-auto">
                {/* Monkey Selector */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-[#FFD43B] tracking-wider mr-1">
                    DRIVER:
                  </span>
                  {MONKEYS.map((m) => {
                    const active = customization.monkeyId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setCustomization((prev) => ({
                            ...prev,
                            monkeyId: m.id,
                          }));
                        }}
                        className={`px-3 py-1.5 rounded-md border-2 font-black text-xs tracking-wider transition-all ${
                          active
                            ? 'bg-[#FFD43B] text-[#20252B] border-[#FFF9E8]'
                            : 'bg-[#2B313A] text-[#FFF9E8] border-[#FFF9E8]/20 hover:border-[#FFD43B]'
                        }`}>
                        {m.name}
                      </button>
                    );
                  })}
                </div>

                {/* Paint Swatches */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-[#53C7EC] tracking-wider mr-1">
                    PAINT:
                  </span>
                  {PAINT_SWATCHES.map((sw) => {
                    const active =
                      customization.paintColor.toLowerCase() ===
                      sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        aria-label={`Paint ${sw.name}`}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setCustomization((prev) => ({
                            ...prev,
                            paintColor: sw.hex,
                          }));
                        }}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${
                          active
                            ? 'border-[#FFF9E8] scale-110 ring-2 ring-[#FFD43B]'
                            : 'border-[#20252B] hover:scale-105'
                        }`}
                        style={{backgroundColor: sw.hex}}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        {/* --- PAUSE GAME MENU OVERLAY (Preserves gameState === 'PLAYING' behind!) --- */}
        {gameState.status === 'PLAYING' &&
          isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isSettingsOpen && (
            <MenuOverlay tone="neutral" zIndex={50}>
              <div className="w-full max-w-sm bg-[#20252B] border-4 border-[#FFD43B] rounded-xl p-6 shadow-[8px_8px_0_#000] flex flex-col gap-3">
                <h2
                  className="text-4xl text-[#FFD43B] text-center -skew-x-6 mb-1"
                  style={{fontFamily: THEME.fontDisplay}}>
                  PAUSED
                </h2>

                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setIsGameMenuOpen(false);
                  }}
                  className="w-full py-3 bg-[#FFD43B] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-lg tracking-wider flex items-center justify-center gap-2 shadow-[4px_4px_0_#000] active:scale-95">
                  <Play size={20} />
                  RESUME RACE
                </button>

                {/* Required Separate Music & SFX Toggles inside Game Menu */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setSettings((prev) => ({
                        ...prev,
                        musicMuted: !prev.musicMuted,
                      }));
                    }}
                    className="py-2.5 bg-[#2B313A] hover:border-[#FFD43B] border-2 border-[#FFF9E8]/25 rounded-lg font-black text-xs tracking-wider flex items-center justify-center gap-1.5">
                    {settings.musicMuted ? (
                      <VolumeX size={16} />
                    ) : (
                      <Volume2 size={16} />
                    )}
                    MUSIC: {settings.musicMuted ? 'OFF' : 'ON'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextMuted = gameAudio.toggleMute();
                      setSettings((prev) => ({...prev, sfxMuted: nextMuted}));
                    }}
                    className="py-2.5 bg-[#2B313A] hover:border-[#FFD43B] border-2 border-[#FFF9E8]/25 rounded-lg font-black text-xs tracking-wider flex items-center justify-center gap-1.5">
                    {settings.sfxMuted ? (
                      <VolumeX size={16} />
                    ) : (
                      <Activity size={16} />
                    )}
                    SFX: {settings.sfxMuted ? 'OFF' : 'ON'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setIsGameMenuOpen(false);
                    startRun(gameStateRef.current.level, levelStartScoreRef.current);
                  }}
                  className="w-full py-2.5 bg-[#53C7EC] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-2">
                  <RotateCw size={16} />
                  TRY LEVEL AGAIN
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHowToPlayOpen(true);
                  }}
                  className="w-full py-2.5 bg-[#2B313A] hover:border-[#53C7EC] border-2 border-[#FFF9E8]/25 rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-2">
                  <Info size={16} />
                  HOW TO PLAY
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsSettingsOpen(true);
                  }}
                  className="w-full py-2.5 bg-[#2B313A] hover:border-[#65BC68] border-2 border-[#FFF9E8]/25 rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-2">
                  <Settings size={16} />
                  SETTINGS
                </button>

                <button
                  type="button"
                  onClick={quitToMainMenu}
                  className="w-full py-2.5 bg-[#F45B48] hover:bg-[#FFF9E8] hover:text-[#20252B] text-[#FFF9E8] border-2 border-[#20252B] rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-2">
                  <Home size={16} />
                  QUIT TO MENU
                </button>
              </div>
            </MenuOverlay>
          )}

        {/* --- HOW TO PLAY OVERLAY (Stacked at zIndex 1001 above Menu & Game) --- */}
        {((gameState.status === 'START' && screenMode === 'HOW_TO_PLAY') ||
          isHowToPlayOpen) && (
          <MenuOverlay tone="neutral" zIndex={1001}>
            <div className="w-full max-w-lg bg-[#20252B] border-4 border-[#53C7EC] rounded-xl p-6 shadow-[8px_8px_0_#000] flex flex-col gap-4">
              <h2
                className="text-3xl text-[#FFD43B] text-center -skew-x-6"
                style={{fontFamily: THEME.fontDisplay}}>
                HOW TO PLAY
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-semibold">
                <div className="bg-[#2B313A] p-3 rounded-lg border border-[#FFF9E8]/15">
                  <div className="text-[#FFD43B] font-black mb-1 text-sm">
                    1. HAUL &amp; BANK
                  </div>
                  <p className="text-[#FFF9E8]/90 leading-relaxed">
                    Grab yellow banana crates scattered across Banana Bay (up to
                    5 at once). Drive through your glowing colored base to bank
                    them! Undelivered cargo does NOT score at 0:00.
                  </p>
                </div>

                <div className="bg-[#2B313A] p-3 rounded-lg border border-[#FFF9E8]/15">
                  <div className="text-[#F45B48] font-black mb-1 text-sm">
                    2. SMASH &amp; STEAL
                  </div>
                  <p className="text-[#FFF9E8]/90 leading-relaxed">
                    Ram rival trucks at high speed to knock their bananas onto
                    the road! Hit turbo boost pads and wooden ramps, and dodge
                    mud patches &amp; banana peels.
                  </p>
                </div>
              </div>

              <div className="bg-[#2B313A] p-3 rounded-lg border border-[#FFF9E8]/15 text-xs">
                <div className="text-[#65BC68] font-black mb-1.5 text-sm">
                  CONTROLS
                </div>
                <div className="grid grid-cols-2 gap-y-1 gap-x-3 text-[#FFF9E8]/90">
                  <div>
                    <strong className="text-[#FFD43B]">W / Up:</strong> Drive
                  </div>
                  <div>
                    <strong className="text-[#FFD43B]">S / Down:</strong> Brake / Rev
                  </div>
                  <div>
                    <strong className="text-[#FFD43B]">A / D / Arrows:</strong> Steer
                  </div>
                  <div>
                    <strong className="text-[#FFD43B]">Space:</strong> Handbrake Drift
                  </div>
                  <div>
                    <strong className="text-[#FFD43B]">R:</strong> Recover to Road
                  </div>
                  <div>
                    <strong className="text-[#FFD43B]">Esc:</strong> Pause Menu
                  </div>
                </div>
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  if (isHowToPlayOpen) setIsHowToPlayOpen(false);
                  else setScreenMode('MENU');
                }}
                className="w-full py-3 bg-[#FFD43B] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-base tracking-wider shadow-[4px_4px_0_#000]">
                CLOSE
              </button>
            </div>
          </MenuOverlay>
        )}

        {/* --- SETTINGS OVERLAY (Stacked at zIndex 1001) --- */}
        {((gameState.status === 'START' && screenMode === 'SETTINGS') ||
          isSettingsOpen) && (
          <MenuOverlay tone="neutral" zIndex={1001}>
            <div className="w-full max-w-md bg-[#20252B] border-4 border-[#65BC68] rounded-xl p-6 shadow-[8px_8px_0_#000] flex flex-col gap-4">
              <h2
                className="text-3xl text-[#FFD43B] text-center -skew-x-6"
                style={{fontFamily: THEME.fontDisplay}}>
                SETTINGS
              </h2>

              <div className="flex flex-col gap-3 text-sm font-bold">
                {/* Music Volume */}
                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span>MUSIC VOLUME</span>
                    <span className="text-[#FFD43B]">
                      {Math.round(settings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        musicVolume: Number(e.target.value),
                      }))
                    }
                    className="accent-[#FFD43B] cursor-pointer"
                  />
                </label>

                {/* SFX Volume */}
                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span>SOUND EFFECTS VOLUME</span>
                    <span className="text-[#FFD43B]">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        sfxVolume: Number(e.target.value),
                      }))
                    }
                    className="accent-[#53C7EC] cursor-pointer"
                  />
                </label>

                {/* Mute All Toggle */}
                <div className="flex items-center justify-between bg-[#2B313A] p-2.5 rounded-lg">
                  <span className="text-xs">MASTER AUDIO</span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMute = !(
                        settings.musicMuted && settings.sfxMuted
                      );
                      gameAudio.setMuted(nextMute);
                      setSettings((prev) => ({
                        ...prev,
                        musicMuted: nextMute,
                        sfxMuted: nextMute,
                      }));
                    }}
                    className={`px-3 py-1 rounded font-black text-xs ${
                      settings.musicMuted && settings.sfxMuted
                        ? 'bg-[#F45B48] text-[#FFF9E8]'
                        : 'bg-[#65BC68] text-[#20252B]'
                    }`}>
                    {settings.musicMuted && settings.sfxMuted
                      ? 'MUTED'
                      : 'ACTIVE'}
                  </button>
                </div>

                {/* Camera Shake Toggle */}
                <div className="flex items-center justify-between bg-[#2B313A] p-2.5 rounded-lg">
                  <span className="text-xs">IMPACT CAMERA SHAKE</span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setSettings((prev) => ({
                        ...prev,
                        cameraShake: !prev.cameraShake,
                      }));
                    }}
                    className={`px-3 py-1 rounded font-black text-xs ${
                      settings.cameraShake
                        ? 'bg-[#FFD43B] text-[#20252B]'
                        : 'bg-[#3B424D] text-[#FFF9E8]'
                    }`}>
                    {settings.cameraShake ? 'ON' : 'REDUCED'}
                  </button>
                </div>

                {/* Graphics Quality */}
                <div className="flex items-center justify-between bg-[#2B313A] p-2.5 rounded-lg">
                  <span className="text-xs">GRAPHICS PRESET</span>
                  <div className="flex gap-1.5">
                    {(['high', 'balanced'] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSettings((prev) => ({...prev, quality: q}));
                        }}
                        className={`px-2.5 py-1 rounded font-black text-xs uppercase ${
                          settings.quality === q
                            ? 'bg-[#53C7EC] text-[#20252B]'
                            : 'bg-[#20252B] text-[#FFF9E8]/70'
                        }`}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  if (isSettingsOpen) setIsSettingsOpen(false);
                  else setScreenMode('MENU');
                }}
                className="w-full py-3 bg-[#FFD43B] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-base tracking-wider shadow-[4px_4px_0_#000]">
                BACK
              </button>
            </div>
          </MenuOverlay>
        )}

        {/* --- TROPICAL PODIUM RESULTS OVERLAY --- */}
        {isResults && matchSummary && (
          <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 md:p-8">
            <div className="flex flex-col items-center pointer-events-auto">
              <div className="bg-[#FFD43B] text-[#20252B] border-4 border-[#20252B] px-6 py-2 rounded-lg shadow-[6px_6px_0_#20252B] -skew-x-6 flex items-center gap-2">
                <Trophy size={26} />
                <h2
                  className="text-2xl md:text-4xl skew-x-6"
                  style={{fontFamily: THEME.fontDisplay}}>
                  {matchSummary.playerWon
                    ? matchSummary.isSharedVictory
                      ? 'SHARED VICTORY!'
                      : 'TOP BANANA CHAMPION!'
                    : `${matchSummary.standings[0]?.name ?? 'BANDITS'} WIN!`}
                </h2>
              </div>
            </div>

            <div className="mt-auto mx-auto w-full max-w-lg bg-[#20252B]/95 border-4 border-[#FFD43B] rounded-xl p-4 shadow-[8px_8px_0_#000] pointer-events-auto">
              <div className="flex flex-col gap-1.5 mb-4">
                {matchSummary.standings.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                      s.isPlayer
                        ? 'bg-[#FFD43B]/20 border-[#FFD43B]'
                        : 'bg-[#2B313A] border-[#FFF9E8]/15'
                    }`}>
                    <div className="flex items-center gap-2.5">
                      <span className="font-black text-base text-[#FFD43B] w-6">
                        #{s.rank}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#FFF9E8]"
                        style={{backgroundColor: s.color}}
                      />
                      <span className="font-black text-sm md:text-base">
                        {s.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs md:text-sm font-bold">
                      <span className="text-[#53C7EC]">
                        {s.deliveries} TRIPS
                      </span>
                      <span className="font-black text-[#FFD43B] text-base">
                        {s.score} BANANAS
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    resetGame();
                  }}
                  className="flex-1 min-w-[130px] py-2.5 bg-[#65BC68] hover:bg-[#FFD43B] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-base tracking-wider flex items-center justify-center gap-2 shadow-[4px_4px_0_#000]">
                  <RotateCw size={18} />
                  REMATCH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setMatchSummary(null);
                    setScreenMode('DIFFICULTY');
                    setGameState((prev) => ({...prev, status: 'START', score: 0}));
                    setGameKey((prev) => prev + 1);
                  }}
                  className="px-4 py-2.5 bg-[#53C7EC] hover:bg-[#FFF9E8] text-[#20252B] border-2 border-[#20252B] rounded-lg font-black text-sm tracking-wider">
                  DIFFICULTY
                </button>
                <button
                  type="button"
                  onClick={quitToMainMenu}
                  className="px-4 py-2.5 bg-[#2B313A] hover:bg-[#F45B48] text-[#FFF9E8] border-2 border-[#FFF9E8]/25 rounded-lg font-black text-sm tracking-wider">
                  MAIN MENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
