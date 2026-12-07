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
  tex.wrapS = repeatX === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic pseudo-random helper for repeatable procedural grain. */
function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * High-res vintage cream wallpaper (1024x1024) with delicate floral & diamond damask pattern,
 * woven paper grain, and soft aged corner/edge vignetting.
 */
export function createWallpaperTexture(): THREE.CanvasTexture {
  const size = 1024;
  const [canvas, ctx] = createCanvas(size, size);

  // Warm vintage cream paper base
  ctx.fillStyle = '#ebe1d0';
  ctx.fillRect(0, 0, size, size);

  // Fine organic paper texture speckles & subtle vertical slubs
  for (let i = 0; i < 4200; i++) {
    const px = hash2d(i, 1.3) * size;
    const py = hash2d(i, 7.9) * size;
    const dark = hash2d(i, 3.7) > 0.5;
    ctx.fillStyle = dark ? 'rgba(130, 112, 92, 0.055)' : 'rgba(255, 250, 240, 0.08)';
    ctx.fillRect(px, py, 2 + hash2d(i, 9.1) * 3, 2);
  }
  ctx.fillStyle = 'rgba(155, 138, 118, 0.045)';
  for (let x = 0; x < size; x += 16) {
    ctx.fillRect(x, 0, 2, size);
  }

  // Delicate vintage diamond trellis & 4-petal botanical motif
  const step = 64;
  for (let y = -step; y <= size + step; y += step) {
    for (let x = -step; x <= size + step; x += step) {
      // Soft double-line diamond lattice
      ctx.strokeStyle = 'rgba(162, 145, 124, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x, y + step / 2);
      ctx.lineTo(x - step / 2, y);
      ctx.closePath();
      ctx.stroke();

      // Tiny inner dotted diamond
      ctx.strokeStyle = 'rgba(176, 158, 136, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2 + 8);
      ctx.lineTo(x + step / 2 - 8, y);
      ctx.lineTo(x, y + step / 2 - 8);
      ctx.lineTo(x - step / 2 + 8, y);
      ctx.closePath();
      ctx.stroke();

      // Delicate vintage botanical floret in center
      ctx.fillStyle = 'rgba(174, 154, 130, 0.3)';
      const petals: Array<[number, number]> = [
        [0, -7],
        [7, 0],
        [0, 7],
        [-7, 0],
      ];
      for (const [px, py] of petals) {
        ctx.beginPath();
        ctx.ellipse(x + px, y + py, px === 0 ? 2.6 : 4.2, py === 0 ? 2.6 : 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(205, 184, 152, 0.45)';
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Tiny corner accent dot
      ctx.fillStyle = 'rgba(148, 132, 114, 0.26)';
      ctx.beginPath();
      ctx.arc(x + step / 2, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle warm linen depth variation (seamless for tiling)
  const bandGrad = ctx.createLinearGradient(0, 0, 0, size);
  bandGrad.addColorStop(0, 'rgba(72, 64, 74, 0.08)');
  bandGrad.addColorStop(0.5, 'rgba(255, 248, 232, 0.03)');
  bandGrad.addColorStop(1, 'rgba(72, 64, 74, 0.08)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 0, size, size);

  return finalizeTexture(canvas, 2.6, 1.8);
}

/**
 * Vertical tongue-and-groove pastel slate-blue wainscoting (#627d9e) with realistic wood grain & joints.
 */
export function createWainscotingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 512);

  ctx.fillStyle = '#627d9e';
  ctx.fillRect(0, 0, 1024, 512);

  const slatCount = 18;
  const slatW = 1024 / slatCount;

  for (let i = 0; i < slatCount; i++) {
    const x = i * slatW;
    const toneShift = (hash2d(i, 4.1) - 0.5) * 14;
    const r = Math.round(98 + toneShift * 0.8);
    const g = Math.round(125 + toneShift * 0.9);
    const b = Math.round(158 + toneShift);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(x, 0, slatW, 512);

    // Subtle painted wood grain brush strokes
    for (let gLine = 0; gLine < 6; gLine++) {
      const gx = x + (gLine + 0.5) * (slatW / 6);
      ctx.strokeStyle = gLine % 2 === 0 ? 'rgba(32, 48, 70, 0.08)' : 'rgba(205, 224, 245, 0.08)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 2, 170, gx - 2, 340, gx + 1, 512);
      ctx.stroke();
    }

    // Crisp vertical beadboard groove
    ctx.fillStyle = 'rgba(26, 38, 56, 0.45)';
    ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = 'rgba(182, 206, 232, 0.28)';
    ctx.fillRect(x + 3, 0, 2, 512);
  }

  // Subtle top & bottom shadow gradient on wainscoting
  const shade = ctx.createLinearGradient(0, 0, 0, 512);
  shade.addColorStop(0, 'rgba(24, 34, 50, 0.22)');
  shade.addColorStop(0.14, 'rgba(24, 34, 50, 0)');
  shade.addColorStop(0.84, 'rgba(24, 34, 50, 0)');
  shade.addColorStop(1, 'rgba(24, 34, 50, 0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1024, 512);

  return finalizeTexture(canvas, 2.2, 1);
}

/**
 * Rich high-res wooden floorboards (1024x1024 diffuse + bump map):
 * varied warm oak/amber plank tones, organic wood grain, knots, and dark beveled joints.
 */
export function createWoodFloorTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const [canvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const plankCount = 8;
  const plankH = size / plankCount;
  const palette: Array<[number, number, number]> = [
    [186, 132, 82],
    [168, 115, 70],
    [196, 144, 92],
    [158, 108, 66],
    [180, 126, 78],
    [172, 121, 74],
    [192, 138, 88],
    [162, 111, 68],
  ];

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const jointX = Math.round(((i * 347 + 210) % 740) + 140);

    // Split each row into two individually toned boards at jointX
    const segments = [
      {x0: 0, w: jointX, col: palette[i % palette.length]},
      {x0: jointX, w: size - jointX, col: palette[(i + 3) % palette.length]},
    ];

    for (const seg of segments) {
      const [r, g, b] = seg.col;
      const plankGrad = ctx.createLinearGradient(seg.x0, y, seg.x0, y + plankH);
      plankGrad.addColorStop(0, `rgb(${Math.min(255, r + 8)}, ${Math.min(255, g + 6)}, ${Math.min(255, b + 4)})`);
      plankGrad.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
      plankGrad.addColorStop(1, `rgb(${Math.max(0, r - 12)}, ${Math.max(0, g - 10)}, ${Math.max(0, b - 8)})`);
      ctx.fillStyle = plankGrad;
      ctx.fillRect(seg.x0, y, seg.w, plankH);

      // Organic longitudinal wood grain & wavy fiber rings
      for (let s = 0; s < 26; s++) {
        const sy = y + 6 + hash2d(i * 31 + s, seg.x0 * 0.01) * (plankH - 12);
        const wave = (hash2d(s, i + 2.3) - 0.5) * 14;
        const dark = s % 3 !== 0;

        ctx.strokeStyle = dark ? 'rgba(84, 50, 24, 0.19)' : 'rgba(236, 194, 142, 0.17)';
        ctx.lineWidth = 1.2 + hash2d(s, i) * 2.4;
        ctx.beginPath();
        ctx.moveTo(seg.x0, sy);
        ctx.bezierCurveTo(
          seg.x0 + seg.w * 0.33,
          sy + wave,
          seg.x0 + seg.w * 0.66,
          sy - wave * 0.8,
          seg.x0 + seg.w,
          sy + wave * 0.25,
        );
        ctx.stroke();

        // Matching grain relief on bump map
        bCtx.strokeStyle = dark ? 'rgba(65, 65, 65, 0.28)' : 'rgba(185, 185, 185, 0.22)';
        bCtx.lineWidth = 1.6;
        bCtx.beginPath();
        bCtx.moveTo(seg.x0, sy);
        bCtx.bezierCurveTo(
          seg.x0 + seg.w * 0.33,
          sy + wave,
          seg.x0 + seg.w * 0.66,
          sy - wave * 0.8,
          seg.x0 + seg.w,
          sy + wave * 0.25,
        );
        bCtx.stroke();
      }

      // Occasional warm organic wood knot
      if (hash2d(i, seg.x0 + 5) > 0.45 && seg.w > 220) {
        const kx = seg.x0 + 60 + hash2d(i, 9.4) * (seg.w - 120);
        const ky = y + 26 + hash2d(i, 2.7) * (plankH - 52);
        ctx.strokeStyle = 'rgba(78, 46, 22, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 18, 7, 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(72, 42, 20, 0.34)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 6, 3, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Deep dark horizontal plank bevel seam
    ctx.fillStyle = 'rgba(42, 24, 12, 0.72)';
    ctx.fillRect(0, y, size, 4);
    ctx.fillStyle = 'rgba(244, 208, 160, 0.24)';
    ctx.fillRect(0, y + 4, size, 2);

    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y, size, 4);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, y + 4, size, 2);

    // Vertical end-butt joint + subtle peg/nail dots
    ctx.fillStyle = 'rgba(42, 24, 12, 0.68)';
    ctx.fillRect(jointX, y, 4, plankH);
    bCtx.fillStyle = '#1a1a1a';
    bCtx.fillRect(jointX, y, 4, plankH);

    ctx.fillStyle = 'rgba(54, 32, 16, 0.55)';
    ctx.beginPath();
    ctx.arc(jointX - 10, y + 24, 2.6, 0, Math.PI * 2);
    ctx.arc(jointX - 10, y + plankH - 24, 2.6, 0, Math.PI * 2);
    ctx.arc(jointX + 14, y + 24, 2.6, 0, Math.PI * 2);
    ctx.arc(jointX + 14, y + plankH - 24, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(canvas, 2.4, 2.4, true),
    bumpMap: finalizeTexture(bumpCanvas, 2.4, 2.4, false),
  };
}

/**
 * Warm honey-oak wood grain texture for furniture (table, chairs, shelf, window frame)
 * so wooden pieces look genuinely handcrafted rather than smooth plastic.
 */
export function createFurnitureWoodTexture(baseHex = '#be8550'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tonal wood bands
  for (let y = 0; y < 512; y += 6) {
    const dark = hash2d(y, 1.9) > 0.5;
    ctx.fillStyle = dark ? 'rgba(92, 54, 24, 0.08)' : 'rgba(246, 212, 166, 0.09)';
    ctx.fillRect(0, y, 512, 3 + hash2d(y, 3.3) * 4);
  }

  // Flowing grain fibers
  for (let i = 0; i < 64; i++) {
    const y0 = hash2d(i, 5.1) * 512;
    const amp = (hash2d(i, 8.7) - 0.5) * 18;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(84, 48, 22, 0.16)' : 'rgba(244, 206, 158, 0.14)';
    ctx.lineWidth = 1.2 + hash2d(i, 2.2) * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + amp, 340, y0 - amp, 512, y0);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1.5, 1.5);
}

/**
 * Circular braided multicolor cozy rug texture with rich woven fiber stitches.
 */
export function createBraidedRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);

  const bands = [
    {r: 250, color: '#537196'},
    {r: 228, color: '#c8604c'},
    {r: 204, color: '#efe3cd'},
    {r: 182, color: '#e6b839'},
    {r: 156, color: '#648570'},
    {r: 132, color: '#c8604c'},
    {r: 108, color: '#f0e6d4'},
    {r: 84, color: '#537196'},
    {r: 60, color: '#e6b839'},
    {r: 36, color: '#b85442'},
  ];

  for (const band of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, band.r, 0, Math.PI * 2);
    ctx.fillStyle = band.color;
    ctx.fill();

    // Braided dark outline between coils
    ctx.strokeStyle = 'rgba(38, 28, 24, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Woven braided diagonal dashes
    ctx.strokeStyle = 'rgba(42, 30, 24, 0.24)';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 232, 0.3)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, band.r - 13, 0.18, Math.PI * 2 + 0.18);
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
 * Rich woven thread-textured muted red & cream plaid fabric for the wavy 3D curtain valance.
 */
export function createPlaidCurtainTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);

  // Warm cream cloth base
  ctx.fillStyle = '#f2e8d8';
  ctx.fillRect(0, 0, size, size);

  const stripe = 42;
  // Horizontal & vertical muted vintage red gingham bands
  ctx.fillStyle = 'rgba(170, 72, 66, 0.44)';
  for (let y = 0; y < size; y += stripe * 2) {
    ctx.fillRect(0, y, size, stripe);
  }
  for (let x = 0; x < size; x += stripe * 2) {
    ctx.fillRect(x, 0, stripe, size);
  }

  // Secondary thin burgundy accent stripes inside plaid
  ctx.strokeStyle = 'rgba(122, 42, 38, 0.34)';
  ctx.lineWidth = 2.4;
  for (let i = stripe / 2; i < size; i += stripe * 2) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  // Fine woven linen thread crosshatch (both diffuse & bump)
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(72, 48, 38, 0.08)' : 'rgba(255, 250, 242, 0.1)';
    ctx.fillRect(0, i, size, 1.5);
    ctx.fillRect(i, 0, 1.5, size);

    bCtx.fillStyle = i % 8 === 0 ? '#606060' : '#a4a4a4';
    bCtx.fillRect(0, i, size, 1.5);
    bCtx.fillRect(i, 0, 1.5, size);
  }

  // Stitched bottom decorative hem line
  ctx.strokeStyle = 'rgba(110, 44, 40, 0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, size - 22);
  ctx.lineTo(size, size - 22);
  ctx.stroke();
  ctx.setLineDash([]);

  return {
    map: finalizeTexture(canvas, 2.5, 1, true),
    bumpMap: finalizeTexture(bumpCanvas, 2.5, 1, false),
  };
}

