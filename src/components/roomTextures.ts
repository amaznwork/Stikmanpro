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
 * Luminous warm cream wallpaper (#efe8dc) with a subtle floral/geometric motif.
 */
export function createWallpaperTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  // Luminous warm cream base
  ctx.fillStyle = '#efe8dc';
  ctx.fillRect(0, 0, 512, 512);

  // Very gentle paper warmth stripes
  ctx.fillStyle = 'rgba(182, 166, 144, 0.06)';
  for (let x = 0; x < 512; x += 16) {
    ctx.fillRect(x, 0, 3, 512);
  }

  // Subtle geometric trellis + delicate 4-petal botanical motif
  const step = 64;
  ctx.strokeStyle = 'rgba(184, 168, 146, 0.24)';
  ctx.lineWidth = 1.6;

  for (let y = -step; y <= 512 + step; y += step) {
    for (let x = -step; x <= 512 + step; x += step) {
      // Soft diamond line
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x, y + step / 2);
      ctx.lineTo(x - step / 2, y);
      ctx.closePath();
      ctx.stroke();

      // Tiny 4-petal floral accent inside each diamond
      ctx.fillStyle = 'rgba(196, 178, 154, 0.28)';
      const petals = [
        [0, -5],
        [5, 0],
        [0, 5],
        [-5, 0],
      ];
      for (const [px, py] of petals) {
        ctx.beginPath();
        ctx.arc(x + px, y + py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(222, 208, 188, 0.5)';
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, 3.2, 2.4);
}

/**
 * Vertical tongue-and-groove pastel slate-blue wainscoting (#6d89ad).
 */
export function createWainscotingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  ctx.fillStyle = '#6d89ad';
  ctx.fillRect(0, 0, 512, 512);

  const slatCount = 12;
  const slatW = 512 / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const x = i * slatW;
    // Slight per-board tonal variation
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(30, 48, 72, 0.045)';
    ctx.fillRect(x, 0, slatW, 512);

    // Subtle vertical wood grain
    ctx.strokeStyle = 'rgba(42, 62, 88, 0.07)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + slatW * 0.35, 0);
    ctx.lineTo(x + slatW * 0.38, 512);
    ctx.stroke();

    // Vertical beadboard groove shadow + highlight
    ctx.fillStyle = 'rgba(42, 58, 82, 0.32)';
    ctx.fillRect(x, 0, 2.5, 512);
    ctx.fillStyle = 'rgba(186, 208, 234, 0.24)';
    ctx.fillRect(x + 2.5, 0, 1.8, 512);
  }

  return finalizeTexture(canvas, 3.6, 1);
}

/**
 * Warm honey-oak wooden floorboards (#c48e5a) — clean golden oak, never dark red.
 */
export function createWoodFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 1024);

  ctx.fillStyle = '#c48e5a';
  ctx.fillRect(0, 0, 1024, 1024);

  const plankCount = 8;
  const plankH = 1024 / plankCount;
  const toneOffsets = [-7, 6, -4, 8, -5, 4, -8, 6];

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const delta = toneOffsets[i % toneOffsets.length];
    const r = Math.min(255, Math.max(0, 196 + delta));
    const g = Math.min(255, Math.max(0, 142 + Math.round(delta * 0.85)));
    const b = Math.min(255, Math.max(0, 90 + Math.round(delta * 0.65)));

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, y, 1024, plankH);

    // Soft honey-oak longitudinal wood grain
    for (let s = 0; s < 18; s++) {
      const sy = y + ((s * 6.8 + i * 13) % plankH);
      ctx.strokeStyle =
        s % 2 === 0 ? 'rgba(130, 88, 46, 0.14)' : 'rgba(232, 194, 142, 0.16)';
      ctx.lineWidth = 1.6 + (s % 2.5);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        340,
        sy + Math.sin(i + s) * 5,
        680,
        sy - Math.cos(i + s) * 5,
        1024,
        sy,
      );
      ctx.stroke();
    }

    // Clean warm-brown plank bevel seam
    ctx.fillStyle = 'rgba(116, 78, 42, 0.45)';
    ctx.fillRect(0, y, 1024, 3);
    ctx.fillStyle = 'rgba(240, 206, 158, 0.22)';
    ctx.fillRect(0, y + 3, 1024, 2);

    // Staggered vertical plank end joint
    const jointX = ((i * 317 + 190) % 840) + 90;
    ctx.fillStyle = 'rgba(116, 78, 42, 0.42)';
    ctx.fillRect(jointX, y, 3, plankH);
  }

  return finalizeTexture(canvas, 2.2, 2.2);
}

