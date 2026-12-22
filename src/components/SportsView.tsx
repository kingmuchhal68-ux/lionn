import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SPORTS_LIST } from '../data/initialData';
import {
  formatFirestoreTime,
  type ConfirmedPredictionRecord,
} from '../lib/firestoreService';
import type { SportCategory, SportMatch } from '../types';
import { MatchCard, type DraftPredictionPicks } from './MatchCard';

interface SportsViewProps {
  matches: SportMatch[];
  selectedSport: SportCategory | 'All';
  authUser: User | null;
  confirmedPredictions: ConfirmedPredictionRecord[];
  predictionsLoading: boolean;
  autoSimRunning: boolean;
  disabledModules: Record<string, boolean>;
  onSelectSport: (sport: SportCategory | 'All') => void;
  onToggleAutoSim: () => void;
  onConfirmPrediction: (
    match: SportMatch,
    picks: DraftPredictionPicks
  ) => Promise<ConfirmedPredictionRecord>;
  onRefreshPredictions: () => void;
  onSignIn: () => void;
  onOpenMyPredictions: () => void;
  onOpenVirtualArena: () => void;
}

function getResultBadgeClass(result: ConfirmedPredictionRecord['result']): string {
  if (result === 'WON') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  if (result === 'PARTIAL') return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  if (result === 'MISSED') return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  return 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#E8C96A]';
}

