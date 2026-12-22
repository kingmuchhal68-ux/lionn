import { useEffect, useState } from 'react';
import { formatPts } from '../../data/initialData';
import { soundFX } from '../../lib/sound';
import type { HistoryCategory } from '../../types';

interface CardGamesProps {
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

type Suit = '♠' | '♥' | '♦' | '♣';
interface PlayingCard {
  rank: string;
  suit: Suit;
  bjValue: number;
  dtValue: number;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function drawCard(): PlayingCard {
  const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  const idx = RANKS.indexOf(rank);
  const bjValue = rank === 'A' ? 11 : idx >= 10 ? 10 : idx + 1;
  const dtValue = idx + 1;
  return { rank, suit, bjValue, dtValue };
}

function handTotal(cards: PlayingCard[]): number {
  let total = cards.reduce((sum, c) => sum + c.bjValue, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function CardFace({ card, hidden = false }: { card: PlayingCard; hidden?: boolean }) {
  if (hidden) {
    return (
      <div className="flex h-28 w-20 flex-col items-center justify-center rounded-md border gold-hairline-strong bg-gradient-to-br from-[#1C1810] to-[#0A0A0B] shadow-md">
        <div className="h-20 w-12 border border-[#D4AF37]/30 flex items-center justify-center font-display text-xs text-[#D4AF37]">
          LX
        </div>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="flex h-28 w-20 flex-col justify-between rounded-md border gold-hairline-strong bg-[#151519] p-2 shadow-md">
      <div className={`text-left font-mono text-sm font-bold leading-none ${isRed ? 'text-rose-400' : 'text-[#E8C96A]'}`}>
        {card.rank}
        <div className="text-xs">{card.suit}</div>
      </div>
      <div className={`text-center text-2xl ${isRed ? 'text-rose-400' : 'text-[#E8C96A]'}`}>
        {card.suit}
      </div>
      <div className={`rotate-180 text-left font-mono text-sm font-bold leading-none ${isRed ? 'text-rose-400' : 'text-[#E8C96A]'}`}>
        {card.rank}
      </div>
    </div>
  );
}

export function CardGames({ balance, soundEnabled, onRecordRound }: CardGamesProps) {
  const [mode, setMode] = useState<'blackjack' | 'dragontiger'>('blackjack');
  const [stake, setStake] = useState(250);

  // Blackjack state
  const [bjPhase, setBjPhase] = useState<'idle' | 'player' | 'dealer' | 'done'>('idle');
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [bjStake, setBjStake] = useState(250);
  const [bjMsg, setBjMsg] = useState('Place a demo stake and deal a fresh hand.');

  // Dragon Tiger state
  const [dtPick, setDtPick] = useState<'dragon' | 'tiger' | 'tie'>('dragon');
  const [dtCards, setDtCards] = useState<{ dragon: PlayingCard | null; tiger: PlayingCard | null }>({
    dragon: null,
    tiger: null,
  });
  const [dtBusy, setDtBusy] = useState(false);
  const [dtMsg, setDtMsg] = useState('Choose Dragon, Tiger, or Tie and deal.');
  const [dtAutoLeft, setDtAutoLeft] = useState(0);

  const settleBlackjack = (pCards: PlayingCard[], dCards: PlayingCard[], wager: number) => {
    const pTotal = handTotal(pCards);
    const dTotal = handTotal(dCards);
    let payout = 0;
    let outcomeText = '';
    if (pTotal > 21) {
      payout = 0;
      outcomeText = `Bust (${pTotal}). Dealer wins.`;
      soundFX.lose(soundEnabled);
    } else if (dTotal > 21 || pTotal > dTotal) {
      const isNatural = pCards.length === 2 && pTotal === 21;
      payout = isNatural ? Math.round(wager * 2.5) : wager * 2;
      outcomeText = isNatural
        ? `Blackjack 21! Simulated win: ${formatPts(payout)} pts (wallet unchanged).`
        : `You win (${pTotal} vs ${dTotal}). Simulated +${formatPts(payout)} pts (wallet unchanged).`;
      soundFX.win(soundEnabled);
    } else if (pTotal === dTotal) {
      payout = wager;
      outcomeText = `Push (${pTotal} vs ${dTotal}). Wallet unchanged.`;
      soundFX.click(soundEnabled);
    } else {
      payout = 0;
      outcomeText = `Dealer wins (${dTotal} vs ${pTotal}). Wallet unchanged.`;
      soundFX.lose(soundEnabled);
    }
    setBjPhase('done');
    setBjMsg(outcomeText);
    onRecordRound(
      'Cards',
      'Lion Blackjack',
      `Player ${pTotal} vs Dealer ${dTotal}`,
      wager,
      payout,
      false
    );
  };

  const dealBlackjack = () => {
    if (stake <= 0) {
      setBjMsg('Enter a positive exhibition stake amount.');
      return;
    }
    soundFX.chip(soundEnabled);
    const p = [drawCard(), drawCard()];
    const d = [drawCard(), drawCard()];
    setPlayerHand(p);
    setDealerHand(d);
    setBjStake(stake);

    if (handTotal(p) === 21) {
      settleBlackjack(p, d, stake);
    } else {
      setBjPhase('player');
      setBjMsg('Hit to draw another card or Stand to hold.');
    }
  };

  const runDealerTurn = (pCards: PlayingCard[], wager: number) => {
    setBjPhase('dealer');
    const dCards = [...dealerHand];
    const step = () => {
      if (handTotal(dCards) < 17) {
        dCards.push(drawCard());
        setDealerHand([...dCards]);
        soundFX.click(soundEnabled);
        window.setTimeout(step, 520);
      } else {
        settleBlackjack(pCards, dCards, wager);
      }
    };
    window.setTimeout(step, 450);
  };

  const handleHit = () => {
    if (bjPhase !== 'player') return;
    soundFX.click(soundEnabled);
    const next = [...playerHand, drawCard()];
    setPlayerHand(next);
    if (handTotal(next) > 21) {
      settleBlackjack(next, dealerHand, bjStake);
    } else if (handTotal(next) === 21) {
      runDealerTurn(next, bjStake);
    }
  };

  const handleDouble = () => {
    if (bjPhase !== 'player' || playerHand.length !== 2) return;
    const doubled = bjStake * 2;
    setBjStake(doubled);
    const next = [...playerHand, drawCard()];
    setPlayerHand(next);
    if (handTotal(next) > 21) {
      settleBlackjack(next, dealerHand, doubled);
    } else {
      runDealerTurn(next, doubled);
    }
  };

  const dealDragonTiger = (isAuto = false) => {
    if (dtBusy) return;
    if (stake <= 0) {
      setDtMsg('Enter a positive exhibition stake amount.');
      setDtAutoLeft(0);
      return;
    }
    soundFX.spin(soundEnabled);
    setDtBusy(true);
    setDtMsg('Dealing Dragon and Tiger...');
    setDtCards({ dragon: null, tiger: null });

    window.setTimeout(() => {
      const d = drawCard();
      const t = drawCard();
      setDtCards({ dragon: d, tiger: t });
      setDtBusy(false);

      const winner: 'dragon' | 'tiger' | 'tie' =
        d.dtValue > t.dtValue ? 'dragon' : t.dtValue > d.dtValue ? 'tiger' : 'tie';
      let payout = 0;
      if (dtPick === winner) {
        payout = winner === 'tie' ? stake * 8 : stake * 2;
        soundFX.win(soundEnabled);
        setDtMsg(
          `${winner.toUpperCase()} wins (${d.rank} vs ${t.rank}). Simulated win: ${formatPts(payout)} pts (wallet unchanged)!`
        );
      } else {
        soundFX.lose(soundEnabled);
        setDtMsg(`${winner.toUpperCase()} wins (${d.rank} vs ${t.rank}). Wallet unchanged.`);
      }
      onRecordRound(
        'Cards',
        'Dragon Tiger Studio',
        `Pick: ${dtPick} (${d.rank} vs ${t.rank})`,
        stake,
        payout,
        isAuto
      );
    }, 600);
  };

  useEffect(() => {
    if (mode === 'dragontiger' && !dtBusy && dtAutoLeft > 0) {
      const t = window.setTimeout(() => {
        setDtAutoLeft((c) => c - 1);
        dealDragonTiger(true);
      }, 850);
      return () => window.clearTimeout(t);
    }
  }, [mode, dtBusy, dtAutoLeft]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">Card Studio</h2>
          <p className="mt-1 text-xs text-[#A39E93]">
            Matte-black &amp; gold deck · Lion Blackjack &amp; Dragon Tiger
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-md bg-[#121215] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => setMode('blackjack')}
            className={`rounded px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              mode === 'blackjack' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#A39E93]'
            }`}
          >
            Lion Blackjack
          </button>
          <button
            type="button"
            onClick={() => setMode('dragontiger')}
            className={`rounded px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              mode === 'dragontiger' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#A39E93]'
            }`}
          >
            Dragon Tiger
          </button>
        </div>
      </div>

      {mode === 'blackjack' ? (
        <div className="border gold-hairline-strong bg-gradient-to-b from-[#0E1813] to-[#0B0D0C] p-6 sm:p-8 space-y-6">
          {/* Dealer */}
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-[#A39E93]">
              Dealer{' '}
              {dealerHand.length > 0 && (
                <span className="font-mono text-[#E8C96A]">
                  · {bjPhase === 'player' ? dealerHand[0].bjValue : handTotal(dealerHand)}
                </span>
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-3 min-h-[112px]">
              {dealerHand.map((card, i) => (
                <CardFace key={i} card={card} hidden={bjPhase === 'player' && i === 1} />
              ))}
            </div>
          </div>

          <div className="mx-auto max-w-md border border-white/10 bg-[#0A0A0B]/70 px-4 py-2.5 text-center text-xs text-[#E8C96A]">
            {bjMsg}
          </div>

          {/* Player */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-3 min-h-[112px]">
              {playerHand.map((card, i) => (
                <CardFace key={i} card={card} />
              ))}
            </div>
            <p className="text-xs text-[#A39E93]">
              Your Hand{' '}
              {playerHand.length > 0 && (
                <span className="font-mono text-[#E8C96A]">· {handTotal(playerHand)}</span>
              )}
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center gap-1.5">
              {[100, 250, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={bjPhase === 'player' || bjPhase === 'dealer'}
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

            <div className="flex flex-wrap items-center gap-2">
              {bjPhase === 'player' ? (
                <>
                  <button
                    type="button"
                    onClick={handleHit}
                    className="gold-button rounded-md px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Hit
                  </button>
                  <button
                    type="button"
                    onClick={() => runDealerTurn(playerHand, bjStake)}
                    className="rounded-md border gold-hairline-strong bg-[#18181D] px-5 py-2.5 text-sm font-medium text-[#F4F1EA] cursor-pointer"
                  >
                    Stand
                  </button>
                  {playerHand.length === 2 && (
                    <button
                      type="button"
                      onClick={handleDouble}
                      className="rounded-md border border-white/15 bg-[#121215] px-4 py-2.5 text-xs font-medium text-[#E8C96A] cursor-pointer"
                    >
                      Double
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={bjPhase === 'dealer'}
                  onClick={dealBlackjack}
                  className="gold-button rounded-md px-7 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {bjPhase === 'dealer' ? 'Dealer Playing...' : 'Deal Hand'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="border gold-hairline-strong bg-gradient-to-b from-[#161310] to-[#0B0B0E] p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-6 max-w-lg mx-auto text-center">
            <div className="flex flex-col items-center gap-3">
              <p className="font-display text-sm text-[#E8C96A]">Dragon</p>
              <div className="flex h-28 items-center justify-center">
                {dtCards.dragon ? (
                  <CardFace card={dtCards.dragon} />
                ) : (
                  <CardFace card={drawCard()} hidden />
                )}
              </div>
            </div>
            <div className="flex flex-col items-center gap-3">
              <p className="font-display text-sm text-[#F4F1EA]">Tiger</p>
              <div className="flex h-28 items-center justify-center">
                {dtCards.tiger ? (
                  <CardFace card={dtCards.tiger} />
                ) : (
                  <CardFace card={drawCard()} hidden />
                )}
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-md border border-white/10 bg-[#0A0A0B]/70 px-4 py-2.5 text-center text-xs text-[#E8C96A]">
            {dtMsg}
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            {(
              [
                { id: 'dragon', label: 'Dragon (2x)' },
                { id: 'tie', label: 'Tie (8x)' },
                { id: 'tiger', label: 'Tiger (2x)' },
              ] as { id: 'dragon' | 'tiger' | 'tie'; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={dtBusy}
                onClick={() => {
                  soundFX.chip(soundEnabled);
                  setDtPick(opt.id);
                }}
                className={`rounded-md border py-2.5 text-xs font-semibold cursor-pointer ${
                  dtPick === opt.id
                    ? 'border-[#E8C96A] bg-[#D4AF37] text-[#0A0A0B]'
                    : 'border-white/10 bg-[#121215] text-[#F4F1EA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center gap-1.5">
              {[100, 250, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={dtBusy}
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
                onClick={() => {
                  if (dtAutoLeft > 0) {
                    setDtAutoLeft(0);
                  } else {
                    setDtAutoLeft(4);
                    dealDragonTiger(true);
                  }
                }}
                className="rounded-md border gold-hairline-strong bg-[#18181D] px-4 py-2.5 text-xs font-medium text-[#E8C96A] cursor-pointer"
              >
                {dtAutoLeft > 0 ? `Stop (${dtAutoLeft})` : 'Auto ×5'}
              </button>
              <button
                type="button"
                disabled={dtBusy}
                onClick={() => dealDragonTiger(false)}
                className="gold-button rounded-md px-7 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {dtBusy ? 'Dealing...' : 'Deal Showdown'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
