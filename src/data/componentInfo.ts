import { circuitData } from './circuitData';
import type { CircuitComponent } from '../types/circuit';

export interface ComponentInfo {
  id: string;
  name: string;
  category: string;
  value: string;
  valueStatus: 'confirmed' | 'reference' | 'missing' | 'not-applicable';
  role: string;
  pinsSummary?: string;
  focusPreset?: 'overview' | 'top' | 'microphone' | 'amplifier' | 'speaker' | 'battery';
}

const DESCRIPTIONS: Record<string, Pick<ComponentInfo, 'name' | 'category' | 'role' | 'focusPreset'> & { value?: string; valueStatus?: ComponentInfo['valueStatus'] }> = {
  c_1: {
    name: 'Solderless Breadboard',
    category: 'Platform',
    value: '30 columns',
    valueStatus: 'reference',
    role: 'Hosts the 5-hole terminal strips (A–E, F–J) and four continuous rails. Bottom + rail carries ~3 V bias; top − and bottom − share ground.',
    focusPreset: 'top',
  },
  c_2: {
    name: 'LM386 Audio Amplifier',
    category: 'Integrated Circuit · DIP-8',
    value: 'LM386',
    valueStatus: 'confirmed',
    role: 'Power amplifier driving the external speaker via c_63 and c_64. Pins 1 (g1) and 7 (byp) are unconnected; pin 8 routes through c_60 to +6 V.',
    focusPreset: 'amplifier',
  },
  c_3: {
    name: 'Dual Op-Amp',
    category: 'Integrated Circuit · DIP-8',
    value: 'Model unconfirmed',
    valueStatus: 'missing',
    role: 'Half 1 provides non-inverting preamp gain with c_30/c_33/c_36. Half 2 acts as a unity-gain follower biased to ~3 V before feeding the LM386.',
    focusPreset: 'amplifier',
  },
  c_9: {
    name: 'Bias Divider Resistor',
    category: 'Resistor',
    role: 'Upper leg of the 10 kΩ / 10 kΩ divider between +6 V (tp) and ground, establishing the ~3 V mid-supply bias rail (bp).',
  },
  c_13: {
    name: 'Bias Divider Resistor',
    category: 'Resistor',
    role: 'Lower leg of the 10 kΩ / 10 kΩ divider from the ~3 V bias midpoint to ground (bn_1).',
  },
  c_16: {
    name: 'Electrolytic Capacitor',
    category: 'Capacitor · Polarized',
    role: 'Negative terminal connects to the ~3 V bias node (C3); positive terminal (C2) is isolated with no other connection in the JSON.',
  },
  c_18: {
    name: 'Pull Resistor',
    category: 'Resistor',
    role: 'Connected from the ~3 V bias rail (bp_2) to H3, which is isolated with no other connection in the JSON.',
  },
  c_20: {
    name: 'KY-038 Microphone Module',
    category: 'Sensor Module',
    value: 'lvl 0.1 · th 0.56 (uncalibrated)',
    valueStatus: 'reference',
    role: 'Electret microphone and comparator module. Powered from tp_3/tn_4 with analog output (AO) wired to G5; digital output (DO) is unused.',
    focusPreset: 'microphone',
  },
  c_27: {
    name: 'Input Coupling Capacitor',
    category: 'Capacitor · Polarized',
    role: 'AC-couples the KY-038 analog output (AO) into op-amp half 1 non-inverting input (c_3.p1). Polarity relative to DC bias is unconfirmed.',
  },
  c_28: {
    name: 'Input Bias Resistor',
    category: 'Resistor',
    role: 'Biases the non-inverting input of op-amp half 1 (c_3.p1) to the ~3 V rail (bp_3). Forms a ~0.16 Hz input high-pass with c_27.',
  },
  c_30: {
    name: 'Feedback Resistor',
    category: 'Resistor',
    role: 'Sets preamp closed-loop voltage gain across op-amp half 1 together with c_33 and c_36 (rising toward 48 V/V in the small-signal path).',
  },
  c_33: {
    name: 'Gain Ground Resistor',
    category: 'Resistor',
    role: 'Connects the inverting input of op-amp half 1 to ground via c_36, setting AC gain together with c_30.',
  },
  c_36: {
    name: 'Feedback Bypass Capacitor',
    category: 'Capacitor · Polarized',
    role: 'Blocks DC in the op-amp half 1 feedback divider to ground, giving unity DC gain and a ~15.9 Hz AC gain corner.',
  },
  c_39: {
    name: 'Interstage Coupling Capacitor',
    category: 'Capacitor · Polarized',
    role: 'AC-couples op-amp half 1 output (c_3.out1) into series capacitor c_41 toward the second stage.',
  },
  c_41: {
    name: 'Interstage Ceramic Capacitor',
    category: 'Ceramic Capacitor',
    value: 'Unspecified',
    valueStatus: 'missing',
    role: 'Placed in series with c_39 between op-amp stages (N15–N16). Missing in JSON; simulation uses an assumed 100 nF scenario only.',
  },
  c_43: {
    name: 'Stage Bias Resistor',
    category: 'Resistor',
    role: 'Biases the interstage node (N15) to the ~3 V mid-supply rail (bp_19).',
  },
  c_44: {
    name: 'Interstage Series Resistor',
    category: 'Resistor',
    role: 'Feeds op-amp half 2 non-inverting input (c_3.p2) from N15, forming a low-pass RC section with c_45.',
  },
  c_45: {
    name: 'Filter Capacitor',
    category: 'Ceramic Capacitor',
    role: 'Shunts op-amp half 2 non-inverting input (J16) to ground (J15 → bn_14), attenuating high frequencies above the interstage pole.',
  },
  c_48: {
    name: 'Follower Feedback Resistor',
    category: 'Resistor',
    role: 'Connects op-amp half 2 output (c_3.out2) directly to its inverting input (c_3.n2), forming a unity-gain buffer.',
  },
  c_49: {
    name: 'Output Bias Load Resistor',
    category: 'Resistor',
    role: 'Ties op-amp half 2 output (N6) to the ~3 V mid-supply bias rail (bp_25).',
  },
  c_54: {
    name: 'LM386 Input Capacitor',
    category: 'Capacitor · Polarized',
    role: 'AC-couples the op-amp follower output (D26) into the LM386 non-inverting input (G11).',
  },
  c_60: {
    name: 'LM386 Pin 8 Capacitor',
    category: 'Ceramic Capacitor',
    value: 'Unspecified',
    valueStatus: 'missing',
    role: 'Wired between LM386 gain pin 8 (g8) and +6 V (B11). Value is absent in JSON and omitted from the audio demo model.',
  },
  c_63: {
    name: 'Output Coupling Capacitor',
    category: 'Capacitor · Polarized',
    role: 'DC-blocks LM386 output (N3) into the speaker positive terminal (N4). Wired in parallel with c_64 (200 µF combined).',
  },
  c_64: {
    name: 'Output Coupling Capacitor',
    category: 'Capacitor · Polarized',
    role: 'Second 100 µF capacitor wired in parallel with c_63 between LM386 output and speaker positive.',
  },
  c_65: {
    name: 'External Speaker',
    category: 'Transducer',
    value: 'Impedance unspecified',
    valueStatus: 'missing',
    role: 'Driven from LM386 output through c_63 || c_64 (pos → E13) with return to ground (neg → tn_19). Demo assumes an 8 Ω resistive load.',
    focusPreset: 'speaker',
  },
  c_70: {
    name: '4 × AA Battery Holder',
    category: 'Power Supply',
    value: '6 V nominal (4 × 1.5 V AA)',
    valueStatus: 'reference',
    role: 'Supplies the breadboard rails with positive at tp_1 and negative at tn_1. Alternating cell orientation models a series holder.',
    focusPreset: 'battery',
  },
};

