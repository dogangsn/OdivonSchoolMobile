// OTOMATIK KOPYA: OdivonSchool/src/app/features/games/adventure3d/island-map3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { AdventureId, CostumeId, HeroId, MapRegion } from '../../../games/adventure3d';
import { Hero3D, Particles, addLights } from './heroes3d';
import { CONFETTI, GameStage, cake, cloud, ease, sign, tree } from './worlds3d';

/**
 * Odivon Adası: one island with a region per 3B Macera world. Regions sit on a
 * winding path; the hero waits on the newest open region.
 */

const SPOTS: [number, number][] = [
  [-4.0, 2.4],
  [-1.3, 3.4],
  [1.7, 2.6],
  [4.1, 0.6],
  [1.4, -1.4],
  [-2.4, -1.4],
  [-0.2, -3.8],
  [3.0, -3.4],
  [5.2, -1.6],
  [-1.0, 0.9],
  [-3.6, -3.8],
  [-5.4, -0.2],
];

const REGION_COLORS: Record<AdventureId, number> = {
  kosu: 0x6366f1,
  ada: 0x0ea5e9,
  kule: 0xf97316,
  pasta: 0xec4899,
  saat: 0x0e7490,
  uzay: 0x4338ca,
  labirent: 0x16a34a,
  lgs: 0x7c3aed,
  kelime: 0x0d9488,
  koordinat: 0xca8a04,
  molekul: 0x9333ea,
  kopru: 0x0891b2,
  harita: 0xdc2626,
  gezegen: 0x1e1b4b,
};

function mat(color: number, flat = true) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: flat });
}

/** A small landmark that says which game lives in the region. */
function landmark(id: AdventureId): THREE.Group {
  const g = new THREE.Group();
  const add = (m: THREE.Mesh, x: number, y: number, z = 0) => {
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  switch (id) {
    case 'kosu': {
      // A finish arch.
      add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), mat(0xffffff)), -0.5, 0.6);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), mat(0xffffff)), 0.5, 0.6);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.16), mat(0xfacc15)), 0, 1.25);
      break;
    }
    case 'ada': {
      // A palm tree.
      const trunk = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.3, 6), mat(0x92400e)), 0, 0.65);
      trunk.rotation.z = 0.15;
      for (let i = 0; i < 5; i++) {
        const leaf = add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 4), mat(0x22c55e)), 0.1, 1.3);
        leaf.rotation.set(Math.PI / 2.4, (i / 5) * Math.PI * 2, 0, 'YXZ');
      }
      break;
    }
    case 'kule': {
      const colors = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa];
      colors.forEach((c, i) => {
        const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6), mat(c)), (i % 2) * 0.06, 0.15 + i * 0.3);
        b.rotation.y = i * 0.25;
      });
      break;
    }
    case 'pasta': {
      const c = cake(4, 3, 0.45);
      c.position.y = 0.05;
      g.add(c);
      break;
    }
    case 'saat': {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), mat(0xd6b870)), 0, 0.7);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.45, 4), mat(0x1d4ed8)), 0, 1.62).rotation.y = Math.PI / 4;
      const face = add(new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), new THREE.MeshBasicMaterial({ color: 0xfffbeb })), 0, 1.1, 0.26);
      face.castShadow = false;
      break;
    }
    case 'uzay': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.9, 12), mat(0xe2e8f0)), 0, 0.65);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 12), mat(0xef4444)), 0, 1.3);
      for (let i = 0; i < 3; i++) {
        const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.25), mat(0xef4444)), 0, 0.3);
        fin.position.x = Math.sin((i / 3) * Math.PI * 2) * 0.26;
        fin.position.z = Math.cos((i / 3) * Math.PI * 2) * 0.26;
        fin.rotation.y = (i / 3) * Math.PI * 2;
      }
      break;
    }
    case 'kelime': {
      ['#f43f5e', '#3b82f6', '#22c55e'].forEach((c, i) => {
        const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), mat(new THREE.Color(c).getHex())), (i - 1) * 0.46, 0.21);
        b.rotation.y = (i - 1) * 0.3;
      });
      add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), mat(0xfacc15)), 0, 0.63);
      break;
    }
    case 'koordinat': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), mat(0xffffff)), 0, 0.7);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.04), mat(0xdc2626)), 0.28, 1.2);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.36), mat(0x92400e)), -0.4, 0.15);
      break;
    }
    case 'kopru': {
      const arch = add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 8, 16, Math.PI), mat(0xa16207)), 0, 0.1);
      arch.rotation.y = Math.PI / 2;
      break;
    }
    case 'harita': {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), mat(0xfef3c7)), 0, 0.05);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), mat(0xffffff)), 0.2, 0.45);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.03), mat(0xdc2626)), 0.38, 0.72);
      break;
    }
    case 'gezegen': {
      add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mat(0xf3d58b, false)), 0, 0.6);
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 30), mat(0xe7c98a)), 0, 0.6);
      ring.rotation.x = Math.PI / 2.4;
      break;
    }
    case 'molekul': {
      add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(0xef4444, false)), 0, 0.75);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mat(0xf8fafc, false)), -0.42, 0.45);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mat(0xf8fafc, false)), 0.42, 0.45);
      break;
    }
    default:
      break;
  }
  return g;
}

export class IslandMap {
  private stage: GameStage;
  private hero: Hero3D;
  private particles!: Particles;
  private pads: THREE.Object3D[] = [];
  private clouds: THREE.Object3D[] = [];
  private waves!: THREE.Mesh;
  private heroSpot = 0;

