import { Dices, Play, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPts } from '../../data/initialData';
import { soundFX } from '../../lib/sound';
import type { HistoryCategory } from '../../types';

interface LudoGameProps {
  balance: number;
  soundEnabled: boolean;
  onRecordRound: (
    category: HistoryCategory,
    gameTitle: string,
    detail: string,
    stake: number,
    payout: number,
    isAutoSim?: boolean
  ) => void;
}

type PlayerKey = 0 | 1 | 2 | 3; // 0 = Gold (You), 1 = Crimson, 2 = Emerald, 3 = Sapphire

const PLAYER_META = [
  { name: 'Gold (You)', color: '#D4AF37', text: 'text-[#E8C96A]', start: 0 },
  { name: 'Crimson Bot', color: '#DC2626', text: 'text-rose-400', start: 7 },
  { name: 'Emerald Bot', color: '#10B981', text: 'text-emerald-400', start: 14 },
  { name: 'Sapphire Bot', color: '#3B82F6', text: 'text-blue-400', start: 21 },
];

// Compact 28-step square perimeter ring mapped onto a crisp 9x9 visual board so every token is large, legible, and touch-friendly
const TRACK_COORDS: [number, number][] = [
  // Top edge left->right (0..7)
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
  // Right edge top->bottom (7..14)
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8],
  // Bottom edge right->left (14..21)
  [8, 7], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1],
  // Left edge bottom->top (21..27)
  [7, 0], [6, 0], [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
];

const SAFE_INDICES = new Set([0, 7, 14, 21]);
const GOAL_STEPS = 29; // -1 = yard, 0..27 = main track steps from player start, 28 = home stretch, 29 = center trophy!

const HOME_LANE_COORDS: Record<PlayerKey, [number, number]> = {
  0: [2, 2],
  1: [2, 6],
  2: [6, 6],
  3: [6, 2],
};

function getTokenCoord(player: PlayerKey, step: number, tokenIdx: number): [number, number] {
  if (step === -1) {
    // Home yard corner
    if (player === 0) return tokenIdx === 0 ? [1, 1] : [1, 2];
    if (player === 1) return tokenIdx === 0 ? [1, 6] : [1, 7];
    if (player === 2) return tokenIdx === 0 ? [7, 6] : [7, 7];
    return tokenIdx === 0 ? [7, 1] : [7, 2];
  }
  if (step === 28) return HOME_LANE_COORDS[player];
  if (step >= GOAL_STEPS) return [4, 4];
  const trackIdx = (PLAYER_META[player].start + step) % 28;
  return TRACK_COORDS[trackIdx];
}

