import { useThree } from '@react-three/fiber';
import { update, useSimulation } from '../store/simulation';
import { selectComponent } from '../store/ui';
import { useMemo, useEffect, useLayoutEffect } from 'react';
import type { CanvasTexture, Matrix4 } from 'three';
import { sensorMaterials } from '../materials/sensor';
import { sensorGeometry } from './ky038/assembly';
import { indicators, sensorId } from './ky038/spec';
import { screwCenter } from './ky038/transducers';
import { ledY } from './ky038/smd';

export function Ky038({ studio, transform }: { studio: CanvasTexture; transform: Matrix4 }) {
  const { fixed, screw, lens } = useMemo(() => sensorGeometry(), []);
  const { materials, dispose } = useMemo(() => sensorMaterials(studio), [studio]);
  const powered = useSimulation(s => s.status === 'on');
  const signal = useSimulation(s => s.reading.signal);
  const threshold = useSimulation(s => s.settings.threshold);
  const invalidate = useThree(s => s.invalidate);
  useLayoutEffect(() => {
    materials.LED1.emissive.setHex(powered ? 0xff2010 : 0);
    materials.LED2.emissive.setHex(powered && signal ? 0x20ff48 : 0);
    invalidate();
  }, [materials, powered, signal, invalidate]);
  useEffect(
    () => () => {
      document.body.style.cursor = '';
      dispose();
      lens.dispose();
      for (const part of [...fixed, ...screw]) part.geometry.dispose();
    },
    [fixed, screw, lens, dispose],
  );
  return (
    <group
      name={sensorId}
      matrix={transform}
      matrixAutoUpdate={false}
      dispose={null}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        selectComponent(sensorId);
      }}
    >
      {fixed.map(({ finish, geometry }) => (
        <mesh key={finish} geometry={geometry} material={materials[finish]} />
      ))}
      <group
        name="adjustment-screw"
        position={screwCenter}
        rotation-z={-0.38 + (threshold - 0.14) * 8}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          if (e.delta > 4) return;
          e.stopPropagation();
          update({ threshold: threshold >= 0.45 ? 0.04 : threshold + 0.05 });
        }}
      >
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
