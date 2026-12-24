// OTOMATIK KOPYA: OdivonSchool/src/app/features/games/adventure3d/hero-home3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { Hero3D, Particles, addLights } from './heroes3d';
import { CONFETTI, GameStage, ease, sign } from './worlds3d';
import type { CostumeId, HeroId } from '../../../games/adventure3d';
import type { HomeItemId } from '../../../games/hero-home';

/**
 * Kahraman Evi: a corner room (back wall z = -4, left wall x = -4). Every item
 * has a fixed spot, so the room always looks tidy; badges hang on the left wall
 * and the hero wanders between free spots on the floor.
 */

const HALF = 4;
const WALL_H = 4;

function m(color: number, rough = 0.7) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough });
}

function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(color));
  b.position.set(x, y, z);
  b.castShadow = true;
  b.receiveShadow = true;
  return b;
}

function cyl(rt: number, rb: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 16): THREE.Mesh {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m(color));
  c.position.set(x, y, z);
  c.castShadow = true;
  return c;
}

function ball(r: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m(color, 0.5));
  s.position.set(x, y, z);
  s.castShadow = true;
  return s;
}

/** Builds one item at its spot. */
function buildItem(id: HomeItemId): THREE.Group {
  const g = new THREE.Group();
  switch (id) {
    case 'hali': {
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.04, 40), m(0xa78bfa, 1));
      rug.scale.z = 0.75;
      rug.receiveShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 40), m(0xfbbf24, 1));
      ring.rotation.x = Math.PI / 2;
      ring.scale.y = 0.75;
      ring.position.y = 0.03;
      g.add(rug, ring);
      g.position.set(0.4, 0.02, 0.6);
      break;
    }
    case 'saksi': {
      g.add(cyl(0.32, 0.24, 0.5, 0xc2410c, 0, 0.25, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), m(0x16a34a));
        leaf.position.set(Math.cos(a) * 0.14, 0.85, Math.sin(a) * 0.14);
        leaf.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        leaf.castShadow = true;
        g.add(leaf);
      }
      g.position.set(3.35, 0, -3.35);
      break;
    }
    case 'saat': {
      const face = cyl(0.45, 0.45, 0.08, 0xffffff, 0, 0, 0, 32);
      face.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 32), m(0xb45309));
      const hand1 = box(0.04, 0.3, 0.02, 0x0f172a, 0, 0.13, 0.06);
      const hand2 = box(0.04, 0.22, 0.02, 0x0f172a, 0.08, -0.05, 0.06);
      hand2.rotation.z = -2.2;
      g.add(face, rim, hand1, hand2);
      g.userData['tick'] = hand1;
      g.position.set(-1.2, 3.1, -HALF + 0.06);
      break;
    }
    case 'lamba': {
      g.add(cyl(0.3, 0.3, 0.06, 0x334155, 0, 0.03, 0), cyl(0.04, 0.04, 1.9, 0x334155, 0, 1, 0));
      const shade = cyl(0.22, 0.38, 0.45, 0xfde68a, 0, 2.05, 0);
      (shade.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0xfbbf24);
      (shade.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
      const light = new THREE.PointLight(0xffd27a, 4, 5);
      light.position.y = 1.8;
      g.add(shade, light);
      g.position.set(3.4, 0, -1.5);
      break;
    }
    case 'puf': {
      const bag = ball(0.7, 0xf472b6, 0, 0.45, 0);
      bag.scale.set(1, 0.65, 1);
      const dent = ball(0.45, 0xec4899, 0, 0.75, 0.1);
      dent.scale.set(1, 0.4, 1);
      g.add(bag, dent);
      g.position.set(2.5, 0, 2.2);
      break;
    }
    case 'kitaplik': {
      g.add(box(1.6, 2.4, 0.5, 0x92400e, 0, 1.2, 0));
      const books = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0xf97316];
      for (let s = 0; s < 3; s++) {
        g.add(box(1.5, 0.05, 0.45, 0x78350f, 0, 0.3 + s * 0.75, 0.03));
        for (let b = 0; b < 6; b++) {
          const h = 0.42 + ((b * 7 + s * 3) % 4) * 0.06;
          g.add(box(0.18, h, 0.34, books[(b + s) % books.length], -0.6 + b * 0.22, 0.33 + s * 0.75 + h / 2, 0.06));
        }
      }
      g.position.set(-2.4, 0, -HALF + 0.3);
      break;
    }
    case 'kure': {
      g.add(cyl(0.25, 0.32, 0.08, 0x78350f, 0, 0.04, 0), cyl(0.04, 0.04, 0.9, 0x78350f, 0, 0.5, 0));
      const globe = ball(0.4, 0x3b82f6, 0, 1.25, 0);
      const land = ball(0.41, 0x22c55e, 0, 1.25, 0);
      land.scale.set(0.6, 0.7, 0.9);
      const tilt = new THREE.Group();
      tilt.add(globe, land);
      g.add(tilt);
      g.userData['spin'] = tilt;
      g.position.set(-3.3, 0, -1.6);
      break;
    }
    case 'masa': {
      g.add(box(1.7, 0.1, 0.8, 0xd97706, 0, 1.0, 0));
      for (const [x, z] of [[-0.75, -0.32], [0.75, -0.32], [-0.75, 0.32], [0.75, 0.32]]) g.add(box(0.08, 1.0, 0.08, 0x92400e, x, 0.5, z));
      g.add(box(0.5, 0.35, 0.04, 0x1e293b, -0.3, 1.25, -0.2), box(0.35, 0.04, 0.25, 0xffffff, 0.35, 1.07, 0.05));
      // Chair
      g.add(box(0.6, 0.08, 0.6, 0x2563eb, 0, 0.6, 0.85), box(0.6, 0.7, 0.08, 0x2563eb, 0, 0.95, 1.12));
      for (const [x, z] of [[-0.25, 0.6], [0.25, 0.6], [-0.25, 1.1], [0.25, 1.1]]) g.add(box(0.06, 0.6, 0.06, 0x1e3a8a, x, 0.3, z));
      g.position.set(1.3, 0, -HALF + 0.55);
      break;
    }
    case 'yatak': {
      g.add(box(1.5, 0.45, 2.6, 0x7c3aed, 0, 0.3, 0), box(1.5, 0.12, 2.5, 0xffffff, 0, 0.58, 0.02));
      g.add(box(1.4, 0.16, 1.6, 0x38bdf8, 0, 0.66, 0.45), box(0.9, 0.18, 0.45, 0xffffff, 0, 0.72, -0.9));
      g.add(box(1.6, 1.2, 0.12, 0x6d28d9, 0, 0.6, -1.32));
      g.position.set(-3.15, 0, 1.4);
      break;
    }
    case 'teleskop': {
      for (let i = 0; i < 3; i++) {
        const leg = cyl(0.03, 0.03, 1.3, 0x334155, 0, 0, 0, 8);
        const a = (i / 3) * Math.PI * 2;
        leg.position.set(Math.cos(a) * 0.25, 0.62, Math.sin(a) * 0.25);
        leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        g.add(leg);
      }
      const tube = cyl(0.11, 0.15, 1.1, 0xe2e8f0, 0, 1.4, 0);
      tube.rotation.z = 1.0;
      tube.rotation.y = 0.6;
      g.add(tube);
      g.position.set(3.2, 0, 0.4);
      break;
    }
    case 'akvaryum': {
      g.add(box(1.3, 0.9, 0.55, 0x475569, 0, 0.45, 0));
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.75, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.1 })
      );
      water.position.y = 1.28;
      g.add(water, box(1.2, 0.06, 0.5, 0xfde68a, 0, 0.93, 0));
      const fish = new THREE.Group();
      [0xf97316, 0xfacc15].forEach((c, i) => {
        const f = ball(0.09, c, i ? -0.25 : 0.2, 1.2 + i * 0.18, 0.05);
        f.scale.set(1.5, 1, 0.6);
        fish.add(f);
      });
      g.add(fish);
      g.userData['fish'] = fish;
      g.position.set(-0.45, 0, -HALF + 0.4);
      break;
    }
    case 'roket': {
      g.add(cyl(0.28, 0.28, 1.3, 0xf8fafc, 0, 0.95, 0, 20));
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 20), m(0xef4444));
      nose.position.y = 1.87;
      nose.castShadow = true;
      g.add(nose, ball(0.11, 0x38bdf8, 0, 1.2, 0.25));
      for (let i = 0; i < 3; i++) {
        const fin = box(0.05, 0.45, 0.35, 0xef4444);
        const a = (i / 3) * Math.PI * 2;
        fin.position.set(Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3);
        fin.rotation.y = -a;
        g.add(fin);
      }
      g.position.set(0.9, 0, 3.1);
      break;
    }
    case 'kupa': {
      g.add(box(0.8, 0.9, 0.8, 0xe2e8f0, 0, 0.45, 0));
      const cup = cyl(0.32, 0.12, 0.5, 0xfbbf24, 0, 1.3, 0, 20);
      (cup.material as THREE.MeshStandardMaterial).metalness = 0.6;
      g.add(cup, cyl(0.06, 0.06, 0.2, 0xfbbf24, 0, 0.98, 0), cyl(0.2, 0.2, 0.06, 0xd97706, 0, 0.92, 0));
      for (const s of [-1, 1]) {
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 16), m(0xfbbf24));
        handle.position.set(s * 0.34, 1.33, 0);
        g.add(handle);
      }
      g.position.set(-1.4, 0, 3.1);
      break;
    }
    case 'pencere': {
      const frame = box(1.9, 1.5, 0.1, 0xe2e8f0);
      const space = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ color: 0x1e1b4b }));
      space.position.z = 0.06;
      g.add(frame, space);
      for (let i = 0; i < 18; i++) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.02 + (i % 3) * 0.01, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        s.position.set(((i * 37) % 160) / 100 - 0.8, ((i * 53) % 120) / 100 - 0.6, 0.07);
        g.add(s);
      }
      const planet = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      planet.position.set(0.45, 0.25, 0.075);
      const ringP = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 32), new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide }));
      ringP.position.copy(planet.position);
      ringP.scale.y = 0.35;
      g.add(planet, ringP);
      g.position.set(1.4, 2.75, -HALF + 0.06);
      break;
    }
    case 'duvar':
      // Changes the wall colour (see setItems); nothing to place.
      break;
  }
  return g;
}

