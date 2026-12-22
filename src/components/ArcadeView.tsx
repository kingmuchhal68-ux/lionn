import { CircleDot, Dices, Lock, Spade, Trophy, Zap } from 'lucide-react';
import type { ArcadeGameId, HistoryCategory } from '../types';
import { CardGames } from './games/CardGames';
import { LudoGame } from './games/LudoGame';
import { RouletteGame } from './games/RouletteGame';
import { SlotsGame } from './games/SlotsGame';
import { VirtualSportsGame } from './games/VirtualSportsGame';

interface ArcadeViewProps {
  activeGame: ArcadeGameId;
  isAuthenticated: boolean;
  balance: number;
  soundEnabled: boolean;
  disabledModules: Record<string, boolean>;
  onSelectGame: (id: ArcadeGameId) => void;
  onRecordRound: (
    category: HistoryCategory,
    gameTitle: string,
    detail: string,
    stake: number,
    payout: number,
    isAutoSim?: boolean
  ) => void;
}

const TABS: { id: ArcadeGameId; label: string; moduleKey: string; icon: typeof Zap }[] = [
  { id: 'slots', label: 'Slots', moduleKey: 'Slots', icon: Zap },
  { id: 'roulette', label: 'Roulette', moduleKey: 'Roulette', icon: CircleDot },
  { id: 'cards', label: 'Card Games', moduleKey: 'Cards', icon: Spade },
  { id: 'ludo', label: 'Ludo', moduleKey: 'Ludo', icon: Dices },
  { id: 'virtual', label: 'Virtual Derby', moduleKey: 'Virtual Sports', icon: Trophy },
];

export function ArcadeView({
  activeGame,
  isAuthenticated,
  balance,
  soundEnabled,
  disabledModules,
  onSelectGame,
  onRecordRound,
}: ArcadeViewProps) {
  const currentTab = TABS.find((t) => t.id === activeGame) ?? TABS[0];
  const isPaused = Boolean(disabledModules[currentTab.moduleKey]);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs tracking-[0.14em] text-[#D4AF37]">
          Luxury Game Lounge · Fictional Demo Points Only
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
          Arcade &amp; Table Games
        </h1>
        <p className="mt-1 text-sm text-[#A39E93]">
          Play slots, roulette, blackjack, dragon tiger, ludo, and virtual races in free exhibition
          simulation mode.
        </p>

        <div className="mt-4 flex items-start gap-3 border gold-hairline bg-[#16140F] px-4 py-3 text-xs text-[#E8C96A]/90">
          <Lock className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
          <p>
            Admin-controlled wallet only ({isAuthenticated ? `${balance.toLocaleString()} demo pts read-only` : 'sign in to view your Firestore balance'}).
            Arcade rounds below never add, deduct, or modify your official wallet points.
          </p>
        </div>

        <div
          className="mt-6 flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Select arcade game"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeGame;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectGame(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#0A0A0B]'
                    : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        {isPaused ? (
          <div className="border border-amber-500/35 bg-amber-500/10 p-10 text-center">
            <h2 className="font-display text-xl text-amber-200">
              {currentTab.label} Paused for Simulation Maintenance
            </h2>
            <p className="mt-2 text-xs text-amber-100/80">
              An administrator paused this module in the Admin Monitoring Dashboard. You can
              re-enable it anytime in Admin.
            </p>
          </div>
        ) : (
          <>
            {activeGame === 'slots' && (
              <SlotsGame
                balance={balance}
                soundEnabled={soundEnabled}
                onRecordRound={onRecordRound}
              />
            )}
            {activeGame === 'roulette' && (
              <RouletteGame
                balance={balance}
                soundEnabled={soundEnabled}
                onRecordRound={onRecordRound}
              />
            )}
            {activeGame === 'cards' && (
              <CardGames
                balance={balance}
                soundEnabled={soundEnabled}
                onRecordRound={onRecordRound}
              />
            )}
            {activeGame === 'ludo' && (
              <LudoGame
                balance={balance}
                soundEnabled={soundEnabled}
                onRecordRound={onRecordRound}
              />
            )}
            {activeGame === 'virtual' && (
              <VirtualSportsGame
                balance={balance}
                soundEnabled={soundEnabled}
                onRecordRound={onRecordRound}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
