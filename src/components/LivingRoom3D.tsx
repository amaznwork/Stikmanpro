import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {ContactShadows, Outlines, RoundedBox, SoftShadows} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {
  createBraidedRugTexture,
  createClockFaceTexture,
  createFurnitureWoodTexture,
  createKnitSweaterTexture,
  createMiniMinimalArtTexture,
  createMiniPineArtTexture,
  createPlaidCurtainTextures,
  createRadiatorValveTexture,
  createSnowyNightBackdropTexture,
  createWainscotingTexture,
  createWallpaperTexture,
  createWindowFrostTexture,
  createWoodFloorTextures,
  loadWifePortraitTexture,
} from './roomTextures';

export interface LivingRoom3DProps {
  /** Optional custom camera position override for future shots. */
  cameraPosition?: [number, number, number];
  /** Optional custom camera lookAt target override for future shots. */
  cameraTarget?: [number, number, number];
  /** Optional children (e.g. 2D/3D props or characters in later steps). */
  children?: React.ReactNode;
}

// Intimate ~20% closer diagonal framing: hanging lamp cropped cleanly from the very top edge right above the window,
// full clock + radiator on left, full wide shelf + wife portrait + mini frames on right, braided rug cropped at bottom.
const DEFAULT_CAMERA_POS: [number, number, number] = [-0.78, 2.18, 6.85];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [0.1, 1.56, -1.25];

const OUTLINE_COLOR = '#2b211e';
const OUTLINE_THICKNESS = 0.015;

/**
 * Sets deterministic camera position and target synchronously before capture.
 */
const CameraRig: React.FC<{
  position: [number, number, number];
  target: [number, number, number];
}> = ({position, target}) => {
  const {camera, invalidate} = useThree();

  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, position, target]);

  return null;
};

/**
 * True wavy 3D fabric curtain valance with real displaced sinusoidal folds & scalloped bottom hem.
 */
const WavyCurtainValance: React.FC<{
  width: number;
  height: number;
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}> = ({width, height, map, bumpMap}) => {
  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(width, height, 64, 16);
    const pos = geom.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + width / 2) / width; // 0..1 across curtain width
      const v = (height / 2 - y) / height; // 0 at top rod, 1 at bottom hem

      // Real 3D vertical curtain folds growing deeper from top gather to bottom hem
      const foldWave = Math.sin(u * Math.PI * 13) * (0.018 + v * 0.044);
      const secondaryWave = Math.cos(u * Math.PI * 6.5) * (0.006 + v * 0.012);
      const z = foldWave + secondaryWave;

      // Gentle scalloped pleated hem along the bottom edge
      const scallop = Math.pow(v, 2) * (Math.abs(Math.sin(u * Math.PI * 6.5)) * 0.055 - 0.025);
      pos.setY(i, y - scallop);
      pos.setZ(i, z);
    }

    geom.computeVertexNormals();
    return geom;
  }, [width, height]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        map={map}
        bumpMap={bumpMap}
        bumpScale={0.012}
        roughness={0.92}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

/**
 * Many small deterministic falling snow particles confined strictly inside the window pane (behind the glass).
 */
