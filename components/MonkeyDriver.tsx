import {useFrame} from '@react-three/fiber';
import {forwardRef, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {MONKEYS} from '../constants';
import type {MonkeyId} from '../types';

export type MonkeyPose = 'idle' | 'driving' | 'happy' | 'stunned' | 'victory';

export interface MonkeyDriverProps {
  monkeyId: MonkeyId;
  pose?: MonkeyPose;
  seated?: boolean;
  steerAngle?: number;
  animationRef?: {current: {pose: MonkeyPose; steerAngle: number; speed: number; roll: number; pitch: number} | null};
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  castShadow?: boolean;
}

/**
 * Handcrafted cartoon 3D monkey character authored facing -Z.
 * When seated=false (standing in Garage / Podium), feet rest strictly at Y = 0.
 * When seated=true, sits cleanly in the vehicle seat at Y = 0.
 */
export const MonkeyDriver = forwardRef<THREE.Group, MonkeyDriverProps>(
  function MonkeyDriver(
    {
      monkeyId,
      pose: initialPose = 'idle',
      seated = false,
      steerAngle: initialSteer = 0,
      animationRef,
      position = [0, 0, 0],
      rotation = [0, 0, 0],
      scale = 1,
      castShadow = true,
    },
    ref,
  ) {
    const def = useMemo(
      () => MONKEYS.find((m) => m.id === monkeyId) ?? MONKEYS[0],
      [monkeyId],
    );

    const headRef = useRef<THREE.Group>(null);
    const bodyRef = useRef<THREE.Group>(null);
    const leftArmRef = useRef<THREE.Group>(null);
    const rightArmRef = useRef<THREE.Group>(null);
    const leftEyelidRef = useRef<THREE.Mesh>(null);
    const rightEyelidRef = useRef<THREE.Mesh>(null);
    const tailRef = useRef<THREE.Group>(null);

    const smoothedSteer=useRef(0);
    useFrame(({clock},delta) => {
      const pose=animationRef?.current?.pose ?? initialPose;
      const currentSteer=animationRef?.current?.steerAngle ?? initialSteer;
      smoothedSteer.current += (currentSteer-smoothedSteer.current)*(1-Math.exp(-delta*9));
      const steerAngle=smoothedSteer.current;
      const drive=animationRef?.current;
      const t = clock.getElapsedTime();
      const head = headRef.current;
      const body = bodyRef.current;
      const lArm = leftArmRef.current;
      const rArm = rightArmRef.current;
      const lLid = leftEyelidRef.current;
      const rLid = rightEyelidRef.current;
      const tail = tailRef.current;

      // Natural blinking every ~3.4s
      const blinkCycle = (t * 0.9 + (monkeyId.charCodeAt(0) % 5)) % 3.4;
      const blinkScale = blinkCycle > 3.22 ? 1.0 : 0.05;
      if (lLid) lLid.scale.y = blinkScale;
      if (rLid) rLid.scale.y = blinkScale;

      if (tail) {
        tail.rotation.y = Math.sin(t * 3.5) * 0.25;
        tail.rotation.x = Math.cos(t * 2.2) * 0.12;
      }

      if (body && head) {
        if(pose!=='driving'){body.rotation.x*=Math.exp(-delta*8);body.rotation.z*=Math.exp(-delta*8);}
        if (pose === 'victory' || pose === 'happy') {
          const hop = Math.abs(Math.sin(t * 7.5)) * (seated ? 0.08 : 0.22);
          body.position.y = hop;
          head.rotation.z = Math.sin(t * 6) * 0.12;
          head.rotation.y = Math.sin(t * 3) * 0.18;
        } else if (pose === 'stunned') {
          body.position.y = 0;
          head.rotation.z = Math.sin(t * 16) * 0.2;
          head.rotation.y = Math.cos(t * 12) * 0.25;
        } else if (pose === 'driving') {
          body.position.y = Math.sin(t * 10) * (0.015+Math.min(0.045,Math.abs(drive?.speed??0)*.002));
          body.rotation.z += ((drive?.roll??0)*-.7-body.rotation.z)*(1-Math.exp(-delta*7));
          body.rotation.x += ((drive?.pitch??0)*-.45-body.rotation.x)*(1-Math.exp(-delta*7));
          head.rotation.y = steerAngle * 0.35;
          head.rotation.z = -steerAngle * 0.14;
        } else {
          // Idle breathing
          body.position.y = Math.sin(t * 2.6) * 0.02;
          head.rotation.y = Math.sin(t * 1.4) * 0.14;
          head.rotation.z = Math.sin(t * 1.1) * 0.05;
        }
      }

      if (lArm && rArm) {
        if (pose === 'victory' || pose === 'happy') {
          lArm.rotation.x = -2.4 + Math.sin(t * 9) * 0.35;
          rArm.rotation.x = -2.4 - Math.sin(t * 9) * 0.35;
          lArm.rotation.z = -0.35;
          rArm.rotation.z = 0.35;
        } else if (pose === 'driving') {
          lArm.rotation.x = -1.15 - steerAngle * 0.25;
          rArm.rotation.x = -1.15 + steerAngle * 0.25;
          lArm.rotation.z = 0.18;
          rArm.rotation.z = -0.18;
        } else if (pose === 'stunned') {
          lArm.rotation.x = -0.6 + Math.sin(t * 14) * 0.4;
          rArm.rotation.x = -0.6 - Math.sin(t * 14) * 0.4;
          lArm.rotation.z = -0.4;
          rArm.rotation.z = 0.4;
        } else {
          lArm.rotation.x = Math.sin(t * 2.4) * 0.08;
          rArm.rotation.x = -Math.sin(t * 2.4) * 0.08;
          lArm.rotation.z = -0.18;
          rArm.rotation.z = 0.18;
        }
      }
    });

    const baseOffsetY = seated ? 0.22 : 0.46;

    return (
      <group ref={ref} position={position} rotation={rotation} scale={scale}>
        <group ref={bodyRef}>
          {/* Standing Legs (feet rest strictly at Y = 0) */}
          {!seated && (
            <group>
              {/* Left Leg + Boot */}
              <mesh position={[-0.14, 0.24, 0]} castShadow={castShadow}>
                <cylinderGeometry args={[0.075, 0.07, 0.32, 8]} />
                <meshStandardMaterial color={def.furColor} roughness={0.85} />
              </mesh>
              <mesh position={[-0.14, 0.06, -0.04]} castShadow={castShadow}>
                <boxGeometry args={[0.16, 0.12, 0.25]} />
                <meshStandardMaterial color={def.accentColor} roughness={0.7} />
              </mesh>
              {/* Right Leg + Boot */}
              <mesh position={[0.14, 0.24, 0]} castShadow={castShadow}>
                <cylinderGeometry args={[0.075, 0.07, 0.32, 8]} />
                <meshStandardMaterial color={def.furColor} roughness={0.85} />
              </mesh>
              <mesh position={[0.14, 0.06, -0.04]} castShadow={castShadow}>
                <boxGeometry args={[0.16, 0.12, 0.25]} />
                <meshStandardMaterial color={def.accentColor} roughness={0.7} />
              </mesh>
            </group>
          )}

          {/* Chunky Stylized Torso */}
          <mesh
            position={[0, baseOffsetY + 0.18, 0]}
            castShadow={castShadow}>
            <cylinderGeometry args={[0.21, 0.25, 0.46, 10]} />
            <meshStandardMaterial color={def.outfitColor} roughness={0.7} />
          </mesh>
          {/* Outfit Chest Stripe / Belt */}
          <mesh position={[0, baseOffsetY + 0.04, 0]} castShadow={castShadow}>
            <cylinderGeometry args={[0.255, 0.255, 0.09, 10]} />
            <meshStandardMaterial color={def.accentColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, baseOffsetY + 0.2, -0.17]}>
            <boxGeometry args={[0.14, 0.22, 0.1]} />
            <meshStandardMaterial color="#FFF9E8" roughness={0.7} />
          </mesh>

          {/* Expressive Curly Tail (+Z back) */}
          <group ref={tailRef} position={[0, baseOffsetY + 0.05, 0.22]}>
            <mesh position={[0, 0.12, 0.14]} rotation={[0.55, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.36, 8]} />
              <meshStandardMaterial color={def.furColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.3, 0.25]} rotation={[-0.35, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.04, 0.24, 8]} />
              <meshStandardMaterial color={def.furColor} roughness={0.85} />
            </mesh>
          </group>

          {/* Left Arm */}
          <group
            ref={leftArmRef}
            position={[-0.26, baseOffsetY + 0.32, -0.02]}>
            <mesh position={[0, -0.16, 0]} castShadow={castShadow}>
              <capsuleGeometry args={[0.06, 0.22, 4, 8]} />
              <meshStandardMaterial color={def.furColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.32, -0.02]} castShadow={castShadow}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color={def.skinColor} roughness={0.75} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group
            ref={rightArmRef}
            position={[0.26, baseOffsetY + 0.32, -0.02]}>
            <mesh position={[0, -0.16, 0]} castShadow={castShadow}>
              <capsuleGeometry args={[0.06, 0.22, 4, 8]} />
              <meshStandardMaterial color={def.furColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.32, -0.02]} castShadow={castShadow}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color={def.skinColor} roughness={0.75} />
            </mesh>
          </group>

          {/* Oversized Expressive Monkey Head (facing -Z) */}
          <group ref={headRef} position={[0, baseOffsetY + 0.68, 0]}>
            {/* Cranium */}
            <mesh castShadow={castShadow}>
              <sphereGeometry args={[0.31, 16, 14]} />
              <meshStandardMaterial color={def.furColor} roughness={0.82} />
            </mesh>

            {/* Pale Face Mask & Muzzle (-Z) */}
            <mesh position={[0, -0.03, -0.2]} scale={[1.05, 0.85, 0.72]}>
              <sphereGeometry args={[0.22, 14, 12]} />
              <meshStandardMaterial color={def.skinColor} roughness={0.75} />
            </mesh>
            <mesh position={[0, -0.11, -0.28]} scale={[1.1, 0.72, 0.78]}>
              <sphereGeometry args={[0.15, 12, 10]} />
              <meshStandardMaterial color={def.skinColor} roughness={0.75} />
            </mesh>

            {/* Nose & Cheeks */}
            <mesh position={[0, -0.05, -0.38]}>
              <sphereGeometry args={[0.042, 10, 8]} />
              <meshStandardMaterial color="#20252B" roughness={0.5} />
            </mesh>
            {/* Happy Smile / Grin */}
            <mesh
              position={[0, -0.13, -0.365]}
              rotation={[0.1, 0, Math.PI]}>
              <torusGeometry args={[0.055, 0.015, 6, 12, Math.PI]} />
              <meshStandardMaterial color="#20252B" roughness={0.6} />
            </mesh>

            {/* Oversized Rounded Ears */}
            <group position={[-0.31, 0.02, 0.02]}>
              <mesh castShadow={castShadow}>
                <sphereGeometry args={[0.115, 12, 10]} />
                <meshStandardMaterial color={def.furColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0, -0.035]}>
                <sphereGeometry args={[0.075, 10, 8]} />
                <meshStandardMaterial color={def.skinColor} roughness={0.8} />
              </mesh>
            </group>
            <group position={[0.31, 0.02, 0.02]}>
              <mesh castShadow={castShadow}>
                <sphereGeometry args={[0.115, 12, 10]} />
                <meshStandardMaterial color={def.furColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0, -0.035]}>
                <sphereGeometry args={[0.075, 10, 8]} />
                <meshStandardMaterial color={def.skinColor} roughness={0.8} />
              </mesh>
            </group>

            {/* Expressive Eyes & Blinking Eyelids (-Z) */}
            {[-0.095, 0.095].map((ex, idx) => (
              <group key={idx} position={[ex, 0.045, -0.27]}>
                <mesh>
                  <sphereGeometry args={[0.062, 12, 10]} />
                  <meshStandardMaterial color="#FFF9E8" roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, -0.042]}>
                  <sphereGeometry args={[0.034, 10, 8]} />
                  <meshStandardMaterial color="#1A1D24" roughness={0.2} />
                </mesh>
                <mesh position={[-0.014, 0.015, -0.068]}>
                  <sphereGeometry args={[0.012, 6, 6]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
                <mesh
                  ref={idx === 0 ? leftEyelidRef : rightEyelidRef}
                  position={[0, 0.02, -0.02]}
                  scale={[1.08, 0.05, 1.08]}>
                  <sphereGeometry args={[0.064, 10, 8]} />
                  <meshStandardMaterial color={def.furColor} roughness={0.8} />
                </mesh>
                {/* Expressive Eyebrow */}
                <mesh
                  position={[0, 0.085, -0.02]}
                  rotation={[
                    0,
                    0,
                    initialPose === 'stunned'
                      ? idx === 0
                        ? 0.35
                        : -0.35
                      : idx === 0
                        ? -0.14
                        : 0.14,
                  ]}>
                  <boxGeometry args={[0.095, 0.026, 0.035]} />
                  <meshStandardMaterial color="#20252B" roughness={0.7} />
                </mesh>
              </group>
            ))}

            {/* Signature Headgear */}
            {def.hatStyle === 'cap' && (
              <group position={[0, 0.22, -0.02]}>
                <mesh castShadow={castShadow}>
                  <sphereGeometry
                    args={[0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]}
                  />
                  <meshStandardMaterial color={def.outfitColor} roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.01, -0.24]} rotation={[0.12, 0, 0]}>
                  <boxGeometry args={[0.34, 0.04, 0.22]} />
                  <meshStandardMaterial color="#20252B" roughness={0.7} />
                </mesh>
              </group>
            )}

            {def.hatStyle === 'helmet' && (
              <group position={[0, 0.16, 0]}>
                <mesh castShadow={castShadow}>
                  <sphereGeometry
                    args={[0.325, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]}
                  />
                  <meshStandardMaterial color={def.outfitColor} roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.12, 0]} rotation={[0.1, 0, 0]}>
                  <boxGeometry args={[0.09, 0.16, 0.52]} />
                  <meshStandardMaterial color="#FFD43B" roughness={0.4} />
                </mesh>
                <mesh position={[0, -0.02, -0.29]}>
                  <boxGeometry args={[0.34, 0.09, 0.1]} />
                  <meshStandardMaterial color="#20252B" roughness={0.2} />
                </mesh>
              </group>
            )}

            {def.hatStyle === 'goggles' && (
              <group position={[0, 0.2, -0.18]}>
                <mesh position={[0, 0, 0.16]}>
                  <cylinderGeometry args={[0.29, 0.29, 0.07, 16]} />
                  <meshStandardMaterial color="#20252B" roughness={0.7} />
                </mesh>
                {[-0.09, 0.09].map((gx, gi) => (
                  <group key={gi} position={[gx, 0.02, -0.06]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.075, 0.075, 0.07, 12]} />
                      <meshStandardMaterial color="#FFD43B" roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0, -0.038]}>
                      <circleGeometry args={[0.055, 12]} />
                      <meshStandardMaterial color="#53C7EC" roughness={0.15} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}

            {def.hatStyle === 'safari' && (
              <group position={[0, 0.24, 0]}>
                <mesh castShadow={castShadow}>
                  <cylinderGeometry args={[0.42, 0.46, 0.045, 16]} />
                  <meshStandardMaterial color="#F4D58D" roughness={0.75} />
                </mesh>
                <mesh position={[0, 0.1, 0]} castShadow={castShadow}>
                  <cylinderGeometry args={[0.2, 0.25, 0.18, 12]} />
                  <meshStandardMaterial color="#F4D58D" roughness={0.75} />
                </mesh>
                <mesh position={[0, 0.04, 0]}>
                  <cylinderGeometry args={[0.255, 0.255, 0.05, 12]} />
                  <meshStandardMaterial color={def.outfitColor} roughness={0.7} />
                </mesh>
              </group>
            )}
          </group>
        </group>
      </group>
    );
  },
);
