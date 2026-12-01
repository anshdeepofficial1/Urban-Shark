import type {MonkeyId, VehicleId} from '../types';

export type SurfaceType =
  | 'asphalt'
  | 'dirt'
  | 'grass'
  | 'sand'
  | 'mud'
  | 'wood'
  | 'water';

export interface RoadNode {
  x: number;
  z: number;
}

export interface RoadSegmentDef {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  width: number;
  kind: 'asphalt' | 'dirt';
}

export interface NavNode {
  id: number;
  x: number;
  z: number;
  neighbors: {to: number; isShortcut: boolean}[];
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  rotY: number; // Direction vehicle drives UP the ramp (-Z local)
  width: number;
  length: number;
  height: number;
}

export interface BoostPadDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  length: number;
}

export interface MudZoneDef {
  id: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface PeelSpotDef {
  id: string;
  x: number;
  z: number;
}

export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  d: number;
  wallColor: string;
  roofColor: string;
  trimColor?: string;
  style: 'city_house' | 'city_shop' | 'warehouse' | 'stall' | 'farm_shed';
}

export interface TreeDef {
  id: string;
  x: number;
  z: number;
  scale: number;
  lean: number;
  rotY: number;
  kind: 'palm' | 'banana' | 'jungle';
}

export interface RockDef {
  id: string;
  x: number;
  z: number;
  scale: number;
  rotY: number;
  color: string;
}

export interface SignDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  kind: 'arrow' | 'banana' | 'caution' | 'overlook';
}

export interface BridgeDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  length: number;
  deckY: number;
}

export const ISLAND_HALF_EXTENT = 330;
export const OUTER_ISLANDS = [{x:235,z:-30,r:49},{x:180,z:100,r:19},{x:-232,z:-20,r:58},{x:0,z:-238,r:60},{x:12,z:238,r:58}] as const;
export const WATER_LEVEL = -0.85;

/**
 * Connected Navigation & Road Waypoint Nodes across all 5 Banana Bay regions:
 * City (S/SW), Old Harbor (W/NW), Jungle Interior (Center), Plantation (NE), Overlook (SE)
 */
const RAW_NAV_POINTS: readonly {x: number; z: number}[] = [
  // Banana Bay City grid (0..5)
  /* 0 */ {x: -48, z: 66},
  /* 1 */ {x: -18, z: 66},
  /* 2 */ {x: 14, z: 66},
  /* 3 */ {x: -48, z: 42},
  /* 4 */ {x: -18, z: 42}, // Central City Market Plaza
  /* 5 */ {x: 14, z: 42},

  // Old Harbor / Port Area (6..10)
  /* 6 */ {x: -68, z: 20},
  /* 7 */ {x: -68, z: -8},
  /* 8 */ {x: -68, z: -36},
  /* 9 */ {x: -44, z: -48},
  /* 10 */ {x: -44, z: 14},

  // Central Jungle & Bridges (11..16)
  /* 11 */ {x: -16, z: 16},
  /* 12 */ {x: 14, z: 16},
  /* 13 */ {x: -14, z: -16},
  /* 14 */ {x: 18, z: -18},
  /* 15 */ {x: 0, z: -44},
  /* 16 */ {x: -24, z: -64},

  // Banana Plantation / Farm Zone (17..22)
  /* 17 */ {x: 34, z: -68},
  /* 18 */ {x: 68, z: -68},
  /* 19 */ {x: 68, z: -42},
  /* 20 */ {x: 42, z: -42},
  /* 21 */ {x: 78, z: -14},
  /* 22 */ {x: 46, z: -12},

  // Hill / Scenic Overlook Switchback (23..27)
  /* 23 */ {x: 42, z: 16},
  /* 24 */ {x: 44, z: 66},
  /* 25 */ {x: 82, z: 66},
  /* 26 */ {x: 86, z: 36},
  /* 27 */ {x: 64, z: 46}, // Scenic Overlook Summit & Base 3
  {x:-72,z:-92}, {x:-40,z:-112}, {x:0,z:-118}, {x:40,z:-112}, {x:75,z:-95},
  {x:112,z:-60}, {x:126,z:-30}, {x:118,z:20}, {x:105,z:65}, {x:60,z:106},
  {x:12,z:120}, {x:-40,z:110}, {x:-95,z:76}, {x:-108,z:35}, {x:-106,z:-20},
  {x:206,z:-30}, {x:235,z:-30}, {x:258,z:-30}, {x:235,z:-55}, {x:235,z:-7},
  {x:-40,z:-90}, {x:0,z:-90}, {x:40,z:-90},
{x:-201,z:-20},
{x:-232,z:-20},
{x:-258,z:-44},
{x:-232,z:-44},
{x:-206,z:-44},
{x:-206,z:4},
{x:-232,z:4},
{x:-258,z:4},
{x:-258,z:-20},
{x:0,z:-204},
{x:0,z:-238},
{x:-26,z:-262},
{x:0,z:-262},
{x:26,z:-262},
{x:26,z:-214},
{x:0,z:-214},
{x:-26,z:-214},
{x:-26,z:-238},
{x:12,z:204},
{x:12,z:238},
{x:-14,z:214},
{x:12,z:214},
{x:38,z:214},
{x:38,z:262},
{x:12,z:262},
{x:-14,z:262},
{x:-14,z:238},
];

