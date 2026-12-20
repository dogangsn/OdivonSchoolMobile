// OTOMATIK KOPYA: OdivonSchool/src/app/tools/graph-math.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Grafik hesap makinesi için ifade çözümleyici ve sayısal yardımcılar.
 * Saf TypeScript: DOM'a dokunmaz, testlerde doğrudan çalışır.
 *
 * Desteklenen yazım: + - * / ^ !, örtük çarpım (2x, 3(x+1), xy), |x|,
 * sin cos tan cot asin acos atan sinh cosh tanh sqrt cbrt abs ln log exp
 * floor ceil round sign min max mod nCr gamma, sabitler pi (π), e, θ.
 */

export type Node =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'neg'; a: Node }
  | { t: 'fact'; a: Node }
  | { t: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { t: 'call'; name: string; args: Node[]; prime: number }
  | { t: 'tuple'; items: Node[] };

export type Relation = '=' | '<' | '>' | '<=' | '>=';

export class MathError extends Error {}

/** Çağrılabilen yerleşik fonksiyonlar (argüman sayısı). */
const FUNCS: Record<string, number> = {
  sin: 1, cos: 1, tan: 1, cot: 1, sec: 1, csc: 1,
  asin: 1, acos: 1, atan: 1, arcsin: 1, arccos: 1, arctan: 1, acot: 1, arccot: 1,
  sinh: 1, cosh: 1, tanh: 1,
  sqrt: 1, cbrt: 1, abs: 1, ln: 1, log: 1, logb: 2, exp: 1,
  floor: 1, ceil: 1, round: 1, sign: 1, sgn: 1, gamma: 1,
  min: -1, max: -1, mod: 2, ncr: 2, npr: 2, karekok: 1,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };
/** Çok harfli bilinen adlar; diğer harf dizileri tek tek harflere bölünür (xy = x·y). */
const NAMES = [...Object.keys(FUNCS), 'pi', 'tau', 'theta'].sort((a, b) => b.length - a.length);

export function isBuiltinFunc(name: string) {
  return name in FUNCS;
}

type Tok =
  | { k: 'num'; v: number }
  | { k: 'id'; v: string }
  | { k: 'op'; v: string };

/** Yazımı sadeleştir: ×, ÷, √, π, ², ≤ gibi karakterleri ASCII karşılığına çevir. */
export function normalize(src: string): string {
  return src
    .replace(/[×·⋅∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/π/g, 'pi')
    .replace(/[θϴ]/g, 'theta')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[’′]/g, "'")
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i');
}

function splitWord(word: string): string[] {
  const lower = word.toLowerCase();
  const out: string[] = [];
  let i = 0;
  while (i < lower.length) {
    const hit = NAMES.find((n) => lower.startsWith(n, i));
    if (hit) {
      out.push(hit);
      i += hit.length;
    } else {
      out.push(word[i]);
      i++;
    }
  }
  return out;
}

export function tokenize(raw: string): Tok[] {
  const s = normalize(raw);
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) throw new MathError('Sayı okunamadı');
      // "2e" gibi durumlarda e'yi sabit say: yalnızca e'den sonra rakam varsa üs kabul edilir.
      toks.push({ k: 'num', v: parseFloat(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      const word = s.slice(i, j);
      i = j;
      const parts = splitWord(word);
      // a_1, x_2 gibi alt indisli adlar: son harfe yapıştır.
      if (s[i] === '_') {
        const m = /^_([a-zA-Z0-9]+)/.exec(s.slice(i));
        if (m) {
          parts[parts.length - 1] += '_' + m[1];
          i += m[0].length;
        }
      }
      for (const p of parts) toks.push({ k: 'id', v: p });
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '**') {
      toks.push({ k: 'op', v: two === '**' ? '^' : two });
      i += 2;
      continue;
    }
    if ('+-*/^()[]{},|!=<>\'°'.includes(c)) {
      const v = c === '[' || c === '{' ? '(' : c === ']' || c === '}' ? ')' : c;
      toks.push({ k: 'op', v });
      i++;
      continue;
    }
    throw new MathError(`Tanınmayan karakter: "${c}"`);
  }
  return toks;
}

class Parser {
  i = 0;
  constructor(private toks: Tok[]) {}

  peek(): Tok | undefined {
    return this.toks[this.i];
  }
  isOp(v: string, tok = this.peek()) {
    return !!tok && tok.k === 'op' && tok.v === v;
  }
  eat(v: string) {
    if (!this.isOp(v)) throw new MathError(`"${v}" bekleniyordu`);
    this.i++;
  }
  done() {
    return this.i >= this.toks.length;
  }

  /** Üst düzey: virgüllü liste olabilir: (1,2), (3,4). */
  parseList(): Node[] {
    const items = [this.parseExpr()];
    while (this.isOp(',')) {
      this.i++;
      items.push(this.parseExpr());
    }
    return items;
  }

  parseExpr(): Node {
    let a = this.parseTerm();
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.toks[this.i++] as { v: '+' | '-' }).v;
      a = { t: 'bin', op, a, b: this.parseTerm() };
    }
    return a;
  }

  startsPrimary(tok = this.peek()) {
    if (!tok) return false;
    if (tok.k === 'num' || tok.k === 'id') return true;
    return tok.k === 'op' && tok.v === '(';
  }

  parseTerm(): Node {
    let a = this.parseUnary();
    for (;;) {
      if (this.isOp('*') || this.isOp('/')) {
        const op = (this.toks[this.i++] as { v: '*' | '/' }).v;
        a = { t: 'bin', op, a, b: this.parseUnary() };
      } else if (this.startsPrimary()) {
        a = { t: 'bin', op: '*', a, b: this.parsePower() };
      } else break;
    }
    return a;
  }

  parseUnary(): Node {
    if (this.isOp('-')) {
      this.i++;
      return { t: 'neg', a: this.parseUnary() };
    }
    if (this.isOp('+')) {
      this.i++;
      return this.parseUnary();
    }
    return this.parsePower();
  }

  parsePower(): Node {
    const base = this.parsePostfix();
    if (this.isOp('^')) {
      this.i++;
      return { t: 'bin', op: '^', a: base, b: this.parseUnary() };
    }
    return base;
  }

  parsePostfix(): Node {
    let a = this.parsePrimary();
    for (;;) {
      if (this.isOp('!')) {
        this.i++;
        a = { t: 'fact', a };
      } else if (this.isOp('°')) {
        this.i++;
        a = { t: 'call', name: '__deg', args: [a], prime: 0 };
      } else break;
    }
    return a;
  }

  parsePrimary(): Node {
    const tok = this.peek();
    if (!tok) throw new MathError('İfade eksik');
    if (tok.k === 'num') {
      this.i++;
      return { t: 'num', v: tok.v };
    }
    if (tok.k === 'op' && tok.v === '(') {
      this.i++;
      const items = this.parseList();
      this.eat(')');
      return items.length === 1 ? items[0] : { t: 'tuple', items };
    }
    if (tok.k === 'op' && tok.v === '|') {
      this.i++;
      const inner = this.parseExpr();
      this.eat('|');
      return { t: 'call', name: 'abs', args: [inner], prime: 0 };
    }
    if (tok.k === 'id') {
      this.i++;
      const name = tok.v;
      if (name === 'pi' || name === 'tau') return { t: 'num', v: CONSTS[name] };
      const logBase = /^log_(.+)$/i.exec(name);
      if (logBase) {
        // log_2(x) ya da log_2 x
        const base: Node = /^[0-9.]+$/.test(logBase[1]) ? { t: 'num', v: parseFloat(logBase[1]) } : { t: 'var', name: logBase[1] };
        let arg: Node;
        if (this.isOp('(')) {
          this.i++;
          arg = this.parseExpr();
          this.eat(')');
        } else arg = this.parseLooseArg();
        return { t: 'call', name: 'logb', args: [base, arg], prime: 0 };
      }
      let prime = 0;
      while (this.isOp("'")) {
        this.i++;
        prime++;
      }
      const builtin = isBuiltinFunc(name.toLowerCase());
      if (builtin) {
        const fname = name.toLowerCase();
        // sin^2(x) = (sin x)^2
        let power: Node | null = null;
        if (this.isOp('^')) {
          this.i++;
          power = this.parseUnary();
        }
        let args: Node[];
        if (this.isOp('(')) {
          this.i++;
          args = this.parseList();
          this.eat(')');
        } else {
          args = [this.parseLooseArg()];
        }
        const call: Node = { t: 'call', name: fname, args, prime };
        return power ? { t: 'bin', op: '^', a: call, b: power } : call;
      }
      if (this.isOp('(')) {
        // f(x) kullanıcı fonksiyonu olabilir; değilse derlemede çarpıma döner.
        this.i++;
        const args = this.parseList();
        this.eat(')');
        return { t: 'call', name, args, prime };
      }
      if (prime) throw new MathError(`${name}' yalnızca fonksiyonlarda kullanılır: ${name}'(x)`);
      return { t: 'var', name };
    }
    throw new MathError(`Beklenmeyen "${tok.v}"`);
  }

  /** Parantezsiz fonksiyon argümanı: sin x, sin 2x, ln x. */
  parseLooseArg(): Node {
    let a = this.parseUnary();
    for (;;) {
      const tok = this.peek();
      if (tok && (tok.k === 'num' || (tok.k === 'id' && !isBuiltinFunc(tok.v.toLowerCase())))) {
        a = { t: 'bin', op: '*', a, b: this.parsePower() };
      } else break;
    }
    return a;
  }
}

