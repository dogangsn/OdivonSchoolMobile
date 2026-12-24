// OTOMATIK KOPYA: OdivonSchool/src/app/features/animations3d/scenes-studio.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import * as THREE from 'three';
import { Stage, label } from '@/features/anim3d/stage';
import type { SceneApi, SceneController } from './scenes';
import { CircuitMode, circuitMetrics, moonPhaseName } from '../../core/animations3d';

type Factory = (stage: Stage, api: SceneApi) => SceneController;

// ---------------------------------------------------------------- 3B Atan Kalp & Kan Dolaşımı
export const heartCirculation: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x09040e);
  stage.camera.position.set(0, 2.5, 14);
  stage.scene.add(new THREE.AmbientLight(0xffd6e0, 0.55));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4);
  dl.position.set(8, 12, 10);
  stage.scene.add(dl);
  const glow = new THREE.PointLight(0xf43f5e, 2.2, 30);
  glow.position.set(0, 0, 5);
  stage.scene.add(glow);

  const root = new THREE.Group();
  stage.scene.add(root);

  const heartGroup = new THREE.Group();
  root.add(heartGroup);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x4c0519, roughness: 0.3, metalness: 0.15 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x172554, roughness: 0.3, metalness: 0.15 });

  // Sol (oksijenli - kırmızı) ve Sağ (oksijensiz - mavi) kalp lobları
  const leftChamber = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 24), redMat);
  leftChamber.scale.set(0.95, 1.35, 0.9);
  leftChamber.position.set(0.72, 0, 0);
  leftChamber.userData = {
    title: 'Sol Kalp (Sol Kulakçık & Karıncık)',
    text: 'Akciğerlerden gelen oksijen bakımından zengin (temiz) kanı Aort atardamarıyla tüm vücuda pompalar.',
    extra: ['Kan türü: Oksijenli (parlak kırmızı)', 'Kas duvarı: En kalın odacık'],
  };

  const rightChamber = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 24), blueMat);
  rightChamber.scale.set(0.92, 1.25, 0.88);
  rightChamber.position.set(-0.72, 0.1, 0);
  rightChamber.userData = {
    title: 'Sağ Kalp (Sağ Kulakçık & Karıncık)',
    text: 'Vücuttan toplanan karbondioksitçe zengin (kirli) kanı oksijenlenmesi için akciğerlere gönderir.',
    extra: ['Kan türü: Oksijensiz (koyu kırmızı / şematik mavi)', 'Görev: Küçük kan dolaşımını başlatır'],
  };

  heartGroup.add(leftChamber, rightChamber);
  stage.pickables.push(leftChamber, rightChamber);

  // Büyük dolaşım (kırmızı halka - sağa) ve Küçük dolaşım (mavi→kırmızı halka - yukarı)
  const systemicCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.8, 1.3, 0),
      new THREE.Vector3(4.2, 2.2, 0.8),
      new THREE.Vector3(5.2, -1.8, 0),
      new THREE.Vector3(1.5, -3.4, -0.6),
      new THREE.Vector3(-2.6, -2.2, -0.4),
      new THREE.Vector3(-0.9, -0.4, 0),
    ],
    true
  );
  const pulmonaryCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.8, 1.2, 0),
      new THREE.Vector3(-3.8, 3.2, 0.6),
      new THREE.Vector3(0, 4.4, 0),
      new THREE.Vector3(3.4, 3.2, -0.6),
      new THREE.Vector3(0.9, 1.1, 0),
    ],
    true
  );

  root.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(systemicCurve, 72, 0.16, 12, true),
      new THREE.MeshStandardMaterial({ color: 0xfb7185, transparent: true, opacity: 0.35, roughness: 0.2 })
    ),
    new THREE.Mesh(
      new THREE.TubeGeometry(pulmonaryCurve, 64, 0.15, 12, true),
      new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.35, roughness: 0.2 })
    )
  );

  const lLung = label('Akciğerler (Gaz Değişimi)', '#93c5fd', 0.9);
  lLung.position.set(0, 5.1, 0);
  const lBody = label('Vücut Dokuları', '#fda4af', 0.9);
  lBody.position.set(5.2, -2.8, 0);
  root.add(lLung, lBody);

  // Akan kan hücreleri (alyuvarlar)
  interface BloodCell { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; u: number; mat: THREE.MeshStandardMaterial; isPulm: boolean }
  const cells: BloodCell[] = [];
  const cellGeo = new THREE.SphereGeometry(0.2, 12, 10);
  cellGeo.scale(1, 0.55, 1);

  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, roughness: 0.3 });
    const mesh = new THREE.Mesh(cellGeo, mat);
    root.add(mesh);
    cells.push({ mesh, curve: systemicCurve, u: i / 18, mat, isPulm: false });
  }
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, roughness: 0.3 });
    const mesh = new THREE.Mesh(cellGeo, mat);
    root.add(mesh);
    cells.push({ mesh, curve: pulmonaryCurve, u: i / 12, mat, isPulm: true });
  }

  let bpm = 75;
  const cRed = new THREE.Color(0xef4444);
  const cBlue = new THREE.Color(0x3b82f6);

  api.info(
    '3B Kalp & Kan Dolaşımı',
    'Kalp dakikada ~75 kez kasılarak oksijenli kanı vücuda (büyük dolaşım), oksijensiz kanı akciğerlere (küçük dolaşım) pompalar.',
    ['Kalbin kırmızı (sol) veya mavi (sağ) bölümüne dokun.', 'Nabız sürgüsünü artırarak egzersiz anındaki dolaşımı izle.']
  );

  return {
    update(dt, t) {
      const freq = bpm / 60;
      const phase = (t * freq) % 1;
      // Gerçekçi çift atım (lub-dub)
      const beat = Math.exp(-Math.pow((phase - 0.15) * 14, 2)) * 0.14 + Math.exp(-Math.pow((phase - 0.35) * 16, 2)) * 0.08;
      heartGroup.scale.setScalar(1 + beat);

      const flow = dt * (bpm / 75) * 0.18;
      for (const c of cells) {
        c.u = (c.u + flow) % 1;
        c.mesh.position.copy(c.curve.getPointAt(c.u));
        // Akciğerlerde mavi -> kırmızı, vücutta kırmızı -> mavi dönüşümü
        const oxy = c.isPulm ? (c.u > 0.45 ? 1 : 0) : (c.u < 0.55 ? 1 : 0);
        c.mat.color.copy(oxy ? cRed : cBlue);
        c.mat.emissive.copy(oxy ? cRed : cBlue).multiplyScalar(0.35);
      }
      root.rotation.y += dt * 0.12;
      api.status(`Nabız: ${bpm} BPM · Dakikada ~${((bpm * 70) / 1000).toFixed(1)} litre kan pompalanıyor`);
    },
    set(k, v) {
      if (k === 'bpm') bpm = Number(v);
    },
    pick(o) {
      if (o.userData['title']) api.info(o.userData['title'], o.userData['text'], o.userData['extra']);
    },
  };
};

