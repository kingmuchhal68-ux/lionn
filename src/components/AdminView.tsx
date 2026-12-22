import type { User } from 'firebase/auth';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  Download,
  Lock,
  LogIn,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatPts } from '../data/initialData';
import {
  adminAdjustUserPoints,
  adminFetchAllTransactions,
  adminFetchAllUsers,
  adminFetchAuditLogs,
  adminFetchUserTransactions,
  adminSetUserRole,
  adminSetUserStatus,
  csvSafe,
  formatFirestoreTime,
  type AuditEventType,
  type AuditLogRecord,
  type BackendUserAccount,
  type PointsTransactionRecord,
} from '../lib/firestoreService';
import type { AdminActivityEvent, EngineSettings, SportMatch } from '../types';

interface AdminViewProps {
  authReady: boolean;
  authUser: User | null;
  isAdmin: boolean;
  matches: SportMatch[];
  feed: AdminActivityEvent[];
  settings: EngineSettings;
  onSignIn: () => void;
  onToggleAutoSim: () => void;
  onSetSpeed: (speed: 1 | 2 | 5) => void;
  onToggleModule: (moduleKey: string) => void;
  onRunSimBatch: () => void;
  onBalanceChanged: (targetUid: string) => void;
}

const MODULES: string[] = [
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
];

const QUICK_AMOUNTS = [1000, 10000, 100000, 1000000, 10000000];

