// OTOMATIK KOPYA: OdivonSchool/src/app/features/hero-lesson/lesson-world3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { canvasTexture, createCanvas } from '@/features/adv3d/canvas2d';
import type { CellPart, LessonAction, LessonPose, LessonScene, LessonWorldId } from '../../core/hero-lessons';
import type { AdventureRound, CostumeId, HeroId } from '../../games/adventure3d';
import { PLANETS, PROVINCE_POINTS, provinceRegion } from '../../games/explore-games';
import { REGIONS, RegionId } from '../../games/bookworm';
import { Hero3D, Particles, addLights } from '../games/adventure3d/heroes3d';
import { AdventureWorld, BakeryWorld, CONFETTI, ClockTowerWorld, PlanetWorld, TurkeyMapWorld, ease, mapXY, sign } from '../games/adventure3d/worlds3d';
import { LessonFx, cloud, emojiSprite } from './lesson-fx';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Overshoots a little, then settles: things pop in instead of just growing. */
const backOut = (k: number) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
};

/** What the lesson page needs from any lesson world. */
export interface LessonStage {
  pose(p: LessonPose): void;
  showScene(scene: LessonScene): void;
  /** Plays a "do" beat's action. */
  act(action: LessonAction): Promise<void>;
  /** True when a tap lands on the thing a "do" beat acts on. */
  hitsTarget(ev: PointerEvent | MouseEvent): boolean;
  highlight(option: number): Promise<void>;
  react(correct: boolean): Promise<void>;
  showRound(round: AdventureRound): void;
  playAnswer(pick: number, correct: boolean, correctIndex: number): Promise<void>;
  celebrate(): Promise<void>;
  pickOption(ev: PointerEvent | MouseEvent): number | null;
  setHero(id: HeroId): void;
  /** A little squash-and-stretch when the hero starts a new line. */
  nudge(): void;
  dispose(): void;
}

/** A pulsing name tag above whatever the hero is explaining. */
function tag(text: string, h = 0.5, bg = '#fde047'): THREE.Mesh {
  const m = sign(text, h, bg, '#0f172a', 4);
  m.userData['tag'] = true;
  // Always readable, even behind a translucent membrane or a planet.
  (m.material as THREE.Material).depthTest = false;
  m.renderOrder = 10;
  return m;
}

const TABLE_Y = 1.33;
const CAKE_X = 0.6;
const COMPARE_X = [-0.4, 2.4];

/** A cake cut into slices of any size (`shares` sum to 1); the first `filled` slices are strawberry. */
export function slicedCake(shares: number[], filled = 0, radius = 1.3): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 1.25, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  plate.receiveShadow = true;
  g.add(plate);
  const sponge = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.6 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const gap = shares.length > 1 ? 0.035 : 0;
  let a = 0;
  shares.forEach((share, i) => {
    const len = share * Math.PI * 2;
    const a0 = a + gap / 2;
    const span = Math.max(0.01, len - gap);
    a += len;
    const segs = Math.max(4, Math.round(48 * share));
    const slice = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.6, segs, 1, false, a0, span), sponge);
    body.position.y = 0.34;
    body.castShadow = true;
    slice.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, segs, 1, false, a0, span), i < filled ? straw : cream);
    top.position.y = 0.71;
    slice.add(top);
    const mid = a0 + span / 2;
    if (i < filled) {
      const berries = Math.max(1, Math.round(share * 6));
      for (let k = 0; k < berries; k++) {
        const ang = a0 + (span * (k + 0.5)) / berries;
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), berryMat);
        berry.position.set(Math.sin(ang) * radius * 0.65, 0.84, Math.cos(ang) * radius * 0.65);
        slice.add(berry);
      }
    }
    slice.userData['mid'] = mid;
    slice.position.set(Math.sin(mid) * 0.04, 0, Math.cos(mid) * 0.04);
    g.add(slice);
  });
  return g;
}

/**
 * The Kahramanla Ders stage: Odivon Pastanesi with the hero standing on the
 * counter, explaining, cutting cakes and pointing at slices. The practice
 * rounds reuse the bakery game's own rounds.
 */
export class CakeLessonWorld extends BakeryWorld implements LessonStage {
  private sceneKey = '';
  private spinning = true;
  private fx!: LessonFx;
  private bunting: THREE.Mesh[] = [];
  private cupcakes: THREE.Group[] = [];
  private balloons: THREE.Group[] = [];

