import { Vector3 } from 'three';
import type { AssemblyResult } from '../assembly';
import { resolveTerminal } from './endpoints';
import { formed, flex } from './curves';

const red = '#be2426',
  black = '#24242a',
  blue = '#2359a2';
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const lift = (p: Vector3, y: number) => p.clone().setY(y);

function layout(id: string, a: Vector3, b: Vector3) {
  const jumper = (color: string, y: number, via: Vector3[] = [], bend = 1.65, radius = 0.51) => ({
    color,
    radius,
    path: formed([a, lift(a, y), ...via, lift(b, y), b], bend),
  });
  const cable = (color: string, via: Vector3[]) => ({ color, radius: 0.69, path: flex([a, ...via, b]) });
  switch (id) {
    case 'j_w_12':
      return jumper(blue, 12.55, [point(39.4, 12.55, -19), point(39.4, 12.55, 21)]);
    case 'j_w_17':
      return jumper('#83452e', 11.55, [point(-37.5, 11.55, -6.35), point(-37.5, 11.55, 19)]);
    // Thread between the header tails below the lower edge of the PCB.
    case 'j_w_24':
      return jumper(
        red,
        10.99,
        [
          point(-20.32, 10.99, 10),
          point(-20.32, 10.99, -10),
          point(-20.32, 14, -13),
          point(-30.48, 14, -13),
          point(-30.48, 14, -21),
        ],
        1.1,
        0.46,
      );
    case 'j_w_25':
      return jumper(
        '#268051',
        10.99,
        [
          point(-22.86, 10.99, 10),
          point(-22.86, 10.72, 7),
          point(-22.86, 10.72, 2),
          point(-22.86, 10.99, -10),
          point(-27.94, 10.99, -10),
        ],
        1.1,
        0.46,
      );
    // Clear the long c_49 lead on the bias-rail side.
    case 'j_w_29':
      return jumper(
        '#d57a21',
        16.8,
        [point(-27.65, 16.8, 8.6), point(-28, 16.8, 18.8), point(29.21, 16.8, 18.8)],
        1.3,
      );
    case 'j_w_46':
      return jumper('#714293', 12.1, [point(-4, 12.1, 6), point(-4, 12.1, 21)]);
    case 'j_w_47':
      return jumper('#db651e', 14.3, [
        point(1.27, 14.3, -1.4),
        point(18.4, 14.3, -1.4),
        point(18.4, 14.3, -15.8),
        point(31.75, 14.3, -15.8),
      ]);
    case 'c_w_56':
      return {
        color: '#e2d6be',
        radius: 0.48,
        path: formed(
          [
            a,
            point(16, 10.8, -6.35),
            point(16, 16.05, -4),
            point(16, 16.05, 1.2),
            point(-5, 16.05, 1.2),
            point(-5, 16.05, 6.35),
            lift(b, 16.05),
            b,
          ],
          1.65,
        ),
      };
    case 'j_w_57':
      return jumper(blue, 12.25);
    case 'j_w_58':
      return jumper(black, 12.5);
    case 'j_w_59':
      return jumper(red, 11.35, [
        point(-12.9, 11.08, -10),
        point(-12.9, 11.08, -18),
        point(-12.7, 11.35, -20),
      ]);
    case 'j_w_68':
      return jumper(red, 11.3, [point(24.13, 11.3, -9), point(21, 11.3, -11), point(21, 11.3, -21)]);
    case 'j_w_69':
      return jumper(black, 14.25);
    // Skirt the E4/E5 legs, then step up over the green jumper in the trough.
    case 'c_w_81':
      return jumper(
        '#754493',
        11.27,
        [
          point(-30.6, 11.27, -5),
          point(-30.6, 11.27, -1.6),
          point(-30.6, 13.8, -0.85),
          point(-26.67, 13.8, 0.35),
        ],
        0.94,
        0.45,
      );
    case 'c_w_82':
      return jumper(
        '#298659',
        11.35,
        [point(-25.35, 11.35, -5), point(-25.35, 11.35, -1), point(-29.21, 11.35, 2)],
        1,
        0.45,
      );
    case 'c_w_71':
      return cable(red, [
        point(-51, 6, -26),
        point(-47, 9, -27),
        point(-43, 14, -27.4),
        point(-38, 15.5, -25.6),
        lift(b, 13.5),
      ]);
    case 'c_w_72':
      return cable(black, [
        point(-51, 6, -20),
        point(-47, 8, -20.8),
        point(-43, 13, -21.3),
        point(-38, 14.5, -21.6),
        lift(b, 13.6),
      ]);
    case 'c_w_66':
      return cable(red, [
        point(57, 9, 3.7),
        point(53, 10, 2),
        point(47, 12, -5),
        point(40, 14, -12),
        point(29, 16.5, -18),
        point(10, 15, -18),
        point(0, 14, -13),
        point(-3.2, 12.6, -9.3),
        lift(b, 12.3),
      ]);
    case 'c_w_67':
      return cable(black, [
        point(57, 9, -3.7),
        point(53, 10, -6),
        point(47, 12, -12),
        point(40, 14, -18),
        point(29, 15, -22),
        point(14, 14.8, -22.5),
        lift(b, 14),
      ]);
    default:
      throw new Error('Missing wire route ' + id);
  }
}

const insertionDepth = 3.2;
export const coreRadius = 0.22;
export const sleeveRadius = 0.71;
export function sleeveEnd(p: Vector3) {
  return p.clone().setX(p.x - 2.2);
}

export function buildWiring(assembly: AssemblyResult) {
  return assembly.plan.conductors
    .filter((c) => c.kind !== 'direct-lead' && c.kind !== 'internal-strip' && c.id !== 'ext_c_54_neg_lead')
    .map((conductor) => {
      const from = resolveTerminal(assembly, conductor.from),
        to = resolveTerminal(assembly, conductor.to);
      const start = from.point.clone(),
        end = to.point.clone();
      if (from.socket) start.y += 0.6;
      if (from.device === 'speaker') start.add(point(-2.15, 0.3, 0));
      end.y += from.device === 'speaker' || from.device === 'battery' ? 0.82 : 0.6;
      const route = layout(conductor.id, start, end);
      return { conductor, from, to, ...route };
    });
}
export type Wire = ReturnType<typeof buildWiring>[number];

export function cores(wire: Wire) {
  const { from, to, path } = wire;
  const start = path[0],
    end = path.at(-1);
  if (!start || !end) throw new Error('Empty wire path');
  const tip = (p: Vector3) => lift(p, p.y - insertionDepth);
  const spans = [[end, tip(to.point)] as const];
  if (from.socket) spans.push([start, tip(from.point)]);
  if (from.device === 'speaker') spans.push([start, from.point]);
  return spans;
}
