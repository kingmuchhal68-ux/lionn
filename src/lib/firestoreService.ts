import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';

export type AccountRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export interface BackendUserAccount {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: AccountRole;
  balance: number;
  totalAdded: number;
  totalDeducted: number;
  status: AccountStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PointsTransactionRecord {
  id: string;
  targetUid: string;
  targetName: string;
  targetEmail: string;
  adminUid: string;
  adminEmail: string;
  type: 'ADD' | 'DEDUCT';
  amount: number;
  previousBalance: number;
  newBalance: number;
  reason: string;
  createdAt: Timestamp | null;
}

export type AuditEventType =
  | 'POINTS_ADDED'
  | 'POINTS_DEDUCTED'
  | 'ROLE_GRANTED'
  | 'ROLE_REVOKED'
  | 'ACCOUNT_STATUS_CHANGED'
  | 'MODULE_TOGGLED';

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  eventType: AuditEventType;
  targetUid: string;
  targetLabel: string;
  summary: string;
  reason: string;
  delta: number;
  createdAt: Timestamp | null;
}

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

function clampStr(val: string | null | undefined, fallback: string, minLen: number, maxLen: number): string {
  const cleaned = (val ?? '').trim() || fallback;
  const sliced = cleaned.slice(0, maxLen);
  return sliced.length >= minLen ? sliced : fallback.slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const rnd = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rnd}`;
}

export function formatFirestoreTime(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '—';
  }
}

/** Escape leading spreadsheet formula characters to prevent CSV formula injection */
export function csvSafe(value: string | number): string {
  const s = String(value);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Verify admin privileges exclusively against server-side Firestore security rules.
 * No admin email or secret is hardcoded in frontend logic.
 */
export async function checkIsVerifiedAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  try {
    const marker = await getDoc(doc(db, 'admins', user.uid));
    if (marker.exists()) return true;
  } catch {
    // Continue to rule check below
  }
  try {
    // /auditLogs list is restricted strictly to isAdmin() in firestore.rules
    await getDocs(query(collection(db, 'auditLogs'), limit(1)));
    return true;
  } catch {
    return false;
  }
}

/** Load or initialize a user's backend profile with strictly 0 balance and 'user' role (unless bootstrapped admin) */
export async function ensureUserAccount(user: User): Promise<{
  account: BackendUserAccount;
  isAdmin: boolean;
}> {
  const isAdmin = await checkIsVerifiedAdmin(user);
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as BackendUserAccount;
      return { account: data, isAdmin };
    }

    const displayName = clampStr(user.displayName, user.email?.split('@')[0] || 'Member', 1, 80);
    const email = clampStr(user.email, 'member@example.com', 3, 120);
    const photoURL = (user.photoURL ?? '').slice(0, 500);
    const initialRole: AccountRole = isAdmin ? 'admin' : 'user';

    await setDoc(userRef, {
      uid: user.uid,
      displayName,
      email,
      photoURL,
      role: initialRole,
      balance: 0,
      totalAdded: 0,
      totalDeducted: 0,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(userRef);
    return {
      account: createdSnap.data() as BackendUserAccount,
      isAdmin,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Owner-safe profile update: strictly modifies ONLY displayName, photoURL, and updatedAt.
 * Cannot touch balance, totalAdded, totalDeducted, role, or status (enforced by firestore.rules).
 */
export async function updateUserProfile(params: {
  uid: string;
  displayName: string;
  photoURL: string;
}): Promise<BackendUserAccount> {
  const { uid, displayName, photoURL } = params;
  const cleanName = displayName.trim().slice(0, 80);
  if (cleanName.length < 2) {
    throw new Error('Username / display name must be at least 2 characters.');
  }
  const cleanPhoto = photoURL.trim().slice(0, 500);
  if (cleanPhoto && !cleanPhoto.startsWith('https://')) {
    throw new Error('Avatar URL must start with https:// or be left blank.');
  }

  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      displayName: cleanName,
      photoURL: cleanPhoto,
      updatedAt: serverTimestamp(),
    });
    const updatedSnap = await getDoc(userRef);
    return updatedSnap.data() as BackendUserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/** Fetch user's own transaction history (read-only) */
export async function fetchUserTransactions(uid: string): Promise<PointsTransactionRecord[]> {
  const path = 'transactions';
  try {
    const q = query(
      collection(db, path),
      where('targetUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PointsTransactionRecord, 'id'>),
    }));
  } catch (error) {
    // Fallback without composite index if needed while keeping security predicate intact
    try {
      const qSimple = query(
        collection(db, path),
        where('targetUid', '==', uid),
        limit(50)
      );
      const snap = await getDocs(qSimple);
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PointsTransactionRecord, 'id'>),
      }));
      return rows.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

/** Admin only: fetch registered demo user accounts with deterministic pagination */
export async function adminFetchAllUsers(
  cursorDoc?: QueryDocumentSnapshot | null,
  pageSize = 200
): Promise<{ rows: BackendUserAccount[]; lastDoc: QueryDocumentSnapshot | null; hasMore: boolean }> {
  const path = 'users';
  try {
    const q = cursorDoc
      ? query(collection(db, path), orderBy(documentId()), startAfter(cursorDoc), limit(pageSize))
      : query(collection(db, path), orderBy(documentId()), limit(pageSize));
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => d.data() as BackendUserAccount)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
    return {
      rows,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Admin only: fetch complete transaction history for a specific user */
export async function adminFetchUserTransactions(targetUid: string): Promise<PointsTransactionRecord[]> {
  const path = 'transactions';
  try {
    const q = query(
      collection(db, path),
      where('targetUid', '==', targetUid),
      limit(250)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PointsTransactionRecord, 'id'>),
    }));
    return rows.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Admin only: fetch platform-wide immutable transactions with pagination */
export async function adminFetchAllTransactions(
  cursorDoc?: QueryDocumentSnapshot | null,
  pageSize = 200
): Promise<{ rows: PointsTransactionRecord[]; lastDoc: QueryDocumentSnapshot | null; hasMore: boolean }> {
  const path = 'transactions';
  try {
    const q = cursorDoc
      ? query(collection(db, path), orderBy(documentId()), startAfter(cursorDoc), limit(pageSize))
      : query(collection(db, path), orderBy(documentId()), limit(pageSize));
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PointsTransactionRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    return {
      rows,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Admin only: fetch immutable audit logs with pagination */
export async function adminFetchAuditLogs(
  cursorDoc?: QueryDocumentSnapshot | null,
  pageSize = 200
): Promise<{ rows: AuditLogRecord[]; lastDoc: QueryDocumentSnapshot | null; hasMore: boolean }> {
  const path = 'auditLogs';
  try {
    const q = cursorDoc
      ? query(collection(db, path), orderBy(documentId()), startAfter(cursorDoc), limit(pageSize))
      : query(collection(db, path), orderBy(documentId()), limit(pageSize));
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuditLogRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    return {
      rows,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin only: atomically add or deduct fictional demo points from a user account,
 * append an immutable transaction receipt, and append an immutable audit log entry.
 */
export async function adminAdjustUserPoints(params: {
  adminUser: User;
  targetUid: string;
  action: 'ADD' | 'DEDUCT';
  amount: number;
  reason: string;
}): Promise<{ previousBalance: number; newBalance: number; txId: string }> {
  const { adminUser, targetUid, action, amount, reason } = params;

  if (!VALID_ID_RE.test(targetUid)) {
    throw new Error('Invalid target user ID.');
  }
  const cleanAmount = Math.floor(Number(amount));
  if (!Number.isSafeInteger(cleanAmount) || cleanAmount < 1) {
    throw new Error('Amount must be a positive whole number of demo points.');
  }
  const cleanReason = reason.trim().slice(0, 240);
  if (cleanReason.length < 3) {
    throw new Error('Please provide a reason for this adjustment (at least 3 characters).');
  }
  const adminEmail = clampStr(adminUser.email, '', 3, 120);
  const userRef = doc(db, 'users', targetUid);
  const txId = makeDocId('tx');
  const logId = makeDocId('audit');
  const txRef = doc(db, 'transactions', txId);
  const logRef = doc(db, 'auditLogs', logId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) {
        throw new Error('Target user account does not exist in Firestore.');
      }
      const userData = snap.data() as BackendUserAccount;
      const previousBalance = userData.balance;
      const newBalance =
        action === 'ADD' ? previousBalance + cleanAmount : previousBalance - cleanAmount;

      if (newBalance < 0) {
        throw new Error(
          `Cannot deduct ${cleanAmount.toLocaleString()} pts — user only has ${previousBalance.toLocaleString()} pts.`
        );
      }
      if (!Number.isSafeInteger(newBalance)) {
        throw new Error('Resulting integer exceeds safe numeric precision.');
      }

      if (action === 'ADD') {
        tx.update(userRef, {
          balance: newBalance,
          totalAdded: userData.totalAdded + cleanAmount,
          lastTxId: txId,
          lastAuditId: logId,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(userRef, {
          balance: newBalance,
          totalDeducted: userData.totalDeducted + cleanAmount,
          lastTxId: txId,
          lastAuditId: logId,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(txRef, {
        targetUid: userData.uid,
        targetName: clampStr(userData.displayName, 'Member', 1, 80),
        targetEmail: clampStr(userData.email, 'member@example.com', 3, 120),
        adminUid: adminUser.uid,
        adminEmail,
        type: action,
        amount: cleanAmount,
        previousBalance,
        newBalance,
        reason: cleanReason,
        createdAt: serverTimestamp(),
      });

      tx.set(logRef, {
        actorUid: adminUser.uid,
        actorEmail: adminEmail,
        eventType: action === 'ADD' ? 'POINTS_ADDED' : 'POINTS_DEDUCTED',
        targetUid: userData.uid,
        targetLabel: clampStr(`${userData.displayName} (${userData.email})`, 'Member', 1, 120),
        summary: `${action === 'ADD' ? 'Credited' : 'Deducted'} ${cleanAmount.toLocaleString()} demo pts (${previousBalance.toLocaleString()} → ${newBalance.toLocaleString()})`,
        reason: cleanReason,
        delta: action === 'ADD' ? cleanAmount : -cleanAmount,
        createdAt: serverTimestamp(),
      });

      return { previousBalance, newBalance, txId };
    });
  } catch (error) {
    if (error instanceof Error && (
      error.message.includes('Cannot deduct') ||
      error.message.includes('exceeds') ||
      error.message.includes('does not exist')
    )) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${targetUid}`);
  }
}