  protected override build() {
    super.build();
    const s = this.stage.scene;
    this.fx = new LessonFx(s, this.stage.camera, () => this.hero);
    this.fx.leanAmount = 0.2;
    // Party bunting across the wall.
    const colors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x22c55e, 0xa855f7];
    for (let i = 0; i < 17; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 3), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], flatShading: true }));
      const x = -8 + i;
      f.position.set(x, 4.35 - Math.cos((x / 8) * Math.PI * 0.5) * 0.5, -5.6);
      f.rotation.x = Math.PI;
      s.add(f);
      this.bunting.push(f);
    }
    // A shelf of cupcakes that bob along.
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    shelf.position.set(0, 2.7, -5.6);
    s.add(shelf);
    const icing = [0xf9a8d4, 0xfde68a, 0xa5f3fc, 0xc4b5fd, 0xbbf7d0];
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Group();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      cup.position.y = 0.15;
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), new THREE.MeshStandardMaterial({ color: icing[i % icing.length] }));
      top.position.y = 0.36;
      top.scale.y = 0.8;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      cherry.position.y = 0.6;
      c.add(cup, top, cherry);
      c.position.set(-4 + i, 2.76, -5.55);
      s.add(c);
      this.cupcakes.push(c);
    }
    // Two balloons tied to the counter.
    for (const [x, col] of [[-4.9, 0xf43f5e], [3.9, 0x38bdf8]] as [number, number][]) {
      const b = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }));
      ball.scale.y = 1.15;
      ball.position.y = 1.6;
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.6, 4), new THREE.MeshBasicMaterial({ color: 0x475569 }));
      string.position.y = 0.8;
      b.add(ball, string);
      b.position.set(x, TABLE_Y, -1.9);
      s.add(b);
      this.balloons.push(b);
    }
    // Sprinkles drifting down behind the counter.
    this.fx.ambient({ count: 34, min: V(-7, 1.4, -5.2), max: V(7, 6.5, -2.6), colors: [0xf43f5e, 0xfacc15, 0x38bdf8, 0x22c55e, 0xffffff], size: 0.16, mode: 'fall', speed: 0.45, cubes: true });
  }

  protected override placeHero() {
    this.hero.root.position.set(-3.1, TABLE_Y, -1.1);
    this.hero.root.rotation.y = 0.55;
    this.stage.scene.add(this.hero.root);
  }

  pose(p: LessonPose) {
    this.hero.setPose(p);
    this.fx.onPose(p);
  }

  nudge() {
    this.hero.nudge();
  }

  private clear() {
    this.cakes.forEach((c) => this.stage.scene.remove(c));
    this.cakes = [];
    this.pickables = [];
  }

  private place(obj: THREE.Object3D, x: number, grow = true) {
    obj.position.set(x, TABLE_Y, -1);
    this.stage.scene.add(obj);
    this.cakes.push(obj);
    if (grow) {
      obj.scale.setScalar(0.01);
      void this.tween(0.45, (k) => obj.scale.setScalar(Math.max(0.01, ease(k))));
    }
  }

  /** Shows a lesson scene; the same scene twice in a row is left as it is. */
  showScene(scene: LessonScene) {
    const key = JSON.stringify(scene);
    if (key === this.sceneKey) return;
    this.sceneKey = key;
    this.clear();
    this.spinning = scene.kind !== 'compare';
    this.fx.setSubject(scene.kind === 'cake' ? V(CAKE_X, TABLE_Y + 0.7, -1) : scene.kind === 'compare' ? V(1, TABLE_Y + 0.6, -1) : null);
    if (scene.kind === 'cake') {
      this.place(slicedCake(scene.shares, scene.filled ?? 0), CAKE_X);
    } else if (scene.kind === 'compare') {
      [scene.left, scene.right].forEach((side, i) => {
        const c = slicedCake(side.shares, side.filled, 1.05);
        // Turn the strawberry slice toward the camera so both are easy to compare.
        const mid = (c.children[1]?.userData['mid'] as number) ?? 0;
        c.rotation.y = -mid;
        c.userData['option'] = i;
        this.place(c, COMPARE_X[i]);
        this.pickables.push(c);
        const label = sign(side.label, 0.5, '#ffffff', '#0f172a', 1.6);
        label.position.set(COMPARE_X[i], TABLE_Y + 0.3, 0.45);
        label.userData['label'] = true;
        this.stage.scene.add(label);
        this.cakes.push(label);
      });
    }
  }

  async act(a: LessonAction) {
    if (a.kind === 'cut') await this.cut(a.parts, a.filled ?? 0);
  }

  /** True when the pointer is on a cake (the "cut" beats accept a tap on the cake). */
  hitsTarget(ev: PointerEvent | MouseEvent): boolean {
    return !!this.stage.pick(ev, this.cakes.filter((c) => !c.userData['label']));
  }

  /** Knife comes down along each cut line, then the cake opens into equal slices. */
  async cut(parts: number, filled = 0) {
    const old = this.cakes.find((c) => !c.userData['label']);
    if (!old) return;
    this.spinning = false;
    const knife = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 2.9), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 }));
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.7), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    handle.position.set(0, 0.12, 1.75);
    knife.add(blade, handle);
    old.add(knife);
    this.pose('point');
    // Cut lines run through the centre: parts/2 lines (an odd count still needs ceil).
    const lines = Math.max(1, Math.ceil(parts / 2));
    for (let i = 0; i < lines; i++) {
      knife.rotation.y = (i * Math.PI) / lines;
      await this.tween(0.25, (k) => (knife.position.y = 2.2 - ease(k) * 0.3));
      await this.tween(0.3, (k) => (knife.position.y = 1.9 - k * k * 1.5));
      // Chop! A little camera bump and crumbs.
      this.fx.shake(0.1, 0.25);
      this.fx.sparkle(V(CAKE_X, TABLE_Y + 0.8, -1), [0xfde68a, 0xffffff, 0xf9a8d4], 8, 2.2, 0.28);
      this.hero.nudge(0.6);
      await this.tween(0.25, (k) => (knife.position.y = 0.4 + ease(k) * 1.8));
    }
    old.remove(knife);
    const rot = old.rotation.y;
    this.clear();
    const fresh = slicedCake(Array(parts).fill(1 / parts), filled);
    fresh.rotation.y = rot;
    this.place(fresh, CAKE_X, false);
    this.sceneKey = JSON.stringify({ kind: 'cake', shares: Array(parts).fill(1 / parts), filled });
    // Slices open out so the equal parts are easy to see, then settle.
    await this.tween(0.8, (k) => {
      const d = 0.04 + Math.sin(k * Math.PI) * 0.35;
      for (const s of fresh.children) {
        const mid = s.userData['mid'];
        if (typeof mid === 'number') s.position.set(Math.sin(mid) * d, 0, Math.cos(mid) * d);
      }
    });
    this.particles.burst(new THREE.Vector3(CAKE_X, TABLE_Y + 1.1, -1), CONFETTI, 18, 3.5);
    this.fx.kick(0.7);
    // The slices hop one after another, like they are counting themselves.
    const slices = fresh.children.filter((c) => typeof c.userData['mid'] === 'number');
    await this.tween(0.45 + slices.length * 0.16, (k) => {
      const T = k * (0.45 + slices.length * 0.16);
      slices.forEach((sl, i) => {
        const p = Math.min(1, Math.max(0, (T - i * 0.16) / 0.45));
        sl.position.y = Math.sin(p * Math.PI) * 0.55;
        sl.rotation.y = Math.sin(p * Math.PI) * 0.25;
        if (p > 0.98 && !sl.userData['popped']) {
          sl.userData['popped'] = true;
          const mid = sl.userData['mid'] as number;
          this.fx.sparkle(V(CAKE_X + Math.sin(mid + fresh.rotation.y) * 0.7, TABLE_Y + 1, -1 + Math.cos(mid + fresh.rotation.y) * 0.7), undefined, 5, 1.6, 0.3);
        }
      });
    });
    this.spinning = true;
    this.pose('talk');
  }

  /** Bounces one of the compared cakes (the answer, after a second wrong try). */
  async highlight(option: number) {
    const c = this.pickables.find((p) => p.userData['option'] === option);
    if (!c) return;
    this.pose('point');
    this.fx.sparkle(c.position.clone().add(V(0, 1, 0)), undefined, 14, 2.5, 0.35);
    await this.tween(0.9, (k) => (c.position.y = TABLE_Y + Math.abs(Math.sin(k * Math.PI * 3)) * 0.35));
  }

  async react(correct: boolean) {
    await reactWith((p) => this.pose(p), this.fx, this.particles, (s) => this.wait(s), correct, new THREE.Vector3(CAKE_X, TABLE_Y + 1.4, -1));
  }

  /** Practice rounds: the bakery game's own round, moved clear of the hero. */
  override showRound(round: AdventureRound) {
    this.sceneKey = '';
    this.spinning = true;
    super.showRound(round);
    for (const c of this.cakes) c.position.x += 1;
    this.hero.setPose('idle');
    this.fx.relax();
    this.fx.setSubject(null);
  }

  private narrow: boolean | null = null;

  protected override tick(dt: number, t = 0) {
    if (this.spinning) super.tick(dt);
    // Phones: step back so the hero and the cakes both fit the tall view.
    const narrow = this.stage.camera.aspect < 0.9;
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      if (narrow) this.fx.setRest(V(-0.4, 6.6, 10.8), V(-0.4, 1.1, -1));
      else this.fx.setRest(V(0, 4.6, 6.2), V(0, 1.3, -1));
    }
    this.bunting.forEach((f, i) => (f.rotation.z = Math.sin(t * 2.2 + i * 0.7) * 0.18));
    this.cupcakes.forEach((c, i) => {
      const hop = Math.max(0, Math.sin(t * 3 - i * 0.6));
      c.position.y = 2.76 + hop * hop * 0.18;
      c.rotation.z = Math.sin(t * 3 - i * 0.6) * 0.08;
    });
    this.balloons.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.12;
      b.rotation.x = Math.cos(t * 1.1 + i) * 0.08;
    });
    this.fx.update(dt, t);
  }
}

