// OTOMATIK KOPYA: OdivonSchool/src/app/features/animations3d/scenes-more.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { Stage, label } from '@/features/anim3d/stage';
import type { SceneApi, SceneController } from './scenes';
import {
  EARTH_LAYERS,
  MOLECULES_3D,
  MoleculeId,
  fibonacciSpiralPoint,
} from '../../core/animations3d';

type Factory = (stage: Stage, api: SceneApi) => SceneController;

function ambientDots(stage: Stage, n = 220, spread = 44, color = 0x60a5fa) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stage.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.16, transparent: true, opacity: 0.5 })));
}

// ---------------------------------------------------------------- 3B Manyetik Alan & Pusula
export const magneticField: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x040814);
  stage.camera.position.set(0, 7, 15);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dl = new THREE.DirectionalLight(0xffffff, 1.3);
  dl.position.set(8, 12, 10);
  stage.scene.add(dl);
  ambientDots(stage, 180, 42, 0x38bdf8);

  const magnetGroup = new THREE.Group();
  stage.scene.add(magnetGroup);

  const northMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.3, metalness: 0.35 });
  const southMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1e3a8a, roughness: 0.3, metalness: 0.35 });
  const halfGeo = new THREE.BoxGeometry(2.4, 1.1, 1.1);

  const northMesh = new THREE.Mesh(halfGeo, northMat);
  northMesh.position.x = 1.2;
  const southMesh = new THREE.Mesh(halfGeo, southMat);
  southMesh.position.x = -1.2;
  const lblN = label('N', '#ffffff', 0.9); lblN.position.set(1.5, 0.95, 0);
  const lblS = label('S', '#ffffff', 0.9); lblS.position.set(-1.5, 0.95, 0);
  magnetGroup.add(northMesh, southMesh, lblN, lblS);

  // Dipol alan çizgileri (3B torus halkaları etrafında 6 düzlem)
  const fieldGroup = new THREE.Group();
  stage.scene.add(fieldGroup);
  interface FluxDot { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; u: number }
  const fluxDots: FluxDot[] = [];
  const dotGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const lineMat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.48 });
  const planes = 6;
  const loopsPerPlane = [3.2, 5.2];
  for (let p = 0; p < planes; p++) {
    const phi = (p / planes) * Math.PI * 2;
    for (const R of loopsPerPlane) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        // Dipol eğrisi r = R * sin²(theta), theta: 0.25..pi-0.25
        const th = 0.25 + (i / 40) * (Math.PI - 0.5);
        const r = R * Math.sin(th) * Math.sin(th) + 0.9;
        const x = Math.cos(th) * r * 1.15;
        const rad = Math.sin(th) * r;
        pts.push(new THREE.Vector3(x, Math.cos(phi) * rad, Math.sin(phi) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      fieldGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), lineMat));
      for (let k = 0; k < 2; k++) {
        const m = new THREE.Mesh(dotGeo, dotMat);
        fieldGroup.add(m);
        fluxDots.push({ mesh: m, curve, u: (k * 0.5 + p * 0.13) % 1 });
      }
    }
  }

  // Etkileşimli 3B Pusula İğnesi
  const compass = new THREE.Group();
  const cBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 0.14, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
  );
  const needle = new THREE.Group();
  const tipN = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 12), northMat);
  tipN.rotation.z = -Math.PI / 2;
  tipN.position.x = 0.35;
  const tipS = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 12), southMat);
  tipS.rotation.z = Math.PI / 2;
  tipS.position.x = -0.35;
  needle.add(tipN, tipS);
  needle.position.y = 0.16;
  compass.add(cBase, needle);
  stage.scene.add(compass);

  let strength = 1.0;
  let polarity = 1; // +1: N sağda, -1: N solda
  let compassDeg = 60;

  const updateCompass = () => {
    const rad = (compassDeg * Math.PI) / 180;
    const dist = 5.4;
    const px = Math.cos(rad) * dist;
    const pz = Math.sin(rad) * dist;
    compass.position.set(px, 0, pz);
    // 2D dipol alanı (m = polarity * x̂): B ∝ 3(m·r̂)r̂ - m
    const rx = Math.cos(rad);
    const rz = Math.sin(rad);
    const bx = polarity * (3 * rx * rx - 1);
    const bz = polarity * (3 * rx * rz);
    needle.rotation.y = -Math.atan2(bz, bx);
  };
  updateCompass();

  api.info(
    '3B Manyetik Alan & Pusula',
    'Manyetik alan çizgileri mıknatısın dışında her zaman N (kuzey) kutbundan çıkıp S (güney) kutbuna girer.',
    ['Kırmızı uç (N) → Mavi uç (S) yönünde akan parçacıkları izle.', 'Pusula açısını değiştirerek iğnenin alan çizgisine nasıl teğet olduğunu gör.']
  );
  api.status('Alan çizgileri N → S yönünde akar · Pusulayı çevirip kutupları ters çevir.');

  return {
    update(dt) {
      for (const d of fluxDots) {
        d.u = (d.u + dt * 0.22 * strength * polarity + 10) % 1;
        d.mesh.position.copy(d.curve.getPointAt(d.u));
      }
      fieldGroup.scale.setScalar(0.85 + strength * 0.25);
    },
    set(k, v) {
      if (k === 'strength') strength = Number(v);
      if (k === 'compassDeg') {
        compassDeg = Number(v);
        updateCompass();
      }
      if (k === 'flip') {
        polarity = polarity === 1 ? -1 : 1;
        magnetGroup.rotation.y = polarity === 1 ? 0 : Math.PI;
        updateCompass();
        api.status(polarity === 1 ? 'Kutup yönü: S (sol) → N (sağ)' : 'Kutuplar ters çevrildi: N (sol) → S (sağ)');
      }
    },
  };
};