/** Floor spots the hero walks to (clear of every item). */
const WALK_SPOTS: [number, number][] = [
  [0.4, 0.6], [-1.2, 0.2], [1.6, 0.9], [-0.6, 1.9], [0.2, -1.6], [-1.6, -1.5], [2.0, -1.2], [1.8, 2.6], [-0.2, 2.5],
];

export class HeroHomeScene {
  private stage: GameStage;
  private particles: Particles;
  private hero: Hero3D;
  private items = new Map<HomeItemId, THREE.Group>();
  private itemRoot = new THREE.Group();
  private badgeRoot = new THREE.Group();
  private walls: THREE.Mesh[] = [];
  private tweens: { t: number; dur: number; fn: (p: number) => void }[] = [];
  private time = 0;
  private target: THREE.Vector3 | null = null;
  private restFor = 1.5;
  private badgeKey = '';

  constructor(canvas: HTMLCanvasElement, host: HTMLElement, hero: HeroId, costume: CostumeId) {
    this.stage = new GameStage(canvas, host);
    this.particles = new Particles(this.stage.scene);
    this.hero = new Hero3D(hero, costume);
  }

  init(): this {
    const s = this.stage.scene;
    s.background = new THREE.Color(0xf1f5f9);
    addLights(s, 10);
    s.add(new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.6));
    const floor = box(HALF * 2, 0.2, HALF * 2, 0xd6a26b, 0, -0.1, 0);
    floor.castShadow = false;
    s.add(floor);
    for (let i = -3; i <= 3; i++) s.add(box(0.02, 0.01, HALF * 2, 0xb7834f, i, 0.005, 0));
    const back = box(HALF * 2, WALL_H, 0.12, 0xfef3c7, 0, WALL_H / 2, -HALF);
    const left = box(0.12, WALL_H, HALF * 2, 0xfde68a, -HALF, WALL_H / 2, 0);
    back.castShadow = left.castShadow = false;
    this.walls = [back, left];
    s.add(back, left, box(HALF * 2, 0.2, 0.16, 0xffffff, 0, 0.1, -HALF + 0.08), box(0.16, 0.2, HALF * 2, 0xffffff, -HALF + 0.08, 0.1, 0));
    s.add(this.itemRoot, this.badgeRoot);
    this.hero.root.scale.setScalar(0.9);
    this.hero.root.position.set(0.4, 0, 0.6);
    s.add(this.hero.root);
    this.frame();
    this.stage.start((dt) => this.tick(dt));
    return this;
  }

  private aspect = 0;

  /** Fits the whole room whatever the canvas shape (wide desktop or tall phone). */
  private frame() {
    const cam = this.stage.camera;
    this.aspect = cam.aspect;
    const halfTan = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max(5.9 / halfTan, 7.0 / (halfTan * Math.max(0.5, cam.aspect)));
    const dir = new THREE.Vector3(7.2, 6.6, 8.6).normalize();
    const target = new THREE.Vector3(-0.3, 0.3, -0.2);
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
  }

  private tick(dt: number) {
    this.time += dt;
    if (this.stage.camera.aspect !== this.aspect) this.frame();
    this.tweens = this.tweens.filter((tw) => {
      tw.t += dt;
      const p = Math.min(1, Math.max(0, tw.t / tw.dur));
      tw.fn(p);
      return p < 1;
    });
    this.items.forEach((g) => {
      const spin = g.userData['spin'] as THREE.Object3D | undefined;
      if (spin) spin.rotation.y += dt * 0.6;
      const fish = g.userData['fish'] as THREE.Object3D | undefined;
      if (fish) fish.children.forEach((f, i) => (f.position.x = Math.sin(this.time * (0.8 + i * 0.3) + i * 2) * 0.4));
      const tick = g.userData['tick'] as THREE.Object3D | undefined;
      if (tick) tick.rotation.z = -Math.floor(this.time) * 0.105;
    });
    this.walk(dt);
    this.hero.update(dt);
    this.particles.update(dt);
  }

  private walk(dt: number) {
    const root = this.hero.root;
    if (!this.target) {
      if (this.hero.currentPose === 'cheer') return;
      this.restFor -= dt;
      if (this.restFor > 0) return;
      const spots = WALK_SPOTS.filter(([x, z]) => Math.hypot(x - root.position.x, z - root.position.z) > 1);
      const [x, z] = spots[Math.floor(Math.random() * spots.length)];
      this.target = new THREE.Vector3(x, 0, z);
      this.hero.setPose('run');
      return;
    }
    const d = this.target.clone().sub(root.position);
    d.y = 0;
    const dist = d.length();
    if (dist < 0.05) {
      this.target = null;
      this.restFor = 2 + Math.random() * 3;
      this.hero.setPose('idle');
      // Face the camera while resting.
      this.turnTo(Math.atan2(7.2 - root.position.x, 8.6 - root.position.z));
      return;
    }
    const step = Math.min(dist, dt * 1.6);
    root.position.addScaledVector(d.normalize(), step);
    this.turnTo(Math.atan2(d.x, d.z));
  }

  private turnTo(angle: number) {
    const r = this.hero.root;
    let diff = angle - r.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    r.rotation.y += diff * 0.2;
  }

  setHero(hero: HeroId, costume: CostumeId) {
    if (hero === this.hero.id) {
      this.hero.setCostume(costume);
      return;
    }
    const old = this.hero.root;
    this.hero = new Hero3D(hero, costume);
    this.hero.root.scale.setScalar(0.9);
    this.hero.root.position.copy(old.position);
    this.hero.root.rotation.y = old.rotation.y;
    this.stage.scene.remove(old);
    this.stage.scene.add(this.hero.root);
    this.cheer();
  }

  /** Shows exactly these items; new ones pop in (with confetti when `celebrate`). */
  setItems(ids: HomeItemId[], celebrate = false) {
    for (const [id, g] of this.items) {
      if (!ids.includes(id)) {
        this.itemRoot.remove(g);
        this.items.delete(id);
      }
    }
    for (const id of ids) {
      if (this.items.has(id)) continue;
      const g = buildItem(id);
      this.items.set(id, g);
      this.itemRoot.add(g);
      if (celebrate) {
        const s = g.scale.clone();
        g.scale.setScalar(0.01);
        this.tweens.push({ t: 0, dur: 0.6, fn: (p) => g.scale.copy(s).multiplyScalar(0.01 + 0.99 * ease(p)) });
        const at = g.position.clone();
        at.y = Math.max(at.y, 1);
        this.particles.burst(at, CONFETTI, 40, 5);
      }
    }
    const sky = ids.includes('duvar');
    (this.walls[0].material as THREE.MeshStandardMaterial).color.set(sky ? 0xbae6fd : 0xfef3c7);
    (this.walls[1].material as THREE.MeshStandardMaterial).color.set(sky ? 0x7dd3fc : 0xfde68a);
    if (celebrate) this.cheer();
  }

  /** Badge emojis framed on the left wall (up to 12, three rows). */
  setBadges(emojis: string[]) {
    const key = emojis.join('');
    if (key === this.badgeKey) return;
    this.badgeKey = key;
    this.badgeRoot.clear();
    emojis.slice(0, 12).forEach((e, i) => {
      const frame = box(0.06, 0.62, 0.62, 0xb45309);
      const pic = sign(e, 0.5, '#fffbeb', '#1e293b', 0.5);
      pic.rotation.y = Math.PI / 2;
      pic.position.x = 0.04;
      const g = new THREE.Group();
      g.add(frame, pic);
      g.position.set(-HALF + 0.08, 3.3 - Math.floor(i / 4) * 0.78, -2.6 + (i % 4) * 0.78 + 0.9);
      this.badgeRoot.add(g);
    });
  }

  cheer() {
    this.target = null;
    this.hero.setPose('cheer');
    setTimeout(() => {
      if (this.hero.currentPose === 'cheer') this.hero.setPose('idle');
      this.restFor = 1.5;
    }, 1600);
  }

  dispose() {
    this.stage.dispose();
  }
}
