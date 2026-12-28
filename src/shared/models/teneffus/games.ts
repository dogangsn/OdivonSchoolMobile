// OTOMATIK KOPYA: OdivonSchool/src/app/models/teneffus/games.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
/**
 * 11 Teneffüs Oyununun paylaşımlı görünüm (View) ve aksiyon (Action) tipleri.
 */

// 1. XOX
export interface XoxView {
  size: 3 | 5;
  winLen: 3 | 4;
  board: (0 | 1 | null)[]; // 0 = X (players[0]), 1 = O (players[1])
  players: [string, string];
  turnIdx: 0 | 1;
  round: number;
  maxRounds: number;
  scores: [number, number];
  winLine: number[] | null;
  roundWinner: 0 | 1 | 'draw' | null;
  turnDeadline: number | null;
}
export type XoxAction = { kind: 'place'; cell: number };

// 2. SOS
export interface SosLine {
  cells: [number, number, number];
  by: 0 | 1;
}
export interface SosView {
  size: 5 | 7;
  board: ('S' | 'O' | null)[];
  players: [string, string];
  turnIdx: 0 | 1;
  scores: [number, number];
  lines: SosLine[];
  turnDeadline: number | null;
}
export type SosAction = { kind: 'place'; cell: number; letter: 'S' | 'O' };

// 3. Amiral Battı
export interface BattleshipShipSpec {
  id: string;
  name: string;
  length: number;
}
export interface PlacedShip {
  id: string;
  cells: number[];
  sunk: boolean;
}
export interface BattleshipView {
  size: 8 | 10;
  phase: 'placement' | 'battle' | 'done';
  players: [string, string];
  turnIdx: 0 | 1;
  ready: [boolean, boolean];
  shipSpecs: BattleshipShipSpec[];
  /** Yalnızca kendi gemileri (veya tahta modunda sadece batanlar). */
  myShips: PlacedShip[];
  /** Rakibin yalnızca BATAN gemileri. */
  enemySunkShips: PlacedShip[];
  /** Kendi tahtasına yapılan atışlar (hücre -> 'hit' | 'miss'). */
  incomingShots: Record<number, 'hit' | 'miss'>;
  /** Rakip tahtasına yaptığı atışlar. */
  outgoingShots: Record<number, 'hit' | 'miss'>;
  /** Kalan gemi sayıları [p0, p1]. */
  shipsLeft: [number, number];
  phaseDeadline: number | null;
}
export type BattleshipAction =
  | { kind: 'place_ships'; ships: { id: string; cells: number[] }[] }
  | { kind: 'auto_place' }
  | { kind: 'fire'; cell: number };

// 4. İsim / Şehir / Hayvan
export interface IsimSehirRowResult {
  uid: string;
  name: string;
  answers: Record<string, string>;
  points: Record<string, number>;
  rejected: Record<string, boolean>;
  roundTotal: number;
}
export interface IsimSehirView {
  phase: 'writing' | 'voting' | 'done';
  round: number;
  maxRounds: number;
  letter: string;
  categories: string[];
  deadline: number | null;
  stoppedBy: string | null;
  submittedUids: string[];
  myAnswers: Record<string, string>;
  /** Yalnızca 'voting' veya 'done' fazında açılır. */
  rows: IsimSehirRowResult[];
  /** (uid:category) -> oy verenler */
  rejectVotes: Record<string, string[]>;
  totals: Record<string, number>;
}
export type IsimSehirAction =
  | { kind: 'update'; answers: Record<string, string> }
  | { kind: 'finish'; answers: Record<string, string> }
  | { kind: 'vote_reject'; targetUid: string; category: string }
  | { kind: 'host_judge'; targetUid: string; category: string; valid: boolean };

