import { useEffect, useMemo } from 'react';
import { boardMaterials } from '../materials/boardMaterials';
import { buildBreadboard } from './breadboard/body';
import { pickOnBoardComponent } from '../scene/picking';
import { selectComponent } from '../store/ui';

export function Breadboard() {
  const geometry = useMemo(() => buildBreadboard(), []);
  const materials = useMemo(() => boardMaterials(), []);
  useEffect(() => () => {
    for (const resource of [...Object.values(geometry), ...Object.values(materials)]) resource.dispose();
  }, [geometry, materials]);

  return (
    <group
      dispose={null}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        selectComponent(pickOnBoardComponent(e.ray, e.distance) ?? 'c_1');
      }}
    >
      <mesh geometry={geometry.plastic} material={materials.plastic} />
      <mesh geometry={geometry.metal} material={materials.metal} />
      <mesh geometry={geometry.backing} material={materials.backing} />
    </group>
  );
}
