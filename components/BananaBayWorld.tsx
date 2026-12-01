import {useFrame} from '@react-three/fiber';
import {
  BallCollider,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
} from '@react-three/rapier';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {MarineLife} from './MarineLife';
import {PLAYER_BASE_SLOTS} from '../constants';
import {
  BOOST_PADS,
  BRIDGES,
  BUILDINGS,
  HARBOR_DOCKS,
  MUD_ZONES,
  PEEL_SPOTS,
  RAMPS,
  ROAD_SEGMENTS,
  ROCKS,
  SIGNS,
  TREES,
  WATER_LEVEL,
  ISLAND_HALF_EXTENT,
  OUTER_ISLANDS,
  getNearestRoadInfo,
  getGroundSurfaceHeight,
  getIslandShoreRadius,
  getTerrainHeight,
  type BuildingDef,
  type TreeDef,
} from './BananaBayMap';

function createProceduralTexture(
  generator: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  size = 512,
  repeatX = 1,
  repeatY = repeatX,
) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  generator(ctx, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Atmospheric Horizon Haze Wall blending sky and distant ocean smoothly */
function HazeWall({
  radius = 320,
  height = 68,
  color = '#76DCFA',
}: {
  radius?: number;
  height?: number;
  color?: string;
}) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const gr = ctx.createLinearGradient(0, 256, 0, 0);
    const col = new THREE.Color(color);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
    gr.addColorStop(0.55, `rgba(${r},${g},${b},0.28)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 16, 256);
    return new THREE.CanvasTexture(c);
  }, [color]);

  return (
    <mesh position={[0, height * 0.35, 0]}>
      <cylinderGeometry args={[radius, radius, height, 48, 1, true]} />
      <meshBasicMaterial
        map={texture}
        transparent
        side={THREE.DoubleSide}
        fog={false}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Stylized fluffy clouds drifting gently across the tropical sky */
function FluffyClouds() {
  const groupRef = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () => [
      {x: -115, y: 46, z: -85, s: 2.2},
      {x: 65, y: 50, z: -110, s: 2.5},
      {x: 120, y: 44, z: 35, s: 2.1},
      {x: -60, y: 48, z: 115, s: 2.4},
      {x: 10, y: 54, z: -25, s: 1.9},
      {x: -135, y: 45, z: 22, s: 2.3},
      {x: 90, y: 47, z: 95, s: 2.0},
    ],
    [],
  );

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.009;
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} scale={c.s}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[3.4, 12, 10]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.92} />
          </mesh>
          <mesh position={[-2.6, -0.5, 0.4]}>
            <sphereGeometry args={[2.5, 10, 8]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.92} />
          </mesh>
          <mesh position={[2.7, -0.4, -0.3]}>
            <sphereGeometry args={[2.7, 10, 8]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.92} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Animated procedural ocean: coastal depth, Fresnel glints, swell and breaking surf.
 * No remote texture dependency; one draw call and a low-cost analytic wave field. */
function StylizedOcean() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uTime:{value:0},uWater:{value:WATER_LEVEL}},
    vertexShader: `
      varying vec3 vWorld;
      uniform float uTime;
      void main(){
        vec3 p=position;
        vec4 w=modelMatrix*vec4(p,1.0);
        w.y+=.055*sin(w.x*.17+w.z*.11+uTime*1.4)+.03*sin(w.x*.08-w.z*.21-uTime*1.7);
        vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      uniform float uTime; varying vec3 vWorld;
      float shoreline(vec2 p){
        float a=atan(p.y,p.x);
        float r=154.0+sin(a*3.0+.4)*7.5+cos(a*5.0-.8)*4.2;
        float cove=(p.y+5.0)/26.0;
        r-=exp(-cove*cove)*max(0.0,-cos(a))*24.0;
        float main=length(p)-r*.96;
        float shore=min(main,min(length(p-vec2(235.0,-30.0))-49.0*.95,length(p-vec2(180.0,100.0))-19.0*.95));
shore=min(shore,length(p-vec2(-232.0,-20.0))-58.0*.95);
shore=min(shore,length(p-vec2(0.0,-238.0))-60.0*.95);
shore=min(shore,length(p-vec2(12.0,238.0))-58.0*.95);
return shore;
      }
      void main(){
        vec2 p=vWorld.xz;
        float coast=shoreline(p);
        float t=uTime;
        float a=sin(p.x*.19+p.y*.12+t*1.35);
        float b=sin(p.x*.08-p.y*.27-t*1.15);
        float c=sin(p.x*.62+p.y*.35+t*2.0);
        vec3 N=normalize(vec3(.085*a+.045*c,1.0,.11*b+.04*c));
        vec3 V=normalize(cameraPosition-vWorld);
        float fresnel=pow(1.0-max(dot(N,V),0.0),3.0);
        vec3 deep=vec3(.027,.29,.43), shallow=vec3(.06,.67,.69);
        float depth=smoothstep(-3.0,29.0,coast);
        vec3 col=mix(shallow,deep,depth);
        float caustic=pow(max(0.0,sin(p.x*.54+p.y*.21+a)*sin(p.y*.63-p.x*.16+b)),3.0);
        col+=vec3(.15,.28,.20)*caustic*(1.0-depth)*.55;
        col+=vec3(.018,.055,.065)*(a+b);
        vec3 H=normalize(normalize(vec3(-.44,.85,.27))+V);
        col+=vec3(1.0,.87,.60)*pow(max(dot(N,H),0.0),70.0)*.55;
        float surf=(1.0-smoothstep(0.35,2.6,abs(coast+1.7*sin(t*1.1+p.x*.12+p.y*.08))))*smoothstep(-.4,.7,a+b);
        float foam=(1.0-smoothstep(0.0,8.0,abs(coast)))*pow(max(0.0,a*b),5.0)*.55;
        col=mix(col,vec3(.92,.99,.93),clamp(surf*.85+foam,0.0,1.0));
        col=mix(col,vec3(.39,.69,.79),fresnel*.50);
        float haze=smoothstep(160.0,550.0,length(cameraPosition-vWorld));
        col=mix(col,vec3(.46,.86,.98),haze);
        gl_FragColor=vec4(col,mix(.74,.88,depth));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side:THREE.DoubleSide, transparent:true, depthWrite:false,
  }),[]);
  useFrame(({clock})=>{material.uniforms.uTime.value=clock.getElapsedTime();});
  React.useEffect(()=>()=>material.dispose(),[material]);
  return <mesh position={[0,WATER_LEVEL,0]} rotation={[-Math.PI/2,0,0]} material={material} renderOrder={1}>
    <planeGeometry args={[1600,1600,100,100]}/>
  </mesh>;
}

