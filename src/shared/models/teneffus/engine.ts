// OTOMATIK KOPYA: OdivonSchool/src/app/models/teneffus/engine.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * Teneffüs Oyunları eklenti (plugin) motor sözleşmesi.
 * Her oyun saf (pure) TypeScript fonksiyonları olarak uygulanır;
 * böylece hem Durable Object içinde çalışır hem izole birim testlerine uygundur.
 */
import type { GradeBand, TeneffusGameMeta } from './catalog';
import type { TeneffusEvent, TeneffusGameResult } from './protocol';

export interface EnginePlayer {
  uid: string;
  name: string;
  isBot: boolean;
  team: 'A' | 'B' | null;
}

export interface EngineContext {
  gradeBand: GradeBand;
  classroomMode: boolean;
  hostUid: string;
  hostPlays: boolean;
}

export type ViewerRole = 'player' | 'board' | 'spectator';

export interface ActionResult<TState> {
  ok: boolean;
  state: TState;
  error?: string;
  event?: Omit<TeneffusEvent, 'id'>;
}

export interface TickResult<TState> {
  state: TState;
  changed: boolean;
  event?: Omit<TeneffusEvent, 'id'>;
}

export interface TeneffusGameEngine<TState = unknown, TAction = unknown, TConfig = Record<string, unknown>> {
  readonly meta: TeneffusGameMeta;
  defaultConfig(): TConfig;
  validateConfig(raw: Record<string, unknown> | undefined): TConfig;
  createInitialState(players: EnginePlayer[], config: TConfig, now: number, ctx: EngineContext): TState;
  applyAction(state: TState, uid: string, action: TAction, now: number, ctx: EngineContext): ActionResult<TState>;
  tick(state: TState, now: number, ctx: EngineContext): TickResult<TState>;
  nextDeadline(state: TState): number | null;
  /** Gizli bilgileri izleyiciye göre filtreleyip istemci görünümü üretir. */
  projectState(state: TState, viewerUid: string, role: ViewerRole): unknown;
  getResult(state: TState): TeneffusGameResult | null;
  /** Bot hamlesi destekleyen 1v1 oyunlarda sıradaki bot aksiyonunu üretir. */
  botAction?(state: TState, botUid: string, now: number): TAction | null;
  /** Öğretmen/Host "Sırayı Atla" bastığında oyunu ilerletir. */
  skipTurn?(state: TState, now: number, ctx: EngineContext): TickResult<TState>;
}