/** Tek bir ifadeyi (ilişki işareti olmadan) çözümle. */
export function parse(src: string): Node {
  const p = new Parser(tokenize(src));
  if (p.done()) throw new MathError('İfade boş');
  const items = p.parseList();
  if (!p.done()) throw new MathError(`Beklenmeyen "${(p.peek() as { v: unknown }).v}"`);
  return items.length === 1 ? items[0] : { t: 'tuple', items };
}

export interface Statement {
  lhs: Node;
  rel: Relation | null;
  rhs: Node | null;
}

/** "y = 2x + 1", "x^2 + y^2 < 9", "(1, 2)" gibi bir satırı ilişkiye göre böl. */
export function parseStatement(src: string): Statement {
  const s = normalize(src);
  let depth = 0;
  let found: { at: number; rel: Relation } | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (depth === 0 && (c === '=' || c === '<' || c === '>')) {
      if (found) throw new MathError('Bir satırda yalnızca bir eşitlik ya da eşitsizlik olabilir');
      let rel: Relation = c as Relation;
      if ((c === '<' || c === '>') && s[i + 1] === '=') {
        rel = (c + '=') as Relation;
        i++;
      }
      found = { at: i, rel };
      if (rel.length === 2) found.at = i - 1;
    }
  }
  if (!found) return { lhs: parse(s), rel: null, rhs: null };
  const left = s.slice(0, found.at);
  const right = s.slice(found.at + found.rel.length);
  if (!left.trim()) throw new MathError('Eşitliğin sol tarafı boş');
  if (!right.trim()) throw new MathError('Eşitliğin sağ tarafı boş');
  return { lhs: parse(left), rel: found.rel, rhs: parse(right) };
}

