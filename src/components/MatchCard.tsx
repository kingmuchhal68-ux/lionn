import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getPredictionMarkets } from '../data/predictionMarkets';
import {
  formatFirestoreTime,
  type ConfirmedPredictionRecord,
} from '../lib/firestoreService';
import type { PickOutcome, SportMatch } from '../types';
import { TeamLogo } from './TeamLogo';

export interface DraftPredictionPicks {
  matchWinnerOutcome: PickOutcome;
  totalScorePick: string;
  overUnderPick: string;
  playerPick: string;
}

interface MatchCardProps {
  match: SportMatch;
  variant?: 'full' | 'compact';
  isDisabled?: boolean;
  authUser?: User | null;
  confirmedPrediction?: ConfirmedPredictionRecord;
  onConfirmPrediction?: (
    match: SportMatch,
    picks: DraftPredictionPicks
  ) => Promise<ConfirmedPredictionRecord>;
  onSignIn?: () => void;
  onOpen?: (match: SportMatch) => void;
}

function getSplit(match: SportMatch) {
  const h = Math.max(0, match.predictionVotes.home);
  const d = Math.max(0, match.predictionVotes.draw ?? 0);
  const a = Math.max(0, match.predictionVotes.away);
  const total = h + d + a || 1;
  const homePct = Math.round((h / total) * 100);
  const drawPct = match.predictionVotes.draw !== undefined ? Math.round((d / total) * 100) : 0;
  const awayPct = Math.max(0, 100 - homePct - drawPct);
  return { homePct, drawPct, awayPct };
}

function getResultBadgeClass(result: ConfirmedPredictionRecord['result']): string {
  if (result === 'WON') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  if (result === 'PARTIAL') return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  if (result === 'MISSED') return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  return 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#E8C96A]';
}

