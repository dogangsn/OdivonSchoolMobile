// OTOMATIK KOPYA: OdivonSchool/src/app/features/animations3d/scenes.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { Stage, label } from '@/features/anim3d/stage';
import { dnaHelix, mathSurfaces, waveLab } from './scenes-extra';
import { earthLayers, fractalGarden, magneticField, molecules3d } from './scenes-more';
import { electricCircuit, heartCirculation, moonPhases, opticPrism } from './scenes-studio';
import {
  ELEMENTS,
  NEUTRONS,
  ORGANELLES,
  PLANETS,
  SOLIDS,
  keyDate,
  northSeason,
  orbitAngle,
  periodAndGroup,
  sceneDistance,
  sceneRadius,
  shells,
} from '../../core/animations3d';

export interface SceneApi {
  /** Shows a title + text in the side panel (picked object). */
  info(title: string, text: string, extra?: string[]): void;
  /** One-line live status under the scene. */
  status(text: string): void;
}

export interface SceneController {
  update(dt: number, t: number): void;
  set?(key: string, value: number | string | boolean): void;
  pick?(o: THREE.Object3D): void;
}

type Factory = (stage: Stage, api: SceneApi) => SceneController;

function stars(stage: Stage, n = 600, r = 300) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(r * (0.7 + Math.random() * 0.3));
    pos.set([v.x, v.y, v.z], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stage.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, sizeAttenuation: true })));
}

// ---------------------------------------------------------------- Güneş Sistemi
const solarSystem: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x020617);
  stage.camera.position.set(0, 46, 74);
  stars(stage);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  stage.scene.add(new THREE.PointLight(0xffffff, 3, 0, 0));

  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.2, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  sun.userData = { kind: 'sun' };
  stage.scene.add(sun);
  stage.pickables.push(sun);

  const bodies = PLANETS.map((p) => {
    const d = sceneDistance(p.au);
    const orbit = new THREE.Mesh(
      new THREE.RingGeometry(d - 0.04, d + 0.04, 128),
      new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
    );
    orbit.rotation.x = -Math.PI / 2;
    stage.scene.add(orbit);
    const pivot = new THREE.Group();
    const r = sceneRadius(p.radiusKm);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.8 }));
    mesh.position.x = d;
    mesh.userData = { planet: p };
    if (p.rings) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r * 1.4, r * 2.2, 64),
        new THREE.MeshBasicMaterial({ color: 0xd6c18f, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = -Math.PI / 2.4;
      mesh.add(ring);
    }
    const tag = label(p.name, '#e2e8f0', 1.5);
    tag.position.set(0, r + 1.2, 0);
    mesh.add(tag);
    pivot.add(mesh);
    pivot.rotation.y = Math.random() * Math.PI * 2;
    stage.scene.add(pivot);
    stage.pickables.push(mesh);
    return { p, pivot, mesh, start: pivot.rotation.y };
  });

  let speed = 30; // simulated days per second
  let days = 0;
  let labels = true;
  api.status('Bir gezegene dokun; fareyle ya da parmakla sahneyi çevir.');
  return {
    update(dt) {
      days += dt * speed;
      for (const b of bodies) {
        b.pivot.rotation.y = b.start + orbitAngle(b.p.periodDays, days);
        b.mesh.rotation.y += dt;
      }
      sun.rotation.y += dt * 0.1;
      api.status(`Geçen süre: ${Math.floor(days / 365.25)} yıl ${Math.floor(days % 365.25)} gün`);
    },
    set(k, v) {
      if (k === 'speed') speed = Number(v);
      if (k === 'labels') {
        labels = !!v;
        bodies.forEach((b) => b.mesh.children.forEach((c) => c instanceof THREE.Sprite && (c.visible = labels)));
      }
    },
    pick(o) {
      if (o.userData['kind'] === 'sun') {
        api.info('Güneş', 'Güneş Sistemi’nin merkezindeki yıldızdır. Kendi ışığını ve ısısını üretir; gezegenler onun çevresinde dolanır.');
        return;
      }
      const p = o.userData['planet'] as (typeof PLANETS)[number] | undefined;
      if (!p) return;
      const year = p.periodDays < 1000 ? `${Math.round(p.periodDays)} gün` : `${(p.periodDays / 365.25).toFixed(1)} Dünya yılı`;
      api.info(p.name, p.fact, [
        `Güneş’e uzaklık: ${p.au} AB (Dünya = 1)`,
        `Bir yılı: ${year}`,
        `Yarıçapı: ${p.radiusKm.toLocaleString('tr-TR')} km`,
        `Uydu sayısı: ${p.moons}`,
        `Tür: ${p.kind === 'karasal' ? 'karasal (kayaç)' : 'gaz devi'}`,
      ]);
    },
  };
};

