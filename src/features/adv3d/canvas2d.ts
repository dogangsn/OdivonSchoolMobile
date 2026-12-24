/**
 * Web 3B dünyaları tabela, saat kadranı, emoji ve parıltı dokularını bir 2B
 * tuvalde çizer. Telefonda DOM tuvali yok: bu dosya aynı küçük 2B API'yi
 * (fillRect, arc, roundRect, quadraticCurveTo, radyal gradyan, fillText,
 * measureText) komut listesi olarak kaydeder, doku istendiğinde Skia ile
 * çizip piksellerini THREE.DataTexture olarak verir. Senkron betiği
 * (scripts/sync-shared.js) web dosyalarındaki document.createElement('canvas')
 * ve new THREE.CanvasTexture çağrılarını buraya yönlendirir.
 */
import { AlphaType, ColorType, Skia, TileMode, type SkCanvas, type SkPathBuilder } from '@shopify/react-native-skia';
import * as THREE from 'three';

type Op = (c: SkCanvas) => void;

interface Gradient {
  x0: number;
  y0: number;
  r0: number;
  x1: number;
  y1: number;
  r1: number;
  stops: [number, string][];
  addColorStop(offset: number, color: string): void;
}

type Style = string | Gradient;

function parseFont(font: string): { size: number; weight: number } {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16);
  const w = /^\s*(\d{3}|bold|normal)\b/.exec(font)?.[1];
  const weight = w === 'bold' ? 700 : w && /\d/.test(w) ? Number(w) : 400;
  return { size, weight };
}

function paragraph(text: string, font: string, color: string) {
  const { size, weight } = parseFont(font);
  const b = Skia.ParagraphBuilder.Make({
    textStyle: { color: Skia.Color(color), fontSize: size, fontStyle: { weight } },
  });
  b.addText(text);
  const p = b.build();
  p.layout(100000);
  return p;
}

class Context2D {
  ops: Op[] = [];
  fillStyle: Style = '#000000';
  strokeStyle: Style = '#000000';
  lineWidth = 1;
  font = '10px sans-serif';
  textAlign: 'left' | 'center' | 'right' | 'start' | 'end' = 'start';
  textBaseline: 'top' | 'middle' | 'alphabetic' | 'bottom' | 'hanging' | 'ideographic' = 'alphabetic';
  private path: SkPathBuilder = Skia.PathBuilder.Make();

  reset() {
    this.ops = [];
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.font = '10px sans-serif';
    this.textAlign = 'start';
    this.textBaseline = 'alphabetic';
    this.path = Skia.PathBuilder.Make();
  }