/** Cheer with confetti and stars or look sad, then settle into talking / thinking. */
async function reactWith(pose: (p: LessonPose) => void, fx: LessonFx, particles: Particles, wait: (s: number) => Promise<void>, correct: boolean, at: THREE.Vector3) {
  pose(correct ? 'cheer' : 'sad');
  if (correct) {
    particles.burst(at, CONFETTI, 26, 5);
    fx.sparkle(at, undefined, 22, 4, 0.45);
  }
  await wait(0.9);
  pose(correct ? 'talk' : 'think');
}

// ------------------------------------------------------------------ Saat

/** Saat Kulesi for the clock lesson: set the time, light up a hand, turn the minute hand a full round. */
export class ClockLessonWorld extends ClockTowerWorld implements LessonStage {
  private label: THREE.Mesh | null = null;
  private focus: 'akrep' | 'yelkovan' | null = null;
  private now = { hour: 12, minute: 0 };
  private fx!: LessonFx;
  private gears: THREE.Group[] = [];
  private gearSpeed = 1;
  private clouds: THREE.Group[] = [];
  private sun!: THREE.Mesh;
  private sunAngle = 0;
  private cuckoo = new THREE.Group();
  private cuckooDoor!: THREE.Mesh;

  protected override build() {
    super.build();
    const s = this.stage.scene;
    this.fx = new LessonFx(s, this.stage.camera, () => this.hero);
    this.fx.leanAmount = 0.22;
    this.fx.setRest(V(0, 4.4, 8.8), V(0, 5.1, -3));
    // Gears turning on the tower, faster while the hands move.
    const gearMat = [new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.5, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.35 })];
    ([[-0.95, 3.35, 0.42], [0.98, 3.6, 0.34], [1.02, 2.78, 0.24]] as [number, number, number][]).forEach(([x, y, r], i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 20), gearMat[i % 2]));
      const teeth = Math.round(r * 22);
      for (let k = 0; k < teeth; k++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.14), gearMat[i % 2]);
        const a = (k / teeth) * Math.PI * 2;
        tooth.position.set(Math.cos(a) * (r + 0.05), 0, Math.sin(a) * (r + 0.05));
        tooth.rotation.y = -a;
        g.add(tooth);
      }
      g.rotation.x = Math.PI / 2;
      g.position.set(x, y, -2.44);
      g.userData['dir'] = i % 2 ? -1 : 1;
      g.userData['r'] = r;
      s.add(g);
      this.gears.push(g);
    });
    // The cuckoo's little window, above the gears.
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.1), new THREE.MeshStandardMaterial({ color: 0x7c2d12 }));
    frame.position.set(0, 3.95, -2.46);
    this.cuckooDoor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.06), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
    this.cuckooDoor.geometry.translate(0.25, 0, 0);
    this.cuckooDoor.position.set(-0.25, 3.95, -2.38);
    s.add(frame, this.cuckooDoor);
    const bird = emojiSprite('🐦', 0.75);
    this.cuckoo.add(bird);
    this.cuckoo.position.set(0, 3.95, -2.6);
    this.cuckoo.visible = false;
    s.add(this.cuckoo);
    // A sun that travels across the sky with the hour hand, and lazy clouds.
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.35 }));
    this.sun.add(halo);
    s.add(this.sun);
    for (let i = 0; i < 5; i++) {
      const c = cloud(0.9 + (i % 3) * 0.35);
      c.position.set(-14 + i * 6.5, 9 + (i % 2) * 1.6, -9 - (i % 3) * 2);
      c.userData['speed'] = 0.35 + (i % 3) * 0.15;
      s.add(c);
      this.clouds.push(c);
    }
    this.fx.ambient({ count: 18, min: V(-7, 0.5, -3), max: V(7, 8, 2), colors: [0xffffff, 0xfef9c3], size: 0.22, mode: 'rise', speed: 0.25 });
  }

  /** Guguk! The bird pops out of its window and calls the hour. */
  private async callCuckoo(times: number) {
    this.cuckoo.visible = true;
    const note = tag('GUGUK!', 0.42, '#ffffff');
    note.position.set(0.9, 4.6, -2.2);
    note.scale.setScalar(0.01);
    this.stage.scene.add(note);
    await this.tween(0.25, (k) => (this.cuckooDoor.rotation.y = -ease(k) * 1.9));
    await this.tween(0.3, (k) => {
      this.cuckoo.position.z = -2.6 + backOut(k) * 0.85;
      note.scale.setScalar(Math.max(0.01, backOut(k)));
    });
    for (let i = 0; i < Math.min(3, times); i++) {
      this.fx.sparkle(V(0, 4.2, -1.6), [0xfde047, 0xffffff], 6, 1.8, 0.28);
      await this.tween(0.35, (k) => (this.cuckoo.position.y = 3.95 + Math.sin(k * Math.PI) * 0.2));
    }
    await this.tween(0.3, (k) => {
      this.cuckoo.position.z = -1.75 - ease(k) * 0.85;
      note.scale.setScalar(Math.max(0.01, 1 - k));
    });
    this.stage.scene.remove(note);
    this.cuckoo.visible = false;
    await this.tween(0.2, (k) => (this.cuckooDoor.rotation.y = -1.9 * (1 - k)));
  }

  protected override placeHero() {
    // A stone pedestal beside the tower so the hero stands at clock height, clear of the speech bubble.
    const stone = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 });
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.6), stone);
    ped.position.set(-3.4, 1.3, -1.6);
    ped.castShadow = ped.receiveShadow = true;
    this.stage.scene.add(ped);
    this.hero.root.position.set(-3.4, 2.6, -1.4);
    this.hero.root.rotation.y = 0.5;
    this.stage.scene.add(this.hero.root);
  }

  pose(p: LessonPose) {
    this.hero.setPose(p);
    this.fx.onPose(p);
  }

  nudge() {
    this.hero.nudge();
  }

  private setLabel(text: string | null, x = 0, y = 0) {
    if (this.label) this.stage.scene.remove(this.label);
    this.label = null;
    if (!text) return;
    this.label = tag(text, 0.5);
    this.label.position.set(x, y, -2.3);
    this.stage.scene.add(this.label);
  }

  /** Sweeps the hands forward to a time (like a new round). */
  private setTime(hour: number, minute: number, dur = 0.9) {
    this.now = { hour, minute };
    const h = (hour % 12) + minute / 60;
    const fromH = this.target.h;
    const fromM = this.target.m;
    let toM = (minute / 60) * Math.PI * 2;
    let toH = (h / 12) * Math.PI * 2;
    while (toM < fromM - 1e-6) toM += Math.PI * 2;
    while (toH < fromH - 1e-6) toH += Math.PI * 2;
    this.target = { h: toH, m: toM };
    this.gearSpeed = 8;
    void this.wait(dur).then(() => (this.gearSpeed = 1));
    return this.tween(dur, (k) => {
      this.minuteHand.rotation.z = -(fromM + (toM - fromM) * ease(k));
      this.hourHand.rotation.z = -(fromH + (toH - fromH) * ease(k));
    });
  }

  showScene(scene: LessonScene) {
    if (scene.kind !== 'clock') return;
    if (scene.hour !== this.now.hour || scene.minute !== this.now.minute) void this.setTime(scene.hour, scene.minute);
    this.focus = scene.focus ?? null;
    this.fx.setSubject(V(0, 6, -2.4));
    if (this.focus === 'akrep') this.setLabel('AKREP · kısa ok', -2.3, 7.6);
    else if (this.focus === 'yelkovan') this.setLabel('YELKOVAN · uzun ok', 2.3, 7.6);
    else this.setLabel(null);
  }

  async act(a: LessonAction) {
    if (a.kind !== 'turn') return;
    this.setLabel(null);
    this.focus = 'yelkovan';
    this.pose('point');
    const total = this.now.hour * 60 + this.now.minute + a.minutes;
    await this.setTime(Math.floor(total / 60) % 12 || 12, total % 60, 2.6);
    this.focus = null;
    this.particles.burst(new THREE.Vector3(0, 6, -2), CONFETTI, 20, 3.5);
    this.fx.kick(0.6);
    if (total % 60 === 0) await this.callCuckoo(3);
    this.pose('talk');
  }

  hitsTarget(): boolean {
    return true;
  }

  async highlight() {
    this.pose('point');
    await this.wait(0.6);
  }

  async react(correct: boolean) {
    await reactWith((p) => this.pose(p), this.fx, this.particles, (s) => this.wait(s), correct, new THREE.Vector3(0, 6, -2));
  }

  override showRound(round: AdventureRound) {
    this.setLabel(null);
    this.focus = null;
    this.fx.relax();
    this.gearSpeed = 6;
    this.after(0.9, () => (this.gearSpeed = 1));
    super.showRound(round);
    if (round.visual?.kind === 'clock') this.now = { hour: round.visual.time.hour, minute: round.visual.time.minute };
  }

  protected override tick(dt: number, t: number) {
    super.tick(dt, t);
    const pulse = 1 + Math.sin(t * 6) * 0.12;
    this.hourHand.scale.setScalar(this.focus === 'akrep' ? pulse * 1.15 : 1);
    this.minuteHand.scale.setScalar(this.focus === 'yelkovan' ? pulse * 1.08 : 1);
    if (this.label) this.label.position.y += Math.sin(t * 3) * 0.002;
    for (const g of this.gears) g.rotation.y += (dt * this.gearSpeed * 0.6 * g.userData['dir']) / g.userData['r'];
    for (const c of this.clouds) {
      c.position.x += dt * c.userData['speed'];
      if (c.position.x > 16) c.position.x = -16;
    }
    // The sun follows the hour hand: morning on the left, noon high, evening on the right.
    const want = ((this.now.hour % 12) + this.now.minute / 60) / 12;
    this.sunAngle += (want - this.sunAngle) * Math.min(1, dt * 1.5);
    const a = Math.PI * (0.92 - this.sunAngle * 0.84);
    this.sun.position.set(Math.cos(a) * 11, 5 + Math.sin(a) * 6.5, -12);
    this.sun.rotation.z = t * 0.3;
    this.fx.update(dt, t);
  }
}