/** Bir ağaçta geçen değişken adları (fonksiyon adları hariç). */
export function varsOf(node: Node, out = new Set<string>()): Set<string> {
  switch (node.t) {
    case 'var':
      out.add(node.name);
      break;
    case 'neg':
    case 'fact':
      varsOf(node.a, out);
      break;
    case 'bin':
      varsOf(node.a, out);
      varsOf(node.b, out);
      break;
    case 'call':
      node.args.forEach((a) => varsOf(a, out));
      break;
    case 'tuple':
      node.items.forEach((a) => varsOf(a, out));
      break;
  }
  return out;
}

/** Ağaçta çağrılan, yerleşik olmayan adlar (f(x) gibi). */
export function callsOf(node: Node, out = new Set<string>()): Set<string> {
  switch (node.t) {
    case 'neg':
    case 'fact':
      callsOf(node.a, out);
      break;
    case 'bin':
      callsOf(node.a, out);
      callsOf(node.b, out);
      break;
    case 'call':
      if (!isBuiltinFunc(node.name) && node.name !== '__deg') out.add(node.name);
      node.args.forEach((a) => callsOf(a, out));
      break;
    case 'tuple':
      node.items.forEach((a) => callsOf(a, out));
      break;
  }
  return out;
}

export type Scope = Record<string, number>;
export type Fn = (scope: Scope) => number;

export interface UserFunc {
  params: string[];
  body: Node;
  compiled?: Fn;
}

export interface MathContext {
  /** Kaydırıcılar ve sabit tanımları. */
  consts: Map<string, number>;
  funcs: Map<string, UserFunc>;
  degrees: boolean;
}

export function newContext(): MathContext {
  return { consts: new Map(), funcs: new Map(), degrees: false };
}

