import { circuitData } from '../data/circuitData';

function resistor(id: string) {
  const c = circuitData.c.find((part) => part.id === id);
  if (c?.type !== 'resistor') throw new Error('Missing resistor ' + id);
  return c.props.resistance;
}
function capacitance(id: string) {
  const c = circuitData.c.find((part) => part.id === id);
  if (c?.type === 'capacitor') return c.props.capacitanceUf * 1e-6;
  if (c?.type === 'ceramic' && c.props.nf !== undefined) return c.props.nf * 1e-9;
  throw new Error('Unknown capacitance ' + id);
}

// Explicit demonstration parameters, never written to the original component data.
export const assumptions = {
  supply: 6,
  c41Farads: 100e-9,
  speakerOhms: 8,
  lmInputOhms: 50000,
  lmGain: 20,
  micVoltsPerFullScale: 0.008,
};

export function circuitModel(supply = assumptions.supply) {
  const r = resistor('c_43'),
    series = resistor('c_44'),
    shunt = capacitance('c_45');
  const coupling = 1 / (1 / capacitance('c_39') + 1 / assumptions.c41Farads);
  // Loaded two-pole RC ladder. Factor its denominator into real time constants.
  const sum = r * coupling + (r + series) * shunt;
  const product = r * coupling * series * shunt;
  const slow = (sum + Math.sqrt(sum * sum - 4 * product)) / 2;
  return {
    supply,
    bias: (supply * resistor('c_13')) / (resistor('c_9') + resistor('c_13')),
    inputRC: resistor('c_28') * capacitance('c_27'),
    feedbackRC: resistor('c_33') * capacitance('c_36'),
    feedbackRatio: resistor('c_30') / resistor('c_33'),
    interstageHP: slow,
    interstageLP: product / slow,
    interstageScale: (r * coupling) / slow,
    amplifierRC: assumptions.lmInputOhms * capacitance('c_54'),
    speakerRC: assumptions.speakerOhms * (capacitance('c_63') + capacitance('c_64')),
    lmGain: assumptions.lmGain,
    micScale: assumptions.micVoltsPerFullScale,
  };
}
export type CircuitModel = ReturnType<typeof circuitModel>;
