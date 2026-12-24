// OTOMATIK KOPYA: OdivonSchool/src/app/features/games/adventure3d/heroes3d.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { CostumeId, HeroId } from '../../../games/adventure3d';

/**
 * Original Odivon heroes built from simple shapes (no model files to load),
 * with a small hand-written animator: idle, run, jump, cheer, sad, fall.
 */

/** talk, point and think are the Kahramanla Ders poses. */
export type HeroPose = 'idle' | 'run' | 'jump' | 'cheer' | 'sad' | 'fall' | 'talk' | 'point' | 'think';

const mat = (color: number | string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...opts });

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

/** A limb that swings from its top: pivot group at the joint, mesh hanging below. */
function limb(geo: THREE.BufferGeometry, m: THREE.Material, length: number, x: number, y: number, z = 0): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  const part = mesh(geo, m, 0, -length / 2, 0);
  pivot.add(part);
  return pivot;
}

function eye(white: THREE.Material, pupil: THREE.Material, x: number, y: number, z: number, r = 0.12): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(mesh(new THREE.SphereGeometry(r, 16, 12), white));
  const p = mesh(new THREE.SphereGeometry(r * 0.55, 12, 10), pupil, 0, 0, r * 0.62);
  g.add(p);
  const glint = mesh(new THREE.SphereGeometry(r * 0.18, 8, 6), white, r * 0.18, r * 0.2, r * 0.95);
  g.add(glint);
  return g;
}

interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  eyes: THREE.Group[];
  tail?: THREE.Object3D;
  extra?: THREE.Object3D; // antenna / ears that wiggle
  /** Costume anchors: top of the head (head space), back of the body and shoulder height (body space). */
  hatY: number;
  backZ: number;
  shoulderY: number;
  wings?: THREE.Object3D[];
}

const WHITE = () => mat(0xffffff, { roughness: 0.3 });
const DARK = () => mat(0x1e293b, { roughness: 0.3 });

function buildOdi(): Rig {
  const blue = mat(0x3b82f6);
  const light = mat(0xe0f2fe);
  const visor = mat(0x0f172a, { roughness: 0.15, metalness: 0.3 });
  const glow = mat(0x67e8f9, { emissive: 0x22d3ee, emissiveIntensity: 0.9 });
  const orange = mat(0xf97316);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.95;
  root.add(body);
  const torso = mesh(new THREE.CapsuleGeometry(0.42, 0.35, 6, 16), blue);
  body.add(torso);
  body.add(mesh(new THREE.CircleGeometry(0.22, 20), light, 0, 0.02, 0.43));
  body.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), orange, 0, 0.05, 0.45));
  const head = new THREE.Group();
  head.position.y = 0.78;
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.46, 24, 18), light);
  skull.scale.set(1.1, 0.9, 1);
  head.add(skull);
  const face = mesh(new THREE.SphereGeometry(0.42, 24, 16, Math.PI / 2 - Math.PI / 2.6, Math.PI / 1.3, Math.PI / 3.2, Math.PI / 2.6), visor);
  face.scale.set(1.1, 0.9, 1.06);
  (face.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  head.add(face);
  const eyes = [-0.15, 0.15].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.03, 0.39);
    g.add(mesh(new THREE.CapsuleGeometry(0.055, 0.08, 4, 10), glow));
    head.add(g);
    return g;
  });
  const antenna = new THREE.Group();
  antenna.position.y = 0.4;
  antenna.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), DARK(), 0, 0.12, 0));
  antenna.add(mesh(new THREE.SphereGeometry(0.08, 12, 10), orange, 0, 0.27, 0));
  head.add(antenna);
  const armGeo = new THREE.CapsuleGeometry(0.1, 0.38, 4, 10);
  const armL = limb(armGeo, blue, 0.55, -0.5, 0.2);
  const armR = limb(armGeo, blue, 0.55, 0.5, 0.2);
  [armL, armR].forEach((a) => a.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), light, 0, -0.6, 0)));
  body.add(armL, armR);
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.3, 4, 10);
  const legL = limb(legGeo, mat(0x1d4ed8), 0.5, -0.2, -0.45);
  const legR = limb(legGeo, mat(0x1d4ed8), 0.5, 0.2, -0.45);
  body.add(legL, legR);
  return { root, body, head, armL, armR, legL, legR, eyes, extra: antenna, hatY: 0.42, backZ: -0.44, shoulderY: 0.3 };
}