export function gamma(z: number): number {
  if (Number.isInteger(z)) {
    if (z <= 0) return NaN;
    if (z > 171) return Infinity;
    let r = 1;
    for (let i = 2; i < z; i++) r *= i;
    return r;
  }
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

function choose(n: number, k: number) {
  if (k < 0 || k > n || !Number.isInteger(n) || !Number.isInteger(k)) return NaN;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** Tam sayı tabanlı negatif tabanlarda kesirli üs: (-8)^(1/3) = -2 gibi tek paydalılar. */
function pow(a: number, b: number) {
  if (a < 0 && !Number.isInteger(b)) {
    // b ≈ p/q, q tek ise reel kök var.
    for (let q = 3; q <= 15; q += 2) {
      const p = Math.round(b * q);
      if (Math.abs(p / q - b) < 1e-12) {
        const r = Math.pow(-a, b);
        return p % 2 === 0 ? r : -r;
      }
    }
    return NaN;
  }
  return Math.pow(a, b);
}

let depth = 0;

/** Ağacı hızlı çalışan bir kapanışa (closure) derle. */
export function compile(node: Node, ctx: MathContext, locals: string[] = ['x', 'y', 'theta', 't']): Fn {
  const toRad = () => (ctx.degrees ? Math.PI / 180 : 1);
  const fromRad = () => (ctx.degrees ? 180 / Math.PI : 1);
  switch (node.t) {
    case 'num': {
      const v = node.v;
      return () => v;
    }
    case 'var': {
      const name = node.name;
      if (locals.includes(name)) return (s) => s[name] ?? NaN;
      if (name === 'e') return () => (ctx.consts.has('e') ? ctx.consts.get('e')! : Math.E);
      return () => {
        const v = ctx.consts.get(name);
        return v === undefined ? NaN : v;
      };
    }
    case 'neg': {
      const a = compile(node.a, ctx, locals);
      return (s) => -a(s);
    }
    case 'fact': {
      const a = compile(node.a, ctx, locals);
      return (s) => {
        const v = a(s);
        return v < 0 && Number.isInteger(v) ? NaN : gamma(v + 1);
      };
    }
    case 'bin': {
      const a = compile(node.a, ctx, locals);
      const b = compile(node.b, ctx, locals);
      switch (node.op) {
        case '+': return (s) => a(s) + b(s);
        case '-': return (s) => a(s) - b(s);
        case '*': return (s) => a(s) * b(s);
        case '/': return (s) => a(s) / b(s);
        case '^': return (s) => pow(a(s), b(s));
      }
      break;
    }
    case 'tuple':
      throw new MathError('Nokta burada kullanılamaz');
    case 'call': {
      const args = node.args.map((n) => compile(n, ctx, locals));
      const name = node.name;
      const a = args[0];
      if (name === '__deg') return (s) => a(s) * (ctx.degrees ? 1 : Math.PI / 180);
      if (isBuiltinFunc(name)) {
        if (node.prime) {
          // sin'(x) = cos(x): yerleşik fonksiyonun türevi, iç değerde sayısal olarak
          if (args.length !== 1) throw new MathError('Türev tek değişkenli fonksiyonlarda alınır');
          const g = compile({ t: 'call', name, args: [{ t: 'var', name: '__u' }], prime: 0 }, ctx, ['__u']);
          const order = node.prime;
          return (s) => nthDerivative((u) => g({ __u: u }), a(s), order);
        }
        const want = FUNCS[name];
        if (want > 0 && args.length !== want) {
          throw new MathError(`${name} ${want} değer alır`);
        }
        switch (name) {
          case 'sin': return (s) => Math.sin(a(s) * toRad());
          case 'cos': return (s) => Math.cos(a(s) * toRad());
          case 'tan': return (s) => Math.tan(a(s) * toRad());
          case 'cot': return (s) => 1 / Math.tan(a(s) * toRad());
          case 'sec': return (s) => 1 / Math.cos(a(s) * toRad());
          case 'csc': return (s) => 1 / Math.sin(a(s) * toRad());
          case 'asin': case 'arcsin': return (s) => Math.asin(a(s)) * fromRad();
          case 'acos': case 'arccos': return (s) => Math.acos(a(s)) * fromRad();
          case 'atan': case 'arctan': return (s) => Math.atan(a(s)) * fromRad();
          case 'acot': case 'arccot': return (s) => (Math.PI / 2 - Math.atan(a(s))) * fromRad();
          case 'sinh': return (s) => Math.sinh(a(s));
          case 'cosh': return (s) => Math.cosh(a(s));
          case 'tanh': return (s) => Math.tanh(a(s));
          case 'sqrt': case 'karekok': return (s) => Math.sqrt(a(s));
          case 'cbrt': return (s) => Math.cbrt(a(s));
          case 'abs': return (s) => Math.abs(a(s));
          case 'ln': return (s) => Math.log(a(s));
          case 'log': return (s) => Math.log10(a(s));
          case 'logb': return (s) => Math.log(args[1](s)) / Math.log(a(s));
          case 'exp': return (s) => Math.exp(a(s));
          case 'floor': return (s) => Math.floor(a(s));
          case 'ceil': return (s) => Math.ceil(a(s));
          case 'round': return (s) => Math.round(a(s));
          case 'sign': case 'sgn': return (s) => Math.sign(a(s));
          case 'gamma': return (s) => gamma(a(s));
          case 'min': return (s) => Math.min(...args.map((f) => f(s)));
          case 'max': return (s) => Math.max(...args.map((f) => f(s)));
          case 'mod': return (s) => {
            const m = args[1](s);
            return ((a(s) % m) + m) % m;
          };
          case 'ncr': return (s) => choose(a(s), args[1](s));
          case 'npr': return (s) => choose(a(s), args[1](s)) * gamma(args[1](s) + 1);
        }
      }
      // Kullanıcı fonksiyonu mu, yoksa a(x+1) gibi bir çarpım mı?
      if (ctx.funcs.has(name)) {
        return (s) => {
          const f = ctx.funcs.get(name);
          if (!f) return NaN;
          if (f.params.length !== args.length) return NaN;
          if (depth > 60) return NaN;
          if (!f.compiled) f.compiled = compile(f.body, ctx, f.params);
          const body = f.compiled;
          const vals = args.map((g) => g(s));
          const call = (v: number[]) => {
            const sc: Scope = {};
            f.params.forEach((p, i) => (sc[p] = v[i]));
            depth++;
            try {
              return body(sc);
            } finally {
              depth--;
            }
          };
          if (!node.prime) return call(vals);
          return nthDerivative((x) => call([x, ...vals.slice(1)]), vals[0], node.prime);
        };
      }
      if (node.prime || args.length !== 1 || /^[a-z]{2,}$/i.test(name)) {
        throw new MathError(`${name} adında bir fonksiyon tanımlı değil`);
      }
      const v = compile({ t: 'var', name }, ctx, locals);
      return (s) => v(s) * a(s);
    }
  }
  throw new MathError('Desteklenmeyen ifade');
}

function nthDerivative(f: (x: number) => number, x: number, n: number): number {
  if (n <= 0) return f(x);
  const h = 1e-3 * Math.max(1, Math.abs(x)) * (n > 1 ? 4 : 1);
  return (nthDerivative(f, x + h, n - 1) - nthDerivative(f, x - h, n - 1)) / (2 * h);
}

/** Sabit bir ifadenin değeri (x, y yok). */
export function evaluate(src: string, ctx: MathContext = newContext()): number {
  return compile(parse(src), ctx)({});
}

/* ---------------------------------------------------------------------------
 * Sayı biçimlendirme
 * ------------------------------------------------------------------------- */

export function formatNumber(v: number, digits = 10): string {
  if (Number.isNaN(v)) return 'tanımsız';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
  if (Math.abs(v) < 1e-12) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e15 || abs < 1e-6) {
    const [m, e] = v.toExponential(digits - 4).split('e');
    return `${trimZeros(m)}×10^${parseInt(e, 10)}`;
  }
  return trimZeros(v.toPrecision(digits));
}

function trimZeros(s: string) {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

/** Küçük paydalı kesre yakınsa "3/4" döndür. */
export function asFraction(v: number, maxDen = 1000): string | null {
  if (!Number.isFinite(v) || Number.isInteger(v)) return null;
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1;
  let x = v;
  for (let i = 0; i < 30; i++) {
    const a = Math.floor(x);
    [h1, h0] = [a * h1 + h0, h1];
    [k1, k0] = [a * k1 + k0, k1];
    if (k1 > maxDen) return null;
    if (Math.abs(v - h1 / k1) < 1e-10 * Math.max(1, Math.abs(v))) {
      return k1 === 1 ? null : `${h1}/${k1}`;
    }
    const frac = x - a;
    if (frac < 1e-14) break;
    x = 1 / frac;
  }
  return null;
}

/** Eksen aralığı için güzel adım: 1, 2, 5 × 10^k. */
export function niceStep(rough: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(rough)));
  const m = rough / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Eksen etiketi: adımın ondalık basamağına göre yuvarlanmış. */
export function tickLabel(v: number, step: number): string {
  if (Math.abs(v) < step * 1e-6) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e6 || abs < 1e-4) return formatNumber(v, 4);
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return v.toFixed(decimals);
}

