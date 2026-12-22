import { Crown, Diamond, Shield, Spade, Star, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPts } from '../../data/initialData';
import { soundFX } from '../../lib/sound';
import type { HistoryCategory } from '../../types';

interface SlotsGameProps {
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

type SymbolKey = 'lion' | 'crown' | 'diamond' | 'star' | 'spade' | 'shield';

interface SlotSymbol {
  key: SymbolKey;
  label: string;
  tripleMult: number;
  pairMult: number;
  weight: number;
  color: string;
}

const SYMBOLS: SlotSymbol[] = [
  { key: 'lion', label: 'Lion', tripleMult: 15, pairMult: 3, weight: 8, color: '#E8C96A' },
  { key: 'crown', label: 'Crown', tripleMult: 8, pairMult: 2, weight: 14, color: '#D4AF37' },
  { key: 'diamond', label: 'Diamond', tripleMult: 5, pairMult: 1.5, weight: 18, color: '#38BDF8' },
  { key: 'star', label: 'Star', tripleMult: 4, pairMult: 1.2, weight: 20, color: '#F59E0B' },
  { key: 'spade', label: 'Spade', tripleMult: 3, pairMult: 0, weight: 20, color: '#E5E7EB' },
  { key: 'shield', label: 'Shield', tripleMult: 2.5, pairMult: 0, weight: 20, color: '#A39E93' },
];

function drawSymbol(): SlotSymbol {
  const total = SYMBOLS.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const sym of SYMBOLS) {
    r -= sym.weight;
    if (r <= 0) return sym;
  }
  return SYMBOLS[SYMBOLS.length - 1];
}