// 5. Tabu
export interface TabuCardView {
  word: string;
  forbidden: string[];
}
export interface TabuClue {
  id: number;
  text: string;
  at: number;
}
export interface TabuView {
  mode: 'online_text' | 'classroom_voice';
  phase: 'ready_turn' | 'describing' | 'done';
  targetScore: number;
  scores: { A: number; B: number };
  activeTeam: 'A' | 'B';
  narratorUid: string;
  controllerUid: string | null;
  myRole: 'narrator' | 'controller' | 'guesser' | 'opponent' | 'board';
  /** Yalnızca Anlatıcı ve Kontrolör görür! */
  card: TabuCardView | null;
  passLeft: number;
  clues: TabuClue[];
  lastGuess: { uid: string; name: string; text: string; correct: boolean } | null;
  turnDeadline: number | null;
  roundNumber: number;
}
export type TabuAction =
  | { kind: 'begin_turn' }
  | { kind: 'clue'; text: string }
  | { kind: 'guess'; text: string }
  | { kind: 'correct' }
  | { kind: 'tabu' }
  | { kind: 'pass' };

// 6. Dörtlü Bağla (Connect 4)
export interface Connect4View {
  cols: 7;
  rows: 6;
  /** rows * cols (satır 0 üst, satır 5 alt). */
  board: (0 | 1 | null)[];
  players: [string, string];
  turnIdx: 0 | 1;
  winLine: number[] | null;
  lastCell: number | null;
  turnDeadline: number | null;
}
export type Connect4Action = { kind: 'drop'; col: number };

// 7. Adam Asmaca (Hangman)
export interface HangmanView {
  round: number;
  maxRounds: number;
  category: string;
  /** Açılmış harfler veya '_' */
  masked: string[];
  guessed: string[];
  wrongLetters: string[];
  maxWrong: number;
  turnUid: string | null;
  scores: Record<string, number>;
  lastResult: { word: string; solvedBy: string | null } | null;
  deadline: number | null;
}
export type HangmanAction =
  | { kind: 'letter'; ch: string }
  | { kind: 'solve'; word: string };

// 8. Kelime Zinciri (Word Chain)
export interface WordChainEntry {
  uid: string;
  name: string;
  word: string;
}
export interface WordChainView {
  requiredLetter: string;
  history: WordChainEntry[];
  activeOrder: string[];
  eliminated: string[];
  turnUid: string;
  scores: Record<string, number>;
  turnDeadline: number | null;
}
export type WordChainAction = { kind: 'word'; text: string };

// 9. Taş - Kağıt - Makas (RPS)
export type RpsChoice = 'rock' | 'paper' | 'scissors';
export interface RpsRoundLog {
  round: number;
  choices: [RpsChoice | null, RpsChoice | null];
  winner: 0 | 1 | 'draw';
}
export interface RpsView {
  players: [string, string];
  round: number;
  maxRounds: number;
  phase: 'choosing' | 'reveal' | 'done';
  scores: [number, number];
  /** Sadece kendi seçimi veya reveal fazında ikisi de. */
  myChoice: RpsChoice | null;
  picked: [boolean, boolean];
  lastRound: RpsRoundLog | null;
  history: RpsRoundLog[];
  deadline: number | null;
}
export type RpsAction = { kind: 'choose'; choice: RpsChoice };

// 10. Hafıza Kartları 1v1
export interface MemoryCardView {
  index: number;
  revealed: boolean;
  matched: boolean;
  emoji: string | null;
}
export interface MemoryVsView {
  cols: number;
  rows: number;
  players: [string, string];
  turnIdx: 0 | 1;
  scores: [number, number];
  cards: MemoryCardView[];
  turnDeadline: number | null;
}
export type MemoryVsAction = { kind: 'flip'; index: number };

// 11. Çiz ve Bil (Pictionary Lite)
export interface DrawStroke {
  color: string;
  width: number;
  points: [number, number][]; // normalize [0..1, 0..1]
}
export interface DrawGuessMessage {
  id: number;
  uid: string;
  name: string;
  text: string;
  correct: boolean;
}
export interface DrawGuessView {
  phase: 'picking' | 'drawing' | 'reveal' | 'done';
  round: number;
  maxRounds: number;
  drawerUid: string;
  /** Yalnızca çizer (picking fazında 3 seçenek, drawing fazında seçilen kelime) veya reveal fazında herkes görür. */
  wordChoices: string[] | null;
  word: string | null;
  wordHint: string;
  strokes: DrawStroke[];
  guessedUids: string[];
  messages: DrawGuessMessage[];
  scores: Record<string, number>;
  deadline: number | null;
}
export type DrawGuessAction =
  | { kind: 'pick_word'; index: number }
  | { kind: 'stroke'; stroke: DrawStroke }
  | { kind: 'clear_canvas' }
  | { kind: 'guess'; text: string };

