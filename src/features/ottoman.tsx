/**
 * Osmanlı Tarihi ortak parçaları (web features/ottoman-history ile aynı veri):
 * padişah portresi, dönem rengi, yarışma soruları (Firestore + yedek havuz).
 */
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { WEB_URL } from '@/lib/config';
import { db } from '@/lib/firebase';
import { memo, HOUR } from '@/lib/read-cache';
import { getEraById, type OttomanSultan } from '@/shared/core/ottoman-history';
import {
  buildDynamicOttomanQuestions,
  mapDbDocToQuestion,
  selectQuizQuestions,
  type OttomanQuizDbDoc,
  type QuizTopicId,
  type TaggedOttomanQuestion,
} from '@/shared/core/ottoman-quiz';

export const portraitUrl = (slug: string) => `${WEB_URL}/osmanli/${slug}.jpg`;

/** Yuvarlak portre; resim gelmezse dönem renginde baş harf. */
export function SultanPortrait({ sultan, size = 56 }: { sultan: OttomanSultan; size?: number }) {
  const era = getEraById(sultan.eraId);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: era.accentSoft,
        borderWidth: 2,
        borderColor: era.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ position: 'absolute', fontSize: size * 0.38, fontWeight: '900', color: era.accent }}>
        {sultan.order}
      </Text>
      <Image
        source={{ uri: portraitUrl(sultan.slug) }}
        style={{ width: size, height: size }}
        contentFit="cover"
        transition={200}
        accessibilityLabel={`${sultan.name} portresi`}
      />
    </View>
  );
}

export function accessionAge(s: OttomanSultan): string {
  const birth = Number.parseInt(s.birthYear, 10);
  if (Number.isNaN(birth)) return '—';
  const firstYear = Number.parseInt(s.reignLabel.slice(0, 4), 10) || s.reignStart;
  return `${Math.max(1, firstYear - birth)} yaş`;
}

export function lifespan(s: OttomanSultan): string {
  const birth = Number.parseInt(s.birthYear, 10);
  const death = Number.parseInt(s.deathYear, 10);
  if (Number.isNaN(birth) || Number.isNaN(death)) return '—';
  return `${death - birth} yıl`;
}

export const OUTCOME_LABEL = {
  zafer: 'Zafer',
  donum: 'Dönüm Noktası',
  anlasma: 'Antlaşma',
  reform: 'Islahat / Ferman',
};

export function quizRank(score: number, total: number) {
  const pct = (score / Math.max(1, total)) * 100;
  if (pct >= 90) return { title: 'Baş Vakanüvis', badge: '👑', note: 'Osmanlı tarihine tam hâkimiyet!' };
  if (pct >= 70) return { title: 'Usta Müverrih', badge: '📜', note: 'Dönemler ve padişahlar konusunda çok iyisin.' };
  if (pct >= 50)
    return {
      title: 'Tarih Kâşifi',
      badge: '🧭',
      note: 'Güzel bir başlangıç, detayları inceleyerek zirveye çıkabilirsin.',
    };
  return {
    title: 'Genç Talebe',
    badge: '📚',
    note: 'Zaman çizelgesinden padişahların hayatlarını okuyup tekrar dene!',
  };
}

/** Yarışma soruları: Firestore'daki etkin sorular (6 saat bellekte), eksikse yedek havuz. */
export async function ottomanQuiz(count: number, topic: QuizTopicId): Promise<TaggedOttomanQuestion[]> {
  const docs = await memo('ottomanQuiz', 6 * HOUR, async () => {
    try {
      const snap = await getDocs(query(collection(db, 'ottomanQuizQuestions'), where('active', '==', true)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OttomanQuizDbDoc, 'id'>) }));
    } catch {
      return [] as OttomanQuizDbDoc[];
    }
  });
  const fromDb = docs.map(mapDbDocToQuestion).filter((q): q is TaggedOttomanQuestion => q !== null);
  return selectQuizQuestions(fromDb, count, topic);
}

export const dynamicPoolSize = () => buildDynamicOttomanQuestions().length;
