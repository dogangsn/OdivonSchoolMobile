// OTOMATIK KOPYA: OdivonSchool/src/app/features/hero-lesson/lesson-fx.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { canvasTexture, createCanvas } from '@/features/adv3d/canvas2d';
import type { Hero3D } from '../games/adventure3d/heroes3d';
import type { LessonPose } from '../../core/hero-lessons';

/**
 * Shared "life" for the Kahramanla Ders worlds: a camera director that leans
 * toward what the hero talks about, emoji thought bubbles over the hero,
 * sparkles, floating ambient motes and a little camera shake.
 */

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

function emojiTexture(symbol: string, bubble = true): THREE.Texture {
  const c = createCanvas();
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  if (bubble) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 58, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(44, 98);
    ctx.lineTo(56, 122);
    ctx.lineTo(70, 100);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(15,23,42,0.15)';
    ctx.beginPath();
    ctx.arc(64, 58, 50, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = `${bubble ? 60 : 96}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, bubble ? 62 : 68);
  const tex = canvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A floating emoji (region icons, the cuckoo's "guguk"). */
export function emojiSprite(symbol: string, size = 1): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(symbol, false), transparent: true, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}

/** A puffy low-poly cloud. */
export function cloud(scale = 1, color = 0xffffff, opacity = 0.95): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 1, flatShading: true, transparent: opacity < 1, opacity });
  const puffs: [number, number, number, number][] = [[0, 0, 0, 0.7], [0.6, -0.1, 0.1, 0.5], [-0.6, -0.12, 0, 0.55], [0.25, 0.3, -0.1, 0.45], [-0.25, 0.25, 0.15, 0.4]];
  for (const [x, y, z, r] of puffs) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    b.position.set(x, y, z);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

let starTex: THREE.Texture | null = null;
function starTexture(): THREE.Texture {
  if (starTex) return starTex;
  const c = createCanvas();
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  // Four-pointed twinkle.
  ctx.moveTo(32, 0);
  ctx.quadraticCurveTo(36, 28, 64, 32);
  ctx.quadraticCurveTo(36, 36, 32, 64);
  ctx.quadraticCurveTo(28, 36, 0, 32);
  ctx.quadraticCurveTo(28, 28, 32, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, 32, 10, 0, Math.PI * 2);
  ctx.fill();
  starTex = canvasTexture(c);
  return starTex;
}

interface Spark {
  s: THREE.Sprite;
  v: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  gravity: number;
}

interface Mote {
  s: THREE.Sprite | THREE.Mesh;
  base: THREE.Vector3;
  phase: number;
  speed: number;
}

export interface AmbientOptions {
  count: number;
  /** Box the motes live in. */
  min: THREE.Vector3;
  max: THREE.Vector3;
  colors: number[];
  size: number;
  /** 'rise' floats up and wraps, 'fall' drifts down (sprinkles, snow), 'twinkle' stays and blinks. */
  mode: 'rise' | 'fall' | 'twinkle';
  speed?: number;
  /** Small cubes instead of soft stars (sprinkles). */
  cubes?: boolean;
}

export class LessonFx {
  private sparks: Spark[] = [];
  private motes: { opts: AmbientOptions; items: Mote[] }[] = [];
  private emoteSprite: THREE.Sprite | null = null;
  private emoteT = 0;
  private emoteDur = 0;
  private emoteY = 2;

  // Camera director.
  private restPos = new THREE.Vector3();
  private restLook = new THREE.Vector3();
  private wantPos = new THREE.Vector3();
  private wantLook = new THREE.Vector3();
  private curLook = new THREE.Vector3();
  private subject: THREE.Vector3 | null = null;
  private lean = 0;
  private leanTarget: 'rest' | 'subject' | 'hero' = 'rest';
  private shakeT = 0;
  private shakeAmt = 0;
  private punch = 0;
  /** Off while a 3B Macera practice round moves the camera itself. */
  directing = false;
  /** False for worlds that fly the camera themselves (space): no director at all. */
  useCamera = true;
  /** How strongly the camera leans in (0-1). */
  leanAmount = 0.3;
  heroHeadY = 1.9;

  constructor(
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private hero: () => Hero3D
  ) {}

  /** The resting shot; the director leans from here and comes back here. */
  setRest(pos: THREE.Vector3, look: THREE.Vector3) {
    this.restPos.copy(pos);
    this.restLook.copy(look);
    if (!this.directing) {
      this.curLook.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
    this.directing = this.useCamera;
  }

  /** What the hero is talking about (the camera leans there on "point"). */
  setSubject(at: THREE.Vector3 | null) {
    this.subject = at ? at.clone() : null;
  }

  /** Body language → camera move + thought bubble. */
  onPose(p: LessonPose) {
    this.directing = this.useCamera;
    switch (p) {
      case 'point':
        this.leanTarget = this.subject ? 'subject' : 'rest';
        this.emote('❗', 1.1);
        break;
      case 'think':
        this.leanTarget = 'hero';
        this.emote('❓', 2.2);
        break;
      case 'cheer':
        this.leanTarget = 'rest';
        this.emote('⭐', 1.4);
        this.kick(0.6);
        break;
      case 'sad':
        this.emote('💦', 1.4);
        this.shake(0.12);
        break;
      case 'talk':
        this.leanTarget = this.subject ? 'subject' : 'rest';
        break;
      default:
        this.leanTarget = 'rest';
    }
  }

  /** A quick push-in, like a cartoon camera "punch". */
  kick(amount = 0.5) {
    this.punch = Math.max(this.punch, amount);
  }

  /** Back to the resting shot (practice rounds, results). */
  relax() {
    this.leanTarget = 'rest';
  }

  shake(amount = 0.15, dur = 0.45) {
    this.shakeAmt = amount;
    this.shakeT = dur;
  }

  /** An emoji in a white thought bubble above the hero's head. */
  emote(symbol: string, dur = 1.5) {
    if (this.emoteSprite) {
      this.scene.remove(this.emoteSprite);
      (this.emoteSprite.material as THREE.SpriteMaterial).map?.dispose();
      this.emoteSprite.material.dispose();
    }
    const m = new THREE.SpriteMaterial({ map: emojiTexture(symbol), transparent: true, depthTest: false });
    this.emoteSprite = new THREE.Sprite(m);
    this.emoteSprite.renderOrder = 20;
    this.scene.add(this.emoteSprite);
    this.emoteT = 0;
    this.emoteDur = dur;
  }

  /** Twinkling stars bursting out from a point. */
  sparkle(at: THREE.Vector3, colors: number[] = [0xfde047, 0xffffff, 0xf472b6, 0x67e8f9], count = 18, speed = 3, size = 0.35, gravity = 2) {
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color: colors[i % colors.length], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(at);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize();
      const life = 0.7 + Math.random() * 0.6;
      this.sparks.push({ s, v: dir.multiplyScalar(speed * (0.4 + Math.random() * 0.8)), life, max: life, size: size * (0.6 + Math.random() * 0.8), gravity });
      this.scene.add(s);
    }
  }

  /** A single glowing dot that fades (trails behind moving things). */
  trail(at: THREE.Vector3, color = 0xffffff, size = 0.25, life = 0.6) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.copy(at);
    this.sparks.push({ s, v: new THREE.Vector3(0, 0.15, 0), life, max: life, size, gravity: 0 });
    this.scene.add(s);
  }

  /** Floating life in the scene: dust, bubbles, sprinkles, stars. */
  ambient(opts: AmbientOptions) {
    const items: Mote[] = [];
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < opts.count; i++) {
      const color = opts.colors[i % opts.colors.length];
      const o = opts.cubes
        ? new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color }))
        : new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color, transparent: true, depthWrite: false, opacity: 0.85 }));
      const sz = opts.size * (0.6 + Math.random() * 0.8);
      o.scale.set(sz, opts.cubes ? sz * 0.35 : sz, sz);
      const base = new THREE.Vector3(
        THREE.MathUtils.lerp(opts.min.x, opts.max.x, Math.random()),
        THREE.MathUtils.lerp(opts.min.y, opts.max.y, Math.random()),
        THREE.MathUtils.lerp(opts.min.z, opts.max.z, Math.random())
      );
      o.position.copy(base);
      this.scene.add(o);
      items.push({ s: o, base, phase: Math.random() * Math.PI * 2, speed: (opts.speed ?? 0.4) * (0.6 + Math.random() * 0.8) });
    }
    this.motes.push({ opts, items });
  }

  update(dt: number, t: number) {
    // Sparks.
    this.sparks = this.sparks.filter((p) => {
      p.life -= dt;
      p.v.y -= p.gravity * dt;
      p.s.position.addScaledVector(p.v, dt);
      const k = Math.max(0, p.life / p.max);
      const sz = p.size * (0.4 + Math.sin(k * Math.PI) * 0.9);
      p.s.scale.set(sz, sz, sz);
      (p.s.material as THREE.SpriteMaterial).opacity = k;
      if (p.life <= 0) {
        this.scene.remove(p.s);
        p.s.material.dispose();
        return false;
      }
      return true;
    });
    // Ambient motes.
    for (const { opts, items } of this.motes) {
      const h = opts.max.y - opts.min.y;
      for (const m of items) {
        if (opts.mode === 'twinkle') {
          const k = 0.5 + Math.sin(t * m.speed * 6 + m.phase) * 0.5;
          if (m.s instanceof THREE.Sprite) (m.s.material as THREE.SpriteMaterial).opacity = 0.2 + k * 0.8;
          continue;
        }
        const dir = opts.mode === 'rise' ? 1 : -1;
        m.base.y += dir * m.speed * dt;
        if (m.base.y > opts.max.y) m.base.y -= h;
        if (m.base.y < opts.min.y) m.base.y += h;
        m.s.position.set(m.base.x + Math.sin(t * 0.8 + m.phase) * 0.25, m.base.y, m.base.z + Math.cos(t * 0.7 + m.phase) * 0.25);
        if (opts.cubes) m.s.rotation.set(t * m.speed * 3 + m.phase, t * m.speed * 2, 0);
      }
    }
    // Thought bubble rides above the hero's head, pops in and fades out.
    const hero = this.hero();
    if (this.emoteSprite) {
      this.emoteT += dt;
      const head = new THREE.Vector3();
      hero.root.getWorldPosition(head);
      const scale = hero.root.scale.y;
      const pop = this.emoteT < 0.25 ? ease(this.emoteT / 0.25) * 1.25 : 1 + Math.sin(this.emoteT * 6) * 0.04;
      const out = this.emoteT > this.emoteDur - 0.3 ? Math.max(0, (this.emoteDur - this.emoteT) / 0.3) : 1;
      const size = 0.9 * scale * pop * out + 0.0001;
      this.emoteSprite.scale.set(size, size, size);
      this.emoteSprite.position.set(head.x + 0.45 * scale, head.y + (this.heroHeadY + 0.45 + Math.sin(this.emoteT * 3) * 0.06) * scale, head.z);
      if (this.emoteT >= this.emoteDur) {
        this.scene.remove(this.emoteSprite);
        (this.emoteSprite.material as THREE.SpriteMaterial).map?.dispose();
        this.emoteSprite.material.dispose();
        this.emoteSprite = null;
      }
    }
    if (!this.directing) return;
    // Camera: lean toward the subject or the hero, breathe a little, punch and shake.
    const leanGoal = this.leanTarget === 'rest' ? 0 : this.leanAmount;
    this.lean += (leanGoal - this.lean) * Math.min(1, dt * 2);
    const focus = new THREE.Vector3();
    if (this.leanTarget === 'hero') {
      hero.root.getWorldPosition(focus);
      focus.y += this.heroHeadY * hero.root.scale.y * 0.7;
    } else if (this.subject) focus.copy(this.subject);
    else focus.copy(this.restLook);
    this.wantLook.copy(this.restLook).lerp(focus, Math.min(1, this.lean * 1.8));
    this.wantPos.copy(this.restPos).lerp(focus, this.lean);
    this.wantPos.x += Math.sin(t * 0.35) * 0.25;
    this.wantPos.y += Math.sin(t * 0.5) * 0.12;
    this.punch = Math.max(0, this.punch - dt * 1.6);
    if (this.punch > 0) this.wantPos.lerp(focus, Math.sin(Math.min(1, this.punch) * Math.PI) * 0.12);
    const k = Math.min(1, dt * 2.2);
    this.camera.position.lerp(this.wantPos, k);
    this.curLook.lerp(this.wantLook, k);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeAmt * Math.max(0, this.shakeT);
      this.camera.position.x += (Math.random() - 0.5) * a;
      this.camera.position.y += (Math.random() - 0.5) * a;
    }
    this.camera.lookAt(this.curLook);
  }
}