function HarborBoats({castShadow}: {castShadow: boolean}) {
  const boatRefs = useRef<(THREE.Group | null)[]>([]);
  const boats = useMemo(
    () => [
      {x: -97, z: -26, rotY: 0.4, hull: '#F45B48', cabin: '#FFF9E8'},
      {x: -99, z: 0, rotY: -0.25, hull: '#53C7EC', cabin: '#FFD43B'},
      {x: -94, z: 20, rotY: 0.65, hull: '#FFD43B', cabin: '#FFF9E8'},
    ],
    [],
  );

  useFrame(({clock}) => {
    const t = clock.getElapsedTime();
    boats.forEach((b, i) => {
      const m = boatRefs.current[i];
      if (!m) return;
      m.position.y = WATER_LEVEL + 0.15 + Math.sin(t * 1.8 + i * 1.4) * 0.12;
      m.rotation.z = Math.sin(t * 1.4 + i) * 0.055;
      m.rotation.x = Math.cos(t * 1.1 + i) * 0.04;
    });
  });

  return (
    <group>
      {boats.map((b, i) => (
        <group
          key={i}
          ref={(el) => {
            boatRefs.current[i] = el;
          }}
          position={[b.x, WATER_LEVEL + 0.15, b.z]}
          rotation={[0, b.rotY, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow={castShadow}>
            <boxGeometry args={[2.6, 0.9, 6.2]} />
            <meshStandardMaterial color={b.hull} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.5, -3.5]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[1.85, 0.9, 1.85]} />
            <meshStandardMaterial color={b.hull} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[2.1, 0.14, 5.6]} />
            <meshStandardMaterial color="#C88A4B" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.45, 0.7]} castShadow={castShadow}>
            <boxGeometry args={[1.7, 1.1, 1.9]} />
            <meshStandardMaterial color={b.cabin} roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.08, 0.7]}>
            <boxGeometry args={[1.95, 0.18, 2.15]} />
            <meshStandardMaterial color="#20252B" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Road Network rendered with slope alignment so uphill Overlook roads hug the hill smoothly */
type RoadPiece={x:number;y:number;z:number;len:number;width:number;rotY:number;pitch:number;kind:'asphalt'|'dirt'};
function RoadBatch({pieces,materialColor,texture,variant}:{pieces:RoadPiece[];materialColor:string;texture?:THREE.CanvasTexture;variant:'surface'|'curb'|'edge'|'center'}){
  const transforms=useMemo(()=>{
    const result:THREE.Matrix4[]=[];const root=new THREE.Object3D(),local=new THREE.Object3D();
    for(const p of pieces){root.position.set(p.x,p.y,p.z);root.rotation.set(p.pitch,p.rotY,0,'YXZ');root.updateMatrix();
      const rows=variant==='surface'?[[0,0,p.width,.12,p.len]]:variant==='center'?[[0,.074,.21,.02,p.len*.55]]:variant==='curb'?[[-p.width*.52,.02,.34,.14,p.len],[p.width*.52,.02,.34,.14,p.len]]:[[-p.width*.42,.073,.13,.02,p.len],[p.width*.42,.073,.13,.02,p.len]];
      for(const [x,y,w,h,d] of rows){local.position.set(x,y,0);local.scale.set(w,h,d);local.updateMatrix();result.push(new THREE.Matrix4().multiplyMatrices(root.matrix,local.matrix));}
    }return result;
  },[pieces,variant]);
  const ref=useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(()=>{if(ref.current){transforms.forEach((m,i)=>ref.current!.setMatrixAt(i,m));ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere();}},[transforms]);
  return <instancedMesh ref={ref} args={[undefined,undefined,transforms.length]} receiveShadow><boxGeometry args={[1,1,1]}/><meshStandardMaterial color={materialColor} map={texture} roughness={.88}/></instancedMesh>;
}

function RoadNetwork({
  asphaltTex,
  dirtTex,
}: {
  asphaltTex: THREE.CanvasTexture;
  dirtTex: THREE.CanvasTexture;
}) {
  const pieces = useMemo(() => {
    const out: {
      x: number;
      y: number;
      z: number;
      len: number;
      width: number;
      rotY: number;
      pitch: number;
      kind: 'asphalt' | 'dirt';
    }[] = [];

    for (const seg of ROAD_SEGMENTS) {
      const dx = seg.bx - seg.ax;
      const dz = seg.bz - seg.az;
      const totalLen = Math.hypot(dx, dz);
      const rotY = Math.atan2(dx, dz);
      const subCount = Math.max(2, Math.ceil(totalLen / 10));
      const subLen = totalLen / subCount + 0.9;

      for (let s = 0; s < subCount; s++) {
        const t0 = s / subCount;
        const t1 = (s + 1) / subCount;
        const tm = (t0 + t1) * 0.5;
        const x0 = THREE.MathUtils.lerp(seg.ax, seg.bx, t0);
        const z0 = THREE.MathUtils.lerp(seg.az, seg.bz, t0);
        const x1 = THREE.MathUtils.lerp(seg.ax, seg.bx, t1);
        const z1 = THREE.MathUtils.lerp(seg.az, seg.bz, t1);
        const xm = THREE.MathUtils.lerp(seg.ax, seg.bx, tm);
        const zm = THREE.MathUtils.lerp(seg.az, seg.bz, tm);

        const y0 = Math.max(0.45, getGroundSurfaceHeight(x0, z0));
        const y1 = Math.max(0.45, getGroundSurfaceHeight(x1, z1));
        const ym = Math.max(0.45, getGroundSurfaceHeight(xm, zm));
        const pitch = -Math.atan2(y1 - y0, totalLen / subCount);

        out.push({
          x: xm,
          y: ym + 0.07,
          z: zm,
          len: subLen,
          width: seg.width,
          rotY,
          pitch,
          kind: seg.kind,
        });
      }
    }
    return out;
  }, []);

  return (
    <group>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='asphalt')} materialColor="#696e77" texture={asphaltTex} variant="surface"/>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='dirt')} materialColor="#e0b67e" texture={dirtTex} variant="surface"/>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='asphalt')} materialColor="#d8c4a3" variant="curb"/>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='asphalt')} materialColor="#fff9e8" variant="edge"/>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='asphalt')} materialColor="#ffd43b" variant="center"/>
      <RoadBatch pieces={pieces.filter(p=>p.kind==='dirt')} materialColor="#8b5e34" variant="curb"/>

      {/* Banana Bay City Central Market Plaza (-18, 42) */}
      <group position={[-18, getTerrainHeight(-18, 42) + 0.08, 42]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[12.5, 13.0, 0.14, 28]} />
          <meshStandardMaterial color="#E6CBA0" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[6.4, 7.6, 28]} />
          <meshStandardMaterial color="#F45B48" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.6, 20]} />
          <meshStandardMaterial color="#FFD43B" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
}

