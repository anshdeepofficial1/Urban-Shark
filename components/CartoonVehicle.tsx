import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {MonkeyId, VehicleId} from '../types';
import {MonkeyDriver, type MonkeyPose} from './MonkeyDriver';

export interface VehicleAnimationState {
  speed: number;
  steerAngle: number;
  roll: number;
  pitch: number;
  suspensionOffset: number;
  wheelSpin: number;
  isBoosting: boolean;
  pose: MonkeyPose;
  onWater?: boolean;
  waterline?: number;
}

export interface CartoonVehicleProps {
  vehicleId: VehicleId;
  monkeyId: MonkeyId;
  paintColor: string;
  cargoCount?: number;
  animRef?: React.MutableRefObject<VehicleAnimationState>;
  spinPreviewWheels?: boolean;
  hideDriver?: boolean;
  castShadow?: boolean;
}

/** Single 3D Banana Crate prop (used both on vehicle cargo beds and road pickups). */
export function BananaCrateModel({
  scale = 1,
  castShadow = true,
}: {
  scale?: number;
  castShadow?: boolean;
}) {
  return (
    <group scale={scale}>
      {/* Wooden crate base */}
      <mesh position={[0, 0.2, 0]} castShadow={castShadow}>
        <boxGeometry args={[0.56, 0.38, 0.56]} />
        <meshStandardMaterial color="#C88A4B" roughness={0.85} />
      </mesh>
      {/* Crate corner trim */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.6, 0.08, 0.6]} />
        <meshStandardMaterial color="#9C622B" roughness={0.85} />
      </mesh>
      {/* Curved stylized banana bunch on top */}
      <group position={[0, 0.42, 0]}>
        {[-0.1, 0, 0.1].map((bx, i) => (
          <mesh
            key={i}
            position={[bx, 0.06, 0]}
            rotation={[0.25, (i - 1) * 0.28, (i - 1) * 0.2]}
            castShadow={castShadow}>
            <capsuleGeometry args={[0.055, 0.24, 4, 8]} />
            <meshStandardMaterial color="#FFD43B" roughness={0.45} />
          </mesh>
        ))}
        {/* Banana stem tip */}
        <mesh position={[0, 0.17, -0.04]}>
          <cylinderGeometry args={[0.025, 0.035, 0.08, 6]} />
          <meshStandardMaterial color="#5D4037" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function WheelMesh({
  radius,
  width,
  rimColor,
  castShadow,
}: {
  radius: number;
  width: number;
  rimColor: string;
  castShadow: boolean;
}) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      {/* Chunky tire */}
      <mesh castShadow={castShadow}>
        <cylinderGeometry args={[radius, radius, width, 16]} />
        <meshStandardMaterial color="#20252B" roughness={0.85} />
      </mesh>
      {/* Outer sidewall bevel */}
      <mesh>
        <cylinderGeometry
          args={[radius * 0.72, radius * 0.72, width + 0.03, 12]}
        />
        <meshStandardMaterial color={rimColor} roughness={0.45} />
      </mesh>
      {/* Tire tread ribs */}
      {Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <mesh key={i} position={[Math.sin(a)*radius*.97,0,Math.cos(a)*radius*.97]} rotation={[0,a,0]}><boxGeometry args={[radius*.22,width*.85,.035]}/><meshStandardMaterial color='#343a40' roughness={.94}/></mesh>;})}
      {/* Lug hub */}
      <mesh>
        <cylinderGeometry
          args={[radius * 0.28, radius * 0.28, width + 0.06, 8]}
        />
        <meshStandardMaterial color="#FFF9E8" roughness={0.5} />
      </mesh>
    </group>
  );
}

const CARGO_OFFSETS: readonly [number, number, number][] = [
  [-0.3, 0, 0.0],
  [0.3, 0, 0.0],
  [-0.3, 0, 0.6],
  [0.3, 0, 0.6],
  [0.0, 0.42, 0.3],
];

/**
 * Handcrafted stylized 3D cartoon utility vehicle with animated wheels,
 * steering knuckles, suspension roll/pitch, cargo crates, and seated monkey driver.
 * Strictly authored facing -Z with wheel bottoms resting at Y = 0.
 */