/* ---------------------------------------------------------------------------
 * Satır çözümleme: her satırın ne olduğunu (grafik, kaydırıcı, sonuç…) bul
 * ------------------------------------------------------------------------- */

export type LineKind =
  | { kind: 'empty' }
  | { kind: 'error'; message: string; missing?: string[] }
  | { kind: 'value'; node: Node }
  | { kind: 'slider'; name: string; value: number }
  | { kind: 'const'; name: string; node: Node }
  | { kind: 'func'; name: string; params: string[]; node: Node; plotX: boolean }
  | { kind: 'yfx'; node: Node; rel: Relation }
  | { kind: 'xfy'; node: Node; rel: Relation }
  | { kind: 'polar'; node: Node }
  | { kind: 'implicit'; node: Node; rel: Relation }
  | { kind: 'points'; items: Node[][] }
  | { kind: 'param'; x: Node; y: Node };

const RESERVED = new Set(['x', 'y', 'theta', 't', 'e', 'pi', 'tau']);

/** Bir satırın türünü belirle (derlemeden; bağımlılıklar sonra çözülür). */
export function classify(src: string): LineKind {
  if (!src.trim()) return { kind: 'empty' };
  let st: Statement;
  try {
    st = parseStatement(src);
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Hatalı ifade' };
  }
  const { lhs, rel, rhs } = st;
  if (!rel || !rhs) {
    if (lhs.t === 'tuple') return tupleKind([lhs]);
    const vars = varsOf(lhs);
    if (vars.has('y')) {
      return { kind: 'error', message: 'Grafik için eşitlik yaz: ör. y = … ya da x² + y² = 9' };
    }
    if (vars.has('x')) return { kind: 'yfx', node: lhs, rel: '=' };
    return { kind: 'value', node: lhs };
  }
  if (lhs.t === 'tuple' || rhs.t === 'tuple') return { kind: 'error', message: 'Noktalar eşitlik içinde kullanılamaz' };
  const rv = varsOf(rhs);
  if (lhs.t === 'var') {
    const n = lhs.name;
    if (n === 'y' && !rv.has('y')) return { kind: 'yfx', node: rhs, rel };
    if (n === 'x' && !rv.has('x')) return { kind: 'xfy', node: rhs, rel };
    if (n === 'r' && rel === '=' && rv.has('theta') && !rv.has('x') && !rv.has('y')) return { kind: 'polar', node: rhs };
    if (rel === '=' && !RESERVED.has(n) && !rv.has('x') && !rv.has('y')) {
      if (rv.has(n)) return { kind: 'error', message: `${n} kendisine bağlı tanımlanamaz` };
      const num = literal(rhs);
      if (num !== null) return { kind: 'slider', name: n, value: num };
      return { kind: 'const', name: n, node: rhs };
    }
  }
  if (rel === '=' && lhs.t === 'call' && !isBuiltinFunc(lhs.name) && !lhs.prime && !RESERVED.has(lhs.name)) {
    if (lhs.args.every((a) => a.t === 'var')) {
      const params = lhs.args.map((a) => (a as { name: string }).name);
      if (new Set(params).size !== params.length) return { kind: 'error', message: 'Parametre adları farklı olmalı' };
      return { kind: 'func', name: lhs.name, params, node: rhs, plotX: params.length === 1 && params[0] === 'x' };
    }
  }
  const diff: Node = { t: 'bin', op: '-', a: lhs, b: rhs };
  const vars = varsOf(diff);
  if (vars.has('x') || vars.has('y')) return { kind: 'implicit', node: diff, rel };
  return { kind: 'error', message: 'Sol taraf bir ad olmalı: a = 2, f(x) = x² ya da y = …' };
}

