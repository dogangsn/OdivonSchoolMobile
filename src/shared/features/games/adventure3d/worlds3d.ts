// OTOMATIK KOPYA: OdivonSchool/src/app/features/games/adventure3d/worlds3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { GameStage } from '@/features/adv3d/game-stage';
import { canvasTexture, createCanvas } from '@/features/adv3d/canvas2d';
import { AdventureId, AdventureRound, CostumeId, HeroId } from '../../../games/adventure3d';
import { Hero3D, Particles, addLights } from './heroes3d';
import { ElementSym, MoleculeDef, moleculeById } from '../../../games/ortaokul-games';
import { MARMARA_OUTLINE, PLANETS, PROVINCE_POINTS, TURKEY_OUTLINE } from '../../../games/explore-games';

/**
 * The three 3D worlds of the Macera oyunları. The Angular component owns the
 * game rules; a world only shows the current round and plays the animations.
 */

// ------------------------------------------------------------------ stage

export { GameStage };

// ------------------------------------------------------------------ helpers

export const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

/** A sign: rounded board with big text, drawn on a canvas. */
function signTexture(text: string, bg: string, fg: string): { tex: THREE.Texture; aspect: number } {
  const c = createCanvas();
  const ctx = c.getContext('2d')!;
  let size = 96;
  const font = (s: number) => `800 ${s}px Lexend, system-ui, sans-serif`;
  ctx.font = font(size);
  const maxW = 900;
  while (ctx.measureText(text).width > maxW && size > 40) {
    size -= 4;
    ctx.font = font(size);
  }
  const w = Math.max(220, Math.ceil(ctx.measureText(text).width) + 80);
  const h = Math.round(size * 1.7);
  c.width = w;
  c.height = h;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, h * 0.28);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.stroke();
  ctx.font = font(size);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + size * 0.05);
  const tex = canvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / h };
}

export function sign(text: string, height: number, bg = '#ffffff', fg = '#1e293b', maxWidth = 3): THREE.Mesh {
  const { tex, aspect } = signTexture(text, bg, fg);
  let h = height;
  let w = h * aspect;
  if (w > maxWidth) {
    w = maxWidth;
    h = w / aspect;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  return m;
}

export function tree(scale = 1, color = 0x16a34a): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x92400e }));
  trunk.position.y = 0.4;
  trunk.castShadow = true;
  g.add(trunk);
  const leaves = new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
  [[0, 1.1, 0.7], [0, 1.6, 0.55], [0, 2.0, 0.38]].forEach(([x, y, r]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, 0.8, 8), leaves);
    c.position.set(x, y, 0);
    c.castShadow = true;
    g.add(c);
  });
  g.scale.setScalar(scale);
  return g;
}

export function cloud(): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + Math.random() * 0.5, 0), m);
    s.position.set(i * 0.7 - 1.4, Math.random() * 0.3, Math.random() * 0.4);
    g.add(s);
  }
  return g;
}

interface Tween {
  t: number;
  dur: number;
  fn: (p: number) => void;
  done: () => void;
}

export const CONFETTI = [0xfbbf24, 0x34d399, 0x38bdf8, 0xfb7185, 0xa78bfa];

// ------------------------------------------------------------------ base

export abstract class AdventureWorld {
  protected stage: GameStage;
  protected hero: Hero3D;
  protected particles: Particles;
  protected pickables: THREE.Object3D[] = [];
  private tweens: Tween[] = [];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement, heroId: HeroId, costume: CostumeId = 'yok') {
    this.stage = new GameStage(canvas, host);
    this.particles = new Particles(this.stage.scene);
    this.hero = new Hero3D(heroId, costume);
  }

  /** Builds the scene and starts the render loop (after subclass fields exist). */
  init(): this {
    this.build();
    this.placeHero();
    this.stage.start((dt, t) => {
      this.tweens = this.tweens.filter((tw) => {
        tw.t += dt;
        const p = Math.min(1, tw.t / tw.dur);
        tw.fn(p);
        if (p >= 1) tw.done();
        return p < 1;
      });
      this.hero.update(dt);
      this.particles.update(dt);
      this.tick(dt, t);
    });
    return this;
  }

  /** Swaps the hero (intro screen). */
  setHero(id: HeroId) {
    if (id === this.hero.id) return;
    const old = this.hero.root;
    const parent = old.parent ?? this.stage.scene;
    this.hero = new Hero3D(id, this.hero.costume);
    this.hero.root.position.copy(old.position);
    this.hero.root.rotation.copy(old.rotation);
    parent.remove(old);
    parent.add(this.hero.root);
    this.hero.setPose('cheer');
    this.after(0.9, () => this.hero.setPose(this.restPose()));
  }

  setCostume(c: CostumeId) {
    this.hero.setCostume(c);
    this.hero.setPose('cheer');
    this.after(0.9, () => this.hero.setPose(this.restPose()));
  }

  /** Index of the option under the pointer, if the world shows clickable choices. */
  pickOption(ev: PointerEvent | MouseEvent): number | null {
    const o = this.stage.pick(ev, this.pickables);
    const i = o?.userData['option'];
    return typeof i === 'number' ? i : null;
  }

  dispose() {
    this.stage.dispose();
  }

  protected tween(dur: number, fn: (p: number) => void): Promise<void> {
    return new Promise((done) => this.tweens.push({ t: 0, dur: Math.max(0.001, dur), fn, done }));
  }

  protected after(sec: number, fn: () => void) {
    void this.tween(sec, () => {}).then(fn);
  }

  protected wait(sec: number): Promise<void> {
    return this.tween(sec, () => {});
  }

  /** Jump the hero along an arc to a point. */
  protected async jumpTo(to: THREE.Vector3, dur = 0.6, height = 1.6) {
    const from = this.hero.root.position.clone();
    this.hero.setPose('jump');
    await this.tween(dur, (p) => {
      this.hero.root.position.lerpVectors(from, to, p);
      this.hero.root.position.y += Math.sin(p * Math.PI) * height;
    });
    this.hero.setPose('idle');
  }

  protected restPose(): 'idle' | 'run' {
    return 'idle';
  }

  protected abstract build(): void;
  protected abstract placeHero(): void;
  protected abstract tick(dt: number, t: number): void;
  /** Shows a new question's choices. */
  abstract showRound(round: AdventureRound, index: number): void;
  /** Plays the answer. Resolves when the animation is over. */
  abstract playAnswer(pick: number, correct: boolean, correctIndex: number): Promise<void>;
  /** The victory moment on the result screen. */
  abstract celebrate(): Promise<void>;
}

// ------------------------------------------------------------------ Sayı Koşusu

const LANES = [-2.4, 0, 2.4];
const GATE_COLORS = ['#fde68a', '#bae6fd', '#fbcfe8'];

export class RunnerWorld extends AdventureWorld {
  private roadTex!: THREE.Texture;
  private scenery: THREE.Object3D[] = [];
  private gate: THREE.Group | null = null;
  private gateArches: THREE.Group[] = [];
  private speed = 0;
  private targetSpeed = 6;
  private waitingZ = -6.5;

