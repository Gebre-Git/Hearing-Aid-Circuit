import { BufferGeometry, Float32BufferAttribute } from 'three';
import { BREADBOARD_SPEC as board } from '../../data/breadboardSpec';

export type Point = [x: number, y: number, z: number];

/** Positive-Y winding. A ring can be a deck boundary or a socket cross-section. */
export function rectangle(x: number, y: number, z: number, w: number, d = w): Point[] {
  return [
    [x - w / 2, y, z - d / 2], [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2],
  ];
}

/** Batch flat facets by material. Vertex brightness approximates ambient occlusion. */
export class Surface {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  face(points: Point[], start = 1, end = start) {
    const base = this.positions.length / 3;
    const deck = points.every(point => point[1] === board.topY);
    points.forEach(([x, y, z], i) => {
      this.positions.push(x, y, z);
      const light = i < 2 ? start : end;
      this.colors.push(light, light, light);
      // Keep the print off side walls and recessed interlocks.
      if (deck) this.uvs.push(0.5 + x / board.length, 0.5 - z / board.width);
      else this.uvs.push(0.5, 0.5);
      if (i >= 2) this.indices.push(base, base + i - 1, base + i);
    });
  }

  band(outer: Point[], inner: Point[], start = 1, end = start) {
    outer.forEach((a, i) => {
      const j = (i + 1) % outer.length;
      const b = outer[j], c = inner[j], d = inner[i];
      if (!b || !c || !d) throw new Error('Mismatched profile rings');
      this.face([a, b, c, d], start, end);
    });
  }

  build() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}