function buildFistik(): Rig {
  const fur = mat(0xd97706);
  const cream = mat(0xfef3c7);
  const darkFur = mat(0x92400e);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.9;
  root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.45, 24, 18), fur);
  torso.scale.set(0.95, 1.1, 0.9);
  body.add(torso);
  const belly = mesh(new THREE.SphereGeometry(0.3, 20, 14), cream, 0, -0.05, 0.22);
  belly.scale.set(1, 1.2, 0.6);
  body.add(belly);
  const head = new THREE.Group();
  head.position.y = 0.72;
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.42, 24, 18), fur));
  const muzzle = mesh(new THREE.SphereGeometry(0.2, 16, 12), cream, 0, -0.12, 0.3);
  muzzle.scale.set(1.2, 0.8, 0.9);
  head.add(muzzle);
  head.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), DARK(), 0, -0.06, 0.48));
  const ears = new THREE.Group();
  [-0.22, 0.22].forEach((x) => {
    const e = mesh(new THREE.ConeGeometry(0.11, 0.28, 12), darkFur, x, 0.42, 0);
    e.rotation.z = -x * 0.8;
    ears.add(e);
  });
  head.add(ears);
  const eyes = [-0.16, 0.16].map((x) => {
    const e = eye(WHITE(), DARK(), x, 0.08, 0.32, 0.1);
    head.add(e);
    return e;
  });
  const armGeo = new THREE.CapsuleGeometry(0.08, 0.28, 4, 10);
  const armL = limb(armGeo, fur, 0.42, -0.4, 0.15, 0.1);
  const armR = limb(armGeo, fur, 0.42, 0.4, 0.15, 0.1);
  body.add(armL, armR);
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.22, 4, 10);
  const legL = limb(legGeo, darkFur, 0.4, -0.2, -0.42);
  const legR = limb(legGeo, darkFur, 0.4, 0.2, -0.42);
  body.add(legL, legR);
  // Big curly tail: a chain of spheres along an S curve.
  const tail = new THREE.Group();
  tail.position.set(0, -0.25, -0.36);
  tail.scale.setScalar(0.72);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const r = 0.16 + Math.sin(t * Math.PI) * 0.12;
    const s = mesh(new THREE.SphereGeometry(r, 14, 10), i % 2 ? fur : darkFur, 0, t * 1.2, -0.25 - Math.sin(t * Math.PI * 1.2) * 0.35);
    tail.add(s);
  }
  body.add(tail);
  return { root, body, head, armL, armR, legL, legR, eyes, tail, extra: ears, hatY: 0.4, backZ: -0.42, shoulderY: 0.3 };
}

function buildPamuk(): Rig {
  const wool = mat(0xffffff, { roughness: 0.9 });
  const face = mat(0x475569);
  const pink = mat(0xf9a8d4);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.95;
  root.add(body);
  // Fluffy body: a cloud of spheres.
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 0.45], [0.3, 0.12, 0.05, 0.3], [-0.3, 0.12, 0.05, 0.3], [0.25, -0.18, 0.1, 0.28], [-0.25, -0.18, 0.1, 0.28],
    [0, 0.3, 0, 0.3], [0, -0.05, 0.3, 0.28], [0, 0.05, -0.32, 0.3], [0.32, 0, -0.2, 0.26], [-0.32, 0, -0.2, 0.26],
  ];
  puffs.forEach(([x, y, z, r]) => body.add(mesh(new THREE.SphereGeometry(r, 16, 12), wool, x, y, z)));
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.15);
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.3, 20, 16), face);
  skull.scale.set(1, 1.15, 1);
  head.add(skull);
  [[-0.14, 0.26], [0, 0.32], [0.14, 0.26]].forEach(([x, y]) => head.add(mesh(new THREE.SphereGeometry(0.14, 12, 10), wool, x, y, 0)));
  const ears = new THREE.Group();
  [-1, 1].forEach((s) => {
    const e = mesh(new THREE.SphereGeometry(0.12, 12, 10), face, s * 0.33, 0.08, -0.02);
    e.scale.set(1.6, 0.6, 0.8);
    ears.add(e);
    const inner = mesh(new THREE.SphereGeometry(0.07, 10, 8), pink, s * 0.36, 0.08, 0.04);
    inner.scale.set(1.6, 0.5, 0.5);
    ears.add(inner);
  });
  head.add(ears);
  head.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), pink, 0, -0.14, 0.28));
  const eyes = [-0.11, 0.11].map((x) => {
    const e = eye(WHITE(), DARK(), x, 0.04, 0.24, 0.085);
    head.add(e);
    return e;
  });
  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.5, 10);
  const armL = limb(legGeo, face, 0.5, -0.28, -0.2, 0.22);
  const armR = limb(legGeo, face, 0.5, 0.28, -0.2, 0.22);
  const legL = limb(legGeo, face, 0.5, -0.24, -0.3, -0.2);
  const legR = limb(legGeo, face, 0.5, 0.24, -0.3, -0.2);
  body.add(armL, armR, legL, legR);
  // Lower the front legs so all four feet touch the ground.
  armL.position.y = armR.position.y = -0.3;
  const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), wool, 0, 0.1, -0.5);
  body.add(tail);
  return { root, body, head, armL, armR, legL, legR, eyes, tail, extra: ears, hatY: 0.46, backZ: -0.55, shoulderY: 0.32 };
}

