const colors = [
  'black',
  'brown',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'violet',
  'gray',
  'white',
] as const;

function significantPair(value: number) {
  const exponent = Math.floor(Math.log10(value)) - 1;
  const pair = value / 10 ** exponent;
  if (!Number.isInteger(pair) || exponent < 0 || exponent > 9) {
    throw new RangeError('Expected two significant digits and a nonnegative single-digit exponent');
  }
  return { pair, exponent };
}

export function resistorBands(ohms: number) {
  const { pair, exponent } = significantPair(ohms);
  return [Math.floor(pair / 10), pair % 10, exponent].map((index) => {
    const color = colors[index];
    if (!color) throw new RangeError('Invalid resistance');
    return color;
  });
}

export function ceramicCode(nf?: number) {
  if (nf === undefined) return undefined;
  const { pair, exponent } = significantPair(nf * 1000);
  return String(pair) + String(exponent);
}

export function sleeveText(uf: number) {
  if (!(uf > 0 && Number.isFinite(uf))) throw new RangeError('Invalid capacitance');
  return String(uf) + ' µF';
}