// ---------------------------------------------------------------- 3B Elektrik Devresi & Elektron Akışı
export const electricCircuit: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x060b16);
  stage.camera.position.set(0, 7.5, 11.5);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const dl = new THREE.DirectionalLight(0xffffff, 1.1);
  dl.position.set(6, 12, 8);
  stage.scene.add(dl);

  // Devre tahtası
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.35, 7.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.2 })
  );
  board.position.y = -0.2;
  stage.scene.add(board);

  // Pil (Sol kenar)
  const batBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.2, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 })
  );
  batBody.rotation.x = Math.PI / 2;
  batBody.position.set(-4.2, 0.65, 0);
  stage.scene.add(batBody);
  const lBat = label('Pil (+ / −)', '#fde047', 0.85);
  lBat.position.set(-4.2, 1.9, 0);
  stage.scene.add(lBat);

  const wireGroup = new THREE.Group();
  stage.scene.add(wireGroup);

  let mode: CircuitMode = 'series';
  let voltage = 12;
  let resistance = 4;

  interface Electron { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; u: number }
  let electrons: Electron[] = [];
  let bulbMats: THREE.MeshStandardMaterial[] = [];
  let bulbLights: THREE.PointLight[] = [];

  const rebuild = () => {
    wireGroup.clear();
    electrons = [];
    bulbMats = [];
    bulbLights = [];

    const wireMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
    const eGeo = new THREE.SphereGeometry(0.13, 10, 8);
    const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const addBulb = (x: number, z: number) => {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.42, 0.45, 18),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
      );
      base.position.set(x, 0.25, z);
      const mat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1, roughness: 0.15 });
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), mat);
      glass.position.set(x, 0.95, z);
      const light = new THREE.PointLight(0xfde047, 2, 10);
      light.position.set(x, 1.3, z);
      wireGroup.add(base, glass, light);
      bulbMats.push(mat);
      bulbLights.push(light);
    };

    const addLoop = (pts: THREE.Vector3[], count: number) => {
      const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.08);
      wireGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.08, 10, true), wireMat));
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(eGeo, eMat);
        wireGroup.add(m);
        electrons.push({ mesh: m, curve, u: i / count });
      }
    };

    if (mode === 'series') {
      addBulb(-0.4, -2.5);
      addBulb(2.4, -2.5);
      addLoop(
        [
          new THREE.Vector3(-4.2, 0.35, -1.1),
          new THREE.Vector3(-4.2, 0.35, -2.5),
          new THREE.Vector3(4.2, 0.35, -2.5),
          new THREE.Vector3(4.2, 0.35, 2.5),
          new THREE.Vector3(-4.2, 0.35, 2.5),
          new THREE.Vector3(-4.2, 0.35, 1.1),
        ],
        20
      );
    } else {
      addBulb(1.2, -2.5);
      addBulb(1.2, 2.5);
      addLoop(
        [
          new THREE.Vector3(-4.2, 0.35, -1.1),
          new THREE.Vector3(-4.2, 0.35, -2.5),
          new THREE.Vector3(4.2, 0.35, -2.5),
          new THREE.Vector3(4.2, 0.35, 0),
          new THREE.Vector3(-4.2, 0.35, 0),
        ],
        14
      );
      addLoop(
        [
          new THREE.Vector3(-4.2, 0.35, 0),
          new THREE.Vector3(4.2, 0.35, 0),
          new THREE.Vector3(4.2, 0.35, 2.5),
          new THREE.Vector3(-4.2, 0.35, 2.5),
          new THREE.Vector3(-4.2, 0.35, 1.1),
        ],
        14
      );
    }
    updateMetrics();
  };

  const updateMetrics = () => {
    const m = circuitMetrics(voltage, resistance, mode);
    const glow = Math.min(3.2, m.bulbPower / 18);
    bulbMats.forEach((mat) => (mat.emissiveIntensity = 0.15 + glow));
    bulbLights.forEach((l) => (l.intensity = glow * 2.2));
    api.info(
      mode === 'series' ? 'Seri Bağlı Devre' : 'Paralel Bağlı Devre',
      mode === 'series'
        ? 'Seri devrede gerilim ampuller arasında paylaşılır; eşdeğer direnç artar (R_eş = 2R) ve ampuller daha sönük yanar.'
        : 'Paralel devrede her ampul pilin tam voltajını alır; eşdeğer direnç azalır (R_eş = R/2) ve ampuller çok daha parlak yanar.',
      [`Voltaj (V): ${voltage} V`, `Ampul Direnci (R): ${resistance} Ω`, `Eşdeğer Direnç: ${m.totalR} Ω`, `Toplam Akım (I): ${m.totalI} A`, `Ampul Gücü: ${m.bulbPower} W`]
    );
    api.status(`V = ${voltage}V · R_eş = ${m.totalR}Ω · I = ${m.totalI}A · Ampul Gücü = ${m.bulbPower}W`);
  };

  rebuild();

  return {
    update(dt) {
      const m = circuitMetrics(voltage, resistance, mode);
      const speed = Math.min(1.4, m.totalI * 0.06);
      for (const e of electrons) {
        e.u = (e.u + dt * speed) % 1;
        e.mesh.position.copy(e.curve.getPointAt(e.u));
      }
    },
    set(k, v) {
      if (k === 'mode') { mode = v as CircuitMode; rebuild(); }
      if (k === 'voltage') { voltage = Number(v); updateMetrics(); }
      if (k === 'resistance') { resistance = Number(v); updateMetrics(); }
    },
  };
};

