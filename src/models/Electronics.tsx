import { useEffect, useMemo } from 'react';
import { buildCircuitParts } from './assembly';
import { finishMaterial, softboxes, type FinishTextures } from '../materials/electronics';
import { Ky038 } from './Ky038';
import { ExternalDevices } from './ExternalDevices';
import { wireShadow } from '../materials/wireShadow';
import { buildWiring } from './wiring/routes';
import { wireMeshes } from './wiring/geometry';

function assembly() {
  const result = buildCircuitParts();
  const { parts, poses } = result;
  const studio = softboxes();
  const textures: FinishTextures = new Map();
  const wires = buildWiring(result);
  const shadow = wireShadow(wires);
  const batches = [...parts.build().map((batch) => ({ ...batch, key: batch.finish })), ...wireMeshes(wires)];
  const materials = new Map(
    [...new Set(batches.map((b) => b.finish))].map(
      (finish) => [finish, finishMaterial(finish, studio, textures)] as const,
    ),
  );
  const meshes = batches.map(({ geometry, finish, key }) => {
    const material = materials.get(finish);
    if (!material) throw new Error('Missing material ' + finish);
    return { geometry, key, material };
  });
  return { meshes: [...meshes, shadow.mesh], studio, textures, poses, shadowMap: shadow.map };
}

import { pickOnBoardComponent } from '../scene/picking';
import { selectComponent } from '../store/ui';

export function Electronics() {
  const { meshes, studio, textures, poses, shadowMap } = useMemo(() => assembly(), []);
  useEffect(
    () => () => {
      studio.dispose();
      for (const map of textures.values()) map.dispose();
      shadowMap.dispose();
      for (const { geometry } of meshes) geometry.dispose();
      for (const material of new Set(meshes.map((m) => m.material))) material.dispose();
    },
    [meshes, studio, textures, shadowMap],
  );
  return (
    <group dispose={null}>
      <ExternalDevices studio={studio} batteryPose={poses.c_70} speakerPose={poses.c_65} />
      <Ky038 studio={studio} transform={poses.c_20} />
      <group
        onClick={(e) => {
          if (e.delta > 5) return;
          const id = pickOnBoardComponent(e.ray, e.distance);
          if (id) {
            e.stopPropagation();
            selectComponent(id);
          }
        }}
      >
        {meshes.map(({ geometry, material, key }) => (
          <mesh key={key} geometry={geometry} material={material} />
        ))}
      </group>
    </group>
  );
}
