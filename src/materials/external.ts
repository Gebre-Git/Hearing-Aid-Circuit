import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';

function wrapper() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Missing label canvas');
  ctx.fillStyle = '#101115';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = '#c79b4e';
  ctx.fillRect(0, 14, 1024, 6);
  ctx.fillStyle = '#aaaeb3';
  ctx.fillRect(0, 984, 1024, 5);
  for (const u of [256, 768]) {
    ctx.save();
    ctx.translate(u, 512);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f0ede6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 144px Arial, sans-serif';
    ctx.fillText('AA', -96, 0);
    ctx.font = 'bold 93px Arial, sans-serif';
    ctx.fillText('1.5V', 193, 1);
    ctx.fillRect(36, -54, 4, 108);
    ctx.fillRect(-418, -11, 98, 22);
    ctx.restore();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function texture() {
  const pixels = new Uint8Array(256 * 256 * 4);
  let state = 75;
  for (let i = 0; i < pixels.length; i += 4) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 175 + (state >>> 26);
    pixels[i + 3] = 255;
  }
  const map = new DataTexture(pixels, 256, 256, RGBAFormat);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(6, 3);
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function externalMaterials(studio: Texture) {
  const grain = texture(),
    label = wrapper();
  const common = { vertexColors: true, envMap: studio };
  const materials = {
    polymer: new MeshStandardMaterial({
      ...common,
      roughness: 0.63,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: 0.011,
    }),
    steel: new MeshStandardMaterial({ ...common, metalness: 0.87, roughness: 0.26 }),
    frame: new MeshStandardMaterial({ ...common, metalness: 0.77, roughness: 0.42, roughnessMap: grain }),
    label: new MeshStandardMaterial({ ...common, map: label, roughness: 0.37, envMapIntensity: 0.62 }),
    gold: new MeshStandardMaterial({ ...common, metalness: 0.64, roughness: 0.32 }),
    rubber: new MeshStandardMaterial({ ...common, roughness: 0.54, envMapIntensity: 0.48 }),
    paper: new MeshStandardMaterial({
      color: '#48484a',
      roughness: 0.96,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.045,
    }),
    cap: new MeshStandardMaterial({
      color: '#202025',
      envMap: studio,
      roughness: 0.52,
      bumpMap: grain,
      bumpScale: 0.022,
    }),
  };
  return {
    materials,
    dispose: () => {
      for (const material of Object.values(materials)) material.dispose();
      grain.dispose();
      label.dispose();
    },
  };
}
