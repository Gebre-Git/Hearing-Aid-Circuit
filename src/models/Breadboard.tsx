import { useEffect, useMemo } from 'react';
import { boardMaterials } from '../materials/boardMaterials';
import { buildBreadboard } from './breadboard/body';

export function Breadboard() {
  const geometry = useMemo(() => buildBreadboard(), []);
  const materials = useMemo(() => boardMaterials(), []);
  useEffect(() => () => {
    for (const resource of [...Object.values(geometry), ...Object.values(materials)]) resource.dispose();
  }, [geometry, materials]);

  return (
    <group dispose={null}>
      <mesh geometry={geometry.plastic} material={materials.plastic} />
      <mesh geometry={geometry.metal} material={materials.metal} />
      <mesh geometry={geometry.backing} material={materials.backing} />
    </group>
  );
}