// ---------------------------------------------------------------- 3B Optik Prizma & Işık Kırılması
export const opticPrism: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x03060f);
  stage.camera.position.set(0, 4.5, 11.5);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const dl = new THREE.DirectionalLight(0xffffff, 1.3);
  dl.position.set(6, 10, 10);
  stage.scene.add(dl);

  // Üçgen cam prizma
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.2);
  shape.lineTo(-2.2, -1.6);
  shape.lineTo(2.2, -1.6);
  shape.closePath();
  const prismGeo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 });
  prismGeo.translate(0, 0, -1.3);
  const prism = new THREE.Mesh(
    prismGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.05 })
  );
  stage.scene.add(prism);

  const rayGroup = new THREE.Group();
  stage.scene.add(rayGroup);

  const SPECTRUM = [
    { name: 'Kırmızı', color: 0xef4444, dn: 0.0 },
    { name: 'Turuncu', color: 0xf97316, dn: 0.03 },
    { name: 'Sarı', color: 0xeab308, dn: 0.06 },
    { name: 'Yeşil', color: 0x22c55e, dn: 0.1 },
    { name: 'Mavi', color: 0x3b82f6, dn: 0.14 },
    { name: 'Lacivert', color: 0x4f46e5, dn: 0.18 },
    { name: 'Mor', color: 0xa855f7, dn: 0.22 },
  ];

  let incidenceDeg = 22;
  let ior = 1.52; // Cam

  const addBeam = (a: THREE.Vector3, b: THREE.Vector3, color: number, radius = 0.065) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 10),
      new THREE.MeshBasicMaterial({ color })
    );
    m.position.copy(mid);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    rayGroup.add(m);
  };

  const rebuildRays = () => {
    rayGroup.clear();
    const rad = (incidenceDeg * Math.PI) / 180;
    const hitIn = new THREE.Vector3(-1.05, 0.2, 0);
    const start = new THREE.Vector3(hitIn.x - Math.cos(rad) * 5.2, hitIn.y - Math.sin(rad) * 5.2, 0);
    // Gelen beyaz ışık
    addBeam(start, hitIn, 0xffffff, 0.12);

    const spreadScale = (ior - 1.0) * 1.45;
    SPECTRUM.forEach((s, idx) => {
      const bendInside = -0.18 - s.dn * spreadScale * 0.9;
      const hitOut = new THREE.Vector3(1.05, hitIn.y + Math.sin(bendInside) * 2.1, 0);
      addBeam(hitIn, hitOut, s.color, 0.045);
      const exitAngle = bendInside * 1.8 - (idx * 0.055 * spreadScale);
      const end = new THREE.Vector3(hitOut.x + Math.cos(exitAngle) * 5.6, hitOut.y + Math.sin(exitAngle) * 5.6, 0);
      addBeam(hitOut, end, s.color, 0.055);
    });

    const matName = ior <= 1.36 ? 'Su (n = 1,33)' : ior <= 1.65 ? 'Cam (n = 1,52)' : 'Elmas (n = 2,42)';
    api.info(
      '3B Optik Prizma & Dispersiyon',
      'Beyaz ışık aslında tüm gökkuşağı renklerinin birleşimidir. Prizmadan geçerken her rengin dalga boyu farklı olduğu için kırılma açısı da farklı olur.',
      [`Ortam: ${matName}`, `Geliş açısı: ${incidenceDeg}°`, 'En az kırılan: Kırmızı · En çok kırılan: Mor']
    );
    api.status(`Ortam: ${matName} · Geliş Açısı: ${incidenceDeg}° · Kırmızı en az, Mor en çok kırılır.`);
  };
  rebuildRays();

  return {
    update(dt) {
      prism.rotation.y = Math.sin(Date.now() * 0.0004) * 0.06;
      void dt;
    },
    set(k, v) {
      if (k === 'angle') { incidenceDeg = Number(v); rebuildRays(); }
      if (k === 'ior') { ior = Number(v); rebuildRays(); }
    },
  };
};