  protected override restPose(): 'run' {
    return 'run';
  }

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xbae6fd);
    s.fog = new THREE.Fog(0xbae6fd, 30, 80);
    addLights(s, 16);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x86efac }));
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    s.add(grass);
    // Road with lane markings (scrolls via texture offset).
    const c = createCanvas();
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fcd9a8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(242, 0, 14, 256);
    ctx.fillStyle = '#ffffff';
    [85, 171].forEach((x) => ctx.fillRect(x - 4, 0, 8, 120));
    this.roadTex = canvasTexture(c);
    this.roadTex.wrapS = this.roadTex.wrapT = THREE.RepeatWrapping;
    this.roadTex.repeat.set(1, 20);
    this.roadTex.colorSpace = THREE.SRGBColorSpace;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 200), new THREE.MeshStandardMaterial({ map: this.roadTex }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, -80);
    road.receiveShadow = true;
    s.add(road);
    // Scenery that loops past.
    const flowerColors = [0xf472b6, 0xfacc15, 0xffffff, 0xa78bfa];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const o = i % 3 === 0 ? this.flower(flowerColors[i % 4]) : tree(0.8 + Math.random() * 0.6, i % 4 ? 0x16a34a : 0x65a30d);
      o.position.set(side * (5 + Math.random() * 6), 0, -i * 3.6 + 8);
      this.scenery.push(o);
      s.add(o);
    }
    for (let i = 0; i < 5; i++) {
      const cl = cloud();
      cl.position.set(-14 + i * 7, 9 + Math.random() * 3, -40 - Math.random() * 10);
      s.add(cl);
    }
    this.stage.camera.position.set(0, 4.4, 7.2);
    this.stage.camera.lookAt(0, 1.2, -6);
  }

  private flower(color: number): THREE.Group {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x15803d }));
    stem.position.y = 0.25;
    g.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color }));
    head.position.y = 0.55;
    g.add(head);
    g.scale.setScalar(1.6);
    return g;
  }

  protected placeHero() {
    this.hero.root.position.set(LANES[1], 0, 0);
    this.hero.root.rotation.y = Math.PI;
    this.stage.scene.add(this.hero.root);
    this.hero.setPose('run');
  }

  showRound(round: AdventureRound) {
    if (this.gate) this.stage.scene.remove(this.gate);
    const g = new THREE.Group();
    this.gateArches = [];
    this.pickables = [];
    round.options.forEach((text, i) => {
      const arch = new THREE.Group();
      arch.position.x = LANES[i];
      const postMat = new THREE.MeshStandardMaterial({ color: 0x6366f1 });
      [-0.95, 0.95].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 10), postMat);
        post.position.set(x, 1.4, 0);
        post.castShadow = true;
        arch.add(post);
      });
      const board = sign(text, 1.05, GATE_COLORS[i], '#1e293b', 2.3);
      board.position.set(0, 3.05, 0);
      arch.add(board);
      // A see-through "doorway" so the whole gate is clickable.
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 }));
      door.position.y = 1.3;
      arch.add(door);
      arch.userData['option'] = i;
      arch.userData['door'] = door;
      arch.userData['board'] = board;
      this.pickables.push(arch);
      this.gateArches.push(arch);
      g.add(arch);
    });
    g.position.z = -45;
    this.gate = g;
    this.stage.scene.add(g);
    this.targetSpeed = 16;
  }

  async playAnswer(pick: number, correct: boolean) {
    const gate = this.gate;
    if (!gate) return;
    // Change lane.
    const fromX = this.hero.root.position.x;
    const toX = LANES[pick];
    this.targetSpeed = 9;
    await this.tween(0.3, (p) => (this.hero.root.position.x = fromX + (toX - fromX) * ease(p)));
    // Run through the gate.
    const startZ = gate.position.z;
    await this.tween(0.45 + Math.abs(startZ) * 0.012, (p) => (gate.position.z = startZ + (0.2 - startZ) * p));
    const door = this.gateArches[pick].userData['door'] as THREE.Mesh;
    const doorMat = door.material as THREE.MeshBasicMaterial;
    doorMat.opacity = 0.55;
    if (correct) {
      doorMat.color.set(0x22c55e);
      this.particles.burst(new THREE.Vector3(toX, 2, 0), CONFETTI, 30, 6);
      this.hero.setPose('cheer');
      await this.wait(0.8);
    } else {
      doorMat.color.set(0xef4444);
      this.particles.burst(new THREE.Vector3(toX, 1, 0), [0x94a3b8, 0xef4444], 14, 3);
      this.hero.setPose('fall');
      this.targetSpeed = 0;
      await this.wait(0.9);
    }
    this.hero.setPose('run');
    this.targetSpeed = 6;
    // Let the gate fly past.
    const z0 = gate.position.z;
    await this.tween(0.5, (p) => (gate.position.z = z0 + 10 * p));
    this.stage.scene.remove(gate);
    this.gate = null;
  }

  async celebrate() {
    this.targetSpeed = 0;
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(this.hero.root.position.x, 2, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    // Gate approaches, then waits for an answer.
    if (this.gate && this.gate.position.z < this.waitingZ && this.targetSpeed > 0) {
      this.gate.position.z = Math.min(this.waitingZ, this.gate.position.z + this.speed * dt);
      if (this.gate.position.z >= this.waitingZ) this.targetSpeed = 3;
    }
    this.speed += (this.targetSpeed - this.speed) * Math.min(1, dt * 3);
    const move = this.speed * dt;
    this.roadTex.offset.y += move / 10;
    for (const o of this.scenery) {
      o.position.z += move;
      if (o.position.z > 10) o.position.z -= 94;
    }
    // Gentle bob of the waiting gate signs.
    for (const a of this.gateArches) (a.userData['board'] as THREE.Object3D).position.y = 3.05 + Math.sin(t * 3 + a.position.x) * 0.06;
    if (this.hero.currentPose === 'run' && this.speed < 1) this.hero.setPose('idle');
    else if (this.hero.currentPose === 'idle' && this.speed > 2) this.hero.setPose('run');
  }
}

// ------------------------------------------------------------------ Kule Ustası

const BLOCK_H = 0.7;
const BLOCK_COLORS = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa, 0xf472b6, 0x2dd4bf, 0xfb923c];

export class TowerWorld extends AdventureWorld {
  private top = 0.6;
  private floors = 0;
  private hook: THREE.Group | null = null;
  private block: THREE.Mesh | null = null;
  private camY = 0;
  private swingT = 0;
  private clouds: THREE.Group[] = [];

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xe0f2fe);
    addLights(s, 10);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 1, 40), new THREE.MeshStandardMaterial({ color: 0x86efac }));
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    s.add(ground);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(80, 40), new THREE.MeshStandardMaterial({ color: 0x7dd3fc }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.8;
    s.add(sea);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    base.position.y = 0.3;
    base.castShadow = base.receiveShadow = true;
    s.add(base);
    [[-4, -2], [4.5, -1], [-3.5, 3], [3.8, 3.2], [0, -5]].forEach(([x, z], i) => {
      const t = tree(0.9 + (i % 3) * 0.25);
      t.position.set(x, 0, z);
      s.add(t);
    });
    for (let i = 0; i < 8; i++) {
      const c = cloud();
      c.position.set(-12 + (i % 4) * 8, 3 + i * 2.2, -8 - (i % 3) * 3);
      this.clouds.push(c);
      s.add(c);
    }
    this.updateCamera(1);
  }

  protected placeHero() {
    this.hero.root.position.set(0, this.top, 0);
    this.stage.scene.add(this.hero.root);
  }

  private updateCamera(k: number) {
    this.camY += (this.top - this.camY) * k;
    this.stage.camera.position.set(0, this.camY + 2.6, 9.6);
    this.stage.camera.lookAt(0, this.camY + 2.1, 0);
  }

  showRound(_: AdventureRound, index: number) {
    if (this.hook) this.stage.scene.remove(this.hook);
    const hook = new THREE.Group();
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    rope.position.y = 1.5;
    hook.add(rope);
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, BLOCK_H, 1.8),
      new THREE.MeshStandardMaterial({ color: BLOCK_COLORS[index % BLOCK_COLORS.length], roughness: 0.5 })
    );
    block.castShadow = true;
    // Windows so the floors look like a building.
    const win = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.25 });
    [-0.45, 0.45].forEach((x) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.05), win);
      w.position.set(x, 0, 0.91);
      block.add(w);
    });
    hook.add(block);
    hook.position.set(0, this.top + 2.7, 0);
    hook.scale.setScalar(0.01);
    this.stage.scene.add(hook);
    this.hook = hook;
    this.block = block;
    void this.tween(0.4, (p) => hook.scale.setScalar(Math.max(0.01, ease(p))));
  }

  async playAnswer(_: number, correct: boolean) {
    const hook = this.hook;
    const block = this.block;
    if (!hook || !block) return;
    // Detach the block from the swinging hook into the world.
    block.getWorldPosition(block.position);
    block.rotation.set(0, 0, 0);
    hook.remove(block);
    this.stage.scene.add(block);
    this.stage.scene.remove(hook);
    this.hook = null;
    if (correct) {
      const from = block.position.clone();
      const landY = this.top + BLOCK_H / 2;
      const heroFrom = this.hero.root.position.clone();
      this.hero.setPose('jump');
      await this.tween(0.55, (p) => {
        block.position.set(from.x * (1 - p), from.y + (landY - from.y) * ease(p), 0);
        this.hero.root.position.y = heroFrom.y + Math.sin(p * Math.PI) * 2.0 + (BLOCK_H * p);
      });
      block.position.set(0, landY, 0);
      block.receiveShadow = true;
      this.top += BLOCK_H;
      this.floors++;
      this.hero.root.position.y = this.top;
      this.particles.burst(new THREE.Vector3(0, this.top, 0), CONFETTI, 26, 5);
      this.hero.setPose('cheer');
      await this.wait(0.9);
      this.hero.setPose('idle');
    } else {
      // The block misses and tumbles down beside the tower.
      const from = block.position.clone();
      const side = Math.random() < 0.5 ? -1 : 1;
      this.hero.setPose('sad');
      await this.tween(0.9, (p) => {
        block.position.set(from.x + side * 2.6 * p, from.y - (from.y + 0.4) * p * p, from.z + 0.8 * p);
        block.rotation.z = side * p * 2.2;
        block.rotation.x = p * 1.3;
      });
      this.particles.burst(block.position.clone(), [0x94a3b8, 0xcbd5e1], 16, 3);
      this.stage.scene.remove(block);
      await this.wait(0.3);
      this.hero.setPose('idle');
    }
    this.block = null;
  }

  async celebrate() {
    // A flag on top of the finished tower.
    const flag = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    pole.position.y = 0.7;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), new THREE.MeshStandardMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
    cloth.position.set(0.3, 1.2, 0);
    flag.add(pole, cloth);
    flag.position.set(-0.6, this.top, 0.4);
    this.stage.scene.add(flag);
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, this.top + 1, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    this.updateCamera(Math.min(1, dt * 2.5));
    if (this.hook) {
      this.swingT += dt;
      this.hook.rotation.z = Math.sin(this.swingT * 2.2) * 0.12;
      this.hook.position.y = this.top + 2.7 + Math.sin(t * 2) * 0.05;
    }
    for (const c of this.clouds) {
      c.position.x += dt * 0.4;
      if (c.position.x > 16) c.position.x = -16;
    }
  }

  get height(): number {
    return this.floors;
  }
}