  constructor(
    canvas: HTMLCanvasElement,
    host: HTMLElement,
    heroId: HeroId,
    costume: CostumeId,
    private regions: MapRegion[]
  ) {
    this.stage = new GameStage(canvas, host);
    this.hero = new Hero3D(heroId, costume);
  }

  init(): this {
    const s = this.stage.scene;
    s.background = new THREE.Color(0x7dd3fc);
    s.fog = new THREE.Fog(0x7dd3fc, 26, 60);
    addLights(s, 12);
    this.particles = new Particles(s);

    this.waves = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }));
    this.waves.rotation.x = -Math.PI / 2;
    this.waves.position.y = -0.4;
    this.waves.receiveShadow = true;
    s.add(this.waves);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.2, 0.6, 40), mat(0xfde68a));
    sand.position.y = -0.3;
    sand.scale.z = 0.82;
    sand.receiveShadow = true;
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 0.5, 40), mat(0x4ade80));
    grass.position.y = -0.05;
    grass.scale.z = 0.8;
    grass.receiveShadow = true;
    s.add(sand, grass);

    // Trees around the edge.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const t = tree(0.7 + (i % 3) * 0.15, i % 2 ? 0x16a34a : 0x15803d);
      t.position.set(Math.cos(a) * 6.8, 0.2, Math.sin(a) * 5.3);
      if (SPOTS.some(([x, z]) => Math.hypot(x - t.position.x, z - t.position.z) < 2.6)) continue;
      s.add(t);
    }
    for (let i = 0; i < 4; i++) {
      const c = cloud();
      c.position.set(-12 + i * 8, 7 + (i % 2), -10 - (i % 3) * 3);
      this.clouds.push(c);
      s.add(c);
    }

    // Stepping stones between the regions.
    const stone = mat(0xf5f5f4);
    for (let i = 0; i < this.regions.length - 1; i++) {
      const [ax, az] = SPOTS[i];
      const [bx, bz] = SPOTS[i + 1];
      for (let k = 1; k <= 3; k++) {
        const p = k / 4;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 10), stone);
        st.position.set(ax + (bx - ax) * p, 0.24, az + (bz - az) * p);
        st.receiveShadow = true;
        s.add(st);
      }
    }

    this.regions.forEach((r, i) => {
      const [x, z] = SPOTS[i];
      const pad = new THREE.Group();
      pad.userData['region'] = r.id;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.3, 28), mat(r.unlocked ? REGION_COLORS[r.id] : 0x94a3b8));
      disc.position.y = 0.3;
      disc.receiveShadow = true;
      pad.add(disc);
      const lm = landmark(r.id);
      lm.position.set(0.35, 0.45, -0.25);
      if (!r.unlocked) {
        lm.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) m.material = mat(0xcbd5e1);
        });
      }
      pad.add(lm);
      const title = sign(r.unlocked ? r.title : `🔒 ${r.title}`, 0.6, r.unlocked ? '#ffffff' : '#e2e8f0', '#0f172a', 3);
      title.position.set(0, 2.45, 0);
      pad.add(title);
      if (r.unlocked) {
        const stars = sign('★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), 0.34, '#fef3c7', '#b45309', 1.5);
        stars.position.set(0, 1.9, 0);
        pad.add(stars);
      }
      pad.position.set(x, 0, z);
      s.add(pad);
      this.pads.push(pad);
      if (r.unlocked) this.heroSpot = i;
    });

    const [hx, hz] = SPOTS[this.heroSpot] ?? [0, 0];
    this.hero.root.position.set(hx - 0.55, 0.45, hz + 0.5);
    this.hero.root.scale.setScalar(0.75);
    s.add(this.hero.root);
    this.hero.setPose('cheer');
    setTimeout(() => this.hero.setPose('idle'), 1400);

    this.stage.camera.position.set(0, 8.6, 10.2);
    this.stage.camera.lookAt(0, 0, 0.7);
    let t0 = 0;
    this.stage.start((dt, t) => {
      t0 += dt;
      this.hero.update(dt);
      this.particles.update(dt);
      this.waves.position.y = -0.4 + Math.sin(t * 0.8) * 0.04;
      this.clouds.forEach((c, i) => (c.position.x += dt * (0.25 + i * 0.05)) > 16 && (c.position.x = -16));
      // Titles face the camera.
      for (const p of this.pads) p.children.forEach((c) => (c as THREE.Mesh).geometry?.type === 'PlaneGeometry' && c.lookAt(this.stage.camera.position));
      // Open regions bob a little.
      this.pads.forEach((p, i) => this.regions[i].unlocked && (p.position.y = Math.max(0, Math.sin(t * 2 + i) * 0.06)));
      if (t0 < 1.2) this.stage.camera.position.y = 8.6 + (1 - ease(Math.min(1, t0 / 1.2))) * 3;
    });
    return this;
  }

  /** The region under the pointer, if any. */
  pick(ev: PointerEvent | MouseEvent): AdventureId | null {
    const hit = this.stage.pick(ev, this.pads);
    return (hit?.userData['region'] as AdventureId | undefined) ?? null;
  }

  /** A small cheer at a region (e.g. when a locked one is tapped). */
  burst(id: AdventureId) {
    const i = this.regions.findIndex((r) => r.id === id);
    if (i < 0) return;
    const [x, z] = SPOTS[i];
    this.particles.burst(new THREE.Vector3(x, 1.4, z), CONFETTI, 24, 4);
  }

  dispose() {
    this.stage.dispose();
  }
}