// ---------------------------------------------------------------- 3B Molekül Geometrisi (VSEPR)
export const molecules3d: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x070b18);
  stage.camera.position.set(0, 3.5, 9.5);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4);
  dl.position.set(8, 12, 10);
  stage.scene.add(dl);
  const rim = new THREE.PointLight(0x38bdf8, 1.5, 30);
  rim.position.set(-7, -4, 6);
  stage.scene.add(rim);
  ambientDots(stage, 140, 34, 0x818cf8);

  const root = new THREE.Group();
  stage.scene.add(root);

  const ATOM_STYLE: Record<string, { name: string; color: number; r: number; desc: string }> = {
    O: { name: 'Oksijen (O)', color: 0xef4444, r: 0.72, desc: 'Atom no 8 · 2 kovalent bağ yapar, 2 ortaklanmamış elektron çifti taşır.' },
    H: { name: 'Hidrojen (H)', color: 0xf8fafc, r: 0.44, desc: 'Atom no 1 · Tek elektronuyla 1 kovalent bağ kurar.' },
    C: { name: 'Karbon (C)', color: 0x334155, r: 0.76, desc: 'Atom no 6 · 4 kovalent bağ kurabilen organik kimyanın temel taşı.' },
    N: { name: 'Azot (N)', color: 0x3b82f6, r: 0.72, desc: 'Atom no 7 · 3 kovalent bağ yapar, 1 ortaklanmamış elektron çifti taşır.' },
  };

  let currentId: MoleculeId = 'h2o';
  let showCloud = true;

  const addAtom = (sym: string, p: THREE.Vector3) => {
    const st = ATOM_STYLE[sym];
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(st.r, 32, 24),
      new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.22, metalness: 0.25 })
    );
    m.position.copy(p);
    m.userData = { atom: st };
    root.add(m);
    stage.pickables.push(m);
    if (showCloud) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(st.r * 1.45, 24, 18),
        new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.12, depthWrite: false })
      );
      m.add(halo);
    }
  };

  const addBond = (a: THREE.Vector3, b: THREE.Vector3, order = 1) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const mat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.4 });
    const offsets = order === 2 ? [-0.14, 0.14] : [0];
    for (const off of offsets) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, len, 14), mat);
      cyl.position.copy(mid);
      cyl.quaternion.copy(quat);
      cyl.position.y += off;
      root.add(cyl);
    }
  };

  const build = (id: MoleculeId) => {
    currentId = id;
    root.clear();
    stage.pickables.length = 0;

    if (id === 'h2o') {
      const o = new THREE.Vector3(0, 0.5, 0);
      const a = (104.5 * Math.PI) / 180 / 2;
      const h1 = new THREE.Vector3(Math.sin(a) * 2.1, 0.5 - Math.cos(a) * 2.1, 0);
      const h2 = new THREE.Vector3(-Math.sin(a) * 2.1, 0.5 - Math.cos(a) * 2.1, 0);
      addAtom('O', o); addAtom('H', h1); addAtom('H', h2);
      addBond(o, h1); addBond(o, h2);
    } else if (id === 'co2') {
      const c = new THREE.Vector3(0, 0, 0);
      const o1 = new THREE.Vector3(-2.4, 0, 0);
      const o2 = new THREE.Vector3(2.4, 0, 0);
      addAtom('C', c); addAtom('O', o1); addAtom('O', o2);
      addBond(c, o1, 2); addBond(c, o2, 2);
    } else if (id === 'ch4') {
      const c = new THREE.Vector3(0, 0, 0);
      const d = 1.45;
      const hs = [
        new THREE.Vector3(d, d, d),
        new THREE.Vector3(-d, -d, d),
        new THREE.Vector3(-d, d, -d),
        new THREE.Vector3(d, -d, -d),
      ];
      addAtom('C', c);
      hs.forEach((h) => { addAtom('H', h); addBond(c, h); });
    } else if (id === 'nh3') {
      const n = new THREE.Vector3(0, 0.75, 0);
      addAtom('N', n);
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const h = new THREE.Vector3(Math.cos(ang) * 1.9, -0.65, Math.sin(ang) * 1.9);
        addAtom('H', h); addBond(n, h);
      }
    } else if (id === 'c6h6') {
      const cs: THREE.Vector3[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const c = new THREE.Vector3(Math.cos(ang) * 2.2, 0, Math.sin(ang) * 2.2);
        const h = new THREE.Vector3(Math.cos(ang) * 3.7, 0, Math.sin(ang) * 3.7);
        cs.push(c);
        addAtom('C', c); addAtom('H', h); addBond(c, h);
      }
      for (let i = 0; i < 6; i++) addBond(cs[i], cs[(i + 1) % 6], i % 2 === 0 ? 2 : 1);
    }

    const spec = MOLECULES_3D.find((m) => m.id === id)!;
    api.info(`${spec.name} (${spec.formula})`, spec.desc, [
      `Geometri: ${spec.geometry}`,
      `Bağ Açısı: ${spec.angle}`,
      `Polarlık: ${spec.polarity}`,
    ]);
    api.status(`${spec.formula} · ${spec.geometry} (${spec.angle}) · Atomlara dokunarak incele.`);
  };
  build('h2o');

  return {
    update(dt) {
      root.rotation.y += dt * 0.35;
    },
    set(k, v) {
      if (k === 'molecule') build(v as MoleculeId);
      if (k === 'cloud') {
        showCloud = !!v;
        build(currentId);
      }
    },
    pick(o) {
      const a = o.userData['atom'] as { name: string; desc: string } | undefined;
      if (a) api.info(a.name, a.desc);
    },
  };
};

