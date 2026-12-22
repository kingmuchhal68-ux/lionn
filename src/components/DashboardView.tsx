import type { User } from 'firebase/auth';
import { Download, Lock, LogIn, LogOut, RefreshCw, Search, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatPts } from '../data/initialData';
import {
  csvSafe,
  formatFirestoreTime,
  type BackendUserAccount,
  type ConfirmedPredictionRecord,
  type PointsTransactionRecord,
} from '../lib/firestoreService';
import type { GameHistoryEntry, HistoryCategory, RecordStatus } from '../types';
import { ProfileView } from './ProfileView';

export type DashboardTab = 'ledger' | 'predictions' | 'profile' | 'exhibition';

interface DashboardViewProps {
  authReady: boolean;
  authUser: User | null;
  account: BackendUserAccount | null;
  isAdmin: boolean;
  transactions: PointsTransactionRecord[];
  txLoading: boolean;
  confirmedPredictions: ConfirmedPredictionRecord[];
  predictionsLoading: boolean;
  exhibitionHistory: GameHistoryEntry[];
  initialTab?: DashboardTab;
  onSignIn: () => void;
  onSignOut: () => void;
  onAccountUpdated: (next: BackendUserAccount) => void;
  onRefreshTransactions: () => void;
  onRefreshPredictions: () => void;
  onClearExhibitionHistory: () => void;
  onGoAdmin: () => void;
}

const STATUS_STYLE: Record<RecordStatus, string> = {
  WON: 'text-emerald-400',
  LOST: 'text-rose-400',
  PUSH: 'text-amber-300',
  PENDING: 'text-[#E8C96A]',
  BONUS: 'text-sky-400',
};

const PRED_RESULT_STYLE: Record<ConfirmedPredictionRecord['result'], string> = {
  WON: 'text-emerald-400',
  PARTIAL: 'text-amber-300',
  MISSED: 'text-rose-400',
  PENDING: 'text-[#E8C96A]',
};