function buildKurbi(): Rig {
  const green = mat(0x22c55e);
  const lime = mat(0xbef264);
  const dark = mat(0x15803d);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.7;
  root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.5, 24, 18), green);
  torso.scale.set(1.1, 0.85, 0.95);
  body.add(torso);
  const belly = mesh(new THREE.SphereGeometry(0.36, 20, 14), lime, 0, -0.08, 0.25);
  belly.scale.set(1.1, 0.9, 0.6);
  body.add(belly);
  const head = new THREE.Group();
  head.position.y = 0.42;
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.42, 24, 18), green);
  skull.scale.set(1.25, 0.75, 1);
  head.add(skull);
  const eyes = [-0.24, 0.24].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.28, 0.1);
    g.add(mesh(new THREE.SphereGeometry(0.17, 16, 12), green));
    const e = eye(WHITE(), DARK(), 0, 0.03, 0.08, 0.13);
    g.add(e);
    head.add(g);
    return g;
  });
  // Smile
  const smile = mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24, Math.PI), dark, 0, -0.02, 0.38);
  smile.rotation.z = Math.PI;
  head.add(smile);
  [-0.3, 0.3].forEach((x) => head.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xfda4af), x, -0.05, 0.33)));
  const armGeo = new THREE.CapsuleGeometry(0.08, 0.3, 4, 10);
  const armL = limb(armGeo, green, 0.45, -0.52, 0.05, 0.1);
  const armR = limb(armGeo, green, 0.45, 0.52, 0.05, 0.1);
  body.add(armL, armR);
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.18, 4, 10);
  const legL = limb(legGeo, dark, 0.35, -0.3, -0.32);
  const legR = limb(legGeo, dark, 0.35, 0.3, -0.32);
  [legL, legR].forEach((l, i) => {
    const foot = mesh(new THREE.SphereGeometry(0.14, 12, 8), dark, (i ? 1 : -1) * 0.05, -0.38, 0.1);
    foot.scale.set(1.3, 0.4, 1.5);
    l.add(foot);
  });
  body.add(legL, legR);
  return { root, body, head, armL, armR, legL, legR, eyes, hatY: 0.52, backZ: -0.5, shoulderY: 0.15 };
}

