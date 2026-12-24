/**
 * Kahramanla Ders akışı: web features/hero-lesson/hero-lesson-page.ts'in
 * Angular'dan arındırılmış hâli (aynı adımlar, aynı puanlama). Ekran her
 * değişiklikte onChange ile yenilenir.
 */
import type { LessonStage } from '@/shared/features/hero-lesson/lesson-world3d';
import { lessonText, type HeroLesson, type LessonBeat, type LessonScene } from '@/shared/core/hero-lessons';
import { adventureStars, roundsFor, type AdventureRound, type HeroDef } from '@/shared/games/adventure3d';
import type { GameMistake, GameOutcome } from '@/shared/games/game-models';

import { feel } from '@/features/games/kit';

import { speakLine, stopSpeaking } from './kit';

export type Stage = 'intro' | 'lesson' | 'done';
export type Wait = 'none' | 'next' | 'do' | 'answer' | 'reveal' | 'practice' | 'practice-learn' | 'finish';
type Round = AdventureRound & { scene?: LessonScene };

export class LessonRunner {
  stage: Stage = 'intro';
  voice = true;
  index = 0;
  wait: Wait = 'none';
  line = '';
  shown = '';
  card: { title: string; text: string } | null = null;
  remember: string[] | null = null;
  tries = 0;
  disabled: number[] = [];
  picked: number | null = null;
  explain: string | null = null;
  practice: Round[] = [];
  pIndex = 0;
  outcome: GameOutcome | null = null;

  world: LessonStage | null = null;
  private token = 0;
  private correct = 0;
  private total = 0;
  private score = 0;
  private mistakes: GameMistake[] = [];
  private startedAt = 0;
  private typer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  constructor(
    readonly lesson: HeroLesson,
    public hero: HeroDef,
    private onChange: () => void,
    private onFinish: (o: GameOutcome) => void
  ) {}

  private changed() {
    if (!this.destroyed) this.onChange();
  }

  get beat(): LessonBeat | null {
    return this.lesson.beats[this.index] ?? null;
  }
  get pRound(): Round | null {
    return this.wait === 'practice' || this.wait === 'practice-learn' ? (this.practice[this.pIndex] ?? null) : null;
  }
  get options(): string[] {
    const b = this.beat;
    if (this.pRound) return this.pRound.options;
    return b?.kind === 'ask' && (this.wait === 'answer' || this.wait === 'reveal' || this.picked !== null)
      ? b.options
      : [];
  }
  get correctIdx(): number {
    if (this.pRound) return this.pRound.correct;
    const b = this.beat;
    return b?.kind === 'ask' ? b.correct : -1;
  }
  get progressPct(): number {
    return (this.index / this.lesson.beats.length) * 100;
  }

  /** Dünya kurulunca: girişte dersin ilk sahnesi görünsün. */
  attach(world: LessonStage) {
    this.world = world;
    const first = this.lesson.beats.find((b) => (b.kind === 'say' || b.kind === 'ask') && b.scene);
    if (first && (first.kind === 'say' || first.kind === 'ask') && first.scene) world.showScene(first.scene);
  }

  setLine(l: string) {
    this.line = l;
    if (this.typer) clearInterval(this.typer);
    this.typer = null;
    this.shown = '';
    if (l) {
      this.world?.nudge();
      let n = 0;
      this.typer = setInterval(() => {
        n = Math.min(l.length, n + 3);
        this.shown = l.slice(0, n);
        if (n >= l.length && this.typer) {
          clearInterval(this.typer);
          this.typer = null;
        }
        this.changed();
      }, 40);
    }
    this.changed();
  }

  start() {
    this.correct = 0;
    this.total = 0;
    this.score = 0;
    this.mistakes = [];
    this.startedAt = Date.now();
    this.outcome = null;
    this.stage = 'lesson';
    void this.enter(0);
  }

  private t(text: string) {
    return lessonText(text, this.hero.name);
  }

  private async say(text: string) {
    const line = this.t(text);
    this.setLine(line);
    if (this.voice) await speakLine(line);
  }

  private async afterLine(token: number) {
    this.wait = 'next';
    this.changed();
    if (!this.voice) return;
    await new Promise((r) => setTimeout(r, 700));
    if (token === this.token && this.wait === 'next') this.next();
  }

  private async enter(i: number) {
    const token = ++this.token;
    this.index = i;
    this.tries = 0;
    this.disabled = [];
    this.picked = null;
    this.explain = null;
    this.wait = 'none';
    const b = this.lesson.beats[i];
    if (!b) return;
    if (b.kind !== 'say') this.card = null;
    this.changed();
    const w = this.world;
    switch (b.kind) {
      case 'say':
        this.card = b.card ?? null;
        if (b.scene) w?.showScene(b.scene);
        w?.pose(b.pose ?? 'talk');
        await this.say(b.text);
        if (token !== this.token) return;
        w?.pose('idle');
        await this.afterLine(token);
        return;
      case 'do':
        w?.pose('point');
        this.wait = 'do';
        await this.say(b.prompt);
        return;
      case 'ask':
        if (b.scene) w?.showScene(b.scene);
        w?.pose(b.heroMistake ? 'think' : 'talk');
        this.wait = 'answer';
        await this.say(b.prompt);
        if (token === this.token) w?.pose('idle');
        return;
      case 'practice':
        this.practice = b.rounds
          ? b.rounds.slice(0, b.count)
          : b.adventure && b.setId
            ? roundsFor(b.adventure, b.setId).slice(0, b.count)
            : [];
        this.pIndex = 0;
        w?.pose('talk');
        await this.say(b.intro);
        if (token !== this.token) return;
        this.showPractice();
        return;
      case 'remember':
        this.remember = b.items;
        void w?.celebrate();
        this.wait = 'finish';
        await this.say(b.text);
        for (const item of b.items) {
          if (token !== this.token || !this.voice) break;
          await speakLine(this.t(item));
        }
        return;
    }
  }

