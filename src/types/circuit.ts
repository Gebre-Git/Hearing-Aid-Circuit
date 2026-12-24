/** TypeScript model of `src/data/circuitsnerd.json` (schema version "1"). */

export type BreadboardColumn =
  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
  | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20
  | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30;

export type BreadboardMainRow = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
export type BreadboardRailRow = 'tp' | 'tn' | 'bp' | 'bn';

export type BreadboardHoleId =
  | `${BreadboardMainRow}${BreadboardColumn}`
  | `${BreadboardRailRow}_${BreadboardColumn}`;

export type ComponentType =
  | 'breadboard'
  | 'lm386'
  | 'opamp'
  | 'resistor'
  | 'capacitor'
  | 'ceramic'
  | 'snd_ky038'
  | 'speaker'
  | 'aa_holder';

/** Pin names are taken verbatim from the circuit JSON (not invented). */
export type Lm386Pin = 'g1' | 'inn' | 'inp' | 'gnd' | 'out' | 'vs' | 'byp' | 'g8';
export type OpAmpPin = 'out1' | 'n1' | 'p1' | 'gnd' | 'p2' | 'n2' | 'out2' | 'vcc';
export type ResistorPin = 'p1' | 'p2';
export type PolarizedPin = 'pos' | 'neg';
export type Ky038Pin = 'vcc' | 'gnd' | 'ao';

export interface ComponentPins {
  breadboard: BreadboardHoleId;
  lm386: Lm386Pin;
  opamp: OpAmpPin;
  resistor: ResistorPin;
  capacitor: PolarizedPin;
  ceramic: PolarizedPin;
  snd_ky038: Ky038Pin;
  speaker: PolarizedPin;
  aa_holder: PolarizedPin;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface MountedPin {
  boardId: string;
  holeId: BreadboardHoleId;
  pinId: string;
}

export type BreadboardProps = Record<string, never>;

export interface ResistorProps {
  /** Ohms. */
  resistance: number;
}

export interface CapacitorProps {
  /** Microfarads. */
  capacitanceUf: number;
}

export interface CeramicProps {
  /** Nanofarads. Absent on some ceramic entries in the source data. */
  nf?: number;
}

export interface Ky038Props {
  /** Editor-specific level and threshold parameters (physical meaning unconfirmed). */
  lvl: number;
  th: number;
}

export type EmptyProps = Record<string, never>;

export interface ComponentBase<T extends ComponentType, P> {
  id: string;
  type: T;
  /** 2D editor coordinates (pixels); not physical millimeters. */
  x: number;
  y: number;
  rotation?: 90 | 180 | 270;
  mounted?: MountedPin[];
  props: P;
}

export type CircuitComponent =
  | ComponentBase<'breadboard', BreadboardProps>
  | ComponentBase<'lm386', EmptyProps>
  | ComponentBase<'opamp', EmptyProps>
  | ComponentBase<'resistor', ResistorProps>
  | ComponentBase<'capacitor', CapacitorProps>
  | ComponentBase<'ceramic', CeramicProps>
  | ComponentBase<'snd_ky038', Ky038Props>
  | ComponentBase<'speaker', EmptyProps>
  | ComponentBase<'aa_holder', EmptyProps>;

export interface Wire {
  id: string;
  fromComp: string;
  fromPin: string;
  toComp: string;
  toPin: string;
  waypoints?: Point2D[];
  style: 'ortho';
  color: string;
}

export interface CircuitData {
  /** Schema version string, "1" in the source file. */
  v: string;
  /** Components. */
  c: CircuitComponent[];
  /** Wires. */
  w: Wire[];
  /** Editor metadata integer (exact meaning unconfirmed). */
  n: number;
}

export const COMPONENT_TYPES: readonly ComponentType[] = [
  'breadboard',
  'lm386',
  'opamp',
  'resistor',
  'capacitor',
  'ceramic',
  'snd_ky038',
  'speaker',
  'aa_holder',
] as const;

export const COMPONENT_PINS: Record<ComponentType, readonly string[]> = {
  breadboard: [],
  lm386: ['g1', 'inn', 'inp', 'gnd', 'out', 'vs', 'byp', 'g8'],
  opamp: ['out1', 'n1', 'p1', 'gnd', 'p2', 'n2', 'out2', 'vcc'],
  resistor: ['p1', 'p2'],
  capacitor: ['pos', 'neg'],
  ceramic: ['pos', 'neg'],
  snd_ky038: ['vcc', 'gnd', 'ao'],
  speaker: ['pos', 'neg'],
  aa_holder: ['pos', 'neg'],
} as const;