// 12. Mangala
export interface MangalaView {
  /** 0..5 = P0 kuyuları, 6 = P0 hazinesi, 7..12 = P1 kuyuları, 13 = P1 hazinesi */
  pits: number[];
  players: [string, string];
  turnIdx: 0 | 1;
  lastPit: number | null;
  turnDeadline: number | null;
}
export type MangalaAction = { kind: 'sow'; pit: number };

// 13. Noktalar ve Kutular (Dots & Boxes)
export interface DotsBoxesView {
  size: 4 | 5; // kutu sayısı (4x4 kutu = 5x5 nokta)
  hEdges: (0 | 1 | null)[]; // (size + 1) * size
  vEdges: (0 | 1 | null)[]; // size * (size + 1)
  boxes: (0 | 1 | null)[];  // size * size
  players: [string, string];
  turnIdx: 0 | 1;
  scores: [number, number];
  turnDeadline: number | null;
}
export type DotsBoxesAction = { kind: 'edge'; orient: 'h' | 'v'; index: number };

// 14. Sayı Tahmin (Mastermind — 4 Basamaklı)
export interface MastermindGuess {
  guess: string;
  plus: number;  // yeri doğru
  minus: number; // rakam var, yeri yanlış
}
export interface MastermindView {
  players: [string, string];
  turnIdx: 0 | 1;
  /** Yalnızca kendi gizli sayısı (veya oyun bittiğinde her ikisi) */
  mySecret: string | null;
  revealedSecrets: [string | null, string | null];
  guesses: [MastermindGuess[], MastermindGuess[]];
  maxTries: number;
  turnDeadline: number | null;
}
export type MastermindAction = { kind: 'guess'; code: string };

// 15. Reversi (Othello)
export interface ReversiView {
  board: (0 | 1 | null)[]; // 8*8 = 64
  players: [string, string];
  turnIdx: 0 | 1;
  validMoves: number[];
  counts: [number, number];
  lastCell: number | null;
  turnDeadline: number | null;
}
export type ReversiAction = { kind: 'place'; cell: number };

// 16. Wordle Düellosu
export type WordleTile = 'G' | 'Y' | 'X';
export interface WordleProgress {
  uid: string;
  name: string;
  rows: WordleTile[][];
  solved: boolean;
  attempts: number;
  score: number;
}
export interface WordleVsView {
  round: number;
  maxRounds: number;
  myGuesses: { word: string; tiles: WordleTile[] }[];
  progress: WordleProgress[];
  revealedWord: string | null;
  deadline: number | null;
}
export type WordleVsAction = { kind: 'guess'; word: string };

// 17. Kelime Izgarası (4x4 Boggle)
export interface BoggleView {
  grid: string[]; // 16 Türkçe harf
  myWords: { word: string; points: number }[];
  counts: Record<string, number>;
  scores: Record<string, number>;
  phase: 'playing' | 'done';
  allWords: Record<string, string[]>; // sadece done fazında
  deadline: number | null;
}
export type BoggleAction = { kind: 'word'; text: string };

// 18. Harf Çorbası (Anagram)
export interface AnagramView {
  letters: string[]; // 8 harf
  myWords: { word: string; points: number }[];
  counts: Record<string, number>;
  scores: Record<string, number>;
  phase: 'playing' | 'done';
  allWords: Record<string, string[]>;
  deadline: number | null;
}
export type AnagramAction = { kind: 'word'; text: string };