// ------------------------------------------------------------------ Harita

const REGION_COLORS: Record<RegionId, string> = {
  marmara: '#a78bfa',
  ege: '#38bdf8',
  akdeniz: '#fb923c',
  icanadolu: '#facc15',
  karadeniz: '#22c55e',
  doguanadolu: '#f472b6',
  guneydogu: '#ef4444',
};

/** What each region is known for (a picture for the youngest). */
const REGION_ICONS: Record<RegionId, string> = {
  marmara: '🌉',
  ege: '🫒',
  akdeniz: '🍊',
  icanadolu: '🌾',
  karadeniz: '🍵',
  doguanadolu: '🏔️',
  guneydogu: '🌶️',
};

/** Centre of a region from the iller on the map. */
function regionCentre(id: RegionId): THREE.Vector3 {
  const pts = Object.entries(PROVINCE_POINTS).filter(([n]) => provinceRegion(n) === id).map(([, ll]) => mapXY(ll));
  const c = pts.reduce((a, p) => a.add(p), new THREE.Vector2()).multiplyScalar(1 / Math.max(1, pts.length));
  return new THREE.Vector3(c.x, 0.5, -c.y);
}

/** Türkiye map for the regions lesson: region labels, lit iller, the hero planting flags. */
export class MapLessonWorld extends TurkeyMapWorld implements LessonStage {
  private regionObjs = new Map<RegionId, THREE.Group>();
  private shown = new Set<RegionId>();
  private fx!: LessonFx;
  private clouds: THREE.Group[] = [];
  private boats: THREE.Group[] = [];

