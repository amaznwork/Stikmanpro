import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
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
  createSnowyNightBackdropTexture,
  createWainscotingTexture,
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

// Closer, warm diagonal 3/4 framing from slightly left showing hanging lamp at top, full clock & portrait, and bottom-cropped rug
const DEFAULT_CAMERA_POS: [number, number, number] = [-1.15, 2.55, 7.65];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [0.1, 1.98, -1.2];

/**
 * Sets deterministic camera position and target synchronously before paint/capture.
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
 * Many small deterministic falling snow particles outside the window driven by Remotion frame.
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
      opacity: number;
    }> = [];
    for (let i = 0; i < 120; i++) {
      const s1 = Math.sin(i * 12.9898 + 0.3) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.7) * 28461.231;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164 + 3.1) * 19283.719;
      const r3 = s3 - Math.floor(s3);

      items.push({
        x0: (r1 - 0.5) * 2.5,
        y0: r2 * 2.4,
        z: -2.42 - r3 * 1.45,
        speed: 0.007 + r3 * 0.009,
        swayAmp: 0.04 + r1 * 0.07,
        swayFreq: 0.03 + r2 * 0.035,
        phase: r1 * Math.PI * 2,
        size: 0.009 + r2 * 0.013,
        opacity: 0.65 + r3 * 0.3,
      });
    }
    return items;
  }, []);

  return (
    <group>
      {flakes.map((f, idx) => {
        const ySpan = 2.4;
        const y = 1.45 + (((f.y0 - frame * f.speed) % ySpan) + ySpan) % ySpan;
        const x = f.x0 + Math.sin(frame * f.swayFreq + f.phase) * f.swayAmp;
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
 * Rounded honey-oak wooden dining chair with optional vivid yellow knitted sweater draped naturally over the backrest.
 */
const WoodenChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  withSweater?: boolean;
  knitTexture?: THREE.CanvasTexture;
}> = ({position, rotationY = 0, withSweater = false, knitTexture}) => {
  const woodColor = '#c48e5a';
  const accentWood = '#b37d4a';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Seat plank */}
      <RoundedBox args={[0.64, 0.085, 0.6]} radius={0.032} smoothness={4} position={[0, 0.54, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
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
          <meshStandardMaterial color={accentWood} roughness={0.72} />
        </RoundedBox>
      ))}

      {/* Leg stretchers */}
      <RoundedBox args={[0.48, 0.048, 0.048]} radius={0.016} smoothness={2} position={[0, 0.18, -0.22]} castShadow>
        <meshStandardMaterial color={accentWood} roughness={0.74} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.048, 0.048]} radius={0.016} smoothness={2} position={[0, 0.18, 0.22]} castShadow>
        <meshStandardMaterial color={accentWood} roughness={0.74} />
      </RoundedBox>

      {/* Backrest side stiles */}
      <RoundedBox args={[0.075, 0.74, 0.075]} radius={0.026} smoothness={3} position={[-0.25, 0.92, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </RoundedBox>
      <RoundedBox args={[0.075, 0.74, 0.075]} radius={0.026} smoothness={3} position={[0.25, 0.92, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </RoundedBox>

      {/* Top rail */}
      <RoundedBox args={[0.62, 0.115, 0.085]} radius={0.038} smoothness={4} position={[0, 1.26, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color={woodColor} roughness={0.65} />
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
          <meshStandardMaterial color={accentWood} roughness={0.72} />
        </RoundedBox>
      ))}

      {/* Vivid warm yellow knitted sweater (#f2c438) draped naturally with hanging sleeves */}
      {withSweater && (
        <group position={[0.02, 0.98, -0.22]} rotation={[0.04, 0.06, -0.04]}>
          {/* Soft folded shoulder bridge resting over the chair rail */}
          <RoundedBox args={[0.58, 0.17, 0.19]} radius={0.07} smoothness={4} position={[0, 0.29, 0.01]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.9} />
          </RoundedBox>

          {/* Front body drape hanging down inside the chair */}
          <RoundedBox args={[0.54, 0.56, 0.095]} radius={0.045} smoothness={4} position={[0, 0.01, 0.085]} rotation={[-0.08, 0, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.9} />
          </RoundedBox>

          {/* Back drape hanging behind the backrest */}
          <RoundedBox args={[0.54, 0.54, 0.09]} radius={0.045} smoothness={4} position={[-0.01, 0.01, -0.085]} rotation={[0.09, 0, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial map={knitTexture} color="#e8b82e" roughness={0.92} />
          </RoundedBox>

          {/* Natural draped left sleeve (upper arm + hanging forearm/cuff) */}
          <group position={[-0.27, 0.18, 0.06]} rotation={[0.14, 0.12, 0.22]}>
            <RoundedBox args={[0.15, 0.32, 0.115]} radius={0.052} smoothness={4} position={[0, -0.1, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.9} />
            </RoundedBox>
            <RoundedBox args={[0.135, 0.28, 0.105]} radius={0.048} smoothness={4} position={[-0.04, -0.34, 0.03]} rotation={[0.08, 0, -0.14]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f5ca45" roughness={0.9} />
            </RoundedBox>
          </group>

          {/* Natural draped right sleeve (cascading loosely down the outer side) */}
          <group position={[0.28, 0.17, 0.05]} rotation={[-0.08, -0.12, -0.26]}>
            <RoundedBox args={[0.15, 0.34, 0.115]} radius={0.052} smoothness={4} position={[0, -0.11, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f2c438" roughness={0.9} />
            </RoundedBox>
            <RoundedBox args={[0.135, 0.3, 0.105]} radius={0.048} smoothness={4} position={[0.04, -0.37, 0.04]} rotation={[0.12, 0, 0.16]} castShadow receiveShadow>
              <meshStandardMaterial map={knitTexture} color="#f6cc4a" roughness={0.9} />
            </RoundedBox>
          </group>

          {/* Soft ribbed collar fold */}
          <mesh position={[0, 0.35, 0.05]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
            <torusGeometry args={[0.095, 0.032, 10, 20]} />
            <meshStandardMaterial color="#e6b62c" roughness={0.94} />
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
        <meshStandardMaterial color="#f0eee9" roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh position={[0, -0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.84, 12]} />
        <meshStandardMaterial color="#f0eee9" roughness={0.45} metalness={0.08} />
      </mesh>

      {/* Rounded vertical fins */}
      {Array.from({length: finCount}).map((_, i) => (
        <RoundedBox
          key={i}
          args={[0.064, 0.72, 0.17]}
          radius={0.026}
          smoothness={3}
          position={[startX + i * finSpacing, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#f5f3ee" roughness={0.4} metalness={0.06} />
        </RoundedBox>
      ))}

      {/* Brass side valve knob */}
      <mesh position={[0.45, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.09, 10]} />
        <meshStandardMaterial color="#c9a052" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0.49, 0.32, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.022, 12]} />
        <meshStandardMaterial color="#4a403a" roughness={0.6} />
      </mesh>

      {/* Floor feet */}
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[-0.34, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#e6e3dc" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.07, 0.16, 0.15]} radius={0.02} smoothness={2} position={[0.34, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#e6e3dc" roughness={0.5} />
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
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.076, 0.07, 0.18, 24]} />
        <meshStandardMaterial color="#f7f2e8" roughness={0.28} />
      </mesh>
      {/* Decorative soft blue-slate band */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.0775, 0.075, 0.04, 24]} />
        <meshStandardMaterial color="#6d89ad" roughness={0.35} />
      </mesh>
      {/* Rounded lip */}
      <mesh position={[0, 0.178, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.07, 0.009, 10, 24]} />
        <meshStandardMaterial color="#fbf7f0" roughness={0.25} />
      </mesh>
      {/* Warm tea/coffee surface */}
      <mesh position={[0, 0.164, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.065, 20]} />
        <meshStandardMaterial color="#4d2c1b" roughness={0.2} metalness={0.08} />
      </mesh>
      {/* Curved handle */}
      <mesh position={[0.076, 0.092, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.046, 0.014, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#f7f2e8" roughness={0.28} />
      </mesh>
    </group>
  );
};

/**
 * Hanging conical pendant lamp (warm brown outer shade, illuminated warm cream interior)
 * casting clean warm cream light (#fff1dc, intensity 1.8) across the room.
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
        <cylinderGeometry args={[0.018, 0.018, 2.0, 10]} />
        <meshStandardMaterial color="#3c2f28" roughness={0.7} />
      </mesh>

      {/* Warm brass lamp cap */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 0.15, 18]} />
        <meshStandardMaterial color="#d4a756" roughness={0.35} metalness={0.55} />
      </mesh>

      {/* Warm brown conical outer shade */}
      <mesh position={[0, -0.09, 0]} castShadow>
        <coneGeometry args={[0.48, 0.36, 32, 1, true]} />
        <meshStandardMaterial
          color="#8f5c3e"
          emissive="#54311c"
          emissiveIntensity={0.22}
          roughness={0.58}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Brightly illuminated warm cream inner shade */}
      <mesh position={[0, -0.095, 0]}>
        <coneGeometry args={[0.47, 0.35, 32, 1, true]} />
        <meshStandardMaterial
          color="#fff7e2"
          emissive="#ffe7b5"
          emissiveIntensity={1.55}
          roughness={0.35}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Brass lower rim ring */}
      <mesh position={[0, -0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.475, 0.015, 10, 32]} />
        <meshStandardMaterial color="#d8ae5e" roughness={0.35} metalness={0.55} />
      </mesh>

      {/* Warm glowing bulb */}
      <mesh position={[0, -0.17, 0]}>
        <sphereGeometry args={[0.095, 16, 16]} />
        <meshBasicMaterial color="#fff9e8" />
      </mesh>

      {/* Primary warm cream light (#fff1dc, intensity 1.8) illuminating the room cleanly */}
      <spotLight
        ref={spotRef}
        position={[0, -0.24, 0]}
        color="#fff1dc"
        intensity={1.8}
        distance={14}
        decay={0.14}
        angle={1.05}
        penumbra={0.78}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      {/* Gentle warm cream bounce right below the shade for clean, open shadows */}
      <pointLight
        position={[0, -0.34, 0.45]}
        color="#fff5e6"
        intensity={0.9}
        distance={10}
        decay={0.55}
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
    const woodFloor = createWoodFloorTexture();
    const rug = createBraidedRugTexture();
    const plaid = createPlaidValanceTexture();
    const knit = createKnitSweaterTexture();
    const clockFace = createClockFaceTexture();
    const nightBackdrop = createSnowyNightBackdropTexture();
    return {wallpaper, wainscoting, woodFloor, rug, plaid, knit, clockFace, nightBackdrop};
  }, []);

  useEffect(() => {
    return () => {
      textures.wallpaper.dispose();
      textures.wainscoting.dispose();
      textures.woodFloor.dispose();
      textures.rug.dispose();
      textures.plaid.dispose();
      textures.knit.dispose();
      textures.clockFace.dispose();
      textures.nightBackdrop.dispose();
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
  const sideX = 3.2;
  const wainscotH = 1.16;
  const wainscotTrim = '#5c789c';
  const honeyWood = '#c48e5a';
  const honeyWoodDark = '#b07b49';

  // Window opening bounds on the back wall
  const winW = 1.62;
  const winH = 1.76;
  const winCenterY = 2.48;
  const winBottom = winCenterY - winH / 2; // 1.60
  const winTop = winCenterY + winH / 2; // 3.36
  const winHalfW = winW / 2; // 0.81

  return (
    <>
      <color attach="background" args={['#3b486b']} />
      <CameraRig position={cameraPosition} target={cameraTarget} />
      <SoftShadows size={26} samples={12} focus={0.6} />

      {/* ================= CLEAN LUMINOUS LIGHTING ================= */}
      {/* Soft light blue-white ambient (#dce4f2, intensity 0.65) for bright, clean colors & light shadows */}
      <ambientLight color="#dce4f2" intensity={0.65} />

      {/* Gentle daylight-balanced hemisphere bounce keeping all shadows soft and airy */}
      <hemisphereLight args={['#eef4ff', '#decbb4', 0.36]} />

      {/* Invisible light targets */}
      <object3D ref={lampTargetRef} position={[0.05, 0.5, -0.45]} />
      <object3D ref={windowTargetRef} position={[0, 0.85, 0.35]} />

      {/* Subtle cool evening breeze light from the snowy window */}
      <spotLight
        ref={windowLightRef}
        position={[0, 2.75, -3.45]}
        color="#9eb8f7"
        intensity={0.85}
        distance={10}
        decay={0.4}
        angle={0.85}
        penumbra={0.9}
      />

      {/* Hanging conical pendant lamp clearly visible in the upper frame */}
      <PendantLamp position={[0.04, 4.05, -0.5]} targetRef={lampTargetRef} />

      {/* Soft light-brown grounded contact shadows on the honey-oak floor */}
      <ContactShadows
        position={[0, 0.008, -0.35]}
        opacity={0.28}
        scale={7.8}
        blur={2.4}
        far={2.6}
        color="#5e432c"
      />

      {/* ================= HONEY-OAK FLOOR & FOREGROUND BRAIDED RUG ================= */}
      {/* Warm honey-oak floorboards (#c48e5a) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.0]} receiveShadow>
        <planeGeometry args={[10.5, 12.0]} />
        <meshStandardMaterial map={textures.woodFloor} color="#ffffff" roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Circular braided multicolor rug moved forward into the foreground, cropped by bottom screen edge */}
      <mesh position={[-0.22, 0.015, 2.1]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.67, 0.022, 48]} />
        <meshStandardMaterial map={textures.rug} roughness={0.92} />
      </mesh>

      {/* ================= ARCHITECTURE (CREAM WALLS & PASTEL BLUE VERTICAL WAINSCOTING) ================= */}
      {/* Upper wall above window */}
      <mesh position={[0, (winTop + 6.0) / 2, backZ]} receiveShadow>
        <boxGeometry args={[sideX * 2 + 0.4, 6.0 - winTop, 0.14]} />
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

      {/* Back wall vertical paneled pastel-blue wainscoting (#6d89ad) */}
      <RoundedBox
        args={[sideX * 2 + 0.2, wainscotH, 0.16]}
        radius={0.015}
        smoothness={2}
        position={[0, wainscotH / 2, backZ + 0.01]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.wainscoting} color="#ffffff" roughness={0.74} />
      </RoundedBox>
      {/* Chair rail molding atop wainscoting */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.08, 0.085]}
        radius={0.026}
        smoothness={3}
        position={[0, wainscotH + 0.02, backZ + 0.09]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.68} />
      </RoundedBox>
      {/* Baseboard along floor */}
      <RoundedBox
        args={[sideX * 2 + 0.2, 0.11, 0.075]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.055, backZ + 0.09]}
        receiveShadow
      >
        <meshStandardMaterial color={wainscotTrim} roughness={0.7} />
      </RoundedBox>

      {/* Left side wall */}
      <group position={[-sideX, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + 6.0) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, 6.0 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial map={textures.wainscoting} color="#ffffff" roughness={0.76} />
        </mesh>
        <RoundedBox args={[8.4, 0.08, 0.085]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.7} />
        </RoundedBox>
      </group>

      {/* Right side wall */}
      <group position={[sideX, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, (wainscotH + 6.0) / 2, 0]} receiveShadow>
          <boxGeometry args={[8.4, 6.0 - wainscotH, 0.14]} />
          <meshStandardMaterial map={textures.wallpaper} color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0, wainscotH / 2, 0.01]} receiveShadow>
          <boxGeometry args={[8.4, wainscotH, 0.16]} />
          <meshStandardMaterial map={textures.wainscoting} color="#ffffff" roughness={0.76} />
        </mesh>
        <RoundedBox args={[8.4, 0.08, 0.085]} radius={0.025} smoothness={2} position={[0, wainscotH + 0.02, 0.09]} receiveShadow>
          <meshStandardMaterial color={wainscotTrim} roughness={0.7} />
        </RoundedBox>
      </group>

      {/* ================= LARGE WINDOW + SOFT NIGHT SNOWY VILLAGE EXTERIOR ================= */}
      <group position={[0, winCenterY, backZ]}>
        {/* Soft night blue (#3b486b) with blurred silhouettes of distant snowy houses & pine trees */}
        <mesh position={[0.1, 0.02, -2.0]}>
          <planeGeometry args={[4.4, 3.8]} />
          <meshBasicMaterial map={textures.nightBackdrop} />
        </mesh>

        {/* Honey-oak wooden window frame */}
        <RoundedBox args={[winW + 0.22, 0.12, 0.2]} radius={0.03} smoothness={3} position={[0, winH / 2 + 0.04, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.66} />
        </RoundedBox>
        {/* Deep cozy windowsill */}
        <RoundedBox args={[winW + 0.3, 0.11, 0.28]} radius={0.032} smoothness={3} position={[0, -winH / 2 - 0.04, 0.08]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.64} />
        </RoundedBox>
        <RoundedBox args={[0.12, winH + 0.14, 0.2]} radius={0.028} smoothness={3} position={[-winHalfW - 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.66} />
        </RoundedBox>
        <RoundedBox args={[0.12, winH + 0.14, 0.2]} radius={0.028} smoothness={3} position={[winHalfW + 0.04, 0, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.66} />
        </RoundedBox>

        {/* Window mullions */}
        <RoundedBox args={[0.058, winH, 0.07]} radius={0.016} smoothness={2} position={[0, 0, 0.02]} castShadow>
          <meshStandardMaterial color={honeyWoodDark} roughness={0.68} />
        </RoundedBox>
        <RoundedBox args={[winW, 0.058, 0.07]} radius={0.016} smoothness={2} position={[0, -0.05, 0.02]} castShadow>
          <meshStandardMaterial color={honeyWoodDark} roughness={0.68} />
        </RoundedBox>

        {/* Subtle semi-transparent glass pane */}
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[winW, winH]} />
          <meshPhysicalMaterial
            color="#d8e4ff"
            transparent
            opacity={0.14}
            roughness={0.12}
            metalness={0.05}
            reflectivity={0.55}
          />
        </mesh>

        {/* Soft muted red/cream plaid fabric valance */}
        <group position={[0, winH / 2 - 0.13, 0.15]}>
          <mesh position={[0, 0.21, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, winW + 0.44, 14]} />
            <meshStandardMaterial color="#8f5c3e" roughness={0.62} />
          </mesh>
          <mesh position={[-(winHalfW + 0.23), 0.21, 0]} castShadow>
            <sphereGeometry args={[0.048, 14, 14]} />
            <meshStandardMaterial color="#8f5c3e" roughness={0.58} />
          </mesh>
          <mesh position={[winHalfW + 0.23, 0.21, 0]} castShadow>
            <sphereGeometry args={[0.048, 14, 14]} />
            <meshStandardMaterial color="#8f5c3e" roughness={0.58} />
          </mesh>

          <RoundedBox args={[winW + 0.26, 0.33, 0.045]} radius={0.018} smoothness={3} position={[0, 0.03, 0]} castShadow receiveShadow>
            <meshStandardMaterial map={textures.plaid} roughness={0.92} />
          </RoundedBox>

          {[-0.73, -0.44, -0.145, 0.145, 0.44, 0.73].map((vx, idx) => (
            <mesh key={idx} position={[vx, -0.125, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.04, 1, 0.44]} castShadow>
              <cylinderGeometry args={[0.152, 0.152, 0.038, 18]} />
              <meshStandardMaterial map={textures.plaid} roughness={0.94} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Many small falling snow particles outside the window */}
      <FallingSnow frame={frame} />

      {/* ================= LEFT WALL: LARGE CARTOON CLOCK (1–12 AT 6:00) & RADIATOR ================= */}
      <group position={[-1.46, 2.72, backZ + 0.11]}>
        {/* Chunky honey-oak bezel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.47, 0.48, 0.1, 36]} />
          <meshStandardMaterial color="#9e6b43" roughness={0.58} />
        </mesh>
        {/* Warm brass inner rim */}
        <mesh position={[0, 0, 0.052]}>
          <torusGeometry args={[0.415, 0.018, 12, 36]} />
          <meshStandardMaterial color="#d8ae58" roughness={0.35} metalness={0.55} />
        </mesh>
        {/* Bold 1–12 clock face at 6:00 */}
        <mesh position={[0, 0, 0.053]}>
          <circleGeometry args={[0.41, 36]} />
          <meshStandardMaterial map={textures.clockFace} roughness={0.55} />
        </mesh>
      </group>

      {/* White radiator underneath the clock */}
      <WhiteRadiator position={[-1.46, 0.48, backZ + 0.19]} />

      {/* ================= RIGHT WALL: LOWER WIDER SHELF, 4 THICK BOOKS & LARGE WIFE PORTRAIT ================= */}
      <group position={[1.76, 1.38, backZ + 0.24]}>
        {/* Wider honey-oak wooden shelf resting just above the pastel-blue wainscoting */}
        <RoundedBox args={[1.66, 0.075, 0.32]} radius={0.024} smoothness={3} position={[0, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.66} />
        </RoundedBox>
        {/* Shelf support brackets */}
        <RoundedBox args={[0.07, 0.18, 0.22]} radius={0.02} smoothness={2} position={[-0.6, -0.115, -0.02]} castShadow>
          <meshStandardMaterial color={honeyWoodDark} roughness={0.7} />
        </RoundedBox>
        <RoundedBox args={[0.07, 0.18, 0.22]} radius={0.02} smoothness={2} position={[0.6, -0.115, -0.02]} castShadow>
          <meshStandardMaterial color={honeyWoodDark} roughness={0.7} />
        </RoundedBox>

        {/* 4 thick colorful hardcover books on the left side of the shelf */}
        <RoundedBox args={[0.115, 0.42, 0.24]} radius={0.018} smoothness={2} position={[-0.68, 0.248, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#c45147" roughness={0.78} />
        </RoundedBox>
        <RoundedBox args={[0.105, 0.37, 0.23]} radius={0.018} smoothness={2} position={[-0.565, 0.223, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#5c8a72" roughness={0.78} />
        </RoundedBox>
        <RoundedBox args={[0.115, 0.44, 0.24]} radius={0.018} smoothness={2} position={[-0.45, 0.258, -0.01]} castShadow receiveShadow>
          <meshStandardMaterial color="#4e6d99" roughness={0.78} />
        </RoundedBox>
        {/* 4th thick book leaning gently */}
        <RoundedBox
          args={[0.105, 0.38, 0.23]}
          radius={0.018}
          smoothness={2}
          position={[-0.31, 0.225, -0.01]}
          rotation={[0, 0, -0.16]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#e0a93b" roughness={0.8} />
        </RoundedBox>

        {/* Much larger framed portrait of the wife (yellow bg, curly gray hair, yellow vest, purple blouse) */}
        <group position={[0.28, 0.415, 0.01]} rotation={[-0.07, -0.2, 0]}>
          {/* Chunky warm wooden outer frame */}
          <RoundedBox args={[0.62, 0.76, 0.055]} radius={0.024} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#a66f42" roughness={0.55} />
          </RoundedBox>
          {/* Inner brass/gold trim */}
          <RoundedBox args={[0.53, 0.67, 0.06]} radius={0.012} smoothness={2}>
            <meshStandardMaterial color="#e0b55a" roughness={0.38} metalness={0.45} />
          </RoundedBox>
          {/* Clean SVG portrait artwork */}
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[0.49, 0.63]} />
            {wifePortraitTex ? (
              <meshStandardMaterial map={wifePortraitTex} roughness={0.45} />
            ) : (
              <meshStandardMaterial color="#fbe486" roughness={0.6} />
            )}
          </mesh>
        </group>
      </group>

      {/* ================= CENTER FURNITURE: HONEY-OAK TABLE, MUG & TWO CHAIRS DIRECTLY ON FLOORBOARDS ================= */}
      <group position={[0, 0, -0.52]}>
        {/* Rounded honey-oak tabletop */}
        <RoundedBox args={[1.6, 0.115, 1.0]} radius={0.04} smoothness={4} position={[0, 0.92, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWood} roughness={0.62} />
        </RoundedBox>
        {/* Apron under tabletop */}
        <RoundedBox args={[1.36, 0.09, 0.78]} radius={0.022} smoothness={2} position={[0, 0.83, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={honeyWoodDark} roughness={0.7} />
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
            <meshStandardMaterial color={honeyWoodDark} roughness={0.68} />
          </RoundedBox>
        ))}

        {/* Ceramic mug sitting on the tabletop */}
        <CeramicMug position={[0.26, 0.978, 0.1]} />
      </group>

      {/* Left honey-oak wooden chair */}
      <WoodenChair position={[-1.18, 0, -0.52]} rotationY={Math.PI / 2 - 0.16} />

      {/* Right honey-oak wooden chair with vivid yellow knitted sweater (#f2c438) */}
      <WoodenChair
        position={[1.18, 0, -0.52]}
        rotationY={-Math.PI / 2 + 0.16}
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
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: '#3b486b'}}>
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
          toneMappingExposure: 1.02,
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
