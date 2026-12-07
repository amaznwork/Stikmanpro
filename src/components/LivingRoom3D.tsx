import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {ContactShadows, RoundedBox, SoftShadows} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {
  createBraidedRugTexture,
  createClockFaceTexture,
  createKnitSweaterTexture,
  createPlaidValanceTexture,
  createWallpaperTexture,
  createWoodFloorTexture,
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

const DEFAULT_CAMERA_POS: [number, number, number] = [0, 3.68, 9.45];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 2.52, -1.05];

/**
 * Sets deterministic camera position and target on every frame.
 */
const CameraRig: React.FC<{
  position: [number, number, number];
  target: [number, number, number];
}> = ({position, target}) => {
  const {camera} = useThree();

  useEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
  }, [camera, position, target]);

  return null;
};

/**
 * Stylized snowy pine tree silhouette placed outside the living room window.
 */
const SnowyPine: React.FC<{
  position: [number, number, number];
  scale?: number;
  foliageColor?: string;
}> = ({position, scale = 1, foliageColor = '#182b47'}) => {
  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.7, 8]} />
        <meshStandardMaterial color="#1c1922" roughness={0.95} />
      </mesh>
      {/* Lower bough */}
      <mesh position={[0, 1.0, 0]}>
        <coneGeometry args={[0.72, 1.15, 7]} />
        <meshStandardMaterial color={foliageColor} roughness={0.9} />
      </mesh>
      {/* Lower snow cap */}
      <mesh position={[0, 1.24, 0]}>
        <coneGeometry args={[0.52, 0.48, 7]} />
        <meshStandardMaterial color="#dce8ff" emissive="#4866a8" emissiveIntensity={0.28} roughness={0.85} />
      </mesh>
      {/* Mid bough */}
      <mesh position={[0, 1.68, 0]}>
        <coneGeometry args={[0.55, 0.98, 7]} />
        <meshStandardMaterial color={foliageColor} roughness={0.9} />
      </mesh>
      {/* Mid snow cap */}
      <mesh position={[0, 1.9, 0]}>
        <coneGeometry args={[0.38, 0.42, 7]} />
        <meshStandardMaterial color="#e4eeff" emissive="#4866a8" emissiveIntensity={0.32} roughness={0.85} />
      </mesh>
      {/* Top bough */}
      <mesh position={[0, 2.26, 0]}>
        <coneGeometry args={[0.36, 0.75, 7]} />
        <meshStandardMaterial color={foliageColor} roughness={0.9} />
      </mesh>
      {/* Top snow cap */}
      <mesh position={[0, 2.45, 0]}>
        <coneGeometry args={[0.22, 0.34, 7]} />
        <meshStandardMaterial color="#eef4ff" emissive="#5c7cfa" emissiveIntensity={0.35} roughness={0.8} />
      </mesh>
    </group>
  );
};

/**
 * Deterministic falling snowflakes outside the window driven by Remotion frame.
 */
