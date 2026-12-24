import { useEffect, useMemo } from 'react';
import { CanvasTexture } from 'three';
import { BREADBOARD_SPEC as board } from '../data/breadboardSpec';

const extent = board.length * 2;

/** Static softbox penumbra and narrow contact shadow, in the backing plane. */
function shadowMap(width: number, depth: number, round: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create studio shadow');
  const scale = canvas.width / extent;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(scale, scale);
  const shadow = (x: number, z: number, blur: number, opacity: number, inset: number) => {
    context.filter = `blur(${String(blur * scale)}px)`;
    context.globalAlpha = opacity;
    if (round) {
      context.beginPath();
      context.arc(x, z, width / 2 - inset, 0, Math.PI * 2);
      context.fill();
    } else
      context.fillRect(x - width / 2 + inset, z - depth / 2 + inset, width - 2 * inset, depth - 2 * inset);
  };
  shadow(3, 3, 6, 0.22, 0);
  shadow(1, 1, 2, 0.32, 0.4);
  shadow(0, 0, 0.55, 0.62, 0.75);
  return new CanvasTexture(canvas);
}

export function StudioShadow({
  width = board.length,
  depth = board.width,
  round = false,
}: {
  width?: number;
  depth?: number;
  round?: boolean;
}) {
  const map = useMemo(() => shadowMap(width, depth, round), [width, depth, round]);
  useEffect(
    () => () => {
      map.dispose();
    },
    [map],
  );
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[extent, extent]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
