import {ExternalDevices} from './ExternalDevices';
import { Ky038 } from './Ky038';
import { pcb, previewTransform } from './ky038/spec';
import { useEffect, useMemo } from 'react';
import { circuitData } from '../data/circuitData';
import { finishMaterial, softboxes, type FinishTextures } from '../materials/electronics';
import { Parts, shadow } from './electronics/geometry';
import { addDip } from './electronics/dip';
import { addSamples } from './electronics/preview';
import { dipPins } from './electronics/placement';
import { Vector3 } from 'three';

function assembly() {
  const parts = new Parts();
  for (const chip of circuitData.c) {
    if (chip.type !== 'lm386' && chip.type !== 'opamp') continue;
    addDip(parts, chip);
    const center = dipPins(chip)
      .reduce((sum, p) => sum.add(p.position), new Vector3())
      .multiplyScalar(1 / 8);
    shadow(parts, center, 16, 12);
  }
  if (import.meta.env.DEV) {
    addSamples(parts);
    shadow(parts, new Vector3(0, -pcb.clearance, 2).applyMatrix4(previewTransform()), 21, 10);
  }
  const studio = softboxes();
  const textures: FinishTextures = new Map();
  const meshes = parts
    .build()
    .map(({ geometry, finish }) => ({ geometry, finish, material: finishMaterial(finish, studio, textures) }));
  return { meshes, studio, textures };
}

export function Electronics() {
  const { meshes, studio, textures } = useMemo(() => assembly(), []);
  useEffect(
    () => () => {
      studio.dispose();
      for (const map of textures.values()) map.dispose();
      textures.clear();
      for (const { geometry, material } of meshes) {
        geometry.dispose();
        material.dispose();
      }
    },
    [meshes, studio, textures],
  );
  return (
    <group dispose={null}>
      {import.meta.env.DEV && <ExternalDevices studio={studio}/>}
      {import.meta.env.DEV && <Ky038 studio={studio} transform={previewTransform()} />}
      {meshes.map(({ geometry, material, finish }) => (
        <mesh key={finish} geometry={geometry} material={material} />
      ))}
    </group>
  );
}
