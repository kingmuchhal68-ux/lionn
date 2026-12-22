import { useEffect, useState } from 'react';
import { formatPts } from '../../data/initialData';
import { soundFX } from '../../lib/sound';
import type { HistoryCategory } from '../../types';

interface RouletteGameProps {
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

const WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20,
  14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

type BetKind =
  | { type: 'color'; value: 'red' | 'black'; label: string; mult: number }
  | { type: 'parity'; value: 'even' | 'odd'; label: string; mult: number }
  | { type: 'range'; value: 'low' | 'high'; label: string; mult: number }
  | { type: 'dozen'; value: 1 | 2 | 3; label: string; mult: number }
  | { type: 'number'; value: number; label: string; mult: number };

const numColor = (n: number): 'green' | 'red' | 'black' => {
  if (n === 0) return 'green';
  return RED_SET.has(n) ? 'red' : 'black';
};

export function RouletteGame({ balance, soundEnabled, onRecordRound }: RouletteGameProps) {
  const [stake, setStake] = useState(200);
  const [selectedBet, setSelectedBet] = useState<BetKind>({
    type: 'color',
    value: 'red',
    label: 'Red',
    mult: 2,
  });
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastNumber, setLastNumber] = useState<number>(18);
  const [recent, setRecent] = useState<number[]>([18, 23, 0, 14, 31, 7, 22]);
  const [message, setMessage] = useState('Choose a board selection and spin the European wheel.');
  const [autoLeft, setAutoLeft] = useState(0);

  const checkWin = (n: number, bet: BetKind): boolean => {
    if (bet.type === 'number') return n === bet.value;
    if (n === 0) return false;
    if (bet.type === 'color') return numColor(n) === bet.value;
    if (bet.type === 'parity') return bet.value === 'even' ? n % 2 === 0 : n % 2 === 1;
    if (bet.type === 'range') return bet.value === 'low' ? n <= 18 : n >= 19;
    if (bet.type === 'dozen') {
      if (bet.value === 1) return n >= 1 && n <= 12;
      if (bet.value === 2) return n >= 13 && n <= 24;
      return n >= 25 && n <= 36;
    }
    return false;
  };

  const spinWheel = (isAuto = false) => {
    if (spinning) return;
    if (stake <= 0) {
      setMessage('Enter a positive exhibition stake amount.');
      setAutoLeft(0);
      return;
    }

    soundFX.spin(soundEnabled);
    setSpinning(true);
    const winningIdx = Math.floor(Math.random() * WHEEL_NUMBERS.length);
    const winNum = WHEEL_NUMBERS[winningIdx];
    const sliceDeg = 360 / WHEEL_NUMBERS.length;
    const targetOffset = 360 - winningIdx * sliceDeg;
    const nextRot = rotation + 1440 + ((targetOffset - (rotation % 360) + 360) % 360);
    setRotation(nextRot);
    setMessage('Ball in motion around the wheel...');

    window.setTimeout(() => {
      setSpinning(false);
      setLastNumber(winNum);
      setRecent((prev) => [winNum, ...prev].slice(0, 10));
      const colorName = numColor(winNum).toUpperCase();
      const won = checkWin(winNum, selectedBet);
      const payout = won ? stake * selectedBet.mult : 0;
      if (won) {
        soundFX.win(soundEnabled);
        setMessage(`Hit ${winNum} ${colorName} · Simulated win: ${formatPts(payout)} pts (wallet unchanged)`);
      } else {
        soundFX.lose(soundEnabled);
        setMessage(`Hit ${winNum} ${colorName} · Selection ${selectedBet.label} missed (wallet unchanged)`);
      }
      onRecordRound(
        'Roulette',
        'Royal Roulette',
        `${selectedBet.label} (Hit ${winNum} ${colorName})`,
        stake,
        payout,
        isAuto
      );
    }, 2400);
  };