export function DashboardView({
  authReady,
  authUser,
  account,
  isAdmin,
  transactions,
  txLoading,
  confirmedPredictions,
  predictionsLoading,
  exhibitionHistory,
  initialTab = 'ledger',
  onSignIn,
  onSignOut,
  onAccountUpdated,
  onRefreshTransactions,
  onRefreshPredictions,
  onClearExhibitionHistory,
  onGoAdmin,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<HistoryCategory | 'All'>('All');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!q) return true;
      return (
        tx.reason.toLowerCase().includes(q) ||
        tx.type.toLowerCase().includes(q) ||
        tx.adminEmail.toLowerCase().includes(q)
      );
    });
  }, [transactions, search]);

  const filteredPredictions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return confirmedPredictions.filter((p) => {
      if (!q) return true;
      return (
        p.matchTitle.toLowerCase().includes(q) ||
        p.sport.toLowerCase().includes(q) ||
        p.league.toLowerCase().includes(q) ||
        p.matchWinner.toLowerCase().includes(q) ||
        p.totalScorePick.toLowerCase().includes(q) ||
        p.overUnderPick.toLowerCase().includes(q) ||
        p.playerPick.toLowerCase().includes(q)
      );
    });
  }, [confirmedPredictions, search]);

  const filteredArcade = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exhibitionHistory.filter((h) => {
      if (catFilter !== 'All' && h.category !== catFilter) return false;
      if (!q) return true;
      return (
        h.gameTitle.toLowerCase().includes(q) ||
        h.detail.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q)
      );
    });
  }, [exhibitionHistory, catFilter, search]);

  const exportTransactionsCsv = () => {
    const header = [
      'Timestamp',
      'Type',
      'Amount',
      'PreviousBalance',
      'NewBalance',
      'Reason',
      'AdminEmail',
    ];
    const rows = filteredTx.map((t) => [
      csvSafe(formatFirestoreTime(t.createdAt)),
      csvSafe(t.type),
      t.amount,
      t.previousBalance,
      t.newBalance,
      csvSafe(t.reason),
      csvSafe(t.adminEmail),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lion-exchange-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPredictionsCsv = () => {
    const header = [
      'ConfirmedAt',
      'MatchId',
      'Sport',
      'League',
      'MatchTitle',
      'MatchWinner',
      'TotalPick',
      'OverUnderPick',
      'PlayerPick',
      'Status',
      'Result',
      'ScoreSummary',
    ];
    const rows = filteredPredictions.map((p) => [
      csvSafe(formatFirestoreTime(p.confirmedAt)),
      csvSafe(p.matchId),
      csvSafe(p.sport),
      csvSafe(p.league),
      csvSafe(p.matchTitle),
      csvSafe(p.matchWinner),
      csvSafe(p.totalScorePick),
      csvSafe(p.overUnderPick),
      csvSafe(p.playerPick),
      csvSafe(p.status),
      csvSafe(p.result),
      csvSafe(p.scoreSummary),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lion-exchange-predictions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-center text-sm text-[#A39E93]">
        Loading account state...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="border gold-hairline-strong bg-[#121215] p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-center gap-1 rounded-md bg-[#0A0A0B] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 rounded py-2 text-xs font-medium cursor-pointer ${
                authMode === 'login' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#A39E93]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 rounded py-2 text-xs font-medium cursor-pointer ${
                authMode === 'register' ? 'bg-[#D4AF37] text-[#0A0A0B]' : 'text-[#A39E93]'
              }`}
            >
              Register Account
            </button>
          </div>

          <div className="text-center space-y-2.5">
            {authMode === 'login' ? (
              <LogIn className="mx-auto h-8 w-8 text-[#D4AF37]" />
            ) : (
              <UserPlus className="mx-auto h-8 w-8 text-[#D4AF37]" />
            )}
            <h1 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              {authMode === 'login' ? 'Member Sign In' : 'Create Demo Account'}
            </h1>
            <p className="text-sm leading-relaxed text-[#A39E93]">
              {authMode === 'login'
                ? 'Sign in with your verified Google account to access your profile, backend virtual points balance, predictions, and transaction history.'
                : 'Register securely with Google. New accounts begin with the Member role and 0 fictional demo points until credited by an authorized administrator.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            className="gold-button flex w-full items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold cursor-pointer"
          >
            {authMode === 'login' ? (
              <>
                <LogIn className="h-4 w-4" />
                Log In with Google
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Register with Google
              </>
            )}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-[#A39E93]/80">
            Admin-controlled virtual points wallet only · No cash deposits, no withdrawals, no
            payment gateway, and no cash prizes. All official transactions are saved in Firebase
            Firestore with server timestamps and audit logs.
          </p>
        </div>
      </div>
    );
  }

  const handleRefresh = () => {
    onRefreshTransactions();
    onRefreshPredictions();
  };

  const pendingPredCount = confirmedPredictions.filter((p) => p.result === 'PENDING').length;
  const wonPredCount = confirmedPredictions.filter((p) => p.result === 'WON').length;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#D4AF37]">
            Verified Account · {isAdmin ? 'Administrator' : 'Member'}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
            {account?.displayName || authUser.displayName || 'User Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-[#A39E93]">
            {authUser.email} · Persistent backend profile &amp; read-only virtual points balance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#121215] px-4 py-2 text-xs text-[#F4F1EA] hover:border-[#D4AF37]/50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${txLoading || predictionsLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onGoAdmin}
              className="gold-button rounded-md px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#121215] px-3.5 py-2 text-xs text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out
          </button>
        </div>
      </div>

      {/* Read-Only Notice */}
      <div className="flex items-start gap-3 border gold-hairline bg-[#16140F] px-5 py-3.5 text-xs text-[#E8C96A]/90">
        <Lock className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
        <p>
          Your official virtual points balance is stored in the backend database and cannot be
          modified by your account. Only authorized administrators can add or deduct fictional demo
          points.
        </p>
      </div>

      {/* KPI Strip — Authoritative Firestore Wallet Only */}
      <div className="grid grid-cols-2 gap-px border gold-hairline bg-[#D4AF37]/14 lg:grid-cols-4">
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Official Balance</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#E8C96A]">
            {formatPts(account?.balance ?? 0)}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Total Admin Credits</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
            +{formatPts(account?.totalAdded ?? 0)}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Total Admin Deductions</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-400">
            -{formatPts(account?.totalDeducted ?? 0)}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Role / Status</p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-[#F4F1EA]">
            {(account?.role ?? 'user').toUpperCase()} · {(account?.status ?? 'active').toUpperCase()}
          </p>
        </div>
      </div>

      {/* Main Workspace Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('ledger')}
          className={`rounded-md px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
            activeTab === 'ledger'
              ? 'bg-[#D4AF37] text-[#0A0A0B]'
              : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
          }`}
        >
          Transaction History ({transactions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('predictions')}
          className={`rounded-md px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
            activeTab === 'predictions'
              ? 'bg-[#D4AF37] text-[#0A0A0B]'
              : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
          }`}
        >
          My Predictions ({confirmedPredictions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`rounded-md px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-[#D4AF37] text-[#0A0A0B]'
              : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
          }`}
        >
          Account Profile
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('exhibition')}
          className={`rounded-md px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
            activeTab === 'exhibition'
              ? 'bg-[#D4AF37] text-[#0A0A0B]'
              : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
          }`}
        >
          Exhibition Log ({exhibitionHistory.length})
        </button>
      </div>

      {activeTab === 'profile' && account ? (
        <ProfileView
          authUser={authUser}
          account={account}
          isAdmin={isAdmin}
          onAccountUpdated={onAccountUpdated}
          onSignOut={onSignOut}
          onGoAdmin={onGoAdmin}
        />
      ) : (
        <section className="border border-white/10 bg-[#121215]">
          <div className="flex flex-col gap-4 border-b border-white/10 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-lg font-medium text-[#F4F1EA]">
                {activeTab === 'ledger'
                  ? 'Official Points Transaction History'
                  : activeTab === 'predictions'
                  ? 'My Confirmed Predictions'
                  : 'Session Exhibition Log'}
              </h2>
              {activeTab === 'predictions' && (
                <p className="mt-0.5 text-[11px] text-[#A39E93]">
                  Saved in Firebase Firestore · {pendingPredCount} Pending · {wonPredCount} Won ·
                  Free &amp; non-monetary (zero points deducted)
                </p>
              )}
              {activeTab === 'exhibition' && (
                <p className="mt-0.5 text-[11px] text-[#A39E93]">
                  Free simulation plays only — zero impact on your admin-controlled wallet balance
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A39E93]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    activeTab === 'ledger'
                      ? 'Search reason or admin...'
                      : activeTab === 'predictions'
                      ? 'Search match, team, or pick...'
                      : 'Search games...'
                  }
                  className="w-48 rounded-md border border-white/12 bg-[#0A0A0B] py-1.5 pl-8 pr-2.5 text-xs text-[#F4F1EA] placeholder-[#A39E93]/70 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {activeTab === 'ledger' ? (
                <button
                  type="button"
                  onClick={exportTransactionsCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border gold-hairline bg-[#18181D] px-3 py-1.5 text-xs text-[#E8C96A] hover:bg-[#222229] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              ) : activeTab === 'predictions' ? (
                <button
                  type="button"
                  onClick={exportPredictionsCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border gold-hairline bg-[#18181D] px-3 py-1.5 text-xs text-[#E8C96A] hover:bg-[#222229] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              ) : (
                <>
                  <select
                    aria-label="Filter exhibition history by category"
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value as HistoryCategory | 'All')}
                    className="rounded-md border border-white/12 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-[#F4F1EA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {[
                      'All',
                      'Cricket',
                      'Football',
                      'Basketball',
                      'Tennis',
                      'Badminton',
                      'Hockey',
                      'Virtual Sports',
                      'Slots',
                      'Roulette',
                      'Cards',
                      'Ludo',
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={onClearExhibitionHistory}
                    className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-[#A39E93] hover:text-rose-400 cursor-pointer"
                  >
                    Clear Session
                  </button>
                </>
              )}
            </div>
          </div>

          {activeTab === 'ledger' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                    <th className="px-5 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Issued By</th>
                    <th className="px-4 py-3 text-right font-medium">Previous</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-5 py-3 text-right font-medium">New Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {txLoading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                        Loading backend transaction ledger...
                      </td>
                    </tr>
                  ) : filteredTx.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                        No admin point adjustments recorded for your account yet.
                      </td>
                    </tr>
                  ) : (
                    filteredTx.map((tx) => (
                      <tr key={tx.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3 font-mono tabular-nums text-[#A39E93]">
                          {formatFirestoreTime(tx.createdAt)}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono font-semibold ${
                            tx.type === 'ADD' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.type}
                        </td>
                        <td className="px-4 py-3 text-[#F4F1EA]">{tx.reason}</td>
                        <td className="px-4 py-3 text-[#A39E93]">{tx.adminEmail}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#A39E93]">
                          {formatPts(tx.previousBalance)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono tabular-nums font-semibold ${
                            tx.type === 'ADD' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.type === 'ADD' ? '+' : '-'}
                          {formatPts(tx.amount)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums text-[#E8C96A] font-semibold">
                          {formatPts(tx.newBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'predictions' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                    <th className="px-5 py-3 font-medium">Confirmed At</th>
                    <th className="px-4 py-3 font-medium">Match</th>
                    <th className="px-4 py-3 font-medium">Winner</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Over / Under</th>
                    <th className="px-4 py-3 font-medium">Player Performance</th>
                    <th className="px-5 py-3 text-right font-medium">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {predictionsLoading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                        Loading confirmed predictions...
                      </td>
                    </tr>
                  ) : filteredPredictions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                        No confirmed predictions found. Open Sports &amp; Live Scores to confirm
                        your first free prediction.
                      </td>
                    </tr>
                  ) : (
                    filteredPredictions.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3 font-mono tabular-nums text-[#A39E93] whitespace-nowrap">
                          {formatFirestoreTime(p.confirmedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#F4F1EA]">{p.matchTitle}</p>
                          <p className="text-[11px] text-[#A39E93]">
                            {p.sport} · {p.league}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#E8C96A]">{p.matchWinner}</td>
                        <td className="px-4 py-3 text-[#F4F1EA]">{p.totalScorePick}</td>
                        <td className="px-4 py-3 text-[#F4F1EA]">{p.overUnderPick}</td>
                        <td className="px-4 py-3 text-[#F4F1EA]">{p.playerPick}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <span
                            className={`font-mono font-semibold ${PRED_RESULT_STYLE[p.result]}`}
                          >
                            {p.result === 'PENDING' ? `${p.status} · PENDING` : p.result}
                          </span>
                          {p.scoreSummary && (
                            <p className="mt-0.5 text-[10px] text-[#A39E93]">{p.scoreSummary}</p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                    <th className="px-5 py-3 font-medium">Time</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Game</th>
                    <th className="px-4 py-3 font-medium">Detail</th>
                    <th className="px-4 py-3 text-right font-medium">Stake</th>
                    <th className="px-4 py-3 text-right font-medium">Payout</th>
                    <th className="px-5 py-3 text-right font-medium">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {filteredArcade.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                        No exhibition rounds played in this session yet.
                      </td>
                    </tr>
                  ) : (
                    filteredArcade.map((h) => (
                      <tr key={h.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3 font-mono tabular-nums text-[#A39E93]">
                          {h.timestamp}
                        </td>
                        <td className="px-4 py-3 text-[#F4F1EA]">{h.category}</td>
                        <td className="px-4 py-3 font-medium text-[#F4F1EA]">{h.gameTitle}</td>
                        <td className="px-4 py-3 text-[#A39E93]">{h.detail}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#A39E93]">
                          {formatPts(h.stake)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F4F1EA]">
                          {h.payout > 0 ? formatPts(h.payout) : '—'}
                        </td>
                        <td
                          className={`px-5 py-3 text-right font-mono font-semibold ${STATUS_STYLE[h.status]}`}
                        >
                          {h.status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