/** Admin only: grant or revoke admin RBAC role on another account */
export async function adminSetUserRole(params: {
  adminUser: User;
  target: BackendUserAccount;
  nextRole: AccountRole;
  reason: string;
}): Promise<void> {
  const { adminUser, target, nextRole, reason } = params;
  const cleanReason = reason.trim().slice(0, 240);
  if (cleanReason.length < 3) {
    throw new Error('Provide a reason for changing this user role.');
  }
  if (target.uid === adminUser.uid && nextRole !== 'admin') {
    throw new Error('You cannot revoke your own administrator role.');
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', target.uid);
  const adminRef = doc(db, 'admins', target.uid);
  const logRef = doc(db, 'auditLogs', makeDocId('audit'));

  batch.update(userRef, {
    role: nextRole,
    updatedAt: serverTimestamp(),
  });

  if (nextRole === 'admin') {
    batch.set(adminRef, {
      uid: target.uid,
      email: clampStr(target.email, 'member@example.com', 3, 120),
      grantedBy: adminUser.uid,
      grantedAt: serverTimestamp(),
    });
  } else {
    batch.delete(adminRef);
  }

  batch.set(logRef, {
    actorUid: adminUser.uid,
    actorEmail: clampStr(adminUser.email, '', 3, 120),
    eventType: nextRole === 'admin' ? 'ROLE_GRANTED' : 'ROLE_REVOKED',
    targetUid: target.uid,
    targetLabel: clampStr(`${target.displayName} (${target.email})`, 'Member', 1, 120),
    summary: `Role updated from ${target.role} to ${nextRole}`,
    reason: cleanReason,
    delta: 0,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${target.uid}`);
  }
}

/** Admin only: suspend or reactivate a user account */
export async function adminSetUserStatus(params: {
  adminUser: User;
  target: BackendUserAccount;
  nextStatus: AccountStatus;
  reason: string;
}): Promise<void> {
  const { adminUser, target, nextStatus, reason } = params;
  const cleanReason = reason.trim().slice(0, 240);
  if (cleanReason.length < 3) {
    throw new Error('Provide a reason for changing account status.');
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', target.uid), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'auditLogs', makeDocId('audit')), {
    actorUid: adminUser.uid,
    actorEmail: clampStr(adminUser.email, '', 3, 120),
    eventType: 'ACCOUNT_STATUS_CHANGED',
    targetUid: target.uid,
    targetLabel: clampStr(`${target.displayName} (${target.email})`, 'Member', 1, 120),
    summary: `Account status changed from ${target.status} to ${nextStatus}`,
    reason: cleanReason,
    delta: 0,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${target.uid}`);
  }
}

/** Fetch shared admin module config if signed in */
export async function fetchSystemConfig(): Promise<Record<string, boolean> | null> {
  const path = 'systemConfig/global';
  try {
    const snap = await getDoc(doc(db, 'systemConfig', 'global'));
    if (!snap.exists()) return null;
    return (snap.data()?.disabledModules as Record<string, boolean>) ?? null;
  } catch {
    return null;
  }
}

/** Admin only: persist module availability toggle + audit log */
export async function adminSaveModuleConfig(params: {
  adminUser: User;
  disabledModules: Record<string, boolean>;
  toggledModule: string;
  isNowPaused: boolean;
}): Promise<void> {
  const { adminUser, disabledModules, toggledModule, isNowPaused } = params;
  const batch = writeBatch(db);
  batch.set(doc(db, 'systemConfig', 'global'), {
    disabledModules,
    updatedBy: adminUser.uid,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'auditLogs', makeDocId('audit')), {
    actorUid: adminUser.uid,
    actorEmail: clampStr(adminUser.email, '', 3, 120),
    eventType: 'MODULE_TOGGLED',
    targetUid: toggledModule.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 60),
    targetLabel: clampStr(toggledModule, 'Module', 1, 120),
    summary: `${toggledModule} set to ${isNowPaused ? 'Paused' : 'Active'}`,
    reason: `Admin toggled ${toggledModule} module availability`,
    delta: 0,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'systemConfig/global');
  }
}