// ---------------------------------------------------------------- Mevsimler
const seasons: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x020617);
  stage.camera.position.set(0, 16, 26);
  stars(stage);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.08));
  stage.scene.add(new THREE.PointLight(0xffffff, 4, 0, 0));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  stage.scene.add(sun);

  const R = 14;
  const orbit = new THREE.Mesh(new THREE.RingGeometry(R - 0.05, R + 0.05, 128), new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide }));
  orbit.rotation.x = -Math.PI / 2;
  stage.scene.add(orbit);

  // Earth: tilt group (fixed direction in space) → spin group → sphere with latitude lines.
  const earthPos = new THREE.Group();
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 32), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.9 }));
  spin.add(earth);
  // Land patches so rotation is visible.
  for (let i = 0; i < 9; i++) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.4 + Math.random() * 0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
    const v = new THREE.Vector3().setFromSphericalCoords(1.22, 0.5 + Math.random() * 2.1, i * 0.7);
    patch.position.copy(v);
    spin.add(patch);
  }
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.6), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  tilt.add(axis);
  const equator = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  equator.rotation.x = Math.PI / 2;
  tilt.add(equator);
  const north = label('K', '#f8fafc', 0.6);
  north.position.y = 2.7;
  tilt.add(north);
  tilt.add(spin);
  earthPos.add(tilt);
  stage.scene.add(earthPos);

  let tiltDeg = 23.5;
  let angle = 0; // 0 = 21 Haziran
  let speed = 0.25; // radians per second around the Sun
  let playing = true;
  // The axis keeps one direction in space: the north pole leans toward +x, so it
  // faces the Sun when the Earth is at −x (angle 0, 21 Haziran).
  const applyTilt = () => {
    tilt.rotation.z = -THREE.MathUtils.degToRad(tiltDeg);
  };
  applyTilt();
  api.info('Nasıl çalışır?', 'Dünya hem kendi ekseni çevresinde döner (gece-gündüz) hem de Güneş’in çevresinde dolanır (yıl). Eksen eğik olduğu için yıl boyunca ışıkların geliş açısı değişir; mevsimler bu yüzden oluşur.');

  return {
    update(dt) {
      if (playing) angle = (angle + dt * speed) % (Math.PI * 2);
      // At angle 0 the Earth sits at −x so its north pole (tilted toward +x) leans toward the Sun.
      earthPos.position.set(-Math.cos(angle) * R, 0, Math.sin(angle) * R);
      spin.rotation.y += dt * 2.5;
      const s = northSeason(angle, tiltDeg);
      const kd = keyDate(angle);
      api.status(`Kuzey yarım küre: ${s}${s !== 'Mevsim yok' ? ` · Güney yarım küre: ${({ Yaz: 'Kış', Kış: 'Yaz', Sonbahar: 'İlkbahar', İlkbahar: 'Sonbahar' } as Record<string, string>)[s]}` : ''}${kd ? ` · ${kd}` : ''}`);
    },
    set(k, v) {
      if (k === 'tilt') {
        tiltDeg = Number(v);
        applyTilt();
      }
      if (k === 'speed') speed = Number(v);
      if (k === 'play') playing = !!v;
      if (k === 'jump') angle = Number(v);
    },
  };
};