/**
 * Translucent window glass frost vignette + condensation / rain droplets around the edges
 * plus subtle diagonal reflection sheen.
 */
export function createWindowFrostTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  // Soft icy frost vignette around the 4 outer edges & corners
  const edgeFrost = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.28, size * 0.5, size * 0.5, size * 0.68);
  edgeFrost.addColorStop(0, 'rgba(210, 228, 255, 0.04)');
  edgeFrost.addColorStop(0.68, 'rgba(218, 234, 255, 0.16)');
  edgeFrost.addColorStop(1, 'rgba(238, 246, 255, 0.52)');
  ctx.fillStyle = edgeFrost;
  ctx.fillRect(0, 0, size, size);

  // Subtle diagonal glass specular reflection streaks
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 238, 0.13)';
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.lineTo(135, 0);
  ctx.lineTo(25, 220);
  ctx.lineTo(0, 180);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 236, 255, 0.1)';
  ctx.beginPath();
  ctx.moveTo(320, 0);
  ctx.lineTo(368, 0);
  ctx.lineTo(175, 420);
  ctx.lineTo(145, 420);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Translucent rain / condensation droplets clustered near the edges & mullions
  for (let i = 0; i < 160; i++) {
    const rx = hash2d(i, 1.7);
    const ry = hash2d(i, 4.3);
    const distFromEdge = Math.min(rx, 1 - rx, ry, 1 - ry);
    const distFromCenter = Math.min(Math.abs(rx - 0.5), Math.abs(ry - 0.5));

    // Favor droplets along edges & center mullions
    if (distFromEdge > 0.24 && distFromCenter > 0.09 && hash2d(i, 8.1) > 0.18) {
      continue;
    }

    const x = rx * size;
    const y = ry * size;
    const r = 1.8 + hash2d(i, 6.2) * 4.5;

    ctx.fillStyle = 'rgba(226, 240, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny bright specular highlight inside each droplet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.3, Math.max(0.8, r * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Vivid warm yellow ribbed knit texture (#f2c438) for the draped sweater.
 */
export function createKnitSweaterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  ctx.fillStyle = '#f2c438';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(186, 134, 18, 0.22)' : 'rgba(255, 242, 178, 0.26)';
    ctx.fillRect(x, 0, 8, 256);

    for (let y = 0; y < 256; y += 14) {
      ctx.strokeStyle = 'rgba(162, 114, 14, 0.34)';
      ctx.lineWidth = 2.2;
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

  ctx.fillStyle = '#fbf6ec';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createRadialGradient(cx, cy, 165, cx, cy, 252);
  grad.addColorStop(0, 'rgba(251, 246, 236, 0)');
  grad.addColorStop(1, 'rgba(182, 164, 140, 0.36)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#241c19';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6 - Math.PI / 2;
    const rx = cx + Math.cos(angle) * 214;
    const ry = cy + Math.sin(angle) * 214;
    ctx.fillStyle = '#241c19';
    ctx.beginPath();
    ctx.arc(rx, ry, i % 3 === 0 ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1a1618';
  ctx.font = 'bold 48px "Trebuchet MS", "Arial Rounded MT Bold", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let n = 1; n <= 12; n++) {
    const angle = (n * Math.PI) / 6 - Math.PI / 2;
    const numR = 172;
    ctx.fillText(String(n), cx + Math.cos(angle) * numR, cy + Math.sin(angle) * numR + 2);
  }

  // Minute hand pointing straight up to 12:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 126);
  ctx.stroke();

  // Hour hand pointing straight down to 6:00
  ctx.strokeStyle = '#1a1618';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy + 94);
  ctx.stroke();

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
 * Numbered thermostatic valve dial (0–5) for the left radiator.
 */
export function createRadiatorValveTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#2b211e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dial ring
  ctx.strokeStyle = '#8b8278';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Numbers 0 to 5 around the dial
  ctx.fillStyle = '#241c19';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 0; n <= 5; n++) {
    const angle = (n / 6) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(n), cx + Math.cos(angle) * 86, cy + Math.sin(angle) * 86);
  }

  // Red indicator dot at top
  ctx.fillStyle = '#c84b3c';
  ctx.beginPath();
  ctx.arc(cx, cy - 36, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Small decorative wall painting #1: cozy snowy pine tree under twilight blue sky.
 */
export function createMiniPineArtTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 320);

  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, '#4d648a');
  bg.addColorStop(0.7, '#7d94b8');
  bg.addColorStop(1, '#dce4f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);

  // Soft moon
  ctx.fillStyle = '#faf3dc';
  ctx.beginPath();
  ctx.arc(192, 72, 22, 0, Math.PI * 2);
  ctx.fill();

  // Snow hill
  ctx.fillStyle = '#edf1f7';
  ctx.beginPath();
  ctx.moveTo(0, 245);
  ctx.quadraticCurveTo(128, 224, 256, 252);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#5e402a';
  ctx.fillRect(116, 226, 24, 38);

  // Layered stylized snowy pine
  const layers = [
    {y: 162, w: 132, h: 78},
    {y: 112, w: 102, h: 72},
    {y: 66, w: 70, h: 64},
  ];
  for (const l of layers) {
    ctx.fillStyle = '#33594a';
    ctx.beginPath();
    ctx.moveTo(128, l.y);
    ctx.lineTo(128 + l.w / 2, l.y + l.h);
    ctx.lineTo(128 - l.w / 2, l.y + l.h);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = '#f2f5fa';
    ctx.beginPath();
    ctx.moveTo(128, l.y);
    ctx.lineTo(128 + l.w * 0.28, l.y + l.h * 0.42);
    ctx.quadraticCurveTo(128, l.y + l.h * 0.54, 128 - l.w * 0.28, l.y + l.h * 0.42);
    ctx.closePath();
    ctx.fill();
  }

  // Tiny falling snow dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  const dots = [
    [42, 66],
    [82, 44],
    [160, 48],
    [215, 130],
    [46, 154],
    [200, 188],
  ];
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Small decorative wall painting #2: warm minimalist mid-century geometric print.
 */
