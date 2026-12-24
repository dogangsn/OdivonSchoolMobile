// OTOMATIK KOPYA: OdivonSchool/src/app/features/animations3d/scenes-extra.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { Stage, label } from '@/features/anim3d/stage';
import type { SceneApi, SceneController } from './scenes';
import {
  DNA_BASES,
  DnaBaseCode,
  SURFACES_3D,
  Surface3dId,
  WaveMode,
  surfaceHeight,
  waveHeight,
} from '../../core/animations3d';

type Factory = (stage: Stage, api: SceneApi) => SceneController;

function glowParticles(stage: Stage, count = 260, spread = 42, color = 0x818cf8) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stage.scene.add(
    new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color, size: 0.18, transparent: true, opacity: 0.55 })
    )
  );
}

// ---------------------------------------------------------------- 3B DNA Çift Sarmalı
export const dnaHelix: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x050816);
  stage.camera.position.set(0, 2, 20);
  stage.scene.add(new THREE.AmbientLight(0xc7d2fe, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(10, 14, 12);
  stage.scene.add(key);
  const rim = new THREE.PointLight(0x38bdf8, 2.2, 45);
  rim.position.set(-10, -4, 10);
  stage.scene.add(rim);
  const rim2 = new THREE.PointLight(0xc084fc, 1.8, 45);
  rim2.position.set(10, 8, -10);
  stage.scene.add(rim2);
  glowParticles(stage, 280, 48, 0x38bdf8);

  const root = new THREE.Group();
  stage.scene.add(root);

  const seq: DnaBaseCode[] = ['A', 'G', 'C', 'T', 'A', 'A', 'C', 'G', 'T', 'G', 'C', 'A', 'T', 'C', 'G', 'A', 'T', 'G'];
  const stepY = 0.88;
  const radius = 2.6;
  const twist = 0.48;
  const halfH = ((seq.length - 1) * stepY) / 2;

  const backboneMat1 = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, roughness: 0.25, metalness: 0.45 });
  const backboneMat2 = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x4c1d95, roughness: 0.25, metalness: 0.45 });
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x334155, roughness: 0.3 });

  interface RungRef {
    index: number;
    angle: number;
    y: number;
    b1: THREE.Mesh;
    b2: THREE.Mesh;
    n1: THREE.Mesh;
    n2: THREE.Mesh;
    bonds: THREE.Mesh[];
  }

  const rungs: RungRef[] = [];
  const sphereGeo = new THREE.SphereGeometry(0.32, 20, 16);
  const barGeo = new THREE.CylinderGeometry(0.14, 0.14, radius * 0.88, 14);
  barGeo.rotateZ(Math.PI / 2);
  const bondGeo = new THREE.SphereGeometry(0.08, 10, 8);

  seq.forEach((code, i) => {
    const info1 = DNA_BASES[code];
    const info2 = DNA_BASES[info1.pair];
    const y = i * stepY - halfH;
    const angle = i * twist;

    const b1 = new THREE.Mesh(sphereGeo, backboneMat1);
    const b2 = new THREE.Mesh(sphereGeo, backboneMat2);

    const n1 = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: info1.color, emissive: info1.color, emissiveIntensity: 0.22, roughness: 0.3 })
    );
    const n2 = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({ color: info2.color, emissive: info2.color, emissiveIntensity: 0.22, roughness: 0.3 })
    );
    n1.userData = { base: info1, index: i + 1 };
    n2.userData = { base: info2, index: i + 1 };

    const bonds: THREE.Mesh[] = [];
    for (let k = 0; k < info1.bonds; k++) {
      const bm = new THREE.Mesh(bondGeo, bondMat);
      root.add(bm);
      bonds.push(bm);
    }

    root.add(b1, b2, n1, n2);
    stage.pickables.push(n1, n2);
    rungs.push({ index: i, angle, y, b1, b2, n1, n2, bonds });
  });

  let rotSpeed = 0.45;
  let unzip = 0; // 0..1

  const layoutRungs = () => {
    for (const r of rungs) {
      // Yukarıdan aşağı fermuar gibi açılma (helikaz etkisi)
      const normY = (r.index + 1) / rungs.length;
      const openFactor = Math.max(0, Math.min(1, (unzip * 1.4 - (1 - normY)) * 2.2));
      const spread = openFactor * 3.4;
      const effAngle = r.angle * (1 - openFactor * 0.65);
      const dx = Math.cos(effAngle) * (radius + spread);
      const dz = Math.sin(effAngle) * (radius + spread);

      r.b1.position.set(dx, r.y, dz);
      r.b2.position.set(-dx, r.y, -dz);

      const dir = new THREE.Vector3(dx, 0, dz).normalize();
      r.n1.position.copy(dir).multiplyScalar(radius * 0.48 + spread);
      r.n1.position.y = r.y;
      r.n1.rotation.y = -effAngle;

      r.n2.position.copy(dir).multiplyScalar(-(radius * 0.48 + spread));
      r.n2.position.y = r.y;
      r.n2.rotation.y = -effAngle;

      r.bonds.forEach((bm, k) => {
        const offset = (k - (r.bonds.length - 1) / 2) * 0.22;
        bm.position.set(0, r.y + offset, 0);
        bm.visible = openFactor < 0.25;
      });
    }
  };
  layoutRungs();

  api.info(
    'DNA Çift Sarmalı',
    'İki şeker-fosfat omurgası (mavi & mor) arasında Adenin–Timin (2 bağ) ve Guanin–Sitozin (3 bağ) çiftleri yer alır.',
    ['Herhangi bir nükleotid çubuğuna dokun.', 'Sarmalı Aç sürgüsüyle DNA eşlenmesini (helikaz) izle.']
  );
  api.status('Yeşil: A · Turuncu: T · Mavi: G · Pembe: C · Dokunarak incele.');

  return {
    update(dt) {
      root.rotation.y += dt * rotSpeed;
    },
    set(k, v) {
      if (k === 'rotSpeed') rotSpeed = Number(v);
      if (k === 'unzip') {
        unzip = Math.max(0, Math.min(1, Number(v) / 100));
        layoutRungs();
        api.status(unzip > 0.1 ? `DNA fermuarı %${Math.round(unzip * 100)} açık (Helikaz eşlenme fazı)` : 'Çift sarmal kapalı · Hidrojen bağları sağlam');
      }
    },
    pick(o) {
      const b = o.userData['base'] as (typeof DNA_BASES)[DnaBaseCode] | undefined;
      if (!b) return;
      api.info(`${b.name} (${b.code}) · #${o.userData['index']}`, b.note, [
        `Eşlendiği baz: ${DNA_BASES[b.pair].name} (${b.pair})`,
        `Hidrojen bağı sayısı: ${b.bonds}`,
      ]);
    },
  };
};

