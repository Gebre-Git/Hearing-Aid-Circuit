import { CanvasTexture, MeshStandardMaterial, RepeatWrapping } from 'three';
import { maskTexture } from './sensorArtwork';

/** Fine open-cell foam and circumferential brushing, fixed across renders. */
function grain(brushed: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create microphone finish');
  const pixels = ctx.createImageData(512, 512);
  let state = 109;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let row = 0; row < 512; row++) {
    const line = random();
    for (let col = 0; col < 512; col++) {
      const i = 4 * (row * 512 + col);
      const gray = brushed ? 127 + 100 * line + 26 * random() : 0.5 + 18 * random() ** 4;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

export function sensorMaterials(studio: CanvasTexture) {
  const foam = grain(false),
    brush = grain(true),
    mask = maskTexture();
  const shared = { vertexColors: true, envMap: studio };
  const lens = new MeshStandardMaterial({
    color: '#dfe8e5',
    envMap: studio,
    roughness: 0.23,
    transparent: true,
    opacity: 0.69,
    depthWrite: false,
  });
  const materials = {
    LED1: lens,
    LED2: lens.clone(),
    mask: new MeshStandardMaterial({ ...shared, map: mask, roughness: 0.4, envMapIntensity: 0.5 }),
    metal: new MeshStandardMaterial({ ...shared, roughness: 0.34, metalness: 0.83, envMapIntensity: 0.72 }),
    plastic: new MeshStandardMaterial({ ...shared, roughness: 0.48, envMapIntensity: 0.52 }),
    aluminum: new MeshStandardMaterial({
      ...shared,
      roughness: 0.49,
      metalness: 0.78,
      roughnessMap: brush,
      bumpMap: brush,
      bumpScale: 0.004,
    }),
    foam: new MeshStandardMaterial({ map: foam, roughness: 1, bumpMap: foam, bumpScale: 0.024 }),
  };
  return {
    materials,
    dispose: () => {
      for (const mat of Object.values(materials)) mat.dispose();
      for (const map of [mask, foam, brush]) map.dispose();
    },
  };
}