function tupleKind(list: Node[]): LineKind {
  const items: Node[][] = [];
  for (const n of list) {
    if (n.t !== 'tuple') return { kind: 'error', message: 'Nokta (x, y) biçiminde yazılır' };
    if (n.items.some((i) => i.t === 'tuple')) {
      // (1,2),(3,4) üst düzeyde tek tuple olarak gelir
      return tupleKind(n.items);
    }
    if (n.items.length !== 2) return { kind: 'error', message: 'Nokta iki değerli olmalı: (x, y)' };
    items.push(n.items);
  }
  if (items.length === 1) {
    const [xn, yn] = items[0];
    const vars = varsOf({ t: 'tuple', items: [xn, yn] });
    if (vars.has('x') || vars.has('y')) return { kind: 'error', message: 'Noktada x ve y yerine sayı ya da t kullan' };
    if (vars.has('t')) return { kind: 'param', x: xn, y: yn };
  }
  return { kind: 'points', items };
}

function literal(n: Node): number | null {
  if (n.t === 'num') return n.v;
  if (n.t === 'neg' && n.a.t === 'num') return -n.a.v;
  return null;
}

/* ---------------------------------------------------------------------------
 * Sayısal yardımcılar: kök, uç nokta
 * ------------------------------------------------------------------------- */

export function bisect(f: (x: number) => number, a: number, b: number, iters = 60): number {
  let fa = f(a);
  for (let i = 0; i < iters; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0) return m;
    if (Math.sign(fm) === Math.sign(fa)) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return (a + b) / 2;
}

/** [a, b] aralığında f'nin en küçük (sign=1) ya da en büyük (sign=-1) noktası. */
export function golden(f: (x: number) => number, a: number, b: number, sign: 1 | -1, iters = 60): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  for (let i = 0; i < iters; i++) {
    if (sign * f(c) < sign * f(d)) b = d;
    else a = c;
    c = b - g * (b - a);
    d = a + g * (b - a);
  }
  return (a + b) / 2;
}