  next() {
    if (this.stage !== 'lesson') return;
    stopSpeaking();
    if (this.wait === 'practice-learn') return this.nextPractice();
    const i = this.index + 1;
    if (i >= this.lesson.beats.length) this.finish();
    else void this.enter(i);
  }

  async doNow() {
    const b = this.beat;
    if (b?.kind !== 'do' || this.wait !== 'do') return;
    const token = ++this.token;
    this.wait = 'none';
    this.changed();
    stopSpeaking();
    feel.tap();
    await this.world?.act(b.action);
    if (token !== this.token) return;
    feel.good();
    await this.say(b.after);
    if (token !== this.token) return;
    await this.afterLine(token);
  }

  async choose(i: number) {
    if (this.pRound) return this.choosePractice(i);
    const b = this.beat;
    if (b?.kind !== 'ask' || this.wait !== 'answer' || this.disabled.includes(i) || i < 0 || i >= b.options.length)
      return;
    const token = ++this.token;
    stopSpeaking();
    this.picked = i;
    const w = this.world;
    if (i === b.correct) {
      if (this.tries === 0) {
        this.correct++;
        this.score += 10;
      }
      this.total++;
      this.wait = 'none';
      feel.good();
      void w?.react(true);
      await this.say(b.praise);
      if (token !== this.token) return;
      await this.afterLine(token);
      return;
    }
    feel.bad();
    if (this.tries === 0)
      this.mistakes.push({ prompt: this.t(b.prompt), correctAnswer: b.options[b.correct], given: b.options[i] });
    this.tries++;
    this.disabled = [...this.disabled, i];
    if (this.tries === 1 && b.options.length > 2) {
      void w?.react(false);
      await this.say(b.hint);
      return;
    }
    if (this.tries === 1) void w?.react(false);
    this.total++;
    this.wait = 'reveal';
    this.picked = b.correct;
    this.explain = this.t(b.explain);
    if (b.pickScene) void w?.highlight(b.correct);
    await this.say(b.explain);
  }

  private showPractice() {
    const r = this.practice[this.pIndex];
    if (!r) return this.next();
    this.picked = null;
    this.explain = null;
    if (r.scene) this.world?.showScene(r.scene);
    this.world?.showRound(r);
    this.wait = 'practice';
    this.setLine(r.prompt);
    if (this.voice) void speakLine(`${r.prompt} ${r.options.join(', ')}`);
  }

  private async choosePractice(i: number) {
    const r = this.pRound;
    if (!r || this.wait !== 'practice' || i < 0 || i >= r.options.length) return;
    const token = ++this.token;
    stopSpeaking();
    this.picked = i;
    this.total++;
    const ok = i === r.correct;
    this.wait = 'none';
    this.changed();
    if (ok) {
      this.correct++;
      this.score += 10;
      feel.good();
      this.setLine(this.hero.cheers[this.pIndex % this.hero.cheers.length]);
      await this.world?.playAnswer(i, true, r.correct);
      if (token === this.token) this.nextPractice();
      return;
    }
    feel.bad();
    this.mistakes.push({ prompt: r.prompt, correctAnswer: r.options[r.correct], given: r.options[i] });
    await this.world?.playAnswer(i, false, r.correct);
    if (token !== this.token) return;
    // pRound okunabilsin diye önce bekleme durumu.
    this.wait = 'practice-learn';
    this.explain = r.explanation;
    this.changed();
    if (this.voice) void speakLine(r.explanation);
  }

  private nextPractice() {
    if (this.pIndex + 1 >= this.practice.length) {
      this.wait = 'none';
      this.practice = [];
      const i = this.index + 1;
      if (i >= this.lesson.beats.length) this.finish();
      else void this.enter(i);
      return;
    }
    this.pIndex++;
    this.showPractice();
  }

  finish() {
    if (this.stage !== 'lesson') return;
    ++this.token;
    stopSpeaking();
    feel.combo();
    const l = this.lesson;
    this.outcome = {
      gameType: 'adventure',
      gameKey: `konu-${l.slug}`,
      title: `Kahramanla Ders · ${l.title}`,
      subject: l.subject,
      grade: l.grades.length === 1 ? l.grades[0] : null,
      score: this.score,
      stars: adventureStars(this.correct, Math.max(1, this.total)),
      correct: this.correct,
      total: this.total,
      durationMs: Date.now() - this.startedAt,
      mistakes: this.mistakes,
    };
    this.world = null;
    this.remember = null;
    this.card = null;
    this.stage = 'done';
    this.onFinish(this.outcome);
    this.changed();
  }

  /** Sahneye dokunuş: "do" adımında hedef, sahneden seçmeli soruda pasta. */
  tap(ev: MouseEvent) {
    const w = this.world;
    if (!w) return;
    if (this.wait === 'do' && w.hitsTarget(ev)) return void this.doNow();
    const b = this.beat;
    if (this.wait === 'answer' && b?.kind === 'ask' && b.pickScene) {
      const i = w.pickOption(ev);
      if (i !== null) void this.choose(i);
    }
  }

  replay() {
    this.outcome = null;
    this.index = 0;
    this.wait = 'none';
    this.line = '';
    this.shown = '';
    this.stage = 'intro';
    this.changed();
  }

  destroy() {
    this.destroyed = true;
    ++this.token;
    if (this.typer) clearInterval(this.typer);
    stopSpeaking();
  }
}
