// OTOMATIK KOPYA: OdivonSchool/src/app/core/ai-errors.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/** Friendly Turkish text for errors from the AI callable functions. */
export function aiErrorMessage(err: unknown): string {
  const e = err as { code?: string; message?: string } | null;
  const code = String(e?.code ?? '').replace('functions/', '');
  switch (code) {
    case 'resource-exhausted':
      return e?.message || 'Bugünkü hakkın doldu. Yarın yenilenir.';
    case 'permission-denied':
      return e?.message || 'Bu özellik paketinde yok.';
    case 'unauthenticated':
      return 'Önce giriş yapmalısın.';
    case 'failed-precondition':
    case 'invalid-argument':
      return e?.message || 'Eksik bilgi var.';
    case 'not-found':
    case 'internal':
    case 'unimplemented':
      // Function not deployed yet (needs the Blaze plan) looks like this from the client.
      return 'Yapay zekâ sunucusu henüz etkinleştirilmedi. Çok yakında açılacak.';
    case 'deadline-exceeded':
      return 'Yapay zekâ çok uzun sürdü. Biraz sonra tekrar dene.';
    default:
      return e?.message && code === 'unavailable' ? e.message : 'Yapay zekâya ulaşılamadı. Biraz sonra tekrar dene.';
  }
}
