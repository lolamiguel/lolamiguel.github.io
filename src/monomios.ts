export const types = ['B1', 'B2', 'B3', 'M1', 'M2', 'M3'] as const;
export type Kind = typeof types[number];
export type Factor = [number, number]; // coefficient, degree
export type Skill = 'sign' | 'coefficient' | 'degree' | 'form';
export const names: Record<Kind, string> = {
  B1: 'Un número por un monomio', B2: 'Potencias de coeficiente uno',
  B3: 'Un factor de primer grado', M1: 'Signos distintos',
  M2: 'Dos coeficientes negativos', M3: 'Tres factores',
};
export const skills: Record<Skill, string> = {
  sign: 'Regla de los signos', coefficient: 'Producto de coeficientes',
  degree: 'Factores x y exponentes', form: 'Escritura de un monomio simplificado',
};

// Each type traverses its own shuffled deck before the range is extended.
export function variant(kind: Kind, index: number, seed: number): Factor[] {
  const isPowers = kind === 'B2';
  const size = isPowers ? 30 : 7 * 7 * 6;
  const block = Math.floor(index / size);
  const code = (seed % size + (index % size) * 31) % size;
  const a = 2 + code % 7 + block * 7;
  const b = 2 + Math.floor(code / 7) % 7;
  const p = 2 + Math.floor(code / 49);
  const q = 2 + (p + b + seed % 5) % 6;
  let factors: Factor[];
  switch (kind) {
    case 'B1': factors = [[a, 0], [b, p]]; break;
    case 'B2': {
      const first = code % 6;
      const second = (first + 1 + Math.floor(code / 6)) % 6;
      return [[1, 2 + first + block * 6], [1, 2 + second]];
    }
    case 'B3': factors = [[a, 1], [b, p]]; break;
    case 'M1': factors = [[-a, p], [b, q]]; break;
    case 'M2': factors = [[-a, p], [-b, q]]; break;
    case 'M3': factors = [[-1, q], [a, 1], [code % 2 ? -b : b, p]]; break;
  }
  // Keep the numeric factor first in B1. Rotate the others for varied reading.
  const rotate = kind === 'B1' ? 0 : (a + b + p + q + seed) % factors.length;
  return factors.slice(rotate).concat(factors.slice(0, rotate));
}

