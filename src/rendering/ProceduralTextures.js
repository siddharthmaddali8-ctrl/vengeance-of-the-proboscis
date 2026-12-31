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
  // 1. Worn Oak Hardwood Planks
  const woodAlbedo = createCanvas(256);
  const woodHeight = createCanvas(256);
  {
    const { ctx, size } = woodAlbedo;
    const hCtx = woodHeight.ctx;
    ctx.fillStyle = '#754e2e';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const plankBias = ((Math.floor(y / 64) * 23) % 18) - 9;
      for (let x = 0; x < size; x += 2) {
        const wave = Math.sin(y * 0.16 + Math.sin(x * 0.04) * 3.0) * 0.5 + 0.5;
        const streak = Math.sin(x * 0.35 + y * 0.03) * 0.15;
        const v = Math.max(0, Math.min(1, wave * 0.7 + streak + 0.15));
        const r = Math.min(255, Math.max(0, Math.round(98 + v * 62 + plankBias)));
        const g = Math.min(255, Math.max(0, Math.round(64 + v * 42 + plankBias * 0.7)));
        const b = Math.min(255, Math.max(0, Math.round(36 + v * 24 + plankBias * 0.5)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 2, 1);
        const hv = Math.round(80 + v * 120);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(x, y, 2, 1);
      }
    }
    ctx.fillStyle = 'rgba(28, 16, 8, 0.55)';
    hCtx.fillStyle = '#181818';
    for (let p = 64; p <= 256; p += 64) {
      ctx.fillRect(0, p - 2, size, 2);
      hCtx.fillRect(0, p - 2, size, 2);
    }
  }
  const woodNormalCanvas = heightToNormalCanvas(woodHeight.canvas, 2.2);

  // 2. Subway / Ceramic Wet Tiles
  const tileAlbedo = createCanvas(256);
  const tileHeight = createCanvas(256);
  {
    const { ctx, size } = tileAlbedo;
    const hCtx = tileHeight.ctx;
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#303030';
    hCtx.fillRect(0, 0, size, size);

    const cells = 4;
    const step = size / cells;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const shade = 212 + ((gx * 11 + gy * 17) % 14);
        ctx.fillStyle = `rgb(${shade - 4}, ${shade}, ${shade + 5})`;
        ctx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);
        hCtx.fillStyle = '#e5e5e5';
        hCtx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);
      }
    }
  }
  const tileNormalCanvas = heightToNormalCanvas(tileHeight.canvas, 2.8);

  // 3. Human Skin Pores & Micro-texture
  const skinAlbedo = createCanvas(256);
  const skinHeight = createCanvas(256);
  {
    const { ctx, size } = skinAlbedo;
    const hCtx = skinHeight.ctx;
    ctx.fillStyle = '#e4ae90';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#909090';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % size;
      const y = (i * 137 + Math.floor(i / 4) * 17) % size;
      const r = 0.8 + (i % 3) * 0.45;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(190, 118, 96, 0.20)' : 'rgba(242, 198, 172, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hCtx.fillStyle = i % 3 === 0 ? '#5a5a5a' : '#b8b8b8';
      hCtx.fillRect(x, y, 2, 2);
    }
  }
  const skinNormalCanvas = heightToNormalCanvas(skinHeight.canvas, 1.4);

  // 4. Translucent Veined Mosquito Wing Texture
  const wingCanvas = createCanvas(256);
  {
    const { ctx, size } = wingCanvas;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, size * 0.5, size, size * 0.5);
    grad.addColorStop(0, 'rgba(218, 236, 255, 0.46)');
    grad.addColorStop(0.5, 'rgba(198, 224, 248, 0.24)');
    grad.addColorStop(1, 'rgba(170, 200, 230, 0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(size * 0.52, size * 0.5, size * 0.46, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(36, 32, 30, 0.78)';
    ctx.lineWidth = 2.4;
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
    ctx.fillStyle = '#474e54';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1800; i++) {
      const x = (i * 97) % size;
      const y = (i * 53 + Math.floor(i / 8) * 19) % size;
      const s = 2 + (i % 7);
      const moss = i % 8 === 0;
      ctx.fillStyle = moss ? 'rgba(54, 96, 52, 0.48)' : `rgba(${56 + (i % 45)}, ${60 + (i % 42)}, ${64 + (i % 40)}, 0.45)`;
      ctx.fillRect(x, y, s, s);
      const hv = 50 + (i * 37) % 165;
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x, y, s, s);
    }
  }
  const stoneNormalCanvas = heightToNormalCanvas(stoneHeight.canvas, 2.8);

  // 7. Wet Swamp Mud & Organic Sludge PBR Maps (Albedo, Normal, Roughness)
  const mudAlbedo = createCanvas(256);
  const mudHeight = createCanvas(256);
  const mudRough = createCanvas(256);
  {
    const { ctx, size } = mudAlbedo;
    const hCtx = mudHeight.ctx;
    const rCtx = mudRough.ctx;

    ctx.fillStyle = '#2d231a';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(0, 0, size, size);

    // Organic wet mud swirls, slick sludge puddles, peat clumps & moss streaks
    for (let i = 0; i < 480; i++) {
      const x = (i * 89 + (i % 13) * 17) % size;
      const y = (i * 53 + Math.floor(i / 7) * 29) % size;
      const rad = 5 + (i % 18);
      const isSludge = i % 5 === 0;
      const isMoss = i % 9 === 0;

      const grad = ctx.createRadialGradient(x, y, 1, x, y, rad);
      if (isSludge) {
        // Slick wet dark olive-brown sludge hollow
        grad.addColorStop(0, 'rgba(26, 32, 20, 0.85)');
        grad.addColorStop(1, 'rgba(26, 32, 20, 0.0)');
      } else if (isMoss) {
        // Damp marsh algae / peat moss
        grad.addColorStop(0, 'rgba(46, 66, 34, 0.65)');
        grad.addColorStop(1, 'rgba(46, 66, 34, 0.0)');
      } else {
        // Rich dark wet earth / mud clod
        const l = 32 + (i % 26);
        grad.addColorStop(0, `rgba(${l + 18}, ${l + 6}, ${l - 4}, 0.72)`);
        grad.addColorStop(1, `rgba(${l + 18}, ${l + 6}, ${l - 4}, 0.0)`);
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();

      // Height & roughness (sludge hollows are recessed and glossy low-roughness!)
      hCtx.fillStyle = isSludge ? 'rgba(30,30,30,0.65)' : 'rgba(195,195,195,0.45)';
      hCtx.beginPath();
      hCtx.arc(x, y, rad * 0.85, 0, Math.PI * 2);
      hCtx.fill();

      rCtx.fillStyle = isSludge ? 'rgba(28,28,28,0.85)' : 'rgba(210,210,210,0.5)';
      rCtx.beginPath();
      rCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
      rCtx.fill();
    }

    // Fine grit & tiny wet pebbles
    for (let i = 0; i < 1600; i++) {
      const x = (i * 131) % size;
      const y = (i * 71 + Math.floor(i / 5) * 19) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 70, 56, 0.4)' : 'rgba(18, 14, 10, 0.45)';
      ctx.fillRect(x, y, 2, 2);
      hCtx.fillStyle = i % 2 === 0 ? '#d0d0d0' : '#404040';
      hCtx.fillRect(x, y, 2, 2);
    }
  }
  const mudNormalCanvas = heightToNormalCanvas(mudHeight.canvas, 3.6);

  // 8. Veined Marble / Granite Countertop Texture
  const marbleAlbedo = createCanvas(256);
  {
    const { ctx, size } = marbleAlbedo;
    ctx.fillStyle = '#d7d8dc';
    ctx.fillRect(0, 0, size, size);
    for (let v = 0; v < 26; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(105, 112, 124, 0.28)' : 'rgba(150, 156, 166, 0.22)';
      ctx.lineWidth = 1 + (v % 3);
      ctx.beginPath();
      let x = (v * 37) % size;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += Math.sin(v + s * 1.1) * 24;
        y += size / 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // 9. Detailed Skyscraper Facade Texture (Lit Windows, Mullions & Emissive Map)
  const cityAlbedo = createCanvas(256);
  const cityEmissive = createCanvas(256);
  {
    const { ctx, size } = cityAlbedo;
    const eCtx = cityEmissive.ctx;
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(0, 0, size, size);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, size, size);

    const cols = 12;
    const rows = 24;
    const cw = size / cols;
    const rh = size / rows;

    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      // Floor spandrel ledge
      ctx.fillStyle = '#252e40';
      ctx.fillRect(0, r * rh, size, 2);

      const floorLitBias = rand();
      for (let c = 0; c < cols; c++) {
        const litRoll = rand();
        const wx = c * cw + 3;
        const wy = r * rh + 3;
        const ww = cw - 6;
        const wh = rh - 4;

        if (litRoll < 0.34 + floorLitBias * 0.25) {
          // Warm apartment amber, soft office white, or cool cyan monitor glow
          const palette = rand();
          const col = palette < 0.62 ? '#ffcb7a' : (palette < 0.86 ? '#fff0d2' : '#7ec8ff');
          ctx.fillStyle = col;
          ctx.fillRect(wx, wy, ww, wh);
          eCtx.fillStyle = col;
          eCtx.fillRect(wx, wy, ww, wh);
        } else {
          // Reflective dark glass pane
          ctx.fillStyle = '#121824';
          ctx.fillRect(wx, wy, ww, wh);
        }
      }
    }
  }

  // 10. Woven Living Room Rug Texture
  const rugCanvas = createCanvas(256);
  {
    const { ctx, size } = rugCanvas;
    ctx.fillStyle = '#7e6a56';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#b99d7c';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    ctx.strokeStyle = '#4f3e2e';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, size - 56, size - 56);
    for (let i = 0; i < size; i += 6) {
      ctx.fillStyle = 'rgba(255,245,230,0.06)';
      ctx.fillRect(i, 0, 2, size);
      ctx.fillRect(0, i, size, 2);
    }
  }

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
    stoneNormal: finalizeTexture(stoneNormalCanvas, 2, 2, false),
    mudMap: finalizeTexture(mudAlbedo.canvas, 12, 12, true),
    mudNormal: finalizeTexture(mudNormalCanvas, 12, 12, false),
    mudRoughness: finalizeTexture(mudRough.canvas, 12, 12, false),
    marbleMap: finalizeTexture(marbleAlbedo.canvas, 2, 2, true),
    cityMap: finalizeTexture(cityAlbedo.canvas, 1, 2, true),
    cityEmissive: finalizeTexture(cityEmissive.canvas, 1, 2, true),
    rugMap: finalizeTexture(rugCanvas.canvas, 1, 1, true)
  };
}