function TropicalTree({
  tree,
  castShadow,
}: {
  tree: TreeDef;
  castShadow: boolean;
}) {
  const y = Math.max(0.1, getTerrainHeight(tree.x, tree.z));

  if (tree.kind === 'banana') {
    return (
      <RigidBody type="fixed" position={[tree.x, y, tree.z]} colliders={false}>
        <CylinderCollider
          args={[1.4 * tree.scale, 0.36 * tree.scale]}
          position={[0, 1.4 * tree.scale, 0]}
        />
        <group scale={tree.scale} rotation={[tree.lean, tree.rotY, 0]}>
          <mesh position={[0, 1.35, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.24, 0.38, 2.7, 8]} />
            <meshStandardMaterial color="#789F45" roughness={0.85} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <group
              key={i}
              position={[0, 2.65, 0]}
              rotation={[0, (i * Math.PI) / 3, 0]}>
              <mesh
                position={[0, 0.1, 1.05]}
                rotation={[0.45, 0, 0]}
                castShadow={castShadow}>
                <boxGeometry args={[0.74, 0.08, 2.15]} />
                <meshStandardMaterial color="#65BC68" roughness={0.75} />
              </mesh>
            </group>
          ))}
          {[0, 2.1, 4.2].map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.44, 2.15, Math.sin(ang) * 0.44]}
              castShadow={castShadow}>
              <capsuleGeometry args={[0.17, 0.34, 4, 8]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </RigidBody>
    );
  }

  if (tree.kind === 'jungle') {
    return (
      <RigidBody type="fixed" position={[tree.x, y, tree.z]} colliders={false}>
        <CylinderCollider
          args={[2.2 * tree.scale, 0.48 * tree.scale]}
          position={[0, 2.2 * tree.scale, 0]}
        />
        <group scale={tree.scale} rotation={[0, tree.rotY, 0]}>
          <mesh position={[0, 1.9, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.32, 0.54, 3.8, 8]} />
            <meshStandardMaterial color="#6E4B2F" roughness={0.92} />
          </mesh>
          {/* Layered Broadleaf Canopy */}
          <mesh position={[0, 4.2, 0]} castShadow={castShadow}>
            <dodecahedronGeometry args={[2.1, 0]} />
            <meshStandardMaterial
              color="#3C9A46"
              roughness={0.82}
              flatShading
            />
          </mesh>
          <mesh position={[1.1, 3.7, 0.8]} castShadow={castShadow}>
            <dodecahedronGeometry args={[1.35, 0]} />
            <meshStandardMaterial
              color="#55B85B"
              roughness={0.82}
              flatShading
            />
          </mesh>
          <mesh position={[-1.0, 3.8, -0.7]} castShadow={castShadow}>
            <dodecahedronGeometry args={[1.4, 0]} />
            <meshStandardMaterial
              color="#4CA952"
              roughness={0.82}
              flatShading
            />
          </mesh>
        </group>
      </RigidBody>
    );
  }

  return (
    <RigidBody type="fixed" position={[tree.x, y, tree.z]} colliders={false}>
      <CylinderCollider
        args={[2.2 * tree.scale, 0.36 * tree.scale]}
        position={[0, 2.2 * tree.scale, 0]}
      />
      <group scale={tree.scale} rotation={[0, tree.rotY, 0]}>
        <mesh
          position={[0, 1.1, 0]}
          rotation={[tree.lean * 0.5, 0, 0]}
          castShadow={castShadow}>
          <cylinderGeometry args={[0.26, 0.4, 2.3, 8]} />
          <meshStandardMaterial color="#9A6B42" roughness={0.9} />
        </mesh>
        <mesh
          position={[0, 3.0, 0.25]}
          rotation={[tree.lean, 0, 0]}
          castShadow={castShadow}>
          <cylinderGeometry args={[0.19, 0.26, 2.2, 8]} />
          <meshStandardMaterial color="#A8784E" roughness={0.9} />
        </mesh>
        <group position={[0, 4.15, 0.42]}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI * 2) / 7, 0]}>
              <mesh
                position={[0, -0.05, 1.3]}
                rotation={[0.52, 0, 0]}
                castShadow={castShadow}>
                <boxGeometry args={[0.6, 0.08, 2.6]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#50B85A' : '#65BC68'}
                  roughness={0.75}
                />
              </mesh>
            </group>
          ))}
          <mesh position={[0.2, -0.25, 0.1]}>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshStandardMaterial color="#5D4037" roughness={0.8} />
          </mesh>
          <mesh position={[-0.2, -0.28, -0.1]}>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshStandardMaterial color="#5D4037" roughness={0.8} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}