  private paint(style: Style, stroke: boolean) {
    const p = Skia.Paint();
    p.setAntiAlias(true);
    if (stroke) {
      p.setStyle(1); // PaintStyle.Stroke
      p.setStrokeWidth(this.lineWidth);
    }
    if (typeof style === 'string') p.setColor(Skia.Color(style));
    else
      p.setShader(
        Skia.Shader.MakeTwoPointConicalGradient(
          { x: style.x0, y: style.y0 },
          style.r0,
          { x: style.x1, y: style.y1 },
          style.r1,
          style.stops.map(([, c]) => Skia.Color(c)),
          style.stops.map(([o]) => o),
          TileMode.Clamp
        )
      );
    return p;
  }

  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): Gradient {
    const g: Gradient = {
      x0,
      y0,
      r0,
      x1,
      y1,
      r1,
      stops: [],
      addColorStop(offset, color) {
        g.stops.push([offset, color]);
        g.stops.sort((a, b) => a[0] - b[0]);
      },
    };
    return g;
  }

  beginPath() {
    this.path = Skia.PathBuilder.Make();
  }
  closePath() {
    this.path.close();
  }
  moveTo(x: number, y: number) {
    this.path.moveTo(x, y);
  }
  lineTo(x: number, y: number) {
    this.path.lineTo(x, y);
  }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) {
    this.path.quadTo(cx, cy, x, y);
  }
  arc(x: number, y: number, r: number, start: number, end: number, ccw = false) {
    let sweep = end - start;
    if (!ccw && sweep < 0) sweep += Math.PI * 2;
    if (ccw && sweep > 0) sweep -= Math.PI * 2;
    if (Math.abs(sweep) >= Math.PI * 2 - 1e-6) {
      this.path.addCircle(x, y, r, ccw);
      return;
    }
    const oval = Skia.XYWHRect(x - r, y - r, r * 2, r * 2);
    this.path.arcToOval(oval, (start * 180) / Math.PI, (sweep * 180) / Math.PI, false);
  }
  roundRect(x: number, y: number, w: number, h: number, r: number | number[] = 0) {
    const rr = Array.isArray(r) ? (r[0] ?? 0) : r;
    this.path.addRRect(Skia.RRectXY(Skia.XYWHRect(x, y, w, h), rr, rr));
  }
  rect(x: number, y: number, w: number, h: number) {
    this.path.addRect(Skia.XYWHRect(x, y, w, h));
  }

  fill() {
    const path = this.path.build();
    const paint = this.paint(this.fillStyle, false);
    this.ops.push((c) => c.drawPath(path, paint));
  }
  stroke() {
    const path = this.path.build();
    const paint = this.paint(this.strokeStyle, true);
    this.ops.push((c) => c.drawPath(path, paint));
  }
  fillRect(x: number, y: number, w: number, h: number) {
    const paint = this.paint(this.fillStyle, false);
    this.ops.push((c) => c.drawRect(Skia.XYWHRect(x, y, w, h), paint));
  }
  clearRect() {
    this.ops.push((c) => c.clear(Skia.Color('transparent')));
  }

  measureText(text: string): { width: number } {
    return { width: paragraph(text, this.font, '#000').getMaxIntrinsicWidth() };
  }

  fillText(text: string, x: number, y: number) {
    const color = typeof this.fillStyle === 'string' ? this.fillStyle : (this.fillStyle.stops[0]?.[1] ?? '#000');
    const p = paragraph(text, this.font, color);
    const w = p.getMaxIntrinsicWidth();
    const h = p.getHeight();
    const left =
      this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' || this.textAlign === 'end' ? x - w : x;
    const base = p.getLineMetrics()[0]?.ascent ?? h * 0.8;
    const top =
      this.textBaseline === 'middle'
        ? y - h / 2
        : this.textBaseline === 'top' || this.textBaseline === 'hanging'
          ? y
          : this.textBaseline === 'bottom' || this.textBaseline === 'ideographic'
            ? y - h
            : y - base;
    this.ops.push((c) => p.paint(c, left, top));
  }
}

/** HTMLCanvasElement'in dünyaların kullandığı kadarı. */
export class ShimCanvas {
  private w = 300;
  private h = 150;
  private ctx = new Context2D();
  get width() {
    return this.w;
  }
  set width(v: number) {
    this.w = Math.max(1, Math.round(v));
    this.ctx.reset();
  }
  get height() {
    return this.h;
  }
  set height(v: number) {
    this.h = Math.max(1, Math.round(v));
    this.ctx.reset();
  }
  getContext(_kind: '2d'): Context2D {
    return this.ctx;
  }

  /** Kaydedilen çizimi RGBA piksellere döker; satırlar alttan üste (WebGL sırası). */
  pixels(): Uint8Array {
    const { w, h } = this;
    const surface = Skia.Surface.Make(w, h);
    if (!surface) return new Uint8Array(w * h * 4);
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('transparent'));
    for (const op of this.ctx.ops) op(canvas);
    surface.flush();
    const raw = surface
      .makeImageSnapshot()
      .readPixels(0, 0, { width: w, height: h, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
    const src = raw instanceof Uint8Array ? raw : new Uint8Array(w * h * 4);
    const out = new Uint8Array(w * h * 4);
    const row = w * 4;
    for (let y = 0; y < h; y++) out.set(src.subarray(y * row, y * row + row), (h - 1 - y) * row);
    return out;
  }
}

export function createCanvas(): HTMLCanvasElement {
  return new ShimCanvas() as unknown as HTMLCanvasElement;
}

/** new THREE.CanvasTexture(c) yerine: aynı görüntü, DataTexture olarak. */
export function canvasTexture(c: HTMLCanvasElement): THREE.Texture {
  const shim = c as unknown as ShimCanvas;
  let data: Uint8Array;
  try {
    data = shim.pixels();
  } catch {
    data = new Uint8Array(shim.width * shim.height * 4);
  }
  const tex = new THREE.DataTexture(data, shim.width, shim.height, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
