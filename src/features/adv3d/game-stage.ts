/**
 * Web features/games/adventure3d/worlds3d.ts içindeki GameStage'in mobil
 * karşılığı. Senkron betiği web dosyasından o sınıfı çıkarıp bunu bağlar;
 * dünyalar (worlds3d, island-map3d, lesson-world3d…) aynen çalışır.
 *  - canvas yerine expo-gl bağlamı, host yerine { clientWidth, clientHeight }
 *    (ekrandaki boyut, dp) verilir.
 *  - pick(ev) ev.clientX/clientY'yi bu kutuya göre okur (locationX/Y).
 */
import * as THREE from 'three';

import type { GLContext } from '@/features/anim3d/stage';

export interface StageHost {
  clientWidth: number;
  clientHeight: number;
}

export class GameStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  private clock = new THREE.Clock();
  private frame = 0;
  private disposed = false;
  private raycaster = new THREE.Raycaster();
  private gl: GLContext;
  private host: StageHost;

  constructor(canvas: unknown, host: unknown) {
    this.gl = canvas as GLContext;
    this.host = host as StageHost;
    const gl = this.gl;
    const fake = {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      style: {},
      clientWidth: gl.drawingBufferWidth,
      clientHeight: gl.drawingBufferHeight,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas: fake, context: gl, antialias: true });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.resize();
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  resize() {
    const gl = this.gl;
    const w = Math.max(1, gl.drawingBufferWidth);
    const h = Math.max(1, gl.drawingBufferHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Dar (telefon) ekranlar: üç seçenek de sığsın diye görüş açısı geniş.
    this.camera.fov = w / h < 0.9 ? 68 : 50;
    this.camera.updateProjectionMatrix();
  }

  start(update: (dt: number, t: number) => void) {
    const loop = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      update(dt, this.clock.elapsedTime);
      this.renderer.render(this.scene, this.camera);
      this.gl.endFrameEXP?.();
      this.frame = requestAnimationFrame(loop);
    };
    loop();
  }

  pick(ev: { clientX: number; clientY: number }, targets: THREE.Object3D[]): THREE.Object3D | null {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    const p = new THREE.Vector2((ev.clientX / w) * 2 - 1, -(ev.clientY / h) * 2 + 1);
    this.raycaster.setFromCamera(p, this.camera);
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      let o: THREE.Object3D | null = hit.object;
      while (o && !targets.includes(o)) o = o.parent;
      if (o) return o;
    }
    return null;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      const list = Array.isArray(mat) ? mat : mat ? [mat] : [];
      for (const x of list) {
        (x as THREE.MeshStandardMaterial).map?.dispose();
        x.dispose();
      }
    });
    this.renderer.dispose();
  }
}