// ---------------------------------------------------------------- Dünya'nın Katmanları (3B Kesit)
export const earthLayers: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x030712);
  stage.camera.position.set(7.5, 5.5, 9.5);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dl = new THREE.DirectionalLight(0xffffff, 1.35);
  dl.position.set(10, 12, 10);
  stage.scene.add(dl);
  ambientDots(stage, 260, 56, 0xe2e8f0);

  const root = new THREE.Group();
  stage.scene.add(root);

  const layerMeshes: { mesh: THREE.Mesh; spec: (typeof EARTH_LAYERS)[number]; idx: number }[] = [];

  EARTH_LAYERS.forEach((spec, idx) => {
    const isInner = idx === 0;
    // İç çekirdek tam küre; diğerleri 3/4 kesit (270°) ki içi net görünsün
    const geo = new THREE.SphereGeometry(
      spec.radius,
      40,
      28,
      0,
      isInner ? Math.PI * 2 : Math.PI * 1.5
    );
    const mat = new THREE.MeshStandardMaterial({
      color: spec.color,
      emissive: idx <= 1 ? spec.color : 0x000000,
      emissiveIntensity: idx === 0 ? 0.55 : idx === 1 ? 0.25 : 0,
      roughness: idx === 3 ? 0.65 : 0.4,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { layer: spec };
    root.add(mesh);
    stage.pickables.push(mesh);
    layerMeshes.push({ mesh, spec, idx });
  });

  // Atmosfer halesi
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(5.15, 36, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.BackSide })
  );
  root.add(atmo);

  let explode = 0;

  api.info(
    'Dünya’nın İç Yapısı (3B Kesit)',
    'Gezegenimiz içten dışa İç Çekirdek, Dış Çekirdek, Manto ve Yer Kabuğu olmak üzere 4 ana katmandan oluşur.',
    ['Herhangi bir katmana dokunarak derinlik ve sıcaklığını gör.', 'Katmanları Ayır sürgüsüyle çekirdeği dışarı çıkar.']
  );
  api.status('Katmanlara dokun · "Katmanları Ayır" sürgüsüyle iç yapıyı incele.');

  return {
    update(dt) {
      root.rotation.y += dt * 0.18;
    },
    set(k, v) {
      if (k === 'explode') {
        explode = Math.max(0, Math.min(1, Number(v) / 100));
        layerMeshes.forEach(({ mesh, idx }) => {
          const shift = explode * idx * 1.15;
          mesh.position.set(-shift * 0.55, shift * 0.2, -shift * 0.55);
        });
      }
      if (k === 'atmo') atmo.visible = !!v;
    },
    pick(o) {
      const l = o.userData['layer'] as (typeof EARTH_LAYERS)[number] | undefined;
      if (!l) return;
      api.info(l.name, l.desc, [`Derinlik: ${l.depth}`, `Sıcaklık: ${l.temp}`, `Fiziksel Hâl: ${l.state}`]);
    },
  };
};

