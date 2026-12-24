/** Web önizlemesi: gerçek DOM tuvali ve THREE.CanvasTexture (yerel sürüm canvas2d.ts). */
import * as THREE from 'three';

export function createCanvas(): HTMLCanvasElement {
  return document.createElement('canvas');
}

export function canvasTexture(c: HTMLCanvasElement): THREE.Texture {
  return new THREE.CanvasTexture(c);
}
