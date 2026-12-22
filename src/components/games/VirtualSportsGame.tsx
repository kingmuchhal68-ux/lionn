import { Play, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatPts } from '../../data/initialData';
import { soundFX } from '../../lib/sound';
import type { HistoryCategory } from '../../types';

interface VirtualSportsGameProps {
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

interface Runner {
  id: number;
  name: string;
  silkColor: string;
  odds: number;
}

const RUNNERS: Runner[] = [
  { id: 1, name: 'Gilded Monarch', silkColor: '#D4AF37', odds: 2.6 },
  { id: 2, name: 'Obsidian Blitz', silkColor: '#64748B', odds: 3.4 },
  { id: 3, name: 'Crimson Lancer', silkColor: '#DC2626', odds: 4.1 },
  { id: 4, name: 'Emerald Crown', silkColor: '#10B981', odds: 5.0 },
  { id: 5, name: 'Sapphire Comet', silkColor: '#3B82F6', odds: 6.2 },
  { id: 6, name: 'Ivory Sovereign', silkColor: '#E5E7EB', odds: 7.5 },
];

export function VirtualSportsGame({
  balance,
  soundEnabled,
  onRecordRound,
}: VirtualSportsGameProps) {
  const [selectedId, setSelectedId] = useState<number>(1);
  const [stake, setStake] = useState<number>(200);
  const [positions, setPositions] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [racing, setRacing] = useState(false);
  const [winner, setWinner] = useState<Runner | null>(null);
  const [autoRoundsLeft, setAutoRoundsLeft] = useState(0);
  const [lastMsg, setLastMsg] = useState<string>('Select a runner and start the virtual derby.');
  const timerRef = useRef<number | null>(null);

  const clearRaceTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearRaceTimer();
  }, []);

  const startRace = (isAuto = false) => {
    if (racing) return;
    if (stake <= 0) {
      setLastMsg('Enter a positive exhibition stake amount.');
      setAutoRoundsLeft(0);
      return;
    }

    soundFX.spin(soundEnabled);
    const chosenRunner = RUNNERS.find((r) => r.id === selectedId) ?? RUNNERS[0];
    setWinner(null);
    setRacing(true);
    setPositions([0, 0, 0, 0, 0, 0]);
    setLastMsg(`Race live — backing ${chosenRunner.name} @ ${chosenRunner.odds.toFixed(2)}`);

    const current = [0, 0, 0, 0, 0, 0];
    timerRef.current = window.setInterval(() => {
      let finishedIdx = -1;
      for (let i = 0; i < RUNNERS.length; i++) {
        // Weighted slightly by odds strength
        const strengthBoost = (8 - RUNNERS[i].odds) * 0.25;
        current[i] = Math.min(100, current[i] + 2.6 + Math.random() * 5.2 + strengthBoost);
        if (current[i] >= 100 && finishedIdx === -1) {
          finishedIdx = i;
        }
      }
      setPositions([...current]);

      if (finishedIdx !== -1) {
        clearRaceTimer();
        const winRunner = RUNNERS[finishedIdx];
        setWinner(winRunner);
        setRacing(false);
        const won = winRunner.id === chosenRunner.id;
        const payout = won ? Math.round(stake * chosenRunner.odds) : 0;
        if (won) {
          soundFX.win(soundEnabled);
          setLastMsg(`${winRunner.name} wins! Simulated payout: ${formatPts(payout)} pts (wallet unchanged)`);
        } else {
          soundFX.lose(soundEnabled);
          setLastMsg(`${winRunner.name} finished first. Wallet unchanged.`);
        }
        onRecordRound(
          'Virtual Sports',
          'Virtual Lion Derby',
          `Picked ${chosenRunner.name} · Winner: ${winRunner.name}`,
          stake,
          payout,
          isAuto
        );
      }
    }, 90);
  };

  useEffect(() => {
    if (!racing && autoRoundsLeft > 0) {
      const t = window.setTimeout(() => {
        setAutoRoundsLeft((c) => c - 1);
        startRace(true);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [racing, autoRoundsLeft]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Virtual Lion Derby
          </h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            Rapid 6-runner automated track simulation with fictional demo points
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#A39E93]">Read-Only Wallet</span>
          <span className="font-mono text-sm font-semibold tabular-nums text-[#E8C96A]">
            {formatPts(balance)} pts
          </span>
        </div>
      </div>

      {/* Track Canvas */}
      <div className="border gold-hairline-strong bg-[#0E0F0E] p-5 space-y-3">
        {RUNNERS.map((r, idx) => {
          const isSelected = r.id === selectedId;
          const isWinner = winner?.id === r.id;
          return (
            <div key={r.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: r.silkColor }}
                  />
                  <span
                    className={`font-medium ${
                      isSelected ? 'text-[#E8C96A]' : 'text-[#F4F1EA]'
                    }`}
                  >
                    {r.id}. {r.name}
                  </span>
                  {isWinner && (
                    <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                      <Trophy className="h-3 w-3" /> Winner
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums text-[#A39E93]">
                  {r.odds.toFixed(2)}x · {Math.round(positions[idx])}%
                </span>
              </div>
              <div className="relative h-6 w-full overflow-hidden border border-white/8 bg-[#16171A]">
                {/* Finish Line */}
                <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-[#D4AF37]/60" />
                <div
                  className="absolute top-1 bottom-1 w-8 rounded-sm transition-transform duration-100 ease-linear flex items-center justify-center text-[10px] font-mono font-bold text-[#0A0A0B]"
                  style={{
                    backgroundColor: r.silkColor,
                    left: `calc(${Math.min(positions[idx], 92)}% )`,
                  }}
                >
                  {r.id}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Message */}
      <div className="border border-white/10 bg-[#121215] px-4 py-3 text-xs text-[#E8C96A]">
        {lastMsg}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="mb-2 text-xs text-[#A39E93]">Pick Runner</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {RUNNERS.map((r) => {
              const active = r.id === selectedId;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={racing}
                  onClick={() => {
                    soundFX.click(soundEnabled);
                    setSelectedId(r.id);
                  }}
                  className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/16 text-[#F4F1EA]'
                      : 'border-white/10 bg-[#121215] text-[#A39E93] hover:border-[#D4AF37]/40'
                  } disabled:opacity-50`}
                >
                  <span className="truncate font-medium">{r.name}</span>
                  <span className="ml-2 font-mono tabular-nums text-[#E8C96A]">
                    {r.odds.toFixed(1)}x
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs text-[#A39E93]">Demo Stake</p>
          <div className="grid grid-cols-4 gap-1.5">
            {[100, 200, 500, 1000].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={racing}
                onClick={() => setStake(amt)}
                className={`rounded border py-1.5 font-mono text-xs tabular-nums cursor-pointer ${
                  stake === amt
                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                    : 'border-white/10 bg-[#121215] text-[#A39E93]'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={racing}
              onClick={() => startRace(false)}
              className="gold-button flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {racing ? 'Racing...' : 'Start Race'}
            </button>
            <button
              type="button"
              disabled={racing && autoRoundsLeft === 0}
              onClick={() => {
                if (autoRoundsLeft > 0) {
                  setAutoRoundsLeft(0);
                } else {
                  setAutoRoundsLeft(4);
                  startRace(true);
                }
              }}
              className="rounded-md border gold-hairline-strong bg-[#141418] px-3 py-2.5 text-xs font-medium text-[#E8C96A] cursor-pointer whitespace-nowrap"
            >
              {autoRoundsLeft > 0 ? `Stop (${autoRoundsLeft})` : 'Auto ×5'}
            </button>
            <button
              type="button"
              disabled={racing}
              onClick={() => {
                setPositions([0, 0, 0, 0, 0, 0]);
                setWinner(null);
              }}
              className="rounded-md border border-white/10 px-3 py-2.5 text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer"
              aria-label="Reset track"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