// [nodeA, nodeB, kind, width]
const RAW_ROAD_LINKS: readonly [number, number, 'asphalt' | 'dirt', number][] = [
  // Banana Bay City Streets (Asphalt)
  [0, 1, 'asphalt', 7.2],
  [1, 2, 'asphalt', 7.2],
  [3, 4, 'asphalt', 7.2],
  [4, 5, 'asphalt', 7.2],
  [0, 3, 'asphalt', 6.8],
  [1, 4, 'asphalt', 7.0],
  [2, 5, 'asphalt', 6.8],
  [3, 6, 'asphalt', 6.6], // City to Harbor

  // Old Harbor Roads (Asphalt)
  [6, 7, 'asphalt', 6.8],
  [7, 8, 'asphalt', 6.8],
  [8, 9, 'asphalt', 6.6],
  [9, 16, 'asphalt', 6.4],
  [16, 15, 'asphalt', 6.4],
  [15, 17, 'asphalt', 6.4],

  // North Coast & Plantation Roads
  [17, 18, 'asphalt', 6.4],
  [18, 19, 'dirt', 5.6],
  [19, 20, 'dirt', 5.6],
  [17, 20, 'dirt', 5.6],
  [19, 21, 'asphalt', 6.4],
  [21, 22, 'dirt', 5.6],
  [20, 22, 'dirt', 5.6],
  [21, 26, 'asphalt', 6.4], // East Coast Highway

  // City <-> Overlook Switchback
  [2, 24, 'asphalt', 6.6],
  [24, 25, 'asphalt', 6.4],
  [25, 26, 'asphalt', 6.4],
  [26, 27, 'asphalt', 6.4],
  [27, 23, 'dirt', 5.4], // Downhill Overlook Shortcut!

  // Jungle Interior Cross-Island Routes & Dirt Shortcuts
  [3, 10, 'asphalt', 6.4],
  [10, 7, 'dirt', 5.4],
  [4, 11, 'asphalt', 6.6],
  [5, 12, 'asphalt', 6.4],
  [11, 12, 'dirt', 5.4],
  [11, 13, 'dirt', 5.4],
  [12, 14, 'dirt', 5.4],
  [12, 23, 'asphalt', 6.4],
  [23, 22, 'asphalt', 6.4],
  [13, 14, 'dirt', 5.4],
  [13, 9, 'dirt', 5.4],
  [14, 20, 'dirt', 5.4],
  [14, 15, 'dirt', 5.4],
  [9,28,'asphalt',8],[28,29,'asphalt',8],[29,30,'asphalt',8],[30,31,'asphalt',8],[31,32,'asphalt',8],
  [32,33,'asphalt',8],[33,34,'asphalt',8],[34,35,'asphalt',8],[35,36,'asphalt',8],[36,37,'asphalt',8],
  [37,38,'asphalt',8],[38,39,'asphalt',8],[39,40,'asphalt',8],[40,41,'asphalt',8],[41,42,'asphalt',8],[42,28,'asphalt',8],
  [16,48,'asphalt',7],[48,29,'asphalt',7],[48,49,'asphalt',7],[49,30,'asphalt',7],[49,50,'asphalt',7],[50,31,'asphalt',7],[17,50,'asphalt',7],
  [21,34,'asphalt',8],[26,35,'asphalt',8],[25,36,'asphalt',8],[24,37,'asphalt',7],[1,39,'asphalt',7],[6,41,'asphalt',7],[8,42,'asphalt',7],
  [34,43,'asphalt',8],[43,44,'asphalt',8],[44,45,'asphalt',7],[44,46,'asphalt',7],[44,47,'asphalt',7],[45,46,'dirt',5],[45,47,'dirt',5],
[42,51,'asphalt',8],
[51,52,'asphalt',6.8],
[52,54,'asphalt',6.8],
[52,57,'asphalt',6.8],
[52,59,'asphalt',6.8],
[53,54,'asphalt',6.8],
[54,55,'asphalt',6.8],
[55,56,'asphalt',6.8],
[56,57,'asphalt',6.8],
[57,58,'asphalt',6.8],
[58,59,'asphalt',6.8],
[59,53,'asphalt',6.8],
[30,60,'asphalt',8],
[60,61,'asphalt',6.8],
[61,63,'asphalt',6.8],
[61,66,'asphalt',6.8],
[61,68,'asphalt',6.8],
[62,63,'asphalt',6.8],
[63,64,'asphalt',6.8],
[64,65,'asphalt',6.8],
[65,66,'asphalt',6.8],
[66,67,'asphalt',6.8],
[67,68,'asphalt',6.8],
[68,62,'asphalt',6.8],
[38,69,'asphalt',8],
[69,70,'asphalt',6.8],
[70,72,'asphalt',6.8],
[70,75,'asphalt',6.8],
[70,77,'asphalt',6.8],
[71,72,'asphalt',6.8],
[72,73,'asphalt',6.8],
[73,74,'asphalt',6.8],
[74,75,'asphalt',6.8],
[75,76,'asphalt',6.8],
[76,77,'asphalt',6.8],
[77,71,'asphalt',6.8],
];

export const ROAD_SEGMENTS: readonly RoadSegmentDef[] = RAW_ROAD_LINKS.map(
  ([a, b, kind, width], idx) => ({
    id: `road-${idx}`,
    ax: RAW_NAV_POINTS[a].x,
    az: RAW_NAV_POINTS[a].z,
    bx: RAW_NAV_POINTS[b].x,
    bz: RAW_NAV_POINTS[b].z,
    width,
    kind,
  }),
);

export const NAV_NODES: readonly NavNode[] = RAW_NAV_POINTS.map((p, id) => ({
  id,
  x: p.x,
  z: p.z,
  neighbors: [],
}));

for (const [a, b, kind] of RAW_ROAD_LINKS) {
  const isShortcut = kind === 'dirt';
  NAV_NODES[a].neighbors.push({to: b, isShortcut});
  NAV_NODES[b].neighbors.push({to: a, isShortcut});
}

export function findNearestNavNode(x: number, z: number): number {
  let bestId = 0;
  let bestD = Infinity;
  for (let i = 0; i < NAV_NODES.length; i++) {
    const n = NAV_NODES[i];
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) {
      bestD = d;
      bestId = i;
    }
  }
  return bestId;
}

/** Fast Dijkstra on 28-node road graph so AI navigates streets, bridges, and shortcuts cleanly. */
export function findNextGraphPoint(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  preferShortcuts: boolean,
): {x: number; z: number} {
  const directDist = Math.hypot(targetX - fromX, targetZ - fromZ);
  if (directDist < 22) {
    return {x: targetX, z: targetZ};
  }

  const startId = findNearestNavNode(fromX, fromZ);
  const goalId = findNearestNavNode(targetX, targetZ);
  if (startId === goalId) {
    return {x: targetX, z: targetZ};
  }

  const nCount = NAV_NODES.length;
  const dist = new Float64Array(nCount).fill(Infinity);
  const prev = new Int32Array(nCount).fill(-1);
  const visited = new Uint8Array(nCount);
  dist[startId] = 0;

  for (let step = 0; step < nCount; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < nCount; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === goalId) break;
    visited[u] = 1;

    const uNode = NAV_NODES[u];
    for (const edge of uNode.neighbors) {
      const vNode = NAV_NODES[edge.to];
      const w =
        Math.hypot(vNode.x - uNode.x, vNode.z - uNode.z) *
        (edge.isShortcut ? (preferShortcuts ? 0.85 : 1.35) : 1.0);
      if (dist[u] + w < dist[edge.to]) {
        dist[edge.to] = dist[u] + w;
        prev[edge.to] = u;
      }
    }
  }

  // Reconstruct first hop after startId
  let curr = goalId;
  while (curr !== -1 && prev[curr] !== startId && prev[curr] !== -1) {
    curr = prev[curr];
  }
  const nextNode =
    curr !== -1 && prev[curr] === startId ? NAV_NODES[curr] : NAV_NODES[startId];
  return {x: nextNode.x, z: nextNode.z};
}

