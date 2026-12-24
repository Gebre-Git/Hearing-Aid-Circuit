import { CircleGeometry, ExtrudeGeometry, Matrix4, Shape, TubeGeometry, Vector3 } from 'three';
import { route, turned } from '../electronics/geometry';
import { barrel, box, solder, type SensorParts } from './primitives';
import { pcb } from './spec';

export function addMicrophone(parts: SensorParts) {
  const { micRadius: r, micLength: h, micTilt } = pcb;
  const axis = new Matrix4().makeRotationX(micTilt).setPosition(0, 28.64, 5.05);
  // Spun aluminum cup with a returned lip inside the mouth.
  const cup = turned([
    [r - 0.46, 0],
    [r - 0.16, 0],
    [r - 0.045, 0.09],
    [r, 0.26],
    [r, h - 0.33],
    [r - 0.04, h - 0.15],
    [r - 0.15, h - 0.035],
    [r - 0.3, h],
    [r - 0.45, h - 0.025],
    [r - 0.54, h - 0.12],
    [r - 0.56, h - 0.24],
    [r - 0.56, h - 0.68],
  ]);
  parts.add(cup, 'aluminum', '#e5e6e9', axis);
  parts.add(
    turned([
      [0, 0.09],
      [r - 0.3, 0.09],
      [r - 0.3, 0.27],
    ]),
    'plastic',
    '#282626',
    axis,
  );
  parts.add(
    new CircleGeometry(r - 0.53, 64).rotateX(-Math.PI / 2).translate(0, h - 0.39, 0),
    'foam',
    '#ffffff',
    axis,
  );
  for (const sign of [-1, 1]) {
    const x = sign * 1.27;
    solder(parts, x, 28.6, 0.86);
    const end = new Vector3(x, 0.15, -2.1).applyMatrix4(axis);
    const wire = route(
      [
        new Vector3(x, 28.6, -pcb.thickness - 0.79),
        new Vector3(x, 28.6, 1.25),
        new Vector3(x, 27.93, end.z),
        end,
      ],
      0.48,
    );
    parts.add(new TubeGeometry(wire, 24, 0.235, 10), 'metal');
    parts.add(
      turned([
        [0, -0.16],
        [0.39, -0.16],
        [0.75, 0.05],
        [0.75, 0.16],
      ]).translate(x, 0, -2.1),
      'metal',
      '#ddd9d1',
      axis,
    );
  }
}

export const screwCenter = new Vector3(pcb.trimX - 0.79, pcb.trimY - 3.6, pcb.trimDepth);
export function addTrimmer(parts: SensorParts) {
  const { trimX: x, trimY: y, trimDepth: d } = pcb;
  for (const offset of [-pcb.pitch, 0, pcb.pitch]) {
    const py = y + offset;
    solder(parts, x, py, 0.92);
    parts.add(box(0.51, 0.46, 3.14).translate(x, py, -0.46), 'metal');
  }
  const blue = '#0753bc';
  parts.add(box(4.82, 9.94, d - 0.46, 0.19).translate(x, y, (d + 0.38) / 2), 'plastic', blue);
  parts.add(box(4.9, 10.13, 0.43, 0.16).translate(x, y, d - 0.22), 'plastic', '#0b59c7');
  parts.add(box(4.53, 9.73, 0.44, 0.09).translate(x, y, 0.45), 'plastic', '#103c82');
  for (const side of [-1, 1]) {
    parts.add(box(4.92, 0.54, 1.32, 0.12).translate(x, y + side * 4.74, 0.75), 'plastic', blue);
  }
  const socket = turned([
    [0, 0],
    [1.37, 0],
    [1.37, 0.09],
    [1.29, 0.16],
    [1.15, 0.16],
    [1.12, 0.04],
    [0, 0.04],
  ]);
  parts.add(
    socket.rotateX(Math.PI / 2).translate(screwCenter.x, screwCenter.y, d - 0.035),
    'plastic',
    '#073779',
  );
}

/** Local origin on the screw axis. The two raised circular segments leave a real slot. */
export function addScrew(parts: SensorParts) {
  const brass = '#e6b65e';
  parts.add(barrel(0.99, 0.88).translate(0, 0, 0.42), 'metal', brass);
  parts.add(barrel(1.08, 0.23).translate(0, 0, 0.86), 'metal', '#b48a46');
  for (const angle of [0, Math.PI]) {
    const shape = new Shape();
    const a = Math.asin(0.16 / 1.05);
    shape.absarc(0, 0, 1.05, a, Math.PI - a, false);
    shape.closePath();
    const head = new ExtrudeGeometry(shape, {
      depth: 0.35,
      bevelSize: 0.03,
      bevelThickness: 0.035,
      bevelSegments: 2,
    });
    parts.add(head.rotateZ(angle).translate(0, 0, 0.975), 'metal', brass);
  }
}