const FallingSnow: React.FC<{frame: number; width: number; height: number}> = ({
  frame,
  width,
  height,
}) => {
  const flakes = useMemo(() => {
    const items: Array<{
      x0: number;
      y0: number;
      z: number;
      speed: number;
      swayAmp: number;
      swayFreq: number;
      phase: number;
      size: number;
      opacity: number;
    }> = [];
    const safeW = width - 0.14;
    for (let i = 0; i < 110; i++) {
      const s1 = Math.sin(i * 12.9898 + 0.3) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.7) * 28461.231;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164 + 3.1) * 19283.719;
      const r3 = s3 - Math.floor(s3);

      items.push({
        x0: (r1 - 0.5) * safeW,
        y0: r2 * (height - 0.1),
        z: -0.036 + r3 * 0.024, // Strictly between backdrop (-0.045) and glass (+0.008)
        speed: 0.006 + r3 * 0.008,
        swayAmp: 0.025 + r1 * 0.035,
        swayFreq: 0.03 + r2 * 0.035,
        phase: r1 * Math.PI * 2,
        size: 0.009 + r2 * 0.013,
        opacity: 0.65 + r3 * 0.3,
      });
    }
    return items;
  }, [width, height]);

  const halfW = width / 2 - 0.04;
  const halfH = height / 2 - 0.04;

  return (
    <group>
      {flakes.map((f, idx) => {
        const ySpan = height - 0.08;
        const y = -halfH + (((f.y0 - frame * f.speed) % ySpan) + ySpan) % ySpan;
        const rawX = f.x0 + Math.sin(frame * f.swayFreq + f.phase) * f.swayAmp;
        const x = Math.max(-halfW, Math.min(halfW, rawX));
        return (
          <mesh key={idx} position={[x, y, f.z]}>
            <sphereGeometry args={[f.size, 6, 6]} />
            <meshBasicMaterial color="#f2f6ff" transparent opacity={f.opacity} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * Stylized honey-oak wooden dining chair with Outlines and optional draped vivid yellow knit sweater.
 */
const WoodenChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  withSweater?: boolean;
  woodTexture: THREE.CanvasTexture;
  knitTexture?: THREE.CanvasTexture;
}> = ({position, rotationY = 0, withSweater = false, woodTexture, knitTexture}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Seat plank */}
      <RoundedBox args={[0.64, 0.085, 0.6]} radius={0.032} smoothness={4} position={[0, 0.54, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={woodTexture} color="#e6c49d" roughness={0.68} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>

      {/* Four rounded legs */}
      {[
        [-0.24, 0.27, -0.22],
        [0.24, 0.27, -0.22],
        [-0.24, 0.27, 0.22],
        [0.24, 0.27, 0.22],
      ].map((pos, idx) => (
        <RoundedBox
          key={idx}
          args={[0.072, 0.54, 0.072]}
          radius={0.024}
          smoothness={3}
          position={pos as [number, number, number]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={woodTexture} color="#d6b088" roughness={0.72} />
          <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
      ))}

      {/* Leg stretchers */}
      <RoundedBox args={[0.48, 0.048, 0.048]} radius={0.016} smoothness={2} position={[0, 0.18, -0.22]} castShadow>
        <meshStandardMaterial map={woodTexture} color="#d6b088" roughness={0.74} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.048, 0.048]} radius={0.016} smoothness={2} position={[0, 0.18, 0.22]} castShadow>
        <meshStandardMaterial map={woodTexture} color="#d6b088" roughness={0.74} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>

      {/* Backrest side stiles */}
      <RoundedBox args={[0.075, 0.74, 0.075]} radius={0.026} smoothness={3} position={[-0.25, 0.92, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial map={woodTexture} color="#e6c49d" roughness={0.68} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>
      <RoundedBox args={[0.075, 0.74, 0.075]} radius={0.026} smoothness={3} position={[0.25, 0.92, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial map={woodTexture} color="#e6c49d" roughness={0.68} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>

      {/* Top rail */}
      <RoundedBox args={[0.62, 0.115, 0.085]} radius={0.038} smoothness={4} position={[0, 1.26, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial map={woodTexture} color="#e6c49d" roughness={0.65} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>

      {/* Vertical backrest slats */}
      {[-0.1, 0, 0.1].map((sx, idx) => (
        <RoundedBox
          key={idx}
          args={[0.056, 0.64, 0.042]}
          radius={0.016}
          smoothness={2}
          position={[sx, 0.89, -0.24]}
          castShadow
        >
          <meshStandardMaterial map={woodTexture} color="#d6b088" roughness={0.72} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.8} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
      ))}

      {/* Vivid warm yellow knitted sweater (#f2c438) draped naturally with hanging sleeves */}
      {withSweater && (
        <group position={[0.02, 0.98, -0.22]} rotation={[0.04, 0.06, -0.04]}>
          <RoundedBox args={[0.58, 0.17, 0.19]} radius={0.07} smoothness={4} position={[0, 0.29, 0.01]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f6cc46" roughness={0.92} />
            <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
          </RoundedBox>

          <RoundedBox args={[0.54, 0.56, 0.095]} radius={0.045} smoothness={4} position={[0, 0.01, 0.085]} rotation={[-0.08, 0, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.92} />
            <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
          </RoundedBox>

          <RoundedBox args={[0.54, 0.54, 0.09]} radius={0.045} smoothness={4} position={[-0.01, 0.01, -0.085]} rotation={[0.09, 0, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#e8b82e" roughness={0.94} />
            <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
          </RoundedBox>

          {/* Left hanging sleeve */}
          <group position={[-0.27, 0.18, 0.06]} rotation={[0.14, 0.12, 0.22]}>
            <RoundedBox args={[0.15, 0.32, 0.115]} radius={0.052} smoothness={4} position={[0, -0.1, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.92} />
              <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
            </RoundedBox>
            <RoundedBox args={[0.135, 0.28, 0.105]} radius={0.048} smoothness={4} position={[-0.04, -0.34, 0.03]} rotation={[0.08, 0, -0.14]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f5ca45" roughness={0.92} />
              <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
            </RoundedBox>
          </group>

          {/* Right hanging sleeve */}
          <group position={[0.28, 0.17, 0.05]} rotation={[-0.08, -0.12, -0.26]}>
            <RoundedBox args={[0.15, 0.34, 0.115]} radius={0.052} smoothness={4} position={[0, -0.11, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.92} />
              <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
            </RoundedBox>
            <RoundedBox args={[0.135, 0.3, 0.105]} radius={0.048} smoothness={4} position={[0.04, -0.37, 0.04]} rotation={[0.12, 0, 0.16]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f6cc4a" roughness={0.92} />
              <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
            </RoundedBox>
          </group>

          {/* Ribbed collar fold */}
          <mesh position={[0, 0.35, 0.05]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
            <torusGeometry args={[0.095, 0.032, 10, 20]} />
            <meshStandardMaterial color="#e6b62c" roughness={0.94} />
            <Outlines thickness={OUTLINE_THICKNESS * 0.8} color={OUTLINE_COLOR} screenspace />
          </mesh>
        </group>
      )}
    </group>
  );
};

/**
 * Vintage white cast-iron radiator with Outlines and a round numbered thermostatic valve (0–5).
 */
const WhiteRadiator: React.FC<{
  position: [number, number, number];
  valveTexture: THREE.CanvasTexture;
}> = ({position, valveTexture}) => {
  const finCount = 8;
  const finSpacing = 0.096;
  const startX = -((finCount - 1) * finSpacing) / 2;

  return (
    <group position={position}>
      {/* Horizontal collector pipes */}
      <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.84, 12]} />
        <meshStandardMaterial color="#ece9e1" roughness={0.45} metalness={0.08} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
      </mesh>
      <mesh position={[0, -0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.84, 12]} />
        <meshStandardMaterial color="#ece9e1" roughness={0.45} metalness={0.08} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
      </mesh>

      {/* Rounded vertical fins with Outlines */}
      {Array.from({length: finCount}).map((_, i) => (
        <RoundedBox
          key={i}
          args={[0.062, 0.72, 0.17]}
          radius={0.026}
          smoothness={3}
          position={[startX + i * finSpacing, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#f2efe8" roughness={0.42} metalness={0.06} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.8} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
      ))}

      {/* Round numbered thermostatic valve on the right upper pipe */}
      <group position={[0.47, 0.28, 0.03]}>
        {/* Brass union nut & stem */}
        <mesh position={[-0.035, 0, -0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.08, 8]} />
          <meshStandardMaterial color="#c99c4a" roughness={0.35} metalness={0.65} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.7} color={OUTLINE_COLOR} screenspace />
        </mesh>
        {/* Chunky round white valve knob facing slightly forward */}
        <mesh position={[0.035, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.072, 0.068, 0.055, 22]} />
          <meshStandardMaterial color="#f2eee4" roughness={0.42} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </mesh>
        {/* Printed 0–5 numbered valve dial face */}
        <mesh position={[0.035, 0, 0.05]}>
          <circleGeometry args={[0.064, 24]} />
          <meshStandardMaterial map={valveTexture} roughness={0.45} />
        </mesh>
      </group>

      {/* Floor feet */}
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[-0.33, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#e0ddd4" roughness={0.5} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[0.33, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#e0ddd4" roughness={0.5} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>
    </group>
  );
};

/**
 * Ceramic mug with stylized Outlines resting on the wooden table.
 */
const CeramicMug: React.FC<{position: [number, number, number]}> = ({position}) => {
  return (
    <group position={position}>
      {/* Mug body */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.076, 0.07, 0.18, 24]} />
        <meshStandardMaterial color="#f5efe4" roughness={0.28} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </mesh>
      {/* Decorative muted blue band */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.078, 0.075, 0.04, 24]} />
        <meshStandardMaterial color="#5e7ba0" roughness={0.35} />
      </mesh>
      {/* Rounded lip */}
      <mesh position={[0, 0.178, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.07, 0.009, 10, 24]} />
        <meshStandardMaterial color="#fbf7f0" roughness={0.25} />
      </mesh>
      {/* Warm tea/coffee surface */}
      <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.065, 20]} />
        <meshStandardMaterial color="#4a2818" roughness={0.18} metalness={0.1} />
      </mesh>
      {/* Curved handle */}
      <mesh position={[0.076, 0.092, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.046, 0.014, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#f5efe4" roughness={0.28} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
      </mesh>
    </group>
  );
};

/**
 * Matte black metal L-bracket supporting the wooden wall shelf.
 */
const MetalLBracket: React.FC<{position: [number, number, number]}> = ({position}) => {
  return (
    <group position={position}>
      {/* Vertical wall plate */}
      <RoundedBox args={[0.046, 0.24, 0.022]} radius={0.006} smoothness={2} position={[0, -0.12, -0.11]} castShadow>
        <meshStandardMaterial color="#262426" roughness={0.45} metalness={0.58} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.7} color="#141010" screenspace />
      </RoundedBox>
      {/* Horizontal shelf arm */}
      <RoundedBox args={[0.046, 0.022, 0.23]} radius={0.006} smoothness={2} position={[0, -0.012, -0.005]} castShadow>
        <meshStandardMaterial color="#262426" roughness={0.45} metalness={0.58} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.7} color="#141010" screenspace />
      </RoundedBox>
      {/* Diagonal support strut */}
      <mesh position={[0, -0.1, -0.015]} rotation={[Math.PI / 4, 0, 0]} castShadow>
        <boxGeometry args={[0.026, 0.21, 0.018]} />
        <meshStandardMaterial color="#2c292b" roughness={0.48} metalness={0.55} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.65} color="#141010" screenspace />
      </mesh>
    </group>
  );
};

/**
 * Sharpened yellow wooden pencil resting on the shelf beside the portrait frame.
 */
const WoodenPencil: React.FC<{position: [number, number, number]; rotationY?: number}> = ({
  position,
  rotationY = 0.26,
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Hexagonal yellow barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.013, 0.013, 0.24, 6]} />
        <meshStandardMaterial color="#e8b832" roughness={0.5} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.55} color={OUTLINE_COLOR} screenspace />
      </mesh>
      {/* Metal ferrule */}
      <mesh position={[-0.132, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0135, 0.0135, 0.026, 12]} />
        <meshStandardMaterial color="#c4c8cf" roughness={0.3} metalness={0.75} />
      </mesh>
      {/* Pink eraser */}
      <mesh position={[-0.155, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.013, 0.013, 0.024, 12]} />
        <meshStandardMaterial color="#e69098" roughness={0.8} />
      </mesh>
      {/* Sharpened wood cone */}
      <mesh position={[0.138, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <coneGeometry args={[0.013, 0.038, 12]} />
        <meshStandardMaterial color="#e2c092" roughness={0.75} />
      </mesh>
      {/* Dark graphite tip */}
      <mesh position={[0.156, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.005, 0.014, 10]} />
        <meshStandardMaterial color="#252224" roughness={0.4} />
      </mesh>
    </group>
  );
};

/**
 * Hanging conical pendant lamp cropped from the top edge of the screen right above the window,
 * casting an intense warm golden spotlight (#ffaa55, intensity 4.5, angle 0.65, penumbra 0.8) onto the table.
 */
const PendantLamp: React.FC<{
  position: [number, number, number];
  targetRef: React.RefObject<THREE.Object3D | null>;
}> = ({position, targetRef}) => {
  const spotRef = useRef<THREE.SpotLight>(null);

  useEffect(() => {
    if (spotRef.current && targetRef.current) {
      spotRef.current.target = targetRef.current;
      spotRef.current.target.updateMatrixWorld();
    }
  }, [targetRef]);

  return (
    <group position={position}>
      {/* Short cord rising straight past the top edge */}
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.4, 10]} />
        <meshStandardMaterial color="#2b211e" roughness={0.7} />
      </mesh>

      {/* Warm brass lamp cap */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.125, 0.16, 18]} />
        <meshStandardMaterial color="#cfa04e" roughness={0.38} metalness={0.55} />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </mesh>

      {/* Warm brown conical outer shade with crisp Outline */}
      <mesh position={[0, -0.1, 0]} castShadow>
        <coneGeometry args={[0.56, 0.4, 32, 1, true]} />
        <meshStandardMaterial
          color="#7d4c32"
          emissive="#4a2614"
          emissiveIntensity={0.28}
          roughness={0.56}
          side={THREE.FrontSide}
        />
        <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
      </mesh>

      {/* Brightly illuminated warm golden-cream interior shade */}
      <mesh position={[0, -0.105, 0]}>
        <coneGeometry args={[0.55, 0.39, 32, 1, true]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffb65c"
          emissiveIntensity={1.9}
          roughness={0.35}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Brass lower rim ring */}
      <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.555, 0.017, 10, 32]} />
        <meshStandardMaterial color="#d4a450" roughness={0.35} metalness={0.55} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.7} color={OUTLINE_COLOR} screenspace />
      </mesh>

      {/* Warm glowing incandescent bulb */}
      <mesh position={[0, -0.19, 0]}>
        <sphereGeometry args={[0.105, 16, 16]} />
        <meshBasicMaterial color="#fff7de" />
      </mesh>

      {/* Intense golden spotlight carving a warm central pool of light while upper corners rest in soft twilight */}
      <spotLight
        ref={spotRef}
        position={[0, -0.25, 0]}
        color="#ffaa55"
        intensity={4.5}
        distance={13}
        decay={0.32}
        angle={0.65}
        penumbra={0.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0001}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />

      {/* Soft local warm glow right below the lamp shade for natural indirect room warmth */}
      <pointLight
        position={[0, -0.38, 0.38]}
        color="#ffc57d"
        intensity={1.35}
        distance={6.2}
        decay={1.1}
      />
    </group>
  );
};

/**
 * Interior 3D scene contents rendered inside Remotion's ThreeCanvas.
 */
const LivingRoomScene: React.FC<{
  frame: number;
  wifePortraitTex: THREE.CanvasTexture | null;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}> = ({frame, wifePortraitTex, cameraPosition, cameraTarget}) => {
  const lampTargetRef = useRef<THREE.Object3D>(null);
  const windowLightRef = useRef<THREE.SpotLight>(null);
  const windowTargetRef = useRef<THREE.Object3D>(null);

  const textures = useMemo(() => {
    const wallpaper = createWallpaperTexture();
    const wainscoting = createWainscotingTexture();
    const woodFloor = createWoodFloorTextures();
    const furnitureWood = createFurnitureWoodTexture('#c28b56');
    const rug = createBraidedRugTexture();
    const curtain = createPlaidCurtainTextures();
    const windowFrost = createWindowFrostTexture();
    const knit = createKnitSweaterTexture();
    const clockFace = createClockFaceTexture();
    const radiatorValve = createRadiatorValveTexture();
    const miniPineArt = createMiniPineArtTexture();
    const miniMinimalArt = createMiniMinimalArtTexture();
    const nightBackdrop = createSnowyNightBackdropTexture();
    return {
      wallpaper,
      wainscoting,
      woodFloor,
      furnitureWood,
      rug,
      curtain,
      windowFrost,
      knit,
      clockFace,
      radiatorValve,
      miniPineArt,
      miniMinimalArt,
      nightBackdrop,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.wallpaper.dispose();
      textures.wainscoting.dispose();
      textures.woodFloor.map.dispose();
      textures.woodFloor.bumpMap.dispose();
      textures.furnitureWood.dispose();
      textures.rug.dispose();
      textures.curtain.map.dispose();
      textures.curtain.bumpMap.dispose();
      textures.windowFrost.dispose();
      textures.knit.dispose();
      textures.clockFace.dispose();
      textures.radiatorValve.dispose();
      textures.miniPineArt.dispose();
      textures.miniMinimalArt.dispose();
      textures.nightBackdrop.dispose();
    };
  }, [textures]);

  useEffect(() => {
    if (windowLightRef.current && windowTargetRef.current) {
      windowLightRef.current.target = windowTargetRef.current;
      windowLightRef.current.target.updateMatrixWorld();
    }
  }, []);

  // Room dimensions (lower cozy ceiling height = 3.92)
  const backZ = -2.15;
  const sideX = 3.15;
  const ceilingY = 3.92;
  const wainscotH = 1.16;
  const wainscotTrim = '#526d8f';

  // Window opening bounds on the back wall
  const winW = 1.62;
  const winH = 1.74;
  const winCenterY = 2.46;
  const winBottom = winCenterY - winH / 2; // 1.59
  const winTop = winCenterY + winH / 2; // 3.33
  const winHalfW = winW / 2; // 0.81

  return (
    <>
      <color attach="background" args={['#2b3552']} />
      <CameraRig position={cameraPosition} target={cameraTarget} />
      <SoftShadows size={24} samples={12} focus={0.55} />

      {/* ================= ATMOSPHERIC WARM / COOL GRADIENT LIGHTING ================= */}
      {/* Nocturnal bluish ambient (#3a4666, intensity 0.35) keeping upper corners in cozy cool penumbra */}
      <ambientLight color="#3a4666" intensity={0.35} />

      {/* Subtle nocturnal cool-sky / warm-wood bounce */}
      <hemisphereLight args={['#5e76a8', '#422c1c', 0.22]} />

      {/* Invisible light targets */}
      <object3D ref={lampTargetRef} position={[0.04, 0.65, -0.52]} />
      <object3D ref={windowTargetRef} position={[0.05, 0.9, 0.35]} />

      {/* Cool winter evening moonlight streaming softly through the frosted window */}
      <spotLight
        ref={windowLightRef}
        position={[0, 2.75, -3.45]}
        color="#6e92ff"
        intensity={1.75}
        distance={10}
        decay={0.45}
        angle={0.82}
        penumbra={0.9}
      />
      <pointLight position={[0, 2.45, -2.5]} color="#7a9cff" intensity={0.85} distance={4.5} decay={0.85} />

      {/* Hanging conical pendant lamp cropped cleanly right from the very top edge directly above the window */}
      <PendantLamp position={[0.04, 4.02, -0.52]} targetRef={lampTargetRef} />

      {/* Warm indirect tabletop bounce light lifting the ceramic mug, yellow sweater & pastel-blue wainscoting */}
      <pointLight
        position={[0.05, 1.32, 1.25]}
        color="#ffe2bc"
        intensity={1.35}
        distance={7.5}
        decay={0.95}
      />

      {/* ================= INTENSE SOFT CONTACT SHADOWS ================= */}
      {/* Floor contact shadows under table, chairs & radiator */}
      <ContactShadows
        position={[0, 0.008, -0.45]}
        opacity={0.55}
        width={6.8}
        height={4.4}
        blur={2.0}
        far={2.2}
        color="#1d110a"
      />
      {/* Tabletop contact shadows strictly matching tabletop bounds under the ceramic mug */}
      <ContactShadows
        position={[0, 0.981, -0.52]}
        opacity={0.58}
        width={1.48}
        height={0.9}
        blur={1.5}
        far={0.45}
        color="#24130a"
      />
      {/* Shelf contact shadows strictly matching shelf bounds under books, portrait frame & pencil */}
      <ContactShadows
        position={[1.54, 1.422, backZ + 0.24]}
        opacity={0.6}
        width={1.58}
        height={0.31}
        blur={1.4}
        far={0.8}
        color="#24130a"
      />

      {/* ================= RICH WOOD FLOORBOARDS & FOREGROUND BRAIDED RUG ================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.0]} receiveShadow>
        <planeGeometry args={[10.5, 12.0]} />
        <meshStandardMaterial
          map={textures.woodFloor.map}
          bumpMap={textures.woodFloor.bumpMap}
          bumpScale={0.022}
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* Circular braided multicolor rug in foreground, cropped cleanly by bottom screen edge */}
      <mesh position={[-0.22, 0.015, 2.15]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.7, 0.024, 48]} />
        <meshStandardMaterial map={textures.rug} roughness={0.93} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.8} color={OUTLINE_COLOR} screenspace />
      </mesh>

      {/* ================= ARCHITECTURE (VINTAGE WALLPAPER, PASTEL BLUE WAINSCOTING & LOWER CEILING) ================= */}
      {/* Single unified back wall plane behind window trim for distortion-free wallpaper pattern */}
      <mesh position={[0, (wainscotH + ceilingY + 0.5) / 2, backZ - 0.06]} receiveShadow>
        <planeGeometry args={[sideX * 2 + 0.4, ceilingY + 0.5 - wainscotH]} />
        <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.9} />
      </mesh>

      {/* Lower ceiling soffit & warm crown molding */}
      <mesh position={[0, ceilingY + 0.28, 0.4]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[sideX * 2 + 0.5, 6.2]} />
        <meshStandardMaterial color="#d8ceb9" roughness={0.92} />
      </mesh>
      <RoundedBox args={[sideX * 2 + 0.2, 0.1, 0.12]} radius={0.025} smoothness={2} position={[0, ceilingY + 0.2, backZ + 0.06]} receiveShadow>
        <meshStandardMaterial color="#a68a6c" roughness={0.78} />
      </RoundedBox>

      {/* Back wall vertical paneled pastel-blue wainscoting */}
      <RoundedBox
        args={[sideX * 2 + 0.2, wainscotH, 0.16]}
        radius={0.015}
        smoothness={2}
        position={[0, wainscotH / 2, backZ + 0.01]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.wainscoting} color="#c2d8f2" roughness={0.72} />
      </RoundedBox>
      {/* Chair rail molding atop wainscoting */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.08, 0.09]}
        radius={0.026}
        smoothness={3}
        position={[0, wainscotH + 0.02, backZ + 0.09]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.68} />
        <Outlines thickness={OUTLINE_THICKNESS * 0.65} color={OUTLINE_COLOR} screenspace />
      </RoundedBox>
      {/* Floor baseboard */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.11, 0.08]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.055, backZ + 0.09]}
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.7} />
      </RoundedBox>

      {/* Left & Right side walls framing cozy twilight corners */}
      <group position={[-sideX, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + ceilingY + 0.5) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, ceilingY + 0.5 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.92} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial map={textures.wainscoting} color="#c2d8f2" roughness={0.74} />
        </mesh>
        <RoundedBox args={[8.4, 0.08, 0.09]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.72} />
        </RoundedBox>
      </group>

      <group position={[sideX, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + ceilingY + 0.5) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, ceilingY + 0.5 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.92} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial map={textures.wainscoting} color="#c2d8f2" roughness={0.74} />
        </mesh>
        <RoundedBox args={[8.4, 0.08, 0.09]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.72} />
        </RoundedBox>
      </group>

      {/* ================= LARGE WINDOW, FROSTED GLASS & TRUE WAVY 3D CURTAIN ================= */}
      <group position={[-0.08, winCenterY, backZ]}>
        {/* Distant blurred snowy houses & trees framed cleanly inside the window recess */}
        <mesh position={[0, 0, -0.045]}>
          <planeGeometry args={[winW, winH]} />
          <meshBasicMaterial map={textures.nightBackdrop} />
        </mesh>

        {/* Falling snow particles confined strictly inside the window pane behind the frosted glass */}
        <FallingSnow frame={frame} width={winW} height={winH} />

        {/* Handcrafted honey-oak wooden window frame with Outlines */}
        <RoundedBox args={[winW + 0.22, 0.12, 0.2]} radius={0.03} smoothness={3} position={[0, winH / 2 + 0.04, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e0be96" roughness={0.66} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[winW + 0.32, 0.115, 0.3]} radius={0.032} smoothness={3} position={[0, -winH / 2 - 0.04, 0.08]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e0be96" roughness={0.64} />
          <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.12, winH + 0.14, 0.2]} radius={0.028} smoothness={3} position={[-winHalfW - 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e0be96" roughness={0.66} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.12, winH + 0.14, 0.2]} radius={0.028} smoothness={3} position={[winHalfW + 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e0be96" roughness={0.66} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>

        {/* Window mullions */}
        <RoundedBox args={[0.058, winH, 0.075]} radius={0.016} smoothness={2} position={[0, 0, 0.02]} castShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#cca67c" roughness={0.68} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[winW, 0.058, 0.075]} radius={0.016} smoothness={2} position={[0, -0.05, 0.02]} castShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#cca67c" roughness={0.68} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.75} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>

        {/* Glass pane with subtle specular reflections + translucent frost & condensation droplets at edges */}
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[winW, winH]} />
          <meshPhysicalMaterial
            map={textures.windowFrost}
            color="#e4eeff"
            transparent
            opacity={0.76}
            roughness={0.12}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.08}
            reflectivity={0.9}
          />
        </mesh>

        {/* True wavy 3D fabric valance with real folds & thread-textured plaid */}
        <group position={[0, winH / 2 - 0.13, 0.16]}>
          {/* Wooden curtain rod */}
          <mesh position={[0, 0.21, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, winW + 0.44, 14]} />
            <meshStandardMaterial color="#7d4f32" roughness={0.6} />
            <Outlines thickness={OUTLINE_THICKNESS * 0.65} color={OUTLINE_COLOR} screenspace />
          </mesh>
          <mesh position={[-(winHalfW + 0.23), 0.21, 0]} castShadow>
            <sphereGeometry args={[0.048, 14, 14]} />
            <meshStandardMaterial color="#7d4f32" roughness={0.58} />
            <Outlines thickness={OUTLINE_THICKNESS * 0.65} color={OUTLINE_COLOR} screenspace />
          </mesh>
          <mesh position={[winHalfW + 0.23, 0.21, 0]} castShadow>
            <sphereGeometry args={[0.048, 14, 14]} />
            <meshStandardMaterial color="#7d4f32" roughness={0.58} />
            <Outlines thickness={OUTLINE_THICKNESS * 0.65} color={OUTLINE_COLOR} screenspace />
          </mesh>

          {/* Displaced 3D wavy cloth mesh */}
          <group position={[0, -0.02, 0.015]}>
            <WavyCurtainValance
              width={winW + 0.28}
              height={0.44}
              map={textures.curtain.map}
              bumpMap={textures.curtain.bumpMap}
            />
          </group>
        </group>
      </group>

      {/* ================= LEFT WALL: LARGE CARTOON CLOCK (1–12 AT 6:00) & RADIATOR WITH NUMBERED VALVE ================= */}
      <group position={[-1.44, 2.66, backZ + 0.04]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.43, 0.44, 0.1, 36]} />
          <meshStandardMaterial map={textures.furnitureWood} color="#c49464" roughness={0.58} />
          <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <torusGeometry args={[0.38, 0.017, 12, 36]} />
          <meshStandardMaterial color="#d8ae58" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.053]}>
          <circleGeometry args={[0.375, 36]} />
          <meshStandardMaterial map={textures.clockFace} roughness={0.55} />
        </mesh>
      </group>

      <WhiteRadiator position={[-1.4, 0.48, backZ + 0.19]} valveTexture={textures.radiatorValve} />

      {/* ================= RIGHT WALL ABOVE SHELF: TWO SMALL DECORATIVE FRAMED PICTURES ================= */}
      {/* Small frame #1: Snowy pine tree illustration */}
      <group position={[1.18, 2.86, backZ + 0.04]}>
        <RoundedBox args={[0.38, 0.46, 0.04]} radius={0.015} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#aa774a" roughness={0.6} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.3, 0.38]} />
          <meshStandardMaterial map={textures.miniPineArt} roughness={0.5} />
        </mesh>
      </group>

      {/* Small frame #2: Minimalist botanical/terracotta print */}
      <group position={[1.72, 2.74, backZ + 0.04]}>
        <RoundedBox args={[0.36, 0.36, 0.04]} radius={0.015} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#3c3430" roughness={0.58} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.29, 0.29]} />
          <meshStandardMaterial map={textures.miniMinimalArt} roughness={0.5} />
        </mesh>
      </group>

      {/* ================= RIGHT WALL SHELF: BLACK METAL L-BRACKETS, 6 VARIED BOOKS, LARGE WIFE PORTRAIT & PENCIL ================= */}
      <group position={[1.54, 1.38, backZ + 0.22]}>
        {/* Wooden shelf plank with grain & Outlines */}
        <RoundedBox args={[1.64, 0.078, 0.34]} radius={0.024} smoothness={3} position={[0, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e2bf98" roughness={0.66} />
          <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>

        {/* Black metal L-brackets underneath the wooden shelf */}
        <MetalLBracket position={[-0.56, -0.04, 0]} />
        <MetalLBracket position={[0.56, -0.04, 0]} />

        {/* 6 varied muted-color hardcover books of different thicknesses & heights */}
        <RoundedBox args={[0.105, 0.42, 0.23]} radius={0.016} smoothness={2} position={[-0.7, 0.249, -0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#a64b46" roughness={0.82} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.07, 0.34, 0.21]} radius={0.014} smoothness={2} position={[-0.612, 0.209, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#587a68" roughness={0.82} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.12, 0.45, 0.23]} radius={0.016} smoothness={2} position={[-0.515, 0.264, -0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#4a6385" roughness={0.82} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.084, 0.37, 0.21]} radius={0.014} smoothness={2} position={[-0.412, 0.224, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5d7a" roughness={0.84} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        <RoundedBox args={[0.062, 0.31, 0.2]} radius={0.012} smoothness={2} position={[-0.336, 0.194, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#d9ccb4" roughness={0.85} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        {/* 6th book leaning gently against the stack */}
        <RoundedBox
          args={[0.095, 0.38, 0.22]}
          radius={0.016}
          smoothness={2}
          position={[-0.224, 0.223, -0.01]}
          rotation={[0, 0, -0.18]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#cf9a3c" roughness={0.82} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>

        {/* Pencil resting on the wooden shelf right next to the portrait frame */}
        <WoodenPencil position={[0.03, 0.053, 0.085]} rotationY={0.28} />

        {/* Large framed wife portrait (warm OldManCharacter style, NO glasses, fluffy gray hair, yellow cardigan + purple blouse) */}
        <group position={[0.38, 0.405, -0.01]} rotation={[-0.07, -0.2, 0]}>
          <RoundedBox args={[0.58, 0.72, 0.055]} radius={0.024} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial map={textures.furnitureWood} color="#c28e5c" roughness={0.55} />
            <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
          </RoundedBox>
          <RoundedBox args={[0.49, 0.63, 0.06]} radius={0.012} smoothness={2}>
            <meshStandardMaterial color="#deb359" roughness={0.38} metalness={0.45} />
          </RoundedBox>
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[0.455, 0.59]} />
            {wifePortraitTex ? (
              <meshStandardMaterial map={wifePortraitTex} roughness={0.45} />
            ) : (
              <meshStandardMaterial color="#fbe68e" roughness={0.6} />
            )}
          </mesh>
        </group>
      </group>

      {/* ================= CENTER FURNITURE: HONEY-OAK TABLE, MUG & TWO CHAIRS WITH OUTLINES ================= */}
      <group position={[0, 0, -0.52]}>
        {/* Rounded honey-oak tabletop */}
        <RoundedBox args={[1.6, 0.115, 1.0]} radius={0.04} smoothness={4} position={[0, 0.92, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#e8c7a0" roughness={0.62} />
          <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        {/* Apron under tabletop */}
        <RoundedBox args={[1.36, 0.09, 0.78]} radius={0.022} smoothness={2} position={[0, 0.83, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.furnitureWood} color="#d4ae84" roughness={0.7} />
          <Outlines thickness={OUTLINE_THICKNESS * 0.85} color={OUTLINE_COLOR} screenspace />
        </RoundedBox>
        {/* Four rounded table legs */}
        {[
          [-0.64, 0.44, -0.35],
          [0.64, 0.44, -0.35],
          [-0.64, 0.44, 0.35],
          [0.64, 0.44, 0.35],
        ].map((pos, idx) => (
          <RoundedBox
            key={idx}
            args={[0.095, 0.88, 0.095]}
            radius={0.032}
            smoothness={3}
            position={pos as [number, number, number]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={textures.furnitureWood} color="#d4ae84" roughness={0.68} />
            <Outlines thickness={OUTLINE_THICKNESS} color={OUTLINE_COLOR} screenspace />
          </RoundedBox>
        ))}

        {/* Ceramic mug sitting on the tabletop */}
        <CeramicMug position={[0.26, 0.978, 0.1]} />
      </group>

      {/* Left honey-oak wooden chair */}
      <WoodenChair
        position={[-1.18, 0, -0.52]}
        rotationY={Math.PI / 2 - 0.16}
        woodTexture={textures.furnitureWood}
      />

      {/* Right honey-oak wooden chair with vivid yellow knitted sweater */}
      <WoodenChair
        position={[1.18, 0, -0.52]}
        rotationY={-Math.PI / 2 + 0.16}
        withSweater
        woodTexture={textures.furnitureWood}
        knitTexture={textures.knit}
      />
    </>
  );
};

export const LivingRoom3D: React.FC<LivingRoom3DProps> = ({
  cameraPosition = DEFAULT_CAMERA_POS,
  cameraTarget = DEFAULT_CAMERA_TARGET,
  children,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [wifePortraitTex, setWifePortraitTex] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const handle = delayRender('Loading SVG wife portrait texture');
    let disposed = false;
    let loadedTex: THREE.CanvasTexture | null = null;

    loadWifePortraitTexture()
      .then((tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        loadedTex = tex;
        setWifePortraitTex(tex);
        continueRender(handle);
      })
      .catch(() => {
        continueRender(handle);
      });

    return () => {
      disposed = true;
      if (loadedTex) {
        loadedTex.dispose();
      }
    };
  }, []);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: '#2b3552'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{
          fov: 42,
          near: 0.1,
          far: 60,
          position: cameraPosition,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <LivingRoomScene
          frame={frame}
          wifePortraitTex={wifePortraitTex}
          cameraPosition={cameraPosition}
          cameraTarget={cameraTarget}
        />
      </ThreeCanvas>
      {children}
    </div>
  );
};