export function mono([c, d]: Factor): string {
  const coeff = d && Math.abs(c) === 1 ? (c < 0 ? '−' : '') : String(c).replace('-', '−');
  const exponent = String(d).replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]);
  return coeff + (d === 0 ? '' : d === 1 ? 'x' : 'x' + exponent);
}
export const product = (fs: Factor[]): Factor => fs.reduce<Factor>(([c, d], [a, b]) => [c * a, d + b], [1, 0]);
export const prompt = (fs: Factor[]) => fs.map(f => f[0] < 0 ? '(' + mono(f) + ')' : mono(f)).join(' · ');
const coefficients = (fs: Factor[]) => fs.map(([c]) => c < 0 ? '(' + c + ')' : String(c)).join(' · ');
export function parse(raw: string): Factor | undefined {
  const s = raw.replace(/\\(?:left|right)|\\[,;! ]|\s/g, '').replace(/−/g, '-')
    .replace(/\^\{(\d+)\}/g, '^$1').replace(/^\(([^()]+)\)$/, '$1');
  if (/^[+-]?\d+$/.test(s)) return [Number(s), 0];
  const match = /^([+-]?\d*)(?:\\cdot|\\times|[·*×])?x(?:\^(\d+))?$/.exec(s);
  if (!match || (/^[+-]?(?:\\cdot|\\times|[·*×])/.test(s))) return;
  const c = match[1];
  return [c === '-' ? -1 : !c || c === '+' ? 1 : Number(c), Number(match[2] ?? 1)];
}
export function errors(fs: Factor[], raw: string): Skill[] {
  const parsed = parse(raw);
  if (!parsed) return ['form'];
  const [c, d] = product(fs);
  const issues: Skill[] = [];
  if (parsed[0] !== 0 && Math.sign(parsed[0]) !== Math.sign(c)) issues.push('sign');
  if (Math.abs(parsed[0]) !== Math.abs(c)) issues.push('coefficient');
  if (parsed[1] !== d) issues.push('degree');
  return issues;
}
export function hint(fs: Factor[], raw: string, issues: Skill[]) {
  const numeric = fs.every(([, degree]) => degree === 0);
  if (numeric && (issues.includes('form') || issues.includes('degree'))) {
    return 'En este repaso todos los factores son números. Escribe el resultado como un entero con su signo.';
  }
  if (issues.includes('form')) return /\^\{[^}]*[+*\-]/.test(raw)
    ? 'El exponente todavía contiene una operación. Calcúlala y escribe una sola potencia.'
    : 'Expresa el producto en un solo término. Escribe el coeficiente junto a la x y deja el exponente calculado.';
  const notes: string[] = [];
  if (!numeric && !issues.includes('degree')) notes.push('La parte literal está bien.');
  if (!issues.includes('sign') && !issues.includes('coefficient')) notes.push('El coeficiente está bien calculado.');
  if (issues.includes('sign')) {
    const signs = fs.map(([c]) => c < 0 ? '(−)' : '(+)').join(' · ');
    notes.push('Revisa ' + signs + '. ' + (fs.length === 3
      ? 'Aplica la regla de los signos para la multiplicación a los dos primeros factores y después al resultado y al tercer factor.'
      : '¿Los signos son iguales o distintos? Aplica la regla de los signos para la multiplicación.'));
  }
  if (issues.includes('coefficient')) {
    const implicit = fs.find(([c,d]) => Math.abs(c) === 1 && d > 0);
    if (implicit) notes.push('El coeficiente de ' + mono(implicit) + ' es ' + implicit[0] + ' aunque el 1 no esté escrito.');
    const sum = fs.reduce((total,[c]) => total + c, 0);
    notes.push(parse(raw)?.[0] === sum
      ? 'Tu número coincide con la suma de los coeficientes. Mira el punto en ' + coefficients(fs) + '. ¿Qué operación indica?'
      : 'Revisa la multiplicación ' + coefficients(fs) + '. Hazla por separado antes de escribir el resultado.');
  }
  if (issues.includes('degree')) {
    notes.push('El error está en la parte literal. Aplica la propiedad de las potencias de la misma base (x) que se están multiplicando.');
    if (fs.some(([,d]) => !d)) notes.push('El factor numérico no contiene ninguna x y no modifica la parte literal del otro factor.');
    else if (fs.some(([,d]) => d === 1)) {
      const linear = fs.find(([,d]) => d === 1)!;
      notes.push('Mira ' + mono(linear) + '. ¿Qué exponente lleva esa x aunque no se escriba?');
    }
  }
  return notes.join(' ');
}
export const exponentRule = 'es decir, se suman los exponentes por ser potencias de la misma base que se están multiplicando';
export function correction(fs: Factor[], issues: Skill[]) {
  const [c,d] = product(fs);
  const negatives = fs.filter(([a]) => a < 0).length;
  const sign = issues.includes('sign') ? [
    'Todos los factores son positivos, así que el producto es positivo.',
    'Solo hay un factor negativo, así que el producto es negativo.',
    'Menos por menos es más. El producto de los dos factores negativos es positivo' + (fs.length === 3 ? ' y, al multiplicarlo por el factor positivo, el resultado sigue siendo positivo.' : '.'),
  ][negatives] + ' ' : '';
  if (d === 0) return sign + coefficients(fs) + ' = ' + c + '.';
  const degrees = fs.map(f => f[1]);
  const positions = ['primer', 'segundo', 'tercer'];
  const counts = degrees.map((n, i) => n === 0
    ? 'El ' + positions[i] + ' monomio es un número y no aporta factores x'
    : 'En el ' + positions[i] + ' monomio ' + (n === 1 ? 'hay un factor x' : 'hay ' + n + ' factores x multiplicándose'));
  return [sign + 'Los coeficientes dan ' + coefficients(fs) + ' = ' + c + '.',
    'Aplicamos la propiedad del producto de potencias de la misma base (x), ' + exponentRule + '. ' +
    counts.join('. ') + '. En el producto hay ' + degrees.join(' + ') + ' = ' + d + ' factores x multiplicándose, por lo que la parte literal es ' + mono([1,d]) + '.',
    'El monomio simplificado es ' + mono([c,d]) + '.'].join(' ');
}