function buildTospi(): Rig {
  const skin = mat(0x84cc16);
  const shellM = mat(0x15803d, { flatShading: true });
  const rim = mat(0xfacc15);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.75;
  root.add(body);
  const belly = mesh(new THREE.SphereGeometry(0.42, 20, 14), mat(0xfef08a));
  belly.scale.set(1, 1.05, 0.8);
  body.add(belly);
  const shell = mesh(new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), shellM, 0, -0.1, -0.12);
  shell.rotation.x = -Math.PI / 2.4;
  shell.scale.set(1, 1, 0.9);
  body.add(shell);
  const band = mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 24), rim, 0, -0.06, -0.12);
  band.rotation.x = Math.PI / 2 - Math.PI / 2.4;
  body.add(band);
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.05);
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.36, 20, 16), skin));
  const eyes = [-0.13, 0.13].map((x) => {
    const e = eye(WHITE(), DARK(), x, 0.06, 0.28, 0.1);
    head.add(e);
    return e;
  });
  const smile = mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 16, Math.PI), DARK(), 0, -0.1, 0.32);
  smile.rotation.z = Math.PI;
  head.add(smile);
  const limbGeo = new THREE.CapsuleGeometry(0.11, 0.2, 4, 10);
  const armL = limb(limbGeo, skin, 0.38, -0.42, 0.12, 0.05);
  const armR = limb(limbGeo, skin, 0.38, 0.42, 0.12, 0.05);
  const legL = limb(limbGeo, skin, 0.38, -0.2, -0.35);
  const legR = limb(limbGeo, skin, 0.38, 0.2, -0.35);
  body.add(armL, armR, legL, legR);
  return { root, body, head, armL, armR, legL, legR, eyes, hatY: 0.36, backZ: -0.62, shoulderY: 0.25 };
}

function buildPonpon(): Rig {
  const black = mat(0x1e293b);
  const white = mat(0xffffff);
  const orange = mat(0xf97316);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.5, 24, 18), black);
  torso.scale.set(0.9, 1.15, 0.85);
  body.add(torso);
  const front = mesh(new THREE.SphereGeometry(0.4, 20, 16), white, 0, -0.05, 0.16);
  front.scale.set(0.85, 1.1, 0.75);
  body.add(front);
  const head = new THREE.Group();
  head.position.y = 0.62;
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.34, 20, 16), black));
  const face = mesh(new THREE.SphereGeometry(0.26, 16, 12), white, 0, -0.03, 0.14);
  face.scale.set(1.1, 0.9, 0.8);
  head.add(face);
  const beak = mesh(new THREE.ConeGeometry(0.08, 0.2, 10), orange, 0, -0.06, 0.38);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);
  const eyes = [-0.11, 0.11].map((x) => {
    const e = eye(WHITE(), DARK(), x, 0.06, 0.29, 0.07);
    head.add(e);
    return e;
  });
  const flipper = new THREE.BoxGeometry(0.1, 0.5, 0.22);
  const armL = limb(flipper, black, 0.5, -0.46, 0.2);
  const armR = limb(flipper, black, 0.5, 0.46, 0.2);
  const footGeo = new THREE.BoxGeometry(0.2, 0.08, 0.3);
  const legL = limb(footGeo, orange, 0.5, -0.18, -0.42);
  const legR = limb(footGeo, orange, 0.5, 0.18, -0.42);
  [legL, legR].forEach((l) => (l.children[0].position.set(0, -0.3, 0.08)));
  body.add(armL, armR, legL, legR);
  return { root, body, head, armL, armR, legL, legR, eyes, hatY: 0.33, backZ: -0.44, shoulderY: 0.3 };
}

function buildBilge(): Rig {
  const brown = mat(0x92400e);
  const tan = mat(0xfde68a);
  const amber = mat(0xf59e0b);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.5, 24, 18), brown);
  torso.scale.set(1, 1.1, 0.9);
  body.add(torso);
  const chest = mesh(new THREE.SphereGeometry(0.34, 20, 14), tan, 0, -0.08, 0.22);
  chest.scale.set(1, 1.15, 0.6);
  body.add(chest);
  const head = new THREE.Group();
  head.position.y = 0.6;
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.42, 24, 18), brown);
  skull.scale.set(1.15, 0.95, 1);
  head.add(skull);
  const ears = new THREE.Group();
  [-1, 1].forEach((side) => {
    const tuft = mesh(new THREE.ConeGeometry(0.1, 0.3, 8), brown, side * 0.3, 0.38, 0);
    tuft.rotation.z = -side * 0.4;
    ears.add(tuft);
  });
  head.add(ears);
  const eyes = [-0.17, 0.17].map((x) => {
    const disc = mesh(new THREE.CircleGeometry(0.17, 20), tan, x, 0.03, 0.39);
    head.add(disc);
    const e = eye(WHITE(), mat(0x0f172a), x, 0.03, 0.36, 0.12);
    head.add(e);
    return e;
  });
  const beak = mesh(new THREE.ConeGeometry(0.06, 0.16, 8), amber, 0, -0.12, 0.42);
  beak.rotation.x = Math.PI / 2 + 0.4;
  head.add(beak);
  const wingGeo = new THREE.SphereGeometry(0.22, 12, 10);
  const armL = limb(wingGeo, brown, 0.5, -0.5, 0.25);
  const armR = limb(wingGeo, brown, 0.5, 0.5, 0.25);
  [armL, armR].forEach((a) => a.children[0].scale.set(0.45, 1.3, 0.9));
  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6);
  const legL = limb(legGeo, amber, 0.35, -0.18, -0.48);
  const legR = limb(legGeo, amber, 0.35, 0.18, -0.48);
  body.add(armL, armR, legL, legR);
  return { root, body, head, armL, armR, legL, legR, eyes, extra: ears, hatY: 0.4, backZ: -0.48, shoulderY: 0.3 };
}