// ------------------------------------------------------------------ Ada Atlama

const ISLAND_X = [-3.2, 0, 3.2];
const ISLAND_GAP = 5.6;

export class IslandWorld extends AdventureWorld {
  private water!: THREE.Mesh;
  private waterBase!: Float32Array;
  private here!: THREE.Group;
  private ahead: THREE.Group[] = [];
  private camZ = 0;
  private z = 0;

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xbfe9ff);
    s.fog = new THREE.Fog(0xbfe9ff, 25, 70);
    const sun = addLights(s, 14);
    sun.position.set(5, 14, 6);
    const geo = new THREE.PlaneGeometry(140, 140, 70, 70);
    geo.rotateX(-Math.PI / 2);
    this.waterBase = Float32Array.from(geo.attributes['position'].array as ArrayLike<number>);
    this.water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 }));
    this.water.position.y = -0.25;
    this.water.receiveShadow = true;
    s.add(this.water);
    this.here = this.island(null, 1.6);
    s.add(this.here);
    for (let i = 0; i < 4; i++) {
      const c = cloud();
      c.position.set(-12 + i * 8, 8 + Math.random() * 2, -30);
      s.add(c);
    }
    this.updateCamera(1);
  }

  private island(text: string | null, radius = 1.25): THREE.Group {
    const g = new THREE.Group();
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.2, 0.8, 24), new THREE.MeshStandardMaterial({ color: 0xfde68a, flatShading: true }));
    sand.position.y = -0.2;
    sand.receiveShadow = sand.castShadow = true;
    g.add(sand);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.95, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x4ade80 }));
    top.position.y = 0.25;
    top.receiveShadow = true;
    g.add(top);
    g.userData['top'] = top;
    if (Math.random() < 0.5) {
      const palm = tree(0.55, 0x22c55e);
      palm.position.set(-radius * 0.55, 0.3, -radius * 0.4);
      g.add(palm);
    }
    if (text) {
      const board = sign(text, 1.0, '#ffffff', '#0f172a', 2.9);
      board.position.set(0, 2.25, 0.3);
      g.add(board);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x92400e }));
      post.position.set(0, 1.0, 0.2);
      g.add(post);
    }
    return g;
  }

  protected placeHero() {
    this.hero.root.position.set(0, 0.32, 0);
    this.hero.root.rotation.y = Math.PI;
    this.stage.scene.add(this.hero.root);
  }

  private updateCamera(k: number) {
    this.camZ += (this.z - this.camZ) * k;
    this.stage.camera.position.set(0, 5.4, this.camZ + 6.8);
    this.stage.camera.lookAt(0, 0.9, this.camZ - 3.6);
  }

  showRound(round: AdventureRound) {
    this.ahead.forEach((a) => this.stage.scene.remove(a));
    this.ahead = [];
    this.pickables = [];
    const z = this.z - ISLAND_GAP;
    round.options.forEach((text, i) => {
      const isl = this.island(text);
      isl.position.set(ISLAND_X[i], -2.5, z);
      isl.userData['option'] = i;
      this.stage.scene.add(isl);
      this.ahead.push(isl);
      this.pickables.push(isl);
      void this.tween(0.6 + i * 0.12, (p) => (isl.position.y = -2.5 + 2.5 * ease(p)));
    });
    this.hero.root.rotation.y = Math.PI;
  }

  async playAnswer(pick: number, correct: boolean, correctIndex: number) {
    const target = this.ahead[pick];
    if (!target) return;
    this.pickables = [];
    const landing = new THREE.Vector3(target.position.x, 0.32, target.position.z);
    await this.jumpTo(landing, 0.7, 2);
    const old = this.here;
    if (correct) {
      ((target.userData['top'] as THREE.Mesh).material as THREE.MeshStandardMaterial).emissive.set(0x16a34a);
      this.particles.burst(new THREE.Vector3(landing.x, 1.4, landing.z), CONFETTI, 30, 5);
      this.hero.setPose('cheer');
      await this.wait(0.8);
      this.hero.setPose('idle');
    } else {
      // The wrong island sinks, splash, the hero swims to the right one.
      this.hero.setPose('fall');
      const heroY = this.hero.root.position.y;
      await this.tween(0.7, (p) => {
        target.position.y = -2.4 * p;
        this.hero.root.position.y = heroY - 1.3 * p;
      });
      this.particles.burst(new THREE.Vector3(landing.x, 0.1, landing.z), [0xe0f2fe, 0x7dd3fc, 0xffffff], 34, 4);
      await this.wait(0.3);
      const right = this.ahead[correctIndex];
      this.hero.setPose('jump');
      await this.jumpTo(new THREE.Vector3(right.position.x, 0.32, right.position.z), 0.8, 2.4);
      this.hero.setPose('sad');
      await this.wait(0.6);
      this.hero.setPose('idle');
    }
    const keep = correct ? target : this.ahead[correctIndex];
    const sink = this.ahead.filter((a) => a !== keep && a.position.y > -2);
    await this.tween(0.5, (p) => sink.forEach((a) => (a.position.y = -2.4 * p)));
    sink.forEach((a) => this.stage.scene.remove(a));
    this.stage.scene.remove(old);
    this.ahead = [];
    this.here = keep;
    this.z = keep.position.z;
    // Re-centre: slide the world so the next islands line up in front.
    const dx = keep.position.x;
    await this.tween(0.5, (p) => {
      const k = ease(p);
      keep.position.x = dx * (1 - k);
      this.hero.root.position.x = dx * (1 - k);
    });
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 1.6, this.z), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    this.updateCamera(Math.min(1, dt * 2));
    const pos = this.water.geometry.attributes['position'];
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = this.waterBase[i];
      const z = this.waterBase[i + 2];
      arr[i + 1] = Math.sin(x * 0.6 + t * 1.6) * 0.08 + Math.cos(z * 0.5 + t * 1.2) * 0.08;
    }
    pos.needsUpdate = true;
    // Keep the sea under the camera as we travel.
    this.water.position.z = Math.round(this.camZ / 10) * 10;
    for (const a of this.ahead) a.rotation.y = Math.sin(t * 0.8 + a.position.x) * 0.04;
  }
}


// ------------------------------------------------------------------ Labirent Kaçışı

const ROOM = 9;
const DOOR_X = [-2.7, 0, 2.7];
const DOOR_COLORS = ['#fde68a', '#bae6fd', '#fbcfe8'];

