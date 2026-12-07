import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for procedural room texture');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Muted cream wallpaper (#d8cfc2) with a subtle warm geometric diamond/lattice motif.
 */
export function createWallpaperTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  // Base muted cream #d8cfc2
  ctx.fillStyle = '#d8cfc2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical woven paper grain
  ctx.fillStyle = 'rgba(130, 114, 96, 0.035)';
  for (let x = 0; x < 512; x += 8) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // Delicate geometric diamond lattice
  const step = 64;
  ctx.strokeStyle = 'rgba(145, 130, 112, 0.22)';
  ctx.lineWidth = 2;

  for (let y = -step; y <= 512 + step; y += step) {
    for (let x = -step; x <= 512 + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x, y + step / 2);
      ctx.lineTo(x - step / 2, y);
      ctx.closePath();
      ctx.stroke();

      // Tiny muted dot at diamond intersections
      ctx.fillStyle = 'rgba(128, 113, 96, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, 3.5, 2.5);
}

/**
 * Warm wooden floorboards (#7c5338) with subtle wood grain and plank seams.
 */
export function createWoodFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 1024);

  ctx.fillStyle = '#7c5338';
  ctx.fillRect(0, 0, 1024, 1024);

  const plankCount = 8;
  const plankH = 1024 / plankCount;
  const toneOffsets = [-8, 5, -4, 9, -6, 3, -9, 6];

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const delta = toneOffsets[i % toneOffsets.length];
    const r = Math.min(255, Math.max(0, 124 + delta));
    const g = Math.min(255, Math.max(0, 83 + Math.round(delta * 0.7)));
    const b = Math.min(255, Math.max(0, 56 + Math.round(delta * 0.5)));

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, y, 1024, plankH);

    // Organic longitudinal wood grain streaks
    for (let s = 0; s < 22; s++) {
      const sy = y + ((s * 5.7 + i * 11) % plankH);
      ctx.strokeStyle =
        s % 2 === 0 ? 'rgba(54, 32, 18, 0.16)' : 'rgba(166, 118, 82, 0.12)';
      ctx.lineWidth = 1.5 + (s % 3);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        340,
        sy + Math.sin(i + s) * 6,
        680,
        sy - Math.cos(i + s) * 6,
        1024,
        sy,
      );
      ctx.stroke();
    }

    // Horizontal plank bevel seam
    ctx.fillStyle = 'rgba(42, 24, 14, 0.55)';
    ctx.fillRect(0, y, 1024, 3);
    ctx.fillStyle = 'rgba(176, 130, 92, 0.16)';
    ctx.fillRect(0, y + 3, 1024, 2);

    // Staggered vertical plank end joint
    const jointX = ((i * 317 + 180) % 860) + 80;
    ctx.fillStyle = 'rgba(42, 24, 14, 0.5)';
    ctx.fillRect(jointX, y, 3, plankH);
  }

  return finalizeTexture(canvas, 2.2, 2.2);
}

/**
 * Circular braided multicolor cozy rug texture.
 */
export function createBraidedRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);

  const bands = [
    {r: 250, color: '#46586e'},
    {r: 230, color: '#b55644'},
    {r: 204, color: '#d8cfc2'},
    {r: 184, color: '#d9a441'},
    {r: 158, color: '#5d7263'},
    {r: 134, color: '#b55644'},
    {r: 110, color: '#e1d7c6'},
    {r: 86, color: '#46586e'},
    {r: 62, color: '#d9a441'},
    {r: 38, color: '#a84c3c'},
  ];

  for (const band of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, band.r, 0, Math.PI * 2);
    ctx.fillStyle = band.color;
    ctx.fill();

    // Braided stitch ring
    ctx.strokeStyle = 'rgba(26, 22, 24, 0.24)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 235, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 9]);
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 12, 0.15, Math.PI * 2 + 0.15);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft muted red & cream gingham plaid texture for the window valance.
 */