const FallingSnow: React.FC<{frame: number}> = ({frame}) => {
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
    }> = [];
    for (let i = 0; i < 48; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.7) * 28461.231;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164 + 3.1) * 19283.719;
      const r3 = s3 - Math.floor(s3);

      items.push({
        x0: (r1 - 0.5) * 2.5,
        y0: r2 * 2.6,
        z: -2.65 - r3 * 1.4,
        speed: 0.008 + r3 * 0.01,
        swayAmp: 0.05 + r1 * 0.08,
        swayFreq: 0.03 + r2 * 0.035,
        phase: r1 * Math.PI * 2,
        size: 0.018 + r2 * 0.02,
      });
    }
    return items;
  }, []);

  return (
    <group>
      {flakes.map((f, idx) => {
        const ySpan = 2.6;
        const y = 1.45 + (((f.y0 - frame * f.speed) % ySpan) + ySpan) % ySpan;
        const x = f.x0 + Math.sin(frame * f.swayFreq + f.phase) * f.swayAmp;
        return (
          <mesh key={idx} position={[x, y, f.z]}>
            <sphereGeometry args={[f.size, 8, 8]} />
            <meshBasicMaterial color="#eaf2ff" transparent opacity={0.85} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * Rounded wooden dining chair with optional knitted yellow sweater draped over the backrest.
 */
const WoodenChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  withSweater?: boolean;
  knitTexture?: THREE.CanvasTexture;
}> = ({position, rotationY = 0, withSweater = false, knitTexture}) => {
  const woodColor = '#8f5d38';
  const darkWood = '#75492a';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Seat cushion/plank */}
      <RoundedBox args={[0.62, 0.08, 0.58]} radius={0.03} smoothness={4} position={[0, 0.54, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </RoundedBox>

      {/* Four legs */}
      {[
        [-0.24, 0.27, -0.22],
        [0.24, 0.27, -0.22],
        [-0.24, 0.27, 0.22],
        [0.24, 0.27, 0.22],
      ].map((pos, idx) => (
        <RoundedBox
          key={idx}
          args={[0.068, 0.54, 0.068]}
          radius={0.022}
          smoothness={3}
          position={pos as [number, number, number]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={darkWood} roughness={0.72} />
        </RoundedBox>
      ))}

      {/* Leg stretchers */}
      <RoundedBox args={[0.48, 0.045, 0.045]} radius={0.015} smoothness={2} position={[0, 0.18, -0.22]} castShadow>
        <meshStandardMaterial color={darkWood} roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.045, 0.045]} radius={0.015} smoothness={2} position={[0, 0.18, 0.22]} castShadow>
        <meshStandardMaterial color={darkWood} roughness={0.75} />
      </RoundedBox>

      {/* Backrest side stiles */}
      <RoundedBox args={[0.07, 0.72, 0.07]} radius={0.025} smoothness={3} position={[-0.24, 0.91, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </RoundedBox>
      <RoundedBox args={[0.07, 0.72, 0.07]} radius={0.025} smoothness={3} position={[0.24, 0.91, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </RoundedBox>

      {/* Top curved-look rail */}
      <RoundedBox args={[0.6, 0.11, 0.08]} radius={0.035} smoothness={4} position={[0, 1.24, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.65} />
      </RoundedBox>

      {/* Mid vertical slats */}
      {[-0.1, 0, 0.1].map((sx, idx) => (
        <RoundedBox
          key={idx}
          args={[0.055, 0.62, 0.04]}
          radius={0.015}
          smoothness={2}
          position={[sx, 0.88, -0.24]}
          castShadow
        >
          <meshStandardMaterial color={darkWood} roughness={0.72} />
        </RoundedBox>
      ))}

      {/* Cozy yellow knitted sweater draped over the backrest */}
      {withSweater && (
        <group position={[0.02, 0.97, -0.22]} rotation={[0.04, 0.08, -0.05]}>
          {/* Top folded shoulder bridge resting over the chair rail */}
          <RoundedBox args={[0.56, 0.16, 0.18]} radius={0.065} smoothness={4} position={[0, 0.28, 0.01]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#ffe066" roughness={0.9} />
          </RoundedBox>

          {/* Front body drape hanging down inside the chair */}
          <RoundedBox args={[0.52, 0.56, 0.09]} radius={0.04} smoothness={4} position={[0, 0.01, 0.08]} rotation={[-0.08, 0, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f7d459" roughness={0.9} />
          </RoundedBox>

          {/* Back drape hanging behind the backrest */}
          <RoundedBox args={[0.52, 0.52, 0.085]} radius={0.04} smoothness={4} position={[-0.01, 0.02, -0.08]} rotation={[0.08, 0, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#ebd05c" roughness={0.92} />
          </RoundedBox>

          {/* Draped knitted left sleeve */}
          <RoundedBox args={[0.15, 0.44, 0.11]} radius={0.05} smoothness={4} position={[-0.27, 0.03, 0.06]} rotation={[0.12, 0.1, 0.18]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f5d156" roughness={0.9} />
          </RoundedBox>

          {/* Draped knitted right sleeve (cascading slightly lower) */}
          <RoundedBox args={[0.15, 0.48, 0.11]} radius={0.05} smoothness={4} position={[0.28, -0.02, 0.05]} rotation={[-0.06, -0.1, -0.22]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#fae06e" roughness={0.9} />
          </RoundedBox>

          {/* Soft ribbed collar detail */}
          <mesh position={[0, 0.34, 0.05]} rotation={[Math.PI / 2 - 0.2, 0, 0]} castShadow>
            <torusGeometry args={[0.095, 0.03, 10, 20]} />
            <meshStandardMaterial color="#f0c848" roughness={0.94} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/**
 * Vintage white cast-iron radiator mounted beneath the wall clock.
 */
const WhiteRadiator: React.FC<{position: [number, number, number]}> = ({position}) => {
  const finCount = 8;
  const finSpacing = 0.098;
  const startX = -((finCount - 1) * finSpacing) / 2;

  return (
    <group position={position}>
      {/* Horizontal collector pipes */}
      <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.84, 12]} />
        <meshStandardMaterial color="#e6e4de" roughness={0.45} metalness={0.12} />
      </mesh>
      <mesh position={[0, -0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.84, 12]} />
        <meshStandardMaterial color="#e6e4de" roughness={0.45} metalness={0.12} />
      </mesh>

      {/* Rounded vertical fins */}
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
          <meshStandardMaterial color="#eceae4" roughness={0.42} metalness={0.08} />
        </RoundedBox>
      ))}

      {/* Brass side valve knob */}
      <mesh position={[0.45, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.09, 10]} />
        <meshStandardMaterial color="#b9934c" roughness={0.35} metalness={0.65} />
      </mesh>
      <mesh position={[0.49, 0.32, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.022, 12]} />
        <meshStandardMaterial color="#3c3531" roughness={0.6} />
      </mesh>

      {/* Floor feet */}
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[-0.34, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#dad7cf" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[0.34, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#dad7cf" roughness={0.5} />
      </RoundedBox>
    </group>
  );
};

/**
 * Ceramic mug resting on the wooden table.
 */
const CeramicMug: React.FC<{position: [number, number, number]}> = ({position}) => {
  return (
    <group position={position}>
      {/* Mug body */}
      <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.066, 0.17, 24]} />
        <meshStandardMaterial color="#ede6d9" roughness={0.28} />
      </mesh>
      {/* Decorative terracotta band */}
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[0.0735, 0.071, 0.038, 24]} />
        <meshStandardMaterial color="#c0604c" roughness={0.35} />
      </mesh>
      {/* Rounded lip */}
      <mesh position={[0, 0.168, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.066, 0.009, 10, 24]} />
        <meshStandardMaterial color="#f2ece1" roughness={0.25} />
      </mesh>
      {/* Warm tea/coffee liquid surface */}
      <mesh position={[0, 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.061, 20]} />
        <meshStandardMaterial color="#3b2114" roughness={0.18} metalness={0.1} />
      </mesh>
      {/* Curved handle */}
      <mesh position={[0.072, 0.088, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.044, 0.013, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#ede6d9" roughness={0.28} />
      </mesh>
    </group>
  );
};

/**
 * Hanging conical pendant lamp with warm golden spotLight + pointLight.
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
      {/* Ceiling cord */}
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 2.0, 10]} />
        <meshStandardMaterial color="#231f20" roughness={0.7} />
      </mesh>

      {/* Brass lamp socket cap */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.1, 0.14, 18]} />
        <meshStandardMaterial color="#c99645" roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Conical warm shade (outer terracotta-amber with subtle warm translucency, inner glowing cream) */}
      <mesh position={[0, -0.08, 0]} castShadow>
        <coneGeometry args={[0.42, 0.34, 28, 1, true]} />
        <meshStandardMaterial
          color="#c97442"
          emissive="#a65222"
          emissiveIntensity={0.48}
          roughness={0.55}
          side={THREE.FrontSide}
        />
      </mesh>
      <mesh position={[0, -0.085, 0]}>
        <coneGeometry args={[0.41, 0.33, 28, 1, true]} />
        <meshStandardMaterial
          color="#ffe0a8"
          emissive="#ff9d42"
          emissiveIntensity={1.65}
          roughness={0.4}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Brass lower rim ring */}
      <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.415, 0.014, 10, 32]} />
        <meshStandardMaterial color="#d4a04a" roughness={0.35} metalness={0.6} />
      </mesh>

      {/* Warm glowing bulb */}
      <mesh position={[0, -0.15, 0]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color="#fff3cf" />
      </mesh>

      {/* Primary golden downward spotlight illuminating the table and center of the room */}
      <spotLight
        ref={spotRef}
        position={[0, -0.22, 0]}
        color="#ff9d42"
        intensity={3.5}
        distance={12}
        decay={0.32}
        angle={0.86}
        penumbra={0.68}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-radius={4}
      />

      {/* Secondary warm fill pointLight slightly forward under the shade for soft front volume on table & mug */}
      <pointLight
        position={[0, -0.35, 0.48]}
        color="#ffbe73"
        intensity={2.6}
        distance={8.5}
        decay={0.85}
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
    const woodFloor = createWoodFloorTexture();
    const rug = createBraidedRugTexture();
    const plaid = createPlaidValanceTexture();
    const knit = createKnitSweaterTexture();
    const clockFace = createClockFaceTexture();
    return {wallpaper, woodFloor, rug, plaid, knit, clockFace};
  }, []);

  useEffect(() => {
    return () => {
      textures.wallpaper.dispose();
      textures.woodFloor.dispose();
      textures.rug.dispose();
      textures.plaid.dispose();
      textures.knit.dispose();
      textures.clockFace.dispose();
    };
  }, [textures]);

  useEffect(() => {
    if (windowLightRef.current && windowTargetRef.current) {
      windowLightRef.current.target = windowTargetRef.current;
      windowLightRef.current.target.updateMatrixWorld();
    }
  }, []);

  // Room dimensions
  const backZ = -2.15;
  const sideX = 2.65;
  const wainscotH = 1.12;
  const wainscotColor = '#46586e';
  const wainscotTrim = '#3c4c60';

  // Window opening bounds on the back wall
  const winW = 1.66;
  const winH = 1.84;
  const winCenterY = 2.46;
  const winBottom = winCenterY - winH / 2; // 1.54
  const winTop = winCenterY + winH / 2; // 3.38
  const winHalfW = winW / 2; // 0.83

  return (
    <>
      <color attach="background" args={['#090e20']} />
      <CameraRig position={cameraPosition} target={cameraTarget} />
      <SoftShadows size={22} samples={12} focus={0.55} />

      {/* ================= ATMOSPHERE & LIGHTING ================= */}
      {/* Cozy nocturnal dark blue-purple ambient light leaving corners in soft penumbra */}
      <ambientLight color="#1b1f36" intensity={0.25} />

      {/* Subtle nocturnal blue-top / warm-floor hemisphere bounce so shadows stay rich, never crushed black */}
      <hemisphereLight args={['#4a639c', '#2b1e18', 0.42]} />

      {/* Invisible light targets */}
      <object3D ref={lampTargetRef} position={[0, 0.45, -0.32]} />
      <object3D ref={windowTargetRef} position={[0, 0.75, 0.35]} />

      {/* Cool blue moonlight (#5c7cfa) streaming softly through the back window */}
      <spotLight
        ref={windowLightRef}
        position={[0, 2.75, -3.45]}
        color="#5c7cfa"
        intensity={3.2}
        distance={11}
        decay={0.42}
        angle={0.82}
        penumbra={0.85}
      />
      <pointLight position={[0, 2.35, -2.55]} color="#5c7cfa" intensity={1.6} distance={5.2} decay={0.75} />

      {/* Hanging conical pendant lamp positioned cleanly inside the upper vertical frame */}
      <PendantLamp position={[0, 3.92, -0.22]} targetRef={lampTargetRef} />

      {/* Soft grounded contact shadows on the floor */}
      <ContactShadows
        position={[0, 0.008, -0.25]}
        opacity={0.52}
        scale={7.5}
        blur={2.1}
        far={2.6}
        color="#140c08"
      />

      {/* ================= FLOOR & BRAIDED RUG ================= */}
      {/* Warm wooden floorboards (#7c5338, roughness 0.8) extending past the lower camera edge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.2]} receiveShadow>
        <planeGeometry args={[9.6, 12.0]} />
        <meshStandardMaterial map={textures.woodFloor} color="#ffffff" roughness={0.8} metalness={0.04} />
      </mesh>

      {/* Circular braided multicolor rug in the center */}
      <mesh position={[0, 0.015, -0.26]} receiveShadow>
        <cylinderGeometry args={[1.62, 1.64, 0.022, 48]} />
        <meshStandardMaterial map={textures.rug} roughness={0.94} />
      </mesh>

      {/* ================= ARCHITECTURE (WALLS & WAINSCOTING) ================= */}
      {/* Back wall built around the real window opening */}
      {/* Upper wall above window */}
      <mesh position={[0, (winTop + 5.8) / 2, backZ]} receiveShadow>
        <boxGeometry args={[sideX * 2 + 0.4, 5.8 - winTop, 0.14]} />
        <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.88} />
      </mesh>
      {/* Lower wall below window (above wainscoting) */}
      <mesh position={[0, (wainscotH + winBottom) / 2, backZ]} receiveShadow>
        <boxGeometry args={[winW, winBottom - wainscotH, 0.14]} />
        <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.88} />
      </mesh>
      {/* Left back wall section */}
      <mesh position={[-(winHalfW + sideX) / 2, (wainscotH + winTop) / 2, backZ]} receiveShadow>
        <boxGeometry args={[sideX - winHalfW, winTop - wainscotH, 0.14]} />
        <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.88} />
      </mesh>
      {/* Right back wall section */}
      <mesh position={[(winHalfW + sideX) / 2, (wainscotH + winTop) / 2, backZ]} receiveShadow>
        <boxGeometry args={[sideX - winHalfW, winTop - wainscotH, 0.14]} />
        <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.88} />
      </mesh>

      {/* Back wall wainscoting (muted slate-blue #46586e) */}
      <RoundedBox
        args={[sideX * 2 + 0.2, wainscotH, 0.16]}
        radius={0.015}
        smoothness={2}
        position={[0, wainscotH / 2, backZ + 0.01]}
        receiveShadow
      >
        <meshStandardMaterial color={wainscotColor} roughness={0.72} />
      </RoundedBox>
      {/* Chair rail molding atop back wainscoting */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.075, 0.08]}
        radius={0.025}
        smoothness={3}
        position={[0, wainscotH + 0.02, backZ + 0.09]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.68} />
      </RoundedBox>
      {/* Baseboard along floor */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.11, 0.07]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.055, backZ + 0.09]}
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.7} />
      </RoundedBox>
      {/* Subtle recessed decorative wainscoting panels */}
      {[-1.95, -0.98, 0, 0.98, 1.95].map((px, idx) => (
        <RoundedBox
          key={idx}
          args={[0.74, 0.68, 0.03]}
          radius={0.012}
          smoothness={2}
          position={[px, 0.58, backZ + 0.095]}
          receiveShadow
        >
          <meshStandardMaterial color="#526780" roughness={0.75} />
        </RoundedBox>
      ))}

      {/* Left side wall (creates cozy corner penumbra) */}
      <group position={[-sideX, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + 5.8) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, 5.8 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial color={wainscotColor} roughness={0.76} />
        </mesh>
        <RoundedBox args={[8.4, 0.075, 0.08]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.72} />
        </RoundedBox>
      </group>

      {/* Right side wall (creates cozy corner penumbra) */}
      <group position={[sideX, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + 5.8) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, 5.8 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial color={wainscotColor} roughness={0.76} />
        </mesh>
        <RoundedBox args={[8.4, 0.075, 0.08]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.72} />
        </RoundedBox>
      </group>

      {/* ================= LARGE WINDOW + NIGHT SNOWY FOREST EXTERIOR ================= */}
      <group position={[0, winCenterY, backZ]}>
        {/* Deep night sky backdrop behind the window */}
        <mesh position={[0, 0.1, -2.55]}>
          <planeGeometry args={[4.8, 4.4]} />
          <meshBasicMaterial color="#0c1736" />
        </mesh>
        {/* Soft horizon glow behind the snowy pines */}
        <mesh position={[0, -0.52, -2.5]}>
          <planeGeometry args={[4.6, 1.5]} />
          <meshBasicMaterial color="#1f3466" transparent opacity={0.65} />
        </mesh>
        {/* Distant snowy hill */}
        <mesh position={[0, -1.25, -2.1]} scale={[1.9, 0.55, 0.6]}>
          <sphereGeometry args={[1.45, 24, 16]} />
          <meshStandardMaterial color="#b9ccf0" emissive="#2c4580" emissiveIntensity={0.42} roughness={0.9} />
        </mesh>
        {/* Soft crescent-like moon glow high in the night sky */}
        <mesh position={[0.45, 0.62, -2.42]}>
          <circleGeometry args={[0.16, 24]} />
          <meshBasicMaterial color="#dce8ff" />
        </mesh>
        <mesh position={[0.45, 0.62, -2.44]}>
          <circleGeometry args={[0.34, 24]} />
          <meshBasicMaterial color="#5c7cfa" transparent opacity={0.22} />
        </mesh>

        {/* Silhouettes of snowy pine trees */}
        <SnowyPine position={[-0.78, -1.25, -1.75]} scale={0.72} foliageColor="#152745" />
        <SnowyPine position={[-0.22, -1.2, -2.15]} scale={0.62} foliageColor="#12213b" />
        <SnowyPine position={[0.32, -1.22, -1.95]} scale={0.68} foliageColor="#162947" />
        <SnowyPine position={[0.82, -1.26, -1.65]} scale={0.76} foliageColor="#1a3052" />

        {/* Wooden window frame (top, bottom sill, left, right) */}
        <RoundedBox args={[winW + 0.2, 0.11, 0.2]} radius={0.028} smoothness={3} position={[0, winH / 2 + 0.04, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5030" roughness={0.68} />
        </RoundedBox>
        {/* Deep cozy windowsill */}
        <RoundedBox args={[winW + 0.28, 0.1, 0.28]} radius={0.03} smoothness={3} position={[0, -winH / 2 - 0.04, 0.08]} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5030" roughness={0.65} />
        </RoundedBox>
        <RoundedBox args={[0.11, winH + 0.12, 0.2]} radius={0.025} smoothness={3} position={[-winHalfW - 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5030" roughness={0.68} />
        </RoundedBox>
        <RoundedBox args={[0.11, winH + 0.12, 0.2]} radius={0.025} smoothness={3} position={[winHalfW + 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5030" roughness={0.68} />
        </RoundedBox>

        {/* Window mullions (crossbars) */}
        <RoundedBox args={[0.055, winH, 0.07]} radius={0.015} smoothness={2} position={[0, 0, 0.02]} castShadow>
          <meshStandardMaterial color="#6e4528" roughness={0.7} />
        </RoundedBox>
        <RoundedBox args={[winW, 0.055, 0.07]} radius={0.015} smoothness={2} position={[0, -0.06, 0.02]} castShadow>
          <meshStandardMaterial color="#6e4528" roughness={0.7} />
        </RoundedBox>

        {/* Semi-transparent glass pane with cool moonlight tint */}
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[winW, winH]} />
          <meshPhysicalMaterial
            color="#a9c2ff"
            transparent
            opacity={0.18}
            roughness={0.12}
            metalness={0.08}
            reflectivity={0.65}
          />
        </mesh>

        {/* Soft muted red/cream plaid fabric valance across the top of the window */}
        <group position={[0, winH / 2 - 0.14, 0.15]}>
          {/* Wooden curtain rod */}
          <mesh position={[0, 0.21, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, winW + 0.44, 14]} />
            <meshStandardMaterial color="#593720" roughness={0.6} />
          </mesh>
          <mesh position={[-(winHalfW + 0.23), 0.21, 0]} castShadow>
            <sphereGeometry args={[0.046, 14, 14]} />
            <meshStandardMaterial color="#593720" roughness={0.55} />
          </mesh>
          <mesh position={[winHalfW + 0.23, 0.21, 0]} castShadow>
            <sphereGeometry args={[0.046, 14, 14]} />
            <meshStandardMaterial color="#593720" roughness={0.55} />
          </mesh>

          {/* Main gathered valance fabric strip */}
          <RoundedBox args={[winW + 0.26, 0.34, 0.045]} radius={0.018} smoothness={3} position={[0, 0.03, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.plaid} roughness={0.92} />
          </RoundedBox>

          {/* Flat soft scalloped pleated bottom trim */}
          {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((vx, idx) => (
            <mesh key={idx} position={[vx, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.04, 1, 0.45]} castShadow>
              <cylinderGeometry args={[0.155, 0.155, 0.038, 18]} />
              <meshStandardMaterial map={textures.plaid} roughness={0.94} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Falling snowflakes outside the window */}
      <FallingSnow frame={frame} />

      {/* ================= LEFT WALL PROPS: 6:00 CLOCK & WHITE RADIATOR ================= */}
      {/* Round wall clock showing 6:00 to the left of the window */}
      <group position={[-1.56, 2.8, backZ + 0.1]}>
        {/* Wooden bezel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.37, 0.38, 0.09, 32]} />
          <meshStandardMaterial color="#6e4326" roughness={0.6} />
        </mesh>
        {/* Brass inner ring */}
        <mesh position={[0, 0, 0.046]}>
          <torusGeometry args={[0.325, 0.016, 12, 32]} />
          <meshStandardMaterial color="#cfa04c" roughness={0.35} metalness={0.65} />
        </mesh>
        {/* Clock face (6:00) */}
        <mesh position={[0, 0, 0.047]}>
          <circleGeometry args={[0.32, 32]} />
          <meshStandardMaterial map={textures.clockFace} roughness={0.55} />
        </mesh>
      </group>

      {/* White radiator underneath the clock */}
      <WhiteRadiator position={[-1.56, 0.48, backZ + 0.19]} />

      {/* ================= RIGHT WALL PROPS: WOODEN SHELF, BOOKS & WIFE SVG PORTRAIT ================= */}
      <group position={[1.56, 2.28, backZ + 0.22]}>
        {/* Wooden shelf plank */}
        <RoundedBox args={[0.98, 0.068, 0.28]} radius={0.022} smoothness={3} position={[0, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#835332" roughness={0.68} />
        </RoundedBox>
        {/* Shelf support brackets */}
        <RoundedBox args={[0.06, 0.18, 0.2]} radius={0.018} smoothness={2} position={[-0.34, -0.11, -0.02]} castShadow>
          <meshStandardMaterial color="#5e3a22" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[0.06, 0.18, 0.2]} radius={0.018} smoothness={2} position={[0.34, -0.11, -0.02]} castShadow>
          <meshStandardMaterial color="#5e3a22" roughness={0.72} />
        </RoundedBox>

        {/* Books stacked neatly on the left side of the shelf */}
        <RoundedBox args={[0.085, 0.34, 0.2]} radius={0.014} smoothness={2} position={[-0.38, 0.205, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#9c3f3b" roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.075, 0.3, 0.19]} radius={0.014} smoothness={2} position={[-0.295, 0.185, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#4c6b5c" roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.08, 0.36, 0.2]} radius={0.014} smoothness={2} position={[-0.21, 0.215, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#3c4f72" roughness={0.8} />
        </RoundedBox>
        {/* Slightly leaning mustard book */}
        <RoundedBox
          args={[0.07, 0.29, 0.19]}
          radius={0.014}
          smoothness={2}
          position={[-0.1, 0.18, -0.01]}
          rotation={[0, 0, -0.18]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#cc983e" roughness={0.82} />
        </RoundedBox>

        {/* Framed photo with the wife's clean SVG portrait */}
        <group position={[0.24, 0.245, 0.01]} rotation={[-0.08, -0.18, 0]}>
          {/* Outer warm wooden/brass frame */}
          <RoundedBox args={[0.34, 0.42, 0.04]} radius={0.016} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#7d4f2c" roughness={0.55} />
          </RoundedBox>
          {/* Inner brass trim */}
          <RoundedBox args={[0.29, 0.37, 0.044]} radius={0.008} smoothness={2}>
            <meshStandardMaterial color="#c99b49" roughness={0.4} metalness={0.5} />
          </RoundedBox>
          {/* SVG portrait artwork */}
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[0.265, 0.345]} />
            {wifePortraitTex ? (
              <meshStandardMaterial map={wifePortraitTex} roughness={0.45} />
            ) : (
              <meshStandardMaterial color="#efe4d2" roughness={0.6} />
            )}
          </mesh>
        </group>
      </group>

      {/* ================= CENTER FURNITURE: WOODEN TABLE, MUG & TWO CHAIRS ================= */}
      <group position={[0, 0, -0.32]}>
        {/* Rounded wooden tabletop */}
        <RoundedBox args={[1.56, 0.11, 0.98]} radius={0.038} smoothness={4} position={[0, 0.92, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#96613a" roughness={0.62} />
        </RoundedBox>
        {/* Apron under tabletop */}
        <RoundedBox args={[1.32, 0.09, 0.76]} radius={0.02} smoothness={2} position={[0, 0.83, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#7b4e2d" roughness={0.72} />
        </RoundedBox>
        {/* Four rounded table legs */}
        {[
          [-0.62, 0.44, -0.34],
          [0.62, 0.44, -0.34],
          [-0.62, 0.44, 0.34],
          [0.62, 0.44, 0.34],
        ].map((pos, idx) => (
          <RoundedBox
            key={idx}
            args={[0.09, 0.88, 0.09]}
            radius={0.03}
            smoothness={3}
            position={pos as [number, number, number]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#7d4f2e" roughness={0.7} />
          </RoundedBox>
        ))}

        {/* Ceramic mug sitting on the tabletop */}
        <CeramicMug position={[0.28, 0.975, 0.08]} />
      </group>

      {/* Left wooden chair */}
      <WoodenChair position={[-1.16, 0, -0.32]} rotationY={Math.PI / 2 - 0.18} />

      {/* Right wooden chair with cozy yellow knitted sweater draped on the backrest */}
      <WoodenChair
        position={[1.16, 0, -0.32]}
        rotationY={-Math.PI / 2 + 0.18}
        withSweater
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
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: '#090e20'}}>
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
          toneMappingExposure: 1.08,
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
