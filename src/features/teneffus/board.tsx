/** Oyuna göre doğru tahtayı seçer (web teneffus-room.html @switch karşılığı). */
import type { TeneffusGameId } from '@/shared/models/teneffus/catalog';
import type { TeneffusPlayerView } from '@/shared/models/teneffus/protocol';

import { DrawGuessBoard } from './draw-guess';
import { BattleshipBoard, Connect4Board, MemoryVsBoard, RpsBoard, SosBoard, XoxBoard } from './grid-boards';
import type { BoardProps } from './kit';
import { AnagramBoard, BoggleBoard, CodenamesBoard, SpyfallBoard, WordleVsBoard } from './party-boards';
import { ReactionBoard, StroopBoard, TargetNumBoard, TriviaTfBoard, TurkeyMapBoard } from './quick-boards';
import { DotsBoxesBoard, MangalaBoard, MastermindBoard, ReversiBoard } from './strategy-boards';
import { HangmanBoard, IsimSehirBoard, TabuBoard, WordChainBoard } from './word-boards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BOARDS: Record<TeneffusGameId, (p: BoardProps<any>) => React.ReactElement> = {
  xox: XoxBoard,
  sos: SosBoard,
  battleship: BattleshipBoard,
  isim_sehir: IsimSehirBoard,
  tabu: TabuBoard,
  connect4: Connect4Board,
  hangman: HangmanBoard,
  word_chain: WordChainBoard,
  rps: RpsBoard,
  memory_vs: MemoryVsBoard,
  draw_guess: DrawGuessBoard,
  mangala: MangalaBoard,
  dots_boxes: DotsBoxesBoard,
  mastermind: MastermindBoard,
  reversi: ReversiBoard,
  wordle_vs: WordleVsBoard,
  boggle: BoggleBoard,
  anagram: AnagramBoard,
  codenames: CodenamesBoard,
  spyfall: SpyfallBoard,
  turkey_map: TurkeyMapBoard,
  trivia_tf: TriviaTfBoard,
  reaction: ReactionBoard,
  stroop: StroopBoard,
  target_num: TargetNumBoard,
};

export function TeneffusBoard({
  gameId,
  view,
  myUid,
  players,
  isHost,
  isBoard,
  act,
}: {
  gameId: TeneffusGameId;
  view: unknown;
  myUid: string | null;
  players: TeneffusPlayerView[];
  isHost: boolean;
  isBoard: boolean;
  act: (payload: unknown) => void;
}) {
  const Board = BOARDS[gameId];
  if (!Board) return null;
  return <Board view={view} myUid={myUid} players={players} isHost={isHost} isBoard={isBoard} act={act} />;
}