export function createPlaidValanceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  // Warm cream base
  ctx.fillStyle = '#efe7da';
  ctx.fillRect(0, 0, 256, 256);

  const stripe = 32;
  // Horizontal muted red stripes
  ctx.fillStyle = 'rgba(168, 68, 62, 0.45)';
  for (let y = 0; y < 256; y += stripe * 2) {
    ctx.fillRect(0, y, 256, stripe);
  }

  // Vertical muted red stripes (overlaps become deeper plaid squares)
  ctx.fillStyle = 'rgba(168, 68, 62, 0.45)';
  for (let x = 0; x < 256; x += stripe * 2) {
    ctx.fillRect(x, 0, stripe, 256);
  }

  // Fine accent stitch lines
  ctx.strokeStyle = 'rgba(115, 38, 35, 0.28)';
  ctx.lineWidth = 2;
  for (let i = stripe / 2; i < 256; i += stripe * 2) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 3.5, 1);
}

/**
 * Cozy ribbed knitted yellow wool texture for the sweater draped over the right chair.
 */
export function createKnitSweaterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  ctx.fillStyle = '#e2b245';
  ctx.fillRect(0, 0, 256, 256);

  // Ribbed knit V-stitches
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(168, 116, 24, 0.25)' : 'rgba(255, 232, 160, 0.22)';
    ctx.fillRect(x, 0, 8, 256);

    for (let y = 0; y < 256; y += 14) {
      ctx.strokeStyle = 'rgba(145, 96, 18, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + 8, y + 8);
      ctx.lineTo(x + 14, y);
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, 2.5, 2.5);
}

/**
 * Round wall clock face reading cleanly at 6:00.
 */
export function createClockFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Warm cream dial
  ctx.fillStyle = '#f6efe3';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle inner vignette ring
  const grad = ctx.createRadialGradient(cx, cy, 140, cx, cy, 248);
  grad.addColorStop(0, 'rgba(246, 239, 227, 0)');
  grad.addColorStop(1, 'rgba(176, 158, 134, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Outer minute track
  ctx.strokeStyle = '#3a322d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 226, 0, Math.PI * 2);
  ctx.stroke();

  // Hour markers
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6 - Math.PI / 2;
    const isCardinal = i % 3 === 0;
    const rOuter = 212;
    const rInner = isCardinal ? 176 : 190;

    ctx.strokeStyle = '#241e1b';
    ctx.lineWidth = isCardinal ? 11 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
    ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
    ctx.stroke();
  }

  // Minute hand pointing straight up to 12:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 154);
  ctx.stroke();

  // Hour hand pointing straight down to 6:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy + 112);
  ctx.stroke();

  // Brass center pin
  ctx.fillStyle = '#c89a45';
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean illustrated SVG portrait of the old man's wife (matching the 2D character art style)
 * for the framed photo on the living room wall shelf.
 */
