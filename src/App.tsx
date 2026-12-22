/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { AdminView } from './components/AdminView';
import { ArcadeView } from './components/ArcadeView';
import { DashboardView, type DashboardTab } from './components/DashboardView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import type { DraftPredictionPicks } from './components/MatchCard';
import { SportsView } from './components/SportsView';
import { WalletDrawer } from './components/WalletDrawer';
import {
  INITIAL_ADMIN_FEED,
  INITIAL_MATCHES,
  createSimulatedAdminEvent,
  getTimeStamp,
  tickSportMatch,
} from './data/initialData';
import { auth, googleProvider } from './firebase';
import {
  adminSaveModuleConfig,
  confirmMatchPrediction,
  ensureUserAccount,
  fetchSystemConfig,
  fetchUserPredictions,
  fetchUserTransactions,
  type BackendUserAccount,
  type ConfirmedPredictionRecord,
  type PointsTransactionRecord,
} from './lib/firestoreService';
import type {
  AdminActivityEvent,
  ArcadeGameId,
  EngineSettings,
  GameHistoryEntry,
  HistoryCategory,
  PageRoute,
  RecordStatus,
  SportCategory,
  SportMatch,
} from './types';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('ledger');
  const [selectedSport, setSelectedSport] = useState<SportCategory | 'All'>('All');
  const [arcadeGame, setArcadeGame] = useState<ArcadeGameId>('slots');
  const [walletOpen, setWalletOpen] = useState(false);

  // Firebase Auth & Authoritative Backend State (single source of truth for wallet balance)
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [account, setAccount] = useState<BackendUserAccount | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userTx, setUserTx] = useState<PointsTransactionRecord[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [confirmedPredictions, setConfirmedPredictions] = useState<ConfirmedPredictionRecord[]>([]);
  const [predictionsLoading, setPredictionsLoading] = useState(false);

  // Ephemeral in-memory exhibition round log (never stores or mutates wallet points)
  const [exhibitionHistory, setExhibitionHistory] = useState<GameHistoryEntry[]>([]);
  const [matches, setMatches] = useState<SportMatch[]>(INITIAL_MATCHES);
  const [adminFeed, setAdminFeed] = useState<AdminActivityEvent[]>(INITIAL_ADMIN_FEED);
  const [settings, setSettings] = useState<EngineSettings>({
    autoSimRunning: true,
    simSpeed: 1,
    soundEnabled: true,
    disabledModules: {},
  });

  // Subscribe to Firebase Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthError(null);
      if (!user) {
        setAccount(null);
        setIsAdmin(false);
        setUserTx([]);
        setConfirmedPredictions([]);
        setAuthReady(true);
        return;
      }
      try {
        const [{ account: loadedAccount, isAdmin: adminFlag }, remoteModules] = await Promise.all([
          ensureUserAccount(user),
          fetchSystemConfig(),
        ]);
        setAccount(loadedAccount);
        setIsAdmin(adminFlag);
        if (remoteModules) {
          setSettings((prev) => ({ ...prev, disabledModules: remoteModules }));
        }
        setTxLoading(true);
        setPredictionsLoading(true);
        const [txs, preds] = await Promise.all([
          fetchUserTransactions(user.uid),
          fetchUserPredictions(user.uid),
        ]);
        setUserTx(txs);
        setConfirmedPredictions(preds);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Failed to load account profile.');
      } finally {
        setTxLoading(false);
        setPredictionsLoading(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Automatic Demo Simulation Engine for live scores & display feed
  useEffect(() => {
    if (!settings.autoSimRunning) return;
    const intervalMs = Math.max(800, Math.round(3200 / settings.simSpeed));
    const timer = window.setInterval(() => {
      setMatches((prev) => prev.map((m) => tickSportMatch(m)));
      setAdminFeed((prev) => [createSimulatedAdminEvent(), ...prev].slice(0, 120));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [settings.autoSimRunning, settings.simSpeed]);

  const refreshPredictions = async () => {
    if (!authUser) return;
    setPredictionsLoading(true);
    try {
      const preds = await fetchUserPredictions(authUser.uid);
      setConfirmedPredictions(preds);
    } finally {
      setPredictionsLoading(false);
    }
  };

  const refreshAccountAndTx = async () => {
    if (!authUser) return;
    setTxLoading(true);
    setPredictionsLoading(true);
    try {
      const [{ account: loaded, isAdmin: adminFlag }, txs, preds] = await Promise.all([
        ensureUserAccount(authUser),
        fetchUserTransactions(authUser.uid),
        fetchUserPredictions(authUser.uid),
      ]);
      setAccount(loaded);
      setIsAdmin(adminFlag);
      setUserTx(txs);
      setConfirmedPredictions(preds);
    } finally {
      setTxLoading(false);
      setPredictionsLoading(false);
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or blocked.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setWalletOpen(false);
  };

  const navigate = (next: PageRoute) => {
    if (next === 'dashboard') {
      setDashboardTab('ledger');
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const officialBalance = authUser ? (account?.balance ?? 0) : 0;

  // Exhibition round logger (strictly in-memory preview; never alters Firestore balance)
  const handleRecordExhibitionRound = (
    category: HistoryCategory,
    gameTitle: string,
    detail: string,
    stake: number,
    payout: number,
    isAutoSim = false
  ) => {
    const net = payout - stake;
    const status: RecordStatus = payout === 0 ? 'LOST' : payout === stake ? 'PUSH' : 'WON';
    setExhibitionHistory((prev) =>
      [
        {
          id: `exh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          timestamp: getTimeStamp(),
          category,
          gameTitle,
          detail,
          stake,
          payout,
          net,
          status,
          balanceAfter: officialBalance,
          isAutoSim,
        },
        ...prev,
      ].slice(0, 80)
    );
  };

  // Free Firestore-persisted Confirm Prediction handler (never deducts or mutates virtual points)
  const handleConfirmPrediction = async (
    match: SportMatch,
    picks: DraftPredictionPicks
  ): Promise<ConfirmedPredictionRecord> => {
    if (!authUser) {
      throw new Error('Please sign in with Google to confirm and save predictions.');
    }
    const matchWinner =
      picks.matchWinnerOutcome === 'home'
        ? match.homeTeam
        : picks.matchWinnerOutcome === 'away'
        ? match.awayTeam
        : 'Draw / Tie';
    const matchWinnerCode =
      picks.matchWinnerOutcome === 'home'
        ? match.homeCode
        : picks.matchWinnerOutcome === 'away'
        ? match.awayCode
        : 'DRW';

    const saved = await confirmMatchPrediction({
      user: authUser,
      displayName: account?.displayName || authUser.displayName || 'Member',
      matchId: match.id,
      matchTitle: `${match.homeTeam} vs ${match.awayTeam}`,
      sport: match.sport,
      league: match.league,
      matchWinner,
      matchWinnerCode,
      matchWinnerOutcome: picks.matchWinnerOutcome,
      totalScorePick: picks.totalScorePick,
      overUnderPick: picks.overUnderPick,
      playerPick: picks.playerPick,
    });

    setConfirmedPredictions((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
    return saved;
  };

  const handleToggleModule = async (mod: string) => {
    const nextPaused = !settings.disabledModules[mod];
    const nextMap = { ...settings.disabledModules, [mod]: nextPaused };
    setSettings((prev) => ({ ...prev, disabledModules: nextMap }));
    if (authUser && isAdmin) {
      await adminSaveModuleConfig({
        adminUser: authUser,
        disabledModules: nextMap,
        toggledModule: mod,
        isNowPaused: nextPaused,
      });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0B] text-[#F4F1EA]">
      <Header
        route={route}
        isAuthenticated={Boolean(authUser)}
        balance={officialBalance}
        onNavigate={navigate}
        onOpenWallet={() => setWalletOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            matches={matches}
            isAuthenticated={Boolean(authUser)}
            officialBalance={officialBalance}
            autoSimRunning={settings.autoSimRunning}
            totalAdminRounds={adminFeed.length}
            onToggleAutoSim={() =>
              setSettings((prev) => ({ ...prev, autoSimRunning: !prev.autoSimRunning }))
            }
            onNavigate={navigate}
            onOpenSport={(sport) => {
              setSelectedSport(sport);
              navigate('sports');
            }}
            onOpenArcadeGame={(game) => {
              setArcadeGame(game);
              navigate('arcade');
            }}
            onOpenWallet={() => setWalletOpen(true)}
          />
        )}

        {route === 'sports' && (
          <SportsView
            matches={matches}
            selectedSport={selectedSport}
            authUser={authUser}
            confirmedPredictions={confirmedPredictions}
            predictionsLoading={predictionsLoading}
            autoSimRunning={settings.autoSimRunning}
            disabledModules={settings.disabledModules}
            onSelectSport={setSelectedSport}
            onToggleAutoSim={() =>
              setSettings((prev) => ({ ...prev, autoSimRunning: !prev.autoSimRunning }))
            }
            onConfirmPrediction={handleConfirmPrediction}
            onRefreshPredictions={refreshPredictions}
            onSignIn={handleSignIn}
            onOpenMyPredictions={() => {
              setDashboardTab('predictions');
              setRoute('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenVirtualArena={() => {
              setArcadeGame('virtual');
              navigate('arcade');
            }}
          />
        )}

        {route === 'arcade' && (
          <ArcadeView
            activeGame={arcadeGame}
            isAuthenticated={Boolean(authUser)}
            balance={officialBalance}
            soundEnabled={settings.soundEnabled}
            disabledModules={settings.disabledModules}
            onSelectGame={setArcadeGame}
            onRecordRound={handleRecordExhibitionRound}
          />
        )}

        {route === 'dashboard' && (
          <DashboardView
            authReady={authReady}
            authUser={authUser}
            account={account}
            isAdmin={isAdmin}
            transactions={userTx}
            txLoading={txLoading}
            confirmedPredictions={confirmedPredictions}
            predictionsLoading={predictionsLoading}
            exhibitionHistory={exhibitionHistory}
            initialTab={dashboardTab}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onAccountUpdated={(updated) => setAccount(updated)}
            onRefreshTransactions={refreshAccountAndTx}
            onRefreshPredictions={refreshPredictions}
            onClearExhibitionHistory={() => setExhibitionHistory([])}
            onGoAdmin={() => navigate('admin')}
          />
        )}

        {route === 'admin' && (
          <AdminView
            authReady={authReady}
            authUser={authUser}
            isAdmin={isAdmin}
            matches={matches}
            feed={adminFeed}
            settings={settings}
            onSignIn={handleSignIn}
            onToggleAutoSim={() =>
              setSettings((prev) => ({ ...prev, autoSimRunning: !prev.autoSimRunning }))
            }
            onSetSpeed={(spd) => setSettings((prev) => ({ ...prev, simSpeed: spd }))}
            onToggleModule={handleToggleModule}
            onRunSimBatch={() => {
              const batch = Array.from({ length: 15 }, () => createSimulatedAdminEvent());
              setAdminFeed((prev) => [...batch, ...prev].slice(0, 120));
            }}
            onBalanceChanged={(targetUid) => {
              if (authUser && targetUid === authUser.uid) {
                refreshAccountAndTx();
              }
            }}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <WalletDrawer
        open={walletOpen}
        authReady={authReady}
        authUser={authUser}
        account={account}
        isAdmin={isAdmin}
        soundEnabled={settings.soundEnabled}
        authBusy={authBusy}
        authError={authError}
        onClose={() => setWalletOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onToggleSound={() =>
          setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onGoDashboard={() => navigate('dashboard')}
        onGoAdmin={() => navigate('admin')}
      />
    </div>
  );
}