export function AdminView({
  authReady,
  authUser,
  isAdmin,
  matches,
  feed,
  settings,
  onSignIn,
  onToggleAutoSim,
  onSetSpeed,
  onToggleModule,
  onRunSimBatch,
  onBalanceChanged,
}: AdminViewProps) {
  const [tab, setTab] = useState<'users' | 'transactions' | 'audit' | 'monitor'>('users');
  const [users, setUsers] = useState<BackendUserAccount[]>([]);
  const [usersCursor, setUsersCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [usersHasMore, setUsersHasMore] = useState(false);

  const [transactions, setTransactions] = useState<PointsTransactionRecord[]>([]);
  const [txCursor, setTxCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [txHasMore, setTxHasMore] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [auditCursor, setAuditCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [auditHasMore, setAuditHasMore] = useState(false);

  const [selectedUserTx, setSelectedUserTx] = useState<PointsTransactionRecord[]>([]);
  const [selectedUserTxLoading, setSelectedUserTxLoading] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string>('');
  const [adjustType, setAdjustType] = useState<'ADD' | 'DEDUCT'>('ADD');
  const [amountInput, setAmountInput] = useState<string>('10000');
  const [reason, setReason] = useState<string>('');
  const [roleReason, setRoleReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [txFilter, setTxFilter] = useState<'ALL' | 'ADD' | 'DEDUCT'>('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [auditFilter, setAuditFilter] = useState<'ALL' | AuditEventType>('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  const loadSelectedUserTx = async (uid: string) => {
    if (!uid) {
      setSelectedUserTx([]);
      return;
    }
    setSelectedUserTxLoading(true);
    try {
      const rows = await adminFetchUserTransactions(uid);
      setSelectedUserTx(rows);
    } catch {
      setSelectedUserTx([]);
    } finally {
      setSelectedUserTxLoading(false);
    }
  };

  const loadAdminData = async () => {
    if (!authUser || !isAdmin) return;
    setLoadingData(true);
    try {
      const [uPage, tPage, aPage] = await Promise.all([
        adminFetchAllUsers(null, 200),
        adminFetchAllTransactions(null, 200),
        adminFetchAuditLogs(null, 200),
      ]);
      setUsers(uPage.rows);
      setUsersCursor(uPage.lastDoc);
      setUsersHasMore(uPage.hasMore);

      setTransactions(tPage.rows);
      setTxCursor(tPage.lastDoc);
      setTxHasMore(tPage.hasMore);

      setAuditLogs(aPage.rows);
      setAuditCursor(aPage.lastDoc);
      setAuditHasMore(aPage.hasMore);

      const nextUid =
        selectedUid && uPage.rows.some((u) => u.uid === selectedUid)
          ? selectedUid
          : uPage.rows[0]?.uid ?? '';
      setSelectedUid(nextUid);
      if (nextUid) {
        loadSelectedUserTx(nextUid);
      }
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to load admin records.',
      });
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && authUser && isAdmin) {
      loadAdminData();
    }
  }, [authReady, authUser?.uid, isAdmin]);

  useEffect(() => {
    if (authReady && authUser && isAdmin && selectedUid) {
      loadSelectedUserTx(selectedUid);
    }
  }, [selectedUid]);

  const handleLoadMoreUsers = async () => {
    if (!usersCursor || !usersHasMore) return;
    setLoadingMore(true);
    try {
      const next = await adminFetchAllUsers(usersCursor, 200);
      setUsers((prev) => [...prev, ...next.rows]);
      setUsersCursor(next.lastDoc);
      setUsersHasMore(next.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleLoadMoreTransactions = async () => {
    if (!txCursor || !txHasMore) return;
    setLoadingMore(true);
    try {
      const next = await adminFetchAllTransactions(txCursor, 200);
      setTransactions((prev) => [...prev, ...next.rows]);
      setTxCursor(next.lastDoc);
      setTxHasMore(next.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleLoadMoreAudit = async () => {
    if (!auditCursor || !auditHasMore) return;
    setLoadingMore(true);
    try {
      const next = await adminFetchAuditLogs(auditCursor, 200);
      setAuditLogs((prev) => [...prev, ...next.rows]);
      setAuditCursor(next.lastDoc);
      setAuditHasMore(next.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const emailHandle = u.email.split('@')[0]?.toLowerCase() ?? '';
      return (
        u.displayName.toLowerCase().includes(q) ||
        emailHandle.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch]);

  const selectedUser = useMemo(
    () => users.find((u) => u.uid === selectedUid) ?? null,
    [users, selectedUid]
  );

  const parsedAmount = Math.floor(Number(amountInput) || 0);
  const previewBalance = selectedUser
    ? adjustType === 'ADD'
      ? selectedUser.balance + parsedAmount
      : selectedUser.balance - parsedAmount
    : 0;

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((t) => {
      if (txFilter !== 'ALL' && t.type !== txFilter) return false;
      if (!q) return true;
      return (
        t.targetName.toLowerCase().includes(q) ||
        t.targetEmail.toLowerCase().includes(q) ||
        t.reason.toLowerCase().includes(q) ||
        t.adminEmail.toLowerCase().includes(q)
      );
    });
  }, [transactions, txFilter, txSearch]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (auditFilter !== 'ALL' && l.eventType !== auditFilter) return false;
      if (!q) return true;
      return (
        l.actorEmail.toLowerCase().includes(q) ||
        l.targetLabel.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.reason.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditFilter, auditSearch]);

  const totalCirculation = useMemo(
    () => users.reduce((sum, u) => sum + u.balance, 0),
    [users]
  );

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !selectedUser) return;
    setFeedback(null);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount < 1) {
      setFeedback({
        kind: 'err',
        text: 'Enter a positive whole-number demo point amount (no fixed upper limit).',
      });
      return;
    }
    if (reason.trim().length < 3) {
      setFeedback({ kind: 'err', text: 'Enter a clear reason (at least 3 characters).' });
      return;
    }
    if (adjustType === 'DEDUCT' && parsedAmount > selectedUser.balance) {
      setFeedback({
        kind: 'err',
        text: `Cannot deduct ${formatPts(parsedAmount)} pts — account holds ${formatPts(selectedUser.balance)} pts.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAdjustUserPoints({
        adminUser: authUser,
        targetUid: selectedUser.uid,
        action: adjustType,
        amount: parsedAmount,
        reason,
      });
      setFeedback({
        kind: 'ok',
        text: `${adjustType === 'ADD' ? 'Credited' : 'Deducted'} ${formatPts(parsedAmount)} demo pts for ${selectedUser.displayName} (${formatPts(res.previousBalance)} → ${formatPts(res.newBalance)}). Recorded with server timestamp.`,
      });
      setReason('');
      await loadAdminData();
      onBalanceChanged(selectedUser.uid);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Points adjustment failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleToggle = async () => {
    if (!authUser || !selectedUser) return;
    const nextRole = selectedUser.role === 'admin' ? 'user' : 'admin';
    const why = roleReason.trim() || `${nextRole === 'admin' ? 'Granted' : 'Revoked'} admin privileges`;
    setSubmitting(true);
    setFeedback(null);
    try {
      await adminSetUserRole({
        adminUser: authUser,
        target: selectedUser,
        nextRole,
        reason: why,
      });
      setFeedback({
        kind: 'ok',
        text: `Updated ${selectedUser.displayName} role to ${nextRole.toUpperCase()}.`,
      });
      setRoleReason('');
      await loadAdminData();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to update role.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async () => {
    if (!authUser || !selectedUser) return;
    const nextStatus = selectedUser.status === 'active' ? 'suspended' : 'active';
    const why = roleReason.trim() || `Account marked ${nextStatus} by admin`;
    setSubmitting(true);
    setFeedback(null);
    try {
      await adminSetUserStatus({
        adminUser: authUser,
        target: selectedUser,
        nextStatus,
        reason: why,
      });
      setFeedback({
        kind: 'ok',
        text: `Account status for ${selectedUser.displayName} updated to ${nextStatus.toUpperCase()}.`,
      });
      setRoleReason('');
      await loadAdminData();
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const exportCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // RBAC Gates
  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-center text-sm text-[#A39E93]">
        Verifying access permissions...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="border gold-hairline-strong bg-[#121215] p-10 space-y-5">
          <Lock className="mx-auto h-9 w-9 text-[#D4AF37]" />
          <h1 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Admin User Management
          </h1>
          <p className="text-sm leading-relaxed text-[#A39E93]">
            Only authenticated administrators can view registered demo users, add or deduct
            unlimited fictional demo points, and audit transaction history.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="gold-button inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-semibold cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="border border-rose-500/35 bg-[#161113] p-10 space-y-4">
          <Lock className="mx-auto h-9 w-9 text-rose-400" />
          <h1 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Access Restricted
          </h1>
          <p className="text-sm leading-relaxed text-[#A39E93]">
            You are signed in as <strong className="text-[#F4F1EA]">{authUser.email}</strong> with
            role <strong className="font-mono text-[#E8C96A]">USER</strong>. Administrator
            privileges are required to manage virtual points, view other users, or modify balances.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#D4AF37]">
            Verified Admin · No Fixed Points Limit · Fictional Points Only
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
            Admin User Management
          </h1>
          <p className="mt-1 text-sm text-[#A39E93]">
            Search registered demo users, add or deduct unlimited fictional demo points, and audit
            every transaction with server timestamps.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminData}
          className="inline-flex items-center gap-2 rounded-md border gold-hairline-strong bg-[#141418] px-4 py-2 text-xs font-medium text-[#E8C96A] hover:bg-[#1C1C22] cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          Sync Database
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-px border gold-hairline bg-[#D4AF37]/14 lg:grid-cols-4">
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Registered Demo Users</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
            {users.length}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Total Points Balance</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#E8C96A]">
            {formatPts(totalCirculation)}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Transactions Logged</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
            {transactions.length}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-5">
          <p className="text-xs text-[#A39E93]">Admin Audit Logs</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
            {auditLogs.length}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-3">
        {(
          [
            { id: 'users', label: `User Management (${users.length})` },
            { id: 'transactions', label: `All Transactions (${transactions.length})` },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
            { id: 'monitor', label: 'Live Sim & Modules' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-[#D4AF37] text-[#0A0A0B]'
                : 'bg-[#121215] text-[#A39E93] border border-white/10 hover:text-[#F4F1EA]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`border px-4 py-3 text-xs ${
            feedback.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: COMPLETE USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Directory */}
          <section className="border border-white/10 bg-[#121215] lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F4F1EA]">
                  Registered Demo Users
                </h2>
                <p className="text-[11px] text-[#A39E93]">
                  Click any user to adjust points or inspect their complete transaction history
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A39E93]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by username, email, UID..."
                  className="w-full rounded-md border border-white/12 bg-[#0A0A0B] py-1.5 pl-8 pr-3 text-xs text-[#F4F1EA] placeholder-[#A39E93]/70 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                    <th className="px-5 py-3 font-medium">Username / Email</th>
                    <th className="px-3 py-3 font-medium">Role</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 text-right font-medium">Credits / Debits</th>
                    <th className="px-5 py-3 text-right font-medium">Current Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-[#A39E93]">
                        {loadingData ? 'Loading registered users...' : 'No matching users found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const active = u.uid === selectedUid;
                      return (
                        <tr
                          key={u.uid}
                          onClick={() => setSelectedUid(u.uid)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-[#D4AF37]/12' : 'hover:bg-white/[0.025]'
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-[#F4F1EA]">{u.displayName}</p>
                            <p className="text-[11px] text-[#A39E93]">{u.email}</p>
                          </td>
                          <td className="px-3 py-3.5 font-mono text-[#E8C96A]">
                            {u.role.toUpperCase()}
                          </td>
                          <td
                            className={`px-3 py-3.5 font-mono ${
                              u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {u.status.toUpperCase()}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono text-[11px] tabular-nums">
                            <span className="text-emerald-400">+{formatPts(u.totalAdded)}</span>
                            <span className="mx-1 text-[#A39E93]">/</span>
                            <span className="text-rose-400">-{formatPts(u.totalDeducted)}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-[#E8C96A]">
                            {formatPts(u.balance)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {usersHasMore && (
              <div className="border-t border-white/10 p-3 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMoreUsers}
                  className="rounded-md border gold-hairline px-4 py-1.5 text-xs text-[#E8C96A] hover:bg-[#1A1A20] cursor-pointer"
                >
                  {loadingMore ? 'Loading...' : 'Load More Users'}
                </button>
              </div>
            )}
          </section>

          {/* Adjustment + Per-User History + RBAC */}
          <aside className="space-y-5 lg:col-span-5">
            {!selectedUser ? (
              <div className="border border-white/10 bg-[#121215] p-6 text-xs text-[#A39E93]">
                Select a registered user from the table to manage their virtual demo points.
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleAdjustPoints}
                  className="border gold-hairline-strong bg-[#121215] p-5 space-y-4"
                >
                  <div className="border-b border-white/10 pb-3">
                    <p className="text-xs text-[#A39E93]">Managing Virtual Points For</p>
                    <p className="mt-0.5 font-display text-lg font-semibold text-[#F4F1EA]">
                      {selectedUser.displayName}
                    </p>
                    <p className="text-xs text-[#A39E93]">
                      {selectedUser.email} · UID: <span className="font-mono">{selectedUser.uid.slice(0, 12)}…</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAdjustType('ADD')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md border py-2 text-xs font-semibold cursor-pointer ${
                        adjustType === 'ADD'
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/10 bg-[#18181D] text-[#A39E93]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Points
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustType('DEDUCT')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md border py-2 text-xs font-semibold cursor-pointer ${
                        adjustType === 'DEDUCT'
                          ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                          : 'border-white/10 bg-[#18181D] text-[#A39E93]'
                      }`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                      Deduct Points
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="admin-pts-amount" className="text-[#A39E93]">
                        Virtual Points Amount
                      </label>
                      <span className="text-[11px] text-[#D4AF37]">No fixed admin limit</span>
                    </div>
                    <input
                      id="admin-pts-amount"
                      type="number"
                      min={1}
                      step={1}
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-white/12 bg-[#0A0A0B] px-3 py-2 font-mono text-sm tabular-nums text-[#F4F1EA] focus:border-[#D4AF37] focus:outline-none"
                    />
                    <div className="mt-2 grid grid-cols-5 gap-1">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setAmountInput(String(amt))}
                          className="rounded border border-white/10 bg-[#18181D] py-1 font-mono text-[11px] tabular-nums text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer"
                        >
                          {amt >= 1000000 ? `${amt / 1000000}M` : `${amt / 1000}k`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="admin-pts-reason" className="block text-xs text-[#A39E93]">
                      Reason for Adjustment (Required)
                    </label>
                    <textarea
                      id="admin-pts-reason"
                      rows={2}
                      maxLength={240}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g., Welcome demo allocation, tournament reward, balance correction..."
                      className="mt-1.5 w-full rounded-md border border-white/12 bg-[#0A0A0B] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#A39E93]/60 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-white/8 pt-3 text-xs">
                    <span className="text-[#A39E93]">Resulting Balance</span>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        previewBalance < 0 ? 'text-rose-400' : 'text-[#E8C96A]'
                      }`}
                    >
                      {formatPts(selectedUser.balance)} → {formatPts(previewBalance)} pts
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || previewBalance < 0}
                    className="gold-button w-full rounded-md py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-45"
                  >
                    {submitting
                      ? 'Saving Atomic Update...'
                      : `Confirm ${adjustType === 'ADD' ? 'Points Credit' : 'Points Deduction'}`}
                  </button>
                </form>

                {/* Inline Selected User Transaction History */}
                <div className="border border-white/10 bg-[#121215] p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/8 pb-2.5">
                    <h3 className="font-display text-sm font-medium text-[#F4F1EA]">
                      User Ledger ({selectedUserTx.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => loadSelectedUserTx(selectedUser.uid)}
                      className="text-[11px] text-[#E8C96A] hover:underline cursor-pointer"
                    >
                      Refresh
                    </button>
                  </div>
                  {selectedUserTxLoading ? (
                    <p className="text-xs text-[#A39E93]">Loading transactions…</p>
                  ) : selectedUserTx.length === 0 ? (
                    <p className="text-xs text-[#A39E93]">
                      No transactions recorded for {selectedUser.displayName} yet.
                    </p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto divide-y divide-white/6 text-[11px]">
                      {selectedUserTx.map((tx) => (
                        <div key={tx.id} className="py-2.5 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span
                              className={`font-mono font-semibold ${
                                tx.type === 'ADD' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {tx.type === 'ADD' ? '+' : '-'}
                              {formatPts(tx.amount)} pts
                            </span>
                            <span className="font-mono text-[#A39E93]">
                              {formatFirestoreTime(tx.createdAt)}
                            </span>
                          </div>
                          <p className="text-[#F4F1EA]/90">{tx.reason}</p>
                          <p className="font-mono text-[#A39E93]">
                            {formatPts(tx.previousBalance)} → {formatPts(tx.newBalance)} · by {tx.adminEmail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Role & Status RBAC Controls */}
                <div className="border border-white/10 bg-[#121215] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#E8C96A]">
                    <ShieldCheck className="h-4 w-4" />
                    Access Control &amp; Account Status
                  </div>
                  <input
                    type="text"
                    maxLength={240}
                    value={roleReason}
                    onChange={(e) => setRoleReason(e.target.value)}
                    placeholder="Optional audit reason for role/status change..."
                    className="w-full rounded-md border border-white/12 bg-[#0A0A0B] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#A39E93]/60 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={
                        submitting ||
                        (selectedUser.uid === authUser.uid && selectedUser.role === 'admin')
                      }
                      onClick={handleRoleToggle}
                      className="rounded-md border gold-hairline bg-[#18181D] py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4AF37]/50 cursor-pointer disabled:opacity-40"
                    >
                      {selectedUser.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                    </button>
                    <button
                      type="button"
                      disabled={submitting || selectedUser.uid === authUser.uid}
                      onClick={handleStatusToggle}
                      className="rounded-md border border-white/12 bg-[#18181D] py-2 text-xs font-medium text-[#A39E93] hover:text-[#F4F1EA] cursor-pointer disabled:opacity-40"
                    >
                      {selectedUser.status === 'active' ? 'Suspend User' : 'Activate User'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: COMPLETE TRANSACTIONS LEDGER */}
      {tab === 'transactions' && (
        <section className="border border-white/10 bg-[#121215]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <h2 className="font-display text-lg font-medium text-[#F4F1EA]">
              Complete Points Transaction History
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search username, reason, admin..."
                className="w-56 rounded-md border border-white/12 bg-[#0A0A0B] px-3 py-1.5 text-xs text-[#F4F1EA] placeholder-[#A39E93]/70 focus:border-[#D4AF37] focus:outline-none"
              />
              <select
                aria-label="Filter transactions by type"
                value={txFilter}
                onChange={(e) => setTxFilter(e.target.value as 'ALL' | 'ADD' | 'DEDUCT')}
                className="rounded-md border border-white/12 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
              >
                <option value="ALL">All Types</option>
                <option value="ADD">ADD</option>
                <option value="DEDUCT">DEDUCT</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'lion-exchange-transactions.csv',
                    ['Timestamp', 'Username', 'Email', 'Type', 'Amount', 'Previous', 'NewBalance', 'Reason', 'Admin'],
                    filteredTransactions.map((t) => [
                      csvSafe(formatFirestoreTime(t.createdAt)),
                      csvSafe(t.targetName),
                      csvSafe(t.targetEmail),
                      csvSafe(t.type),
                      t.amount,
                      t.previousBalance,
                      t.newBalance,
                      csvSafe(t.reason),
                      csvSafe(t.adminEmail),
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border gold-hairline bg-[#18181D] px-3 py-1.5 text-xs text-[#E8C96A] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Admin</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Balance Shift</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-[#A39E93]">
                      No transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3 font-mono tabular-nums text-[#A39E93]">
                        {formatFirestoreTime(tx.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#F4F1EA]">{tx.targetName}</p>
                        <p className="text-[11px] text-[#A39E93]">{tx.targetEmail}</p>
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
                      <td
                        className={`px-4 py-3 text-right font-mono tabular-nums font-semibold ${
                          tx.type === 'ADD' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.type === 'ADD' ? '+' : '-'}
                        {formatPts(tx.amount)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#E8C96A]">
                        {formatPts(tx.previousBalance)} → {formatPts(tx.newBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {txHasMore && (
            <div className="border-t border-white/10 p-3 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMoreTransactions}
                className="rounded-md border gold-hairline px-4 py-1.5 text-xs text-[#E8C96A] cursor-pointer"
              >
                {loadingMore ? 'Loading...' : 'Load More Transactions'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: IMMUTABLE AUDIT LOGS */}
      {tab === 'audit' && (
        <section className="border border-white/10 bg-[#121215]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <h2 className="font-display text-lg font-medium text-[#F4F1EA]">
              Admin Action Audit Logs
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search actor, target, reason..."
                className="w-56 rounded-md border border-white/12 bg-[#0A0A0B] px-3 py-1.5 text-xs text-[#F4F1EA] placeholder-[#A39E93]/70 focus:border-[#D4AF37] focus:outline-none"
              />
              <select
                aria-label="Filter audit logs by event"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value as 'ALL' | AuditEventType)}
                className="rounded-md border border-white/12 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
              >
                <option value="ALL">All Events</option>
                <option value="POINTS_ADDED">Points Added</option>
                <option value="POINTS_DEDUCTED">Points Deducted</option>
                <option value="ROLE_GRANTED">Role Granted</option>
                <option value="ROLE_REVOKED">Role Revoked</option>
                <option value="ACCOUNT_STATUS_CHANGED">Status Changed</option>
                <option value="MODULE_TOGGLED">Module Toggled</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'lion-exchange-audit-logs.csv',
                    ['Timestamp', 'Event', 'Actor', 'Target', 'Summary', 'Reason', 'Delta'],
                    filteredAuditLogs.map((l) => [
                      csvSafe(formatFirestoreTime(l.createdAt)),
                      csvSafe(l.eventType),
                      csvSafe(l.actorEmail),
                      csvSafe(l.targetLabel),
                      csvSafe(l.summary),
                      csvSafe(l.reason),
                      l.delta,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border gold-hairline bg-[#18181D] px-3 py-1.5 text-xs text-[#E8C96A] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E0E11] text-[#A39E93]">
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Admin Actor</th>
                  <th className="px-4 py-3 font-medium">Target</th>
                  <th className="px-4 py-3 font-medium">Summary</th>
                  <th className="px-5 py-3 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredAuditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[#A39E93]">
                      No audit entries logged yet.
                    </td>
                  </tr>
                ) : (
                  filteredAuditLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3 font-mono tabular-nums text-[#A39E93]">
                        {formatFirestoreTime(l.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#E8C96A]">{l.eventType}</td>
                      <td className="px-4 py-3 text-[#A39E93]">{l.actorEmail}</td>
                      <td className="px-4 py-3 text-[#F4F1EA]">{l.targetLabel}</td>
                      <td className="px-4 py-3 text-[#F4F1EA]/90">{l.summary}</td>
                      <td className="px-5 py-3 text-[#A39E93]">{l.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {auditHasMore && (
            <div className="border-t border-white/10 p-3 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMoreAudit}
                className="rounded-md border gold-hairline px-4 py-1.5 text-xs text-[#E8C96A] cursor-pointer"
              >
                {loadingMore ? 'Loading...' : 'Load More Logs'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: LIVE SIMULATION ENGINE & MODULE TOGGLES */}
      {tab === 'monitor' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#121215] p-5">
            <div>
              <h2 className="font-display text-lg font-medium text-[#F4F1EA]">
                Simulation Engine Controls
              </h2>
              <p className="text-xs text-[#A39E93]">
                {matches.filter((m) => m.status === 'LIVE').length} live sports feeds ·{' '}
                {feed.length} simulated stream events
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-md border border-white/12 bg-[#0A0A0B] p-1">
                {([1, 2, 5] as (1 | 2 | 5)[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onSetSpeed(spd)}
                    className={`rounded px-2.5 py-1 font-mono text-xs cursor-pointer ${
                      settings.simSpeed === spd
                        ? 'bg-[#D4AF37] font-semibold text-[#0A0A0B]'
                        : 'text-[#A39E93]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onRunSimBatch}
                className="rounded-md border gold-hairline bg-[#18181D] px-3.5 py-2 text-xs text-[#E8C96A] cursor-pointer"
              >
                Simulate +15 Events
              </button>
              <button
                type="button"
                onClick={onToggleAutoSim}
                className="gold-button inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {settings.autoSimRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause Engine
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Start Engine
                  </>
                )}
              </button>
            </div>
          </div>

          <section className="border border-white/10 bg-[#121215] p-6">
            <h3 className="font-display text-base font-medium text-[#F4F1EA] border-b border-white/8 pb-3">
              Module Availability Controls (Persisted to Backend)
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {MODULES.map((mod) => {
                const paused = Boolean(settings.disabledModules[mod]);
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => onToggleModule(mod)}
                    className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-xs cursor-pointer ${
                      paused
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                        : 'border-white/10 bg-[#17171C] text-[#F4F1EA] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    <span className="truncate">{mod}</span>
                    <span className={`font-mono text-[10px] ${paused ? 'text-amber-300' : 'text-emerald-400'}`}>
                      {paused ? 'Off' : 'On'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