function AmphibiousEffects({animRef,track}:{animRef?:React.MutableRefObject<VehicleAnimationState>;track:number}){
  const hull=useRef<THREE.Group>(null),wake=useRef<THREE.Group>(null);
  const rings=useRef<(THREE.Mesh|null)[]>([]);
  const props=useRef<(THREE.Group|null)[]>([]);
  useFrame(({clock},delta)=>{
    const a=animRef?.current;const active=!!a?.onWater;
    if(!hull.current||!wake.current)return;
    const blend=1-Math.exp(-delta*7);
    const next=THREE.MathUtils.lerp(hull.current.scale.y,active?1:0,blend);
    hull.current.scale.y=next;hull.current.visible=next>.015;
    const speed=Math.abs(a?.speed??0);const t=clock.getElapsedTime();
    wake.current.visible=active&&speed>.55;
    wake.current.position.y=(a?.waterline??.2)+.09;
    wake.current.rotation.y=(a?.speed??0)<0?Math.PI:0;
    for(let i=0;i<rings.current.length;i++){const mesh=rings.current[i];if(!mesh)continue;const phase=(t*.8+i/6)%1;
      mesh.position.z=1.3+phase*(2.8+speed*.22);
      mesh.scale.set((.7+phase*2.0),(.48+phase*.75),1);
      (mesh.material as THREE.MeshBasicMaterial).opacity=(1-phase)*Math.min(.68,speed*.075);
    }
    for(const p of props.current)if(p)p.rotation.z+=delta*(3+speed*2);
  });
  return <group>
    <group ref={hull} scale={[1,0,1]} visible={false}>
      {[-1,1].map((side,i)=><group key={side} position={[side*(track+.37),.25,0]}>
        <mesh rotation={[Math.PI/2,0,0]}><capsuleGeometry args={[.27,2.2,4,12]}/><meshStandardMaterial color="#f3bb3f" roughness={.55}/></mesh>
        {[-.7,.7].map(z=><mesh key={z} position={[0,0,z]}><boxGeometry args={[.55,.48,.12]}/><meshStandardMaterial color="#344353"/></mesh>)}
        <group position={[0,0,1.42]} ref={el=>{props.current[i]=el}}>
          <mesh><sphereGeometry args={[.15,8,6]}/><meshStandardMaterial color="#526571"/></mesh>
          {[0,Math.PI/2].map(rot=><mesh key={rot} rotation={[0,0,rot]}><boxGeometry args={[.62,.11,.07]}/><meshStandardMaterial color="#a7c9d2" metalness={.55} roughness={.35}/></mesh>)}
        </group>
      </group>)}
    </group>
    <group ref={wake} visible={false}>
      {Array.from({length:6},(_,i)=><mesh key={i} ref={el=>{rings.current[i]=el}} renderOrder={2} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.82,1,28,1,0,Math.PI]}/><meshBasicMaterial color="#e7ffff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide}/></mesh>)}
    </group>
  </group>
}
export function CartoonVehicle({
  vehicleId,
  monkeyId,
  paintColor,
  cargoCount = 0,
  animRef,
  spinPreviewWheels = false,
  hideDriver = false,
  castShadow = true,
}: CartoonVehicleProps) {
  const chassisRef = useRef<THREE.Group>(null);
  const flSteerRef = useRef<THREE.Group>(null);
  const frSteerRef = useRef<THREE.Group>(null);
  const flSpinRef = useRef<THREE.Group>(null);
  const frSpinRef = useRef<THREE.Group>(null);
  const rlSpinRef = useRef<THREE.Group>(null);
  const rrSpinRef = useRef<THREE.Group>(null);
  const cargoGroupRef = useRef<THREE.Group>(null);
  const exhaustRef = useRef<THREE.Mesh>(null);

  const spec = useMemo(() => {
    switch (vehicleId) {
      case 'jungle_buggy':
        return {
          wheelR: 0.48,
          wheelW: 0.38,
          frontZ: -1.05,
          rearZ: 1.05,
          trackX: 0.98,
          seatPos: [0, 0.56, -0.15] as [number, number, number],
          cargoPos: [0, 0.78, 0.82] as [number, number, number],
          threeWheeler: false,
        };
      case 'turbo_tuk':
        return {
          wheelR: 0.38,
          wheelW: 0.3,
          frontZ: -1.15,
          rearZ: 0.95,
          trackX: 0.86,
          seatPos: [0, 0.52, -0.32] as [number, number, number],
          cargoPos: [0, 0.72, 0.78] as [number, number, number],
          threeWheeler: true,
        };
      case 'coconut_cruiser':
        return {
          wheelR: 0.42,
          wheelW: 0.34,
          frontZ: -1.05,
          rearZ: 1.0,
          trackX: 0.94,
          seatPos: [0, 0.54, -0.25] as [number, number, number],
          cargoPos: [0, 0.74, 0.78] as [number, number, number],
          threeWheeler: false,
        };
      case 'postal_rocket': return {wheelR:0.36,wheelW:0.33,frontZ:-1.08,rearZ:1.05,trackX:0.9,seatPos:[0,0.55,-.34] as [number,number,number],cargoPos:[0,0.78,.8] as [number,number,number],threeWheeler:false};
      case 'mango_monster': return {wheelR:0.64,wheelW:0.48,frontZ:-1.08,rearZ:1.05,trackX:1.1,seatPos:[0,0.85,-.34] as [number,number,number],cargoPos:[0,1.02,.8] as [number,number,number],threeWheeler:false};
      case 'island_mini': return {wheelR:0.34,wheelW:0.33,frontZ:-1.08,rearZ:1.05,trackX:0.78,seatPos:[0,0.55,-.34] as [number,number,number],cargoPos:[0,0.78,.8] as [number,number,number],threeWheeler:false};
      case 'harbor_hauler': return {wheelR:0.49,wheelW:0.33,frontZ:-1.08,rearZ:1.05,trackX:1.02,seatPos:[0,0.55,-.34] as [number,number,number],cargoPos:[0,0.78,.8] as [number,number,number],threeWheeler:false};
      case 'banana_express':
      default:
        return {
          wheelR: 0.41,
          wheelW: 0.33,
          frontZ: -1.02,
          rearZ: 1.02,
          trackX: 0.92,
          seatPos: [0, 0.58, -0.45] as [number, number, number],
          cargoPos: [0, 0.76, 0.75] as [number, number, number],
          threeWheeler: false,
        };
    }
  }, [vehicleId]);

  useFrame(({clock}, delta) => {
    const dt = Math.min(delta, 0.1);
    const anim = animRef?.current;
    const t = clock.getElapsedTime();

    const wheelSpin = anim
      ? anim.wheelSpin
      : spinPreviewWheels
        ? t * 3.5
        : 0;
    const steer = anim ? anim.steerAngle : Math.sin(t * 0.8) * 0.12;
    const roll = anim ? anim.roll : 0;
    const pitch = anim ? anim.pitch : 0;
    const susp = anim ? anim.suspensionOffset : Math.sin(t * 4) * 0.02;

    if (chassisRef.current) {
      chassisRef.current.position.y = susp;
      chassisRef.current.rotation.z = roll + Math.sin(t*9)*Math.min(.022,Math.abs(anim?.speed??0)*.0015);
      chassisRef.current.rotation.x = pitch;
    }

    if (flSteerRef.current) flSteerRef.current.rotation.y = steer;
    if (frSteerRef.current) frSteerRef.current.rotation.y = steer;

    // Negative X rotation rolls forward toward -Z!
    if (flSpinRef.current) flSpinRef.current.rotation.x = -wheelSpin;
    if (frSpinRef.current) frSpinRef.current.rotation.x = -wheelSpin;
    if (rlSpinRef.current) rlSpinRef.current.rotation.x = -wheelSpin;
    if (rrSpinRef.current) rrSpinRef.current.rotation.x = -wheelSpin;

    if (cargoGroupRef.current && anim) {
      cargoGroupRef.current.rotation.z = roll * 1.4;
      cargoGroupRef.current.position.y =
        spec.cargoPos[1] + Math.abs(Math.sin(t * 14)) * (Math.abs(anim.speed) * 0.002);
    }

    if (exhaustRef.current) {
      const pulse = 1 + Math.sin(t * 24) * (anim?.isBoosting ? 0.35 : 0.08);
      exhaustRef.current.scale.set(pulse, pulse, 1);
    }
    void dt;
  });

  const rimColor =
    vehicleId === 'banana_express'
      ? '#FFD43B'
      : vehicleId === 'jungle_buggy'
        ? '#F4D58D'
        : vehicleId === 'turbo_tuk'
          ? '#FFF9E8'
          : '#53C7EC';

  const clampedCargo = Math.max(0, Math.min(5, cargoCount));

  return (
    <group>
      <AmphibiousEffects animRef={animRef} track={spec.trackX}/>
      {/* Wheels rest with bottom strictly at Y = 0 */}
      {spec.threeWheeler ? (
        <group
          ref={flSteerRef}
          position={[0, spec.wheelR, spec.frontZ]}>
          <group ref={flSpinRef}>
            <WheelMesh
              radius={spec.wheelR}
              width={spec.wheelW}
              rimColor={rimColor}
              castShadow={castShadow}
            />
          </group>
        </group>
      ) : (
        <>
          <group
            ref={flSteerRef}
            position={[-spec.trackX, spec.wheelR, spec.frontZ]}>
            <group ref={flSpinRef}>
              <WheelMesh
                radius={spec.wheelR}
                width={spec.wheelW}
                rimColor={rimColor}
                castShadow={castShadow}
              />
            </group>
          </group>
          <group
            ref={frSteerRef}
            position={[spec.trackX, spec.wheelR, spec.frontZ]}>
            <group ref={frSpinRef}>
              <WheelMesh
                radius={spec.wheelR}
                width={spec.wheelW}
                rimColor={rimColor}
                castShadow={castShadow}
              />
            </group>
          </group>
        </>
      )}

      <group position={[-spec.trackX, spec.wheelR, spec.rearZ]}>
        <group ref={rlSpinRef}>
          <WheelMesh
            radius={spec.wheelR}
            width={spec.wheelW}
            rimColor={rimColor}
            castShadow={castShadow}
          />
        </group>
      </group>
      <group position={[spec.trackX, spec.wheelR, spec.rearZ]}>
        <group ref={rrSpinRef}>
          <WheelMesh
            radius={spec.wheelR}
            width={spec.wheelW}
            rimColor={rimColor}
            castShadow={castShadow}
          />
        </group>
      </group>

      {/* Suspended Bouncy Chassis */}
      <group ref={chassisRef}>
        {/* Undercarriage Frame */}
        <mesh position={[0, 0.42, 0]} castShadow={castShadow}>
          <boxGeometry args={[1.45, 0.24, 2.75]} />
          <meshStandardMaterial color="#20252B" roughness={0.8} />
        </mesh>

        {/* --- 1. BANANA EXPRESS (Chunky Delivery Van) --- */}
        {vehicleId === 'banana_express' && (
          <group>
            {/* Rounded Front Cab (-Z) */}
            <mesh position={[0, 0.92, -0.58]} castShadow={castShadow}>
              <boxGeometry args={[1.66, 0.85, 1.32]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            {/* Cab Roof */}
            <mesh position={[0, 1.44, -0.45]} castShadow={castShadow}>
              <boxGeometry args={[1.5, 0.24, 1.15]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.5} />
            </mesh>
            {/* Roof Delivery Sign */}
            <mesh position={[0, 1.66, -0.55]} castShadow={castShadow}>
              <boxGeometry args={[0.92, 0.26, 0.45]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.4} />
            </mesh>
            {/* Windshield Frame (-Z) */}
            <mesh position={[0, 1.05, -1.25]}>
              <boxGeometry args={[1.38, 0.44, 0.08]} />
              <meshStandardMaterial
                color="#53C7EC"
                roughness={0.15}
                metalness={0.2}
              />
            </mesh>
            {/* Front Bumper & Chrome Grille (-Z) */}
            <mesh position={[0, 0.48, -1.35]} castShadow={castShadow}>
              <boxGeometry args={[1.76, 0.22, 0.22]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.72, -1.26]}>
              <boxGeometry args={[0.72, 0.24, 0.08]} />
              <meshStandardMaterial color="#20252B" roughness={0.6} />
            </mesh>
            {/* Open Rear Cargo Bed (+Z) */}
            <mesh position={[0, 0.66, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[1.68, 0.22, 1.4]} />
              <meshStandardMaterial color={paintColor} roughness={0.5} />
            </mesh>
            <mesh position={[-0.78, 0.92, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[0.12, 0.42, 1.38]} />
              <meshStandardMaterial color="#C88A4B" roughness={0.8} />
            </mesh>
            <mesh position={[0.78, 0.92, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[0.12, 0.42, 1.38]} />
              <meshStandardMaterial color="#C88A4B" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.92, 1.42]} castShadow={castShadow}>
              <boxGeometry args={[1.64, 0.36, 0.12]} />
              <meshStandardMaterial color="#C88A4B" roughness={0.8} />
            </mesh>
          </group>
        )}

        {/* --- 2. JUNGLE BUGGY (Chunky Open Roll-Cage Off-Roader) --- */}
        {vehicleId === 'jungle_buggy' && (
          <group>
            {/* Hood & Tapered Nose (-Z) */}
            <mesh position={[0, 0.72, -0.78]} castShadow={castShadow}>
              <boxGeometry args={[1.48, 0.44, 1.15]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            {/* Front Bull-Bar (-Z) */}
            <mesh position={[0, 0.62, -1.42]} castShadow={castShadow}>
              <boxGeometry args={[1.54, 0.2, 0.2]} />
              <meshStandardMaterial color="#20252B" roughness={0.6} />
            </mesh>
            {/* Side Tubs */}
            <mesh position={[-0.68, 0.66, 0.0]} castShadow={castShadow}>
              <boxGeometry args={[0.24, 0.38, 1.6]} />
              <meshStandardMaterial color={paintColor} roughness={0.5} />
            </mesh>
            <mesh position={[0.68, 0.66, 0.0]} castShadow={castShadow}>
              <boxGeometry args={[0.24, 0.38, 1.6]} />
              <meshStandardMaterial color={paintColor} roughness={0.5} />
            </mesh>
            {/* Roll Cage Bars */}
            {[-0.58, 0.58].map((rx, i) => (
              <group key={i}>
                <mesh
                  position={[rx, 1.24, -0.35]}
                  rotation={[0.35, 0, 0]}
                  castShadow={castShadow}>
                  <cylinderGeometry args={[0.055, 0.055, 0.95, 8]} />
                  <meshStandardMaterial color="#FFD43B" roughness={0.4} />
                </mesh>
                <mesh
                  position={[rx, 1.24, 0.45]}
                  rotation={[-0.25, 0, 0]}
                  castShadow={castShadow}>
                  <cylinderGeometry args={[0.055, 0.055, 0.95, 8]} />
                  <meshStandardMaterial color="#FFD43B" roughness={0.4} />
                </mesh>
                <mesh
                  position={[rx, 1.6, 0.05]}
                  rotation={[Math.PI / 2, 0, 0]}
                  castShadow={castShadow}>
                  <cylinderGeometry args={[0.055, 0.055, 0.85, 8]} />
                  <meshStandardMaterial color="#FFD43B" roughness={0.4} />
                </mesh>
              </group>
            ))}
            <mesh
              position={[0, 1.6, -0.3]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow={castShadow}>
              <cylinderGeometry args={[0.055, 0.055, 1.22, 8]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.4} />
            </mesh>
            {/* Rear Cargo Basket (+Z) */}
            <mesh position={[0, 0.68, 0.85]} castShadow={castShadow}>
              <boxGeometry args={[1.54, 0.2, 1.25]} />
              <meshStandardMaterial color={paintColor} roughness={0.5} />
            </mesh>
            {/* Spare Tire on Back (+Z) */}
            <mesh
              position={[0, 0.85, 1.54]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow={castShadow}>
              <cylinderGeometry args={[0.34, 0.34, 0.22, 12]} />
              <meshStandardMaterial color="#20252B" roughness={0.85} />
            </mesh>
          </group>
        )}

        {/* --- 3. TURBO TUK (Cartoon 3-Wheeled Cargo Trike) --- */}
        {vehicleId === 'turbo_tuk' && (
          <group>
            {/* Rounded Front Shield & Fork (-Z) */}
            <mesh position={[0, 0.85, -0.92]} castShadow={castShadow}>
              <cylinderGeometry args={[0.58, 0.72, 0.86, 12]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            {/* Front Fender */}
            <mesh position={[0, 0.56, -1.16]} castShadow={castShadow}>
              <boxGeometry args={[0.48, 0.16, 0.68]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.5} />
            </mesh>
            {/* Striped Canopy Roof */}
            <mesh position={[0, 1.66, -0.15]} castShadow={castShadow}>
              <boxGeometry args={[1.48, 0.16, 1.45]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.72, -0.15]}>
              <boxGeometry args={[0.55, 0.12, 1.47]} />
              <meshStandardMaterial color={paintColor} roughness={0.6} />
            </mesh>
            {/* Canopy Poles */}
            {[
              [-0.64, -0.78],
              [0.64, -0.78],
              [-0.64, 0.45],
              [0.64, 0.45],
            ].map(([px, pz], idx) => (
              <mesh key={idx} position={[px, 1.24, pz]} castShadow={castShadow}>
                <cylinderGeometry args={[0.04, 0.04, 0.85, 8]} />
                <meshStandardMaterial color="#20252B" roughness={0.6} />
              </mesh>
            ))}
            {/* Rear Cargo Deck (+Z) */}
            <mesh position={[0, 0.64, 0.8]} castShadow={castShadow}>
              <boxGeometry args={[1.52, 0.18, 1.22]} />
              <meshStandardMaterial color={paintColor} roughness={0.5} />
            </mesh>
            <mesh position={[-0.7, 0.88, 0.8]} castShadow={castShadow}>
              <boxGeometry args={[0.1, 0.34, 1.18]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.6} />
            </mesh>
            <mesh position={[0.7, 0.88, 0.8]} castShadow={castShadow}>
              <boxGeometry args={[0.1, 0.34, 1.18]} />
              <meshStandardMaterial color="#FFD43B" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* --- 4. COCONUT CRUISER (Mini Tropical Pickup) --- */}
        {vehicleId === 'coconut_cruiser' && (
          <group>
            {/* Hood & Cab (-Z) */}
            <mesh position={[0, 0.72, -0.88]} castShadow={castShadow}>
              <boxGeometry args={[1.64, 0.56, 0.96]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.14, -0.32]} castShadow={castShadow}>
              <boxGeometry args={[1.56, 0.68, 0.82]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            {/* Cab Roof Cap */}
            <mesh position={[0, 1.52, -0.32]} castShadow={castShadow}>
              <boxGeometry args={[1.46, 0.14, 0.84]} />
              <meshStandardMaterial color="#FFF9E8" roughness={0.45} />
            </mesh>
            {/* Windshield */}
            <mesh position={[0, 1.2, -0.74]}>
              <boxGeometry args={[1.34, 0.4, 0.08]} />
              <meshStandardMaterial color="#53C7EC" roughness={0.15} />
            </mesh>
            {/* Pickup Bed (+Z) */}
            <mesh position={[0, 0.66, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[1.66, 0.2, 1.38]} />
              <meshStandardMaterial color={paintColor} roughness={0.45} />
            </mesh>
            <mesh position={[-0.76, 0.92, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[0.14, 0.42, 1.36]} />
              <meshStandardMaterial color="#F4D58D" roughness={0.7} />
            </mesh>
            <mesh position={[0.76, 0.92, 0.78]} castShadow={castShadow}>
              <boxGeometry args={[0.14, 0.42, 1.36]} />
              <meshStandardMaterial color="#F4D58D" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.92, 1.4]} castShadow={castShadow}>
              <boxGeometry args={[1.62, 0.4, 0.14]} />
              <meshStandardMaterial color="#F4D58D" roughness={0.7} />
            </mesh>
          </group>
        )}

        {vehicleId==='postal_rocket' && <group><mesh position={[0,0.66,-0.4]} castShadow={castShadow}><boxGeometry args={[1.72,0.44,1.95]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,1.08,-0.25]} castShadow={castShadow}><boxGeometry args={[1.26,0.47,0.85]}/><meshStandardMaterial color={"#273b50"} roughness={.48}/></mesh>
<mesh position={[0,1.32,-0.25]} castShadow={castShadow}><boxGeometry args={[1.35,0.13,0.9]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,0.93,1.32]} castShadow={castShadow}><boxGeometry args={[1.75,0.13,0.38]}/><meshStandardMaterial color={"#252d39"} roughness={.48}/></mesh>
<mesh position={[0,0.65,1.2]} castShadow={castShadow}><boxGeometry args={[1.7,0.23,0.48]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,0.91,-1.06]} castShadow={castShadow}><boxGeometry args={[0.16,0.025,0.63]}/><meshStandardMaterial color={"#fff2c3"} roughness={.48}/></mesh>
<mesh position={[0,0.5,-1.41]} castShadow={castShadow}><boxGeometry args={[1.74,0.15,0.18]}/><meshStandardMaterial color={"#27303a"} roughness={.48}/></mesh>
<mesh position={[-0.61,0.85,1.25]} castShadow={castShadow}><boxGeometry args={[0.09,0.29,0.12]}/><meshStandardMaterial color={"#252d39"} roughness={.48}/></mesh>
<mesh position={[0.61,0.85,1.25]} castShadow={castShadow}><boxGeometry args={[0.09,0.29,0.12]}/><meshStandardMaterial color={"#252d39"} roughness={.48}/></mesh></group>}
        {vehicleId==='mango_monster' && <group><mesh position={[0,0.87,0]} castShadow={castShadow}><boxGeometry args={[1.77,0.42,2.76]}/><meshStandardMaterial color={"#313b37"} roughness={.48}/></mesh>
<mesh position={[0,1.24,-0.46]} castShadow={castShadow}><boxGeometry args={[1.83,0.65,1.42]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,1.68,-0.35]} castShadow={castShadow}><boxGeometry args={[1.62,0.24,1.05]}/><meshStandardMaterial color={"#fff2c3"} roughness={.48}/></mesh>
<mesh position={[0,1.47,-1.05]} castShadow={castShadow}><boxGeometry args={[1.4,0.37,0.12]}/><meshStandardMaterial color={"#395e77"} roughness={.48}/></mesh>
<mesh position={[0,1.03,0.8]} castShadow={castShadow}><boxGeometry args={[1.78,0.22,1.3]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[-0.8,1.3,0.8]} castShadow={castShadow}><boxGeometry args={[0.14,0.44,1.3]}/><meshStandardMaterial color={"#384238"} roughness={.48}/></mesh>
<mesh position={[0.8,1.3,0.8]} castShadow={castShadow}><boxGeometry args={[0.14,0.44,1.3]}/><meshStandardMaterial color={"#384238"} roughness={.48}/></mesh>
<mesh position={[0,0.9,-1.47]} castShadow={castShadow}><boxGeometry args={[1.92,0.25,0.2]}/><meshStandardMaterial color={"#303837"} roughness={.48}/></mesh>
<mesh position={[0,1.86,-0.35]} castShadow={castShadow}><boxGeometry args={[1.5,0.08,0.35]}/><meshStandardMaterial color={"#20252b"} roughness={.48}/></mesh></group>}
        {vehicleId==='island_mini' && <group><mesh position={[0,0.65,-0.05]} castShadow={castShadow}><boxGeometry args={[1.45,0.58,2.45]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,1.17,-0.45]} castShadow={castShadow}><boxGeometry args={[1.21,0.53,0.85]}/><meshStandardMaterial color={"#90c8dc"} roughness={.48}/></mesh>
<mesh position={[0,1.44,-0.45]} castShadow={castShadow}><boxGeometry args={[1.35,0.18,0.98]}/><meshStandardMaterial color={"#fff2c3"} roughness={.48}/></mesh>
<mesh position={[0,0.7,0.96]} castShadow={castShadow}><boxGeometry args={[1.45,0.23,0.78]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[-0.66,0.94,0.93]} castShadow={castShadow}><boxGeometry args={[0.13,0.37,0.8]}/><meshStandardMaterial color={"#fff2c3"} roughness={.48}/></mesh>
<mesh position={[0.66,0.94,0.93]} castShadow={castShadow}><boxGeometry args={[0.13,0.37,0.8]}/><meshStandardMaterial color={"#fff2c3"} roughness={.48}/></mesh>
<mesh position={[0,0.51,-1.3]} castShadow={castShadow}><boxGeometry args={[1.52,0.16,0.16]}/><meshStandardMaterial color={"#e2ddd1"} roughness={.48}/></mesh>
<mesh position={[0,0.84,-1.27]} castShadow={castShadow}><boxGeometry args={[0.55,0.2,0.05]}/><meshStandardMaterial color={"#343a40"} roughness={.48}/></mesh></group>}
        {vehicleId==='harbor_hauler' && <group><mesh position={[0,0.72,-0.66]} castShadow={castShadow}><boxGeometry args={[1.78,0.62,1.3]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,1.3,-0.55]} castShadow={castShadow}><boxGeometry args={[1.7,0.76,1.25]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,1.42,-1.19]} castShadow={castShadow}><boxGeometry args={[1.52,0.42,0.11]}/><meshStandardMaterial color={"#52718a"} roughness={.48}/></mesh>
<mesh position={[0,1.73,-0.55]} castShadow={castShadow}><boxGeometry args={[1.78,0.14,1.3]}/><meshStandardMaterial color={"#343b43"} roughness={.48}/></mesh>
<mesh position={[0,1.87,-0.55]} castShadow={castShadow}><boxGeometry args={[0.45,0.17,0.23]}/><meshStandardMaterial color={"#ffb41e"} roughness={.48}/></mesh>
<mesh position={[0,0.76,0.76]} castShadow={castShadow}><boxGeometry args={[1.78,0.22,1.5]}/><meshStandardMaterial color={"#404c52"} roughness={.48}/></mesh>
<mesh position={[-0.82,1.02,0.78]} castShadow={castShadow}><boxGeometry args={[0.15,0.34,1.5]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0.82,1.02,0.78]} castShadow={castShadow}><boxGeometry args={[0.15,0.34,1.5]}/><meshStandardMaterial color={paintColor} roughness={.48}/></mesh>
<mesh position={[0,0.46,-1.37]} castShadow={castShadow}><boxGeometry args={[1.85,0.22,0.24]}/><meshStandardMaterial color={"#343b43"} roughness={.48}/></mesh></group>}
        {/* Shared Recognizable Headlights (-Z) */}
        {[-0.52, 0.52].map((hx, idx) => (
          <mesh key={idx} position={[hx, 0.72, -1.36]} rotation={[Math.PI/2,0,0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.1, 12]} />
            <meshStandardMaterial
              color="#FFF9E8"
              emissive="#FFD43B"
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}

        {/* Shared Tail Lights & Exhaust (+Z) */}
        {[-0.58, 0.58].map((tx, idx) => (
          <mesh key={idx} position={[tx, 0.66, 1.46]}>
            <boxGeometry args={[0.24, 0.14, 0.08]} />
            <meshStandardMaterial
              color="#F45B48"
              emissive="#F45B48"
              emissiveIntensity={0.5}
            />
          </mesh>
        ))}
        <mesh
          ref={exhaustRef}
          position={[-0.45, 0.4, 1.48]}
          rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.28, 8]} />
          <meshStandardMaterial color="#4B5563" metalness={0.5} roughness={0.5} />
        </mesh>

        {/* Steering Wheel inside Cab */}
        <mesh
          position={[0, spec.seatPos[1] + 0.46, spec.seatPos[2] - 0.34]}
          rotation={[0.6, 0, 0]}>
          <torusGeometry args={[0.16, 0.03, 6, 14]} />
          <meshStandardMaterial color="#20252B" roughness={0.6} />
        </mesh>

        {/* Visible Monkey Driver */}
        {!hideDriver && (
          <group position={spec.seatPos}>
            <MonkeyDriver
              monkeyId={monkeyId}
              pose={animRef?.current?.pose ?? 'driving'}
              animationRef={animRef}
              seated
              steerAngle={animRef?.current?.steerAngle ?? 0}
              scale={0.86}
              castShadow={castShadow}
            />
          </group>
        )}

        {/* Visible Stacked Banana Crates in Cargo Bed (0..5) */}
        <group ref={cargoGroupRef} position={spec.cargoPos}>
          {Array.from({length: clampedCargo}, (_, i) => {
            const off = CARGO_OFFSETS[i];
            return (
              <group key={i} position={off} rotation={[0, (i % 2) * 0.2 - 0.1, 0]}>
                <BananaCrateModel scale={0.9} castShadow={castShadow} />
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
