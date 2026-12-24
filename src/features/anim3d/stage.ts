/**
 * Web features/animations3d/stage.ts'in mobil karşılığı: aynı genel API
 * (renderer, scene, camera, pickables, label), ama tuval yerine expo-gl
 * bağlamı, OrbitControls yerine dokunmayla döndürme/yakınlaştırma ve
 * 2B tuvalle çizilen etiket yerine ekranda RN metniyle gösterilen etiketler.
 * Sahne dosyaları (src/shared/features/animations3d) web'den aynen kopyalanır.
 */
import * as THREE from 'three';

export interface GLContext extends WebGL2RenderingContext {
  endFrameEXP(): void;
}

export interface ScreenLabel {
  key: number;
  text: string;
  color: string;
  scale: number;
  x: number;
  y: number;
}

const LABEL_KEY = '__odvLabel';
let labelSeq = 0;

/** Sahnedeki etiket: görünmez bir nokta; ekrandaki konumu her karede hesaplanır. */
export function label(text: string, color = '#ffffff', scale = 1): THREE.Sprite {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false })
  );
  s.userData[LABEL_KEY] = { key: ++labelSeq, text, color, scale };
  s.renderOrder = 10;
  // Web'deki kadar yer kaplasın (seçme/ölçek hesapları aynı kalsın).
  s.scale.set(((text.length * 26 + 24) / 64) * scale, scale, 1);
  return s;
}

function visibleChain(o: THREE.Object3D | null): boolean {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly pickables: THREE.Object3D[] = [];
  /** Döndürme merkezi (web OrbitControls varsayılanı gibi orijin). */
  readonly target = new THREE.Vector3();
  autoRotate = false;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private frame = 0;
  private disposed = false;
  private width: number;
  private height: number;
  // Dokunma hızları (sönümlü, web enableDamping 0.08 gibi).
  private vTheta = 0;
  private vPhi = 0;
  private zoom = 1;
  private spherical = new THREE.Spherical();
  private tmp = new THREE.Vector3();
  private lastLabels = 0;
  onLabels: ((l: ScreenLabel[]) => void) | null = null;

  constructor(private gl: GLContext) {
    this.width = gl.drawingBufferWidth;
    this.height = gl.drawingBufferHeight;
    const canvas = {
      width: this.width,
      height: this.height,
      style: {},
      clientWidth: this.width,
      clientHeight: this.height,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    this.camera = new THREE.PerspectiveCamera(45, this.width / Math.max(1, this.height), 0.1, 2000);
  }

  /** Görünüm boyutu değişince (tablet döndürme). */
  resize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  /** Sürükleme (ekran oranı, 0..1). */
  rotateBy(dx: number, dy: number) {
    this.vTheta -= dx * Math.PI * 2;
    this.vPhi -= dy * Math.PI;
  }

  /** İki parmak: >1 uzaklaş, <1 yaklaş. */
  zoomBy(f: number) {
    this.zoom *= f;
  }

  private orbit() {
    this.tmp.copy(this.camera.position).sub(this.target);
    this.spherical.setFromVector3(this.tmp);
    const auto = this.autoRotate && Math.abs(this.vTheta) < 1e-4 ? -0.002 : 0;
    this.spherical.theta += this.vTheta * 0.08 + auto;
    this.spherical.phi = Math.max(0.05, Math.min(Math.PI - 0.05, this.spherical.phi + this.vPhi * 0.08));
    this.spherical.radius = Math.max(1.5, Math.min(800, this.spherical.radius * this.zoom));
    this.vTheta *= 0.92;
    this.vPhi *= 0.92;
    this.zoom = 1;
    this.tmp.setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(this.tmp);
    this.camera.lookAt(this.target);
  }

  private emitLabels(now: number) {
    if (!this.onLabels || now - this.lastLabels < 80) return;
    this.lastLabels = now;
    const out: ScreenLabel[] = [];
    const v = new THREE.Vector3();
    this.scene.traverse((o) => {
      const d = o.userData[LABEL_KEY] as Omit<ScreenLabel, 'x' | 'y'> | undefined;
      if (!d || !visibleChain(o)) return;
      o.getWorldPosition(v);
      v.project(this.camera);
      if (v.z > 1 || v.x < -1.2 || v.x > 1.2 || v.y < -1.2 || v.y > 1.2) return;
      out.push({ ...d, x: (v.x + 1) / 2, y: (1 - v.y) / 2 });
    });
    this.onLabels(out);
  }

  start(update: (dt: number, t: number) => void) {
    const loop = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      update(dt, this.clock.elapsedTime);
      this.orbit();
      this.renderer.render(this.scene, this.camera);
      this.gl.endFrameEXP();
      this.emitLabels(Date.now());
      this.frame = requestAnimationFrame(loop);
    };
    loop();
  }

  /** Dokunulan noktadaki ilk seçilebilir nesne (x, y: 0..1). */
  pick(x: number, y: number): THREE.Object3D | null {
    const p = new THREE.Vector2(x * 2 - 1, -(y * 2 - 1));
    this.raycaster.setFromCamera(p, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !this.pickables.includes(o)) o = o.parent;
      if (o && o.visible) return o;
    }
    return null;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.onLabels = null;
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
    this.renderer.dispose();
  }
}