function buildAlev(): Rig {
  const red = mat(0xef4444);
  const cream = mat(0xfed7aa);
  const horn = mat(0xfef3c7);
  const wingM = mat(0xf97316, { side: THREE.DoubleSide });
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.46, 24, 18), red);
  torso.scale.set(1, 1.1, 0.95);
  body.add(torso);
  const belly = mesh(new THREE.SphereGeometry(0.32, 20, 14), cream, 0, -0.06, 0.22);
  belly.scale.set(1, 1.2, 0.6);
  body.add(belly);
  const head = new THREE.Group();
  head.position.y = 0.66;
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.4, 24, 18), red));
  const snout = mesh(new THREE.SphereGeometry(0.22, 16, 12), cream, 0, -0.1, 0.3);
  snout.scale.set(1.2, 0.8, 1);
  head.add(snout);
  const ears = new THREE.Group();
  [-1, 1].forEach((side) => {
    const h = mesh(new THREE.ConeGeometry(0.07, 0.3, 8), horn, side * 0.2, 0.4, -0.05);
    h.rotation.z = -side * 0.35;
    ears.add(h);
  });
  head.add(ears);
  const eyes = [-0.16, 0.16].map((x) => {
    const e = eye(WHITE(), DARK(), x, 0.1, 0.3, 0.1);
    head.add(e);
    return e;
  });
  const armGeo = new THREE.CapsuleGeometry(0.09, 0.25, 4, 10);
  const armL = limb(armGeo, red, 0.42, -0.45, 0.15, 0.1);
  const armR = limb(armGeo, red, 0.42, 0.45, 0.15, 0.1);
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.2, 4, 10);
  const legL = limb(legGeo, red, 0.38, -0.2, -0.42);
  const legR = limb(legGeo, red, 0.38, 0.2, -0.42);
  body.add(armL, armR, legL, legR);
  const tail = new THREE.Group();
  tail.position.set(0, -0.3, -0.4);
  for (let i = 0; i < 5; i++) tail.add(mesh(new THREE.SphereGeometry(0.16 - i * 0.025, 12, 10), red, 0, -i * 0.04, -i * 0.17));
  tail.add(mesh(new THREE.ConeGeometry(0.1, 0.2, 4), horn, 0, -0.2, -0.9));
  body.add(tail);
  const wings = [-1, 1].map((side) => {
    const w = new THREE.Group();
    w.position.set(side * 0.2, 0.25, -0.38);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * 0.7, 0.35);
    shape.lineTo(side * 0.6, -0.05);
    shape.lineTo(side * 0.45, 0.05);
    shape.lineTo(side * 0.3, -0.15);
    shape.lineTo(0, 0);
    const m = mesh(new THREE.ShapeGeometry(shape), wingM);
    w.add(m);
    body.add(w);
    return w;
  });
  return { root, body, head, armL, armR, legL, legR, eyes, tail, extra: ears, wings, hatY: 0.4, backZ: -0.44, shoulderY: 0.3 };
}

