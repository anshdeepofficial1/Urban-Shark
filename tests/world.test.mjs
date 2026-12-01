import test from 'node:test';
import assert from 'node:assert/strict';
import {NAV_NODES,ROAD_SEGMENTS,CRATE_SPAWN_POINTS,getGroundSurfaceHeight,getSurfaceType,WATER_LEVEL,getRegionName} from '../components/BananaBayMap.ts';
import {smoothSteering,yawDelta,advanceSpeed} from '../utils/driving.ts';
test('all navigation nodes connected and dry',()=>{const seen=new Set([0]),queue=[0];while(queue.length){const n=NAV_NODES[queue.shift()];for(const edge of n.neighbors)if(!seen.has(edge.to)){seen.add(edge.to);queue.push(edge.to);}}assert.equal(seen.size,NAV_NODES.length);for(const n of NAV_NODES)assert.ok(getGroundSurfaceHeight(n.x,n.z)>WATER_LEVEL+.05,`node ${n.id}`);});
test('every road centerline sample is driveable',()=>{for(const r of ROAD_SEGMENTS)for(let i=0;i<=20;i++){const t=i/20;assert.notEqual(getSurfaceType(r.ax+(r.bx-r.ax)*t,r.az+(r.bz-r.az)*t),'water',r.id);}});
test('all cargo spawn locations are dry',()=>{for(const p of CRATE_SPAWN_POINTS)assert.notEqual(getSurfaceType(p.x,p.z),'water',JSON.stringify(p));});
test('offshore causeway and village',()=>{assert.equal(getSurfaceType(166,-30),'wood');assert.ok(getGroundSurfaceHeight(166,-30)>0);assert.equal(getRegionName(235,-30),'CORAL KEY VILLAGE');assert.equal(getSurfaceType(185,50),'water');});
test('gradual steering with frame-rate-independent response',()=>{let x=0,y=0;for(let i=0;i<60;i++)x=smoothSteering(x,1,1/60,false);for(let i=0;i<30;i++)y=smoothSteering(y,1,1/30,false);assert.ok(Math.abs(x-y)<1e-10);assert.ok(smoothSteering(0,1,1/60,false)<.06);});
test('high-speed stability and reverse steering',()=>{assert.equal(yawDelta(1,0,1.25,1/60,false),0);assert.ok(yawDelta(1,16.5,1.25,1/60,false)<yawDelta(1,6,1.25,1/60,false));assert.ok(yawDelta(1,-5,1.25,1/60,false)<0);});
test('acceleration, braking, coasting and boost caps',()=>{let s=0;for(let i=0;i<60;i++)s=advanceSpeed(s,1,16.5,5.4,1/60,false,false);assert.ok(s>4&&s<6);for(let i=0;i<600;i++)s=advanceSpeed(s,1,16.5,5.4,1/60,false,false);assert.equal(s,16.5);assert.ok(advanceSpeed(s,-1,16.5,5.4,1/60,false,false)>0);assert.ok(advanceSpeed(.01,0,16.5,5.4,1/60,false,false)>=0);assert.ok(advanceSpeed(16.5,1,16.5,5.4,1/60,false,true)>16.5);});

test('new islands connected and named',()=>{assert.equal(NAV_NODES.length,78);assert.equal(ROAD_SEGMENTS.length,113);assert.equal(CRATE_SPAWN_POINTS.length,70);assert.equal(getRegionName(-232,-20),'MANGO PORT');assert.equal(getRegionName(0,-238),'CLOUDTOP ISLAND');assert.equal(getRegionName(12,238),'SUNSET ISLAND');});
