import * as THREE from 'three';

function createCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Convert a grayscale height canvas into a tangent-space normal map
function heightToNormalCanvas(heightCanvas, strength = 2.0) {
  const size = heightCanvas.width;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, size, size).data;
  const { canvas, ctx } = createCanvas(size);
  const dst = ctx.createImageData(size, size);
  const out = dst.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return src[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      const idx = (y * size + x) * 4;
      out[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(dst, 0, 0);
  return canvas;
}

export function createProceduralTextureLibrary() {
  // 1. Worn Wood Grain (Countertops, cabinets, floor planks)
  const woodAlbedo = createCanvas(256);
  const woodHeight = createCanvas(256);
  {
    const { ctx, size } = woodAlbedo;
    const hCtx = woodHeight.ctx;
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x += 2) {
        const wave = Math.sin(y * 0.14 + Math.sin(x * 0.04) * 3.0) * 0.5 + 0.5;
        const streak = Math.sin(x * 0.35 + y * 0.03) * 0.15;
        const v = Math.max(0, Math.min(1, wave * 0.7 + streak + 0.15));
        const r = Math.round(72 + v * 58);
        const g = Math.round(45 + v * 36);
        const b = Math.round(25 + v * 20);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 2, 1);
        const hv = Math.round(80 + v * 120);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(x, y, 2, 1);
      }
    }
    // Subtle plank seams & edge wear
    ctx.fillStyle = 'rgba(20, 12, 7, 0.55)';
    ctx.fillRect(0, 126, size, 3);
    ctx.fillRect(0, 253, size, 3);
    hCtx.fillStyle = '#181818';
    hCtx.fillRect(0, 126, size, 3);
    hCtx.fillRect(0, 253, size, 3);
  }
  const woodNormalCanvas = heightToNormalCanvas(woodHeight.canvas, 2.2);

  // 2. Wet Ceramic Tiles (Kitchen / Bathroom)
  const tileAlbedo = createCanvas(256);
  const tileHeight = createCanvas(256);
  {
    const { ctx, size } = tileAlbedo;
    const hCtx = tileHeight.ctx;
    ctx.fillStyle = '#2d343d';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#303030';
    hCtx.fillRect(0, 0, size, size);

    const cells = 4;
    const step = size / cells;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const shade = 165 + ((gx * 19 + gy * 31) % 18);
        ctx.fillStyle = `rgb(${shade - 10}, ${shade - 4}, ${shade + 4})`;
        ctx.fillRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
        hCtx.fillStyle = '#dedede';
        hCtx.fillRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
      }
    }
  }
  const tileNormalCanvas = heightToNormalCanvas(tileHeight.canvas, 3.0);

  // 3. Human Skin Pores & Micro-texture
  const skinAlbedo = createCanvas(256);
  const skinHeight = createCanvas(256);
  {
    const { ctx, size } = skinAlbedo;
    const hCtx = skinHeight.ctx;
    ctx.fillStyle = '#d9a487';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#909090';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % size;
      const y = (i * 137 + Math.floor(i / 4) * 17) % size;
      const r = 0.8 + (i % 3) * 0.45;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(182, 112, 92, 0.22)' : 'rgba(232, 184, 158, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hCtx.fillStyle = i % 3 === 0 ? '#555555' : '#b2b2b2';
      hCtx.fillRect(x, y, 2, 2);
    }
  }
  const skinNormalCanvas = heightToNormalCanvas(skinHeight.canvas, 1.5);

  // 4. Translucent Veined Mosquito Wing Texture
  const wingCanvas = createCanvas(256);
  {
    const { ctx, size } = wingCanvas;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, size * 0.5, size, size * 0.5);
    grad.addColorStop(0, 'rgba(210, 230, 255, 0.42)');
    grad.addColorStop(0.5, 'rgba(195, 220, 245, 0.22)');
    grad.addColorStop(1, 'rgba(170, 200, 230, 0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(size * 0.52, size * 0.5, size * 0.46, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing veins
    ctx.strokeStyle = 'rgba(42, 38, 36, 0.72)';
    ctx.lineWidth = 2.2;
    const veins = [
      [16, 128, 240, 108],
      [16, 128, 242, 134],
      [30, 128, 215, 160],
      [60, 124, 185, 86],
      [95, 132, 195, 174]
    ];
    for (const [x1, y1, x2, y2] of veins) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 8, x2, y2);
      ctx.stroke();
    }
  }

  // 5. Iridescent Chitin Micro-Ridge Normal Map
  const chitinHeight = createCanvas(128);
  {
    const { ctx, size } = chitinHeight;
    for (let y = 0; y < size; y++) {
      const band = Math.round(128 + Math.sin(y * 0.45) * 90);
      ctx.fillStyle = `rgb(${band},${band},${band})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const chitinNormalCanvas = heightToNormalCanvas(chitinHeight.canvas, 2.4);

  // 6. Mossy Shrine Stone
  const stoneAlbedo = createCanvas(256);
  const stoneHeight = createCanvas(256);
  {
    const { ctx, size } = stoneAlbedo;
    const hCtx = stoneHeight.ctx;
    ctx.fillStyle = '#3b4046';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1800; i++) {
      const x = (i * 97) % size;
      const y = (i * 53 + Math.floor(i / 8) * 19) % size;
      const s = 2 + (i % 7);
      const moss = i % 9 === 0;
      ctx.fillStyle = moss ? 'rgba(54, 88, 52, 0.42)' : `rgba(${45 + (i % 45)}, ${48 + (i % 42)}, ${52 + (i % 40)}, 0.45)`;
      ctx.fillRect(x, y, s, s);
      const hv = 50 + (i * 37) % 165;
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x, y, s, s);
    }
  }
  const stoneNormalCanvas = heightToNormalCanvas(stoneHeight.canvas, 2.8);

  return {
    woodMap: finalizeTexture(woodAlbedo.canvas, 2, 2, true),
    woodNormal: finalizeTexture(woodNormalCanvas, 2, 2, false),
    tileMap: finalizeTexture(tileAlbedo.canvas, 4, 4, true),
    tileNormal: finalizeTexture(tileNormalCanvas, 4, 4, false),
    skinMap: finalizeTexture(skinAlbedo.canvas, 2, 2, true),
    skinNormal: finalizeTexture(skinNormalCanvas, 2, 2, false),
    wingMap: finalizeTexture(wingCanvas.canvas, 1, 1, true),
    chitinNormal: finalizeTexture(chitinNormalCanvas, 2, 2, false),
    stoneMap: finalizeTexture(stoneAlbedo.canvas, 2, 2, true),
    stoneNormal: finalizeTexture(stoneNormalCanvas, 2, 2, false)
  };
}