export class MazeWorld extends AdventureWorld {
  private hedge = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, flatShading: true });
  private rooms: THREE.Group[] = [];
  private doors: THREE.Group[] = [];
  private z = 0;
  private camZ = 0;

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xc7f9cc);
    s.fog = new THREE.Fog(0xc7f9cc, 14, 40);
    addLights(s, 14);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 400), new THREE.MeshStandardMaterial({ color: 0xa3e635 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -150;
    ground.receiveShadow = true;
    s.add(ground);
    this.addCorridor(0);
    this.updateCamera(1);
  }

  private wall(w: number, x: number, z: number, depth = 0.6): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, depth), this.hedge);
    m.position.set(x, 1.1, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** Side hedges and a path from z0 forward one room. */
  private addCorridor(z0: number) {
    const g = new THREE.Group();
    const path = new THREE.Mesh(new THREE.PlaneGeometry(8.4, ROOM), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, z0 - ROOM / 2 + 1);
    path.receiveShadow = true;
    g.add(path);
    g.add(this.wall(0.6, -4.5, z0 - ROOM / 2 + 1, ROOM));
    g.add(this.wall(0.6, 4.5, z0 - ROOM / 2 + 1, ROOM));
    // A few flowers on the hedges.
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: [0xf472b6, 0xfacc15, 0xffffff, 0xa78bfa][i] }));
      f.position.set(i % 2 ? 4.2 : -4.2, 1.4 + (i % 3) * 0.3, z0 - 1 - i * 1.6);
      g.add(f);
    }
    this.stage.scene.add(g);
    this.rooms.push(g);
  }

  protected placeHero() {
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.y = Math.PI;
    this.stage.scene.add(this.hero.root);
  }

  private updateCamera(k: number) {
    this.camZ += (this.hero.root.position.z - this.camZ) * k;
    this.stage.camera.position.set(0, 6.6, this.camZ + 4.2);
    this.stage.camera.lookAt(0, 0, this.camZ - 4.2);
  }

  showRound(round: AdventureRound) {
    const wallZ = this.z - ROOM + 2;
    const g = new THREE.Group();
    this.doors = [];
    this.pickables = [];
    // Front hedge with three doorways.
    const gaps = DOOR_X.map((x) => [x - 0.85, x + 0.85]);
    let from = -4.8;
    for (const [a, b] of gaps) {
      if (a > from) g.add(this.wall(a - from, (a + from) / 2, wallZ));
      from = b;
    }
    g.add(this.wall(4.8 - from, (4.8 + from) / 2, wallZ));
    round.options.forEach((text, i) => {
      const door = new THREE.Group();
      door.position.set(DOOR_X[i], 0, wallZ);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
      panel.position.y = 1.05;
      panel.castShadow = true;
      door.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
      knob.position.set(0.55, 1, 0.14);
      door.add(knob);
      const board = sign(text, 0.7, DOOR_COLORS[i], '#1e293b', 1.65);
      board.position.set(0, 1.45, 0.13);
      board.position.y -= 1.05;
      panel.add(board);
      door.userData['option'] = i;
      door.userData['panel'] = panel;
      this.doors.push(door);
      this.pickables.push(door);
      g.add(door);
    });
    this.stage.scene.add(g);
    this.rooms.push(g);
    this.addCorridor(wallZ);
    // Drop rooms far behind.
    while (this.rooms.length > 8) this.stage.scene.remove(this.rooms.shift()!);
  }

  private async walkTo(x: number, z: number, dur: number) {
    const from = this.hero.root.position.clone();
    this.hero.setPose('run');
    if (Math.abs(x - from.x) + Math.abs(z - from.z) > 0.01) this.hero.root.rotation.y = Math.atan2(x - from.x, z - from.z);
    await this.tween(dur, (p) => this.hero.root.position.set(from.x + (x - from.x) * p, 0, from.z + (z - from.z) * p));
    this.hero.root.rotation.y = Math.PI;
    this.hero.setPose('idle');
  }

  private async openDoor(i: number, color: number) {
    const panel = this.doors[i].userData['panel'] as THREE.Mesh;
    (panel.material as THREE.MeshStandardMaterial).color.set(color);
    await this.tween(0.45, (p) => (panel.position.y = 1.05 + 2.4 * ease(p)));
  }

  async playAnswer(pick: number, correct: boolean, correctIndex: number) {
    this.pickables = [];
    const wallZ = this.z - ROOM + 2;
    await this.walkTo(DOOR_X[pick], wallZ + 1.2, 0.7);
    if (correct) {
      await this.openDoor(pick, 0x22c55e);
      this.particles.burst(new THREE.Vector3(DOOR_X[pick], 2, wallZ), CONFETTI, 26, 5);
      this.hero.setPose('cheer');
      await this.wait(0.7);
    } else {
      const panel = this.doors[pick].userData['panel'] as THREE.Mesh;
      (panel.material as THREE.MeshStandardMaterial).color.set(0xef4444);
      this.hero.setPose('fall');
      const x0 = this.doors[pick].position.x;
      await this.tween(0.5, (p) => (this.doors[pick].position.x = x0 + Math.sin(p * Math.PI * 6) * 0.08 * (1 - p)));
      this.hero.setPose('sad');
      await this.wait(0.4);
      await this.walkTo(DOOR_X[correctIndex], wallZ + 1.2, 0.5);
      await this.openDoor(correctIndex, 0x22c55e);
    }
    const door = correct ? pick : correctIndex;
    await this.walkTo(DOOR_X[door], wallZ - 1, 0.45);
    this.z = wallZ - 3;
    await this.walkTo(0, this.z, 0.5);
  }

  async celebrate() {
    // Treasure chest at the exit.
    const chest = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e });
    const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3, emissive: 0xb45309, emissiveIntensity: 0.3 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.8), wood);
    box.position.y = 0.3;
    const lid = new THREE.Group();
    lid.position.set(0, 0.6, -0.4);
    const lidM = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.8), wood);
    lidM.position.set(0, 0.12, 0.4);
    lid.add(lidM);
    const coins = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold);
    coins.position.y = 0.55;
    coins.scale.set(1.2, 0.5, 0.8);
    chest.add(box, lid, coins);
    chest.position.set(0, 0, this.z - 2.5);
    this.stage.scene.add(chest);
    await this.tween(0.6, (p) => (lid.rotation.x = -1.6 * ease(p)));
    this.particles.burst(new THREE.Vector3(0, 1.2, this.z - 2.5), [0xfacc15, 0xfde047, 0xf59e0b], 50, 6);
    this.hero.setPose('cheer');
    await this.wait(1);
  }

  protected tick(dt: number) {
    this.updateCamera(Math.min(1, dt * 3));
  }
}

// ------------------------------------------------------------------ Uzay Kargo

const PLANET_X = [-3.4, 0, 3.4];
const PLANET_COLORS = [0xf97316, 0x38bdf8, 0xa78bfa, 0x34d399, 0xf472b6, 0xfacc15];

export class SpaceWorld extends AdventureWorld {
  private rocket = new THREE.Group();
  private flame!: THREE.Mesh;
  private stars!: THREE.Points;
  private planets: THREE.Group[] = [];
  private home = new THREE.Vector3(0, 0, 2);
  private crate: THREE.Mesh | null = null;

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0x0b1026);
    s.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(5, 8, 6);
    s.add(sun);
    const pos = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 2] = -Math.random() * 120 + 10;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 }));
    s.add(this.stars);
    // Rocket: body, nose, fins, window, flame.
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const red = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.6, 20), white);
    body.rotation.x = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 20), red);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -1.25;
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.5 }));
    win.position.set(0, 0.56, -0.3);
    win.rotation.x = -Math.PI / 2;
    this.rocket.add(body, nose, win);
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.6), red);
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      fin.position.set(Math.cos(a) * 0.65, Math.sin(a) * 0.65, 0.6);
      fin.rotation.z = a - Math.PI / 2;
      this.rocket.add(fin);
    }
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 16), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85 }));
    this.flame.rotation.x = -Math.PI / 2;
    this.flame.position.z = 1.35;
    this.rocket.add(this.flame);
    this.rocket.position.copy(this.home);
    s.add(this.rocket);
    this.stage.camera.position.set(0, 3.6, 8.5);
    this.stage.camera.lookAt(0, 0.6, -4);
  }

  protected placeHero() {
    // The hero rides on top of the rocket.
    this.hero.root.scale.setScalar(0.7);
    this.hero.root.position.set(0, 0.45, -0.1);
    this.hero.root.rotation.y = Math.PI;
    this.rocket.add(this.hero.root);
  }

  showRound(round: AdventureRound, index: number) {
    this.planets.forEach((p) => this.stage.scene.remove(p));
    this.planets = [];
    this.pickables = [];
    round.options.forEach((text, i) => {
      const g = new THREE.Group();
      const color = PLANET_COLORS[(index + i * 2) % PLANET_COLORS.length];
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 20), new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true }));
      g.add(ball);
      if ((index + i) % 2 === 0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 8, 40), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
        ring.rotation.x = Math.PI / 2.4;
        g.add(ring);
      }
      const board = sign(text, 0.8, '#ffffff', '#0f172a', 2.6);
      board.position.set(0, 1.85, 0);
      g.add(board);
      g.position.set(PLANET_X[i], 0.4, -40);
      g.userData['option'] = i;
      g.userData['ball'] = ball;
      this.planets.push(g);
      this.pickables.push(g);
      this.stage.scene.add(g);
      const z0 = -40;
      void this.tween(1 + i * 0.15, (p) => (g.position.z = z0 + (z0 * -1 - 9) * ease(p)));
    });
  }

  async playAnswer(pick: number, correct: boolean, correctIndex: number) {
    this.pickables = [];
    const fly = async (i: number) => {
      const p = this.planets[i].position;
      const from = this.rocket.position.clone();
      const to = new THREE.Vector3(p.x, p.y + 1.25, p.z + 1.7);
      this.hero.setPose('jump');
      await this.tween(0.8, (k) => {
        this.rocket.position.lerpVectors(from, to, ease(k));
        this.rocket.rotation.z = Math.sin(k * Math.PI) * (from.x - to.x) * 0.12;
      });
      this.hero.setPose('idle');
    };
    await fly(pick);
    if (correct) {
      (this.planets[pick].userData['ball'].material as THREE.MeshStandardMaterial).emissive.set(0x166534);
      this.dropCrate(this.planets[pick].position);
      this.particles.burst(this.planets[pick].position.clone().add(new THREE.Vector3(0, 1.2, 0)), CONFETTI, 30, 5);
      this.hero.setPose('cheer');
      await this.wait(0.9);
    } else {
      (this.planets[pick].userData['ball'].material as THREE.MeshStandardMaterial).emissive.set(0x7f1d1d);
      this.hero.setPose('fall');
      const r0 = this.rocket.position.clone();
      await this.tween(0.5, (k) => (this.rocket.position.x = r0.x + Math.sin(k * Math.PI * 6) * 0.25 * (1 - k)));
      this.hero.setPose('sad');
      await this.wait(0.3);
      await fly(correctIndex);
      this.dropCrate(this.planets[correctIndex].position);
      await this.wait(0.5);
    }
    // Back to the start, planets drift away.
    const from = this.rocket.position.clone();
    const planets = this.planets;
    await this.tween(0.7, (k) => {
      this.rocket.position.lerpVectors(from, this.home, ease(k));
      this.rocket.rotation.z = 0;
      planets.forEach((p) => (p.position.z -= 0.6));
    });
    this.hero.setPose('idle');
  }

  private dropCrate(at: THREE.Vector3) {
    if (this.crate) this.stage.scene.remove(this.crate);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
    crate.position.set(at.x, at.y + 1.6, at.z + 1);
    this.stage.scene.add(crate);
    this.crate = crate;
    const y0 = crate.position.y;
    void this.tween(0.5, (k) => (crate.position.y = y0 - 0.5 * k, crate.position.z = at.z + 1 - k * 0.4));
  }

  async celebrate() {
    this.hero.setPose('cheer');
    const from = this.rocket.position.clone();
    this.particles.burst(new THREE.Vector3(0, 2, 0), CONFETTI, 60, 7);
    await this.tween(1, (k) => this.rocket.position.set(from.x, from.y + Math.sin(k * Math.PI) * 1.2, from.z));
  }

  protected tick(dt: number, t: number) {
    this.stars.position.z = (t * 6) % 40;
    const f = 0.85 + Math.sin(t * 30) * 0.15;
    this.flame.scale.set(f, f * (1 + Math.sin(t * 22) * 0.1), f);
    this.rocket.position.y = this.rocket.position.y + Math.sin(t * 2.4) * 0.002;
    for (const p of this.planets) p.rotation.y += dt * 0.3;
  }
}

