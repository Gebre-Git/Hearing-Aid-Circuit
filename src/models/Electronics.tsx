import { useEffect, useMemo } from 'react';
import { buildCircuitParts } from './assembly';
import { finishMaterial, softboxes, type FinishTextures } from '../materials/electronics';
import { Ky038 } from './Ky038';
import { ExternalDevices } from './ExternalDevices';

function assembly() {
  const { parts, poses } = buildCircuitParts();
  const studio = softboxes();
  const textures: FinishTextures = new Map();
  const meshes = parts
    .build()
    .map(({ geometry, finish }) => ({ geometry, finish, material: finishMaterial(finish, studio, textures) }));
  return { meshes, studio, textures, poses };
}

export function Electronics() {
  const { meshes, studio, textures, poses } = useMemo(() => assembly(), []);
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
      <ExternalDevices studio={studio} batteryPose={poses.c_70} speakerPose={poses.c_65} />
      <Ky038 studio={studio} transform={poses.c_20} />
      {meshes.map(({ geometry, material, finish }) => (
        <mesh key={finish} geometry={geometry} material={material} />
      ))}
    </group>
  );
}
