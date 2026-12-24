// OTOMATIK KOPYA: OdivonSchool/src/app/core/ottoman-quiz.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  getEraById,
  OTTOMAN_ERAS,
  OTTOMAN_MILESTONES,
  OTTOMAN_SULTANS,
  OttomanQuizQuestion,
} from './ottoman-history';

export type QuizTopicId = 'all' | 'padisahlar' | 'savaslar' | 'islahatlar' | 'kultur';

export interface TaggedOttomanQuestion extends OttomanQuizQuestion {
  id?: string;
  topic: Exclude<QuizTopicId, 'all'>;
  topicLabel: string;
  fromDb?: boolean;
}

export interface OttomanQuizDbDoc {
  id?: string;
  topic: Exclude<QuizTopicId, 'all'>;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  active?: boolean;
}

export const QUIZ_TOPICS: readonly { id: QuizTopicId; label: string; icon: string }[] = [
  { id: 'all', label: 'Karışık (Tümü)', icon: '🎲' },
  { id: 'padisahlar', label: 'Padişahlar & Dönemler', icon: '👑' },
  { id: 'savaslar', label: 'Savaşlar & Antlaşmalar', icon: '⚔️' },
  { id: 'islahatlar', label: 'Islahatlar & Fermanlar', icon: '📜' },
  { id: 'kultur', label: 'Kültür, Sanat & Bilim', icon: '🕌' },
];

export const QUIZ_LENGTHS: readonly number[] = [10, 20, 30, 50];

export const QUIZ_TOPIC_LABELS: Record<Exclude<QuizTopicId, 'all'>, string> = {
  padisahlar: 'Padişahlar & Dönemler',
  savaslar: 'Savaşlar & Antlaşmalar',
  islahatlar: 'Islahatlar & Fermanlar',
  kultur: 'Kültür, Sanat & Bilim',
};

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistinct<T>(items: readonly T[], count: number, exclude: (item: T) => boolean): T[] {
  const pool = items.filter((i) => !exclude(i));
  return shuffleArray(pool).slice(0, count);
}

/**
 * Firestore belgesini uygulama içi soru formatına dönüştürür ve seçenekleri karıştırır.
 */
export function mapDbDocToQuestion(doc: OttomanQuizDbDoc): TaggedOttomanQuestion | null {
  if (
    !doc ||
    !QUIZ_TOPIC_LABELS[doc.topic] ||
    typeof doc.prompt !== 'string' ||
    !Array.isArray(doc.options) ||
    doc.options.length !== 4 ||
    !Number.isInteger(doc.correctIndex) ||
    doc.correctIndex < 0 ||
    doc.correctIndex > 3
  ) {
    return null;
  }

  const correctAnswer = doc.options[doc.correctIndex];
  const shuffledOptions = shuffleArray(doc.options);
  return {
    id: doc.id,
    topic: doc.topic,
    topicLabel: QUIZ_TOPIC_LABELS[doc.topic],
    prompt: doc.prompt,
    options: shuffledOptions,
    correctIndex: shuffledOptions.indexOf(correctAnswer),
    explanation: doc.explanation,
    fromDb: true,
  };
}

/**
 * Veritabanındaki sorulara ek olarak (veya çevrimdışı yedek olarak)
 * 36 padişah ve 24 dönüm noktasından dinamik türetilen sorular.
 */