function SymbolGlyph({ sym, size = 'lg' }: { sym: SlotSymbol; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'h-12 w-12' : 'h-4 w-4';
  const props = { className: cls, style: { color: sym.color } };
  switch (sym.key) {
    case 'lion':
      return <Zap {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'diamond':
      return <Diamond {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'spade':
      return <Spade {...props} />;
    case 'shield':
      return <Shield {...props} />;
  }
}

export function SlotsGame({ balance, soundEnabled, onRecordRound }: SlotsGameProps) {
  const [stake, setStake] = useState(150);
  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>([
    SYMBOLS[0],
    SYMBOLS[1],
    SYMBOLS[0],
  ]);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [lastResult, setLastResult] = useState<{
    text: string;
    won: boolean;
    payout: number;
  } | null>(null);

  const isBusy = spinning[0] || spinning[1] || spinning[2];

  const spin = (isAuto = false) => {
    if (isBusy) return;
    if (stake <= 0) {
      setLastResult({ text: 'Enter a positive exhibition stake amount.', won: false, payout: 0 });
      setAutoRemaining(0);
      return;
    }

    soundFX.spin(soundEnabled);
    setSpinning([true, true, true]);
    setLastResult(null);

    const outcomes: [SlotSymbol, SlotSymbol, SlotSymbol] = [
      drawSymbol(),
      drawSymbol(),
      drawSymbol(),
    ];

    window.setTimeout(() => {
      setReels((prev) => [outcomes[0], prev[1], prev[2]]);
      setSpinning([false, true, true]);
      soundFX.click(soundEnabled);
    }, 420);

    window.setTimeout(() => {
      setReels((prev) => [prev[0], outcomes[1], prev[2]]);
      setSpinning([false, false, true]);
      soundFX.click(soundEnabled);
    }, 760);

    window.setTimeout(() => {
      setReels(outcomes);
      setSpinning([false, false, false]);

      const [a, b, c] = outcomes;
      let mult = 0;
      let detail = `${a.label} · ${b.label} · ${c.label}`;
      if (a.key === b.key && b.key === c.key) {
        mult = a.tripleMult;
        detail = `Triple ${a.label} (${mult}x)`;
      } else if (a.key === b.key && a.pairMult > 0) {
        mult = a.pairMult;
        detail = `Pair ${a.label} (${mult}x)`;
      } else if (b.key === c.key && b.pairMult > 0) {
        mult = b.pairMult;
        detail = `Pair ${b.label} (${mult}x)`;
      } else if (a.key === c.key && a.pairMult > 0) {
        mult = a.pairMult;
        detail = `Split Pair ${a.label} (${mult}x)`;
      }

      const payout = Math.round(stake * mult);
      if (payout > 0) {
        soundFX.win(soundEnabled);
        setLastResult({
          text: `${detail} — Simulated win: ${formatPts(payout)} pts (wallet unchanged)`,
          won: true,
          payout,
        });
      } else {
        soundFX.lose(soundEnabled);
        setLastResult({ text: `${detail} — No payline match (wallet unchanged)`, won: false, payout: 0 });
      }
      onRecordRound('Slots', 'Gold Sovereign Slots', detail, stake, payout, isAuto);
    }, 1100);
  };

  useEffect(() => {
    if (!isBusy && autoRemaining > 0) {
      const t = window.setTimeout(() => {
        setAutoRemaining((c) => c - 1);
        spin(true);
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [isBusy, autoRemaining]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Gold Sovereign Slots
          </h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            3-reel luxury cabinet · Auto-spin batches · Fictional demo points
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-[#A39E93]">Read-Only Wallet</p>
          <p className="font-mono text-base font-semibold tabular-nums text-[#E8C96A]">
            {formatPts(balance)} pts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Reel Cabinet */}
        <div className="lg:col-span-8 border gold-hairline-strong bg-gradient-to-b from-[#171510] to-[#0D0D10] p-6 sm:p-8">
          <div className="grid grid-cols-3 gap-4 sm:gap-5">
            {reels.map((sym, idx) => (
              <div
                key={idx}
                className="relative flex h-44 flex-col items-center justify-center overflow-hidden border gold-hairline bg-[#0A0A0B]"
              >
                <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#D4AF37]/15" />
                <div
                  className={`relative z-10 flex flex-col items-center gap-2 ${
                    spinning[idx] ? 'animate-reel-spin blur-[1px]' : 'transition-transform duration-200'
                  }`}
                >
                  <SymbolGlyph sym={sym} size="lg" />
                  <span className="font-display text-xs tracking-wider text-[#F4F1EA]/90">
                    {spinning[idx] ? '···' : sym.label}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 min-h-[42px] border border-white/10 bg-[#121215] px-4 py-2.5 flex items-center justify-center text-xs">
            {lastResult ? (
              <span className={lastResult.won ? 'font-medium text-emerald-400' : 'text-[#A39E93]'}>
                {lastResult.text}
              </span>
            ) : (
              <span className="text-[#A39E93]">
                {isBusy ? 'Spinning sovereign reels...' : 'Select your demo stake and press Spin.'}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {[50, 150, 300, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    soundFX.chip(soundEnabled);
                    setStake(amt);
                  }}
                  className={`rounded border px-3 py-2 font-mono text-xs tabular-nums cursor-pointer ${
                    stake === amt
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                      : 'border-white/10 bg-[#121215] text-[#A39E93] hover:text-[#F4F1EA]'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy && autoRemaining === 0}
                onClick={() => {
                  if (autoRemaining > 0) {
                    setAutoRemaining(0);
                  } else {
                    setAutoRemaining(9);
                    spin(true);
                  }
                }}
                className="rounded-md border gold-hairline-strong bg-[#18181D] px-4 py-2.5 text-xs font-medium text-[#E8C96A] hover:bg-[#222229] cursor-pointer whitespace-nowrap"
              >
                {autoRemaining > 0 ? `Stop Auto (${autoRemaining})` : 'Auto Spin ×10'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => spin(false)}
                className="gold-button rounded-md px-8 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isBusy ? 'Spinning...' : 'Spin Reels'}
              </button>
            </div>
          </div>
        </div>

        {/* Paytable */}
        <aside className="lg:col-span-4 border border-white/10 bg-[#121215] p-5">
          <h3 className="font-display text-base font-medium text-[#E8C96A] border-b border-white/10 pb-3">
            Paytable Multipliers
          </h3>
          <div className="mt-3 divide-y divide-white/8 text-xs">
            {SYMBOLS.map((sym) => (
              <div key={sym.key} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-[#F4F1EA]">
                  <SymbolGlyph sym={sym} size="sm" />
                  {sym.label}
                </span>
                <span className="font-mono tabular-nums text-[#A39E93]">
                  3× <strong className="text-[#E8C96A]">{sym.tripleMult}x</strong>
                  {sym.pairMult > 0 ? ` · 2× ${sym.pairMult}x` : ''}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-white/8 pt-3 text-[11px] leading-relaxed text-[#A39E93]">
            Payouts multiply your selected fictional demo stake. Pairs match in any two reel
            positions.
          </p>
        </aside>
      </div>
    </div>
  );
}
