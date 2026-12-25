import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { BoxGeometry, EdgesGeometry, Matrix4, Vector3 } from 'three';
import { useUi } from '../store/ui';
import { getPickVolume } from './picking';
import { BREADBOARD_SPEC } from '../data/breadboardSpec';
import { buildPhysicalPlacement } from '../utils/physicalPlacement';
import { holder, speakerDiameter, speakerScale } from '../models/external/spec';
import { pcb } from '../models/ky038/spec';

interface HighlightBox {
  center: Vector3;
  size: Vector3;
}

function getSelectionBox(id: string): HighlightBox | null {
  const onBoard = getPickVolume(id);
  if (onBoard) {
    return {
      center: onBoard.center,
      size: onBoard.box.getSize(new Vector3()).addScalar(1.2),
    };
  }
  const plan = buildPhysicalPlacement();
  const pose = plan.components.find((c) => c.id === id)?.pose ?? new Matrix4();
  if (id === 'c_1') {
    return {
      center: new Vector3(0, BREADBOARD_SPEC.topY * 0.5, 0),
      size: new Vector3(BREADBOARD_SPEC.length + 2.4, BREADBOARD_SPEC.topY + 1.2, BREADBOARD_SPEC.width + 2.4),
    };
  }
  if (id === 'c_70') {
    return {
      center: new Vector3(0, holder.height * 0.5, 0).applyMatrix4(pose),
      size: new Vector3(holder.width + 2.6, holder.height + 2.2, holder.depth + 2.6),
    };
  }
  if (id === 'c_65') {
    const s = speakerScale(speakerDiameter);
    const d = speakerDiameter * s;
    return {
      center: new Vector3(0, 8, 0).applyMatrix4(pose),
      size: new Vector3(d + 2.4, 17, d + 2.4),
    };
  }
  if (id === 'c_20') {
    return {
      center: new Vector3(0, pcb.height * 0.45, -1.2).applyMatrix4(pose),
      size: new Vector3(pcb.width + 2.6, pcb.height + 1.2, 13.5),
    };
  }
  return null;
}

/**
 * Crisp translucent wireframe indicator rendered only while a component is selected.
 * Adds zero GPU overhead when idle with no selection.
 */
export function SelectionHighlight() {
  const selectedId = useUi((s) => s.selectedComponentId);
  const invalidate = useThree((s) => s.invalidate);

  const highlight = useMemo(() => {
    if (!selectedId) return null;
    const box = getSelectionBox(selectedId);
    if (!box) return null;
    const raw = new BoxGeometry(box.size.x, box.size.y, box.size.z);
    const edges = new EdgesGeometry(raw);
    raw.dispose();
    return { center: box.center, edges };
  }, [selectedId]);

  useEffect(() => {
    invalidate();
    return () => {
      highlight?.edges.dispose();
    };
  }, [highlight, invalidate]);

  if (!highlight) return null;

  return (
    <lineSegments position={highlight.center} geometry={highlight.edges} renderOrder={20}>
      <lineBasicMaterial color="#0b7a6f" transparent opacity={0.62} depthTest={false} />
    </lineSegments>
  );
}
