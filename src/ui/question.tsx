import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, FadeOutLeft, ZoomIn } from 'react-native-reanimated';

import type { Question } from '@/shared/models/question';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';

import { PressableScale } from './index';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Bir soru ve şıkları. `picked` seçilen şık, `revealed` doğru/yanlış
 * gösterilsin mi. Soru değişince kart sağdan kayarak gelir.
 */
export function QuestionCard({
  q,
  number,
  picked,
  revealed,
  onPick,
}: {
  q: Question;
  number: number;
  picked: string | null;
  revealed: boolean;
  onPick: (optionId: string) => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <Animated.View key={q.id} entering={FadeInRight.duration(320)} exiting={FadeOutLeft.duration(200)} style={{ gap: space.md }}>
      <View style={s.promptCard}>
        <Text style={s.qNo}>Soru {number}</Text>
        <Text style={s.prompt} selectable>
          {q.prompt}
        </Text>
      </View>
      {q.options.map((o, i) => {
        const isPicked = picked === o.id;
        const isRight = revealed && o.id === q.correctOptionId;
        const isWrong = revealed && isPicked && o.id !== q.correctOptionId;
        const dim = revealed && !isRight && !isWrong;
        const border = isRight ? t.c.success : isWrong ? t.c.danger : isPicked ? t.c.primary : t.c.border;
        const bg = isRight ? t.c.successSoft : isWrong ? t.c.dangerSoft : isPicked ? t.c.primarySoft : t.c.surface;
        const letterBg = isRight ? t.c.success : isWrong ? t.c.danger : isPicked ? t.c.primary : t.c.track;
        const letterFg = isRight || isWrong || isPicked ? '#fff' : t.c.textMuted;
        return (
          <PressableScale
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: isPicked, disabled: revealed }}
            accessibilityLabel={`${LETTERS[i]} şıkkı: ${o.text}${isRight ? ', doğru cevap' : isWrong ? ', yanlış' : ''}`}
            disabled={revealed}
            onPress={() => onPick(o.id)}
            style={[s.option, { borderColor: border, backgroundColor: bg, opacity: dim ? 0.55 : 1 }]}>
            <View style={[s.letter, { backgroundColor: letterBg }]}>
              <Text style={[s.letterText, { color: letterFg }]}>{LETTERS[i]}</Text>
            </View>
            <Text style={s.optionText}>{o.text}</Text>
            {isRight ? (
              <Animated.View entering={ZoomIn.springify()}>
                <Ionicons name="checkmark-circle" size={24} color={t.c.success} />
              </Animated.View>
            ) : isWrong ? (
              <Animated.View entering={ZoomIn.springify()}>
                <Ionicons name="close-circle" size={24} color={t.c.danger} />
              </Animated.View>
            ) : null}
          </PressableScale>
        );
      })}
    </Animated.View>
  );
}

/** Yanlış cevaptan sonra açılan öğretici açıklama. */
export function Explanation({ q, correct }: { q: Question; correct: boolean }) {
  const t = useTheme();
  const s = useStyles();
  const right = q.options.find((o) => o.id === q.correctOptionId);
  return (
    <Animated.View entering={FadeIn.duration(300)} style={[s.explain, { borderColor: correct ? t.c.success : t.c.warning }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name={correct ? 'sparkles' : 'bulb'} size={20} color={correct ? t.c.success : t.c.warning} />
        <Text style={s.explainTitle}>{correct ? 'Doğru!' : `Doğru cevap: ${right?.text ?? ''}`}</Text>
      </View>
      {q.explanation ? <Text style={s.explainText}>{q.explanation}</Text> : null}
    </Animated.View>
  );
}

const useStyles = makeStyles((t) => ({
  promptCard: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === 'dark' ? 1 : 0,
    borderColor: t.c.border,
    padding: space.lg,
    gap: space.sm,
  },
  qNo: { fontSize: font.tiny, fontWeight: '900', color: t.c.primary, letterSpacing: 1, textTransform: 'uppercase' },
  prompt: { fontSize: 17, lineHeight: 25, fontWeight: '600', color: t.c.text },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderWidth: 2, borderRadius: radius.md, padding: space.md },
  letter: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontWeight: '900', fontSize: font.small },
  optionText: { flex: 1, fontSize: font.body, lineHeight: 21, color: t.c.text, fontWeight: '600' },
  explain: { backgroundColor: t.c.surface, borderRadius: radius.lg, borderLeftWidth: 4, padding: space.lg, gap: space.sm },
  explainTitle: { flex: 1, fontSize: font.body, fontWeight: '800', color: t.c.text },
  explainText: { fontSize: font.body, lineHeight: 22, color: t.c.textMuted },
}));