// ------------------------------------------------------------------ Kesir Pastanesi

export function cake(parts: number, filled: number, radius = 1.3): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 1.25, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  g.add(plate);
  const sponge = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.6 });
  const step = (Math.PI * 2) / parts;
  const gap = parts > 1 ? 0.035 : 0;
  for (let i = 0; i < parts; i++) {
    const slice = new THREE.Group();
    const a0 = i * step + gap / 2;
    const geo = new THREE.CylinderGeometry(radius, radius, 0.6, Math.max(6, Math.round(48 / parts)), 1, false, a0, step - gap);
    const body = new THREE.Mesh(geo, sponge);
    body.position.y = 0.34;
    body.castShadow = true;
    slice.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, Math.max(6, Math.round(48 / parts)), 1, false, a0, step - gap), i < filled ? straw : cream);
    top.position.y = 0.71;
    slice.add(top);
    if (i < filled) {
      const mid = a0 + (step - gap) / 2;
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      berry.position.set(Math.sin(mid) * radius * 0.65, 0.84, Math.cos(mid) * radius * 0.65);
      slice.add(berry);
    }
    // Pull each slice out a little so the cuts read clearly.
    const mid = a0 + (step - gap) / 2;
    slice.position.set(Math.sin(mid) * 0.04, 0, Math.cos(mid) * 0.04);
    g.add(slice);
  }
  return g;
}

export class BakeryWorld extends AdventureWorld {
  protected cakes: THREE.Object3D[] = [];
  private table = new THREE.Group();

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xfff1f2);
    addLights(s, 8);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xfde2e4 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: 0xfecdd3 }));
    wall.position.set(0, 7, -6);
    s.add(wall);
    // Striped awning.
    for (let i = 0; i < 10; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 2), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xf43f5e }));
      stripe.position.set(-5.4 + i * 1.2, 5.2, -5);
      stripe.rotation.x = 0.35;
      s.add(stripe);
    }
    const shop = sign('Odivon Pastanesi', 0.9, '#f43f5e', '#ffffff', 6);
    shop.position.set(0, 0.55, 1.43);
    const top = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    top.position.y = 1.2;
    top.castShadow = top.receiveShadow = true;
    const front = new THREE.Mesh(new THREE.BoxGeometry(8, 1.1, 2.8), new THREE.MeshStandardMaterial({ color: 0xfbcfe8 }));
    front.position.y = 0.55;
    front.receiveShadow = true;
    this.table.add(top, front, shop);
    this.table.position.z = -1;
    s.add(this.table);
    this.stage.camera.position.set(0, 4.6, 6.2);
    this.stage.camera.lookAt(0, 1.3, -1);
  }

  protected placeHero() {
    this.hero.root.position.set(3.2, 1.33, -1.2);
    this.hero.root.rotation.y = -0.5;
    this.stage.scene.add(this.hero.root);
  }

  showRound(round: AdventureRound) {
    this.cakes.forEach((c) => this.stage.scene.remove(c));
    this.cakes = [];
    const v = round.visual;
    const add = (c: THREE.Group, x: number) => {
      c.position.set(x, 1.33, -1);
      c.scale.setScalar(0.01);
      this.stage.scene.add(c);
      this.cakes.push(c);
      void this.tween(0.45, (k) => c.scale.setScalar(Math.max(0.01, ease(k))));
    };
    if (v?.kind === 'cake') add(cake(v.parts, v.filled), -0.4);
    else if (v?.kind === 'cakes') {
      add(cake(v.left.d, v.left.n, 1.05), -2);
      add(cake(v.right.d, v.right.n, 1.05), 1.3);
      // Labels stay still on the table edge while the cakes turn.
      const label = (text: string, x: number) => {
        const l = sign(text, 0.55, '#ffffff', '#0f172a', 1.5);
        l.position.set(x, 1.62, 0.4);
        l.userData['label'] = true;
        this.stage.scene.add(l);
        this.cakes.push(l);
      };
      label(`${v.left.n}/${v.left.d}`, -2);
      label(`${v.right.n}/${v.right.d}`, 1.3);
    }
  }

  async playAnswer(_: number, correct: boolean) {
    const c = this.cakes[0];
    if (correct) {
      this.hero.setPose('cheer');
      this.particles.burst(new THREE.Vector3(-0.4, 2.4, -1), CONFETTI, 30, 5);
      // Candles pop up.
      for (const k of this.cakes.filter((x) => !x.userData['label'])) {
        for (let i = 0; i < 3; i++) {
          const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), new THREE.MeshStandardMaterial({ color: [0x60a5fa, 0xfacc15, 0x34d399][i] }));
          candle.position.set((i - 1) * 0.35, 1, 0);
          const fire = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfb923c }));
          fire.position.y = 0.25;
          candle.add(fire);
          k.add(candle);
        }
      }
      await this.tween(0.9, (k) => this.cakes.forEach((x) => !x.userData['label'] && (x.rotation.y = k * Math.PI * 2)));
    } else {
      this.hero.setPose('sad');
      await this.tween(0.8, (k) => c && (c.position.y = 1.33 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.15));
    }
    this.hero.setPose('idle');
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 2.6, -1), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number) {
    for (const c of this.cakes) if (!c.userData['label']) c.rotation.y += dt * 0.15;
  }
}

// ------------------------------------------------------------------ Saat Kulesi