export function LudoGame({ balance, soundEnabled, onRecordRound }: LudoGameProps) {
  const [stake, setStake] = useState(250);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [tokens, setTokens] = useState<number[][]>([
    [-1, -1],
    [-1, -1],
    [-1, -1],
    [-1, -1],
  ]);
  const [turn, setTurn] = useState<PlayerKey>(0);
  const [dice, setDice] = useState<number>(6);
  const [awaitingMove, setAwaitingMove] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [winner, setWinner] = useState<PlayerKey | null>(null);
  const [statusMsg, setStatusMsg] = useState('Start a 4-player luxury Ludo exhibition match (wallet unchanged).');

  const resetMatch = () => {
    setTokens([
      [-1, -1],
      [-1, -1],
      [-1, -1],
      [-1, -1],
    ]);
    setTurn(0);
    setDice(6);
    setAwaitingMove(false);
    setWinner(null);
    setAutoPlay(false);
    setPhase('idle');
    setStatusMsg('Start a 4-player luxury Ludo exhibition match (wallet unchanged).');
  };

  const startMatch = (withAuto = false) => {
    if (stake <= 0) {
      setStatusMsg('Enter a positive exhibition stake amount.');
      return;
    }
    soundFX.chip(soundEnabled);
    setTokens([
      [0, -1], // Begin with one active token for snappy pacing
      [0, -1],
      [0, -1],
      [0, -1],
    ]);
    setTurn(0);
    setWinner(null);
    setAwaitingMove(false);
    setAutoPlay(withAuto);
    setPhase('playing');
    setStatusMsg(withAuto ? 'Auto-Play simulation started!' : 'Gold (You) turn — roll the dice!');
  };

  const canMoveToken = (step: number, roll: number): boolean => {
    if (step >= GOAL_STEPS) return false;
    if (step === -1) return roll === 6;
    return step + roll <= GOAL_STEPS;
  };

  const applyMove = (player: PlayerKey, tokenIdx: number, roll: number) => {
    const next = tokens.map((arr) => [...arr]);
    const currentStep = next[player][tokenIdx];
    const targetStep = currentStep === -1 ? 0 : currentStep + roll;
    next[player][tokenIdx] = targetStep;

    let captured = false;
    if (targetStep >= 0 && targetStep <= 27) {
      const targetBoardIdx = (PLAYER_META[player].start + targetStep) % 28;
      if (!SAFE_INDICES.has(targetBoardIdx)) {
        for (let p = 0; p < 4; p++) {
          if (p === player) continue;
          for (let t = 0; t < 2; t++) {
            const otherStep = next[p][t];
            if (otherStep >= 0 && otherStep <= 27) {
              const otherIdx = (PLAYER_META[p].start + otherStep) % 28;
              if (otherIdx === targetBoardIdx) {
                next[p][t] = -1;
                captured = true;
              }
            }
          }
        }
      }
    }

    setTokens(next);
    setAwaitingMove(false);

    if (next[player].every((s) => s >= GOAL_STEPS)) {
      setWinner(player);
      setPhase('gameover');
      setAutoPlay(false);
      const userWon = player === 0;
      const payout = userWon ? stake * 3 : 0;
      if (userWon) {
        soundFX.win(soundEnabled);
        setStatusMsg(`Gold (You) won the Ludo crown! +${formatPts(payout)} demo pts.`);
      } else {
        soundFX.lose(soundEnabled);
        setStatusMsg(`${PLAYER_META[player].name} reached center first.`);
      }
      onRecordRound(
        'Ludo',
        'Imperial Ludo',
        `Winner: ${PLAYER_META[player].name}`,
        stake,
        payout,
        autoPlay
      );
      return;
    }

    const extraTurn = roll === 6 || captured;
    const nextTurn = (extraTurn ? player : (player + 1) % 4) as PlayerKey;
    setTurn(nextTurn);
    setStatusMsg(
      captured
        ? `${PLAYER_META[player].name} captured a rival token! Bonus roll.`
        : roll === 6
        ? `${PLAYER_META[player].name} rolled 6! Roll again.`
        : `${PLAYER_META[nextTurn].name} to roll.`
    );
  };

  const rollDice = (actor: PlayerKey) => {
    if (phase !== 'playing' || awaitingMove) return;
    soundFX.dice(soundEnabled);
    const roll = 1 + Math.floor(Math.random() * 6);
    setDice(roll);

    const movable = tokens[actor]
      .map((step, idx) => (canMoveToken(step, roll) ? idx : -1))
      .filter((i) => i !== -1);

    if (movable.length === 0) {
      const nextTurn = ((actor + 1) % 4) as PlayerKey;
      setStatusMsg(`${PLAYER_META[actor].name} rolled ${roll} — no legal moves.`);
      window.setTimeout(() => setTurn(nextTurn), 420);
      return;
    }

    if (actor === 0 && !autoPlay && movable.length > 1) {
      setAwaitingMove(true);
      setStatusMsg(`Rolled ${roll}! Click a glowing Gold token to move.`);
      return;
    }

    // Auto-select furthest valid token (or release from yard on 6)
    const best =
      movable.find((idx) => tokens[actor][idx] === -1) ??
      movable.reduce((a, b) => (tokens[actor][a] >= tokens[actor][b] ? a : b));
    window.setTimeout(() => applyMove(actor, best, roll), actor === 0 && !autoPlay ? 280 : 380);
  };

  // Bot & Auto-Play driver
  useEffect(() => {
    if (phase !== 'playing' || awaitingMove) return;
    if (turn !== 0 || autoPlay) {
      const t = window.setTimeout(() => rollDice(turn), 520);
      return () => window.clearTimeout(t);
    }
  }, [phase, turn, awaitingMove, autoPlay, tokens]);

  // Precompute tokens per cell for crisp rendering
  const cellTokens: Record<string, { player: PlayerKey; idx: number }[]> = {};
  for (let p = 0 as PlayerKey; p < 4; p = (p + 1) as PlayerKey) {
    for (let i = 0; i < 2; i++) {
      const [r, c] = getTokenCoord(p, tokens[p][i], i);
      const key = `${r}-${c}`;
      if (!cellTokens[key]) cellTokens[key] = [];
      cellTokens[key].push({ player: p, idx: i });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">Imperial Ludo</h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            4-player luxury board · First to bring both tokens home wins 3x demo stake
          </p>
        </div>
        <div className="flex items-center gap-2">
          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className={`rounded-md border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                autoPlay
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                  : 'border-white/12 bg-[#121215] text-[#A39E93]'
              }`}
            >
              {autoPlay ? 'Auto-Play: On' : 'Auto-Play: Off'}
            </button>
          )}
          <button
            type="button"
            onClick={resetMatch}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#121215] px-3 py-1.5 text-xs text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* 9x9 Luxury Board */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="grid w-full max-w-[450px] grid-cols-9 gap-1 border gold-hairline-strong bg-[#0E0E11] p-2.5">
            {Array.from({ length: 9 }, (_, r) =>
              Array.from({ length: 9 }, (_, c) => {
                const key = `${r}-${c}`;
                const isTrack = TRACK_COORDS.some(([tr, tc]) => tr === r && tc === c);
                const isCenter = r === 4 && c === 4;
                const trackIdx = TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);
                const isSafe = trackIdx !== -1 && SAFE_INDICES.has(trackIdx);
                const items = cellTokens[key] ?? [];

                const cellBg = isCenter
                  ? 'bg-[#D4AF37]/20 border-[#D4AF37]'
                  : isSafe
                  ? 'bg-[#1F1B12] border-[#D4AF37]/45'
                  : isTrack
                  ? 'bg-[#17171D] border-white/10'
                  : 'bg-[#0B0B0E] border-white/4';

                return (
                  <div
                    key={key}
                    className={`relative flex aspect-square items-center justify-center rounded-sm border ${cellBg}`}
                  >
                    {isCenter && items.length === 0 && (
                      <Trophy className="h-4 w-4 text-[#D4AF37]" />
                    )}
                    {isSafe && items.length === 0 && (
                      <span className="text-[10px] text-[#D4AF37]/70">★</span>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-0.5">
                      {items.map((tk) => {
                        const isMovableUser =
                          phase === 'playing' &&
                          awaitingMove &&
                          tk.player === 0 &&
                          canMoveToken(tokens[0][tk.idx], dice);
                        return (
                          <button
                            key={`${tk.player}-${tk.idx}`}
                            type="button"
                            disabled={!isMovableUser}
                            onClick={() => applyMove(0, tk.idx, dice)}
                            className={`h-5 w-5 rounded-full border-2 border-[#0A0A0B] text-[9px] font-bold text-[#0A0A0B] shadow transition-transform ${
                              isMovableUser
                                ? 'scale-125 ring-2 ring-[#E8C96A] cursor-pointer'
                                : 'cursor-default'
                            }`}
                            style={{ backgroundColor: PLAYER_META[tk.player].color }}
                            title={`${PLAYER_META[tk.player].name} token ${tk.idx + 1}`}
                          >
                            {tk.idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Turn Controls & Standings */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="border gold-hairline-strong bg-[#121215] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[#A39E93]">Current Turn</p>
                <p className={`mt-0.5 font-display text-lg font-semibold ${PLAYER_META[turn].text}`}>
                  {phase === 'gameover' && winner !== null
                    ? `${PLAYER_META[winner].name} Wins`
                    : PLAYER_META[turn].name}
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-md border gold-hairline-strong bg-[#0A0A0B] font-mono text-2xl font-bold text-[#E8C96A]">
                {dice}
              </div>
            </div>

            <p className="border border-white/8 bg-[#0A0A0B] px-3 py-2.5 text-xs text-[#E8C96A]">
              {statusMsg}
            </p>

            {phase === 'idle' || phase === 'gameover' ? (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  {[100, 250, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setStake(amt)}
                      className={`flex-1 rounded border py-1.5 font-mono text-xs tabular-nums cursor-pointer ${
                        stake === amt
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                          : 'border-white/10 bg-[#18181D] text-[#A39E93]'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startMatch(false)}
                    className="gold-button inline-flex items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    Play Match
                  </button>
                  <button
                    type="button"
                    onClick={() => startMatch(true)}
                    className="rounded-md border gold-hairline-strong bg-[#18181D] py-2.5 text-xs font-medium text-[#E8C96A] cursor-pointer"
                  >
                    Watch Auto-Sim
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={turn !== 0 || awaitingMove || autoPlay}
                onClick={() => rollDice(0)}
                className="gold-button flex w-full items-center justify-center gap-2 rounded-md py-3 text-sm font-semibold cursor-pointer disabled:opacity-45"
              >
                <Dices className="h-4 w-4" />
                {turn === 0 && !awaitingMove && !autoPlay
                  ? 'Roll Dice'
                  : awaitingMove
                  ? 'Select a Gold Token'
                  : 'Bot / Auto-Sim Turn...'}
              </button>
            )}
          </div>

          <div className="border border-white/10 bg-[#121215] p-5">
            <h3 className="font-display text-sm font-medium text-[#F4F1EA] border-b border-white/8 pb-2.5">
              Token Progress
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              {PLAYER_META.map((p, idx) => {
                const homeCount = tokens[idx].filter((s) => s >= GOAL_STEPS).length;
                const pct = Math.round(
                  ((Math.max(0, tokens[idx][0]) + Math.max(0, tokens[idx][1])) /
                    (GOAL_STEPS * 2)) *
                    100
                );
                return (
                  <div key={p.name} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#F4F1EA]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        {p.name}
                      </span>
                      <span className="font-mono tabular-nums text-[#A39E93]">
                        {homeCount}/2 home · {pct}%
                      </span>
                    </div>
                    <div className="h-1 w-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
