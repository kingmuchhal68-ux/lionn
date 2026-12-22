export type PageRoute = 'home' | 'sports' | 'arcade' | 'dashboard' | 'admin';

export type SportCategory =
  | 'Cricket'
  | 'Football'
  | 'Basketball'
  | 'Tennis'
  | 'Badminton'
  | 'Hockey'
  | 'Virtual Sports';

export type ArcadeGameId = 'slots' | 'roulette' | 'cards' | 'ludo' | 'virtual';

export type HistoryCategory =
  | 'Cricket'
  | 'Football'
  | 'Basketball'
  | 'Tennis'
  | 'Badminton'
  | 'Hockey'
  | 'Virtual Sports'
  | 'Slots'
  | 'Roulette'
  | 'Cards'
  | 'Ludo';

export type MatchStatus = 'LIVE' | 'UPCOMING' | 'FINAL';

export interface MatchOdds {
  home: number;
  draw?: number;
  away: number;
}

export interface SportMatch {
  id: string;
  sport: SportCategory;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeCode: string;
  awayCode: string;
  homeColor: string;
  awayColor: string;
  homeScore: string;
  awayScore: string;
  homeOvers?: string;
  awayOvers?: string;
  clock: string;
  status: MatchStatus;
  odds: MatchOdds;
  commentary: string;
  volumePts: number;
  predictionVotes: {
    home: number;
    draw?: number;
    away: number;
  };
  isVirtual?: boolean;
  progress: number; // 0 to 100
  /** Numeric internal counters for smooth live ticks */
  meta: {
    runsH?: number;
    wktsH?: number;
    oversH?: number;
    runsA?: number;
    wktsA?: number;
    oversA?: number;
    goalsH?: number;
    goalsA?: number;
    minute?: number;
    ptsH?: number;
    ptsA?: number;
    quarter?: number;
    setsH?: number;
    setsA?: number;
    gamesH?: number;
    gamesA?: number;
    currentGamePtsH?: number;
    currentGamePtsA?: number;
  };
}

export type PickOutcome = 'home' | 'draw' | 'away';

export interface MatchPrediction {
  id: string;
  matchId: string;
  sport: SportCategory;
  league: string;
  matchTitle: string;
  selectionLabel: string;
  selectionCode: string;
  outcome: PickOutcome;
  placedAt: string;
  result?: 'CORRECT' | 'MISSED' | 'DRAW';
  winningLabel?: string;
}

export interface ActivePick {
  id: string;
  matchId: string;
  sport: SportCategory;
  matchTitle: string;
  selectionLabel: string;
  outcome: PickOutcome;
  odds: number;
  stake: number;
  potentialReturn: number;
  placedAt: string;
}

export type RecordStatus = 'WON' | 'LOST' | 'PUSH' | 'PENDING' | 'BONUS';

export interface GameHistoryEntry {
  id: string;
  timestamp: string;
  category: HistoryCategory;
  gameTitle: string;
  detail: string;
  stake: number;
  payout: number;
  net: number;
  status: RecordStatus;
  balanceAfter: number;
  isAutoSim?: boolean;
}

export interface AdminActivityEvent {
  id: string;
  timestamp: string;
  actor: string;
  category: HistoryCategory;
  action: string;
  stake: number;
  payout: number;
  status: RecordStatus;
}

export interface AdminAlert {
  id: string;
  timestamp: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  detail: string;
  dismissed: boolean;
}

export interface BalancePoint {
  label: string;
  balance: number;
}

export interface WalletState {
  balance: number;
  totalStaked: number;
  totalWon: number;
  roundsPlayed: number;
  wins: number;
  losses: number;
  pushes: number;
  dailyBonusClaimedDate: string | null;
}

export interface EngineSettings {
  autoSimRunning: boolean;
  simSpeed: 1 | 2 | 5;
  soundEnabled: boolean;
  disabledModules: Record<string, boolean>;
}