// ---------------------------------------------------------------- 3B Dalga & Girişim Laboratuvarı
export const waveLab: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x040712);
  stage.camera.position.set(0, 14, 18);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dl = new THREE.DirectionalLight(0xe0e7ff, 1.3);
  dl.position.set(8, 16, 10);
  stage.scene.add(dl);
  glowParticles(stage, 160, 44, 0x22d3ee);

  const size = 18;
  const seg = 56;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes['position'] as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const wire = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.16 })
  );
  stage.scene.add(mesh, wire);

  // Kaynak işaretçileri
  const srcMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const src1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), srcMat);
  const src2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), srcMat);
  stage.scene.add(src1, src2);

  let mode: WaveMode = 'interference';
  let freq = 1.6;
  let amp = 1.1;

  const syncInfo = () => {
    src1.visible = mode !== 'standing';
    src2.visible = mode === 'interference';
    if (mode === 'single') src1.position.set(0, 0.3, 0);
    if (mode === 'interference') {
      src1.position.set(3.2, 0.3, 0);
      src2.position.set(-3.2, 0.3, 0);
    }
    const lambda = (3.0 / Math.max(0.4, freq)).toFixed(2);
    api.info(
      mode === 'interference' ? 'Çift Kaynak Girişimi' : mode === 'single' ? 'Tek Kaynak Dairesel Dalga' : '3B Duran Dalga',
      mode === 'interference'
        ? 'İki eş fazlı kaynaktan çıkan dalgalar üst üste biner: tepe+tepe parlak pembe (yapıcı), tepe+çukur düz çizgi (yıkıcı girişim).'
        : mode === 'single'
          ? 'Merkezdeki kaynak periyodik dairesel dalgalar üretir; uzaklaştıkça enerji dağılır ve genlik azalır.'
          : 'İki zıt yönlü dalganın girişimiyle düğüm noktaları sabit kalır, karın noktaları titreşir.',
      [`Frekans (f): ${freq.toFixed(1)} Hz`, `Genlik (A): ${amp.toFixed(1)}`, `Göreli dalga boyu (λ): ${lambda} br`]
    );
  };
  syncInfo();

  const cLow = new THREE.Color(0x1d4ed8);
  const cMid = new THREE.Color(0x06b6d4);
  const cHigh = new THREE.Color(0xf43f5e);
  const tmp = new THREE.Color();

  return {
    update(_dt, t) {
      const colAttr = geo.attributes['color'] as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = waveHeight(x, z, t, freq, amp, mode);
        pos.setY(i, y);
        const u = Math.max(0, Math.min(1, (y / Math.max(0.5, amp * 1.4) + 1) * 0.5));
        if (u < 0.5) tmp.copy(cLow).lerp(cMid, u * 2);
        else tmp.copy(cMid).lerp(cHigh, (u - 0.5) * 2);
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      pos.needsUpdate = true;
      colAttr.needsUpdate = true;
      geo.computeVertexNormals();
      api.status(`v = λ · f  |  Frekans: ${freq.toFixed(1)} Hz  ·  Genlik: ${amp.toFixed(1)}`);
    },
    set(k, v) {
      if (k === 'mode') {
        mode = v as WaveMode;
        syncInfo();
      }
      if (k === 'freq') {
        freq = Number(v);
        syncInfo();
      }
      if (k === 'amp') {
        amp = Number(v);
        syncInfo();
      }
    },
  };
};

