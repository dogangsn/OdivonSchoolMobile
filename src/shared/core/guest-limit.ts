// OTOMATIK KOPYA: OdivonSchool/src/app/core/guest-limit.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Giriş yapmamış ziyaretçinin test hakkı. İstemci (localStorage) ve sunucu
 * (cloudflare/src/guestQuota.ts, IP başına günlük sayaç) aynı sayıyı kullanır.
 */
export const MAX_GUEST_TESTS = 5;
