# Odivon School Mobil

Odivon School'un iOS ve Android uygulaması: **Expo SDK 58 + React Native 0.88 + Expo Router**, TypeScript.
Web uygulamasıyla ([OdivonSchool](https://github.com/dogangsn/OdivonSchool)) aynı Firebase projesini (`odivonschool`)
ve aynı Cloudflare Worker API'sini (`school.odivon.com/api`) kullanır; ayrı bir backend yoktur.

Plan belgesi: "Odivon mobil uygulama planı (React Native)" (Claude Docs).

## Çalıştırma

```bash
npm install
npx expo start          # Expo Go ile telefonda aç (QR kod)
npm run typecheck       # tsc --noEmit
npm test                # jest: ortak mantık + mobil testleri
```

Yerel modül eklendiğinde (push, satın alma) Expo Go yetmez; geliştirme derlemesi gerekir:
`npx eas-cli@latest build --profile development`.

## Klasörler

| Yol | Ne var |
| --- | --- |
| `src/app/` | Ekranlar (Expo Router). `(auth)` giriş, `(app)/(tabs)` ana sekmeler, `(app)/web` WebView köprüsü |
| `src/lib/` | Firebase, oturum (`auth.tsx`), bölüm listesi (`sections.ts`), Angular sinyal karşılığı (`signals.ts`) |
| `src/ui/` | Ortak bileşenler (Button, Card, Field, ProgressBar, SectionList) |
| `src/theme/` | Web'deki `styles.scss` renkleri |
| `src/shared/` | **Otomatik kopya**: web reposundaki `src/app/core`, `models`, `games` saf TypeScript mantığı ve testleri |

## Ortak kod (`src/shared/`)

Web reposundaki çerçeveden bağımsız mantık (puanlama, deneme, radar, soru rotasyonu, LGS/KPSS hesapları, oyun
setleri...) buraya kopyalanır; **elle düzenlenmez**. Değişiklik web reposunda yapılır, sonra:

```bash
# OdivonSchool reposu bu reponun yanında (../OdivonSchool) olmalı, ya da:
ODIVON_WEB_DIR=/yol/OdivonSchool npm run sync-shared
npm run sync-shared -- --check   # fark var mı
```

Angular'a, DOM'a veya web servislerine bağlı dosyalar `scripts/shared-skip.json` ile dışarıda kalır.
`@angular/core` sinyalleri `src/lib/signals.ts` ile karşılanır; `localStorage` uygulamada
`expo-sqlite/localStorage/install` ile gelir. Web'in Jasmine testleri `jest.setup.ts` sayesinde Jest'te değişmeden çalışır.

## Menü: web ile aynı kaynak

Dersler, Keşfet ve Araçlar sekmeleri web sitesinin menüsünden üretilir (`src/lib/menu.ts` →
`core/nav/nav-config.ts` buildNav ve `features/tools/tool-catalog.ts`). Web'e eklenen her özellik
`npm run sync-shared` sonrası uygulamada da çıkar; rol kuralları aynıdır. `src/lib/menu.spec.ts`
web menüsündeki her bağlantının her rolde uygulamada olduğunu test eder.

## Hibrit başlangıç

Native ekranı olan yollar (`NATIVE_ROUTES`) kendi ekranına gider; diğerleri web sitesindeki sayfayı uygulama içi
WebView'da açar. Kullanıcı aracısına `OdivonApp` eklenir; site bunu görünce web ödemesini gizler
(mağaza kuralı, `core/native-shell.ts`). Her bölüm native ekranı yazıldıkça `native: true` olur.

## Sıradaki işler (Faz 1)

- [ ] WebView'a oturum aktarımı: Worker'da kısa ömürlü custom token ucu + web'de `/mobil-giris` sayfası (şu an sitede bir kez daha giriş gerekiyor)
- [ ] Native test çözme, akıllı tekrar ve radar ekranları
- [ ] Push bildirimleri (expo-notifications + FCM/APNs; Worker `fcmTokens` belgesine `platform`)
- [ ] Uygulama içi abonelik (RevenueCat) + Worker `/api/storeWebhook`
- [ ] Uygulama içi hesap silme ekranı (Apple 5.1.1(v))
- [ ] Mağaza hesapları, EAS projesi (`eas init`), APNs anahtarı

## Mağaza

- Paket kimliği `com.odivon.school` (web reposundaki Capacitor kabuğuyla aynı; bu uygulama onun yerini alır).
- Derleme ve gönderim EAS ile: `eas build --profile production`, `eas submit`.
