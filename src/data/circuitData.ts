import raw from './circuitsnerd.json';
import type { CircuitData } from '../types/circuit';

/** Runtime structure is asserted by `validateCircuit` in tests. */
export const circuitData = raw as unknown as CircuitData;