  protected override build() {
    super.build();
    const s = this.stage.scene;
    this.fx = new LessonFx(s, this.stage.camera, () => this.hero);
    this.fx.leanAmount = 0.25;
    this.fx.setRest(V(0, 9.5, 6.2), V(0, 0, -0.4));
    // Clouds drift over the country and little boats rock on the seas.
    for (let i = 0; i < 5; i++) {
      const c = cloud(0.5 + (i % 3) * 0.15, 0xffffff, 0.85);
      c.position.set(-10 + i * 4.6, 3 + (i % 2) * 0.6, -3.5 + (i % 3) * 2.6);
      c.userData['speed'] = 0.3 + (i % 3) * 0.12;
      s.add(c);
      this.clouds.push(c);
    }
    const seaSpots: [number, number][] = [[33, 42.3], [37.5, 41.9], [30.5, 35.6], [35.2, 35.7], [25.9, 39.4]];
    seaSpots.forEach((ll, i) => {
      const b = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: 0x92400e }));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xfde047, flatShading: true }));
      sail.position.y = 0.28;
      b.add(hull, sail);
      const p = mapXY(ll);
      b.position.set(p.x, 0.1, -p.y);
      b.userData['base'] = b.position.clone();
      s.add(b);
      this.boats.push(b);
    });
    this.fx.ambient({ count: 22, min: V(-7, 0.6, -4), max: V(7, 3.2, 3), colors: [0xffffff, 0xfef9c3, 0xbbf7d0], size: 0.18, mode: 'twinkle', speed: 0.5 });
    for (const r of REGIONS) {
      const g = new THREE.Group();
      const centre = regionCentre(r.id);
      const label = sign(r.name, 0.5, REGION_COLORS[r.id], '#0f172a', 3.2);
      label.position.set(centre.x, 1.1, centre.z);
      label.rotation.x = -0.6;
      g.add(label);
      // What the region is famous for floats above its name.
      const icon = emojiSprite(REGION_ICONS[r.id], 0.85);
      icon.position.set(centre.x, 1.95, centre.z);
      icon.userData['icon'] = true;
      g.add(icon);
      for (const [name, ll] of Object.entries(PROVINCE_POINTS)) {
        if (provinceRegion(name) !== r.id) continue;
        const p = mapXY(ll);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), new THREE.MeshStandardMaterial({ color: REGION_COLORS[r.id] }));
        pin.position.set(p.x, 0.5, -p.y);
        g.add(pin);
      }
      g.visible = false;
      this.stage.scene.add(g);
      this.regionObjs.set(r.id, g);
    }
  }

  pose(p: LessonPose) {
    this.hero.setPose(p);
    this.fx.onPose(p);
  }

  nudge() {
    this.hero.nudge();
  }

  private show(ids: RegionId[]) {
    this.shown = new Set(ids);
    for (const [id, g] of this.regionObjs) g.visible = this.shown.has(id);
  }

  showScene(scene: LessonScene) {
    if (scene.kind !== 'map') return;
    if (scene.regions) this.show(REGIONS.map((r) => r.id));
    else if (scene.region) this.show([scene.region]);
    else this.show([]);
    const ll = scene.province ? PROVINCE_POINTS[scene.province] : null;
    const pp = ll ? mapXY(ll) : null;
    this.fx.setSubject(pp ? V(pp.x, 0.5, -pp.y) : scene.region ? regionCentre(scene.region) : null);
    if (scene.region) {
      const g = this.regionObjs.get(scene.region)!;
      g.scale.setScalar(0.01);
      void this.tween(0.5, (k) => g.scale.setScalar(Math.max(0.01, backOut(k))));
      this.fx.sparkle(regionCentre(scene.region).add(V(0, 1, 0)), [new THREE.Color(REGION_COLORS[scene.region]).getHex(), 0xffffff], 16, 2.5, 0.35);
    }
    if (scene.province) {
      super.showRound({ prompt: '', options: [], correct: 0, explanation: '', visual: { kind: 'province', name: scene.province } });
    } else {
      this.flag.visible = false;
      const to = scene.region ? regionCentre(scene.region).add(new THREE.Vector3(-0.6, -0.05, 0.4)) : new THREE.Vector3(0, 0.45, 0);
      if (this.hero.root.position.distanceTo(to) > 0.1) void this.jumpTo(to, 0.8, 2);
    }
  }

  async act(a: LessonAction) {
    if (a.kind !== 'regions') return;
    this.show([]);
    this.pose('point');
    // The hero hops from region to region and each one pops up under their feet.
    for (const r of REGIONS) {
      const g = this.regionObjs.get(r.id)!;
      const c = regionCentre(r.id);
      await this.jumpTo(c.clone().add(V(-0.5, -0.05, 0.45)), 0.42, 1.3);
      g.visible = true;
      this.shown.add(r.id);
      g.scale.setScalar(0.01);
      this.fx.sparkle(c.clone().add(V(0, 0.9, 0)), [new THREE.Color(REGION_COLORS[r.id]).getHex(), 0xffffff, 0xfde047], 12, 2.4, 0.32);
      this.hero.nudge(0.7);
      await this.tween(0.3, (k) => g.scale.setScalar(Math.max(0.01, backOut(k))));
    }
    this.particles.burst(new THREE.Vector3(0, 2, 0), CONFETTI, 30, 5);
    this.fx.kick(0.7);
    void this.jumpTo(V(0, 0.45, 0), 0.8, 2);
    this.pose('cheer');
    await this.wait(0.9);
    this.pose('talk');
  }

  hitsTarget(): boolean {
    return true;
  }

  async highlight() {
    this.pose('point');
    await this.wait(0.6);
  }

  async react(correct: boolean) {
    await reactWith((p) => this.pose(p), this.fx, this.particles, (s) => this.wait(s), correct, this.hero.root.position.clone().add(new THREE.Vector3(0, 1, 0)));
  }

  override showRound(round: AdventureRound) {
    this.show([]); // the labels would give the answer away
    this.fx.relax();
    super.showRound(round);
  }

  protected override tick(dt: number, t: number) {
    super.tick(dt, t);
    let n = 0;
    for (const id of this.shown) {
      const g = this.regionObjs.get(id)!;
      n++;
      g.children.forEach((c, i) => {
        if (c.userData['icon']) {
          c.position.y = 1.95 + Math.abs(Math.sin(t * 2.6 + n)) * 0.25;
          (c as THREE.Sprite).material.rotation = Math.sin(t * 2 + n) * 0.15;
        } else if (i > 0 && this.shown.size === 1) c.scale.setScalar(1 + Math.sin(t * 5) * 0.25);
      });
    }
    for (const c of this.clouds) {
      c.position.x += dt * c.userData['speed'];
      if (c.position.x > 10) c.position.x = -10;
    }
    this.boats.forEach((b, i) => {
      const base = b.userData['base'] as THREE.Vector3;
      b.position.set(base.x + Math.sin(t * 0.4 + i) * 0.4, base.y + Math.sin(t * 2 + i) * 0.04, base.z);
      b.rotation.z = Math.sin(t * 2.2 + i) * 0.15;
      b.rotation.y = Math.cos(t * 0.4 + i) > 0 ? 0 : Math.PI;
    });
    this.fx.update(dt, t);
  }
}

