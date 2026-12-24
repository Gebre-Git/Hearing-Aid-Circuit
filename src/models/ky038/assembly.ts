import { Parts } from '../electronics/geometry';
import { addBoard, addHeader } from './board';
import { box, type SensorFinish } from './primitives';
import { addMicrophone, addTrimmer, addScrew } from './transducers';
import { addSurfaceMounts } from './smd';

export function sensorGeometry() {
  const fixed = new Parts<SensorFinish>();
  addBoard(fixed);
  addHeader(fixed);
  addMicrophone(fixed);
  addTrimmer(fixed);
  addSurfaceMounts(fixed);
  const screw = new Parts<SensorFinish>();
  addScrew(screw);
  const lens = box(1.54, 2.28, 0.79, 0.19);
  return { fixed: fixed.build(), screw: screw.build(), lens };
}