  useEffect(() => {
    if (!spinning && autoLeft > 0) {
      const t = window.setTimeout(() => {
        setAutoLeft((c) => c - 1);
        spinWheel(true);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [spinning, autoLeft]);

  const isSelected = (candidate: BetKind) =>
    candidate.type === selectedBet.type && candidate.value === selectedBet.value;

  const sliceAngle = 360 / WHEEL_NUMBERS.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">Royal Roulette</h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            European single-zero wheel · Straight pays 36x · Outside pays 2x–3x
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#A39E93]">Recent:</span>
          <div className="flex items-center gap-1">
            {recent.slice(0, 7).map((n, i) => {
              const c = numColor(n);
              return (
                <span
                  key={`${n}-${i}`}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-sm font-mono text-[11px] font-semibold tabular-nums ${
                    c === 'green'
                      ? 'bg-emerald-700 text-white'
                      : c === 'red'
                      ? 'bg-red-700 text-white'
                      : 'bg-[#1D1D22] text-[#F4F1EA] border border-white/15'
                  }`}
                >
                  {n}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* SVG Wheel */}
        <div className="lg:col-span-5 flex flex-col items-center border gold-hairline-strong bg-[#0E0E11] p-6">
          <div className="relative flex h-[280px] w-[280px] items-center justify-center">
            {/* Pointer Marker */}
            <div className="absolute -top-2 z-20 h-0 w-0 border-x-[8px] border-t-[14px] border-x-transparent border-t-[#E8C96A]" />

            <svg
              viewBox="0 0 240 240"
              className="h-full w-full"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 2.3s cubic-bezier(0.12, 0.85, 0.18, 1)' : 'none',
              }}
            >
              <circle cx="120" cy="120" r="116" fill="#1B1610" stroke="#D4AF37" strokeWidth="4" />
              {WHEEL_NUMBERS.map((num, i) => {
                const startRad = ((i * sliceAngle - 90 - sliceAngle / 2) * Math.PI) / 180;
                const endRad = (((i + 1) * sliceAngle - 90 - sliceAngle / 2) * Math.PI) / 180;
                const rOuter = 110;
                const rInner = 64;
                const x1 = 120 + rOuter * Math.cos(startRad);
                const y1 = 120 + rOuter * Math.sin(startRad);
                const x2 = 120 + rOuter * Math.cos(endRad);
                const y2 = 120 + rOuter * Math.sin(endRad);
                const x3 = 120 + rInner * Math.cos(endRad);
                const y3 = 120 + rInner * Math.sin(endRad);
                const x4 = 120 + rInner * Math.cos(startRad);
                const y4 = 120 + rInner * Math.sin(startRad);

                const c = numColor(num);
                const fill = c === 'green' ? '#0F6A46' : c === 'red' ? '#9B1C1C' : '#141418';
                const midRad = (startRad + endRad) / 2;
                const tx = 120 + 91 * Math.cos(midRad);
                const ty = 120 + 91 * Math.sin(midRad);
                const textRot = i * sliceAngle;

                return (
                  <g key={num}>
                    <path
                      d={`M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`}
                      fill={fill}
                      stroke="#D4AF37"
                      strokeWidth="0.6"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#F4F1EA"
                      fontSize="8"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${textRot} ${tx} ${ty})`}
                    >
                      {num}
                    </text>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="62" fill="#121215" stroke="#D4AF37" strokeWidth="2" />
              <circle cx="120" cy="120" r="24" fill="#1F1910" stroke="#E8C96A" strokeWidth="1.5" />
            </svg>

            {/* Stationary Center Readout */}
            <div className="pointer-events-none absolute flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#E8C96A]">
                {spinning ? '··' : lastNumber}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#A39E93]">
                {spinning ? 'Spin' : numColor(lastNumber)}
              </span>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#E8C96A]">{message}</p>
        </div>

        {/* Betting Board */}
        <div className="lg:col-span-7 space-y-5">
          {/* Outside Bets */}
          <div className="space-y-2.5">
            <p className="text-xs text-[#A39E93]">Outside Selections</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(
                [
                  { type: 'range', value: 'low', label: '1–18', mult: 2 },
                  { type: 'parity', value: 'even', label: 'Even', mult: 2 },
                  { type: 'color', value: 'red', label: 'Red', mult: 2 },
                  { type: 'color', value: 'black', label: 'Black', mult: 2 },
                  { type: 'parity', value: 'odd', label: 'Odd', mult: 2 },
                  { type: 'range', value: 'high', label: '19–36', mult: 2 },
                ] as BetKind[]
              ).map((b) => (
                <button
                  key={b.label}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    soundFX.chip(soundEnabled);
                    setSelectedBet(b);
                  }}
                  className={`rounded-md border py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected(b)
                      ? 'border-[#E8C96A] bg-[#D4AF37] text-[#0A0A0B]'
                      : b.label === 'Red'
                      ? 'border-red-500/40 bg-red-950/60 text-red-200 hover:border-red-400'
                      : b.label === 'Black'
                      ? 'border-white/20 bg-[#141418] text-[#F4F1EA] hover:border-[#D4AF37]'
                      : 'border-white/10 bg-[#121215] text-[#F4F1EA] hover:border-[#D4AF37]/50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { type: 'dozen', value: 1, label: '1st 12 (3x)', mult: 3 },
                  { type: 'dozen', value: 2, label: '2nd 12 (3x)', mult: 3 },
                  { type: 'dozen', value: 3, label: '3rd 12 (3x)', mult: 3 },
                ] as BetKind[]
              ).map((b) => (
                <button
                  key={b.label}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    soundFX.chip(soundEnabled);
                    setSelectedBet(b);
                  }}
                  className={`rounded-md border py-2 text-xs font-medium cursor-pointer ${
                    isSelected(b)
                      ? 'border-[#E8C96A] bg-[#D4AF37] text-[#0A0A0B]'
                      : 'border-white/10 bg-[#121215] text-[#A39E93] hover:text-[#F4F1EA]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Number Grid */}
          <div>
            <p className="mb-2 text-xs text-[#A39E93]">Straight Number (36x)</p>
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-10">
              {Array.from({ length: 37 }, (_, n) => {
                const b: BetKind = { type: 'number', value: n, label: `Number ${n}`, mult: 36 };
                const c = numColor(n);
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      soundFX.chip(soundEnabled);
                      setSelectedBet(b);
                    }}
                    className={`rounded-sm border py-1.5 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                      isSelected(b)
                        ? 'border-[#E8C96A] bg-[#D4AF37] font-bold text-[#0A0A0B]'
                        : c === 'green'
                        ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-300 hover:border-emerald-400'
                        : c === 'red'
                        ? 'border-red-900/60 bg-red-950/40 text-red-200 hover:border-red-400'
                        : 'border-white/10 bg-[#121215] text-[#F4F1EA] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stake & Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-1.5">
              {[100, 200, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={spinning}
                  onClick={() => setStake(amt)}
                  className={`rounded border px-3 py-2 font-mono text-xs tabular-nums cursor-pointer ${
                    stake === amt
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                      : 'border-white/10 bg-[#121215] text-[#A39E93]'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={spinning && autoLeft === 0}
                onClick={() => {
                  if (autoLeft > 0) {
                    setAutoLeft(0);
                  } else {
                    setAutoLeft(4);
                    spinWheel(true);
                  }
                }}
                className="rounded-md border gold-hairline-strong bg-[#18181D] px-4 py-2.5 text-xs font-medium text-[#E8C96A] cursor-pointer whitespace-nowrap"
              >
                {autoLeft > 0 ? `Stop (${autoLeft})` : 'Auto ×5'}
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => spinWheel(false)}
                className="gold-button rounded-md px-6 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {spinning ? 'Spinning...' : `Spin · ${selectedBet.label}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