// ---------------------------------------------------------------- 3B Fraktal & Altın Oran Bahçesi
export const fractalGarden: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x08061a);
  stage.camera.position.set(0, 5.5, 13.5);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.3);
  dl.position.set(8, 14, 10);
  stage.scene.add(dl);
  ambientDots(stage, 200, 44, 0xc084fc);

  const root = new THREE.Group();
  stage.scene.add(root);

  let mode: 'tree' | 'spiral' = 'tree';
  let depth = 4;
  let angleDeg = 28;

  const trunkColor = new THREE.Color(0xf59e0b);
  const leafColor = new THREE.Color(0x22d3ee);
  const spiralA = new THREE.Color(0x6366f1);
  const spiralB = new THREE.Color(0xf43f5e);

  const buildTree = () => {
    root.clear();
    let branches = 0;
    const maxD = Math.max(2, Math.min(5, Math.round(depth)));
    const ang = (angleDeg * Math.PI) / 180;

    const addBranch = (origin: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, level: number) => {
      branches++;
      const end = origin.clone().addScaledVector(dir, len);
      const mid = origin.clone().add(end).multiplyScalar(0.5);
      const t = 1 - level / maxD;
      const col = trunkColor.clone().lerp(leafColor, t);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.72, rad, len, 7),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: t * 0.35, roughness: 0.4 })
      );
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      root.add(mesh);

      if (level <= 1) return;
      const childDirs = [
        dir.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), ang).applyAxisAngle(dir, 0),
        dir.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), ang).applyAxisAngle(dir, (Math.PI * 2) / 3),
        dir.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), ang).applyAxisAngle(dir, (Math.PI * 4) / 3),
      ];
      for (const cd of childDirs) {
        addBranch(end, cd.normalize(), len * 0.7, rad * 0.68, level - 1);
      }
    };

    addBranch(new THREE.Vector3(0, -4.2, 0), new THREE.Vector3(0, 1, 0), 2.8, 0.24, maxD);
    api.info(
      '3B Fraktal Ağaç',
      'Her dal ucundan 3 yeni küçük dal çıkar; doğadaki ağaçlar, akciğer bronşları ve nehir deltaları aynı öz-benzer fraktal kuralıyla büyür.',
      [`Derinlik: ${maxD} katman`, `Toplam dal sayısı: ${branches}`, `Dallanma açısı: ${angleDeg}°`]
    );
    api.status(`3B Fraktal Ağaç · Derinlik ${maxD} · ${branches} dal`);
  };

  const buildSpiral = () => {
    root.clear();
    const count = Math.max(60, Math.min(280, Math.round(depth) * 50));
    const seedGeo = new THREE.SphereGeometry(0.18, 14, 10);
    for (let i = 1; i <= count; i++) {
      const p = fibonacciSpiralPoint(i, 0.34);
      const col = spiralA.clone().lerp(spiralB, i / count);
      const m = new THREE.Mesh(
        seedGeo,
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.25 })
      );
      m.position.set(p.x, p.y, p.z);
      root.add(m);
    }
    api.info(
      '3B Altın Oran (Fibonacci) Spirali',
      'Ayçiçeği çekirdekleri ve çam kozalakları boşluk bırakmadan dizilmek için her adımda 137,5° (Altın Açı) döner.',
      [`Tohum sayısı: ${count}`, 'Altın Açı ≈ 137,508°', 'Altın Oran (φ) ≈ 1,618']
    );
    api.status(`Altın Oran Spirali · ${count} çekirdek · 137,5°`);
  };

  const rebuild = () => (mode === 'tree' ? buildTree() : buildSpiral());
  rebuild();

  return {
    update(dt) {
      root.rotation.y += dt * 0.28;
    },
    set(k, v) {
      if (k === 'mode') {
        mode = v === 'spiral' ? 'spiral' : 'tree';
        rebuild();
      }
      if (k === 'depth') {
        depth = Number(v);
        rebuild();
      }
      if (k === 'angle') {
        angleDeg = Number(v);
        if (mode === 'tree') rebuild();
      }
    },
  };
};
