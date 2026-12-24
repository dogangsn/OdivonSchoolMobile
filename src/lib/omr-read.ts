import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'jpeg-js';

import { detectCards, type CardRead } from '@/shared/core/answer-cards';
import { readSheet, toGray, type FormLayout, type OmrRead } from '@/shared/core/omr';

const MAX_SIDE = 1400;

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Fotoğraftaki optik formu okur: web'deki gibi en uzun kenar 1400 px'e
 * küçültülür, JPEG JS'te çözülür, ortak readSheet ile işaretler bulunur.
 */
export async function readOmrPhoto(uri: string, width: number, height: number, layout: FormLayout): Promise<OmrRead> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width || MAX_SIDE, height || MAX_SIDE));
  const ctx = ImageManipulator.manipulate(uri);
  if (scale < 1) {
    if (width >= height) ctx.resize({ width: Math.round(width * scale) });
    else ctx.resize({ height: Math.round(height * scale) });
  }
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 0.92 });
  if (!saved.base64) throw new Error('Fotoğraf okunamadı.');
  const img = decode(base64ToBytes(saved.base64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
  return readSheet(toGray(img.data, img.width, img.height), layout);
}

/** Fotoğraftaki cevap kartlarını okur (web CardScan.onPhoto ile aynı: en uzun kenar 1280 px). */
export async function readCardsPhoto(uri: string, width: number, height: number): Promise<CardRead[]> {
  const scale = Math.min(1, 1280 / Math.max(width || 1280, height || 1280));
  const ctx = ImageManipulator.manipulate(uri);
  if (scale < 1) {
    if (width >= height) ctx.resize({ width: Math.round(width * scale) });
    else ctx.resize({ height: Math.round(height * scale) });
  }
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: 0.92 });
  if (!saved.base64) throw new Error('Fotoğraf okunamadı.');
  const img = decode(base64ToBytes(saved.base64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
  return detectCards(toGray(img.data, img.width, img.height));
}