function formatOhms(ohms: number): string {
  if (ohms >= 1000) {
    const k = ohms / 1000;
    return `${Number.isInteger(k) ? String(k) : k.toFixed(1)} kΩ`;
  }
  return `${String(ohms)} Ω`;
}

function componentValue(c: CircuitComponent): Pick<ComponentInfo, 'value' | 'valueStatus'> {
  switch (c.type) {
    case 'resistor':
      return { value: formatOhms(c.props.resistance), valueStatus: 'confirmed' };
    case 'capacitor':
      return { value: `${String(c.props.capacitanceUf)} µF`, valueStatus: 'confirmed' };
    case 'ceramic':
      return c.props.nf !== undefined
        ? { value: `${String(c.props.nf)} nF`, valueStatus: 'confirmed' }
        : { value: 'Unspecified', valueStatus: 'missing' };
    default:
      return { value: 'See specifications', valueStatus: 'not-applicable' };
  }
}

function pinsSummary(c: CircuitComponent): string | undefined {
  if (c.mounted && c.mounted.length > 0) {
    return c.mounted.map((m) => `${m.pinId} → ${m.holeId}`).join(' · ');
  }
  return undefined;
}

const INFO_MAP = new Map<string, ComponentInfo>();
for (const c of circuitData.c) {
  const meta = DESCRIPTIONS[c.id];
  const baseValue = componentValue(c);
  const pins = pinsSummary(c);
  INFO_MAP.set(c.id, {
    id: c.id,
    name: meta?.name ?? c.type,
    category: meta?.category ?? c.type,
    value: meta?.value ?? baseValue.value,
    valueStatus: meta?.valueStatus ?? baseValue.valueStatus,
    role: meta?.role ?? 'Connected component from the reference circuit netlist.',
    ...(pins ? { pinsSummary: pins } : {}),
    ...(meta?.focusPreset ? { focusPreset: meta.focusPreset } : {}),
  });
}

export const COMPONENT_COUNT = circuitData.c.length;
export const WIRE_COUNT = circuitData.w.length;

export function getComponentInfo(id: string): ComponentInfo | undefined {
  return INFO_MAP.get(id);
}

export function listInspectableComponents(): ComponentInfo[] {
  return [...INFO_MAP.values()];
}