export function buildDynamicOttomanQuestions(): TaggedOttomanQuestion[] {
  const pool: TaggedOttomanQuestion[] = [];

  for (const s of OTTOMAN_SULTANS) {
    for (const ev of s.keyEvents) {
      const distractors = pickDistinct(OTTOMAN_SULTANS, 3, (o) => o.order === s.order).map((o) => o.name);
      const options = shuffleArray([s.name, ...distractors]);
      const isReform = /ıslahat|ferman|meşrutiyet|anayasa|kanun|bütçe|nizam|matbaa|mühendishane|sened|esham|ekber/i.test(
        `${ev.title} ${ev.detail}`,
      );
      const topic: Exclude<QuizTopicId, 'all'> = isReform ? 'islahatlar' : 'savaslar';
      pool.push({
        topic,
        topicLabel: QUIZ_TOPIC_LABELS[topic],
        prompt: `“${ev.title}” (${ev.year}) hangi Osmanlı padişahı döneminde gerçekleşmiştir?`,
        options,
        correctIndex: options.indexOf(s.name),
        explanation: `${ev.title} (${ev.year}), ${s.name} (${s.reignLabel}) döneminde yaşanmıştır: ${ev.detail}`,
      });
    }
  }

  for (const s of OTTOMAN_SULTANS) {
    const era = getEraById(s.eraId);
    const distractors = pickDistinct(OTTOMAN_ERAS, 3, (e) => e.id === era.id).map((e) => e.name);
    const options = shuffleArray([era.name, ...distractors]);
    pool.push({
      topic: 'padisahlar',
      topicLabel: QUIZ_TOPIC_LABELS.padisahlar,
      prompt: `${s.name} (${s.reignLabel}) Osmanlı tarihinin hangi döneminde tahtta bulunmuştur?`,
      options,
      correctIndex: options.indexOf(era.name),
      explanation: `${s.name}, ${era.name} (${era.years}) padişahıdır. ${s.summary}`,
    });
  }

  for (let i = 0; i < OTTOMAN_SULTANS.length - 1; i++) {
    const current = OTTOMAN_SULTANS[i];
    const next = OTTOMAN_SULTANS[i + 1];
    const distractors = pickDistinct(
      OTTOMAN_SULTANS,
      3,
      (o) => o.order === next.order || o.order === current.order,
    ).map((o) => o.name);
    const options = shuffleArray([next.name, ...distractors]);
    pool.push({
      topic: 'padisahlar',
      topicLabel: QUIZ_TOPIC_LABELS.padisahlar,
      prompt: `${current.order}. Padişah ${current.name} döneminin hemen ardından tahta hangi padişah çıkmıştır?`,
      options,
      correctIndex: options.indexOf(next.name),
      explanation: `${current.name} (${current.reignLabel}) sonrasında ${next.order}. Padişah ${next.name} (${next.reignLabel}) tahta geçmiştir.`,
    });
  }

  for (const s of OTTOMAN_SULTANS) {
    const distractors = pickDistinct(OTTOMAN_SULTANS, 3, (o) => o.order === s.order).map((o) => o.name);
    const options = shuffleArray([s.name, ...distractors]);
    const prompt = s.mahlas
      ? `Şiirlerinde “${s.mahlas}” mahlasını kullanan ve “${s.epithet}” unvanıyla bilinen padişah kimdir?`
      : `“${s.epithet}” unvanıyla anılan ${s.order}. Osmanlı padişahı kimdir?`;
    pool.push({
      topic: 'padisahlar',
      topicLabel: QUIZ_TOPIC_LABELS.padisahlar,
      prompt,
      options,
      correctIndex: options.indexOf(s.name),
      explanation: `${s.name} (${s.reignLabel}) — ${s.examTip}`,
    });
  }

  for (const m of OTTOMAN_MILESTONES) {
    const distractors = pickDistinct(OTTOMAN_MILESTONES, 3, (o) => o.id === m.id).map((o) => o.title);
    const options = shuffleArray([m.title, ...distractors]);
    const topic: Exclude<QuizTopicId, 'all'> = m.category === 'ferman' ? 'islahatlar' : 'savaslar';
    pool.push({
      topic,
      topicLabel: QUIZ_TOPIC_LABELS[topic],
      prompt: `Aşağıdaki tarihî gelişmelerden hangisi şu sonucu doğurmuştur: “${m.significance}”`,
      options,
      correctIndex: options.indexOf(m.title),
      explanation: `${m.title} (${m.year}, ${m.sultanName} dönemi): ${m.summary}`,
    });
  }

  return pool;
}

export function selectQuizQuestions(
  dbQuestions: readonly TaggedOttomanQuestion[],
  count: number,
  topic: QuizTopicId,
): TaggedOttomanQuestion[] {
  const filterByTopic = (list: readonly TaggedOttomanQuestion[]) =>
    topic === 'all' ? [...list] : list.filter((q) => q.topic === topic);

  const dbPool = shuffleArray(filterByTopic(dbQuestions));
  if (dbPool.length >= count) {
    return dbPool.slice(0, count);
  }

  // DB'deki tüm uygun soruları öne al; eksik kalırsa dinamik havuzla tamamla.
  const seenPrompts = new Set(dbPool.map((q) => q.prompt.toLocaleLowerCase('tr')));
  const dynamicExtras = shuffleArray(filterByTopic(buildDynamicOttomanQuestions())).filter(
    (q) => !seenPrompts.has(q.prompt.toLocaleLowerCase('tr')),
  );
  return [...dbPool, ...dynamicExtras].slice(0, count);
}
