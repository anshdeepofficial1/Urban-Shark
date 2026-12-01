import {useFrame, useThree} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {DriverStanding, MonkeyId, ScreenMode, VehicleId} from '../types';
import {BananaCrateModel, CartoonVehicle} from './CartoonVehicle';
import {MonkeyDriver} from './MonkeyDriver';

const camTargetPos = new THREE.Vector3();
const camTargetLook = new THREE.Vector3();

function SwayingPalm({
  position,
  scale = 1,
  rotY = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rotY?: number;
}) {
  const crownRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 1.3 + position[0]) * 0.06;
    crownRef.current.rotation.x = Math.cos(t * 1.1 + position[2]) * 0.04;
  });

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <mesh position={[0, 1.8, 0]} rotation={[0.1, 0, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.34, 3.6, 8]} />
        <meshStandardMaterial color="#9A6B42" roughness={0.9} />
      </mesh>
      <group ref={crownRef} position={[0, 3.55, 0.18]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 3, 0]}>
            <mesh position={[0, 0, 1.1]} rotation={[0.45, 0, 0]} castShadow>
              <boxGeometry args={[0.52, 0.07, 2.2]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#52B95B' : '#65BC68'}
                roughness={0.75}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Live 3D Tropical Island Garage scene behind the Main Menu, Garage, Difficulty,
 * How To Play, and Settings screens.
 */
export function GarageScene3D({
  screenMode,
  vehicleId,
  monkeyId,
  paintColor,
}: {
  screenMode: ScreenMode;
  vehicleId: VehicleId;
  monkeyId: MonkeyId;
  paintColor: string;
}) {
  const {camera} = useThree();
  const turntableRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  useFrame(({clock}, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (turntableRef.current) {
      if (screenMode === 'GARAGE') {
        turntableRef.current.rotation.y += dt * 0.55;
      } else {
        turntableRef.current.rotation.y =
          -0.65 + Math.sin(t * 0.45) * 0.14;
      }
    }

    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.08) * 3.5;
    }

    // Shift camera target so character+vehicle sit center-right on Main Menu,
    // and dead-center in Garage customization mode.
    if (screenMode === 'GARAGE') {
      camTargetPos.set(0.0, 2.7, 6.2);
      camTargetLook.set(0.0, 0.95, 0.0);
    } else {
      camTargetPos.set(-1.9, 2.35, 6.4);
      camTargetLook.set(-1.35, 1.0, 0.0);
    }

    camera.position.lerp(camTargetPos, Math.min(1, dt * 4.5));
    camera.lookAt(camTargetLook);
  });

  return (
    <group>
      {/* Tropical Sky Ocean & Beach Floor */}
      <mesh position={[0, -0.35, 0]} receiveShadow>
        <cylinderGeometry args={[18, 20, 0.7, 32]} />
        <meshStandardMaterial color="#F4D58D" roughness={0.88} />
      </mesh>
      <mesh
        position={[0, -0.65, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#24B5D9" roughness={0.3} />
      </mesh>

      {/* Garage Timber Canopy & Floor Deck */}
      <group position={[0, 0, 0]}>
        {/* Workshop Stone/Timber Pad */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[4.4, 4.7, 0.16, 24]} />
          <meshStandardMaterial color="#8A5A36" roughness={0.85} />
        </mesh>

        {/* Workshop Back Wall / Tool Rack */}
        <group position={[0, 0, -4.6]}>
          <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.5, 3.6, 0.45]} />
            <meshStandardMaterial color="#FFF9E8" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.85, 0.6]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[10.4, 0.35, 3.4]} />
            <meshStandardMaterial color="#F45B48" roughness={0.65} />
          </mesh>
          <mesh position={[0, 4.02, 0.6]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[3.4, 0.2, 3.45]} />
            <meshStandardMaterial color="#FFD43B" roughness={0.65} />
          </mesh>
          {/* Wooden Support Posts */}
          {[-4.2, 4.2].map((px, i) => (
            <mesh key={i} position={[px, 1.9, 1.3]} castShadow>
              <cylinderGeometry args={[0.16, 0.2, 3.8, 8]} />
              <meshStandardMaterial color="#6D411E" roughness={0.85} />
            </mesh>
          ))}
          {/* Stacked Banana Crates */}
          <group position={[-3.0, 0.12, 0.9]}>
            <BananaCrateModel scale={1.1} />
          </group>
          <group position={[-2.3, 0.12, 1.1]} rotation={[0, 0.4, 0]}>
            <BananaCrateModel scale={1.1} />
          </group>
          <group position={[-2.65, 0.56, 1.0]} rotation={[0, -0.3, 0]}>
            <BananaCrateModel scale={1.05} />
          </group>
        </group>

        {/* Rotating Display Platform + Vehicle + Standing Monkey */}
        <group ref={turntableRef} position={[0, 0.12, 0]}>
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <cylinderGeometry args={[2.7, 2.85, 0.14, 28]} />
            <meshStandardMaterial color="#20252B" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[2.45, 2.45, 0.03, 28]} />
            <meshStandardMaterial color="#FFD43B" roughness={0.5} />
          </mesh>

          <group position={[0.25, 0.15, 0]}>
            <CartoonVehicle
              vehicleId={vehicleId}
              monkeyId={monkeyId}
              paintColor={paintColor}
              cargoCount={3}
              spinPreviewWheels={screenMode === 'MENU'}
              hideDriver={screenMode !== 'GARAGE'}
            />
          </group>

          {/* On Main Menu, Monkey stands proudly beside the truck! */}
          {screenMode !== 'GARAGE' && (
            <MonkeyDriver
              monkeyId={monkeyId}
              pose="happy"
              seated={false}
              position={[-1.25, 0.15, -0.75]}
              rotation={[0, 0.35, 0]}
              scale={1.08}
            />
          )}
        </group>
      </group>

      {/* Tropical Swaying Palms & Boulders */}
      <SwayingPalm position={[-6.5, 0, -3.5]} scale={1.15} rotY={0.4} />
      <SwayingPalm position={[6.2, 0, -4.0]} scale={1.25} rotY={2.1} />
      <SwayingPalm position={[8.5, 0, 2.5]} scale={0.95} rotY={3.8} />

      {/* Drifting Stylized Clouds */}
      <group ref={cloudsRef} position={[0, 8.5, -24]}>
        {[-12, -2, 10].map((cx, ci) => (
          <group key={ci} position={[cx, ci % 2 === 0 ? 1.5 : 0, -ci * 2]}>
            <mesh>
              <sphereGeometry args={[2.1, 10, 8]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.9} />
            </mesh>
            <mesh position={[-1.6, -0.3, 0]}>
              <sphereGeometry args={[1.5, 10, 8]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.9} />
            </mesh>
            <mesh position={[1.7, -0.2, 0]}>
              <sphereGeometry args={[1.6, 10, 8]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const CONFETTI_COUNT = 80;
const confettiDummy = new THREE.Object3D();

/**
 * Celebratory Tropical Podium Scene rendered when match ends.
 */
export function PodiumScene3D({standings}: {standings: DriverStanding[]}) {
  const {camera} = useThree();
  const confettiRef = useRef<THREE.InstancedMesh>(null);

  const confettiData = useMemo(() => {
    const colors = ['#FFD43B', '#F45B48', '#53C7EC', '#65BC68', '#FFF9E8'];
    return Array.from({length: CONFETTI_COUNT}, (_, i) => ({
      x: ((i * 37) % 14) - 7,
      y: 2 + ((i * 19) % 8),
      z: ((i * 23) % 8) - 4,
      speed: 1.5 + (i % 5) * 0.45,
      rotSpeed: 2 + (i % 4),
      color: colors[i % colors.length],
    }));
  }, []);

  useMemo(() => {
    if (!confettiRef.current) return;
    const c = new THREE.Color();
    confettiData.forEach((d, i) => {
      c.set(d.color);
      confettiRef.current?.setColorAt(i, c);
    });
  }, [confettiData]);

  useFrame(({clock}, delta) => {
    const t = clock.getElapsedTime();
    camera.position.set(Math.sin(t * 0.35) * 1.1, 3.8, 9.8);
    camera.lookAt(0, 1.5, 0);

    if (confettiRef.current) {
      const mesh = confettiRef.current;
      confettiData.forEach((d, i) => {
        d.y -= d.speed * delta;
        if (d.y < 0.2) d.y = 8.5;
        confettiDummy.position.set(
          d.x + Math.sin(t * 2 + i) * 0.3,
          d.y,
          d.z,
        );
        confettiDummy.rotation.set(t * d.rotSpeed, t * 1.5, i);
        confettiDummy.scale.set(0.18, 0.1, 0.04);
        confettiDummy.updateMatrix();
        mesh.setMatrixAt(i, confettiDummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  const first = standings[0];
  const second = standings[1];
  const third = standings[2];

  return (
    <group>
      {/* Beach Stage & Ocean */}
      <mesh position={[0, -0.35, 0]} receiveShadow>
        <cylinderGeometry args={[16, 18, 0.7, 32]} />
        <meshStandardMaterial color="#F4D58D" roughness={0.88} />
      </mesh>
      <mesh position={[0, -0.65, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#24B5D9" roughness={0.3} />
      </mesh>

      {/* 1st Place Center Pedestal */}
      {first && (
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.4, 1.2, 4.0]} />
            <meshStandardMaterial color="#FFD43B" roughness={0.5} />
          </mesh>
          <group position={[0.45, 1.2, 0]} rotation={[0, -0.35, 0]}>
            <CartoonVehicle
              vehicleId={first.vehicleId}
              monkeyId={first.monkeyId}
              paintColor={first.color}
              cargoCount={5}
              hideDriver
              spinPreviewWheels
            />
          </group>
          <MonkeyDriver
            monkeyId={first.monkeyId}
            pose="victory"
            seated={false}
            position={[-1.15, 1.2, 0.6]}
            rotation={[0, 0.25, 0]}
            scale={1.25}
          />
        </group>
      )}

      {/* 2nd Place Left Pedestal */}
      {second && (
        <group position={[-4.2, 0, 0.6]}>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.76, 2.4]} />
            <meshStandardMaterial color="#53C7EC" roughness={0.55} />
          </mesh>
          <MonkeyDriver
            monkeyId={second.monkeyId}
            pose="happy"
            seated={false}
            position={[0, 0.76, 0]}
            rotation={[0, 0.3, 0]}
            scale={1.05}
          />
        </group>
      )}

      {/* 3rd Place Right Pedestal */}
      {third && (
        <group position={[4.2, 0, 0.8]}>
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.5, 2.4]} />
            <meshStandardMaterial color="#65BC68" roughness={0.55} />
          </mesh>
          <MonkeyDriver
            monkeyId={third.monkeyId}
            pose="idle"
            seated={false}
            position={[0, 0.5, 0]}
            rotation={[0, -0.3, 0]}
            scale={1.0}
          />
        </group>
      )}

      {/* Swaying Palms */}
      <SwayingPalm position={[-6.8, 0, -3.5]} scale={1.2} rotY={0.8} />
      <SwayingPalm position={[6.8, 0, -3.5]} scale={1.15} rotY={2.4} />

      {/* Celebratory 3D Confetti */}
      <instancedMesh
        ref={confettiRef}
        args={[undefined, undefined, CONFETTI_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial vertexColors roughness={0.4} />
      </instancedMesh>
    </group>
  );
}
