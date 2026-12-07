import React, {useId} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type CharacterExpression = 'happy' | 'calm' | 'surprised' | 'sad';

export interface OldManCharacterProps {
  /** Facial expression driving eyebrows, eyes, diffused rosy cheeks, and mouth. */
  expression?: CharacterExpression;
  /** Animates smooth frame-driven mouth opening/closing and subtle hand emphasis. */
  isTalking?: boolean;
  /**
   * Frame number (or positive trigger value) that triggers a Remotion `spring()`
   * squash & stretch bounce when `frame >= bounceTrigger`. Pass `0` for no bounce.
   */
  bounceTrigger?: number;
  /** Optional uniform scale multiplier applied to the SVG container. */
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}

// Organic slightly-asymmetric round head silhouette in 3/4 view facing slightly right
const HEAD_PATH =
  'M 294 116 C 368 116, 414 164, 414 234 C 414 304, 372 350, 302 350 C 224 350, 180 302, 180 232 C 180 162, 220 116, 294 116 Z';

// Soft teardrop/pear torso silhouette (no square shoulders) in 3/4 view facing slightly right
const TORSO_PATH =
  'M 296 340 C 344 340, 392 424, 388 504 C 384 562, 348 592, 302 592 C 246 592, 206 560, 206 502 C 206 422, 250 340, 296 340 Z';

const INK = '#1a1618';

/**
 * Computes a deterministic blink openness in [0, 1] (1 = open, 0 = closed).
 * Stays fully open at frame 0 so static stills render with open eyes.
 */