export class ClockTowerWorld extends AdventureWorld {
  protected hourHand = new THREE.Group();
  protected minuteHand = new THREE.Group();
  protected target = { h: 0, m: 0 };
  private birds: THREE.Group[] = [];

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xdbeafe);
    addLights(s, 12);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0xd6d3d1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    s.add(ground);
    // Cobblestone square ring of grass and trees.
    [[-6, -3], [6, -3], [-7, 2], [7, 2]].forEach(([x, z], i) => {
      const t = tree(1 + (i % 2) * 0.3);
      t.position.set(x, 0, z);
      s.add(t);
    });
    const stone = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, flatShading: true });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), stone);
    tower.position.set(0, 4, -4);
    tower.castShadow = tower.receiveShadow = true;
    s.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.4, 4), roofM);
    roof.position.set(0, 9.2, -4);
    roof.rotation.y = Math.PI / 4;
    s.add(roof);
    // Clock face drawn on a canvas.
    const c = createCanvas();
    c.width = c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(256, 256, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#92400e';
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 64px Lexend, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillText(String(i), 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 ? 232 : 222;
      ctx.lineWidth = i % 5 ? 3 : 7;
      ctx.beginPath();
      ctx.moveTo(256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1);
      ctx.lineTo(256 + Math.sin(a) * 244, 256 - Math.cos(a) * 244);
      ctx.stroke();
    }
    const tex = canvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, 6, -2.48);
    s.add(face);
    const handMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.04), handMat);
    hh.position.y = 0.3;
    this.hourHand.add(hh);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.04), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    mh.position.y = 0.48;
    this.minuteHand.add(mh);
    this.hourHand.position.set(0, 6, -2.44);
    this.minuteHand.position.set(0, 6, -2.42);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0, 6, -2.38);
    s.add(this.hourHand, this.minuteHand, pin);
    // A door and two windows.
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.1), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    door.position.set(0, 0.9, -2.48);
    s.add(door);
    this.stage.camera.position.set(0, 4.4, 8.8);
    this.stage.camera.lookAt(0, 5.1, -3);
  }

  protected placeHero() {
    this.hero.root.position.set(-2.6, 0, 0.6);
    this.hero.root.rotation.y = 0.4;
    this.stage.scene.add(this.hero.root);
  }

  showRound(round: AdventureRound) {
    if (round.visual?.kind !== 'clock') return;
    const t = round.visual.time;
    const m = t.minute;
    const h = (t.hour % 12) + m / 60;
    // Hands sweep forward to the new time.
    const fromH = this.target.h;
    const fromM = this.target.m;
    let toM = (m / 60) * Math.PI * 2;
    let toH = (h / 12) * Math.PI * 2;
    while (toM < fromM) toM += Math.PI * 2;
    while (toH < fromH) toH += Math.PI * 2;
    this.target = { h: toH, m: toM };
    void this.tween(0.9, (k) => {
      this.minuteHand.rotation.z = -(fromM + (toM - fromM) * ease(k));
      this.hourHand.rotation.z = -(fromH + (toH - fromH) * ease(k));
    });
    this.hero.root.rotation.y = 0.4;
  }

  async playAnswer(_: number, correct: boolean) {
    if (correct) {
      this.hero.setPose('cheer');
      this.releaseBirds();
      await this.wait(1);
    } else {
      this.hero.setPose('sad');
      await this.wait(0.9);
    }
    this.hero.setPose('idle');
  }

  private releaseBirds() {
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      b.add(body);
      [-1, 1].forEach((sd) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        w.position.x = sd * 0.25;
        b.add(w);
      });
      b.position.set((i - 2) * 0.5, 8.2, -2.5);
      b.userData['v'] = new THREE.Vector3((i - 2) * 1.2, 1.5 + Math.random(), 1.5 + Math.random());
      b.userData['life'] = 2.5;
      this.birds.push(b);
      this.stage.scene.add(b);
    }
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.releaseBirds();
    this.particles.burst(new THREE.Vector3(0, 6, -2), CONFETTI, 50, 6);
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    this.birds = this.birds.filter((b) => {
      b.userData['life'] -= dt;
      b.position.addScaledVector(b.userData['v'], dt);
      b.children.slice(1).forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.sin(t * 20) * 0.6));
      if (b.userData['life'] <= 0) {
        this.stage.scene.remove(b);
        return false;
      }
      return true;
    });
  }
}

// ------------------------------------------------------------------ Koordinat Avcısı

const GRID = 5;
const CELL = 0.9;

export class CoordWorld extends AdventureWorld {
  private chest = new THREE.Group();
  private lid!: THREE.Mesh;
  private marks: THREE.Object3D[] = [];
  private point = { x: 0, y: 0 };

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xe0f2fe);
    addLights(s, 10);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    s.add(ground);
    // The plane: a light board with grid lines, x to the right, y away from the camera.
    const size = GRID * 2 * CELL + 0.8;
    const board = new THREE.Mesh(new THREE.BoxGeometry(size, 0.1, size), new THREE.MeshStandardMaterial({ color: 0xfefce8 }));
    board.receiveShadow = true;
    s.add(board);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    const axisMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (let i = -GRID; i <= GRID; i++) {
      const axis = i === 0;
      const w = axis ? 0.07 : 0.025;
      const v = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, GRID * 2 * CELL), axis ? axisMat : lineMat);
      v.position.set(i * CELL, 0.06, 0);
      const h = new THREE.Mesh(new THREE.BoxGeometry(GRID * 2 * CELL, 0.02, w), axis ? axisMat : lineMat);
      h.position.set(0, 0.06, -i * CELL);
      s.add(v, h);
      if (i !== 0) {
        const lx = sign(String(i), 0.42, '#ffffff', '#0f172a', 0.7);
        lx.rotation.x = -Math.PI / 2;
        lx.position.set(i * CELL, 0.08, 0.28);
        const ly = sign(String(i), 0.42, '#ffffff', '#0f172a', 0.7);
        ly.rotation.x = -Math.PI / 2;
        ly.position.set(-0.32, 0.08, -i * CELL);
        s.add(lx, ly);
      }
    }
    const xl = sign('x', 0.5, '#dc2626', '#ffffff', 0.6);
    xl.position.set(GRID * CELL + 0.6, 0.4, 0);
    const yl = sign('y', 0.5, '#2563eb', '#ffffff', 0.6);
    yl.position.set(0, 0.4, -GRID * CELL - 0.6);
    s.add(xl, yl);
    // Treasure chest.
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    base.position.y = 0.18;
    base.castShadow = true;
    this.lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.44), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
    this.lid.position.set(0, 0.43, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 }));
    band.position.y = 0.3;
    this.chest.add(base, this.lid, band);
    s.add(this.chest);
    [[-7.5, -6], [7.5, -6], [-9, -1.5], [9, -1.5], [-3.5, -9], [4, -9]].forEach(([x, z], i) => {
      const t = tree(1 + (i % 3) * 0.15);
      t.position.set(x, 0, z);
      s.add(t);
    });
    this.stage.camera.position.set(0, 12.2, 6.4);
    this.stage.camera.lookAt(0, 0, -1.3);
  }

  protected placeHero() {
    this.hero.root.scale.setScalar(0.55);
    this.hero.root.position.set(0, 0.05, 0);
    this.stage.scene.add(this.hero.root);
  }

  private at(x: number, y: number) {
    return new THREE.Vector3(x * CELL, 0.05, -y * CELL);
  }

  showRound(round: AdventureRound) {
    const v = round.visual;
    if (v?.kind !== 'grid') return;
    this.point = { x: v.x, y: v.y };
    this.marks.forEach((m) => this.stage.scene.remove(m));
    this.marks = [];
    this.lid.rotation.x = 0;
    this.lid.position.set(0, 0.43, 0);
    const p = this.at(v.x, v.y);
    this.chest.position.set(p.x, 3, p.z);
    void this.tween(0.5, (k) => (this.chest.position.y = 3 * (1 - ease(k))));
    this.hero.root.position.copy(this.at(0, 0));
    this.hero.root.rotation.y = 0;
    this.hero.setPose('idle');
  }

  /** Walk along x first, then y, leaving footprints: the ordered pair, step by step. */
  private async walk() {
    const { x, y } = this.point;
    const step = async (to: THREE.Vector3, rotY: number) => {
      const from = this.hero.root.position.clone();
      const d = from.distanceTo(to);
      if (d < 0.01) return;
      this.hero.root.rotation.y = rotY;
      this.hero.setPose('run');
      await this.tween(Math.max(0.3, d * 0.28), (k) => this.hero.root.position.lerpVectors(from, to, k));
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 12), new THREE.MeshBasicMaterial({ color: rotY === 0 || rotY === Math.PI ? 0x2563eb : 0xdc2626 }));
      dot.position.set(to.x, 0.08, to.z);
      this.stage.scene.add(dot);
      this.marks.push(dot);
    };
    await step(this.at(x, 0), x >= 0 ? Math.PI / 2 : -Math.PI / 2);
    await step(this.at(x, y), y >= 0 ? Math.PI : 0);
    this.hero.setPose('idle');
  }

  async playAnswer(_pick: number, correct: boolean) {
    if (!correct) {
      this.hero.setPose('sad');
      await this.wait(0.6);
    }
    await this.walk();
    // Open the chest.
    await this.tween(0.4, (k) => {
      this.lid.rotation.x = -k * 1.2;
      this.lid.position.set(0, 0.43 + k * 0.12, -k * 0.16);
    });
    this.particles.burst(this.chest.position.clone().add(new THREE.Vector3(0, 0.6, 0)), correct ? [0xfacc15, 0xfde047, 0xf59e0b] : [0x94a3b8], correct ? 30 : 8, 4);
    this.hero.setPose(correct ? 'cheer' : 'idle');
    await this.wait(0.8);
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 1.5, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(_dt: number, t: number) {
    this.chest.rotation.y = Math.sin(t * 1.5) * 0.08;
  }
}

// ------------------------------------------------------------------ Molekül Atölyesi

const ATOM_STYLE: Record<ElementSym, { color: number; r: number }> = {
  H: { color: 0xf8fafc, r: 0.28 },
  O: { color: 0xef4444, r: 0.42 },
  C: { color: 0x1f2937, r: 0.42 },
  N: { color: 0x3b82f6, r: 0.42 },
  Cl: { color: 0x22c55e, r: 0.5 },
};