/** Wooden Bridges across the Jungle Lagoon Channel & Harbor Canal */
export const BRIDGES: readonly BridgeDef[] = [
{id:'bridge-mango-port',x:-153.5,z:-20,rotY:-1.5707963267948966,width:9,length:99,deckY:.85},
{id:'bridge-cloudtop',x:0,z:-161,rotY:3.141592653589793,width:9,length:90,deckY:.85},
{id:'bridge-sunset',x:12,z:162,rotY:0,width:9,length:88,deckY:.85},
  {id:'bridge-coral-key',x:166,z:-30,rotY:Math.PI/2,width:9,length:84,deckY:0.63},
  {
    id: 'bridge-jungle-west',
    x: -29,
    z: 1.5,
    rotY: 0.42,
    width: 7.4,
    length: 14.5,
    deckY: 1.15,
  },
  {
    id: 'bridge-jungle-center',
    x: 1,
    z: -1.5,
    rotY: -0.15,
    width: 7.4,
    length: 14.5,
    deckY: 1.15,
  },
  {
    id: 'bridge-plantation-creek',
    x: 24,
    z: -29,
    rotY: Math.PI * 0.35,
    width: 7.4,
    length: 14.0,
    deckY: 1.15,
  },
];

/** Old Harbor Wooden Docks extending into the West Harbor Cove */
export const HARBOR_DOCKS: readonly {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
}[] = [
  {id: 'dock-north', x: -84, z: -18, w: 18, d: 6.2},
  {id: 'dock-south', x: -84, z: 8, w: 16, d: 6.2},
];

export const RAMPS: readonly RampDef[] = [
  {id: 'ramp-overlook', x: 52, z: 32, rotY: Math.PI * 0.25, width: 5.8, length: 8.5, height: 2.3},
  {id: 'ramp-city-east', x: 14, z: 28, rotY: 0, width: 5.4, length: 7.5, height: 1.75},
  {id: 'ramp-harbor', x: -56, z: -22, rotY: -Math.PI * 0.5, width: 5.2, length: 7.2, height: 1.7},
  {id: 'ramp-plantation', x: 55, z: -42, rotY: Math.PI * 0.5, width: 5.2, length: 7.2, height: 1.7},
  {id: 'ramp-north-coast', x: 10, z: -56, rotY: Math.PI * 0.5, width: 5.2, length: 7.2, height: 1.75},
];

export const BOOST_PADS: readonly BoostPadDef[] = [
  {id: 'boost-city', x: -33, z: 66, rotY: Math.PI / 2, width: 4.5, length: 6.5},
  {id: 'boost-harbor', x: -68, z: -22, rotY: 0, width: 4.5, length: 6.5},
  {id: 'boost-east', x: 82, z: 12, rotY: 0, width: 4.5, length: 6.5},
  {id: 'boost-farm', x: 51, z: -68, rotY: Math.PI / 2, width: 4.5, length: 6.5},
  {id: 'boost-jungle', x: 2, z: -17, rotY: Math.PI / 2, width: 4.2, length: 6.0},
];

export const MUD_ZONES: readonly MudZoneDef[] = [
  {id: 'mud-jungle-1', x: -24, z: -14, rx: 9.5, rz: 7.0},
  {id: 'mud-jungle-2', x: 8, z: -28, rx: 8.5, rz: 6.5},
  {id: 'mud-farm', x: 56, z: -26, rx: 9.0, rz: 6.5},
];

export const PEEL_SPOTS: readonly PeelSpotDef[] = [
  {id: 'peel-1', x: -18, z: 54},
  {id: 'peel-2', x: -48, z: 52},
  {id: 'peel-3', x: -68, z: 4},
  {id: 'peel-4', x: 16, z: 16},
  {id: 'peel-5', x: 68, z: -28},
  {id: 'peel-6', x: 76, z: 54},
  {id: 'peel-7', x: -8, z: -44},
  {id: 'peel-8', x: 42, z: 66},
];

export const CRATE_SPAWN_POINTS: readonly {x: number; z: number; zone: string}[] = [
{...RAW_NAV_POINTS[52],zone:'mango-port'},
{...RAW_NAV_POINTS[53],zone:'mango-port'},
{...RAW_NAV_POINTS[54],zone:'mango-port'},
{...RAW_NAV_POINTS[55],zone:'mango-port'},
{...RAW_NAV_POINTS[56],zone:'mango-port'},
{...RAW_NAV_POINTS[57],zone:'mango-port'},
{...RAW_NAV_POINTS[58],zone:'mango-port'},
{...RAW_NAV_POINTS[59],zone:'mango-port'},
{...RAW_NAV_POINTS[61],zone:'cloudtop'},
{...RAW_NAV_POINTS[62],zone:'cloudtop'},
{...RAW_NAV_POINTS[63],zone:'cloudtop'},
{...RAW_NAV_POINTS[64],zone:'cloudtop'},
{...RAW_NAV_POINTS[65],zone:'cloudtop'},
{...RAW_NAV_POINTS[66],zone:'cloudtop'},
{...RAW_NAV_POINTS[67],zone:'cloudtop'},
{...RAW_NAV_POINTS[68],zone:'cloudtop'},
{...RAW_NAV_POINTS[70],zone:'sunset'},
{...RAW_NAV_POINTS[71],zone:'sunset'},
{...RAW_NAV_POINTS[72],zone:'sunset'},
{...RAW_NAV_POINTS[73],zone:'sunset'},
{...RAW_NAV_POINTS[74],zone:'sunset'},
{...RAW_NAV_POINTS[75],zone:'sunset'},
{...RAW_NAV_POINTS[76],zone:'sunset'},
{...RAW_NAV_POINTS[77],zone:'sunset'},
  // Banana Bay City & Market
  {x: -18, z: 42, zone: 'city'},
  {x: -32, z: 42, zone: 'city'},
  {x: -4, z: 42, zone: 'city'},
  {x: -18, z: 54, zone: 'city'},
  {x: 14, z: 54, zone: 'city'},
  {x: -48, z: 54, zone: 'city'},
  // Old Harbor & Docks
  {x: -88, z: -18, zone: 'harbor'},
  {x: -86, z: 8, zone: 'harbor'},
  {x: -68, z: 6, zone: 'harbor'},
  {x: -68, z: -20, zone: 'harbor'},
  {x: -54, z: -42, zone: 'harbor'},
  // Jungle Interior
  {x: -14, z: -16, zone: 'jungle'},
  {x: 16, z: -18, zone: 'jungle'},
  {x: -16, z: 16, zone: 'jungle'},
  {x: 14, z: 16, zone: 'jungle'},
  {x: 0, z: -32, zone: 'jungle'},
  {x: -30, z: -28, zone: 'jungle'},
  // Banana Plantation / Farm
  {x: 44, z: -55, zone: 'plantation'},
  {x: 56, z: -55, zone: 'plantation'},
  {x: 68, z: -68, zone: 'plantation'},
  {x: 56, z: -28, zone: 'plantation'},
  {x: 78, z: -28, zone: 'plantation'},
  {x: 42, z: -42, zone: 'plantation'},
  // Scenic Overlook & Hilltop
  {x: 64, z: 46, zone: 'overlook'},
  {x: 84, z: 52, zone: 'overlook'},
  {x: 76, z: 66, zone: 'overlook'},
  {x: 56, z: 66, zone: 'overlook'},
  {x: 84, z: 22, zone: 'overlook'},
  // Coastal Beach & North Road
  {x: -24, z: -64, zone: 'north'},
  {x: 14, z: -56, zone: 'north'},
  ...[29,30,31,34,35,37,38,40,42,44,45,46,47,48,49,50].map(i=>({...RAW_NAV_POINTS[i],zone:i>=43&&i<=47?'coral-key':'coastal'})),
];