// ------------------------------------------------------------------ Gezegenler

/** Güneş sistemi for the lesson: visit a planet or the Sun, speed the orbits up. */
export class PlanetLessonWorld extends PlanetWorld implements LessonStage {
  private speed = 1;
  private label: THREE.Mesh | null = null;
  private home = new THREE.Vector3(0, 1.2, 0);
  private fx!: LessonFx;
  private corona: THREE.Sprite[] = [];
  private comet = new THREE.Group();
  private cometT = 3;
  private cometFrom = new THREE.Vector3();
  private cometTo = new THREE.Vector3();
  private lastHero = new THREE.Vector3();
  private trailT = 0;

  protected override build() {
    super.build();
    const s = this.stage.scene;
    this.fx = new LessonFx(s, this.stage.camera, () => this.hero);
    this.fx.useCamera = false; // this world flies its own camera
    // A breathing corona of soft light around the Sun.
    const glowTex = (() => {
      const c = createCanvas();
      c.width = c.height = 128;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,240,150,1)');
      g.addColorStop(0.4, 'rgba(255,170,40,0.55)');
      g.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return canvasTexture(c);
    })();
    for (let i = 0; i < 2; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(4.2 + i * 1.6);
      sp.renderOrder = -1; // under the Sun's own glow shell, so no dark ring
      s.add(sp);
      this.corona.push(sp);
    }
    // A comet that streaks past now and then.
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    this.comet.add(head);
    this.comet.visible = false;
    s.add(this.comet);
    this.fx.ambient({ count: 40, min: V(-16, -3, -14), max: V(16, 4, 6), colors: [0xffffff, 0xbae6fd, 0xfde68a], size: 0.35, mode: 'twinkle', speed: 0.6 });
  }

  pose(p: LessonPose) {
    this.hero.setPose(p);
    this.fx.onPose(p);
  }

  nudge() {
    this.hero.nudge();
  }

  private follow: { obj: THREE.Object3D; y: number } | null = null;

  private setLabel(text: string | null, follow?: THREE.Object3D, y = 1) {
    this.label?.parent?.remove(this.label);
    this.label = null;
    this.follow = null;
    if (!text) return;
    this.label = tag(text, 0.6, '#ffffff');
    this.label.position.set(0, y, 0);
    if (follow) this.follow = { obj: follow, y };
    this.stage.scene.add(this.label);
  }

  /** Slides a planet along its orbit to the far side, so it shows above the speech bubble. */
  private bringToBack(id: string) {
    const p = PLANETS.find((x) => x.id === id);
    const g = this.planets.get(id);
    if (!p || !g) return Promise.resolve();
    this.frozen = id;
    const r = 1.6 + p.order * 0.95;
    const from = Math.atan2(g.position.z, g.position.x);
    let to = -Math.PI / 2 - 0.35;
    while (to < from) to += Math.PI * 2;
    if (to - from > Math.PI * 1.2) to -= Math.PI * 2;
    return this.tween(0.7, (k) => {
      const a = from + (to - from) * ease(k);
      this.orbitAngle(id, a);
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    });
  }

  private camTo(pos: THREE.Vector3, look: THREE.Vector3, dur = 1) {
    const cam = this.stage.camera;
    const from = cam.position.clone();
    const dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    const lookFrom = cam.position.clone().add(dir.multiplyScalar(10));
    return this.tween(dur, (k) => {
      cam.position.lerpVectors(from, pos, ease(k));
      cam.lookAt(new THREE.Vector3().lerpVectors(lookFrom, look, ease(k)));
    });
  }

  showScene(scene: LessonScene) {
    if (scene.kind !== 'planets') return;
    const focus = scene.focus;
    if (focus && focus !== 'gunes') {
      const p = PLANETS.find((x) => x.id === focus);
      this.setLabel(p?.name ?? null, this.planets.get(focus), (p?.radius ?? 0.5) * 0.55 + 1.1);
      this.visiting = null;
      void this.camTo(new THREE.Vector3(0, 10.5, 12.5), new THREE.Vector3(0, 0, -1.6));
      void this.bringToBack(focus).then(async () => {
        const g = this.planets.get(focus);
        if (!g || this.frozen !== focus) return;
        await this.jumpTo(g.position.clone().add(new THREE.Vector3(0, (p?.radius ?? 0.5) * 0.55, 0)), 0.9, 2.5);
        if (this.frozen === focus) this.visiting = focus;
      });
      return;
    }
    this.visiting = null;
    this.frozen = null;
    if (this.hero.root.position.distanceTo(this.home) > 0.1) void this.jumpTo(this.home, 0.9, 2);
    if (focus === 'gunes') {
      this.fx.sparkle(V(0, 0.5, 0), [0xfde047, 0xfb923c, 0xffffff], 26, 4, 0.5, 0);
      this.setLabel('GÜNEŞ · bir yıldız', undefined, 2.4);
      void this.camTo(new THREE.Vector3(0, 3.2, 6), new THREE.Vector3(0, 0.6, 0));
    } else {
      this.setLabel(null);
      void this.camTo(new THREE.Vector3(0, 9.5, 10.5), new THREE.Vector3(0, 0, 0));
    }
  }

  async act(a: LessonAction) {
    if (a.kind !== 'orbit') return;
    this.setLabel(null);
    this.visiting = null;
    this.frozen = null;
    this.pose('cheer');
    void this.camTo(new THREE.Vector3(0, 12, 9), new THREE.Vector3(0, 0, 0));
    await this.tween(4, (k) => (this.speed = 1 + Math.sin(k * Math.PI) * 60));
    this.speed = 1;
    this.fx.sparkle(this.hero.root.position.clone().add(V(0, 0.5, 0)), undefined, 18, 3, 0.4);
    this.pose('talk');
  }

  hitsTarget(): boolean {
    return true;
  }

  async highlight() {
    this.pose('point');
    await this.wait(0.6);
  }

  async react(correct: boolean) {
    await reactWith((p) => this.pose(p), this.fx, this.particles, (s) => this.wait(s), correct, this.hero.root.position.clone().add(new THREE.Vector3(0, 0.6, 0)));
  }

  override showRound(round: AdventureRound) {
    this.setLabel(null); // the name tag would give the answer away
    super.showRound(round);
  }

  protected override tick(dt: number, t = 0) {
    super.tick(dt * this.speed);
    this.corona.forEach((c, i) => {
      c.scale.setScalar((4.2 + i * 1.6) * (1 + Math.sin(t * (2 - i * 0.7)) * 0.08));
      c.material.rotation = t * (i ? -0.1 : 0.15);
    });
    // Comet: every few seconds, a new streak across the sky.
    this.cometT -= dt;
    if (this.cometT <= 0) {
      this.cometT = 7 + Math.random() * 5;
      const side = Math.random() < 0.5 ? -1 : 1;
      this.cometFrom.set(-14 * side, 2 + Math.random() * 2, -10 + Math.random() * 4);
      this.cometTo.set(14 * side, -1 + Math.random() * 2, -6 + Math.random() * 4);
      this.comet.visible = true;
      this.comet.userData['k'] = 0;
    }
    if (this.comet.visible) {
      const k = (this.comet.userData['k'] = (this.comet.userData['k'] as number) + dt / 2.6);
      this.comet.position.lerpVectors(this.cometFrom, this.cometTo, k);
      this.fx.trail(this.comet.position, 0xbae6fd, 0.45, 0.8);
      if (k >= 1) this.comet.visible = false;
    }
    // Trails: the hero flying between planets, the planets racing when the orbits speed up.
    this.trailT -= dt;
    if (this.trailT <= 0) {
      this.trailT = 0.03;
      const hp = this.hero.root.position;
      if (hp.distanceTo(this.lastHero) > 0.04) this.fx.trail(hp.clone().add(V(0, 0.2, 0)), 0x67e8f9, 0.3, 0.6);
      this.lastHero.copy(hp);
      if (this.speed > 4) for (const p of PLANETS) this.fx.trail(this.planets.get(p.id)!.position, p.color, 0.35, 0.5);
    }
    this.fx.update(dt, t);
    if (this.label) {
      if (this.follow) this.label.position.copy(this.follow.obj.position).add(new THREE.Vector3(0, this.follow.y, 0));
      this.label.quaternion.copy(this.stage.camera.quaternion);
    }
  }
}