// ---------------------------------------------------------------- Hücre
const cell: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0xf1f5f9);
  stage.camera.position.set(0, 6, 22);
  stage.scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.6));
  const dir = new THREE.DirectionalLight(0xffffff, 1.4);
  dir.position.set(8, 12, 10);
  stage.scene.add(dir);

  const byId = Object.fromEntries(ORGANELLES.map((o) => [o.id, o]));
  const tag = (o: THREE.Object3D, id: string) => {
    o.userData = { organelle: byId[id] };
    stage.pickables.push(o);
    return o;
  };
  const mat = (id: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color: byId[id].color, roughness: 0.6, ...extra });

  const membrane = tag(
    new THREE.Mesh(new THREE.SphereGeometry(8, 64, 48), mat('zar', { transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })),
    'zar'
  );
  membrane.renderOrder = 5;
  const cyto = tag(new THREE.Mesh(new THREE.SphereGeometry(7.85, 48, 32), mat('sitoplazma', { transparent: true, opacity: 0.12, depthWrite: false })), 'sitoplazma');
  stage.scene.add(cyto, membrane);

  const nucleus = tag(new THREE.Group(), 'cekirdek');
  nucleus.add(new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 32), mat('cekirdek', { transparent: true, opacity: 0.85 })));
  nucleus.add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 16), new THREE.MeshStandardMaterial({ color: 0x4c1d95 })));
  stage.scene.add(nucleus);

  const place = (r: number) => new THREE.Vector3().randomDirection().multiplyScalar(r);
  const spinning: THREE.Object3D[] = [];

  for (let i = 0; i < 6; i++) {
    const m = tag(new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.4, 8, 16), mat('mitokondri')), 'mitokondri');
    m.position.copy(place(4 + Math.random() * 2.5));
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    stage.scene.add(m);
    spinning.push(m);
  }
  for (let i = 0; i < 40; i++) {
    const r = tag(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat('ribozom')), 'ribozom');
    r.position.copy(place(3 + Math.random() * 4.3));
    stage.scene.add(r);
  }
  const golgi = tag(new THREE.Group(), 'golgi');
  for (let i = 0; i < 5; i++) {
    const disc = new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.14, 8, 32, Math.PI * 1.2), mat('golgi'));
    disc.position.y = i * 0.32;
    golgi.add(disc);
  }
  golgi.position.set(4.2, -1.5, 2);
  golgi.rotation.set(1.2, 0.3, 0.5);
  stage.scene.add(golgi);

  const er = tag(new THREE.Group(), 'er');
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(3 + i * 0.5, 0.1, 8, 64, Math.PI * 0.9), mat('er'));
    t.rotation.set(0.4 + i * 0.1, i * 0.4, 0);
    er.add(t);
  }
  stage.scene.add(er);

  for (let i = 0; i < 4; i++) {
    const l = tag(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), mat('lizozom')), 'lizozom');
    l.position.copy(place(5 + Math.random() * 2));
    stage.scene.add(l);
  }
  for (let i = 0; i < 2; i++) {
    const k = tag(new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), mat('koful', { transparent: true, opacity: 0.8 })), 'koful');
    k.position.copy(place(5.5));
    stage.scene.add(k);
  }
  const centro = tag(new THREE.Group(), 'sentrozom');
  for (const rot of [0, Math.PI / 2]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 12), mat('sentrozom'));
    c.rotation.z = rot;
    centro.add(c);
  }
  centro.position.set(-2.8, 2.8, 1.5);
  stage.scene.add(centro);

  // Pick through the membrane: inner organelles first, membrane/sitoplazma last.
  stage.pickables.sort((a, b) => Number(a === membrane || a === cyto) - Number(b === membrane || b === cyto));

  let highlighted: THREE.Object3D | null = null;
  const glow = (o: THREE.Object3D | null, on: boolean) =>
    o?.traverse((c) => {
      const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && 'emissive' in m) m.emissive.setHex(on ? 0x444444 : 0x000000);
    });

  api.status('Bir organele dokun. Zarı gizleyip içeriyi daha iyi görebilirsin.');
  return {
    update(dt) {
      nucleus.rotation.y += dt * 0.15;
      spinning.forEach((m) => (m.rotation.y += dt * 0.4));
    },
    set(k, v) {
      if (k === 'membrane') {
        membrane.visible = !!v;
        cyto.visible = !!v;
      }
    },
    pick(o) {
      const info = o.userData['organelle'] as (typeof ORGANELLES)[number] | undefined;
      if (!info) return;
      glow(highlighted, false);
      highlighted = o;
      glow(o, true);
      api.info(info.name, info.job);
    },
  };
};

// ---------------------------------------------------------------- Geometrik cisimler
const solids: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0xf8fafc);
  stage.camera.position.set(5, 4, 7);
  stage.scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.4));
  const d = new THREE.DirectionalLight(0xffffff, 1.6);
  d.position.set(5, 8, 6);
  stage.scene.add(d);
  const grid = new THREE.GridHelper(12, 12, 0xcbd5e1, 0xe2e8f0);
  grid.position.y = -1.6;
  stage.scene.add(grid);

  const holder = new THREE.Group();
  stage.scene.add(holder);
  let wire = false;
  let current = 'kup';

  const geometry = (id: string): THREE.BufferGeometry => {
    switch (id) {
      case 'kup':
        return new THREE.BoxGeometry(2.4, 2.4, 2.4);
      case 'kare-prizma':
        return new THREE.BoxGeometry(2, 3.2, 2);
      case 'ucgen-prizma':
        return new THREE.CylinderGeometry(1.6, 1.6, 3, 3, 1);
      case 'kare-piramit':
        return new THREE.ConeGeometry(1.9, 3, 4, 1);
      case 'silindir':
        return new THREE.CylinderGeometry(1.4, 1.4, 3, 64, 1);
      case 'koni':
        return new THREE.ConeGeometry(1.6, 3, 64, 1);
      default:
        return new THREE.SphereGeometry(1.7, 64, 48);
    }
  };

  const show = (id: string) => {
    current = id;
    holder.clear();
    const g = geometry(id);
    const info = SOLIDS.find((s) => s.id === id)!;
    const mesh = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ color: 0x818cf8, roughness: 0.45, transparent: true, opacity: wire ? 0.15 : 0.9, side: THREE.DoubleSide })
    );
    if (id === 'kare-piramit') mesh.rotation.y = Math.PI / 4;
    holder.add(mesh);
    if (info.polyhedron) {
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 1), new THREE.LineBasicMaterial({ color: 0x1e1b4b }));
      edges.rotation.copy(mesh.rotation);
      holder.add(edges);
      // Vertices as dots.
      const pos = g.getAttribute('position');
      const seen = new Set<string>();
      for (let i = 0; i < pos.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyEuler(mesh.rotation);
        const key = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
        dot.position.copy(v);
        holder.add(dot);
      }
    }
    api.info(
      info.name,
      info.note,
      info.polyhedron
        ? [`Köşe: ${info.vertices}`, `Ayrıt: ${info.edges}`, `Yüz: ${info.faces}`, `Köşe − Ayrıt + Yüz = ${info.vertices - info.edges + info.faces}`, info.volume]
        : [info.volume]
    );
  };
  show('kup');
  api.status('Cismi çevir, yakınlaş. Kırmızı noktalar köşeler, koyu çizgiler ayrıtlardır.');

  return {
    update(dt) {
      holder.rotation.y += dt * 0.3;
    },
    set(k, v) {
      if (k === 'solid') show(String(v));
      if (k === 'wire') {
        wire = !!v;
        show(current);
      }
    },
  };
};

