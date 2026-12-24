import Constants from 'expo-constants';

/**
 * Uygulama sürümü. `version` app.json'dan (elle: yeni özellik = ara sürüm),
 * `build` ve `commit` APK iş akışının (.github/workflows/apk.yml) derleme
 * sırasında app.json'a yazdığı değerler; geliştirmede "dev".
 */
export interface AppVersion {
  version: string;
  build: string;
  commit: string | null;
  label: string;
}

export function versionFrom(
  config: { version?: string; extra?: Record<string, unknown> } | null | undefined
): AppVersion {
  const version = config?.version ?? '0.0.0';
  const build = config?.extra?.['buildNumber'] != null ? String(config.extra['buildNumber']) : 'dev';
  const commit = typeof config?.extra?.['commit'] === 'string' ? (config.extra['commit'] as string) : null;
  return { version, build, commit, label: `Sürüm ${version} (${build})` };
}

export function appVersion(): AppVersion {
  return versionFrom(Constants.expoConfig as { version?: string; extra?: Record<string, unknown> } | null);
}

/** Her zaman en son APK'yı indiren bağlantı (en son sürümün dosyası). */
export const LATEST_APK_URL =
  'https://github.com/dogangsn/OdivonSchoolMobile/releases/latest/download/odivon-school.apk';
export const RELEASES_URL = 'https://github.com/dogangsn/OdivonSchoolMobile/releases';