export const WIFE_PORTRAIT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="240" height="300">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f2e6d5" />
      <stop offset="100%" stop-color="#dfd0ba" />
    </linearGradient>
    <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ef8a94" stop-opacity="0.8" />
      <stop offset="100%" stop-color="#ef8a94" stop-opacity="0" />
    </radialGradient>
    <clipPath id="headClip">
      <path d="M 120 74 C 154 74, 174 98, 174 132 C 174 166, 154 188, 120 188 C 86 188, 66 166, 66 132 C 66 98, 86 74, 120 74 Z" />
    </clipPath>
  </defs>

  <!-- Warm sepia-cream studio portrait backdrop -->
  <rect width="240" height="300" fill="url(#bg)" />
  <ellipse cx="120" cy="145" rx="92" ry="118" fill="#faf3e8" opacity="0.45" />

  <!-- Soft silver-gray bun behind head -->
  <circle cx="120" cy="56" r="28" fill="#b4bcc8" stroke="#1a1618" stroke-width="7" />
  <path d="M 104 48 Q 120 38 136 48" fill="none" stroke="#dde2ea" stroke-width="4" stroke-linecap="round" />

  <!-- Shoulders & cozy knitted lavender-blue cardigan + pearl necklace -->
  <path d="M 48 300 C 52 232, 82 204, 120 204 C 158 204, 188 232, 192 300 Z"
        fill="#6e7fa0" stroke="#1a1618" stroke-width="7" stroke-linejoin="round" />
  <path d="M 94 206 C 106 232, 134 232, 146 206 L 136 254 L 120 264 L 104 254 Z"
        fill="#fbf8f2" stroke="#1a1618" stroke-width="5.5" stroke-linejoin="round" />
  <!-- Pearl necklace -->
  <g fill="#fffdf8" stroke="#1a1618" stroke-width="3">
    <circle cx="96" cy="216" r="5" />
    <circle cx="107" cy="224" r="5.2" />
    <circle cx="120" cy="227" r="5.5" />
    <circle cx="133" cy="224" r="5.2" />
    <circle cx="144" cy="216" r="5" />
  </g>

  <!-- Neck -->
  <rect x="108" y="180" width="24" height="30" rx="10" fill="#fdfbf7" stroke="#1a1618" stroke-width="6.5" />

  <!-- Back hair volume -->
  <path d="M 60 124 C 54 156, 66 184, 88 188 L 152 188 C 174 184, 186 156, 180 124 C 174 86, 152 68, 120 68 C 88 68, 66 86, 60 124 Z"
        fill="#aeb7c4" stroke="#1a1618" stroke-width="7" stroke-linejoin="round" />

  <!-- Warm cream head with cel-shading -->
  <path d="M 120 74 C 154 74, 174 98, 174 132 C 174 166, 154 188, 120 188 C 86 188, 66 166, 66 132 C 66 98, 86 74, 120 74 Z"
        fill="#fdfbf7" />
  <g clip-path="url(#headClip)">
    <path d="M 156 74 C 168 106, 166 154, 142 178 C 122 192, 92 190, 72 176 L 82 200 L 184 200 L 184 74 Z"
          fill="#ebe0cf" opacity="0.82" />
    <ellipse cx="90" cy="149" rx="15" ry="9" fill="url(#cheek)" />
    <ellipse cx="150" cy="149" rx="15" ry="9" fill="url(#cheek)" />
  </g>
  <path d="M 120 74 C 154 74, 174 98, 174 132 C 174 166, 154 188, 120 188 C 86 188, 66 166, 66 132 C 66 98, 86 74, 120 74 Z"
        fill="none" stroke="#1a1618" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Soft parted silver-gray bangs -->
  <path d="M 65 124 C 74 94, 98 84, 120 96 C 110 74, 82 70, 65 100 Z"
        fill="#c2cad5" stroke="#1a1618" stroke-width="6.5" stroke-linejoin="round" />
  <path d="M 175 124 C 166 94, 142 84, 120 96 C 130 74, 158 70, 175 100 Z"
        fill="#b4bcc8" stroke="#1a1618" stroke-width="6.5" stroke-linejoin="round" />

  <!-- Round vintage glasses -->
  <g stroke="#b88b3b" stroke-width="4.5" fill="rgba(255,255,255,0.22)">
    <circle cx="98" cy="133" r="16" />
    <circle cx="142" cy="133" r="16" />
    <path d="M 114 133 Q 120 129 126 133" fill="none" />
  </g>

  <!-- Kind smiling eyes -->
  <ellipse cx="98" cy="134" rx="5.2" ry="6.4" fill="#1a1618" />
  <circle cx="96" cy="131.5" r="2" fill="#ffffff" />
  <ellipse cx="142" cy="134" rx="5.2" ry="6.4" fill="#1a1618" />
  <circle cx="140" cy="131.5" r="2" fill="#ffffff" />

  <!-- Gentle smile -->
  <path d="M 105 159 C 113 169, 127 169, 135 159"
        fill="none" stroke="#1a1618" stroke-width="5.5" stroke-linecap="round" />

  <!-- Warm portrait matte border -->
  <rect x="6" y="6" width="228" height="288" fill="none" stroke="#c8b69c" stroke-width="10" />
</svg>
`.trim();

/**
 * Loads the clean SVG wife portrait onto a Three.js CanvasTexture asynchronously.
 */
export function loadWifePortraitTexture(): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const encoded = encodeURIComponent(WIFE_PORTRAIT_SVG);
    img.onload = () => {
      const [canvas, ctx] = createCanvas(240, 300);
      ctx.drawImage(img, 0, 0, 240, 300);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = (err) => reject(err);
    img.src = `data:image/svg+xml;charset=utf-8,${encoded}`;
  });
}