// ---------------------------------------------------------------- 3B Ay'ın Evreleri & Tutulmalar
export const moonPhases: Factory = (stage, api) => {
  stage.scene.background = new THREE.Color(0x020617);
  stage.camera.position.set(0, 10, 16);
  stage.scene.add(new THREE.AmbientLight(0xffffff, 0.1));

  // Güneş ışığı sağdan (+X) gelir
  const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.8);
  sunLight.position.set(30, 0, 0);
  stage.scene.add(sunLight);

  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  sun.position.set(16, 0, 0);
  stage.scene.add(sun);
  const lSun = label('Güneş', '#fde047', 1.1);
  lSun.position.set(16, 3.2, 0);
  stage.scene.add(lSun);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 36, 28),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.75 })
  );
  stage.scene.add(earth);
  const lEarth = label('Dünya', '#93c5fd', 0.9);
  lEarth.position.set(0, 2.8, 0);
  stage.scene.add(lEarth);

  const orbitR = 6.8;
  const orbitRing = new THREE.Mesh(
    new THREE.RingGeometry(orbitR - 0.04, orbitR + 0.04, 96),
    new THREE.MeshBasicMaterial({ color: 0x475569, side: THREE.DoubleSide })
  );
  orbitRing.rotation.x = -Math.PI / 2;
  stage.scene.add(orbitRing);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 32, 24),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
  );
  stage.scene.add(moon);
  const lMoon = label('Ay', '#f8fafc', 0.8);
  lMoon.position.set(0, 1.3, 0);
  moon.add(lMoon);

  let angleDeg = 90; // 0 = Yeni Ay (Güneş ile Dünya arasında), 180 = Dolunay
  let playing = true;

  const placeMoon = () => {
    const rad = (angleDeg * Math.PI) / 180;
    moon.position.set(Math.cos(rad) * orbitR, 0, Math.sin(rad) * orbitR);
    const phase = moonPhaseName(angleDeg);
    api.status(`Evre: ${phase} (${Math.round(((angleDeg % 360) + 360) % 360)}°)`);
  };
  placeMoon();

  api.info(
    '3B Ay’ın Evreleri & Tutulmalar',
    'Ay kendi ışığını üretmez; Güneş’ten aldığı ışığı yansıtır. Dünya etrafında döndükçe aydınlık yüzünün bize bakan kısmı değişir.',
    ['0°: Yeni Ay (Güneş Tutulması hizası)', '90°: İlk Dördün', '180°: Dolunay (Ay Tutulması hizası)', '270°: Son Dördün']
  );

  return {
    update(dt) {
      earth.rotation.y += dt * 0.4;
      if (playing) {
        angleDeg = (angleDeg + dt * 18) % 360;
        placeMoon();
      }
    },
    set(k, v) {
      if (k === 'angle') {
        playing = false;
        angleDeg = Number(v);
        placeMoon();
      }
      if (k === 'play') playing = !!v;
    },
  };
};