/** Puts a costume on a rig. */
function dress(rig: Rig, costume: CostumeId): THREE.Object3D | null {
  switch (costume) {
    case 'sapka': {
      const g = new THREE.Group();
      const cone = mesh(new THREE.ConeGeometry(0.18, 0.42, 16), mat(0xec4899), 0, 0.2, 0);
      g.add(cone);
      [0.06, 0.18].forEach((y, i) => g.add(mesh(new THREE.TorusGeometry(0.16 - y * 0.55, 0.02, 6, 20), mat(i ? 0xfacc15 : 0x22d3ee), 0, y, 0)));
      (g.children.slice(1) as THREE.Mesh[]).forEach((t) => (t.rotation.x = Math.PI / 2));
      g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xfacc15), 0, 0.43, 0));
      g.position.set(0.06, rig.hatY - 0.04, 0);
      g.rotation.z = -0.2;
      rig.head.add(g);
      return g;
    }
    case 'gozluk': {
      const g = new THREE.Group();
      const frame = mat(0x1e293b, { metalness: 0.4 });
      for (const e of rig.eyes) {
        const p = new THREE.Vector3();
        e.getWorldPosition(p);
        rig.head.worldToLocal(p);
        const ring = mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 20), frame, p.x, p.y, p.z + 0.1);
        g.add(ring);
      }
      if (g.children.length === 2) {
        const [a, b] = g.children;
        const bridge = mesh(new THREE.CylinderGeometry(0.015, 0.015, Math.abs(b.position.x - a.position.x) - 0.24, 6), frame, (a.position.x + b.position.x) / 2, a.position.y, a.position.z);
        bridge.rotation.z = Math.PI / 2;
        g.add(bridge);
      }
      rig.head.add(g);
      return g;
    }
    case 'pelerin': {
      const g = new THREE.Group();
      g.position.set(0, rig.shoulderY + 0.05, rig.backZ);
      const cape = mesh(new THREE.PlaneGeometry(0.8, 0.95, 1, 6), mat(0xdc2626, { side: THREE.DoubleSide }), 0, -0.47, -0.02);
      g.add(cape);
      g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xfacc15), 0, 0, 0.04));
      g.rotation.x = 0.2;
      g.userData['cape'] = true;
      rig.body.add(g);
      return g;
    }
    case 'kep': {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 16), mat(0x1e293b), 0, 0.04, 0));
      const board = mesh(new THREE.BoxGeometry(0.56, 0.03, 0.56), mat(0x1e293b), 0, 0.12, 0);
      board.rotation.y = Math.PI / 4;
      g.add(board);
      g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), mat(0xfacc15), 0.2, 0.02, 0.2));
      g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xfacc15), 0.2, -0.1, 0.2));
      g.position.y = rig.hatY - 0.02;
      rig.head.add(g);
      return g;
    }
    case 'canta': {
      const g = new THREE.Group();
      g.add(mesh(new THREE.BoxGeometry(0.5, 0.55, 0.22), mat(0x2563eb), 0, 0, 0));
      g.add(mesh(new THREE.BoxGeometry(0.4, 0.2, 0.08), mat(0x60a5fa), 0, -0.1, -0.14));
      g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xfacc15), 0, 0.12, -0.12));
      g.position.set(0, rig.shoulderY - 0.25, rig.backZ - 0.08);
      rig.body.add(g);
      return g;
    }
    case 'tac': {
      const g = new THREE.Group();
      const gold = mat(0xfacc15, { metalness: 0.6, roughness: 0.3, emissive: 0xb45309, emissiveIntensity: 0.15 });
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20, 1, true), gold));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), gold, Math.sin(a) * 0.2, 0.12, Math.cos(a) * 0.2));
      }
      g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xef4444), 0, 0.02, 0.2));
      g.position.y = rig.hatY + 0.02;
      rig.head.add(g);
      return g;
    }
    case 'astronot': {
      const g = new THREE.Group();
      const glass = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2 });
      const helmet = mesh(new THREE.SphereGeometry(rig.hatY + 0.2, 24, 18), glass, 0, 0, 0);
      helmet.castShadow = false;
      g.add(helmet);
      const ring = mesh(new THREE.TorusGeometry(rig.hatY + 0.05, 0.05, 8, 24), mat(0xe2e8f0), 0, -rig.hatY + 0.02, 0);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      rig.head.add(g);
      return g;
    }
    default:
      return null;
  }
}

const BUILDERS: Record<HeroId, () => Rig> = {
  odi: buildOdi,
  fistik: buildFistik,
  pamuk: buildPamuk,
  kurbi: buildKurbi,
  tospi: buildTospi,
  ponpon: buildPonpon,
  bilge: buildBilge,
  alev: buildAlev,
};

