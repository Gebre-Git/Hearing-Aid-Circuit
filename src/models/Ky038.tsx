import { useMemo, useEffect } from 'react';
import type { CanvasTexture, Matrix4 } from 'three';
import { sensorMaterials } from '../materials/sensor';
import { sensorGeometry } from './ky038/assembly';
import { indicators, sensorId } from './ky038/spec';
import { screwCenter } from './ky038/transducers';
import { ledY } from './ky038/smd';

export function Ky038({ studio, transform }: { studio: CanvasTexture; transform: Matrix4 }) {
  const { fixed, screw, lens } = useMemo(() => sensorGeometry(), []);
  const { materials, dispose } = useMemo(() => sensorMaterials(studio), [studio]);
  useEffect(
    () => () => {
      dispose();
      lens.dispose();
      for (const part of [...fixed, ...screw]) part.geometry.dispose();
    },
    [fixed, screw, lens, dispose],
  );
  return (
    <group name={sensorId} matrix={transform} matrixAutoUpdate={false} dispose={null}>
      {fixed.map(({ finish, geometry }) => (
        <mesh key={finish} geometry={geometry} material={materials[finish]} />
      ))}
      <group name="adjustment-screw" position={screwCenter} rotation-z={-0.38}>
        {screw.map(({ finish, geometry }) => (
          <mesh key={finish} geometry={geometry} material={materials[finish]} />
        ))}
      </group>
      {indicators.map(({ name, x }) => (
        <mesh key={name} name={name} geometry={lens} position={[x, ledY, 0.82]} material={materials[name]} />
      ))}
    </group>
  );
}
