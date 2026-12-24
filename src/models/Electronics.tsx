import { useEffect, useMemo } from 'react';
import { circuitData } from '../data/circuitData';
import { finishMaterial, softboxes } from '../materials/electronics';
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
  if (import.meta.env.DEV) addSamples(parts);
  const studio = softboxes();
  const meshes = parts
    .build()
    .map(({ geometry, finish }) => ({ geometry, finish, material: finishMaterial(finish, studio) }));
  return { meshes, studio };
}

export function Electronics() {
  const { meshes, studio } = useMemo(() => assembly(), []);
  useEffect(
    () => () => {
      studio.dispose();
      for (const { geometry, material } of meshes) {
        geometry.dispose();
        material.map?.dispose();
        material.dispose();
      }
    },
    [meshes, studio],
  );
  return (
    <group dispose={null}>
      {meshes.map(({ geometry, material, finish }) => (
        <mesh key={finish} geometry={geometry} material={material} />
      ))}
    </group>
  );
}