// ---------------------------------------------------------------- 3B Matematik Yüzeyleri
export const mathSurfaces: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x090d1f);
  stage.camera.position.set(9, 8, 12);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.3);
  dl.position.set(10, 14, 8);
  stage.scene.add(dl);
  const rim = new THREE.PointLight(0xa855f7, 1.8, 35);
  rim.position.set(-8, -5, -8);
  stage.scene.add(rim);

  // Koordinat eksenleri
  const axes = new THREE.AxesHelper(6.5);
  stage.scene.add(axes);
  const lx = label('X', '#f87171', 0.8); lx.position.set(7.1, 0, 0);
  const ly = label('Z (Yükseklik)', '#4ade80', 0.8); ly.position.set(0, 7.1, 0);
  const lz = label('Y', '#60a5fa', 0.8); lz.position.set(0, 0, 7.1);
  stage.scene.add(lx, ly, lz);

  const holder = new THREE.Group();
  stage.scene.add(holder);

  let surfaceId: Surface3dId = 'saddle';
  let paramA = 1.2;
  let wireframe = false;
  let autoRotate = true;

  const c1 = new THREE.Color(0x3b82f6);
  const c2 = new THREE.Color(0x10b981);
  const c3 = new THREE.Color(0xf59e0b);
  const tmp = new THREE.Color();

  const buildSurface = () => {
    holder.clear();
    let geo: THREE.BufferGeometry;

    if (surfaceId === 'mobius') {
      const uSeg = 96;
      const vSeg = 18;
      const verts: number[] = [];
      const cols: number[] = [];
      const idx: number[] = [];
      const R = 3.6;
      const W = 1.15 * Math.max(0.5, Math.min(1.8, paramA));
      for (let i = 0; i <= uSeg; i++) {
        const u = (i / uSeg) * Math.PI * 2;
        for (let j = 0; j <= vSeg; j++) {
          const v = ((j / vSeg) * 2 - 1) * W;
          const x = (R + v * Math.cos(u / 2)) * Math.cos(u);
          const z = (R + v * Math.cos(u / 2)) * Math.sin(u);
          const y = v * Math.sin(u / 2);
          verts.push(x, y, z);
          const t = i / uSeg;
          tmp.copy(c1).lerp(c3, t);
          cols.push(tmp.r, tmp.g, tmp.b);
        }
      }
      for (let i = 0; i < uSeg; i++) {
        for (let j = 0; j < vSeg; j++) {
          const a = i * (vSeg + 1) + j;
          const b = a + vSeg + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
    } else {
      const size = 9;
      const seg = 52;
      geo = new THREE.PlaneGeometry(size, size, seg, seg);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes['position'] as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        const y = surfaceHeight(surfaceId, pos.getX(i), pos.getZ(i), paramA);
        pos.setY(i, y);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const span = Math.max(0.01, maxY - minY);
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getY(i) - minY) / span;
        if (u < 0.5) tmp.copy(c1).lerp(c2, u * 2);
        else tmp.copy(c2).lerp(c3, (u - 0.5) * 2);
        cols[i * 3] = tmp.r;
        cols[i * 3 + 1] = tmp.g;
        cols[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geo.computeVertexNormals();
    }

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.2,
      wireframe,
      side: THREE.DoubleSide,
    });
    holder.add(new THREE.Mesh(geo, mat));

    const spec = SURFACES_3D.find((s) => s.id === surfaceId)!;
    api.info(spec.name, spec.desc, [`Denklem: ${spec.formula}`, `Parametre a = ${paramA.toFixed(1)}`]);
    api.status(`${spec.name} · ${spec.formula}`);
  };

  buildSurface();

  return {
    update(dt) {
      if (autoRotate) holder.rotation.y += dt * 0.25;
    },
    set(k, v) {
      if (k === 'surface') {
        surfaceId = v as Surface3dId;
        buildSurface();
      }
      if (k === 'paramA') {
        paramA = Number(v);
        buildSurface();
      }
      if (k === 'wire') {
        wireframe = !!v;
        buildSurface();
      }
      if (k === 'autoRotate') autoRotate = !!v;
    },
  };
};
