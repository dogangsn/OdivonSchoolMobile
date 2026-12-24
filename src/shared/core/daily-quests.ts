// OTOMATIK KOPYA: OdivonSchool/src/app/core/daily-quests.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { localDay } from '../games/scoring';
import { DailyState, goalProgress } from './daily-goal';
import type { TestAttempt } from '../models/test-attempt';

export interface DailyQuest {
  id: 'goal' | 'accuracy' | 'consistency';
  icon: string;
  title: string;
  subtitle: string;
  current: number;
  target: number;
  done: boolean;
  xpReward: number;
  link: string;
}

export interface DailyQuestSummary {
  quests: DailyQuest[];
  completedCount: number;
  totalCount: number;
  allDone: boolean;
}

/**
 * Öğrencinin bugünkü çalışmalarından 3 günlük görev üretir:
 * 1. Günlük soru hedefini tamamla
 * 2. Bugün en az 1 testte %80+ başarı yakala
 * 3. Akıllı tekrarı erit veya günün serisini koru
 */
export function buildDailyQuests(
  user: DailyState | null | undefined,
  attempts: readonly TestAttempt[],
  dueReviewCount: number,
  now = new Date(),
): DailyQuestSummary {
  const today = localDay(now);
  const progress = goalProgress(user ?? {}, now);

  const todayAttempts = attempts.filter((a) => localDay(new Date(a.startedAt)) === today);
  const highAccuracyTests = todayAttempts.filter(
    (a) => a.totalCount > 0 && a.correctCount / a.totalCount >= 0.8,
  ).length;

  const workedToday = user?.lastPlayedDate === today || todayAttempts.length > 0;
  const reviewCleared = dueReviewCount === 0 && workedToday;

  const quests: DailyQuest[] = [
    {
      id: 'goal',
      icon: '🎯',
      title: `Bugün ${progress.goal} soru çöz`,
      subtitle: progress.done >= progress.goal ? 'Günlük hedef tamamlandı!' : `${progress.goal - progress.done} soru kaldı`,
      current: Math.min(progress.done, progress.goal),
      target: progress.goal,
      done: progress.done >= progress.goal,
      xpReward: 25,
      link: '/panel/kategoriler',
    },
    {
      id: 'accuracy',
      icon: '🏹',
      title: 'Keskin nişancı (%80+ test)',
      subtitle: highAccuracyTests > 0 ? 'Bugün yüksek başarı yakaladın!' : 'Bir testte en az %80 doğru yap',
      current: Math.min(highAccuracyTests, 1),
      target: 1,
      done: highAccuracyTests >= 1,
      xpReward: 30,
      link: '/panel/kategoriler',
    },
    {
      id: 'consistency',
      icon: dueReviewCount > 0 ? '🧠' : '🔥',
      title: dueReviewCount > 0 ? 'Bekleyen tekrarları temizle' : 'Günün serisini koru',
      subtitle:
        dueReviewCount > 0
          ? `${dueReviewCount} tekrar kartı seni bekliyor`
          : reviewCleared
            ? 'Harika, bugün serini korudun!'
            : '1 test veya düello ile bugünü işaretle',
      current: dueReviewCount > 0 ? 0 : workedToday ? 1 : 0,
      target: 1,
      done: dueReviewCount > 0 ? false : workedToday,
      xpReward: 20,
      link: dueReviewCount > 0 ? '/tekrar' : '/duello/yeni',
    },
  ];

  const completedCount = quests.filter((q) => q.done).length;
  return {
    quests,
    completedCount,
    totalCount: quests.length,
    allDone: completedCount === quests.length,
  };
}
