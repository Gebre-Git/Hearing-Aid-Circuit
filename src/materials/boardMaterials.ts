import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat, RepeatWrapping } from 'three';
import { BREADBOARD_SPEC as b } from '../data/breadboardSpec';
import { boardPrint } from './boardPrint';

function moldGrain() {
  const size = 256;
  const pixels = new Uint8Array(size * size);
  let state = 123;
  for (let i = 0; i < pixels.length; i++) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    pixels[i] = state >>> 24;
  }
  const noise = new DataTexture(pixels, size, size, RedFormat);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.repeat.set(b.length / 10, b.width / 10);
  noise.generateMipmaps = true;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

export function boardMaterials() {
  const map = boardPrint(), bumpMap = moldGrain();
  const plastic = new MeshStandardMaterial({
    color: '#fff6dc', vertexColors: true, roughness: 0.46, map, bumpMap, bumpScale: 0.004,
  });
  const metal = new MeshStandardMaterial({
    color: '#b8a88c', vertexColors: true, metalness: 0.74, roughness: 0.42,
  });
  const backing = new MeshStandardMaterial({
    color: '#e1e3df', vertexColors: true, roughness: 0.87,
  });
  return { plastic, metal, backing, map, bumpMap };
}