export interface SpecialPoint {
  x: number;
  y: number;
  label: string;
}

/**
 * y = f(x) için görünen aralıktaki kökler, yerel uç noktalar ve y-kesişimi.
 * `n` örnek sayısı (yaklaşık piksel genişliği).
 */
export function specialPoints(f: (x: number) => number, x0: number, x1: number, n = 600): SpecialPoint[] {
  const out: SpecialPoint[] = [];
  const dx = (x1 - x0) / n;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * dx;
    xs.push(x);
    ys.push(f(x));
  }
  const tol = 1e-7 * Math.max(1, x1 - x0);
  const push = (p: SpecialPoint) => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    if (out.some((q) => Math.abs(q.x - p.x) < tol * 10 && Math.abs(q.y - p.y) < 1e-6 * (1 + Math.abs(p.y)))) return;
    out.push(p);
  };
  const clean = (v: number) => (Math.abs(v) < 1e-10 ? 0 : v);
  // kökler (işaret değişimi)
  for (let i = 1; i <= n; i++) {
    const a = ys[i - 1];
    const b = ys[i];
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (a === 0) {
      push({ x: clean(xs[i - 1]), y: 0, label: 'Kök' });
      continue;
    }
    if (Math.sign(a) !== Math.sign(b) && b !== 0) {
      const r = bisect(f, xs[i - 1], xs[i]);
      const fr = f(r);
      // süreksizlikte (1/x gibi) işaret değişimi kök değildir
      if (Number.isFinite(fr) && Math.abs(fr) < 1e-6 * (1 + Math.abs(a) + Math.abs(b))) {
        push({ x: clean(r), y: 0, label: 'Kök' });
      }
    }
  }
  // yerel uç noktalar
  for (let i = 1; i < n; i++) {
    const a = ys[i - 1];
    const b = ys[i];
    const c = ys[i + 1];
    if (![a, b, c].every(Number.isFinite)) continue;
    const isMax = b > a && b >= c;
    const isMin = b < a && b <= c;
    if (!isMax && !isMin) continue;
    const xm = golden(f, xs[i - 1], xs[i + 1], isMin ? 1 : -1);
    const ym = f(xm);
    if (!Number.isFinite(ym)) continue;
    // köşe ya da sabit fonksiyon değilse ekle
    if (Math.abs(ym - b) > 1e-3 * (1 + Math.abs(b)) + Math.abs(a - c)) continue;
    if (Math.abs(ym) < 1e-9) push({ x: clean(xm), y: 0, label: 'Kök' });
    push({ x: clean(xm), y: clean(ym), label: isMax ? 'Yerel en büyük' : 'Yerel en küçük' });
  }
  if (x0 < 0 && x1 > 0) {
    const y0 = f(0);
    if (Number.isFinite(y0)) push({ x: 0, y: clean(y0), label: 'y eksenini kestiği nokta' });
  }
  return out;
}

/** İki eğrinin (y = f, y = g) görünen aralıktaki kesişimleri. */
export function intersections(
  f: (x: number) => number,
  g: (x: number) => number,
  x0: number,
  x1: number,
  n = 600,
): SpecialPoint[] {
  const h = (x: number) => f(x) - g(x);
  return specialPoints(h, x0, x1, n)
    .filter((p) => p.label === 'Kök')
    .map((p) => {
      const y = f(p.x);
      return { x: p.x, y: Math.abs(y) < 1e-10 ? 0 : y, label: 'Kesişim' };
    })
    .filter((p) => Number.isFinite(p.y));
}

/* ---------------------------------------------------------------------------
 * Tüm satırları birlikte çöz: kaydırıcılar, sabitler, fonksiyonlar, grafikler
 * ------------------------------------------------------------------------- */

export interface ResolvedLine {
  kind: LineKind;
  error?: string;
  /** Tanımlanmamış adlar: arayüz bunlar için "kaydırıcı ekle" önerir. */
  missing?: string[];
  /** Sabit ifadenin, sabitin ya da kaydırıcının değeri. */
  value?: number;
  /** yfx: x'in fonksiyonu; xfy: y'nin; polar: theta'nın; implicit: (x, y). */
  f?: Fn;
  fx?: Fn;
  fy?: Fn;
  points?: [number, number][];
}

const LOCALS: Record<string, string[]> = {
  yfx: ['x'],
  xfy: ['y'],
  polar: ['theta'],
  implicit: ['x', 'y'],
  param: ['t'],
  value: [],
  points: [],
  const: [],
};