// 19. Kod Adları (Codenames Lite)
export type CodenamesColor = 'A' | 'B' | 'N' | 'X'; // A=Mavi, B=Kırmızı, N=Nötr, X=Mayın
export interface CodenamesCardView {
  word: string;
  revealed: boolean;
  /** Sadece kaptanlara (spymaster) veya açılmış kartlarda görünür */
  color: CodenamesColor | null;
}
export interface CodenamesView {
  cards: CodenamesCardView[]; // 25 kart
  activeTeam: 'A' | 'B';
  spymasters: { A: string; B: string };
  myRole: 'spymaster' | 'operative' | 'board';
  myTeam: 'A' | 'B' | null;
  clue: { word: string; count: number } | null;
  guessesLeft: number;
  remaining: { A: number; B: number };
  phase: 'clue' | 'guess' | 'done';
  deadline: number | null;
}
export type CodenamesAction =
  | { kind: 'clue'; word: string; count: number }
  | { kind: 'pick'; index: number }
  | { kind: 'end_turn' };

// 20. Casus Kim? (Spyfall Lite)
export interface SpyfallView {
  phase: 'discuss' | 'vote' | 'done';
  /** Casus için null, diğerleri için gerçek mekân */
  myLocation: string | null;
  isSpy: boolean;
  locations: string[];
  promptQuestion: string;
  votes: Record<string, string>; // voterUid -> suspectUid
  revealedSpyUid: string | null;
  revealedLocation: string | null;
  deadline: number | null;
}
export type SpyfallAction =
  | { kind: 'next_prompt' }
  | { kind: 'start_vote' }
  | { kind: 'vote'; suspectUid: string }
  | { kind: 'spy_guess'; location: string };

// 21. Türkiye Haritası Tahmini
export interface TurkeyMapPin {
  uid: string;
  name: string;
  x: number;
  y: number;
  km: number;
  points: number;
}
export interface TurkeyMapView {
  phase: 'guessing' | 'reveal' | 'done';
  round: number;
  maxRounds: number;
  cityName: string;
  hint: string;
  myPin: { x: number; y: number } | null;
  submittedCount: number;
  /** Sadece reveal / done fazında */
  target: { x: number; y: number } | null;
  pins: TurkeyMapPin[];
  scores: Record<string, number>;
  deadline: number | null;
}
export type TurkeyMapAction = { kind: 'pin'; x: number; y: number };

// 22. Doğru mu Uydurma mı?
export interface TriviaTfView {
  phase: 'question' | 'reveal' | 'done';
  round: number;
  maxRounds: number;
  statement: string;
  myChoice: boolean | null;
  answeredCount: number;
  /** Sadece reveal fazında */
  correct: boolean | null;
  fact: string | null;
  scores: Record<string, number>;
  deadline: number | null;
}
export type TriviaTfAction = { kind: 'answer'; value: boolean };

// 23. Reaksiyon Düellosu
export interface ReactionView {
  players: [string, string];
  round: number;
  maxRounds: number;
  phase: 'wait' | 'go' | 'reveal' | 'done';
  scores: [number, number];
  lastSummary: string | null;
  lastMs: [number | null, number | null];
  deadline: number | null;
}
export type ReactionAction = { kind: 'tap' };

// 24. Renk Tuzağı (Stroop)
export interface StroopOption {
  id: string;
  label: string;
  hex: string;
}
export interface StroopView {
  phase: 'question' | 'reveal' | 'done';
  round: number;
  maxRounds: number;
  wordText: string;
  inkHex: string;
  options: StroopOption[];
  myAnswer: string | null;
  correctId: string | null;
  scores: Record<string, number>;
  deadline: number | null;
}
export type StroopAction = { kind: 'pick'; colorId: string };

// 25. Hedef Sayı (Bir İşlem)
export interface TargetNumSubmission {
  uid: string;
  name: string;
  expr: string;
  value: number;
  diff: number;
  points: number;
}
export interface TargetNumView {
  phase: 'solving' | 'reveal' | 'done';
  round: number;
  maxRounds: number;
  numbers: number[];
  target: number;
  myBest: { expr: string; value: number; diff: number } | null;
  submittedCount: number;
  submissions: TargetNumSubmission[];
  scores: Record<string, number>;
  deadline: number | null;
}
export type TargetNumAction = { kind: 'submit'; expr: string };