/** An animated hero. Add `hero.root` to a scene and call `update(dt)` every frame. */
export class Hero3D {
  readonly root: THREE.Group;
  private rig: Rig;
  private pose: HeroPose = 'idle';
  private poseT = 0;
  private t = Math.random() * 10;
  private nextBlink = 2 + Math.random() * 2;
  private baseBodyY: number;

  private costumeObj: THREE.Object3D | null = null;
  private squash = 0;

  constructor(
    readonly id: HeroId,
    public costume: CostumeId = 'yok'
  ) {
    this.rig = BUILDERS[id]();
    this.root = this.rig.root;
    this.baseBodyY = this.rig.body.position.y;
    this.root.updateMatrixWorld(true);
    this.costumeObj = dress(this.rig, costume);
  }

  setCostume(c: CostumeId) {
    if (c === this.costume) return;
    this.costumeObj?.parent?.remove(this.costumeObj);
    this.costume = c;
    this.root.updateMatrixWorld(true);
    this.costumeObj = dress(this.rig, c);
  }

  get currentPose(): HeroPose {
    return this.pose;
  }

  /** A cartoon squash-and-stretch (a new line, a surprise). */
  nudge(amount = 1) {
    this.squash = Math.max(this.squash, amount);
  }

  setPose(p: HeroPose) {
    if (p === this.pose) return;
    this.pose = p;
    this.poseT = 0;
  }