export function resolveAll(texts: string[], degrees = false): { ctx: MathContext; lines: ResolvedLine[] } {
  const ctx = newContext();
  ctx.degrees = degrees;
  const lines: ResolvedLine[] = texts.map((t) => ({ kind: classify(t) }));

  // 1) Adların tekrar tanımlanmasını yakala, fonksiyon ve kaydırıcıları kaydet.
  const owner = new Map<string, number>();
  lines.forEach((l, i) => {
    const k = l.kind;
    const name = k.kind === 'slider' || k.kind === 'const' || k.kind === 'func' ? k.name : null;
    if (!name) return;
    if (owner.has(name)) {
      l.error = `${name} daha önce tanımlandı`;
      return;
    }
    owner.set(name, i);
    if (k.kind === 'func') ctx.funcs.set(name, { params: k.params, body: k.node });
    if (k.kind === 'slider') {
      ctx.consts.set(name, k.value);
      l.value = k.value;
    }
  });

  const known = (n: string, locals: string[]) =>
    locals.includes(n) || n === 'e' || ctx.consts.has(n) || ctx.funcs.has(n);

  const missingOf = (node: Node, locals: string[]) => {
    const miss: string[] = [];
    for (const v of varsOf(node)) if (!known(v, locals)) miss.push(v);
    return miss;
  };

  // 2) Sabitleri (b = 2a gibi) bağımlılık sırasıyla hesapla.
  const pending = lines.filter((l) => !l.error && l.kind.kind === 'const');
  let progress = true;
  while (pending.length && progress) {
    progress = false;
    for (let i = pending.length - 1; i >= 0; i--) {
      const l = pending[i];
      const k = l.kind as { kind: 'const'; name: string; node: Node };
      if (missingOf(k.node, []).length) continue;
      try {
        const v = compile(k.node, ctx, [])({});
        ctx.consts.set(k.name, v);
        l.value = v;
      } catch (e) {
        l.error = e instanceof Error ? e.message : 'Hesaplanamadı';
      }
      pending.splice(i, 1);
      progress = true;
    }
  }
  for (const l of pending) {
    const k = l.kind as { kind: 'const'; node: Node };
    const miss = missingOf(k.node, []);
    l.missing = miss.filter((m) => !owner.has(m));
    l.error = l.missing.length ? `Tanımsız: ${l.missing.join(', ')}` : 'Tanımlar birbirine bağlı (döngü)';
  }

  // 3) Diğer satırları derle.
  for (const l of lines) {
    if (l.error) continue;
    const k = l.kind;
    try {
      switch (k.kind) {
        case 'empty':
        case 'error':
        case 'slider':
        case 'const':
          break;
        case 'func': {
          const miss = missingOf(k.node, k.params);
          if (miss.length) {
            l.missing = miss;
            l.error = `Tanımsız: ${miss.join(', ')}`;
            break;
          }
          if (k.plotX) {
            l.f = compile({ t: 'call', name: k.name, args: [{ t: 'var', name: 'x' }], prime: 0 }, ctx, ['x']);
          } else compile(k.node, ctx, k.params);
          break;
        }
        case 'value':
        case 'yfx':
        case 'xfy':
        case 'polar':
        case 'implicit': {
          const locals = LOCALS[k.kind];
          const miss = missingOf(k.node, locals);
          for (const c of callsOf(k.node)) if (!ctx.funcs.has(c) && c.length > 1) miss.push(c);
          if (miss.length) {
            l.missing = miss.filter((m) => /^[a-zA-Z](_\w+)?$/.test(m));
            l.error = `Tanımsız: ${miss.join(', ')}`;
            break;
          }
          l.f = compile(k.node, ctx, locals);
          if (k.kind === 'value') l.value = l.f({});
          break;
        }
        case 'param': {
          const miss = [...missingOf(k.x, ['t']), ...missingOf(k.y, ['t'])];
          if (miss.length) {
            l.missing = [...new Set(miss)];
            l.error = `Tanımsız: ${l.missing.join(', ')}`;
            break;
          }
          l.fx = compile(k.x, ctx, ['t']);
          l.fy = compile(k.y, ctx, ['t']);
          break;
        }
        case 'points': {
          const miss = k.items.flatMap(([a, b]) => [...missingOf(a, []), ...missingOf(b, [])]);
          if (miss.length) {
            l.missing = [...new Set(miss)];
            l.error = `Tanımsız: ${l.missing.join(', ')}`;
            break;
          }
          l.points = k.items.map(([a, b]) => [compile(a, ctx, [])({}), compile(b, ctx, [])({})]);
          break;
        }
      }
    } catch (e) {
      l.error = e instanceof Error ? e.message : 'Hatalı ifade';
    }
  }
  lines.forEach((l) => {
    if (l.kind.kind === 'error') l.error = l.kind.message;
  });
  return { ctx, lines };
}