// ------------------------------------------------------------------ Hücre

const CELL_R = 2.6;
const CELL_LABELS: Record<CellPart, string> = {
  zar: 'HÜCRE ZARI',
  sitoplazma: 'SİTOPLAZMA',
  cekirdek: 'ÇEKİRDEK',
  mitokondri: 'MİTOKONDRİ',
  ribozom: 'RİBOZOM',
};

/** A big animal cell the (shrunk) hero stands beside; the membrane opens to show the organelles. */
export class CellLessonWorld extends AdventureWorld implements LessonStage {
  private cell = new THREE.Group();
  private membrane!: THREE.Mesh;
  private shell!: THREE.Mesh;
  private parts = new Map<CellPart, THREE.Object3D[]>();
  private label: THREE.Mesh | null = null;
  private focus: CellPart | null = null;
  private open = false;
  private fx!: LessonFx;
  private riboBase: THREE.Vector3[] = [];
  private sparkT = 0;

  protected build() {
    const s = this.stage.scene;
    this.fx = new LessonFx(s, this.stage.camera, () => this.hero);
    this.fx.leanAmount = 0.2;
    s.background = new THREE.Color(0xecfeff);
    addLights(s, 10);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0xccfbf1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.8;
    floor.receiveShadow = true;
    s.add(floor);
    this.cell.position.set(0.8, 0.2, -1);
    s.add(this.cell);
    // Sitoplazma: a soft inner volume.
    const cyto = new THREE.Mesh(new THREE.SphereGeometry(CELL_R * 0.97, 40, 28), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3, depthWrite: false }));
    this.cell.add(cyto);
    // Zar: a thin translucent skin, plus an opaque shell that fades away when the cell opens.
    this.membrane = new THREE.Mesh(new THREE.SphereGeometry(CELL_R, 48, 32), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(CELL_R * 1.01, 48, 32), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6, transparent: true, opacity: 1 }));
    this.cell.add(this.membrane, this.shell);
    // Çekirdek with a çekirdekçik.
    const nucleus = new THREE.Group();
    nucleus.add(new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 24), new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.4, transparent: true, opacity: 0.85 })));
    nucleus.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0x4c1d95 })));
    nucleus.position.set(-0.2, 0.1, 0);
    this.cell.add(nucleus);
    // Mitokondriler: orange beans with a darker inner fold.
    const mitos: THREE.Object3D[] = [];
    const mitoAt: [number, number, number, number][] = [[1.4, 0.6, 0.6, 0.4], [-1.3, -0.8, 0.9, -0.6], [0.9, -1.2, -0.5, 1.2], [-0.6, 1.4, 0.8, 0.9]];
    for (const [x, y, z, rot] of mitoAt) {
      const m = new THREE.Group();
      const bean = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 6, 14), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
      bean.rotation.z = Math.PI / 2;
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 20), new THREE.MeshStandardMaterial({ color: 0x9a3412 }));
      fold.position.z = 0.15;
      m.add(bean, fold);
      m.position.set(x, y, z);
      m.rotation.set(rot, rot * 0.5, rot);
      this.cell.add(m);
      mitos.push(m);
    }
    // Ribozomlar: tiny dots scattered in the sitoplazma.
    const ribos: THREE.Object3D[] = [];
    const riboMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996;
      const y = 1 - (i / 39) * 2;
      const r = Math.sqrt(1 - y * y);
      const d = 1.35 + (i % 3) * 0.3;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), riboMat);
      dot.position.set(Math.cos(a) * r * d, y * d * 0.9, Math.sin(a) * r * d);
      this.cell.add(dot);
      ribos.push(dot);
      this.riboBase.push(dot.position.clone());
    }
    // Bubbles rising in the lab water.
    this.fx.ambient({ count: 30, min: V(-8, -2.6, -5), max: V(8, 5, 2), colors: [0xffffff, 0xa5f3fc, 0xf9a8d4], size: 0.28, mode: 'rise', speed: 0.45 });
    this.parts.set('zar', [this.membrane]);
    this.parts.set('sitoplazma', [cyto]);
    this.parts.set('cekirdek', [nucleus]);
    this.parts.set('mitokondri', mitos);
    this.parts.set('ribozom', ribos);
    this.fx.setRest(V(-0.6, 2.2, 9.5), V(-0.4, -0.2, -1));
  }

  protected placeHero() {
    // A little lab platform for the shrunk hero.
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x14b8a6 }));
    pad.position.set(-3.7, -1.3, 0.6);
    pad.receiveShadow = true;
    this.stage.scene.add(pad);
    this.hero.root.scale.setScalar(0.75);
    this.hero.root.position.set(-3.7, -1.2, 0.6);
    this.hero.root.rotation.y = 0.6;
    this.stage.scene.add(this.hero.root);
  }

  pose(p: LessonPose) {
    this.hero.setPose(p);
    this.fx.onPose(p);
  }

  nudge() {
    this.hero.nudge();
  }

  private setOpen(open: boolean, dur = 1.2) {
    if (open === this.open) return Promise.resolve();
    this.open = open;
    const mat = this.shell.material as THREE.MeshStandardMaterial;
    const from = mat.opacity;
    const to = open ? 0 : 1;
    this.shell.visible = true;
    return this.tween(dur, (k) => {
      mat.opacity = from + (to - from) * ease(k);
      if (k >= 1) this.shell.visible = !open;
    });
  }

  private setFocus(part: CellPart | null) {
    this.focus = part;
    this.label?.parent?.remove(this.label);
    this.label = null;
    if (!part) return;
    this.label = tag(CELL_LABELS[part], 0.6);
    // Above the cell, in the scene (not the turning cell), so it stays put and faces the camera.
    this.label.position.set(this.cell.position.x, this.cell.position.y + CELL_R + 0.55, this.cell.position.z);
    this.stage.scene.add(this.label);
  }

  showScene(scene: LessonScene) {
    if (scene.kind !== 'cell') return;
    void this.setOpen(!!scene.open);
    this.setFocus(scene.focus ?? null);
    const first = scene.focus ? this.parts.get(scene.focus)?.[0] : null;
    const at = first && scene.focus !== 'zar' && scene.focus !== 'sitoplazma' ? first.getWorldPosition(new THREE.Vector3()) : this.cell.position.clone();
    this.fx.setSubject(at);
    if (scene.focus) this.fx.sparkle(this.cell.position.clone().add(V(0, CELL_R + 0.4, 0)), [0xfacc15, 0xffffff], 10, 2, 0.3);
  }

  async act(a: LessonAction) {
    if (a.kind !== 'open-cell') return;
    this.pose('point');
    // The membrane wobbles, then opens with a pop of sparkles.
    await this.tween(0.6, (k) => this.shell.scale.setScalar(1 + Math.sin(k * Math.PI * 4) * 0.05 * (1 - k)));
    this.fx.shake(0.12, 0.35);
    const c = this.cell.position;
    for (let i = 0; i < 4; i++) this.fx.sparkle(c.clone().add(V(Math.cos(i * 1.57) * CELL_R, Math.sin(i * 1.57) * CELL_R * 0.8, 0.8)), [0xf9a8d4, 0xffffff, 0xfde047], 8, 2.6, 0.38);
    await this.setOpen(true, 1.2);
    this.particles.burst(new THREE.Vector3(0.8, 2.6, -1), CONFETTI, 24, 4);
    this.fx.kick(0.6);
    this.pose('talk');
  }

  hitsTarget(ev: PointerEvent | MouseEvent): boolean {
    return !!this.stage.pick(ev, [this.cell]);
  }

  async highlight() {
    this.pose('point');
    await this.wait(0.6);
  }

  async react(correct: boolean) {
    await reactWith((p) => this.pose(p), this.fx, this.particles, (s) => this.wait(s), correct, new THREE.Vector3(0.8, 2.6, -1));
  }

  showRound() {
    this.setFocus(null);
    this.fx.relax();
    this.fx.setSubject(null);
  }

  async playAnswer(_pick: number, correct: boolean) {
    await this.react(correct);
    this.hero.setPose('idle');
  }

  async celebrate() {
    this.pose('cheer');
    this.particles.burst(new THREE.Vector3(0.8, 2.6, -1), CONFETTI, 60, 7);
    await this.wait(1);
  }

  protected tick(dt: number, t: number) {
    this.cell.rotation.y += dt * 0.12;
    // A living cell: the membrane breathes, the organelles drift and wobble.
    const breathe = 1 + Math.sin(t * 1.6) * 0.025;
    this.membrane.scale.set(breathe, 1 / breathe, breathe);
    if (this.shell.visible) this.shell.scale.set(breathe, 1 / breathe, breathe);
    this.parts.get('ribozom')!.forEach((r, i) => {
      const b = this.riboBase[i];
      r.position.set(b.x + Math.sin(t * 1.3 + i) * 0.08, b.y + Math.cos(t * 1.1 + i * 0.7) * 0.08, b.z + Math.sin(t * 0.9 + i * 1.3) * 0.08);
    });
    this.parts.get('mitokondri')!.forEach((m, i) => {
      m.rotation.z += Math.sin(t * 2 + i) * dt * 0.6;
      m.position.y += Math.sin(t * 1.5 + i * 2) * dt * 0.08;
    });
    const nucleus = this.parts.get('cekirdek')![0];
    if (this.focus !== 'cekirdek') nucleus.scale.setScalar(1 + Math.sin(t * 2.4) * 0.03);
    // Mitochondria give off energy sparks when we talk about them.
    this.sparkT -= dt;
    if (this.focus === 'mitokondri' && this.sparkT <= 0) {
      this.sparkT = 0.22;
      const mitos = this.parts.get('mitokondri')!;
      const at = mitos[Math.floor(Math.random() * mitos.length)].getWorldPosition(new THREE.Vector3());
      this.fx.sparkle(at, [0xfde047, 0xfb923c, 0xffffff], 4, 1.6, 0.3, 0.5);
    }
    this.fx.update(dt, t);
    if (this.label) this.label.quaternion.copy(this.stage.camera.quaternion);
    const pulse = 1 + Math.sin(t * 5) * 0.15;
    const glow = 0.45 + Math.sin(t * 5) * 0.3;
    for (const [part, objs] of this.parts) {
      const on = part === this.focus;
      for (const o of objs) {
        if (part !== 'zar' && part !== 'sitoplazma') o.scale.setScalar(on ? pulse * (part === 'ribozom' ? 1.7 : 1.1) : 1);
        o.traverse((c) => {
          const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (!m?.emissive) return;
          m.emissive.setHex(on ? 0xfacc15 : 0x000000);
          m.emissiveIntensity = on ? glow : 0;
        });
      }
    }
  }
}

// ------------------------------------------------------------------ factory

const LESSON_WORLDS: Record<LessonWorldId, new (c: HTMLCanvasElement, h: HTMLElement, hero: HeroId, costume: CostumeId) => AdventureWorld & LessonStage> = {
  pasta: CakeLessonWorld,
  saat: ClockLessonWorld,
  harita: MapLessonWorld,
  gezegen: PlanetLessonWorld,
  hucre: CellLessonWorld,
};

export function createLessonWorld(world: LessonWorldId, canvas: HTMLCanvasElement, host: HTMLElement, hero: HeroId, costume: CostumeId): LessonStage {
  return new LESSON_WORLDS[world](canvas, host, hero, costume).init();
}
