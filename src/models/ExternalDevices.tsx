import { useSimulation } from '../store/simulation';
import { selectComponent } from '../store/ui';
import { useMemo, useEffect, type ReactNode } from 'react';
import { Matrix4, type Texture } from 'three';
import { externalMaterials } from '../materials/external';
import { Parts } from './electronics/geometry';
import { addBattery } from './external/battery';
import { addSpeaker, movingSurfaces } from './external/speaker';
import { holder, preview, diaphragm, speakerDiameter, speakerScale } from './external/spec';

const defaultBattery = new Matrix4().makeTranslation(preview.battery.x, preview.battery.y, preview.battery.z);
const defaultSpeaker = new Matrix4().makeTranslation(preview.speaker.x, preview.speaker.y, preview.speaker.z);
import type { Finish } from './external/parts';
import { StudioShadow } from '../scene/StudioShadow';

function build() {
  const battery = new Parts<Finish>(),
    speaker = new Parts<Finish>();
  addBattery(battery);
  addSpeaker(speaker);
  return { battery: battery.build(), speaker: speaker.build(), ...movingSurfaces() };
}

function Diaphragm({ children }: { children: ReactNode }) {
  const displacement = useSimulation(s => s.reading.displacement);
  return <group name="diaphragm" position-y={diaphragm.restY + displacement}>{children}</group>;
}

export function ExternalDevices({
  studio,
  diameter = speakerDiameter,
  batteryPose = defaultBattery,
  speakerPose = defaultSpeaker,
}: {
  studio: Texture;
  diameter?: number;
  batteryPose?: Matrix4;
  speakerPose?: Matrix4;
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
      <group
        name="c_70"
        matrix={batteryPose}
        matrixAutoUpdate={false}
        dispose={null}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          selectComponent('c_70');
        }}
      >
        {meshes(battery)}
        <StudioShadow width={holder.width} depth={holder.depth} />
      </group>
      <group
        name="c_65"
        matrix={speakerPose.clone().multiply(new Matrix4().makeScale(speakerScale(diameter), speakerScale(diameter), speakerScale(diameter)))}
        matrixAutoUpdate={false}
        dispose={null}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          selectComponent('c_65');
        }}
      >
        {meshes(speaker)}
        <Diaphragm>
          <mesh name="cone" geometry={cone} material={materials.paper} />
          <mesh name="dust-cap" geometry={cap} material={materials.cap} />
        </Diaphragm>
        <StudioShadow width={20} depth={20} round />
      </group>
    </>
  );
}