export const RECOVERY_WAYPOINTS: readonly RoadNode[] = RAW_NAV_POINTS.map(
  (p) => ({x: p.x, z: p.z}),
);

export const BUILDINGS: readonly BuildingDef[] = [
{id:'mango-port-0',x:-244,z:-32,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#eea55d',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_shop'},
{id:'mango-port-1',x:-220,z:-32,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#fff1c5',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'mango-port-2',x:-267,z:-32,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#a8e1ca',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_house'},
{id:'mango-port-3',x:-197,z:-32,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#f9c57e',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_shop'},
{id:'mango-port-4',x:-244,z:-8,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#83cbe2',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_house'},
{id:'mango-port-5',x:-220,z:-8,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#ed91a6',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'mango-port-6',x:-267,z:-8,rotY:0,w:8,h:7.5,d:6,wallColor:'#eea55d',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_shop'},
{id:'mango-port-7',x:-197,z:-8,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#fff1c5',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_house'},
{id:'cloudtop-0',x:-12,z:-250,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#fff1c5',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_shop'},
{id:'cloudtop-1',x:12,z:-250,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#a8e1ca',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'cloudtop-2',x:-35,z:-250,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#f9c57e',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_house'},
{id:'cloudtop-3',x:35,z:-250,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#83cbe2',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_shop'},
{id:'cloudtop-4',x:-12,z:-226,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#ed91a6',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_house'},
{id:'cloudtop-5',x:12,z:-226,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#eea55d',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'cloudtop-6',x:-35,z:-226,rotY:0,w:8,h:7.5,d:6,wallColor:'#fff1c5',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_shop'},
{id:'cloudtop-7',x:35,z:-226,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#a8e1ca',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_house'},
{id:'sunset-0',x:0,z:226,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#a8e1ca',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_shop'},
{id:'sunset-1',x:24,z:226,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#f9c57e',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'sunset-2',x:-23,z:226,rotY:3.141592653589793,w:6.5,h:4.8,d:6,wallColor:'#83cbe2',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_house'},
{id:'sunset-3',x:47,z:226,rotY:3.141592653589793,w:8,h:7.5,d:6,wallColor:'#ed91a6',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_shop'},
{id:'sunset-4',x:0,z:250,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#eea55d',roofColor:'#df6659',trimColor:'#fff9e8',style:'city_house'},
{id:'sunset-5',x:24,z:250,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#fff1c5',roofColor:'#315e75',trimColor:'#fff9e8',style:'city_house'},
{id:'sunset-6',x:-23,z:250,rotY:0,w:8,h:7.5,d:6,wallColor:'#a8e1ca',roofColor:'#ecad43',trimColor:'#fff9e8',style:'city_shop'},
{id:'sunset-7',x:47,z:250,rotY:0,w:6.5,h:4.8,d:6,wallColor:'#f9c57e',roofColor:'#567d58',trimColor:'#fff9e8',style:'city_house'},
  ...Array.from({length:12},(_,i):BuildingDef=>({id:`north-town-${i}`,x:-31+(i%6)*12,z:i<6?-103:-77,rotY:i<6?Math.PI:0,w:7.5,d:7,h:4.5+(i%4)*1.3,wallColor:['#f9d9a0','#f2a58b','#8ccbd2','#fff1cd'][i%4],roofColor:['#a54b43','#377e87','#4b687c'][i%3],style:i%3===0?'city_shop':'city_house'})),
  ...Array.from({length:6},(_,i):BuildingDef=>({id:`coral-village-${i}`,x:219+(i%3)*13,z:i<3?-42:-18,rotY:i<3?Math.PI:0,w:7,d:7,h:4.5+i%3,wallColor:['#f5c879','#f9e1c1','#77c6bd'][i%3],roofColor:'#c15e47',style:'city_house'})),
  // --- BANANA BAY CITY ---
  {
    id: 'city-market-stall-1',
    x: -27,
    z: 34,
    rotY: 0,
    w: 4.8,
    h: 3.4,
    d: 3.6,
    wallColor: '#FFF9E8',
    roofColor: '#F45B48',
    style: 'stall',
  },
  {
    id: 'city-market-stall-2',
    x: -9,
    z: 34,
    rotY: 0,
    w: 4.8,
    h: 3.4,
    d: 3.6,
    wallColor: '#FFF9E8',
    roofColor: '#FFD43B',
    style: 'stall',
  },
  {
    id: 'city-shop-1',
    x: -33,
    z: 54,
    rotY: 0,
    w: 8.5,
    h: 6.8,
    d: 7.2,
    wallColor: '#FFE599',
    roofColor: '#F45B48',
    trimColor: '#FFF9E8',
    style: 'city_shop',
  },
  {
    id: 'city-house-1',
    x: -5,
    z: 54,
    rotY: Math.PI,
    w: 7.8,
    h: 6.2,
    d: 6.8,
    wallColor: '#A8E6CF',
    roofColor: '#E87A3D',
    trimColor: '#FFF9E8',
    style: 'city_house',
  },
  {
    id: 'city-shop-2',
    x: -58,
    z: 54,
    rotY: Math.PI / 2,
    w: 8.0,
    h: 6.6,
    d: 6.6,
    wallColor: '#FFAAA5',
    roofColor: '#53C7EC',
    trimColor: '#FFF9E8',
    style: 'city_shop',
  },
  {
    id: 'city-house-2',
    x: 26,
    z: 54,
    rotY: -Math.PI / 2,
    w: 7.4,
    h: 5.8,
    d: 6.4,
    wallColor: '#DCEEFB',
    roofColor: '#F45B48',
    trimColor: '#FFD43B',
    style: 'city_house',
  },
  {
    id: 'city-house-3',
    x: 2,
    z: 77,
    rotY: Math.PI,
    w: 8.6,
    h: 6.5,
    d: 6.5,
    wallColor: '#FFE0B2',
    roofColor: '#65BC68',
    trimColor: '#FFF9E8',
    style: 'city_house',
  },
  {
    id: 'city-shop-3',
    x: -38,
    z: 77,
    rotY: Math.PI,
    w: 8.2,
    h: 7.0,
    d: 6.5,
    wallColor: '#FFF9E8',
    roofColor: '#53C7EC',
    trimColor: '#FFD43B',
    style: 'city_shop',
  },

  // --- OLD HARBOR / PORT AREA ---
  {
    id: 'harbor-warehouse-1',
    x: -58,
    z: -5,
    rotY: -Math.PI / 2,
    w: 11.0,
    h: 6.2,
    d: 7.8,
    wallColor: '#D6E4EC',
    roofColor: '#F45B48',
    trimColor: '#20252B',
    style: 'warehouse',
  },
  {
    id: 'harbor-warehouse-2',
    x: -58,
    z: -24,
    rotY: -Math.PI / 2,
    w: 10.2,
    h: 5.8,
    d: 7.2,
    wallColor: '#F4D58D',
    roofColor: '#53C7EC',
    trimColor: '#20252B',
    style: 'warehouse',
  },
  {
    id: 'harbor-shed',
    x: -79,
    z: 24,
    rotY: Math.PI * 0.25,
    w: 6.4,
    h: 4.5,
    d: 5.4,
    wallColor: '#C68B59',
    roofColor: '#FFD43B',
    style: 'farm_shed',
  },

  // --- BANANA PLANTATION / FARM ZONE ---
  {
    id: 'farm-barn-1',
    x: 56,
    z: -55,
    rotY: 0,
    w: 9.0,
    h: 5.6,
    d: 6.8,
    wallColor: '#E07A5F',
    roofColor: '#FFF9E8',
    style: 'farm_shed',
  },
  {
    id: 'farm-hut-1',
    x: 82,
    z: -32,
    rotY: -Math.PI / 2,
    w: 6.0,
    h: 4.4,
    d: 5.2,
    wallColor: '#F4D58D',
    roofColor: '#65BC68',
    style: 'farm_shed',
  },
  {
    id: 'farm-hut-2',
    x: 34,
    z: -56,
    rotY: Math.PI / 2,
    w: 5.8,
    h: 4.2,
    d: 5.0,
    wallColor: '#FFF9E8',
    roofColor: '#FFD43B',
    style: 'farm_shed',
  },

  // --- SCENIC OVERLOOK LODGE ---
  {
    id: 'overlook-lodge',
    x: 78,
    z: 48,
    rotY: -Math.PI * 0.65,
    w: 7.2,
    h: 5.0,
    d: 5.8,
    wallColor: '#FFE599',
    roofColor: '#65BC68',
    style: 'city_house',
  },
];

export const TREES: readonly TreeDef[] = [
{id:'mango-port-tree-0',x:-188.00,z:-20.00,scale:1.10,lean:.12,rotY:0.000,kind:'palm'},
{id:'mango-port-tree-1',x:-191.35,z:-3.16,scale:1.27,lean:.12,rotY:0.393,kind:'palm'},
{id:'mango-port-tree-2',x:-200.89,z:11.11,scale:1.44,lean:.12,rotY:0.785,kind:'palm'},
{id:'mango-port-tree-3',x:-215.16,z:20.65,scale:1.61,lean:.12,rotY:1.178,kind:'palm'},
{id:'mango-port-tree-4',x:-232.00,z:24.00,scale:1.10,lean:.12,rotY:1.571,kind:'palm'},
{id:'mango-port-tree-5',x:-248.84,z:20.65,scale:1.27,lean:.12,rotY:1.963,kind:'palm'},
{id:'mango-port-tree-6',x:-263.11,z:11.11,scale:1.44,lean:.12,rotY:2.356,kind:'palm'},
{id:'mango-port-tree-7',x:-272.65,z:-3.16,scale:1.61,lean:.12,rotY:2.749,kind:'palm'},
{id:'mango-port-tree-8',x:-276.00,z:-20.00,scale:1.10,lean:.12,rotY:3.142,kind:'palm'},
{id:'mango-port-tree-9',x:-272.65,z:-36.84,scale:1.27,lean:.12,rotY:3.534,kind:'palm'},
{id:'mango-port-tree-10',x:-263.11,z:-51.11,scale:1.44,lean:.12,rotY:3.927,kind:'palm'},
{id:'mango-port-tree-11',x:-248.84,z:-60.65,scale:1.61,lean:.12,rotY:4.320,kind:'palm'},
{id:'mango-port-tree-12',x:-232.00,z:-64.00,scale:1.10,lean:.12,rotY:4.712,kind:'palm'},
{id:'mango-port-tree-13',x:-215.16,z:-60.65,scale:1.27,lean:.12,rotY:5.105,kind:'palm'},
{id:'mango-port-tree-14',x:-200.89,z:-51.11,scale:1.44,lean:.12,rotY:5.498,kind:'palm'},
{id:'mango-port-tree-15',x:-191.35,z:-36.84,scale:1.61,lean:.12,rotY:5.890,kind:'palm'},
{id:'cloudtop-tree-0',x:44.00,z:-238.00,scale:1.10,lean:.12,rotY:0.000,kind:'jungle'},
{id:'cloudtop-tree-1',x:40.65,z:-221.16,scale:1.27,lean:.12,rotY:0.393,kind:'palm'},
{id:'cloudtop-tree-2',x:31.11,z:-206.89,scale:1.44,lean:.12,rotY:0.785,kind:'jungle'},
{id:'cloudtop-tree-3',x:16.84,z:-197.35,scale:1.61,lean:.12,rotY:1.178,kind:'palm'},
{id:'cloudtop-tree-4',x:0.00,z:-194.00,scale:1.10,lean:.12,rotY:1.571,kind:'jungle'},
{id:'cloudtop-tree-5',x:-16.84,z:-197.35,scale:1.27,lean:.12,rotY:1.963,kind:'palm'},
{id:'cloudtop-tree-6',x:-31.11,z:-206.89,scale:1.44,lean:.12,rotY:2.356,kind:'jungle'},
{id:'cloudtop-tree-7',x:-40.65,z:-221.16,scale:1.61,lean:.12,rotY:2.749,kind:'palm'},
{id:'cloudtop-tree-8',x:-44.00,z:-238.00,scale:1.10,lean:.12,rotY:3.142,kind:'jungle'},
{id:'cloudtop-tree-9',x:-40.65,z:-254.84,scale:1.27,lean:.12,rotY:3.534,kind:'palm'},
{id:'cloudtop-tree-10',x:-31.11,z:-269.11,scale:1.44,lean:.12,rotY:3.927,kind:'jungle'},
{id:'cloudtop-tree-11',x:-16.84,z:-278.65,scale:1.61,lean:.12,rotY:4.320,kind:'palm'},
{id:'cloudtop-tree-12',x:-0.00,z:-282.00,scale:1.10,lean:.12,rotY:4.712,kind:'jungle'},
{id:'cloudtop-tree-13',x:16.84,z:-278.65,scale:1.27,lean:.12,rotY:5.105,kind:'palm'},
{id:'cloudtop-tree-14',x:31.11,z:-269.11,scale:1.44,lean:.12,rotY:5.498,kind:'jungle'},
{id:'cloudtop-tree-15',x:40.65,z:-254.84,scale:1.61,lean:.12,rotY:5.890,kind:'palm'},
{id:'sunset-tree-0',x:56.00,z:238.00,scale:1.10,lean:.12,rotY:0.000,kind:'palm'},
{id:'sunset-tree-1',x:52.65,z:254.84,scale:1.27,lean:.12,rotY:0.393,kind:'palm'},
{id:'sunset-tree-2',x:43.11,z:269.11,scale:1.44,lean:.12,rotY:0.785,kind:'palm'},
{id:'sunset-tree-3',x:28.84,z:278.65,scale:1.61,lean:.12,rotY:1.178,kind:'palm'},
{id:'sunset-tree-4',x:12.00,z:282.00,scale:1.10,lean:.12,rotY:1.571,kind:'palm'},
{id:'sunset-tree-5',x:-4.84,z:278.65,scale:1.27,lean:.12,rotY:1.963,kind:'palm'},
{id:'sunset-tree-6',x:-19.11,z:269.11,scale:1.44,lean:.12,rotY:2.356,kind:'palm'},
{id:'sunset-tree-7',x:-28.65,z:254.84,scale:1.61,lean:.12,rotY:2.749,kind:'palm'},
{id:'sunset-tree-8',x:-32.00,z:238.00,scale:1.10,lean:.12,rotY:3.142,kind:'palm'},
{id:'sunset-tree-9',x:-28.65,z:221.16,scale:1.27,lean:.12,rotY:3.534,kind:'palm'},
{id:'sunset-tree-10',x:-19.11,z:206.89,scale:1.44,lean:.12,rotY:3.927,kind:'palm'},
{id:'sunset-tree-11',x:-4.84,z:197.35,scale:1.61,lean:.12,rotY:4.320,kind:'palm'},
{id:'sunset-tree-12',x:12.00,z:194.00,scale:1.10,lean:.12,rotY:4.712,kind:'palm'},
{id:'sunset-tree-13',x:28.84,z:197.35,scale:1.27,lean:.12,rotY:5.105,kind:'palm'},
{id:'sunset-tree-14',x:43.11,z:206.89,scale:1.44,lean:.12,rotY:5.498,kind:'palm'},
{id:'sunset-tree-15',x:52.65,z:221.16,scale:1.61,lean:.12,rotY:5.890,kind:'palm'},
  // Coastal Palm Trees around beaches & city promenade
  {id: 'p1', x: -72, z: 54, scale: 1.25, lean: 0.14, rotY: 0.4, kind: 'palm'},
  {id: 'p2', x: -54, z: 86, scale: 1.15, lean: 0.16, rotY: 1.2, kind: 'palm'},
  {id: 'p3', x: -24, z: 88, scale: 1.2, lean: 0.12, rotY: 2.5, kind: 'palm'},
  {id: 'p4', x: 16, z: 88, scale: 1.1, lean: 0.15, rotY: 3.1, kind: 'palm'},
  {id: 'p5', x: 52, z: 86, scale: 1.25, lean: 0.13, rotY: 4.2, kind: 'palm'},
  {id: 'p6', x: 96, z: 62, scale: 1.2, lean: 0.14, rotY: 5.1, kind: 'palm'},
  {id: 'p7', x: 98, z: 14, scale: 1.15, lean: 0.16, rotY: 0.9, kind: 'palm'},
  {id: 'p8', x: 96, z: -26, scale: 1.2, lean: 0.13, rotY: 2.1, kind: 'palm'},
  {id: 'p9', x: 88, z: -68, scale: 1.1, lean: 0.15, rotY: 1.1, kind: 'palm'},
  {id: 'p10', x: 52, z: -88, scale: 1.25, lean: 0.12, rotY: 3.8, kind: 'palm'},
  {id: 'p11', x: 6, z: -84, scale: 1.15, lean: 0.16, rotY: 2.8, kind: 'palm'},
  {id: 'p12', x: -46, z: -78, scale: 1.2, lean: 0.14, rotY: 4.9, kind: 'palm'},
  {id: 'p13', x: -86, z: -54, scale: 1.15, lean: 0.16, rotY: 1.7, kind: 'palm'},
  {id: 'p14', x: -84, z: 34, scale: 1.15, lean: 0.14, rotY: 2.9, kind: 'palm'},
  {id: 'p15', x: -34, z: 50, scale: 1.0, lean: 0.08, rotY: 0.7, kind: 'palm'},
  {id: 'p16', x: 4, z: 50, scale: 1.0, lean: 0.08, rotY: 2.3, kind: 'palm'},

  // Banana Plantation Ordered Rows (NE Quadrant)
  {id: 'bp1', x: 48, z: -32, scale: 1.1, lean: 0.04, rotY: 0.4, kind: 'banana'},
  {id: 'bp2', x: 58, z: -32, scale: 1.15, lean: 0.05, rotY: 1.6, kind: 'banana'},
  {id: 'bp3', x: 68, z: -32, scale: 1.05, lean: 0.04, rotY: 2.8, kind: 'banana'},
  {id: 'bp4', x: 48, z: -22, scale: 1.15, lean: 0.05, rotY: 3.9, kind: 'banana'},
  {id: 'bp5', x: 58, z: -22, scale: 1.1, lean: 0.04, rotY: 5.1, kind: 'banana'},
  {id: 'bp6', x: 68, z: -22, scale: 1.1, lean: 0.06, rotY: 0.8, kind: 'banana'},
  {id: 'bp7', x: 46, z: -60, scale: 1.15, lean: 0.05, rotY: 1.2, kind: 'banana'},
  {id: 'bp8', x: 46, z: -50, scale: 1.1, lean: 0.04, rotY: 2.4, kind: 'banana'},
  {id: 'bp9', x: 78, z: -52, scale: 1.15, lean: 0.05, rotY: 3.7, kind: 'banana'},
  {id: 'bp10', x: 78, z: -42, scale: 1.1, lean: 0.04, rotY: 4.9, kind: 'banana'},

  // Dense Lush Jungle Interior Trees
  {id: 'j1', x: -28, z: -28, scale: 1.3, lean: 0.08, rotY: 0.5, kind: 'jungle'},
  {id: 'j2', x: -6, z: -28, scale: 1.25, lean: 0.06, rotY: 1.8, kind: 'jungle'},
  {id: 'j3', x: 26, z: -2, scale: 1.35, lean: 0.07, rotY: 3.1, kind: 'jungle'},
  {id: 'j4', x: -2, z: 26, scale: 1.2, lean: 0.05, rotY: 4.4, kind: 'jungle'},
  {id: 'j5', x: -34, z: 24, scale: 1.3, lean: 0.08, rotY: 5.2, kind: 'jungle'},
  {id: 'j6', x: 28, z: 26, scale: 1.25, lean: 0.06, rotY: 2.1, kind: 'jungle'},
  {id: 'j7', x: -26, z: -46, scale: 1.3, lean: 0.07, rotY: 1.0, kind: 'jungle'},
  {id: 'j8', x: 8, z: -56, scale: 1.2, lean: 0.06, rotY: 3.6, kind: 'jungle'},
  {id: 'j9', x: -4, z: -4, scale: 1.25, lean: 0.05, rotY: 2.7, kind: 'banana'},
  {id: 'j10', x: 28, z: -40, scale: 1.2, lean: 0.06, rotY: 0.9, kind: 'jungle'},
  {id: 'j11', x: 56, z: 14, scale: 1.3, lean: 0.07, rotY: 4.1, kind: 'jungle'},
  {id: 'j12', x: 34, z: 54, scale: 1.25, lean: 0.06, rotY: 1.4, kind: 'jungle'},
];

export const ROCKS: readonly RockDef[] = [
  {id: 'r1', x: -92, z: 32, scale: 2.4, rotY: 0.4, color: '#8A817C'},
  {id: 'r2', x: -94, z: -48, scale: 2.6, rotY: 1.5, color: '#7D746D'},
  {id: 'r3', x: 98, z: 74, scale: 2.8, rotY: 2.2, color: '#8A817C'},
  {id: 'r4', x: 98, z: -48, scale: 2.5, rotY: 3.7, color: '#7D746D'},
  {id: 'r5', x: -12, z: 94, scale: 2.2, rotY: 0.9, color: '#948B84'},
  {id: 'r6', x: 24, z: -88, scale: 2.4, rotY: 2.7, color: '#8A817C'},
  {id: 'r7', x: 64, z: 34, scale: 2.5, rotY: 1.1, color: '#7D746D'},
  {id: 'r8', x: 88, z: 56, scale: 2.8, rotY: 4.1, color: '#8A817C'},
  {id: 'r9', x: -40, z: -12, scale: 1.7, rotY: 2.1, color: '#7D746D'},
  {id: 'r10', x: 18, z: 6, scale: 1.6, rotY: 0.5, color: '#8A817C'},
];

export const SIGNS: readonly SignDef[] = [
  {id: 's1', x: -24, z: 59, rotY: 0, kind: 'banana'},
  {id: 's2', x: -53, z: 34, rotY: Math.PI * 0.75, kind: 'arrow'},
  {id: 's3', x: -62, z: -16, rotY: -Math.PI / 2, kind: 'caution'},
  {id: 's4', x: 38, z: -48, rotY: Math.PI * 0.25, kind: 'banana'},
  {id: 's5', x: 56, z: 58, rotY: -Math.PI * 0.75, kind: 'overlook'},
  {id: 's6', x: 34, z: 66, rotY: -Math.PI / 2, kind: 'arrow'},
  {id: 's7', x: 4, z: 16, rotY: Math.PI, kind: 'caution'},
];

export function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

/** Returns nearest road info (distance & kind). */
export function getNearestRoadInfo(
  x: number,
  z: number,
): {dist: number; halfWidth: number; kind: 'asphalt' | 'dirt'} {
  let bestDist = Infinity;
  let bestWidth = 3.5;
  let bestKind: 'asphalt' | 'dirt' = 'asphalt';
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const s = ROAD_SEGMENTS[i];
    const d = distToSegment(x, z, s.ax, s.az, s.bx, s.bz);
    if (d < bestDist) {
      bestDist = d;
      bestWidth = s.width * 0.5;
      bestKind = s.kind;
    }
  }
  return {dist: bestDist, halfWidth: bestWidth, kind: bestKind};
}

/** Returns distance from point to the winding Jungle Lagoon Creek (crossed by bridges). */
function getLagoonChannelDistance(x: number, z: number): number {
  // Lagoon runs from West Harbor (-56, -4) -> (-16, 0) -> (14, -14) -> (34, -44)
  const d1 = distToSegment(x, z, -56, -4, -14, 0);
  const d2 = distToSegment(x, z, -14, 0, 16, -16);
  const d3 = distToSegment(x, z, 16, -16, 36, -48);
  return Math.min(d1, d2, d3);
}

/** Organic tropical coastline radius with indented Old Harbor Bay on West. */
export function getIslandShoreRadius(x: number, z: number): number {
  const ang = Math.atan2(z, x);
  // Organic lobes around R ~ 104
  let r =
    154 +
    Math.sin(ang * 3 + 0.4) * 7.5 +
    Math.cos(ang * 5 - 0.8) * 4.2;

  // Indent Old Harbor Bay Cove on the West side (angle near +-PI, z in [-28, 22])
  const westAlign = Math.max(0, -Math.cos(ang));
  const coveDip = Math.exp(-Math.pow((z + 5) / 26, 2)) * westAlign * 24;
  r -= coveDip;
  return r;
}

/** Smoothly sculpted 3D Island Terrain Height across City, Harbor, Jungle, Plantation & Scenic Overlook Hill. */
export function getTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const shoreR = getIslandShoreRadius(x, z);
  const radial = dist / shoreR;

  if (radial > 1.09) {
    for (const island of OUTER_ISLANDS) {
      const q=Math.hypot(x-island.x,z-island.z)/island.r;
      if(q<1.08) return q<0.77 ? 0.85 + Math.sin(x*.1)*Math.cos(z*.1)*.25 : 0.85-(q-.77)*10;
    }
    return -2.2;
  }

  // Base rolling jungle topography
  const gentleNoise =
    Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.45 +
    Math.sin((x - z) * 0.04) * 0.65;

  // Flatten bumps in City Plaza & Harbor Yards & near Roads
  const cityFlat =
    1 - Math.exp(-Math.pow(Math.hypot(x + 18, z - 52) / 36, 2)) * 0.92;
  const harborFlat =
    1 - Math.exp(-Math.pow(Math.hypot(x + 68, z + 10) / 28, 2)) * 0.92;
  const roadInfo = getNearestRoadInfo(x, z);
  const roadFlat = Math.min(1, Math.max(0, (roadInfo.dist - 4.2) / 6.5));

  // Scenic Overlook Highland Ridge (SE quadrant centered near (72, 50))
  const overlookHill =
    Math.exp(-Math.pow(Math.hypot(x - 72, z - 50) / 30, 2)) * 6.8;

  // Secondary gentle North Jungle Ridge
  const northRidge =
    Math.exp(-Math.pow(Math.hypot(x - 4, z - -52) / 22, 2)) * 2.2 * roadFlat;

  let h =
    0.55 +
    Math.max(0, gentleNoise) * cityFlat * harborFlat * roadFlat +
    overlookHill +
    northRidge;

  // Lagoon Channel Cut (only deep enough for water away from road bridges)
  const dChannel = getLagoonChannelDistance(x, z);
  if (dChannel < 5.5) {
    const t = Math.max(0, 1 - dChannel / 5.5);
    h = h * (1 - t) + -1.45 * t;
  }

  // Smooth sandy shoreline drop into ocean
  if (radial > 0.83) {
    const edgeT = (radial - 0.83) / 0.25;
    h = h * (1 - edgeT) + -2.1 * edgeT;
  }

  // Preserve a dry embankment along every mainland road, including creek crossings.
  if (radial < 1.06 && roadInfo.dist < roadInfo.halfWidth+2) {
    const blend = Math.min(1, Math.max(0,(roadInfo.halfWidth+2-roadInfo.dist)/2));
    h = Math.max(h, -1.8+(0.55+1.8)*blend);
  }
  return h;
}

export function getBridgeHeightAt(x: number, z: number): number | null {
  for (const b of BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    const cos = Math.cos(-b.rotY);
    const sin = Math.sin(-b.rotY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= b.width * 0.5 && Math.abs(lz) <= b.length * 0.52) {
      const arch = b.length>50 ? 0 : Math.cos((lz / (b.length * 0.52)) * (Math.PI / 2)) * 0.42;
      return b.deckY + arch;
    }
  }
  for (const d of HARBOR_DOCKS) {
    if (
      Math.abs(x - d.x) <= d.w * 0.5 &&
      Math.abs(z - d.z) <= d.d * 0.5
    ) {
      return 0.68;
    }
  }
  return null;
}

export function getRampSampleAt(
  x: number,
  z: number,
): {height: number; rampId: string; boostUp: boolean} | null {
  for (const r of RAMPS) {
    const dx = x - r.x;
    const dz = z - r.z;
    const cos = Math.cos(-r.rotY);
    const sin = Math.sin(-r.rotY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= r.width * 0.5 && Math.abs(lz) <= r.length * 0.5) {
      const t = (r.length * 0.5 - lz) / r.length;
      const baseTerrain = getTerrainHeight(r.x, r.z);
      return {
        height: baseTerrain + t * r.height,
        rampId: r.id,
        boostUp: t > 0.72,
      };
    }
  }
  return null;
}

export function getGroundSurfaceHeight(x: number, z: number): number {
  const bridgeH = getBridgeHeightAt(x, z);
  const rampSample = getRampSampleAt(x, z);
  const terrainH = getTerrainHeight(x, z);
  let h = terrainH;
  if (bridgeH !== null) h = Math.max(h, bridgeH);
  if (rampSample !== null) h = Math.max(h, rampSample.height);
  return h;
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  if (getBridgeHeightAt(x, z) !== null) return 'wood';
  const h = getTerrainHeight(x, z);
  if (h <= WATER_LEVEL + 0.05) return 'water';
  for (const mud of MUD_ZONES) {
    const nx = (x - mud.x) / mud.rx;
    const nz = (z - mud.z) / mud.rz;
    if (nx * nx + nz * nz <= 1) return 'mud';
  }
  // City Market Plaza
  if (Math.hypot(x + 18, z - 42) <= 11.5) return 'asphalt';
  const road = getNearestRoadInfo(x, z);
  if (road.dist <= road.halfWidth + 0.4) {
    return road.kind;
  }
  const radial = Math.min(Math.hypot(x, z) / getIslandShoreRadius(x, z), ...OUTER_ISLANDS.map(i=>Math.hypot(x-i.x,z-i.z)/i.r));
  if (radial > 0.75 || h < 0.32) return 'sand';
  return 'grass';
}

export function getRegionName(x: number, z: number): string {
  if(getSurfaceType(x,z)==='water')return 'OPEN OCEAN';
  if(Math.hypot(x-(-232),z-(-20))<67)return 'MANGO PORT';
if(Math.hypot(x-(0),z-(-238))<69)return 'CLOUDTOP ISLAND';
if(Math.hypot(x-(12),z-(238))<67)return 'SUNSET ISLAND';
if (x>202) return 'CORAL KEY VILLAGE';
  if (x>130 && z<0) return 'CORAL CAUSEWAY';
  if (z<-84 && Math.abs(x)<58) return 'COCONUT TOWN';
  if (Math.hypot(x,z)>108) return 'COASTAL HIGHWAY';
  if (x < -46 && z < 26) return 'OLD HARBOR';
  if (x < 30 && z >= 26) return 'BANANA BAY CITY';
  if (x >= 30 && z >= 20) return 'SCENIC OVERLOOK';
  if (x >= 28 && z < -12) return 'BANANA PLANTATION';
  return 'JUNGLE INTERIOR';
}

export interface RosterConfig {
  id: string;
  name: string;
  isPlayer: boolean;
  monkeyId: MonkeyId;
  vehicleId: VehicleId;
  color: string;
  slotIndex: number;
}