export type PredictionStatus = 'CONFIRMED' | 'SETTLED';
export type PredictionResult = 'PENDING' | 'WON' | 'PARTIAL' | 'MISSED';

export interface ConfirmedPredictionRecord {
  id: string;
  uid: string;
  userName: string;
  matchId: string;
  matchTitle: string;
  sport: string;
  league: string;
  matchWinner: string;
  matchWinnerCode: string;
  matchWinnerOutcome: 'home' | 'draw' | 'away';
  totalScorePick: string;
  overUnderPick: string;
  playerPick: string;
  status: PredictionStatus;
  result: PredictionResult;
  scoreSummary: string;
  confirmedAt: Timestamp | null;
}

/**
 * Confirm and save a user's free, non-monetary sports prediction in Firebase Firestore.
 * Uses deterministic document ID `pred_{uid}_{matchId}` so duplicates are blocked both client- and server-side.
 * Never touches virtual points wallet balances.
 */
export async function confirmMatchPrediction(params: {
  user: User;
  displayName: string;
  matchId: string;
  matchTitle: string;
  sport: string;
  league: string;
  matchWinner: string;
  matchWinnerCode: string;
  matchWinnerOutcome: 'home' | 'draw' | 'away';
  totalScorePick: string;
  overUnderPick: string;
  playerPick: string;
}): Promise<ConfirmedPredictionRecord> {
  const { user } = params;
  if (!user.emailVerified) {
    throw new Error('Please sign in with a verified Google account to confirm predictions.');
  }
  if (!VALID_ID_RE.test(params.matchId) || params.matchId.length > 64) {
    throw new Error('Invalid match identifier.');
  }

  const predId = `pred_${user.uid}_${params.matchId}`;
  const predRef = doc(db, 'predictions', predId);
  const path = `predictions/${predId}`;

  const payload = {
    uid: user.uid,
    userName: clampStr(params.displayName, user.email?.split('@')[0] || 'Member', 1, 80),
    matchId: params.matchId,
    matchTitle: clampStr(params.matchTitle, 'Match', 3, 160),
    sport: clampStr(params.sport, 'Sport', 2, 40),
    league: clampStr(params.league, 'League', 2, 80),
    matchWinner: clampStr(params.matchWinner, 'Winner', 1, 80),
    matchWinnerCode: clampStr(params.matchWinnerCode, 'WIN', 1, 12),
    matchWinnerOutcome: params.matchWinnerOutcome,
    totalScorePick: clampStr(params.totalScorePick, '', 1, 80),
    overUnderPick: clampStr(params.overUnderPick, '', 1, 80),
    playerPick: clampStr(params.playerPick, '', 1, 120),
    status: 'CONFIRMED' as const,
    result: 'PENDING' as const,
    scoreSummary: '',
    confirmedAt: serverTimestamp(),
  };

  try {
    const saved = await runTransaction(db, async (tx) => {
      const existing = await tx.get(predRef);
      if (existing.exists()) {
        throw new Error('You have already confirmed a prediction for this match.');
      }
      tx.set(predRef, payload);
      return true;
    });
    if (!saved) {
      throw new Error('Prediction confirmation could not be saved.');
    }
    const snap = await getDoc(predRef);
    return {
      id: snap.id,
      ...(snap.data() as Omit<ConfirmedPredictionRecord, 'id'>),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already confirmed')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/** Fetch signed-in user's confirmed predictions from Firestore (read-only) */
export async function fetchUserPredictions(uid: string): Promise<ConfirmedPredictionRecord[]> {
  const path = 'predictions';
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ConfirmedPredictionRecord, 'id'>),
    }));
    return rows.sort((a, b) => (b.confirmedAt?.toMillis() ?? 0) - (a.confirmedAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