/**
 * Circular braided multicolor cozy rug texture (bright, clean woven bands).
 */
export function createBraidedRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);

  const bands = [
    {r: 250, color: '#5c7ca3'},
    {r: 228, color: '#d46b56'},
    {r: 204, color: '#f2e8d5'},
    {r: 182, color: '#f2c438'},
    {r: 156, color: '#70917a'},
    {r: 132, color: '#d46b56'},
    {r: 108, color: '#f4ecdc'},
    {r: 84, color: '#5c7ca3'},
    {r: 60, color: '#f2c438'},
    {r: 36, color: '#c85e4b'},
  ];

  for (const band of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, band.r, 0, Math.PI * 2);
    ctx.fillStyle = band.color;
    ctx.fill();

    // Braided stitch ring
    ctx.strokeStyle = 'rgba(42, 34, 30, 0.2)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 250, 240, 0.28)';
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

  // Clean warm cream base
  ctx.fillStyle = '#f5eee2';
  ctx.fillRect(0, 0, 256, 256);

  const stripe = 32;
  ctx.fillStyle = 'rgba(186, 82, 76, 0.42)';
  for (let y = 0; y < 256; y += stripe * 2) {
    ctx.fillRect(0, y, 256, stripe);
  }
  for (let x = 0; x < 256; x += stripe * 2) {
    ctx.fillRect(x, 0, stripe, 256);
  }

  ctx.strokeStyle = 'rgba(138, 52, 48, 0.24)';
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
 * Bright warm yellow ribbed knit texture (#f2c438) for the draped sweater.
 */
export function createKnitSweaterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  ctx.fillStyle = '#f2c438';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(196, 146, 20, 0.2)' : 'rgba(255, 242, 178, 0.24)';
    ctx.fillRect(x, 0, 8, 256);

    for (let y = 0; y < 256; y += 14) {
      ctx.strokeStyle = 'rgba(176, 128, 16, 0.3)';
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
 * Large stylized wall clock face with bold legible numbers 1–12 and thick hands at 6:00.
 */
export function createClockFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Crisp warm cream dial
  ctx.fillStyle = '#fbf7ef';
  ctx.fillRect(0, 0, 512, 512);

  // Very subtle soft edge shading
  const grad = ctx.createRadialGradient(cx, cy, 170, cx, cy, 252);
  grad.addColorStop(0, 'rgba(251, 247, 239, 0)');
  grad.addColorStop(1, 'rgba(195, 180, 158, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Clean outer ring
  ctx.strokeStyle = '#241e1c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle minute dots around rim
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6 - Math.PI / 2;
    const rx = cx + Math.cos(angle) * 214;
    const ry = cy + Math.sin(angle) * 214;
    ctx.fillStyle = '#241e1c';
    ctx.beginPath();
    ctx.arc(rx, ry, i % 3 === 0 ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold legible black numbers 1 to 12
  ctx.fillStyle = '#1a1618';
  ctx.font = 'bold 46px "Trebuchet MS", "Arial Rounded MT Bold", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let n = 1; n <= 12; n++) {
    const angle = (n * Math.PI) / 6 - Math.PI / 2;
    const numR = 172;
    const nx = cx + Math.cos(angle) * numR;
    const ny = cy + Math.sin(angle) * numR + 2;
    ctx.fillText(String(n), nx, ny);
  }

  // Thick minute hand pointing straight up to 12:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 126);
  ctx.stroke();

  // Thick hour hand pointing straight down to 6:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy + 94);
  ctx.stroke();

  // Center pin
  ctx.fillStyle = '#d4a13e';
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft nocturnal window backdrop (#3b486b) with blurred silhouettes of distant snowy houses and pine trees.
 */
export function createSnowyNightBackdropTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  // Soft night blue gradient (#3b486b)
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#2f3b5c');
  sky.addColorStop(0.55, '#3b486b');
  sky.addColorStop(1, '#506086');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Soft moon glow
  const moonGlow = ctx.createRadialGradient(365, 118, 12, 365, 118, 110);
  moonGlow.addColorStop(0, 'rgba(235, 242, 255, 0.85)');
  moonGlow.addColorStop(0.3, 'rgba(182, 202, 240, 0.3)');
  moonGlow.addColorStop(1, 'rgba(59, 72, 107, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, 512, 512);

  // Distant blurred hills, snowy pine trees & cozy house silhouettes
  ctx.save();
  ctx.filter = 'blur(5px)';

  // Far misty hill
  ctx.fillStyle = '#4a587c';
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.quadraticCurveTo(140, 325, 290, 365);
  ctx.quadraticCurveTo(420, 395, 512, 340);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Soft pine silhouettes
  const drawSoftPine = (x: number, baseY: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + w * 0.5, baseY);
    ctx.lineTo(x - w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    // Soft snow highlight on upper slopes
    ctx.fillStyle = 'rgba(218, 229, 248, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + w * 0.28, baseY - h * 0.45);
    ctx.lineTo(x - w * 0.28, baseY - h * 0.45);
    ctx.closePath();
    ctx.fill();
  };

  drawSoftPine(72, 415, 92, 165, '#2b3754');
  drawSoftPine(150, 420, 74, 130, '#303d5e');
  drawSoftPine(390, 415, 86, 155, '#2b3754');
  drawSoftPine(462, 422, 95, 175, '#27324e');

  // Distant snowy cottage silhouette #1 (left-center)
  ctx.fillStyle = '#2d3957';
  ctx.fillRect(195, 345, 76, 62);
  ctx.beginPath();
  ctx.moveTo(185, 348);
  ctx.lineTo(233, 304);
  ctx.lineTo(281, 348);
  ctx.closePath();
  ctx.fill();
  // Snowy roof cap
  ctx.strokeStyle = 'rgba(226, 236, 252, 0.72)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(187, 347);
  ctx.lineTo(233, 305);
  ctx.lineTo(279, 347);
  ctx.stroke();

  // Distant snowy cottage silhouette #2 (right-center)
  ctx.fillStyle = '#323f60';
  ctx.fillRect(298, 358, 62, 52);
  ctx.beginPath();
  ctx.moveTo(290, 360);
  ctx.lineTo(329, 326);
  ctx.lineTo(368, 360);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(292, 359);
  ctx.lineTo(329, 327);
  ctx.lineTo(366, 359);
  ctx.stroke();

  // Warm tiny distant cottage window glows
  ctx.fillStyle = 'rgba(255, 224, 150, 0.75)';
  ctx.fillRect(214, 365, 14, 16);
  ctx.fillRect(239, 365, 14, 16);
  ctx.fillRect(321, 375, 14, 14);

  // Foreground snowy drift
  ctx.fillStyle = '#b9c8e4';
  ctx.beginPath();
  ctx.moveTo(0, 418);
  ctx.quadraticCurveTo(160, 392, 310, 412);
  ctx.quadraticCurveTo(430, 424, 512, 404);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean illustrated SVG portrait of the old man's wife:
 * warm yellow background, curly gray hair, yellow vest, and purple blouse.
 */
export const WIFE_PORTRAIT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="240" height="300">
  <defs>
    <linearGradient id="yellowBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fbe486" />
      <stop offset="100%" stop-color="#f2cc52" />
    </linearGradient>
    <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f0828f" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#f0828f" stop-opacity="0" />
    </radialGradient>
    <clipPath id="headClip">
      <path d="M 120 74 C 154 74, 174 98, 174 134 C 174 168, 154 190, 120 190 C 86 190, 66 168, 66 134 C 66 98, 86 74, 120 74 Z" />
    </clipPath>
  </defs>

  <!-- Warm bright yellow portrait backdrop -->
  <rect width="240" height="300" fill="url(#yellowBg)" />
  <ellipse cx="120" cy="148" rx="94" ry="118" fill="#fff3b8" opacity="0.45" />

  <!-- Curly gray hair cloud behind & around head -->
  <g fill="#aeb6c2" stroke="#1a1618" stroke-width="7" stroke-linejoin="round">
    <circle cx="84" cy="78" r="24" />
    <circle cx="120" cy="64" r="28" />
    <circle cx="156" cy="78" r="24" />
    <circle cx="62" cy="112" r="24" />
    <circle cx="178" cy="112" r="24" />
    <circle cx="60" cy="148" r="23" />
    <circle cx="180" cy="148" r="23" />
    <circle cx="72" cy="176" r="20" />
    <circle cx="168" cy="176" r="20" />
  </g>
  <!-- Soft curl highlight arcs -->
  <g fill="none" stroke="#dce2ea" stroke-width="4" stroke-linecap="round">
    <path d="M 106 50 Q 120 42 134 50" />
    <path d="M 52 104 Q 58 94 68 98" />
    <path d="M 172 98 Q 182 94 188 104" />
  </g>

  <!-- Purple blouse shoulders & sleeves -->
  <path d="M 42 300 C 46 232, 78 204, 120 204 C 162 204, 194 232, 198 300 Z"
        fill="#8d5ea8" stroke="#1a1618" stroke-width="7" stroke-linejoin="round" />

  <!-- Yellow vest layered over the purple blouse -->
  <path d="M 74 208 C 82 238, 100 256, 120 264 C 140 256, 158 238, 166 208 L 182 300 L 58 300 Z"
        fill="#f0c13c" stroke="#1a1618" stroke-width="7" stroke-linejoin="round" />
  <!-- Vest center placket & buttons -->
  <line x1="120" y1="264" x2="120" y2="300" stroke="#1a1618" stroke-width="5" />
  <circle cx="120" cy="278" r="4.5" fill="#7a5414" stroke="#1a1618" stroke-width="2.5" />

  <!-- Purple blouse rounded collar -->
  <path d="M 96 204 C 102 222, 114 230, 120 226 C 126 230, 138 222, 144 204"
        fill="#a372bf" stroke="#1a1618" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Neck -->
  <rect x="108" y="182" width="24" height="28" rx="10" fill="#fdfbf7" stroke="#1a1618" stroke-width="6.5" />

  <!-- Warm cream head with cel-shading -->
  <path d="M 120 74 C 154 74, 174 98, 174 134 C 174 168, 154 190, 120 190 C 86 190, 66 168, 66 134 C 66 98, 86 74, 120 74 Z"
        fill="#fdfbf7" />
  <g clip-path="url(#headClip)">
    <path d="M 156 74 C 168 106, 166 156, 142 180 C 122 194, 92 192, 72 178 L 82 202 L 184 202 L 184 74 Z"
          fill="#ebe0cf" opacity="0.82" />
    <ellipse cx="90" cy="150" rx="15" ry="9" fill="url(#cheek)" />
    <ellipse cx="150" cy="150" rx="15" ry="9" fill="url(#cheek)" />
  </g>
  <path d="M 120 74 C 154 74, 174 98, 174 134 C 174 168, 154 190, 120 190 C 86 190, 66 168, 66 134 C 66 98, 86 74, 120 74 Z"
        fill="none" stroke="#1a1618" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Curly gray bangs overlapping forehead -->
  <path d="M 68 118 C 76 86, 102 74, 120 92 C 138 74, 164 86, 172 118 C 156 100, 138 98, 120 106 C 102 98, 84 100, 68 118 Z"
        fill="#c2cad6" stroke="#1a1618" stroke-width="6.5" stroke-linejoin="round" />

  <!-- Round vintage glasses -->
  <g stroke="#a87c32" stroke-width="4.5" fill="rgba(255,255,255,0.25)">
    <circle cx="98" cy="135" r="15.5" />
    <circle cx="142" cy="135" r="15.5" />
    <path d="M 113.5 135 Q 120 131 126.5 135" fill="none" />
  </g>

  <!-- Kind smiling eyes -->
  <ellipse cx="98" cy="136" rx="5.2" ry="6.5" fill="#1a1618" />
  <circle cx="96" cy="133.5" r="2" fill="#ffffff" />
  <ellipse cx="142" cy="136" rx="5.2" ry="6.5" fill="#1a1618" />
  <circle cx="140" cy="133.5" r="2" fill="#ffffff" />

  <!-- Warm smile -->
  <path d="M 104 160 C 113 171, 127 171, 136 160"
        fill="none" stroke="#1a1618" stroke-width="5.8" stroke-linecap="round" />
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