export function createMiniMinimalArtTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);

  ctx.fillStyle = '#f4ecdc';
  ctx.fillRect(0, 0, 256, 256);

  // Soft warm terracotta arch
  ctx.fillStyle = '#c87355';
  ctx.beginPath();
  ctx.arc(128, 174, 72, Math.PI, 0);
  ctx.lineTo(200, 224);
  ctx.lineTo(56, 224);
  ctx.closePath();
  ctx.fill();

  // Golden sun disc
  ctx.fillStyle = '#e8b948';
  ctx.beginPath();
  ctx.arc(158, 86, 30, 0, Math.PI * 2);
  ctx.fill();

  // Minimalist dark ink botanical stem
  ctx.strokeStyle = '#2b211e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(96, 224);
  ctx.quadraticCurveTo(106, 152, 134, 118);
  ctx.stroke();

  ctx.fillStyle = '#4e6f60';
  ctx.beginPath();
  ctx.ellipse(92, 166, 18, 9, -0.5, 0, Math.PI * 2);
  ctx.ellipse(134, 152, 18, 9, 0.45, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft nocturnal window backdrop (#3b486b) with blurred silhouettes of distant snowy houses and pine trees.
 */
export function createSnowyNightBackdropTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#273252');
  sky.addColorStop(0.55, '#3b486b');
  sky.addColorStop(1, '#52638a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  const moonGlow = ctx.createRadialGradient(365, 118, 10, 365, 118, 115);
  moonGlow.addColorStop(0, 'rgba(238, 244, 255, 0.9)');
  moonGlow.addColorStop(0.32, 'rgba(182, 202, 240, 0.34)');
  moonGlow.addColorStop(1, 'rgba(59, 72, 107, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.filter = 'blur(4.5px)';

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

  const drawSoftPine = (x: number, baseY: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + w * 0.5, baseY);
    ctx.lineTo(x - w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(220, 232, 250, 0.48)';
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + w * 0.28, baseY - h * 0.44);
    ctx.lineTo(x - w * 0.28, baseY - h * 0.44);
    ctx.closePath();
    ctx.fill();
  };

  drawSoftPine(68, 415, 92, 165, '#25314d');
  drawSoftPine(148, 420, 74, 130, '#2c3959');
  drawSoftPine(392, 415, 86, 155, '#26324f');
  drawSoftPine(464, 422, 95, 175, '#222d47');

  // Distant snowy cottage #1
  ctx.fillStyle = '#283452';
  ctx.fillRect(195, 345, 76, 62);
  ctx.beginPath();
  ctx.moveTo(185, 348);
  ctx.lineTo(233, 304);
  ctx.lineTo(281, 348);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 238, 254, 0.76)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(187, 347);
  ctx.lineTo(233, 305);
  ctx.lineTo(279, 347);
  ctx.stroke();

  // Distant snowy cottage #2
  ctx.fillStyle = '#2d3a5a';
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

  // Warm cozy cottage window glows
  ctx.fillStyle = 'rgba(255, 220, 140, 0.85)';
  ctx.fillRect(214, 365, 14, 16);
  ctx.fillRect(239, 365, 14, 16);
  ctx.fillRect(321, 375, 14, 14);

  // Foreground snowy drift
  ctx.fillStyle = '#bccce8';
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
 * Wife portrait SVG redrawn in the exact warm, expressive illustrated style of OldManCharacter.tsx:
 * NO glasses, fluffy curly gray hair, organic warm cream head with cel-shading,
 * sparkling eyes, diffused rosy cheeks, tender smile, yellow cardigan over purple blouse, yellow backdrop.
 */
export const WIFE_PORTRAIT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 340" width="280" height="340">
  <defs>
    <linearGradient id="warmYellowBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fbe68e" />
      <stop offset="100%" stop-color="#f2c84b" />
    </linearGradient>
    <radialGradient id="softCheek" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f28490" stop-opacity="0.95" />
      <stop offset="55%" stop-color="#f497a1" stop-opacity="0.52" />
      <stop offset="100%" stop-color="#f497a1" stop-opacity="0" />
    </radialGradient>
    <clipPath id="wifeHeadClip">
      <path d="M 140 82 C 180 82, 204 110, 204 150 C 204 190, 180 216, 140 216 C 100 216, 76 190, 76 150 C 76 110, 100 82, 140 82 Z" />
    </clipPath>
    <clipPath id="wifeTorsoClip">
      <path d="M 48 340 C 52 260, 88 228, 140 228 C 192 228, 228 260, 232 340 Z" />
    </clipPath>
  </defs>

  <!-- Warm sunny yellow portrait backdrop -->
  <rect width="280" height="340" fill="url(#warmYellowBg)" />
  <ellipse cx="140" cy="164" rx="112" ry="136" fill="#fff6c7" opacity="0.45" />

  <!-- Fluffy curly gray hair volume behind & around head -->
  <g fill="#a3abb8" stroke="#1a1618" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 70 112 C 44 102, 42 142, 62 154 C 42 172, 54 206, 84 204 C 86 220, 110 224, 122 214 L 158 214 C 170 224, 194 220, 196 204 C 226 206, 238 172, 218 154 C 238 142, 236 102, 210 112 C 218 82, 192 56, 166 68 C 154 46, 126 46, 114 68 C 88 56, 62 82, 70 112 Z" />
  </g>
  <!-- Cel-shading & fluffy curl highlights on back hair -->
  <path d="M 192 198 C 218 198, 228 172, 212 156 C 206 174, 198 188, 192 198 Z" fill="#7d8694" opacity="0.7" />
  <g fill="none" stroke="#d4dae3" stroke-width="5" stroke-linecap="round" opacity="0.85">
    <path d="M 124 62 Q 140 52 156 62" />
    <path d="M 80 86 Q 92 74 106 80" />
    <path d="M 174 80 Q 188 74 200 86" />
    <path d="M 56 130 Q 54 118 66 116" />
  </g>

  <!-- Shoulders & clothing clipped inside soft organic torso -->
  <g clip-path="url(#wifeTorsoClip)">
    <!-- Soft purple blouse base -->
    <path d="M 48 340 C 52 260, 88 228, 140 228 C 192 228, 228 260, 232 340 Z" fill="#8b5ca8" />
    <!-- Purple blouse subtle shade -->
    <path d="M 162 230 C 198 248, 222 288, 232 340 L 182 340 C 178 292, 170 256, 162 230 Z" fill="#6f468a" opacity="0.5" />

    <!-- Cozy yellow cardigan layered open over the purple blouse -->
    <path d="M 46 340 C 50 264, 78 232, 108 228 C 110 268, 114 304, 116 340 Z"
          fill="#f2c438" stroke="#1a1618" stroke-width="7.5" stroke-linejoin="round" />
    <path d="M 234 340 C 230 264, 202 232, 172 228 C 170 268, 166 304, 164 340 Z"
          fill="#eab92c" stroke="#1a1618" stroke-width="7.5" stroke-linejoin="round" />
    <!-- Cardigan highlight & buttons -->
    <path d="M 68 270 C 76 250, 92 240, 102 238" fill="none" stroke="#fae078" stroke-width="4.5" stroke-linecap="round" opacity="0.75" />
    <circle cx="101" cy="284" r="5" fill="#9c7018" stroke="#1a1618" stroke-width="3" />
    <circle cx="102" cy="316" r="5" fill="#9c7018" stroke="#1a1618" stroke-width="3" />

    <!-- Delicate scalloped purple blouse collar -->
    <path d="M 108 230 C 118 248, 132 252, 140 244 C 148 252, 162 248, 172 230"
          fill="#a474c2" stroke="#1a1618" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
  </g>
  <!-- Unified thick rounded outer torso contour -->
  <path d="M 48 340 C 52 260, 88 228, 140 228 C 192 228, 228 260, 232 340 Z"
        fill="none" stroke="#1a1618" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Neck -->
  <rect x="125" y="206" width="30" height="32" rx="12" fill="#fdfbf7" stroke="#1a1618" stroke-width="7.5" />

  <!-- Warm cream head (#fdfbf7) with cel-shading and diffused rosy cheeks -->
  <path d="M 140 82 C 180 82, 204 110, 204 150 C 204 190, 180 216, 140 216 C 100 216, 76 190, 76 150 C 76 110, 100 82, 140 82 Z"
        fill="#fdfbf7" />
  <g clip-path="url(#wifeHeadClip)">
    <ellipse cx="114" cy="108" rx="24" ry="12" transform="rotate(-20 114 108)" fill="#ffffff" opacity="0.75" />
    <path d="M 182 82 C 196 118, 194 176, 166 204 C 142 220, 106 218, 82 202 L 94 230 L 216 230 L 216 82 Z"
          fill="#ebe1d2" opacity="0.88" />
    <ellipse cx="99" cy="170" rx="19" ry="12" fill="url(#softCheek)" opacity="0.7" />
    <ellipse cx="181" cy="170" rx="19" ry="12" fill="url(#softCheek)" opacity="0.7" />
  </g>
  <path d="M 140 82 C 180 82, 204 110, 204 150 C 204 190, 180 216, 140 216 C 100 216, 76 190, 76 150 C 76 110, 100 82, 140 82 Z"
        fill="none" stroke="#1a1618" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Soft fluffy parted curly bangs -->
  <path d="M 74 134 C 82 96, 114 78, 140 98 C 166 78, 198 96, 206 134 C 188 116, 166 114, 144 120 C 122 112, 94 114, 74 134 Z"
        fill="#b9c1ce" stroke="#1a1618" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M 94 102 C 106 94, 120 94, 130 100" fill="none" stroke="#dce1e9" stroke-width="4" stroke-linecap="round" />
  <path d="M 152 100 C 164 94, 176 96, 186 104" fill="none" stroke="#dce1e9" stroke-width="4" stroke-linecap="round" />

  <!-- Expressive gentle curved eyebrows -->
  <path d="M 99 134 Q 112 126 125 133" fill="none" stroke="#1a1618" stroke-width="5.5" stroke-linecap="round" />
  <path d="M 155 133 Q 168 126 181 134" fill="none" stroke="#1a1618" stroke-width="5.5" stroke-linecap="round" />

  <!-- Warm sparkling dark oval eyes (NO glasses, matching OldManCharacter.tsx) -->
  <g>
    <ellipse cx="114" cy="152" rx="8.2" ry="10.2" fill="#1a1618" />
    <circle cx="111.5" cy="148.5" r="3" fill="#ffffff" />
    <circle cx="116.5" cy="155" r="1.4" fill="#ffffff" opacity="0.85" />
    <!-- Subtle delicate eyelash flick -->
    <path d="M 105 147 L 100 144" stroke="#1a1618" stroke-width="4" stroke-linecap="round" />

    <ellipse cx="166" cy="152" rx="8.2" ry="10.2" fill="#1a1618" />
    <circle cx="163.5" cy="148.5" r="3" fill="#ffffff" />
    <circle cx="168.5" cy="155" r="1.4" fill="#ffffff" opacity="0.85" />
    <path d="M 175 147 L 180 144" stroke="#1a1618" stroke-width="4" stroke-linecap="round" />
  </g>

  <!-- Tender warm smile -->
  <path d="M 119 180 C 129 194, 151 194, 161 180"
        fill="none" stroke="#1a1618" stroke-width="6.8" stroke-linecap="round" />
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
      const [canvas, ctx] = createCanvas(280, 340);
      ctx.drawImage(img, 0, 0, 280, 340);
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