export function SportsView({
  matches,
  selectedSport,
  authUser,
  confirmedPredictions,
  predictionsLoading,
  autoSimRunning,
  disabledModules,
  onSelectSport,
  onToggleAutoSim,
  onConfirmPrediction,
  onRefreshPredictions,
  onSignIn,
  onOpenMyPredictions,
  onOpenVirtualArena,
}: SportsViewProps) {
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (selectedSport !== 'All' && m.sport !== selectedSport) return false;
      if (!q) return true;
      return (
        m.homeTeam.toLowerCase().includes(q) ||
        m.awayTeam.toLowerCase().includes(q) ||
        m.homeCode.toLowerCase().includes(q) ||
        m.awayCode.toLowerCase().includes(q) ||
        m.league.toLowerCase().includes(q) ||
        m.sport.toLowerCase().includes(q)
      );
    });
  }, [matches, selectedSport, query]);

  const confirmedByMatch = useMemo(() => {
    const map: Record<string, ConfirmedPredictionRecord> = {};
    for (const p of confirmedPredictions) {
      if (!map[p.matchId]) {
        map[p.matchId] = p;
      }
    }
    return map;
  }, [confirmedPredictions]);

  const pendingCount = confirmedPredictions.filter((p) => p.result === 'PENDING').length;
  const wonCount = confirmedPredictions.filter((p) => p.result === 'WON').length;

  const handleConfirm = async (match: SportMatch, picks: DraftPredictionPicks) => {
    const saved = await onConfirmPrediction(match, picks);
    setNotice(
      `Prediction confirmed for ${match.homeTeam} vs ${match.awayTeam} — saved to your account with zero virtual points deducted.`
    );
    window.setTimeout(() => setNotice(null), 5000);
    return saved;
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#D4AF37]">
            Live Broadcast Scoreboard · Free Virtual Predictions
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
            Sports &amp; Live Scores
          </h1>
          <p className="mt-1 text-sm text-[#A39E93]">
            Cricket, football, basketball, tennis, badminton, hockey, and virtual sports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenVirtualArena}
            className="rounded-md border gold-hairline-strong bg-[#141418] px-4 py-2 text-xs font-medium text-[#E8C96A] hover:bg-[#1C1C22] cursor-pointer whitespace-nowrap"
          >
            Launch Virtual Derby
          </button>
          <button
            type="button"
            onClick={onToggleAutoSim}
            className="inline-flex items-center gap-2 rounded-md border border-white/12 bg-[#121215] px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4AF37]/50 cursor-pointer whitespace-nowrap"
          >
            {autoSimRunning ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#D4AF37]" />
                Pause Live Sim
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#D4AF37]" />
                Resume Live Sim
              </>
            )}
          </button>
        </div>
      </div>

      {/* Free Non-Monetary Prediction Notice */}
      <div className="mt-5 flex items-start gap-3 border gold-hairline bg-[#16140F] px-5 py-3 text-xs text-[#E8C96A]/90">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
        <p>
          All match predictions are strictly free and non-monetary. Select Match Winner, Total,
          Over/Under, and Player Performance directly below each match and press{' '}
          <strong className="text-[#F4F1EA]">Confirm Prediction</strong>. No betting odds, wagering,
          cash prizes, or virtual points are ever deducted.
        </p>
      </div>

      {/* Category Filter Bar + Search */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex items-center gap-1 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Filter matches by sport"
        >
          {(['All', ...SPORTS_LIST] as (SportCategory | 'All')[]).map((cat) => {
            const active = selectedSport === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectSport(cat)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#0A0A0B]'
                    : 'bg-[#121215] text-[#A39E93] hover:bg-[#1A1A1F] hover:text-[#F4F1EA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A39E93]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team, code, or league..."
            className="w-full rounded-md border border-white/12 bg-[#121215] py-2 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder-[#A39E93]/70 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {notice && (
        <div className="mt-4 flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Split: Match Board + Confirmed My Predictions Tracker */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {filteredMatches.length === 0 ? (
            <div className="border border-white/10 bg-[#121215] p-10 text-center">
              <p className="font-display text-lg text-[#F4F1EA]">No matching fixtures</p>
              <p className="mt-1 text-xs text-[#A39E93]">
                Try clearing your search or selecting another sport category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onSelectSport('All');
                }}
                className="mt-4 rounded-md border gold-hairline px-4 py-2 text-xs text-[#E8C96A] hover:bg-[#1A1A1F] cursor-pointer"
              >
                Show All Sports
              </button>
            </div>
          ) : (
            filteredMatches.map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                variant="full"
                isDisabled={Boolean(disabledModules[m.sport])}
                authUser={authUser}
                confirmedPrediction={confirmedByMatch[m.id]}
                onConfirmPrediction={handleConfirm}
                onSignIn={onSignIn}
              />
            ))
          )}
        </div>

        {/* Sticky Confirmed My Predictions Panel */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="sticky top-24 space-y-5">
            <div className="border gold-hairline-strong bg-[#121215] p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#E8C96A]">
                    My Predictions
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#A39E93]">
                    Confirmed Firestore entries · Free &amp; non-monetary
                  </p>
                </div>
                {authUser && (
                  <button
                    type="button"
                    onClick={onRefreshPredictions}
                    disabled={predictionsLoading}
                    aria-label="Refresh confirmed predictions"
                    className="rounded border border-white/10 bg-[#18181D] p-1.5 text-[#A39E93] hover:text-[#E8C96A] cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${predictionsLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-white/8 bg-[#0B0B0E] px-2 py-3">
                  <p className="text-[10px] text-[#A39E93]">Total</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#F4F1EA]">
                    {confirmedPredictions.length}
                  </p>
                </div>
                <div className="rounded border border-white/8 bg-[#0B0B0E] px-2 py-3">
                  <p className="text-[10px] text-[#A39E93]">Pending</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#E8C96A]">
                    {pendingCount}
                  </p>
                </div>
                <div className="rounded border border-white/8 bg-[#0B0B0E] px-2 py-3">
                  <p className="text-[10px] text-[#A39E93]">Won</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-400">
                    {wonCount}
                  </p>
                </div>
              </div>

              {!authUser ? (
                <div className="space-y-3 rounded border border-white/10 bg-[#0D0D10] p-4 text-center">
                  <p className="text-xs leading-relaxed text-[#A39E93]">
                    Sign in with your verified Google account to confirm predictions and track your
                    results here.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In with Google
                  </button>
                </div>
              ) : predictionsLoading && confirmedPredictions.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#A39E93]">
                  Loading your confirmed predictions...
                </p>
              ) : confirmedPredictions.length === 0 ? (
                <p className="text-xs leading-relaxed text-[#A39E93]">
                  No confirmed predictions yet. Choose Match Winner, Total, Over/Under, and Player
                  Performance below any match card, then click{' '}
                  <span className="text-[#E8C96A]">Confirm Prediction</span>.
                </p>
              ) : (
                <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
                  {confirmedPredictions.map((p) => (
                    <div
                      key={p.id}
                      className="border border-white/8 bg-[#17171C] p-3.5 text-xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                            {p.sport} · {p.league}
                          </p>
                          <p className="mt-0.5 font-semibold text-[#F4F1EA]">{p.matchTitle}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${getResultBadgeClass(
                            p.result
                          )}`}
                        >
                          {p.result === 'PENDING' ? 'PENDING' : p.result}
                        </span>
                      </div>

                      <dl className="grid grid-cols-1 gap-1 border-t border-white/8 pt-2 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#A39E93]">Winner</dt>
                          <dd className="text-right font-medium text-[#E8C96A]">{p.matchWinner}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#A39E93]">Total</dt>
                          <dd className="text-right text-[#F4F1EA]">{p.totalScorePick}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#A39E93]">O/U</dt>
                          <dd className="text-right text-[#F4F1EA]">{p.overUnderPick}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#A39E93]">Player</dt>
                          <dd className="text-right text-[#F4F1EA]">{p.playerPick}</dd>
                        </div>
                      </dl>

                      {p.scoreSummary && (
                        <p className="text-[11px] text-[#E8C96A]/90">{p.scoreSummary}</p>
                      )}

                      <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-2 text-[10px] text-[#A39E93]">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3" />
                          {formatFirestoreTime(p.confirmedAt)}
                        </span>
                        <span className="font-mono text-emerald-400">FREE · 0 PTS</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {authUser && confirmedPredictions.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenMyPredictions}
                  className="w-full rounded-md border gold-hairline bg-[#18181D] py-2 text-xs font-medium text-[#E8C96A] hover:bg-[#222229] cursor-pointer"
                >
                  View Full History in Dashboard
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
