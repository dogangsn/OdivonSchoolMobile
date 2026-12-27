/**
 * Kelime tahtaları (web features/teneffus/games karşılıkları):
 * Adam Asmaca, Kelime Zinciri, İsim-Şehir-Hayvan, Tabu.
 */
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import type { HangmanView, IsimSehirView, TabuView, WordChainView } from '@/shared/models/teneffus/games';
import { font, radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/provider';
import { PressableScale } from '@/ui';

import { TurnBanner } from './fx';
import { Chip, GameButton, Hint, nameOf, PlayerPill, Row, SendRow, tapLight, type BoardProps } from './kit';

// ---------------------------------------------------------------- Adam Asmaca

const TR_KEYS = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');

export function HangmanBoard({ view: v, myUid, players, act }: BoardProps<HangmanView>) {
  const t = useTheme();
  const s = useStyles();
  const myTurn = v.turnUid === myUid;
  const wrong = v.wrongLetters.length;
  const ink = t.c.text;
  const red = '#ea580c';
  return (
    <View style={s.wrap}>
      <Row>
        <Chip label={`📂 ${v.category}`} />
        <Chip label={`Tur ${v.round}/${v.maxRounds}`} />
        <Chip label={`❌ ${wrong}/${v.maxWrong}`} tone="bad" />
      </Row>
      <Svg width={150} height={160} viewBox="0 0 140 150">
        <Line x1={15} y1={140} x2={95} y2={140} stroke={ink} strokeWidth={4} />
        <Line x1={35} y1={140} x2={35} y2={15} stroke={ink} strokeWidth={4} />
        <Line x1={35} y1={15} x2={95} y2={15} stroke={ink} strokeWidth={4} />
        <Line x1={95} y1={15} x2={95} y2={34} stroke={ink} strokeWidth={3} />
        {wrong >= 1 ? <Circle cx={95} cy={46} r={12} fill="none" stroke={red} strokeWidth={3} /> : null}
        {wrong >= 2 ? <Line x1={95} y1={58} x2={95} y2={96} stroke={red} strokeWidth={3} /> : null}
        {wrong >= 3 ? <Line x1={95} y1={68} x2={77} y2={84} stroke={red} strokeWidth={3} /> : null}
        {wrong >= 4 ? <Line x1={95} y1={68} x2={113} y2={84} stroke={red} strokeWidth={3} /> : null}
        {wrong >= 5 ? <Line x1={95} y1={96} x2={80} y2={122} stroke={red} strokeWidth={3} /> : null}
        {wrong >= 6 ? <Line x1={95} y1={96} x2={110} y2={122} stroke={red} strokeWidth={3} /> : null}
      </Svg>
      <Row style={{ gap: 6 }}>
        {v.masked.map((ch, i) => (
          <View key={i} style={s.slot}>
            {ch === '_' ? null : (
              <Animated.Text entering={ZoomIn.springify()} style={s.slotText}>
                {ch}
              </Animated.Text>
            )}
          </View>
        ))}
      </Row>
      {v.lastResult ? (
        <Animated.View entering={ZoomIn} style={s.banner}>
          <Text style={s.bannerText}>
            Kelime: {v.lastResult.word}{' '}
            {v.lastResult.solvedBy ? `— ${v.lastResult.solvedBy} bildi! 🎉` : '— Kimse bilemedi!'}
          </Text>
        </Animated.View>
      ) : (
        <TurnBanner
          mine={myTurn}
          color="#ea580c"
          text={
            myTurn
              ? '👉 Sıra sende! Harf seç ya da kelimeyi tahmin et.'
              : `⏳ Sıra: ${nameOf(players, v.turnUid, myUid)}`
          }
        />
      )}
      <View style={s.kbd}>
        {TR_KEYS.map((k) => {
          const ok = v.guessed.includes(k);
          const bad = v.wrongLetters.includes(k);
          return (
            <PressableScale
              key={k}
              accessibilityRole="button"
              accessibilityLabel={`Harf ${k}`}
              disabled={!myTurn || ok || bad}
              onPress={() => {
                tapLight();
                act({ kind: 'letter', ch: k });
              }}
              style={[
                s.key,
                ok && {
                  backgroundColor: t.c.successSoft,
                  borderColor: t.c.success,
                },
                bad && {
                  backgroundColor: t.c.dangerSoft,
                  borderColor: t.c.danger,
                  opacity: 0.6,
                },
                !myTurn && !ok && !bad && { opacity: 0.55 },
              ]}>
              <Text style={s.keyText}>{k}</Text>
            </PressableScale>
          );
        })}
      </View>
      {myTurn ? (
        <View style={{ alignSelf: 'stretch' }}>
          <SendRow
            placeholder="Kelimeyi biliyorsan yaz (+25 puan)"
            maxLength={24}
            button="Çöz"
            onSend={(word) => act({ kind: 'solve', word })}
          />
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- Kelime Zinciri

export function WordChainBoard({ view: v, myUid, players, act }: BoardProps<WordChainView>) {
  const s = useStyles();
  const myTurn = v.turnUid === myUid;
  const listRef = useRef<ScrollViewInstance>(null);
  return (
    <View style={s.wrap}>
      <View style={s.heroRow}>
        <View style={s.bigLetter}>
          <Text style={s.bigLetterText}>{v.requiredLetter}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.heroTitle}>“{v.requiredLetter}” harfiyle başlayan kelime!</Text>
          <Hint strong={myTurn}>
            {myTurn ? '⚡ Sıra SENDE! Hemen yaz!' : `Sıra: ${nameOf(players, v.turnUid, myUid)}`}
          </Hint>
        </View>
      </View>
      <ScrollView
        ref={listRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}
        style={{ alignSelf: 'stretch' }}>
        {v.history.length ? (
          v.history.map((h, i) => (
            <Animated.View key={i} entering={ZoomIn} style={s.chainChip}>
              <Text style={s.chainName}>{h.uid === myUid ? 'Sen' : h.name}</Text>
              <Text style={s.chainWord}>{h.word}</Text>
            </Animated.View>
          ))
        ) : (
          <Hint>Zincir ilk kelimeyle başlayacak.</Hint>
        )}
      </ScrollView>
      {myTurn ? (
        <View style={{ alignSelf: 'stretch' }}>
          <SendRow
            placeholder={`${v.requiredLetter} ile başlayan Türkçe kelime…`}
            maxLength={24}
            button="Gönder"
            autoFocus
            onSend={(text) => act({ kind: 'word', text })}
          />
        </View>
      ) : null}
      <Row>
        {v.activeOrder.map((uid) => (
          <PlayerPill
            key={uid}
            label={nameOf(players, uid, myUid)}
            score={v.scores[uid] ?? 0}
            active={uid === v.turnUid}
          />
        ))}
        {v.eliminated.map((uid) => (
          <Chip key={uid} label={`❌ ${nameOf(players, uid, myUid)}`} tone="bad" />
        ))}
      </Row>
    </View>
  );
}

// ---------------------------------------------------------------- İsim - Şehir - Hayvan

export function IsimSehirBoard({ view: v, myUid, isHost, isBoard, act }: BoardProps<IsimSehirView>) {
  const t = useTheme();
  const s = useStyles();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const round = useRef(0);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (v.round !== round.current) {
      round.current = v.round;
      setDraft({ ...v.myAnswers });
    }
  }, [v.round, v.myAnswers]);
  useEffect(
    () => () => {
      if (sendTimer.current) clearTimeout(sendTimer.current);
    },
    [],
  );
  const submitted = v.submittedUids.includes(myUid ?? '');

  const edit = (cat: string, val: string) => {
    const next = { ...draft, [cat]: val };
    setDraft(next);
    // Her tuşta değil, kısa aralıkla gönder (süre biterse sunucu son taslağı alır).
    if (sendTimer.current) clearTimeout(sendTimer.current);
    sendTimer.current = setTimeout(() => act({ kind: 'update', answers: next }), 350);
  };

  return (
    <View style={s.wrap}>
      <View style={s.heroRow}>
        <View style={[s.bigLetter, { backgroundColor: '#0ea5e9' }]}>
          <Text style={s.bigLetterText}>{v.letter}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.heroTitle}>
            Tur {v.round}/{v.maxRounds}
          </Text>
          <Hint>
            {v.phase === 'writing'
              ? `“${v.letter}” harfiyle tüm kutuları doldur! (${v.submittedUids.length} kişi bitirdi)`
              : 'Cevaplar açıldı! Tartışmalı kelimelere itiraz edebilirsin.'}
          </Hint>
        </View>
      </View>

      {v.phase === 'writing' && !isBoard ? (
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {v.categories.map((cat) => (
            <View key={cat} style={{ gap: 4 }}>
              <Text style={s.label}>{cat}</Text>
              <TextInput
                value={draft[cat] ?? ''}
                onChangeText={(x) => edit(cat, x)}
                editable={!submitted}
                maxLength={28}
                autoCorrect={false}
                placeholder={`${v.letter} ile başlayan ${cat.toLocaleLowerCase('tr-TR')}…`}
                placeholderTextColor={t.c.textFaint}
                style={[s.field, submitted && { opacity: 0.6 }]}
              />
            </View>
          ))}
          <GameButton
            label={submitted ? '✅ Gönderildi, diğerleri bekleniyor…' : "⚡ BİTTİ! (Süreyi 10 sn'ye indir)"}
            disabled={submitted}
            onPress={() => {
              if (sendTimer.current) clearTimeout(sendTimer.current);
              tapLight();
              act({ kind: 'finish', answers: draft });
            }}
          />
        </View>
      ) : v.phase === 'writing' ? (
        <Hint strong>
          🏫 Öğrenciler “{v.letter}” harfi için yazıyor… {v.submittedUids.length} öğrenci bitirdi
        </Hint>
      ) : null}

      {v.phase !== 'writing' ? (
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {v.rows.map((row) => (
            <Animated.View key={row.uid} entering={FadeIn} style={s.resultCard}>
              <View style={s.resultHead}>
                <Text style={s.resultName}>{row.uid === myUid ? 'Sen' : row.name}</Text>
                <Text style={s.resultTotal}>
                  +{row.roundTotal} · {v.totals[row.uid] ?? 0} puan
                </Text>
              </View>
              {v.categories.map((cat) => {
                const ans = row.answers[cat];
                const rej = row.rejected[cat];
                return (
                  <View key={cat} style={s.answerRow}>
                    <Text style={s.answerCat}>{cat}</Text>
                    <Text
                      style={[
                        s.answerWord,
                        rej && {
                          textDecorationLine: 'line-through',
                          color: t.c.danger,
                        },
                      ]}
                      numberOfLines={1}>
                      {ans || '—'}
                    </Text>
                    <Text style={s.answerPts}>+{row.points[cat] ?? 0}</Text>
                    {ans && isHost ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={rej ? 'Onayla' : 'Reddet'}
                        onPress={() =>
                          act({
                            kind: 'host_judge',
                            targetUid: row.uid,
                            category: cat,
                            valid: !!rej,
                          })
                        }
                        style={s.miniBtn}>
                        <Text style={s.miniText}>{rej ? 'Onayla' : 'Reddet'}</Text>
                      </PressableScale>
                    ) : ans && !isBoard && row.uid !== myUid ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel="İtiraz et"
                        onPress={() =>
                          act({
                            kind: 'vote_reject',
                            targetUid: row.uid,
                            category: cat,
                          })
                        }
                        style={s.miniBtn}>
                        <Text style={s.miniText}>İtiraz</Text>
                      </PressableScale>
                    ) : null}
                  </View>
                );
              })}
            </Animated.View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- Tabu

export function TabuBoard({ view: v, myUid, players, isHost, act }: BoardProps<TabuView>) {
  const t = useTheme();
  const s = useStyles();
  const canNarrate = v.myRole === 'narrator' || isHost;
  const canControl = v.myRole === 'controller' || isHost;
  return (
    <View style={s.wrap}>
      <Row>
        <PlayerPill label="🟣 Takım A" score={v.scores.A} active={v.activeTeam === 'A'} color="#7c3aed" />
        <Chip label={`Hedef ${v.targetScore}`} />
        <PlayerPill label="🟠 Takım B" score={v.scores.B} active={v.activeTeam === 'B'} color="#ea580c" />
      </Row>
      <Hint>
        Anlatıcı: {nameOf(players, v.narratorUid, myUid)}
        {v.controllerUid ? ` · Kontrolör: ${nameOf(players, v.controllerUid, myUid)}` : ''}
      </Hint>

      {v.phase === 'ready_turn' ? (
        <View style={s.panel}>
          <Text style={s.heroTitle}>
            Sıra Takım {v.activeTeam}: {nameOf(players, v.narratorUid, myUid)} anlatacak!
          </Text>
          {canNarrate ? (
            <GameButton label="🎙️ Turu başlat" onPress={() => act({ kind: 'begin_turn' })} />
          ) : (
            <Hint>Anlatıcının turu başlatması bekleniyor…</Hint>
          )}
        </View>
      ) : v.phase === 'describing' ? (
        <>
          {v.card ? (
            <Animated.View entering={ZoomIn.springify()} style={s.tabuCard}>
              <Text style={s.tabuWord}>{v.card.word}</Text>
              <Text style={s.tabuSub}>YASAKLI KELİMELER</Text>
              {v.card.forbidden.map((w) => (
                <Text key={w} style={s.tabuForbidden}>
                  🚫 {w}
                </Text>
              ))}
              <Row style={{ marginTop: 8 }}>
                {canNarrate ? (
                  <>
                    <TabuBtn label="✅ Doğru (+1)" bg="#16a34a" onPress={() => act({ kind: 'correct' })} />
                    <TabuBtn
                      label={`⏭️ Pas (${v.passLeft})`}
                      bg="#64748b"
                      disabled={v.passLeft <= 0}
                      onPress={() => act({ kind: 'pass' })}
                    />
                  </>
                ) : null}
                {canControl ? (
                  <TabuBtn label="🚨 TABU! (-1)" bg="#dc2626" onPress={() => act({ kind: 'tabu' })} />
                ) : null}
              </Row>
            </Animated.View>
          ) : (
            <View style={s.panel}>
              <Text style={{ fontSize: 44, textAlign: 'center' }}>🗣️</Text>
              <Hint strong>
                {v.myRole === 'guesser'
                  ? 'Anlatıcının ipuçlarından kelimeyi tahmin et!'
                  : `Takım ${v.activeTeam} anlatıyor…`}
              </Hint>
            </View>
          )}

          <View style={[s.panel, { gap: 8 }]}>
            <Text style={s.label}>💬 İpuçları</Text>
            {v.clues.length ? (
              v.clues.map((c) => (
                <View key={c.id} style={s.bubble}>
                  <Text style={s.bubbleText}>{c.text}</Text>
                </View>
              ))
            ) : (
              <Hint>Henüz yazılı ipucu yok (sınıf modunda sesli anlatabilirsiniz).</Hint>
            )}
            {v.lastGuess ? (
              <Text style={[s.lastGuess, v.lastGuess.correct && { color: t.c.success }]}>
                {v.lastGuess.name}: “{v.lastGuess.text}” {v.lastGuess.correct ? '✅' : ''}
              </Text>
            ) : null}
            {v.myRole === 'narrator' ? (
              <SendRow
                placeholder="Yasaklı kelimeleri kullanmadan ipucu yaz…"
                maxLength={80}
                onSend={(text) => act({ kind: 'clue', text })}
              />
            ) : v.myRole === 'guesser' ? (
              <SendRow placeholder="Tahminini yaz…" button="Tahmin" onSend={(text) => act({ kind: 'guess', text })} />
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

function TabuBtn({
  label,
  bg,
  onPress,
  disabled,
}: {
  label: string;
  bg: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tapLight();
        onPress();
      }}
      style={{
        backgroundColor: bg,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: radius.md,
        opacity: disabled ? 0.5 : 1,
      }}>
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: font.small }}>{label}</Text>
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { alignItems: 'center', gap: 14 },
  slot: {
    width: 30,
    height: 40,
    borderBottomWidth: 3,
    borderBottomColor: t.c.text,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  slotText: { fontSize: 24, fontWeight: '900', color: t.c.text },
  banner: {
    backgroundColor: t.c.warningSoft,
    padding: space.md,
    borderRadius: radius.md,
  },
  bannerText: { fontWeight: '800', color: t.c.text, textAlign: 'center' },
  kbd: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  key: {
    width: 38,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontWeight: '900', color: t.c.text, fontSize: font.h3 },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    alignSelf: 'stretch',
  },
  bigLetter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigLetterText: { color: '#fff', fontSize: 36, fontWeight: '900' },
  heroTitle: { color: t.c.text, fontWeight: '900', fontSize: font.h3 },
  chainChip: {
    backgroundColor: t.c.surface,
    borderWidth: 2,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chainName: { color: t.c.textMuted, fontSize: font.tiny, fontWeight: '700' },
  chainWord: { color: t.c.text, fontSize: font.body, fontWeight: '900' },
  label: { color: t.c.text, fontWeight: '800', fontSize: font.small },
  field: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: t.c.border,
    backgroundColor: t.c.surface,
    color: t.c.text,
    paddingHorizontal: 12,
    fontSize: font.body,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
    gap: 6,
  },
  resultHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultName: { fontWeight: '900', color: t.c.text, fontSize: font.body },
  resultTotal: { fontWeight: '900', color: t.c.primary, fontSize: font.small },
  answerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  answerCat: {
    width: 70,
    color: t.c.textMuted,
    fontSize: font.small,
    fontWeight: '700',
  },
  answerWord: {
    flex: 1,
    color: t.c.text,
    fontWeight: '800',
    fontSize: font.body,
  },
  answerPts: { color: t.c.success, fontWeight: '900', fontSize: font.small },
  miniBtn: {
    backgroundColor: t.c.track,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  miniText: { color: t.c.text, fontWeight: '800', fontSize: font.tiny },
  panel: {
    alignSelf: 'stretch',
    gap: 10,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.c.border,
    padding: space.md,
  },
  tabuCard: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: '#fff7ed',
    borderWidth: 3,
    borderColor: '#f97316',
    borderRadius: radius.lg,
    padding: space.lg,
    gap: 4,
  },
  tabuWord: { fontSize: 30, fontWeight: '900', color: '#9a3412' },
  tabuSub: {
    fontSize: font.tiny,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: '#c2410c',
    marginBottom: 4,
  },
  tabuForbidden: { fontSize: font.body, fontWeight: '800', color: '#7c2d12' },
  bubble: {
    backgroundColor: t.c.primarySoft,
    borderRadius: radius.md,
    padding: 10,
    alignSelf: 'flex-start',
  },
  bubbleText: { color: t.c.text, fontWeight: '700' },
  lastGuess: { color: t.c.textMuted, fontWeight: '800' },
}));