// ---------------------------------------------------------------- Atom modeli
const atom: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x0f172a);
  stage.camera.position.set(0, 7, 24);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.4);
  d.position.set(5, 10, 8);
  stage.scene.add(d);

  const root = new THREE.Group();
  stage.scene.add(root);
  const electrons: { mesh: THREE.Object3D; r: number; a: number; speed: number; tilt: THREE.Group }[] = [];

  const build = (z: number) => {
    root.clear();
    electrons.length = 0;
    const el = ELEMENTS[z - 1];
    const n = NEUTRONS[z - 1];
    const nucleus = new THREE.Group();
    const total = z + n;
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const nMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 });
    const nr = 0.28 * Math.cbrt(total) + 0.1;
    for (let i = 0; i < total; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), i < z ? pMat : nMat);
      s.position.copy(new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * nr));
      nucleus.add(s);
    }
    root.add(nucleus);

    const sh = shells(z);
    sh.forEach((count, k) => {
      const r = 2.6 + k * 2.1;
      const tilt = new THREE.Group();
      tilt.rotation.set(0.35 * k, 0, 0.25 * k);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 128), new THREE.MeshBasicMaterial({ color: 0x475569 }));
      ring.rotation.x = Math.PI / 2;
      tilt.add(ring);
      for (let i = 0; i < count; i++) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e }));
        tilt.add(e);
        electrons.push({ mesh: e, r, a: (i / count) * Math.PI * 2, speed: 1.4 / (k + 1), tilt });
      }
      root.add(tilt);
    });
    const tag = label(`${el.symbol} · ${el.name}`, '#f8fafc', 1.1);
    tag.position.set(0, 2.6 + sh.length * 2.1 + 0.6, 0);
    root.add(tag);
    const pg = periodAndGroup(z);
    api.info(`${el.name} (${el.symbol})`, `Atom numarası ${z}: çekirdekte ${z} proton var, nötr atomda ${z} elektron bulunur.`, [
      `Proton: ${z} · Nötron (yaygın izotop): ${n}`,
      `Elektron dizilimi: ${sh.join(' - ')}`,
      `Katman sayısı (periyot): ${pg.period}`,
      `Son katmandaki elektron (grup): ${pg.group}A`,
    ]);
  };
  build(6);
  api.status('Kırmızı: proton, gri: nötron, mavi: elektron. Ölçekler gerçek değildir.');

  return {
    update(dt) {
      for (const e of electrons) {
        e.a += dt * e.speed;
        e.mesh.position.set(Math.cos(e.a) * e.r, 0, Math.sin(e.a) * e.r);
      }
      root.rotation.y += dt * 0.08;
    },
    set(k, v) {
      if (k === 'z') build(Math.max(1, Math.min(20, Number(v))));
    },
  };
};

export const SCENES: Record<string, Factory> = {
  'gunes-sistemi': solarSystem,
  mevsimler: seasons,
  hucre: cell,
  'geometrik-cisimler': solids,
  'atom-modeli': atom,
  'dna-sarmali': dnaHelix,
  'dalga-laboratuvari': waveLab,
  '3b-fonksiyon-yuzeyi': mathSurfaces,
  'manyetik-alan': magneticField,
  'kimyasal-molekuller': molecules3d,
  'dunya-katmanlari': earthLayers,
  'fraktal-agac': fractalGarden,
  'kalp-dolasim': heartCirculation,
  'elektrik-devresi': electricCircuit,
  'optik-prizma': opticPrism,
  'ay-evreleri': moonPhases,
};