function getBlinkOpenness(frame: number, expression: CharacterExpression): number {
  if (expression === 'surprised') {
    return 1;
  }
  const cycleLength = 108; // ~3.6s at 30 fps
  const blinkStart = 84;
  const local = ((frame % cycleLength) + cycleLength) % cycleLength;

  if (local >= blinkStart && local <= blinkStart + 6) {
    return interpolate(local, [blinkStart, blinkStart + 3, blinkStart + 6], [1, 0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }
  return 1;
}

export const OldManCharacter: React.FC<OldManCharacterProps> = ({
  expression = 'happy',
  isTalking = false,
  bounceTrigger = 0,
  scale = 1,
  className,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const headClipId = `oldman-head-clip-${uid}`;
  const torsoClipId = `oldman-torso-clip-${uid}`;
  const vestPatternId = `oldman-vest-weave-${uid}`;
  const cheekGradId = `oldman-cheek-grad-${uid}`;

  // 1. Continuous subtle breathing (requested: Math.sin(frame / 15))
  const breath = Math.sin(frame / 15);
  const headBreath = Math.sin((frame - 3) / 15);
  const torsoBreathScaleY = 1 + breath * 0.014;
  const torsoBreathScaleX = 1 - breath * 0.008;
  const headBobY = headBreath * 3.2;
  const armSway = breath * 3.5;

  // 2. Squash & stretch physics using Remotion spring() triggered by bounceTrigger
  const bounceActive = bounceTrigger > 0 && frame >= bounceTrigger;
  const bounceLocalFrame = bounceActive ? frame - bounceTrigger : 0;
  const bounceSpring = bounceActive
    ? spring({
        frame: bounceLocalFrame,
        fps,
        config: {
          damping: 8,
          stiffness: 210,
          mass: 0.75,
        },
      })
    : 1;

  // When bounceSpring < 1: squash wider/shorter; when bounceSpring > 1 (overshoot): stretch taller/narrower
  const squashDelta = (1 - bounceSpring) * 0.16;
  const bounceScaleX = 1 + squashDelta;
  const bounceScaleY = 1 - squashDelta;
  const shadowScaleX = 1 + squashDelta * 0.75;

  // 3. Automatic blinking
  const blinkOpenness = getBlinkOpenness(frame, expression);

  // 4. Smooth talking mouth openness (0..1)
  const talkPhase = isTalking
    ? Math.max(
        0,
        Math.min(
          1,
          0.5 +
            0.34 * Math.sin(frame * 0.65) +
            0.22 * Math.sin(frame * 1.25 + 0.9),
        ),
      )
    : 0;

  // Subtle conversational arm gesture & head tilt while talking
  const talkArmLift = isTalking ? Math.sin(frame * 0.35) * 9 - 8 : 0;
  const headTiltDeg =
    (isTalking ? Math.sin(frame * 0.25) * 2.2 : breath * 0.8) +
    (expression === 'sad' ? -2.5 : expression === 'surprised' ? 1.5 : 0);

  // Expression parameters
  const cheekOpacity =
    expression === 'happy'
      ? 0.62
      : expression === 'surprised'
        ? 0.45
        : expression === 'calm'
          ? 0.35
          : 0.18;

  const eyeBaseRy =
    expression === 'surprised' ? 17.5 : expression === 'sad' ? 13.5 : 15;
  const eyeLeftRx = expression === 'surprised' ? 14 : 11.5;
  const eyeRightRx = expression === 'surprised' ? 13 : 10.5;
  const renderedEyeRy = Math.max(1.5, eyeBaseRy * blinkOpenness);
  const isBlinkingClosed = blinkOpenness < 0.22;

  // Eyebrow transforms by expression (white curved brows with volume)
  const eyebrowConfig = {
    happy: {leftY: -5, leftRot: -7, rightY: -6, rightRot: 8},
    calm: {leftY: 0, leftRot: -2, rightY: 0, rightRot: 3},
    surprised: {leftY: -15, leftRot: -12, rightY: -16, rightRot: 13},
    sad: {leftY: 4, leftRot: -16, rightY: 4, rightRot: 16},
  }[expression];

  // Curved Bézier arm paths (soft organic 3/4 curves, natural subtle asymmetry — never straight lines)
  const leftArmPath = `M 228 416 C 176 ${444 + armSway}, 162 ${504 + armSway}, 184 ${556 + armSway}`;
  const leftHandX = 185;
  const leftHandY = 558 + armSway;

  const rightArmPath = `M 368 416 C 418 ${442 + armSway + talkArmLift * 0.45}, 442 ${494 + armSway + talkArmLift * 0.85}, 424 ${544 + armSway + talkArmLift}`;
  const rightHandX = 423;
  const rightHandY = 547 + armSway + talkArmLift;

  const renderMouth = () => {
    // Open talking mouth with subtle tongue, modulated by expression
    if (isTalking && talkPhase > 0.14) {
      const openH = 12 + talkPhase * 22;
      const halfW = expression === 'surprised' ? 16 + talkPhase * 5 : 22 + talkPhase * 6;
      const topY = expression === 'sad' ? 290 : 278;
      const bottomY = topY + openH;
      const cornerLift = expression === 'happy' ? -4 : expression === 'sad' ? 6 : 0;

      return (
        <g>
          <path
            d={`M ${318 - halfW} ${topY + cornerLift}
                Q 318 ${topY + (expression === 'sad' ? -8 : 4)} ${318 + halfW} ${topY + cornerLift}
                C ${318 + halfW - 2} ${bottomY + 4}, ${318 - halfW + 2} ${bottomY + 4}, ${318 - halfW} ${topY + cornerLift} Z`}
            fill="#4a1c24"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {openH > 18 && (
            <path
              d={`M ${318 - halfW * 0.52} ${bottomY - 4}
                  Q 318 ${bottomY - 12} ${318 + halfW * 0.52} ${bottomY - 4}
                  Q 318 ${bottomY + 4} ${318 - halfW * 0.52} ${bottomY - 4} Z`}
              fill="#e36b77"
            />
          )}
        </g>
      );
    }

    switch (expression) {
      case 'happy':
        return (
          <g>
            {/* Warm, cheerful closed smile with subtle cheek-dimple endings */}
            <path
              d="M 288 278 C 302 298, 336 298, 348 276"
              fill="none"
              stroke={INK}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 284 275 C 287 273, 290 274, 291 277"
              fill="none"
              stroke={INK}
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M 345 275 C 347 272, 350 272, 352 274"
              fill="none"
              stroke={INK}
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        );
      case 'calm':
        return (
          <path
            d="M 297 284 C 309 292, 329 292, 340 282"
            fill="none"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'surprised':
        return (
          <path
            d="M 318 272 C 331 272, 336 282, 334 293 C 332 303, 325 307, 318 307 C 309 307, 303 301, 303 291 C 303 280, 308 272, 318 272 Z"
            fill="#4a1c24"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'sad':
        return (
          <path
            d="M 294 295 C 308 282, 329 282, 342 294"
            fill="none"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'center center',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 600 840"
        width="600"
        height="840"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{overflow: 'visible'}}
        aria-label="Old man illustrated stickman character"
      >
        <defs>
          {/* Clip path for head cel-shading and cheeks */}
          <clipPath id={headClipId}>
            <path d={HEAD_PATH} />
          </clipPath>

          {/* Clip path for torso clothing layers (shirt, textured vest, suspenders, buckles) */}
          <clipPath id={torsoClipId}>
            <path d={TORSO_PATH} />
          </clipPath>

          {/* Subtle woven tweed texture pattern for the gray vest */}
          <pattern
            id={vestPatternId}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(28)"
          >
            <path
              d="M 0 4 L 16 4 M 0 12 L 16 12"
              stroke="#464e5a"
              strokeWidth="1.4"
              opacity="0.28"
            />
            <path
              d="M 4 0 L 4 16 M 12 0 L 12 16"
              stroke="#99a3b2"
              strokeWidth="1.1"
              opacity="0.22"
            />
            <circle cx="8" cy="8" r="1.1" fill="#3f4652" opacity="0.25" />
          </pattern>

          {/* Soft diffused rosy cheek gradient */}
          <radialGradient id={cheekGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f28490" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#f497a1" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#f497a1" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground contact shadow */}
        <g transform={`translate(300, 788) scale(${shadowScaleX}, 1) translate(-300, -788)`}>
          <ellipse cx="304" cy="788" rx="116" ry="17" fill={INK} opacity="0.11" />
        </g>

        {/* Full character rig anchored at ground for squash & stretch */}
        <g
          transform={`translate(300, 784) scale(${bounceScaleX}, ${bounceScaleY}) translate(-300, -784)`}
        >
          {/* ================= LEGS (Curved Bézier stickman legs) ================= */}
          <g>
            {/* Left (back) leg */}
            <path
              d="M 268 566 C 254 634, 250 704, 258 764"
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Right (front) leg */}
            <path
              d="M 332 566 C 344 634, 348 704, 340 764"
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Left rounded black shoe (pointing slightly right) */}
            <path
              d="M 234 776 C 231 756, 248 746, 270 750 C 292 754, 304 765, 300 778 C 296 786, 240 788, 234 776 Z"
              fill={INK}
              stroke={INK}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 252 758 Q 272 755 286 764"
              fill="none"
              stroke="#453f43"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Right rounded black shoe (pointing slightly right) */}
            <path
              d="M 318 778 C 315 758, 332 748, 354 752 C 378 756, 390 767, 386 780 C 382 788, 324 790, 318 778 Z"
              fill={INK}
              stroke={INK}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 336 760 Q 357 757 371 766"
              fill="none"
              stroke="#453f43"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.65"
            />
          </g>

          {/* ================= BACK ARM (Left curved Bézier stickman arm) ================= */}
          <g>
            <path
              d={leftArmPath}
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Rounded black left hand */}
            <path
              d={`M ${leftHandX - 14} ${leftHandY - 2}
                  C ${leftHandX - 18} ${leftHandY - 14}, ${leftHandX - 2} ${leftHandY - 20}, ${leftHandX + 10} ${leftHandY - 12}
                  C ${leftHandX + 20} ${leftHandY - 4}, ${leftHandX + 18} ${leftHandY + 12}, ${leftHandX + 5} ${leftHandY + 16}
                  C ${leftHandX - 8} ${leftHandY + 19}, ${leftHandX - 14} ${leftHandY + 10}, ${leftHandX - 14} ${leftHandY - 2} Z`}
              fill={INK}
              stroke={INK}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={`M ${leftHandX - 5} ${leftHandY - 8} Q ${leftHandX + 3} ${leftHandY - 10} ${leftHandX + 8} ${leftHandY - 3}`}
              fill="none"
              stroke="#474044"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.6"
            />
          </g>

          {/* ================= TORSO (Soft teardrop in 3/4 view with breathing) ================= */}
          <g
            transform={`translate(300, 580) scale(${torsoBreathScaleX}, ${torsoBreathScaleY}) translate(-300, -580)`}
          >
            {/* Clipped interior clothing layers */}
            <g clipPath={`url(#${torsoClipId})`}>
              {/* 1. White dress shirt base */}
              <path d={TORSO_PATH} fill="#f9fafc" />
              {/* Subtle cool shadow on shirt */}
              <path
                d="M 332 338 C 362 360, 386 410, 396 460 L 320 448 C 330 412, 336 376, 332 338 Z"
                fill="#e2e8f0"
                opacity="0.7"
              />

              {/* 2. Textured gray vest with crisp V-neck opening revealing white shirt */}
              <path
                d="M 244 334 C 266 382, 290 422, 316 452 C 336 420, 352 380, 362 334 L 412 342 L 412 610 L 184 610 L 184 342 Z"
                fill="#757f8e"
              />
              {/* Woven fabric texture overlay */}
              <path
                d="M 244 334 C 266 382, 290 422, 316 452 C 336 420, 352 380, 362 334 L 412 342 L 412 610 L 184 610 L 184 342 Z"
                fill={`url(#${vestPatternId})`}
              />
              {/* Vest upper-left soft rim light */}
              <path
                d="M 206 370 C 230 370, 246 432, 236 520 C 228 560, 212 582, 196 588 L 190 380 Z"
                fill="#929cac"
                opacity="0.34"
              />
              {/* Vest right & bottom cel-shading */}
              <path
                d="M 366 372 C 378 442, 372 528, 334 568 C 304 592, 256 592, 212 566 L 204 606 L 408 606 L 408 372 Z"
                fill="#565f6d"
                opacity="0.58"
              />

              {/* Vest V-neck dark lapel border */}
              <path
                d="M 244 338 C 266 382, 290 422, 316 452 C 336 420, 350 380, 360 338"
                fill="none"
                stroke={INK}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Vest curved 3/4 center placket line & buttons */}
              <path
                d="M 316 452 C 321 496, 323 544, 321 596"
                fill="none"
                stroke="#2e343e"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {[
                {cx: 319, cy: 484},
                {cx: 321, cy: 524},
                {cx: 321, cy: 562},
              ].map((btn, idx) => (
                <g key={idx}>
                  <circle
                    cx={btn.cx}
                    cy={btn.cy}
                    r="6.5"
                    fill="#2b313b"
                    stroke={INK}
                    strokeWidth="3.5"
                  />
                  <circle cx={btn.cx - 2} cy={btn.cy - 2} r="1.7" fill="#6b7483" />
                </g>
              ))}

              {/* Small curved vest welt pocket positioned cleanly between left suspender and center buttons */}
              <path
                d="M 278 532 Q 292 537 306 533"
                fill="none"
                stroke="#2e343e"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 280 537 Q 292 541 304 538"
                fill="none"
                stroke="#49515e"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.6"
              />

              {/* 3. Brown suspenders curving naturally over the 3/4 teardrop torso */}
              {/* Left suspender strap (viewer's left) */}
              <path
                d="M 240 334 C 238 422, 236 508, 244 602 L 270 602 C 262 508, 264 422, 264 334 Z"
                fill="#8d5628"
                stroke={INK}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M 247 344 C 245 426, 244 508, 251 592"
                fill="none"
                stroke="#b0733d"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.6"
              />

              {/* Right suspender strap (viewer's right, slightly foreshortened) */}
              <path
                d="M 340 334 C 352 420, 358 506, 350 602 L 372 602 C 380 506, 374 420, 360 334 Z"
                fill="#7b4920"
                stroke={INK}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M 347 344 C 358 422, 364 506, 356 592"
                fill="none"
                stroke="#9e6433"
                strokeWidth="3.8"
                strokeLinecap="round"
                opacity="0.55"
              />

              {/* Golden buckle on left suspender */}
              <g transform="translate(252, 474) rotate(-2)">
                <rect
                  x="-17"
                  y="-14"
                  width="34"
                  height="28"
                  rx="7"
                  fill="#eab308"
                  stroke={INK}
                  strokeWidth="5.5"
                />
                <rect
                  x="-9"
                  y="-7"
                  width="18"
                  height="14"
                  rx="3"
                  fill="#6e411c"
                  stroke={INK}
                  strokeWidth="3.5"
                />
                {/* Metallic highlight & buckle bar */}
                <path
                  d="M -11 -9 L 8 -9"
                  stroke="#fef08a"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <line
                  x1="-15"
                  y1="0"
                  x2="15"
                  y2="0"
                  stroke="#facc15"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <line
                  x1="-15"
                  y1="0"
                  x2="15"
                  y2="0"
                  stroke={INK}
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              </g>

              {/* Golden buckle on right suspender (slightly narrower in 3/4 view) */}
              <g transform="translate(363, 472) rotate(4)">
                <rect
                  x="-15"
                  y="-14"
                  width="30"
                  height="28"
                  rx="7"
                  fill="#dca306"
                  stroke={INK}
                  strokeWidth="5.5"
                />
                <rect
                  x="-7.5"
                  y="-7"
                  width="15"
                  height="14"
                  rx="3"
                  fill="#613817"
                  stroke={INK}
                  strokeWidth="3.5"
                />
                <path
                  d="M -9 -9 L 6 -9"
                  stroke="#fef08a"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <line
                  x1="-13"
                  y1="0"
                  x2="13"
                  y2="0"
                  stroke="#facc15"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <line
                  x1="-13"
                  y1="0"
                  x2="13"
                  y2="0"
                  stroke={INK}
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              </g>

              {/* 4. Crisp white folded shirt collar points peeking cleanly below the bow tie */}
              <path
                d="M 254 340 C 274 352, 294 364, 314 368 L 284 404 C 266 392, 254 368, 248 342 Z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 356 340 C 340 352, 326 364, 314 368 L 342 400 C 356 388, 362 366, 362 342 Z"
                fill="#eef2f6"
                stroke={INK}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Soft cast shadow from chin onto upper collar */}
              <path
                d="M 238 338 C 276 362, 336 362, 368 338 L 368 354 C 332 374, 274 374, 238 352 Z"
                fill={INK}
                opacity="0.12"
              />
            </g>

            {/* Unified thick rounded outer contour for the torso */}
            <path
              d={TORSO_PATH}
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 5. Red bow tie with sculpted folds (sits cleanly atop collar) */}
            <g transform="translate(314, 368) rotate(2)">
              {/* Left wing (fuller in 3/4 view) */}
              <path
                d="M -8 -6 C -28 -25, -56 -22, -58 0 C -60 22, -30 26, -8 8 Z"
                fill="#d9363e"
                stroke={INK}
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Left wing lower cel-shade */}
              <path
                d="M -12 4 C -28 16, -50 18, -54 2 C -50 20, -26 22, -10 8 Z"
                fill="#a31f27"
                opacity="0.6"
              />
              {/* Left wing upper highlight */}
              <path
                d="M -20 -11 C -32 -16, -45 -14, -49 -5"
                fill="none"
                stroke="#f26b72"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* Left wing fabric fold creases */}
              <path
                d="M -14 -2 Q -31 -7 -42 -6"
                fill="none"
                stroke={INK}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M -14 3 Q -30 8 -40 8"
                fill="none"
                stroke={INK}
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Right wing (slightly foreshortened) */}
              <path
                d="M 8 -6 C 26 -24, 48 -21, 50 -1 C 52 19, 26 23, 8 7 Z"
                fill="#c72b33"
                stroke={INK}
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Right wing lower cel-shade */}
              <path
                d="M 10 3 C 24 14, 42 15, 46 2 C 42 17, 24 19, 10 7 Z"
                fill="#961b22"
                opacity="0.65"
              />
              {/* Right wing fabric fold creases */}
              <path
                d="M 14 -2 Q 28 -6 37 -5"
                fill="none"
                stroke={INK}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 14 3 Q 27 7 35 7"
                fill="none"
                stroke={INK}
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Plump central knot */}
              <path
                d="M -10 -10 C -5 -15, 6 -15, 11 -10 C 14 -3, 14 5, 11 11 C 5 15, -5 15, -10 11 C -13 4, -13 -3, -10 -10 Z"
                fill="#e23d45"
                stroke={INK}
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -5 -7 Q 1 -10 6 -7"
                fill="none"
                stroke="#f5787e"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.7"
              />
            </g>
          </g>

          {/* ================= FRONT ARM (Right curved Bézier stickman arm) ================= */}
          <g>
            <path
              d={rightArmPath}
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Rounded black right hand */}
            <path
              d={`M ${rightHandX - 13} ${rightHandY - 3}
                  C ${rightHandX - 16} ${rightHandY - 15}, ${rightHandX - 2} ${rightHandY - 20}, ${rightHandX + 10} ${rightHandY - 12}
                  C ${rightHandX + 19} ${rightHandY - 4}, ${rightHandX + 17} ${rightHandY + 12}, ${rightHandX + 4} ${rightHandY + 16}
                  C ${rightHandX - 8} ${rightHandY + 18}, ${rightHandX - 14} ${rightHandY + 9}, ${rightHandX - 13} ${rightHandY - 3} Z`}
              fill={INK}
              stroke={INK}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={`M ${rightHandX - 4} ${rightHandY - 8} Q ${rightHandX + 4} ${rightHandY - 10} ${rightHandX + 8} ${rightHandY - 3}`}
              fill="none"
              stroke="#474044"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.6"
            />
          </g>

          {/* ================= HEAD (Organic warm cream + cel-shading + gray hair + face) ================= */}
          <g
            transform={`translate(298, 342) rotate(${headTiltDeg}) translate(-298, ${-342 + headBobY})`}
          >
            {/* Right-side sculpted sweeping gray hair tuft (behind right temple in 3/4 view) */}
            <g>
              <path
                d="M 392 178 C 422 172, 444 186, 442 204 C 441 212, 434 216, 428 218 C 446 226, 448 248, 432 260 C 424 266, 412 272, 394 270 Z"
                fill="#9aa2ae"
                stroke={INK}
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Cel-shade on right tuft underside */}
              <path
                d="M 426 222 C 440 232, 440 248, 426 258 C 418 264, 408 267, 396 266 L 404 224 Z"
                fill="#767f8c"
                opacity="0.68"
              />
              <path
                d="M 406 189 C 419 186, 430 190, 433 199"
                fill="none"
                stroke="#cdd3dc"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.78"
              />
            </g>

            {/* Head base fill (warm cream #fdfbf7) */}
            <path d={HEAD_PATH} fill="#fdfbf7" />

            {/* Clipped cel-shading & diffused cheeks inside the head */}
            <g clipPath={`url(#${headClipId})`}>
              {/* Soft warm upper-left forehead sheen */}
              <ellipse
                cx="248"
                cy="160"
                rx="38"
                ry="20"
                transform="rotate(-24 248 160)"
                fill="#ffffff"
                opacity="0.78"
              />

              {/* Subtle cel-shading crescent along right & lower edge */}
              <path
                d="M 374 118 C 400 168, 398 250, 362 300 C 330 342, 262 348, 202 322 L 222 366 L 434 366 L 434 118 Z"
                fill="#ebe1d2"
                opacity="0.88"
              />
              {/* Secondary deeper warm bounce shadow near right-lower jaw */}
              <path
                d="M 396 180 C 406 238, 390 298, 352 330 C 322 349, 284 352, 252 342 L 266 364 L 428 364 L 428 180 Z"
                fill="#ded1be"
                opacity="0.58"
              />

              {/* Diffused rosy cheeks */}
              <ellipse
                cx="248"
                cy="266"
                rx="28"
                ry="17"
                fill={`url(#${cheekGradId})`}
                opacity={cheekOpacity}
              />
              <ellipse
                cx="372"
                cy="265"
                rx="25"
                ry="16"
                fill={`url(#${cheekGradId})`}
                opacity={cheekOpacity}
              />
            </g>

            {/* Unified thick rounded outer contour for the head */}
            <path
              d={HEAD_PATH}
              fill="none"
              stroke={INK}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Left-side voluminous sweeping gray hair locks (overlapping left temple for 3/4 depth) */}
            <g>
              <path
                d="M 210 148 C 180 146, 152 162, 146 184 C 144 192, 150 198, 158 200 C 138 208, 134 234, 152 248 C 156 251, 160 253, 164 254 C 152 268, 162 288, 186 286 C 198 285, 206 276, 206 266 C 198 250, 196 226, 202 204 C 207 186, 218 164, 210 148 Z"
                fill="#9ea6b2"
                stroke={INK}
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Lower/inner cel-shading on left hair locks */}
              <path
                d="M 164 252 C 158 270, 168 282, 188 280 C 196 279, 201 272, 201 264 C 192 264, 178 260, 164 252 Z"
                fill="#767f8c"
                opacity="0.72"
              />
              <path
                d="M 150 236 C 154 246, 174 250, 196 244 C 196 254, 176 258, 158 250 C 148 245, 146 240, 150 236 Z"
                fill="#767f8c"
                opacity="0.52"
              />
              {/* Soft sweeping volume highlights */}
              <path
                d="M 162 174 C 172 161, 190 158, 202 162"
                fill="none"
                stroke="#d0d6df"
                strokeWidth="5.5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M 152 222 C 160 212, 174 208, 188 212"
                fill="none"
                stroke="#d0d6df"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.74"
              />
              {/* Flowing internal lock separation lines */}
              <path
                d="M 158 200 C 172 197, 184 198, 194 204"
                fill="none"
                stroke={INK}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M 164 253 C 176 250, 188 250, 197 254"
                fill="none"
                stroke={INK}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
            </g>

            {/* Delicate swept wispy gray strands near the crown */}
            <path
              d="M 278 115 C 282 97, 304 91, 318 99"
              fill="none"
              stroke={INK}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M 288 114 C 296 102, 312 100, 324 107"
              fill="none"
              stroke={INK}
              strokeWidth="6.5"
              strokeLinecap="round"
            />

            {/* ================= EYES (with automatic blink & catchlights) ================= */}
            <g>
              {isBlinkingClosed ? (
                <>
                  {/* Left closed eye arc */}
                  <path
                    d="M 264 234 Q 278 242 292 234"
                    fill="none"
                    stroke={INK}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                  {/* Right closed eye arc */}
                  <path
                    d="M 340 234 Q 353 242 365 234"
                    fill="none"
                    stroke={INK}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  {/* Left eye */}
                  <ellipse cx="278" cy="233" rx={eyeLeftRx} ry={renderedEyeRy} fill={INK} />
                  {renderedEyeRy > 7 && (
                    <>
                      <circle cx="274" cy={233 - renderedEyeRy * 0.34} r="4.2" fill="#ffffff" />
                      <circle cx="282" cy={233 + renderedEyeRy * 0.25} r="2" fill="#ffffff" opacity="0.85" />
                    </>
                  )}

                  {/* Right eye (slightly foreshortened for 3/4 view) */}
                  <ellipse cx="353" cy="233" rx={eyeRightRx} ry={renderedEyeRy} fill={INK} />
                  {renderedEyeRy > 7 && (
                    <>
                      <circle cx="349.5" cy={233 - renderedEyeRy * 0.34} r="3.9" fill="#ffffff" />
                      <circle cx="356.5" cy={233 + renderedEyeRy * 0.25} r="1.9" fill="#ffffff" opacity="0.85" />
                    </>
                  )}

                  {/* Warm smile-crinkle cheek lift under eyes when happy */}
                  {expression === 'happy' && (
                    <>
                      <path
                        d="M 264 251 Q 278 245 292 251"
                        fill="none"
                        stroke="#c8b8a4"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                      <path
                        d="M 340 251 Q 353 245 366 251"
                        fill="none"
                        stroke="#c8b8a4"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                    </>
                  )}
                </>
              )}
            </g>

            {/* ================= WHITE CURVED EYEBROWS ================= */}
            {/* Left curved white eyebrow */}
            <g
              transform={`translate(274, ${198 + eyebrowConfig.leftY}) rotate(${eyebrowConfig.leftRot})`}
            >
              <path
                d="M -28 6 C -22 -10, 6 -14, 24 -2 C 28 2, 24 10, 17 8 C 4 2, -12 4, -22 12 C -28 15, -31 11, -28 6 Z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -21 9 C -9 2, 5 1, 17 6"
                fill="none"
                stroke="#dce1e8"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>

            {/* Right curved white eyebrow (slightly foreshortened) */}
            <g
              transform={`translate(354, ${198 + eyebrowConfig.rightY}) rotate(${eyebrowConfig.rightRot})`}
            >
              <path
                d="M -22 -2 C -6 -14, 18 -10, 25 5 C 28 11, 24 14, 18 11 C 9 4, -4 2, -16 8 C -23 10, -26 2, -22 -2 Z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M -15 6 C -4 1, 8 2, 18 8"
                fill="none"
                stroke="#dce1e8"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>

            {/* ================= MOUTH ================= */}
            {renderMouth()}
          </g>
        </g>
      </svg>
    </div>
  );
};