function moleculeModel(m: MoleculeDef): THREE.Group {
  const g = new THREE.Group();
  const pts = m.atoms.map((a) => new THREE.Vector3(...a.p));
  m.atoms.forEach((a, i) => {
    const st = ATOM_STYLE[a.el];
    const ball = new THREE.Mesh(new THREE.SphereGeometry(st.r, 28, 20), new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.35, metalness: 0.05 }));
    ball.position.copy(pts[i]);
    ball.castShadow = true;
    g.add(ball);
  });
  const stick = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });
  for (const [a, b, order = 1] of m.bonds) {
    const from = pts[a];
    const to = pts[b];
    const dir = to.clone().sub(from);
    const len = dir.length();
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const side = new THREE.Vector3(0, 0, 1).cross(dir).normalize().multiplyScalar(0.12);
    for (let k = 0; k < order; k++) {
      const off = side.clone().multiplyScalar(k - (order - 1) / 2);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 10), stick);
      c.position.copy(mid).add(off);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      g.add(c);
    }
  }
  return g;
}

export class MoleculeWorld extends AdventureWorld {
  private model: THREE.Group | null = null;
  private holder = new THREE.Group();
  private ring!: THREE.Mesh;
  private spin = 0.6;

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xeef2ff);
    addLights(s, 10);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: 0xc7d2fe }));
    wall.position.set(0, 7, -6);
    s.add(wall);
    // Lab bench with flasks.
    const bench = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    bench.position.set(0, 0.5, -3.6);
    bench.castShadow = bench.receiveShadow = true;
    s.add(bench);
    const flaskColors = [0x22c55e, 0x3b82f6, 0xf472b6, 0xfacc15];
    flaskColors.forEach((c, i) => {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 0.7, 14), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.75 }));
      f.position.set(-3.6 + i * 0.6 + (i > 1 ? 5.4 : 0), 1.35, -3.6);
      s.add(f);
    });
    // Glowing pedestal where the model floats.
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 32), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    ped.position.set(0, 0.25, -0.6);
    ped.castShadow = true;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.set(0, 0.52, -0.6);
    s.add(ped, this.ring);
    this.holder.position.set(0, 2.1, -0.6);
    s.add(this.holder);
    this.stage.camera.position.set(0, 3.4, 6.2);
    this.stage.camera.lookAt(0, 1.7, -0.6);
  }

  protected placeHero() {
    this.hero.root.position.set(2.7, 0, 0.4);
    this.hero.root.rotation.y = -0.6;
    this.stage.scene.add(this.hero.root);
  }

  showRound(round: AdventureRound) {
    const v = round.visual;
    if (v?.kind !== 'molecule') return;
    const m = moleculeById(v.id);
    if (this.model) this.holder.remove(this.model);
    this.model = m ? moleculeModel(m) : null;
    if (!this.model) return;
    this.model.scale.setScalar(0.01);
    this.holder.add(this.model);
    const model = this.model;
    void this.tween(0.5, (k) => model.scale.setScalar(Math.max(0.01, ease(k) * 1.6)));
    this.spin = 0.6;
  }

  async playAnswer(_pick: number, correct: boolean) {
    if (correct) {
      this.hero.setPose('cheer');
      this.spin = 6;
      (this.ring.material as THREE.MeshBasicMaterial).color.set(0x22c55e);
      this.particles.burst(new THREE.Vector3(0, 2.2, -0.6), CONFETTI, 30, 5);
      await this.wait(1);
    } else {
      this.hero.setPose('sad');
      (this.ring.material as THREE.MeshBasicMaterial).color.set(0xef4444);
      const y0 = this.holder.position.x;
      await this.tween(0.6, (k) => (this.holder.position.x = y0 + Math.sin(k * Math.PI * 6) * 0.15 * (1 - k)));
      await this.wait(0.4);
    }
    (this.ring.material as THREE.MeshBasicMaterial).color.set(0x38bdf8);
    this.spin = 0.6;
    this.hero.setPose('idle');
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 2.2, -0.6), CONFETTI, 60, 7);
    this.spin = 4;
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    this.holder.rotation.y += dt * this.spin;
    this.holder.rotation.x = Math.sin(t * 0.7) * 0.25;
    this.holder.position.y = 2.35 + Math.sin(t * 1.6) * 0.06;
  }
}

// ------------------------------------------------------------------ Kelime Köprüsü

export class BridgeWorld extends AdventureWorld {
  private stones: THREE.Group[] = [];
  private water!: THREE.Mesh;
  private home = new THREE.Vector3(-4.6, 0.3, 0.6);

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xbae6fd);
    addLights(s, 12);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.1 }));
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, -0.2, 0);
    s.add(this.water);
    for (const x of [-7, 7]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 30), new THREE.MeshStandardMaterial({ color: 0x4ade80 }));
      bank.position.set(x, 0, -6);
      bank.receiveShadow = true;
      s.add(bank);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(40, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x4ade80 }));
    back.position.set(0, 0, -13);
    s.add(back);
    for (const [x, z] of [[-6.5, -3], [-8, 1], [6.8, -3.5], [8.2, 0.5], [-3, -8], [3.5, -8.5]]) {
      const t = tree(1.1);
      t.position.set(x, 0.3, z);
      s.add(t);
    }
    this.stage.camera.position.set(0, 4.6, 8.2);
    this.stage.camera.lookAt(0, 0.6, -0.4);
  }

  protected placeHero() {
    this.hero.root.position.copy(this.home);
    this.hero.root.rotation.y = Math.PI / 2;
    this.stage.scene.add(this.hero.root);
  }

  private stone(text: string, i: number, n: number): THREE.Group {
    const g = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.4), new THREE.MeshStandardMaterial({ color: [0xfde68a, 0xfbcfe8, 0xbae6fd, 0xbbf7d0, 0xddd6fe][i % 5], roughness: 0.8 }));
    block.castShadow = true;
    g.add(block);
    const label = sign(text, 0.62, '#ffffff', '#0f172a', 1.4);
    label.position.set(0, 0.62, 0.3);
    label.rotation.x = -0.35;
    g.add(label);
    g.position.set((i - (n - 1) / 2) * 1.9, 0.05, -1.6);
    return g;
  }

  showRound(round: AdventureRound) {
    const v = round.visual;
    this.stones.forEach((st) => this.stage.scene.remove(st));
    this.stones = [];
    this.hero.root.position.copy(this.home);
    this.hero.root.rotation.y = Math.PI / 2;
    this.hero.setPose('idle');
    if (v?.kind !== 'syllables') return;
    v.parts.forEach((p, i) => {
      const st = this.stone(p, i, v.parts.length);
      const y = st.position.y;
      st.position.y = 3;
      this.stage.scene.add(st);
      this.stones.push(st);
      void this.tween(0.45 + i * 0.1, (k) => (st.position.y = y + 3 * (1 - ease(k))));
    });
  }

  async playAnswer(_pick: number, correct: boolean, correctIndex: number) {
    void correctIndex;
    if (!correct) {
      this.hero.setPose('sad');
      // Stones wobble in the water.
      await this.tween(0.6, (k) => this.stones.forEach((st, i) => (st.rotation.z = Math.sin(k * Math.PI * 4 + i) * 0.15 * (1 - k))));
    }
    // Stones slide into a bridge across the river, then the hero crosses.
    const n = this.stones.length;
    const gap = 8 / Math.max(1, n);
    const from = this.stones.map((st) => st.position.clone());
    await this.tween(0.6, (k) =>
      this.stones.forEach((st, i) => {
        st.position.lerpVectors(from[i], new THREE.Vector3(-4 + gap / 2 + i * gap, -0.05, 0.6), ease(k));
        st.scale.set(Math.min(1.6, gap / 1.5) * ease(k) + (1 - ease(k)), 1, 1);
      })
    );
    this.hero.setPose('run');
    const start = this.hero.root.position.clone();
    await this.tween(1.2, (k) => this.hero.root.position.set(start.x + 9.2 * k, start.y, start.z));
    this.hero.setPose(correct ? 'cheer' : 'idle');
    if (correct) this.particles.burst(new THREE.Vector3(4.6, 1.4, 0.6), CONFETTI, 30, 5);
    await this.wait(0.6);
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 2, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(_dt: number, t: number) {
    this.water.position.y = -0.2 + Math.sin(t * 1.2) * 0.03;
  }
}

// ------------------------------------------------------------------ Harita Kaşifi

/** Map units: 1 degree of longitude ≈ 0.62, latitude ≈ 0.8 (looks right at Türkiye's latitude). */
const LON0 = 35.2;
const LAT0 = 39.0;
export const mapXY = ([lon, lat]: [number, number]) => new THREE.Vector2((lon - LON0) * 0.62, (lat - LAT0) * 0.8);