export function MatchCard({
  match,
  variant = 'full',
  isDisabled = false,
  authUser = null,
  confirmedPrediction,
  onConfirmPrediction,
  onSignIn,
  onOpen,
}: MatchCardProps) {
  const { homePct, drawPct, awayPct } = getSplit(match);
  const hasDraw = match.predictionVotes.draw !== undefined;
  const markets = getPredictionMarkets(match);

  const [winnerOutcome, setWinnerOutcome] = useState<PickOutcome | null>(null);
  const [totalPick, setTotalPick] = useState<string>('');
  const [overUnderPick, setOverUnderPick] = useState<string>('');
  const [playerPick, setPlayerPick] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmedPrediction) return;
    setErrorMsg(null);
  }, [confirmedPrediction]);

  const statusClass =
    match.status === 'LIVE'
      ? 'text-emerald-400 font-medium'
      : match.status === 'FINAL'
      ? 'text-[#A39E93]'
      : 'text-[#E8C96A]';

  // Homepage compact scoreboard card (unchanged)
  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onOpen?.(match)}
        className="group flex h-full w-full flex-col justify-between border border-white/10 bg-[#121215] p-5 text-left transition-colors hover:border-[#D4AF37]/45 hover:bg-[#16161B] cursor-pointer"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#A39E93]">
            <span className="truncate">
              {match.sport} · {match.league}
            </span>
            <span className={`shrink-0 font-mono text-[11px] ${statusClass}`}>
              {match.status}
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <TeamLogo code={match.homeCode} color={match.homeColor} size="sm" />
                <span className="truncate text-sm font-medium text-[#F4F1EA]">
                  {match.homeTeam}
                </span>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-mono text-base font-semibold tabular-nums text-[#E8C96A]">
                  {match.homeScore}
                </span>
                {match.homeOvers && (
                  <p className="font-mono text-[10px] leading-none text-[#A39E93]">
                    {match.homeOvers}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <TeamLogo code={match.awayCode} color={match.awayColor} size="sm" />
                <span className="truncate text-sm font-medium text-[#F4F1EA]">
                  {match.awayTeam}
                </span>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-mono text-base font-semibold tabular-nums text-[#F4F1EA]">
                  {match.awayScore}
                </span>
                {match.awayOvers && (
                  <p className="font-mono text-[10px] leading-none text-[#A39E93]">
                    {match.awayOvers}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/8 pt-3 text-xs">
          <span className="font-mono tabular-nums text-[#A39E93]">{match.clock}</span>
          <span className="font-mono text-[#D4AF37] tabular-nums">
            {match.homeCode} {homePct}% · {match.awayCode} {awayPct}%
          </span>
        </div>
      </button>
    );
  }

  const activeWinner: PickOutcome | null = confirmedPrediction
    ? confirmedPrediction.matchWinnerOutcome
    : winnerOutcome;

  const isLocked = Boolean(confirmedPrediction);
  const canInteract = !isDisabled && !isLocked && !submitting;

  const winnerLabel =
    winnerOutcome === 'home'
      ? `${match.homeTeam} (${match.homeCode})`
      : winnerOutcome === 'away'
      ? `${match.awayTeam} (${match.awayCode})`
      : winnerOutcome === 'draw'
      ? 'Draw / Tie'
      : '';

  const selectedCount =
    (winnerOutcome ? 1 : 0) +
    (totalPick ? 1 : 0) +
    (overUnderPick ? 1 : 0) +
    (playerPick ? 1 : 0);

  const selectWinner = (outcome: PickOutcome) => {
    if (!canInteract) return;
    setWinnerOutcome(outcome);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleConfirm = async () => {
    if (isLocked) {
      setErrorMsg('You have already confirmed a prediction for this match.');
      return;
    }
    if (isDisabled) return;

    if (!authUser) {
      setErrorMsg('Please sign in with Google to confirm and save your prediction.');
      return;
    }

    const missing: string[] = [];
    if (!winnerOutcome) missing.push('Match Winner');
    if (!totalPick) missing.push(markets.totalLabel);
    if (!overUnderPick) missing.push(markets.overUnderLabel);
    if (!playerPick) missing.push(markets.playerLabel);

    if (missing.length > 0) {
      setErrorMsg(`Please select all prediction options before confirming: ${missing.join(', ')}.`);
      return;
    }

    if (!onConfirmPrediction || !winnerOutcome) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onConfirmPrediction(match, {
        matchWinnerOutcome: winnerOutcome,
        totalScorePick: totalPick,
        overUnderPick,
        playerPick,
      });
      setSuccessMsg(
        'Prediction confirmed and saved to your account! Zero virtual points deducted.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save prediction. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="border border-white/10 bg-[#121215] transition-colors hover:border-[#D4AF37]/30">
      {/* Top Match Card Row — Restored Compact Layout */}
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A39E93]">
          <span>
            {match.sport} · {match.league}
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span>{match.clock}</span>
            <span className={statusClass}>{match.status}</span>
          </div>
        </div>

        {isDisabled && (
          <div className="mt-3 border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
            Predictions paused by Admin Monitoring console. View-only scores.
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
          {/* Left: Team Logos, Full Names, Live Scores & Overs */}
          <div className="space-y-2.5 md:col-span-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <TeamLogo code={match.homeCode} color={match.homeColor} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F1EA] sm:text-base">
                    {match.homeTeam}
                  </p>
                  <p className="font-mono text-[10px] tracking-wider text-[#A39E93]">
                    {match.homeCode}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-mono text-lg font-semibold tabular-nums text-[#E8C96A]">
                  {match.homeScore}
                </span>
                {match.homeOvers && (
                  <p className="font-mono text-[10px] leading-none text-[#A39E93]">
                    {match.homeOvers}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <TeamLogo code={match.awayCode} color={match.awayColor} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F1EA] sm:text-base">
                    {match.awayTeam}
                  </p>
                  <p className="font-mono text-[10px] tracking-wider text-[#A39E93]">
                    {match.awayCode}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-mono text-lg font-semibold tabular-nums text-[#F4F1EA]">
                  {match.awayScore}
                </span>
                {match.awayOvers && (
                  <p className="font-mono text-[10px] leading-none text-[#A39E93]">
                    {match.awayOvers}
                  </p>
                )}
              </div>
            </div>

            <div className="h-1 w-full overflow-hidden bg-white/8">
              <div
                className="h-full bg-[#D4AF37] transition-all duration-300"
                style={{ width: `${match.progress}%` }}
              />
            </div>
            <p className="text-xs text-[#A39E93]">{match.commentary}</p>
          </div>

          {/* Right: Compact Home / Draw / Away Match Winner Buttons */}
          <div
            className={`grid gap-2 md:col-span-6 ${
              hasDraw ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <button
              type="button"
              disabled={!canInteract}
              onClick={() => selectWinner('home')}
              className={`flex flex-col items-center justify-center rounded-md border px-2.5 py-2.5 text-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                activeWinner === 'home'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F4F1EA]'
                  : 'border-white/10 bg-[#18181D] text-[#F4F1EA] hover:border-[#D4AF37]/50'
              }`}
            >
              <span className="text-[11px] font-medium text-[#A39E93]">Home</span>
              <span className="mt-0.5 truncate max-w-full text-[10px] text-[#F4F1EA]/80">
                {match.homeCode}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#E8C96A]">
                {activeWinner === 'home' && <Check className="h-3 w-3" />}
                {homePct}%
              </span>
            </button>

            {hasDraw && (
              <button
                type="button"
                disabled={!canInteract}
                onClick={() => selectWinner('draw')}
                className={`flex flex-col items-center justify-center rounded-md border px-2.5 py-2.5 text-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  activeWinner === 'draw'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F4F1EA]'
                    : 'border-white/10 bg-[#18181D] text-[#F4F1EA] hover:border-[#D4AF37]/50'
                }`}
              >
                <span className="text-[11px] font-medium text-[#A39E93]">Draw</span>
                <span className="mt-0.5 text-[10px] text-[#F4F1EA]/80">Tie</span>
                <span className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#E8C96A]">
                  {activeWinner === 'draw' && <Check className="h-3 w-3" />}
                  {drawPct}%
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={!canInteract}
              onClick={() => selectWinner('away')}
              className={`flex flex-col items-center justify-center rounded-md border px-2.5 py-2.5 text-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                activeWinner === 'away'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F4F1EA]'
                  : 'border-white/10 bg-[#18181D] text-[#F4F1EA] hover:border-[#D4AF37]/50'
              }`}
            >
              <span className="text-[11px] font-medium text-[#A39E93]">Away</span>
              <span className="mt-0.5 truncate max-w-full text-[10px] text-[#F4F1EA]/80">
                {match.awayCode}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#E8C96A]">
                {activeWinner === 'away' && <Check className="h-3 w-3" />}
                {awayPct}%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Free Prediction Options Panel — Directly Below Every Match Card */}
      <div className="border-t border-white/10 bg-[#0D0D10] p-5 space-y-4">
        {confirmedPrediction ? (
          <div className="space-y-3">
            {successMsg && (
              <div className="flex items-start gap-2.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#E8C96A]">
                <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Prediction Confirmed &amp; Saved</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A39E93]">
                  <Clock className="h-3 w-3" />
                  {formatFirestoreTime(confirmedPrediction.confirmedAt)}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${getResultBadgeClass(
                    confirmedPrediction.result
                  )}`}
                >
                  {confirmedPrediction.result === 'PENDING'
                    ? `${confirmedPrediction.status} · PENDING`
                    : confirmedPrediction.result}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded border border-[#D4AF37]/25 bg-[#151411] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#A39E93]">Match Winner</p>
                <p className="mt-0.5 text-xs font-medium text-[#F4F1EA]">
                  {confirmedPrediction.matchWinner}
                </p>
              </div>
              <div className="rounded border border-[#D4AF37]/25 bg-[#151411] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#A39E93]">
                  {markets.totalLabel}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#F4F1EA]">
                  {confirmedPrediction.totalScorePick}
                </p>
              </div>
              <div className="rounded border border-[#D4AF37]/25 bg-[#151411] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#A39E93]">
                  {markets.overUnderLabel}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#F4F1EA]">
                  {confirmedPrediction.overUnderPick}
                </p>
              </div>
              <div className="rounded border border-[#D4AF37]/25 bg-[#151411] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#A39E93]">
                  {markets.playerLabel}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#F4F1EA]">
                  {confirmedPrediction.playerPick}
                </p>
              </div>
            </div>

            {confirmedPrediction.scoreSummary && (
              <p className="text-xs text-[#E8C96A]/90">
                Settlement note: {confirmedPrediction.scoreSummary}
              </p>
            )}

            <p className="flex items-center gap-1.5 text-[11px] text-[#A39E93]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              Duplicate submissions prevented for this match · Zero virtual points deducted.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#D4AF37]">
                Free Prediction Options · No Points Deducted
              </p>
              <span className="font-mono text-[11px] text-[#A39E93]">
                {selectedCount}/4 Selected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {/* 1. Match Winner (synced with Home/Draw/Away buttons above) */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#A39E93]">1. Match Winner</p>
                <div className={`grid gap-1.5 ${hasDraw ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <button
                    type="button"
                    disabled={!canInteract}
                    onClick={() => selectWinner('home')}
                    className={`rounded border px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      winnerOutcome === 'home'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                        : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                    }`}
                  >
                    {match.homeCode}
                  </button>
                  {hasDraw && (
                    <button
                      type="button"
                      disabled={!canInteract}
                      onClick={() => selectWinner('draw')}
                      className={`rounded border px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                        winnerOutcome === 'draw'
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                          : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                      }`}
                    >
                      Draw
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canInteract}
                    onClick={() => selectWinner('away')}
                    className={`rounded border px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      winnerOutcome === 'away'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                        : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                    }`}
                  >
                    {match.awayCode}
                  </button>
                </div>
                {winnerLabel && (
                  <p className="text-[10px] text-[#E8C96A]/90 truncate">Selected: {winnerLabel}</p>
                )}
              </div>

              {/* 2. Total Runs / Goals / Points / Sets */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#A39E93]">2. {markets.totalLabel}</p>
                <div
                  className={`grid gap-1.5 ${
                    markets.totalOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {markets.totalOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={!canInteract}
                      onClick={() => {
                        setTotalPick(opt);
                        setErrorMsg(null);
                      }}
                      className={`rounded border px-2 py-2 text-[11px] font-medium leading-tight transition-colors cursor-pointer disabled:opacity-50 ${
                        totalPick === opt
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                          : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Over / Under */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#A39E93]">
                  3. {markets.overUnderLabel}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {markets.overUnderOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={!canInteract}
                      onClick={() => {
                        setOverUnderPick(opt);
                        setErrorMsg(null);
                      }}
                      className={`rounded border px-2.5 py-2 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                        overUnderPick === opt
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                          : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Player Performance */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#A39E93]">4. {markets.playerLabel}</p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {markets.playerOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={!canInteract}
                      onClick={() => {
                        setPlayerPick(opt);
                        setErrorMsg(null);
                      }}
                      className={`rounded border px-2.5 py-1.5 text-left text-[11px] font-medium leading-snug transition-colors cursor-pointer disabled:opacity-50 ${
                        playerPick === opt
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8C96A]'
                          : 'border-white/10 bg-[#151519] text-[#F4F1EA]/85 hover:border-[#D4AF37]/45'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  {errorMsg}
                </span>
                {!authUser && onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2.5 py-1 text-[11px] font-medium text-[#E8C96A] hover:bg-[#D4AF37]/25 cursor-pointer"
                  >
                    <LogIn className="h-3 w-3" />
                    Sign In
                  </button>
                )}
              </div>
            )}

            {/* Prominent Confirm Prediction Button */}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-[#A39E93]">
                {authUser
                  ? 'Free confirmation saved to Firebase Firestore · Wallet balance untouched.'
                  : 'Sign in required to save predictions · Free & non-monetary.'}
              </p>

              <button
                type="button"
                disabled={isDisabled || submitting}
                onClick={handleConfirm}
                className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-md px-6 py-2.5 text-xs font-semibold tracking-wide transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[200px]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Prediction...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Prediction
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