function TropicalBuilding({
  b,
  castShadow,
}: {
  b: BuildingDef;
  castShadow: boolean;
}) {
  const y = getTerrainHeight(b.x, b.z);
  const trim = b.trimColor ?? '#FFF9E8';
  const wallTexture=useMemo(()=>createProceduralTexture((ctx,w,h)=>{
    ctx.fillStyle='#f1eee5';ctx.fillRect(0,0,w,h);
    let seed=17;for(let i=0;i<3600;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%w;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%h;ctx.fillStyle=i%2?'#ffffff25':'#41382e16';ctx.fillRect(x,y,2+i%3,2);}
    ctx.strokeStyle='#78695528';ctx.lineWidth=1;for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  },128,2),[]);
  React.useEffect(()=>()=>wallTexture.dispose(),[wallTexture]);

  return (
    <RigidBody
      type="fixed"
      position={[b.x, y, b.z]}
      rotation={[0, b.rotY, 0]}
      colliders={false}>
      <CuboidCollider
        args={[b.w * 0.5, b.h * 0.5, b.d * 0.5]}
        position={[0, b.h * 0.5, 0]}
      />
      {/* Stone/Timber Foundation Plinth */}
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <boxGeometry args={[b.w + 0.3, 0.6, b.d + 0.3]} />
        <meshStandardMaterial color="#7C5233" roughness={0.88} />
      </mesh>
      {/* Main Building Body */}
      <mesh
        position={[0, b.h * 0.5, 0]}
        castShadow={castShadow}
        receiveShadow>
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshStandardMaterial color={b.wallColor} map={wallTexture} roughness={0.78} />
      </mesh>

      {/* Mid-wall & Top Trim Cornices for Stylized Depth */}
      <mesh position={[0, b.h - 0.18, 0]}>
        <boxGeometry args={[b.w + 0.24, 0.28, b.d + 0.24]} />
        <meshStandardMaterial color={trim} roughness={0.7} />
      </mesh>
      {b.h >= 5.5 && (
        <mesh position={[0, b.h * 0.52, 0]}>
          <boxGeometry args={[b.w + 0.16, 0.22, b.d + 0.16]} />
          <meshStandardMaterial color={trim} roughness={0.7} />
        </mesh>
      )}

      {/* Roof Styles */}
      {b.style === 'stall' ? (
        <group position={[0, b.h, 0]}>
          <mesh position={[0, 0.22, 0]} castShadow={castShadow}>
            <boxGeometry args={[b.w + 0.8, 0.42, b.d + 0.8]} />
            <meshStandardMaterial color={b.roofColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <boxGeometry args={[b.w * 0.38, 0.16, b.d + 0.84]} />
            <meshStandardMaterial color="#FFF9E8" roughness={0.65} />
          </mesh>
        </group>
      ) : b.style === 'warehouse' ? (
        <group position={[0, b.h, 0]}>
          <mesh position={[0, 0.6, 0]} castShadow={castShadow}>
            <boxGeometry args={[b.w + 0.5, 1.2, b.d + 0.5]} />
            <meshStandardMaterial color={b.roofColor} roughness={0.6} />
          </mesh>
          <mesh position={[b.w * 0.25, 1.45, 0]}>
            <boxGeometry args={[1.6, 0.7, 1.6]} />
            <meshStandardMaterial color="#363C45" roughness={0.7} />
          </mesh>
        </group>
      ) : (
        <group position={[0, b.h, 0]}>
          <mesh
            position={[0, 1.05, 0]}
            rotation={[0, Math.PI / 4, 0]}
            castShadow={castShadow}>
            <coneGeometry args={[Math.max(b.w, b.d) * 0.78, 2.2, 4]} />
            <meshStandardMaterial color={b.roofColor} roughness={0.68} />
          </mesh>
        </group>
      )}

      {/* Framed Door & Multi-Pane Windows on Front (-Z) */}
      <mesh position={[0, 1.25, -b.d * 0.5 - 0.04]}>
        <boxGeometry args={[1.3, 2.1, 0.12]} />
        <meshStandardMaterial color="#5D3A21" roughness={0.8} />
      </mesh>
      {[-b.w * 0.3, b.w * 0.3].map((wx, wi) => (
        <group key={wi}>
          <mesh position={[wx, b.h * 0.35, -b.d * 0.5 - 0.05]}>
            <boxGeometry args={[1.05, 1.05, 0.1]} />
            <meshStandardMaterial color="#53C7EC" roughness={0.22} />
          </mesh>
          <mesh position={[wx, b.h * 0.35, -b.d * 0.5 - 0.03]}>
            <boxGeometry args={[1.25, 1.25, 0.06]} />
            <meshStandardMaterial color={trim} roughness={0.7} />
          </mesh>
          {b.h >= 5.5 && (
            <group>
              <mesh position={[wx, b.h * 0.72, -b.d * 0.5 - 0.05]}>
                <boxGeometry args={[1.05, 1.05, 0.1]} />
                <meshStandardMaterial color="#53C7EC" roughness={0.22} />
              </mesh>
              <mesh position={[wx, b.h * 0.72, -b.d * 0.5 - 0.03]}>
                <boxGeometry args={[1.25, 1.25, 0.06]} />
                <meshStandardMaterial color={trim} roughness={0.7} />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {/* Side windows, sill and foundation detail */}
      {[-1,1].map(side=><group key={side} position={[side*(b.w*.5+.045),b.h*.56,0]} rotation={[0,side*Math.PI/2,0]}>
        {[-b.d*.23,b.d*.23].map(z=><group key={z} position={[z,0,0]}>
          <mesh><boxGeometry args={[1.55,1.5,.12]}/><meshStandardMaterial color={trim}/></mesh>
          <mesh position={[0,0,.07]}><boxGeometry args={[1.26,1.2,.04]}/><meshStandardMaterial color="#426b84" roughness={.25} metalness={.15}/></mesh>
          <mesh position={[0,-.76,.15]}><boxGeometry args={[1.68,.13,.35]}/><meshStandardMaterial color={trim}/></mesh>
          <mesh position={[0,0,.11]}><boxGeometry args={[.07,1.2,.05]}/><meshStandardMaterial color={trim}/></mesh>
        </group>)}
      </group>)}
      {/* Striped shop awnings and planter boxes */}
      {b.style==='city_shop' && <group position={[0,2.65,-b.d*.5-.68]} rotation={[.28,0,0]}>{Array.from({length:7},(_,i)=><mesh key={i} position={[(i-3)*b.w*.12,0,0]}><boxGeometry args={[b.w*.12,.18,1.38]}/><meshStandardMaterial color={i%2?trim:b.roofColor} roughness={.8}/></mesh>)}</group>}
      {/* Front Awning */}
      <mesh
        position={[0, 2.55, -b.d * 0.5 - 0.65]}
        rotation={[0.28, 0, 0]}
        castShadow={castShadow}>
        <boxGeometry args={[b.w * 0.85, 0.16, 1.25]} />
        <meshStandardMaterial color={b.roofColor} roughness={0.68} />
      </mesh>
    </RigidBody>
  );
}

const LAMP_POSITIONS: readonly [number, number][] = [
  [-44, 62],
  [-12, 62],
  [10, 62],
  [-44, 46],
  [-12, 46],
  [10, 46],
  [-64, 16],
  [-64, -14],
];

const JUNGLE_SHRUBS: readonly [number, number, number][] = [
  [-20, -6, 1.2],
  [-8, -12, 1.0],
  [8, -8, 1.3],
  [22, 6, 1.1],
  [-32, 12, 1.1],
  [28, -22, 1.2],
  [44, 28, 1.3],
  [74, 34, 1.2],
  [-52, -32, 1.1],
  [4, -36, 1.3],
];

function ScenicInstances({high}:{high:boolean}) {
  const data=useMemo(()=>{
    let seed=84721;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const plants: {x:number;y:number;z:number;s:number;rot:number;color:string}[]=[];
    const trees: typeof plants=[];
    const max=high?1150:450;
    for(let i=0;i<max*8&&plants.length<max;i++){
      const x=(random()-.5)*630,z=(random()-.5)*630;
      const y=getTerrainHeight(x,z);const road=getNearestRoadInfo(x,z);
      if(y<.17||road.dist<road.halfWidth+2.8||BUILDINGS.some(b=>Math.hypot(b.x-x,b.z-z)<Math.max(b.w,b.d)*.7+2))continue;
      if(TREES.some(t=>Math.hypot(t.x-x,t.z-z)<3))continue;
      const plant={x,y,z,s:.45+random()*1.1,rot:random()*Math.PI*2,color:['#327c46','#5da34b','#81b85d','#3a9a62','#d5b64e'][Math.floor(random()*5)]};plants.push(plant);
      if(trees.length<(high?280:100)&&random()<.36&&road.dist>road.halfWidth+6)trees.push({...plant,s:1.2+random()*1.5});
    }
    return {plants,trees};
  },[high]);
  const bush=useRef<THREE.InstancedMesh>(null),trunk=useRef<THREE.InstancedMesh>(null),crown=useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(()=>{
    const dummy=new THREE.Object3D();
    function fill(ref:THREE.InstancedMesh|null,arr:typeof data.plants,mode:number){if(!ref)return;
      arr.forEach((p,i)=>{dummy.rotation.set(0,p.rot,0);dummy.position.set(p.x,p.y+p.s*(mode===0?.35:mode===1?1.2:2.9),p.z);dummy.scale.set(p.s*(mode===1?.18:1),p.s*(mode===0?.5:mode===1?2.4:1.5),p.s*(mode===1?.18:1));dummy.updateMatrix();ref.setMatrixAt(i,dummy.matrix);ref.setColorAt(i,new THREE.Color(mode===1?'#896344':p.color));});ref.instanceMatrix.needsUpdate=true;if(ref.instanceColor)ref.instanceColor.needsUpdate=true;ref.computeBoundingSphere();}
    fill(bush.current,data.plants,0);fill(trunk.current,data.trees,1);fill(crown.current,data.trees,2);
  },[data]);
  return <group><instancedMesh ref={bush} args={[undefined,undefined,data.plants.length]} receiveShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.9} flatShading/></instancedMesh>
  <instancedMesh ref={trunk} args={[undefined,undefined,data.trees.length]}><cylinderGeometry args={[.6,1,1,7]}/><meshStandardMaterial roughness={.95}/></instancedMesh>
  <instancedMesh ref={crown} args={[undefined,undefined,data.trees.length]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.9} flatShading/></instancedMesh></group>;
}


// Distinct skyline silhouettes and animated landmarks identify the new destinations.
function IslandLandmarks({high}:{high:boolean}){
  const rotor=useRef<THREE.Group>(null),beacon=useRef<THREE.Group>(null),crane=useRef<THREE.Group>(null);
  useFrame(({clock})=>{const t=clock.getElapsedTime();if(rotor.current)rotor.current.rotation.z=t*.8;if(beacon.current)beacon.current.rotation.y=t*1.4;if(crane.current)crane.current.rotation.y=Math.sin(t*.35)*.22;});
  return <group>
    <group position={[12+39,getTerrainHeight(51,238),238]}>
      <mesh position={[0,5,0]} castShadow={high}><cylinderGeometry args={[1.8,3,10,18]}/><meshStandardMaterial color="#fff3dc" roughness={.85}/></mesh>
      {[2,6].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[2.6-y*.1,2.8-y*.1,1.7,18]}/><meshStandardMaterial color="#eb6753"/></mesh>)}
      <mesh position={[0,10.6,0]}><cylinderGeometry args={[2.2,2.2,.75,18]}/><meshStandardMaterial color="#334754"/></mesh>
      <mesh position={[0,11.6,0]}><cylinderGeometry args={[1.45,1.45,1.6,12]}/><meshStandardMaterial color="#ffe3a0" emissive="#ffc36e" emissiveIntensity={.65}/></mesh>
      <mesh position={[0,13.15,0]}><coneGeometry args={[2.1,1.8,18]}/><meshStandardMaterial color="#d75348"/></mesh>
      <group ref={beacon} position={[0,11.6,0]}><mesh position={[0,0,1.4]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.68,.68,.1,16]}/><meshStandardMaterial color="#fff6ca" emissive="#ffeab0" emissiveIntensity={1.6}/></mesh></group>
    </group>
    <group position={[40,getTerrainHeight(40,-238),-238]}>
      <mesh position={[0,4,0]} castShadow={high}><cylinderGeometry args={[1.4,2.2,8,12]}/><meshStandardMaterial color="#f5e9cb"/></mesh>
      <mesh position={[0,8.5,0]}><coneGeometry args={[2,1.8,12]}/><meshStandardMaterial color="#537f9b"/></mesh>
      <group ref={rotor} position={[0,7.6,1.5]}>{[0,1,2,3].map(i=><group key={i} rotation={[0,0,i*Math.PI/2]}><mesh position={[0,2.4,0]}><boxGeometry args={[.3,4.8,.24]}/><meshStandardMaterial color="#68533e"/></mesh><mesh position={[.52,3.1,0]}><boxGeometry args={[1,2.9,.15]}/><meshStandardMaterial color="#fff6e7"/></mesh></group>)}<mesh><sphereGeometry args={[.52,12,8]}/><meshStandardMaterial color="#d9a053"/></mesh></group>
    </group>
    <group position={[-232,getTerrainHeight(-232,20),20]}>
      <mesh position={[0,.5,0]}><boxGeometry args={[5,1,5]}/><meshStandardMaterial color="#3c5965"/></mesh>
      <mesh position={[0,5.5,0]} castShadow={high}><boxGeometry args={[1.5,10,1.5]}/><meshStandardMaterial color="#e5aa32"/></mesh>
      <group ref={crane} position={[0,10.5,0]}><mesh position={[3,0,0]}><boxGeometry args={[13,1.1,1.2]}/><meshStandardMaterial color="#e5aa32"/></mesh><mesh position={[-3,0,0]}><boxGeometry args={[3,1.8,1.6]}/><meshStandardMaterial color="#3c5965"/></mesh><mesh position={[8,-3,0]}><cylinderGeometry args={[.05,.05,6,6]}/><meshStandardMaterial color="#38434c"/></mesh><mesh position={[8,-6.1,0]}><boxGeometry args={[2.1,1.3,1.8]}/><meshStandardMaterial color="#a85b47"/></mesh></group>
      {[-1,1].map(d=><mesh key={d} position={[d*3,1,3]}><boxGeometry args={[2.6,2,4.2]}/><meshStandardMaterial color={d===1?"#d47556":"#4d9b9e"}/></mesh>)}
    </group>
  </group>
}
function ArchipelagoStreetProps({high}:{high:boolean}){
  const points=useMemo(()=>{const p:{x:number;z:number;y:number}[]=[];for(const [cx,cz] of [[-232,-20],[0,-238],[12,238]])for(const ox of [-21,21])for(const oz of [-17,0,17]){const x=cx+ox,z=cz+oz;if(getNearestRoadInfo(x,z).dist<4)continue;if(BUILDINGS.some(b=>Math.hypot(b.x-x,b.z-z)<5))continue;p.push({x,z,y:getTerrainHeight(x,z)});}return p;},[]);
  const poles=useRef<THREE.InstancedMesh>(null),lights=useRef<THREE.InstancedMesh>(null),bins=useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(()=>{const d=new THREE.Object3D();for(let i=0;i<points.length;i++){const p=points[i];for(const [ref,dx,y,scale] of [[poles,0,1.65,[.14,3.3,.14]],[lights,0,3.37,[.5,.25,.5]],[bins,1.3,.45,[.5,.9,.5]]] as const){d.position.set(p.x+dx,p.y+y,p.z);d.scale.set(...scale);d.updateMatrix();ref.current?.setMatrixAt(i,d.matrix);}}for(const ref of [poles,lights,bins])if(ref.current){ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere();}},[points]);
  return <group><instancedMesh ref={poles} args={[undefined,undefined,points.length]} castShadow={high}><boxGeometry/><meshStandardMaterial color="#465764"/></instancedMesh><instancedMesh ref={lights} args={[undefined,undefined,points.length]}><boxGeometry/><meshStandardMaterial color="#fff2c8" emissive="#ffdf98" emissiveIntensity={.25}/></instancedMesh><instancedMesh ref={bins} args={[undefined,undefined,points.length]}><boxGeometry/><meshStandardMaterial color="#4a8b75" roughness={.8}/></instancedMesh></group>
}

export function BananaBayWorld({
  playerColor,
  playerSlotIndex = 0,
  driverColors,
  castShadow = true,
}: {
  playerColor: string;
  playerSlotIndex?: number;
  driverColors: readonly string[];
  castShadow?: boolean;
}) {
  const beaconRefs = useRef<(THREE.Mesh | null)[]>([]);

  const {grassTex, woodTex, asphaltTex, dirtTex, terrainGeo} = useMemo(() => {
    const gTex = createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#5EB954';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          const x = (i * 73) % w;
          const y = (i * 137) % h;
          ctx.fillStyle =
            i % 4 === 0
              ? '#73CD60'
              : i % 4 === 1
                ? '#4AA142'
                : i % 4 === 2
                  ? '#82D96E'
                  : '#54AD4A';
          ctx.fillRect(x, y, 5, 3);
        }
      },
      256,
      62,
    );

    const wTex = createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#B87A44';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#7A4C25';
        ctx.lineWidth = 4;
        for (let y = 0; y < h; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      },
      256,
      2,
    );

    const aTex = createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#383F4A';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4500; i++) {
          const x = (i * 53) % w;
          const y = (i * 97) % h;
          ctx.fillStyle = i % 3 === 0 ? '#454D59' : '#2D333C';
          ctx.fillRect(x, y, 3, 3);
        }
      },
      256,
      5,
    );

    const dTex = createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#BA834E';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4500; i++) {
          const x = (i * 41) % w;
          const y = (i * 89) % h;
          ctx.fillStyle = i % 2 === 0 ? '#CA945D' : '#9E6B3B';
          ctx.fillRect(x, y, 4, 3);
        }
      },
      256,
      5,
    );

    // High-detail Sculpted 3D Island Terrain (300x300 units, 120x120 grid)
    const size = ISLAND_HALF_EXTENT*2;
    const segs = 264;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color('#65BC68');
    const cJungle = new THREE.Color('#479B4C');
    const cHill = new THREE.Color('#77C65E');
    const cCliff = new THREE.Color('#9A8B7A');
    const cSand = new THREE.Color('#F4D58D');
    const cDeep = new THREE.Color('#C7A35D');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);

      const radial = Math.min(Math.hypot(vx, vz) / getIslandShoreRadius(vx, vz), ...OUTER_ISLANDS.map(i=>Math.hypot(vx-i.x,vz-i.z)/i.r));
      if (vy < -0.25) {
        tmp.copy(cDeep);
      } else if (radial > 0.77 || vy < 0.36) {
        tmp.copy(cSand);
      } else if (vy > 4.6) {
        // Overlook ridge blend
        tmp.lerpColors(cHill, cCliff, Math.min(1, (vy - 4.6) / 3.2));
      } else if (Math.hypot(vx, vz) < 38) {
        tmp.copy(cJungle);
      } else if (vy > 1.3) {
        tmp.copy(cHill);
      } else {
        tmp.copy(cGrass);
      }
      const micro = 0.94 + 0.045*Math.sin(vx*.36)*Math.cos(vz*.4) + 0.035*Math.sin(vx*.71+vz*.23);
      tmp.multiplyScalar(micro);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    return {
      grassTex: gTex,
      woodTex: wTex,
      asphaltTex: aTex,
      dirtTex: dTex,
      terrainGeo: geo,
    };
  }, []);

  useFrame(({clock}) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < beaconRefs.current.length; i++) {
      const m = beaconRefs.current[i];
      if (m) m.rotation.y = t * 1.2 + i;
    }
  });

  return (
    <group>
      <HazeWall radius={760} height={120} color="#76DCFA" />
      <FluffyClouds />

      {/* Solid Safety Under-Ground Collider */}
      <RigidBody type="fixed" friction={0.2}>
        <CuboidCollider position={[0, -3.5, 0]} args={[ISLAND_HALF_EXTENT, 1.5, ISLAND_HALF_EXTENT]} />
      </RigidBody>

      {/* Outer Island World Boundaries */}
      <RigidBody type="fixed">
        <CuboidCollider position={[0, 6, -ISLAND_HALF_EXTENT]} args={[ISLAND_HALF_EXTENT, 12, 2]} />
        <CuboidCollider position={[0, 6, ISLAND_HALF_EXTENT]} args={[ISLAND_HALF_EXTENT, 12, 2]} />
        <CuboidCollider position={[-ISLAND_HALF_EXTENT, 6, 0]} args={[2, 12, ISLAND_HALF_EXTENT]} />
        <CuboidCollider position={[ISLAND_HALF_EXTENT, 6, 0]} args={[2, 12, ISLAND_HALF_EXTENT]} />
      </RigidBody>

      {/* Undulating Textured Island Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          map={grassTex}
          vertexColors
          roughness={0.88}
          metalness={0}
        />
      </mesh>

      {/* Stylized Tropical Ocean & Coastal Foam */}
      <StylizedOcean />
      <MarineLife high={castShadow}/>

      {/* Connected Multi-Region Roads & City Plaza */}
      <RoadNetwork asphaltTex={asphaltTex} dirtTex={dirtTex} />

      {/* Wooden Jungle Bridges with Timber Pilings & Railings */}
      {BRIDGES.map((b) => (
        <group
          key={b.id}
          position={[b.x, b.deckY, b.z]}
          rotation={[0, b.rotY, 0]}>
          <mesh castShadow={castShadow} receiveShadow>
            <boxGeometry args={[b.width, 0.36, b.length]} />
            <meshStandardMaterial
              map={woodTex}
              color="#C68952"
              roughness={0.85}
            />
          </mesh>
          {[-b.width * 0.47, b.width * 0.47].map((rx, ri) => (
            <group key={ri}>
              <mesh position={[rx, 0.55, 0]} castShadow={castShadow}>
                <boxGeometry args={[0.26, 0.3, b.length]} />
                <meshStandardMaterial color="#8A562C" roughness={0.85} />
              </mesh>
              {Array.from({length:Math.max(5,Math.ceil(b.length/4))},(_,i)=>-b.length*.45+i*b.length*.90/(Math.max(5,Math.ceil(b.length/4))-1)).map((pz, pi) => (
                <mesh
                  key={pi}
                  position={[rx, -0.45, pz]}
                  castShadow={castShadow}>
                  <boxGeometry args={[0.32, 2.3, 0.32]} />
                  <meshStandardMaterial color="#6D411E" roughness={0.88} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Old Harbor Wooden Docks, Pilings, Crane & Cargo */}
      {HARBOR_DOCKS.map((d) => (
        <group key={d.id} position={[d.x, 0.5, d.z]}>
          <mesh castShadow={castShadow} receiveShadow>
            <boxGeometry args={[d.w, 0.36, d.d]} />
            <meshStandardMaterial
              map={woodTex}
              color="#B87A44"
              roughness={0.85}
            />
          </mesh>
          {[-7, -2, 3, 7.5].map((px, pi) => (
            <React.Fragment key={pi}>
              <mesh position={[px, -0.7, -d.d * 0.45]} castShadow={castShadow}>
                <cylinderGeometry args={[0.24, 0.28, 2.4, 8]} />
                <meshStandardMaterial color="#5D3A21" roughness={0.9} />
              </mesh>
              <mesh position={[px, -0.7, d.d * 0.45]} castShadow={castShadow}>
                <cylinderGeometry args={[0.24, 0.28, 2.4, 8]} />
                <meshStandardMaterial color="#5D3A21" roughness={0.9} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      ))}
      <HarborBoats castShadow={castShadow} />

      {/* Harbor Crane Landmark */}
      <group
        position={[-76, getTerrainHeight(-76, -8), -8]}
        rotation={[0, 0.4, 0]}>
        <mesh position={[0, 3.2, 0]} castShadow={castShadow}>
          <boxGeometry args={[1.4, 6.4, 1.4]} />
          <meshStandardMaterial color="#F45B48" roughness={0.6} />
        </mesh>
        <mesh
          position={[-3.2, 6.8, 0]}
          rotation={[0, 0, 0.28]}
          castShadow={castShadow}>
          <boxGeometry args={[8.5, 0.85, 0.85]} />
          <meshStandardMaterial color="#FFD43B" roughness={0.5} />
        </mesh>
      </group>

      {/* City Street Lamps */}
      {LAMP_POSITIONS.map(([lx, lz], idx) => {
        const ly = getTerrainHeight(lx, lz);
        return (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh position={[0, 2.3, 0]} castShadow={castShadow}>
              <cylinderGeometry args={[0.1, 0.15, 4.6, 6]} />
              <meshStandardMaterial color="#20252B" roughness={0.6} />
            </mesh>
            <mesh position={[0, 4.65, 0]}>
              <sphereGeometry args={[0.28, 8, 8]} />
              <meshStandardMaterial
                color="#FFF9E8"
                emissive="#FFD43B"
                emissiveIntensity={0.85}
              />
            </mesh>
          </group>
        );
      })}

      {/* Plantation Wooden Fences */}
      {[
        [44, -37],
        [56, -37],
        [68, -37],
        [44, -17],
        [56, -17],
        [68, -17],
      ].map(([fx, fz], fi) => {
        const fy = getTerrainHeight(fx, fz);
        return (
          <group key={fi} position={[fx, fy, fz]}>
            <mesh position={[0, 0.55, 0]} castShadow={castShadow}>
              <boxGeometry args={[6.8, 0.14, 0.14]} />
              <meshStandardMaterial color="#9A6B42" roughness={0.88} />
            </mesh>
            <mesh position={[-3.1, 0.45, 0]} castShadow={castShadow}>
              <boxGeometry args={[0.2, 0.9, 0.2]} />
              <meshStandardMaterial color="#7C4D27" roughness={0.88} />
            </mesh>
            <mesh position={[3.1, 0.45, 0]} castShadow={castShadow}>
              <boxGeometry args={[0.2, 0.9, 0.2]} />
              <meshStandardMaterial color="#7C4D27" roughness={0.88} />
            </mesh>
          </group>
        );
      })}

      {/* Scenic Overlook Lookout Guardrail */}
      <group
        position={[72, getTerrainHeight(72, 56), 56]}
        rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.65, 0]} castShadow={castShadow}>
          <boxGeometry args={[9.0, 0.18, 0.22]} />
          <meshStandardMaterial color="#8A562C" roughness={0.85} />
        </mesh>
        {[-4, 0, 4].map((px, pi) => (
          <mesh key={pi} position={[px, 0.45, 0]}>
            <boxGeometry args={[0.26, 0.9, 0.26]} />
            <meshStandardMaterial color="#6D411E" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Wooden Jump Ramps */}
      {RAMPS.map((r) => {
        const y = getTerrainHeight(r.x, r.z);
        const slopeAngle = Math.atan2(r.height, r.length);
        const hyp = Math.hypot(r.length, r.height);
        return (
          <group
            key={r.id}
            position={[r.x, y, r.z]}
            rotation={[0, r.rotY, 0]}>
            <mesh
              position={[0, r.height * 0.5, 0]}
              rotation={[slopeAngle, 0, 0]}
              castShadow={castShadow}
              receiveShadow>
              <boxGeometry args={[r.width, 0.28, hyp]} />
              <meshStandardMaterial
                map={woodTex}
                color="#D89448"
                roughness={0.75}
              />
            </mesh>
            <mesh
              position={[0, r.height * 0.52 + 0.15, 0]}
              rotation={[slopeAngle, 0, 0]}>
              <boxGeometry args={[r.width * 0.55, 0.04, hyp * 0.75]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.5} />
            </mesh>
            <mesh position={[0, r.height * 0.45, -r.length * 0.45]}>
              <boxGeometry args={[r.width * 0.92, r.height * 0.9, 0.5]} />
              <meshStandardMaterial color="#7C4D27" roughness={0.85} />
            </mesh>
          </group>
        );
      })}

      {/* Boost Pads */}
      {BOOST_PADS.map((bp) => {
        const y = getTerrainHeight(bp.x, bp.z) + 0.14;
        return (
          <group
            key={bp.id}
            position={[bp.x, y, bp.z]}
            rotation={[0, bp.rotY, 0]}>
            <mesh>
              <boxGeometry args={[bp.width, 0.08, bp.length]} />
              <meshStandardMaterial color="#20252B" roughness={0.4} />
            </mesh>
            {[-1.6, 0, 1.6].map((cz, ci) => (
              <mesh key={ci} position={[0, 0.06, cz]}>
                <boxGeometry args={[bp.width * 0.72, 0.04, 0.85]} />
                <meshStandardMaterial
                  color="#53C7EC"
                  emissive="#53C7EC"
                  emissiveIntensity={0.85}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Muddy Jungle Shortcuts */}
      {MUD_ZONES.map((m) => {
        const y = getTerrainHeight(m.x, m.z) + 0.06;
        return (
          <mesh
            key={m.id}
            position={[m.x, y, m.z]}
            scale={[m.rx, 0.08, m.rz]}
            receiveShadow>
            <cylinderGeometry args={[1, 1, 1, 18]} />
            <meshStandardMaterial color="#6D4C2F" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Slippery Banana Peel Hazards */}
      {PEEL_SPOTS.map((p) => {
        const y = getTerrainHeight(p.x, p.z) + 0.16;
        return (
          <group key={p.id} position={[p.x, y, p.z]}>
            {[0, 1, 2, 3].map((pi) => (
              <mesh
                key={pi}
                position={[
                  Math.cos((pi * Math.PI) / 2) * 0.38,
                  0.06,
                  Math.sin((pi * Math.PI) / 2) * 0.38,
                ]}
                rotation={[0.45, (pi * Math.PI) / 2, 0]}>
                <capsuleGeometry args={[0.1, 0.42, 4, 6]} />
                <meshStandardMaterial color="#FFD43B" roughness={0.45} />
              </mesh>
            ))}
            <mesh position={[0, 0.18, 0]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.45} />
            </mesh>
          </group>
        );
      })}

      {/* Four Delivery Bases across City, Plantation, Harbor & Overlook */}
      {PLAYER_BASE_SLOTS.map((slot, idx) => {
        const baseColor =
          idx === playerSlotIndex
            ? playerColor
            : driverColors[idx] ?? slot.defaultColor;
        const y = getTerrainHeight(slot.x, slot.z) + 0.14;
        const isPlayer = idx === playerSlotIndex;
        return (
          <group
            key={slot.slotIndex}
            position={[slot.x, y, slot.z]}
            rotation={[0, slot.rotY, 0]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[4.8, 5.1, 0.2, 22]} />
              <meshStandardMaterial color={baseColor} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[3.5, 3.5, 0.04, 18]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[2.1, 2.1, 0.04, 16]} />
              <meshStandardMaterial color={baseColor} roughness={0.55} />
            </mesh>
            {[-3.8, 3.8].map((ax, ai) => (
              <mesh key={ai} position={[ax, 2.2, 0]} castShadow={castShadow}>
                <cylinderGeometry args={[0.28, 0.34, 4.4, 10]} />
                <meshStandardMaterial color="#20252B" roughness={0.7} />
              </mesh>
            ))}
            <mesh position={[0, 4.4, 0]} castShadow={castShadow}>
              <boxGeometry args={[8.2, 0.78, 0.68]} />
              <meshStandardMaterial color={baseColor} roughness={0.45} />
            </mesh>
            <mesh
              ref={(el) => {
                beaconRefs.current[idx] = el;
              }}
              position={[0, isPlayer ? 14 : 8, 0]}>
              <cylinderGeometry
                args={[
                  isPlayer ? 0.95 : 0.45,
                  isPlayer ? 1.7 : 0.8,
                  isPlayer ? 26 : 14,
                  8,
                ]}
              />
              <meshBasicMaterial
                color={baseColor}
                transparent
                opacity={isPlayer ? 0.36 : 0.18}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Buildings across City, Harbor, Farm & Overlook */}
      {BUILDINGS.map((b) => (
        <TropicalBuilding key={b.id} b={b} castShadow={castShadow} />
      ))}

      {/* Palms, Plantation Banana Rows & Jungle Canopy Trees */}
      {TREES.map((t) => (
        <TropicalTree key={t.id} tree={t} castShadow={castShadow} />
      ))}

      <ScenicInstances high={castShadow}/>
      <IslandLandmarks high={castShadow}/><ArchipelagoStreetProps high={castShadow}/>
      {/* Jungle Shrubs & Ferns (Visual Depth) */}
      {JUNGLE_SHRUBS.map(([sx, sz, ss], si) => {
        const sy = getTerrainHeight(sx, sz);
        return (
          <group key={si} position={[sx, sy, sz]} scale={ss}>
            <mesh position={[0, 0.45, 0]} castShadow={castShadow}>
              <dodecahedronGeometry args={[0.75, 0]} />
              <meshStandardMaterial
                color={si % 2 === 0 ? '#4AA951' : '#65BC68'}
                roughness={0.85}
                flatShading
              />
            </mesh>
            <mesh position={[0.55, 0.35, 0.3]}>
              <dodecahedronGeometry args={[0.5, 0]} />
              <meshStandardMaterial
                color="#3D9444"
                roughness={0.85}
                flatShading
              />
            </mesh>
          </group>
        );
      })}

      {/* Coastal & Cliff Rocks */}
      {ROCKS.map((r) => {
        const y = getTerrainHeight(r.x, r.z);
        return (
          <RigidBody
            key={r.id}
            type="fixed"
            position={[r.x, y, r.z]}
            colliders={false}>
            <BallCollider
              args={[r.scale * 0.92]}
              position={[0, r.scale * 0.65, 0]}
            />
            <mesh
              position={[0, r.scale * 0.65, 0]}
              rotation={[0.2, r.rotY, 0]}
              scale={r.scale}
              castShadow={castShadow}
              receiveShadow>
              <dodecahedronGeometry args={[1.05, 0]} />
              <meshStandardMaterial
                color={r.color}
                roughness={0.88}
                flatShading
              />
            </mesh>
          </RigidBody>
        );
      })}

      {/* Roadside Directional & Region Signs */}
      {SIGNS.map((s) => {
        const y = getTerrainHeight(s.x, s.z);
        return (
          <group
            key={s.id}
            position={[s.x, y, s.z]}
            rotation={[0, s.rotY, 0]}>
            <mesh position={[0, 1.1, 0]} castShadow={castShadow}>
              <cylinderGeometry args={[0.09, 0.11, 2.2, 6]} />
              <meshStandardMaterial color="#7C4D27" roughness={0.85} />
            </mesh>
            <mesh position={[0, 2.0, 0]} castShadow={castShadow}>
              <boxGeometry args={[1.45, 0.88, 0.15]} />
              <meshStandardMaterial
                color={
                  s.kind === 'caution'
                    ? '#F45B48'
                    : s.kind === 'banana'
                      ? '#FFD43B'
                      : s.kind === 'overlook'
                        ? '#65BC68'
                        : '#53C7EC'
                }
                roughness={0.6}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
