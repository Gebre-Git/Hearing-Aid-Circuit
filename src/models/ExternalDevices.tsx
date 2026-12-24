import { useMemo, useEffect } from 'react';
import type { Texture } from 'three';
import { externalMaterials } from '../materials/external';
import { Parts } from './electronics/geometry';
import { addBattery } from './external/battery';
import { addSpeaker, movingSurfaces } from './external/speaker';
import { holder, preview, diaphragm, speakerDiameter, speakerScale } from './external/spec';
import type { Finish } from './external/parts';
import { StudioShadow } from '../scene/StudioShadow';

function build() {
  const battery = new Parts<Finish>(),
    speaker = new Parts<Finish>();
  addBattery(battery);
  addSpeaker(speaker);
  return { battery: battery.build(), speaker: speaker.build(), ...movingSurfaces() };
}

export function ExternalDevices({
  studio,
  diameter = speakerDiameter,
}: {
  studio: Texture;
  diameter?: number;
}) {
  const { battery, speaker, cone, cap } = useMemo(() => build(), []);
  const { materials, dispose } = useMemo(() => externalMaterials(studio), [studio]);
  useEffect(
    () => () => {
      dispose();
      for (const { geometry } of [...battery, ...speaker]) geometry.dispose();
      cone.dispose();
      cap.dispose();
    },
    [dispose, battery, speaker, cone, cap],
  );
  const meshes = (batch: typeof battery) =>
    batch.map(({ finish, geometry }) => (
      <mesh key={finish} geometry={geometry} material={materials[finish]} />
    ));
  return (
    <>
      <group name="c_70" position={preview.battery} dispose={null}>
        {meshes(battery)}
        <StudioShadow width={holder.width} depth={holder.depth} />
      </group>
      <group name="c_65" position={preview.speaker} scale={speakerScale(diameter)} dispose={null}>
        {meshes(speaker)}
        <group name="diaphragm" position-y={diaphragm.restY}>
          <mesh name="cone" geometry={cone} material={materials.paper} />
          <mesh name="dust-cap" geometry={cap} material={materials.cap} />
        </group>
        <StudioShadow width={20} depth={20} round />
      </group>
    </>
  );
}