  update(dt: number) {
    this.t += dt;
    this.poseT += dt;
    const { body, head, armL, armR, legL, legR, tail, extra } = this.rig;
    const t = this.t;
    const k = Math.min(1, dt * 12); // smoothing toward the target pose
    const target = { bodyY: 0, bodyRotX: 0, bodyRotZ: 0, headX: 0, headZ: 0, armL: 0, armR: 0, armLz: 0, armRz: 0, legL: 0, legR: 0, spin: 0 };

    switch (this.pose) {
      case 'idle':
        target.bodyY = Math.sin(t * 2.2) * 0.03;
        target.headZ = Math.sin(t * 1.1) * 0.06;
        target.armLz = 0.12 + Math.sin(t * 2.2) * 0.04;
        target.armRz = -0.12 - Math.sin(t * 2.2) * 0.04;
        break;
      case 'run': {
        const s = Math.sin(t * 13);
        target.bodyY = Math.abs(Math.cos(t * 13)) * 0.12;
        target.bodyRotX = 0.18;
        target.armL = s * 1.0;
        target.armR = -s * 1.0;
        target.legL = -s * 0.9;
        target.legR = s * 0.9;
        target.headX = -0.1;
        break;
      }
      case 'jump':
        target.armLz = 2.4;
        target.armRz = -2.4;
        target.legL = 0.5;
        target.legR = 0.5;
        target.bodyRotX = -0.1;
        break;
      case 'cheer': {
        const w = Math.sin(t * 14);
        target.bodyY = Math.abs(Math.sin(this.poseT * 7)) * 0.35;
        target.armLz = 2.6 + w * 0.25;
        target.armRz = -2.6 - w * 0.25;
        target.headZ = Math.sin(t * 7) * 0.15;
        target.spin = this.poseT < 0.6 ? this.poseT / 0.6 : 1;
        break;
      }
      case 'sad':
        target.headX = 0.45;
        target.bodyRotX = 0.15;
        target.armLz = 0.05;
        target.armRz = -0.05;
        target.headZ = Math.sin(t * 3) * 0.12;
        break;
      case 'talk': {
        // Explaining: small nods and both hands gesturing in turn.
        target.bodyY = Math.sin(t * 2.2) * 0.03;
        target.headX = Math.sin(t * 8) * 0.07;
        target.headZ = Math.sin(t * 1.6) * 0.08;
        target.armL = -0.45 + Math.sin(t * 4.5) * 0.3;
        target.armR = -0.45 - Math.sin(t * 4.5) * 0.3;
        target.armLz = 0.25;
        target.armRz = -0.25;
        break;
      }
      case 'point':
        // Right arm stretched toward what the hero shows.
        target.bodyY = Math.sin(t * 2.2) * 0.02;
        target.armR = -1.45 + Math.sin(t * 5) * 0.06;
        target.armRz = -0.35;
        target.armLz = 0.15;
        target.headZ = -0.12;
        break;
      case 'think':
        // Hand to the chin, head tilted, a slow sway.
        target.armR = -2.3;
        target.armRz = 0.55;
        target.armLz = 0.1;
        target.headZ = 0.22 + Math.sin(t * 1.5) * 0.05;
        target.headX = -0.12;
        break;
      case 'fall':
        target.bodyRotX = Math.min(1.3, this.poseT * 4);
        target.armL = -2.2;
        target.armR = -2.2;
        target.legL = 0.6;
        target.legR = 0.6;
        break;
    }

    const lerp = (a: number, b: number) => a + (b - a) * k;
    body.position.y = lerp(body.position.y, this.baseBodyY + target.bodyY);
    body.rotation.x = lerp(body.rotation.x, target.bodyRotX);
    head.rotation.x = lerp(head.rotation.x, target.headX);
    head.rotation.z = lerp(head.rotation.z, target.headZ);
    armL.rotation.x = lerp(armL.rotation.x, target.armL);
    armR.rotation.x = lerp(armR.rotation.x, target.armR);
    armL.rotation.z = lerp(armL.rotation.z, -target.armLz);
    armR.rotation.z = lerp(armR.rotation.z, -target.armRz);
    legL.rotation.x = lerp(legL.rotation.x, target.legL);
    legR.rotation.x = lerp(legR.rotation.x, target.legR);
    // A full happy spin once per cheer.
    body.rotation.y = this.pose === 'cheer' ? target.spin * Math.PI * 2 : lerp(body.rotation.y, 0);

    if (tail) tail.rotation.x = Math.sin(t * (this.pose === 'run' ? 10 : 3)) * 0.18;
    if (extra) extra.rotation.z = Math.sin(t * 4) * 0.08;
    const flap = this.pose === 'run' || this.pose === 'jump' || this.pose === 'cheer';
    if (this.costumeObj?.userData['cape']) this.costumeObj.rotation.x = 0.2 + (flap ? 0.5 + Math.sin(t * 10) * 0.15 : Math.sin(t * 2) * 0.05);
    this.rig.wings?.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(t * (flap ? 14 : 3)) * (flap ? 0.5 : 0.15))));

    if (this.squash > 0) {
      this.squash = Math.max(0, this.squash - dt * 2.4);
      const w = Math.sin((1 - this.squash) * Math.PI * 3) * this.squash * 0.14;
      body.scale.set(1 - w * 0.5, 1 + w, 1 - w * 0.5);
      if (this.squash === 0) body.scale.set(1, 1, 1);
    }

    // Blink
    this.nextBlink -= dt;
    const closing = this.nextBlink < 0.12 && this.nextBlink > 0;
    for (const e of this.rig.eyes) e.scale.y = closing ? 0.1 : 1;
    if (this.nextBlink <= 0) this.nextBlink = 2.2 + Math.random() * 2.5;
  }
}

/** Soft lights + shadows that suit every world. */
export function addLights(scene: THREE.Scene, shadowSize = 14): THREE.DirectionalLight {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88aa77, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera;
  c.left = c.bottom = -shadowSize;
  c.right = c.top = shadowSize;
  c.near = 1;
  c.far = 60;
  scene.add(sun, sun.target);
  return sun;
}

/** Bursts of little cubes for correct answers and splashes. */
export class Particles {
  private items: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  private geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  constructor(private scene: THREE.Scene) {}

  burst(at: THREE.Vector3, colors: number[], count = 26, speed = 5, gravity = true) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length] }));
      m.position.copy(at);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.4, Math.random() - 0.5).normalize();
      this.items.push({ m, v: dir.multiplyScalar(speed * (0.5 + Math.random() * 0.7)), life: gravity ? 1.4 : 0.8 });
      this.scene.add(m);
    }
  }

  update(dt: number) {
    this.items = this.items.filter((p) => {
      p.life -= dt;
      p.v.y -= 9 * dt;
      p.m.position.addScaledVector(p.v, dt);
      p.m.rotation.x += dt * 6;
      p.m.rotation.y += dt * 4;
      if (p.life <= 0) {
        this.scene.remove(p.m);
        (p.m.material as THREE.Material).dispose();
        return false;
      }
      return true;
    });
  }
}
