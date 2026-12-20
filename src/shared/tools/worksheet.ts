// OTOMATIK KOPYA: OdivonSchool/src/app/tools/worksheet.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * İşlem kağıdı üretici: dört işlem alıştırmaları. Hepsi tarayıcıda üretilir;
 * çıkarma negatif sonuç vermez, bölme her zaman kalansızdır.
 */
export type Op = '+' | '-' | '×' | '÷';

export interface WorksheetOptions {
  ops: Op[];
  /** Birinci sayının basamak sayısı (1-4). */
  digitsA: number;
  /** İkinci sayının basamak sayısı (1-3). */
  digitsB: number;
  count: number;
}

export interface Problem {
  a: number;
  b: number;
  op: Op;
  answer: number;
}

function between(min: number, max: number, rand: () => number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function rangeOf(digits: number): [number, number] {
  const d = Math.max(1, Math.min(4, Math.floor(digits) || 1));
  return [d === 1 ? 1 : 10 ** (d - 1), 10 ** d - 1];
}

export function makeProblem(op: Op, digitsA: number, digitsB: number, rand: () => number = Math.random): Problem {
  const [minA, maxA] = rangeOf(digitsA);
  const [minB, maxB] = rangeOf(digitsB);
  if (op === '÷') {
    // a = b × q, so the division is exact. The quotient keeps a within digitsA when possible.
    const b = between(Math.max(2, minB), Math.max(2, maxB), rand);
    const qMax = Math.max(1, Math.floor(maxA / b));
    const qMin = Math.min(qMax, Math.max(1, Math.ceil(minA / b)));
    const q = between(qMin, qMax, rand);
    return { a: b * q, b, op, answer: q };
  }
  let a = between(minA, maxA, rand);
  let b = between(minB, maxB, rand);
  if (op === '-') {
    if (b > a) [a, b] = [b, a];
    return { a, b, op, answer: a - b };
  }
  if (op === '×') return { a, b, op, answer: a * b };
  return { a, b, op, answer: a + b };
}

export function makeWorksheet(o: WorksheetOptions, rand: () => number = Math.random): Problem[] {
  const ops: Op[] = o.ops.length ? o.ops : ['+'];
  const count = Math.max(1, Math.min(60, Math.floor(o.count) || 1));
  const out: Problem[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const p = makeProblem(ops[out.length % ops.length], o.digitsA, o.digitsB, rand);
    const key = `${p.a}${p.op}${p.b}`;
    if (seen.has(key) && tries < count * 10) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}