export class TurkeyMapWorld extends AdventureWorld {
  protected flag = new THREE.Group();
  private target = new THREE.Vector3();

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0x0ea5e9);
    addLights(s, 14);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
    sea.rotation.x = -Math.PI / 2;
    sea.receiveShadow = true;
    s.add(sea);
    const shape = new THREE.Shape(TURKEY_OUTLINE.map((p) => mapXY(p)));
    const land = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.85 })
    );
    land.rotation.x = -Math.PI / 2;
    land.castShadow = land.receiveShadow = true;
    s.add(land);
    const marmara = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(MARMARA_OUTLINE.map((p) => mapXY(p)))), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    marmara.rotation.x = -Math.PI / 2;
    marmara.position.y = 0.45;
    s.add(marmara);
    // Sea names help children find their way.
    const seas: [string, [number, number]][] = [['Karadeniz', [34.5, 42.6]], ['Akdeniz', [32.5, 35.3]], ['Ege Denizi', [25.4, 38.4]]];
    for (const [name, at] of seas) {
      const label = sign(name, 0.55, '#0369a1', '#ffffff', 3);
      const p = mapXY(at);
      label.position.set(p.x, 0.3, -p.y);
      label.rotation.x = -Math.PI / 2;
      s.add(label);
    }
    // A few dots for the big cities, always shown.
    for (const [, lonlat] of Object.entries(PROVINCE_POINTS)) {
      const p = mapXY(lonlat);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), new THREE.MeshBasicMaterial({ color: 0x166534 }));
      dot.position.set(p.x, 0.46, -p.y);
      s.add(dot);
    }
    // Flag.
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    pole.position.y = 0.7;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.03), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    cloth.position.set(0.36, 1.18, 0);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    moon.position.set(0.3, 1.18, 0.02);
    this.flag.add(pole, cloth, moon);
    this.flag.visible = false;
    s.add(this.flag);
    this.stage.camera.position.set(0, 9.5, 6.2);
    this.stage.camera.lookAt(0, 0, -0.4);
  }

  protected placeHero() {
    this.hero.root.scale.setScalar(0.45);
    this.hero.root.position.set(0, 0.45, 0);
    this.stage.scene.add(this.hero.root);
  }

  showRound(round: AdventureRound) {
    const v = round.visual;
    if (v?.kind !== 'province') return;
    const ll = PROVINCE_POINTS[v.name];
    if (!ll) return;
    const p = mapXY(ll);
    this.target.set(p.x, 0.45, -p.y);
    this.flag.visible = false;
    // The hero flies to the il and plants the flag.
    void (async () => {
      await this.jumpTo(new THREE.Vector3(p.x - 0.35, 0.45, -p.y + 0.2), 0.9, 2.4);
      this.flag.position.copy(this.target);
      this.flag.scale.setScalar(0.01);
      this.flag.visible = true;
      await this.tween(0.35, (k) => this.flag.scale.setScalar(Math.max(0.01, ease(k))));
    })();
  }

  async playAnswer(_pick: number, correct: boolean) {
    if (correct) {
      this.hero.setPose('cheer');
      this.particles.burst(this.target.clone().add(new THREE.Vector3(0, 1.2, 0)), CONFETTI, 30, 4);
      await this.wait(1);
    } else {
      this.hero.setPose('sad');
      await this.wait(0.9);
    }
    this.hero.setPose('idle');
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 2, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(_dt: number, t: number) {
    this.flag.rotation.y = Math.sin(t * 2) * 0.2;
  }
}

// ------------------------------------------------------------------ Gezegen Turu

export class PlanetWorld extends AdventureWorld {
  protected planets = new Map<string, THREE.Group>();
  private angle = new Map<string, number>();
  protected visiting: string | null = null;
  protected frozen: string | null = null;
  private sun!: THREE.Mesh;

  private orbit(order: number) {
    return 1.6 + order * 0.95;
  }

  /** Moves a planet's place on its orbit (Kahramanla Ders). */
  protected orbitAngle(id: string, a: number) {
    this.angle.set(id, a);
  }

  protected build() {
    const s = this.stage.scene;
    s.background = new THREE.Color(0x020617);
    s.add(new THREE.AmbientLight(0xffffff, 0.35));
    const light = new THREE.PointLight(0xfff7d6, 60, 0, 1.4);
    s.add(light);
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    s.add(this.sun);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.25 }));
    s.add(glow);
    const pos = new Float32Array(1200 * 3);
    for (let i = 0; i < 1200; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 60 - 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    s.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.15 })));
    for (const p of PLANETS) {
      const r = this.orbit(p.order);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 120), new THREE.MeshBasicMaterial({ color: 0x475569 }));
      ring.rotation.x = Math.PI / 2;
      s.add(ring);
      const grp = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(p.radius * 0.55, 28, 20), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.7 }));
      grp.add(ball);
      if (p.id === 'jupiter') {
        for (const y of [-0.15, 0.1, 0.3]) {
          const band = new THREE.Mesh(new THREE.TorusGeometry(p.radius * 0.55 * Math.cos(Math.asin(y / (p.radius * 0.55))), 0.03, 6, 40), new THREE.MeshStandardMaterial({ color: 0xa16207 }));
          band.rotation.x = Math.PI / 2;
          band.position.y = y;
          grp.add(band);
        }
      }
      if (p.id === 'dunya') {
        for (let k = 0; k < 5; k++) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
          const a = k * 1.3;
          c.position.set(Math.cos(a) * 0.25, Math.sin(k) * 0.12, Math.sin(a) * 0.25);
          grp.add(c);
        }
      }
      if (p.rings) {
        const rr = new THREE.Mesh(new THREE.RingGeometry(p.radius * 0.75, p.radius * 1.15, 40), new THREE.MeshBasicMaterial({ color: 0xe7c98a, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
        rr.rotation.x = Math.PI / 2.4;
        grp.add(rr);
      }
      const a0 = p.order * 1.7;
      this.angle.set(p.id, a0);
      grp.position.set(Math.cos(a0) * r, 0, Math.sin(a0) * r);
      s.add(grp);
      this.planets.set(p.id, grp);
    }
    this.stage.camera.position.set(0, 9.5, 10.5);
    this.stage.camera.lookAt(0, 0, 0);
  }

  protected placeHero() {
    this.hero.root.scale.setScalar(0.32);
    this.stage.scene.add(this.hero.root);
    this.hero.root.position.set(0, 1.2, 0);
  }

  private planetPos(id: string) {
    return this.planets.get(id)?.position.clone() ?? new THREE.Vector3();
  }

  showRound(round: AdventureRound) {
    const v = round.visual;
    if (v?.kind !== 'planet') return;
    this.visiting = null;
    const id = v.id;
    this.frozen = id;
    const p = PLANETS.find((x) => x.id === id);
    void (async () => {
      const to = this.planetPos(id);
      to.y += (p?.radius ?? 0.5) * 0.55;
      await this.jumpTo(to, 1, 2.5);
      this.visiting = id;
    })();
    // Camera leans toward the visited planet.
    const target = this.planetPos(id).multiplyScalar(0.35);
    const cam = this.stage.camera;
    const from = cam.position.clone();
    const end = new THREE.Vector3(target.x * 0.6, 8.2, target.z * 0.6 + 9.5);
    void this.tween(1, (k) => {
      cam.position.lerpVectors(from, end, ease(k));
      cam.lookAt(target.x * ease(k), 0, target.z * ease(k));
    });
  }

  async playAnswer(_pick: number, correct: boolean) {
    if (correct) {
      this.hero.setPose('cheer');
      this.particles.burst(this.hero.root.position.clone().add(new THREE.Vector3(0, 0.6, 0)), CONFETTI, 30, 3);
      await this.wait(1);
    } else {
      this.hero.setPose('sad');
      await this.wait(0.9);
    }
    this.hero.setPose('idle');
  }

  async celebrate() {
    this.hero.setPose('cheer');
    this.particles.burst(new THREE.Vector3(0, 2, 0), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number) {
    for (const p of PLANETS) {
      const g = this.planets.get(p.id)!;
      g.rotation.y += dt * 0.6;
      // Slow orbits; the planet being visited waits for the hero.
      if (this.frozen === p.id) continue;
      const a = (this.angle.get(p.id) ?? 0) + dt * (0.12 / p.order);
      this.angle.set(p.id, a);
      const r = this.orbit(p.order);
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    if (this.visiting) {
      const g = this.planets.get(this.visiting)!;
      const p = PLANETS.find((x) => x.id === this.visiting)!;
      this.hero.root.position.set(g.position.x, g.position.y + p.radius * 0.55, g.position.z);
    }
  }
}

const WORLDS: Record<AdventureId, new (c: HTMLCanvasElement, h: HTMLElement, hero: HeroId, costume: CostumeId) => AdventureWorld> = {
  kosu: RunnerWorld,
  kule: TowerWorld,
  ada: IslandWorld,
  labirent: MazeWorld,
  uzay: SpaceWorld,
  pasta: BakeryWorld,
  saat: ClockTowerWorld,
  lgs: RunnerWorld,
  kelime: MazeWorld,
  koordinat: CoordWorld,
  molekul: MoleculeWorld,
  kopru: BridgeWorld,
  harita: TurkeyMapWorld,
  gezegen: PlanetWorld,
};

export function createWorld(id: AdventureId, canvas: HTMLCanvasElement, host: HTMLElement, hero: HeroId, costume: CostumeId = 'yok'): AdventureWorld {
  return new WORLDS[id](canvas, host, hero, costume).init();
}
