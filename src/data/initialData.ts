import type {
  AdminActivityEvent,
  AdminAlert,
  BalancePoint,
  GameHistoryEntry,
  HistoryCategory,
  SportCategory,
  SportMatch,
  WalletState,
} from '../types';

export const SPORTS_LIST: SportCategory[] = [
  'Cricket',
  'Football',
  'Basketball',
  'Tennis',
  'Badminton',
  'Hockey',
  'Virtual Sports',
];

export const INITIAL_WALLET: WalletState = {
  balance: 10000,
  totalStaked: 1450,
  totalWon: 1860,
  roundsPlayed: 6,
  wins: 4,
  losses: 2,
  pushes: 0,
  dailyBonusClaimedDate: null,
};

export const INITIAL_MATCHES: SportMatch[] = [
  {
    id: 'crk-1',
    sport: 'Cricket',
    league: 'Premier T20 Showcase',
    homeTeam: 'Mumbai Royals',
    awayTeam: 'Bengaluru Titans',
    homeCode: 'MMR',
    awayCode: 'BLT',
    homeColor: '#1D4ED8',
    awayColor: '#DC2626',
    homeScore: '164/4',
    awayScore: '128/3',
    homeOvers: '20.0 ov',
    awayOvers: '15.2 ov',
    clock: '15.2 ov · 2nd Inn',
    status: 'LIVE',
    odds: { home: 1.72, away: 2.15 },
    predictionVotes: { home: 1420, away: 980 },
    commentary: 'Crisp cover drive for four off the back foot. Required rate climbing to 7.8.',
    volumePts: 42850,
    progress: 76,
    meta: { runsH: 164, wktsH: 4, oversH: 20, runsA: 128, wktsA: 3, oversA: 15.2 },
  },
  {
    id: 'crk-2',
    sport: 'Cricket',
    league: 'Commonwealth Test Series',
    homeTeam: 'England XI',
    awayTeam: 'Australia XI',
    homeCode: 'ENG',
    awayCode: 'AUS',
    homeColor: '#2563EB',
    awayColor: '#EAB308',
    homeScore: '312/6',
    awayScore: '289/10',
    homeOvers: '74.0 ov',
    awayOvers: '81.4 ov',
    clock: 'Day 3 · 74.0 ov',
    status: 'LIVE',
    odds: { home: 1.95, draw: 3.4, away: 2.55 },
    predictionVotes: { home: 940, draw: 410, away: 860 },
    commentary: 'Steady morning partnership extending the first-innings lead past 23 runs.',
    volumePts: 31400,
    progress: 62,
    meta: { runsH: 312, wktsH: 6, oversH: 74, runsA: 289, wktsA: 10, oversA: 81.4 },
  },
  {
    id: 'ftb-1',
    sport: 'Football',
    league: 'European Elite Cup',
    homeTeam: 'Real Madrid',
    awayTeam: 'Manchester City',
    homeCode: 'RMA',
    awayCode: 'MCI',
    homeColor: '#E5E7EB',
    awayColor: '#38BDF8',
    homeScore: '2',
    awayScore: '1',
    clock: "68'",
    status: 'LIVE',
    odds: { home: 1.65, draw: 3.75, away: 4.8 },
    predictionVotes: { home: 1640, draw: 520, away: 890 },
    commentary: 'Sweeping counter-attack down the left wing forces a sharp diving save.',
    volumePts: 56200,
    progress: 75,
    meta: { goalsH: 2, goalsA: 1, minute: 68 },
  },
  {
    id: 'ftb-2',
    sport: 'Football',
    league: 'Continental League',
    homeTeam: 'AC Milan',
    awayTeam: 'Bayern Munich',
    homeCode: 'ACM',
    awayCode: 'FCB',
    homeColor: '#DC2626',
    awayColor: '#B91C1C',
    homeScore: '1',
    awayScore: '1',
    clock: "41'",
    status: 'LIVE',
    odds: { home: 2.95, draw: 3.1, away: 2.35 },
    predictionVotes: { home: 710, draw: 640, away: 920 },
    commentary: 'Midfield tempo intensifying with both flanks pushing high before halftime.',
    volumePts: 29100,
    progress: 45,
    meta: { goalsH: 1, goalsA: 1, minute: 41 },
  },
  {
    id: 'bsk-1',
    sport: 'Basketball',
    league: 'Apex Pro League',
    homeTeam: 'Boston Celtics',
    awayTeam: 'LA Lakers',
    homeCode: 'BOS',
    awayCode: 'LAL',
    homeColor: '#10B981',
    awayColor: '#9333EA',
    homeScore: '86',
    awayScore: '81',
    clock: 'Q3 · 04:18',
    status: 'LIVE',
    odds: { home: 1.58, away: 2.38 },
    predictionVotes: { home: 1120, away: 780 },
    commentary: 'Back-to-back corner threes keep Boston in front late in the third.',
    volumePts: 24750,
    progress: 68,
    meta: { ptsH: 86, ptsA: 81, quarter: 3 },
  },
  {
    id: 'bsk-2',
    sport: 'Basketball',
    league: 'Apex Pro League',
    homeTeam: 'Denver Nuggets',
    awayTeam: 'Golden State',
    homeCode: 'DEN',
    awayCode: 'GSW',
    homeScore: '54',
    awayScore: '58',
    homeColor: '#2563EB',
    awayColor: '#F59E0B',
    clock: 'Q2 · 01:42',
    status: 'LIVE',
    odds: { home: 2.08, away: 1.8 },
    predictionVotes: { home: 680, away: 810 },
    commentary: 'Quick ball movement finds an open cutter under the rim for an easy finish.',
    volumePts: 18900,
    progress: 42,
    meta: { ptsH: 54, ptsA: 58, quarter: 2 },
  },
  {
    id: 'tns-1',
    sport: 'Tennis',
    league: 'Grand Slam Masters',
    homeTeam: 'Carlos Alcaraz',
    awayTeam: 'Jannik Sinner',
    homeCode: 'ALC',
    awayCode: 'SIN',
    homeColor: '#F59E0B',
    awayColor: '#EA580C',
    homeScore: '6-4, 4-3',
    awayScore: '4-6, 3-4',
    clock: 'Set 2 · Deuce',
    status: 'LIVE',
    odds: { home: 1.62, away: 2.28 },
    predictionVotes: { home: 1090, away: 910 },
    commentary: 'Thunderous 212 km/h ace saves break point on advantage court.',
    volumePts: 27300,
    progress: 64,
    meta: { setsH: 1, setsA: 0, gamesH: 4, gamesA: 3 },
  },
  {
    id: 'tns-2',
    sport: 'Tennis',
    league: 'Wimbledon Grass Open',
    homeTeam: 'Iga Swiatek',
    awayTeam: 'Aryna Sabalenka',
    homeCode: 'SWI',
    awayCode: 'SAB',
    homeColor: '#E11D48',
    awayColor: '#7C3AED',
    homeScore: '3-6, 5-4',
    awayScore: '6-3, 4-5',
    clock: 'Set 2 · 30-15',
    status: 'LIVE',
    odds: { home: 1.92, away: 1.92 },
    predictionVotes: { home: 820, away: 805 },
    commentary: 'Deep topspin rally swings momentum back toward a deciding third set.',
    volumePts: 19400,
    progress: 58,
    meta: { setsH: 0, setsA: 1, gamesH: 5, gamesA: 4 },
  },
  {
    id: 'bdm-1',
    sport: 'Badminton',
    league: 'All-England Super 1000',
    homeTeam: 'Viktor Axelsen',
    awayTeam: 'Lakshya Sen',
    homeCode: 'AXE',
    awayCode: 'SEN',
    homeColor: '#DC2626',
    awayColor: '#0EA5E9',
    homeScore: '21-17, 16-14',
    awayScore: '17-21, 14-16',
    clock: 'Game 2 · Rally',
    status: 'LIVE',
    odds: { home: 1.48, away: 2.65 },
    predictionVotes: { home: 760, away: 540 },
    commentary: 'Tight net tumble forces a high lift, finished cleanly with a cross-court smash.',
    volumePts: 13200,
    progress: 72,
    meta: { setsH: 1, setsA: 0, currentGamePtsH: 16, currentGamePtsA: 14 },
  },
  {
    id: 'bdm-2',
    sport: 'Badminton',
    league: 'Asian Championship',
    homeTeam: 'P. V. Sindhu',
    awayTeam: 'Akane Yamaguchi',
    homeCode: 'SIN',
    awayCode: 'YAM',
    homeColor: '#F97316',
    awayColor: '#EC4899',
    homeScore: '19-21, 18-17',
    awayScore: '21-19, 17-18',
    clock: 'Game 2 · Interval',
    status: 'LIVE',
    odds: { home: 2.05, away: 1.82 },
    predictionVotes: { home: 610, away: 645 },
    commentary: 'Exhausting 42-shot rally ends with a pinpoint drop shot near the sideline.',
    volumePts: 11850,
    progress: 65,
    meta: { setsH: 0, setsA: 1, currentGamePtsH: 18, currentGamePtsA: 17 },
  },
  {
    id: 'hky-1',
    sport: 'Hockey',
    league: 'World Field Hockey Cup',
    homeTeam: 'India',
    awayTeam: 'Netherlands',
    homeCode: 'IND',
    awayCode: 'NED',
    homeScore: '2',
    awayScore: '2',
    homeColor: '#0284C7',
    awayColor: '#F97316',
    clock: 'Q3 · 08:12',
    status: 'LIVE',
    odds: { home: 2.45, draw: 3.15, away: 2.4 },
    predictionVotes: { home: 890, draw: 360, away: 810 },
    commentary: 'Penalty corner drag-flick deflected wide off the post. Intense midfield press.',
    volumePts: 16400,
    progress: 66,
    meta: { goalsH: 2, goalsA: 2, quarter: 3 },
  },
  {
    id: 'hky-2',
    sport: 'Hockey',
    league: 'Champions Ice Cup',
    homeTeam: 'Toronto Maple',
    awayTeam: 'Montreal Habs',
    homeCode: 'TOR',
    awayCode: 'MTL',
    homeScore: '3',
    awayScore: '1',
    homeColor: '#1D4ED8',
    awayColor: '#DC2626',
    clock: 'P2 · 05:30',
    status: 'LIVE',
    odds: { home: 1.44, draw: 4.1, away: 5.2 },
    predictionVotes: { home: 740, draw: 210, away: 340 },
    commentary: 'Power play wrist shot slips through traffic for a two-goal cushion.',
    volumePts: 14100,
    progress: 55,
    meta: { goalsH: 3, goalsA: 1, quarter: 2 },
  },
  {
    id: 'vrt-1',
    sport: 'Virtual Sports',
    league: 'Virtual Cricket Super Over',
    homeTeam: 'Lion Chargers',
    awayTeam: 'Gilded Hawks',
    homeCode: 'LCH',
    awayCode: 'GHK',
    homeColor: '#D4AF37',
    awayColor: '#10B981',
    homeScore: '14/0',
    awayScore: '9/1',
    homeOvers: '1.0 ov',
    awayOvers: '0.4 ov',
    clock: '0.4 ov · Rapid Sim',
    status: 'LIVE',
    odds: { home: 1.6, away: 2.35 },
    predictionVotes: { home: 520, away: 390 },
    commentary: 'Automated simulation round in progress. High strike-rate pace.',
    volumePts: 22900,
    progress: 70,
    isVirtual: true,
    meta: { runsH: 14, wktsH: 0, oversH: 1, runsA: 9, wktsA: 1, oversA: 0.4 },
  },
  {
    id: 'vrt-2',
    sport: 'Virtual Sports',
    league: 'Virtual Football Express',
    homeTeam: 'Obsidian FC',
    awayTeam: 'Crown United',
    homeCode: 'OBS',
    awayCode: 'CRU',
    homeColor: '#64748B',
    awayColor: '#D4AF37',
    homeScore: '1',
    awayScore: '0',
    clock: "54' · Rapid Sim",
    status: 'LIVE',
    odds: { home: 1.85, draw: 3.2, away: 3.9 },
    predictionVotes: { home: 480, draw: 240, away: 310 },
    commentary: 'Simulated build-up through central channel opens space on the edge of the box.',
    volumePts: 19750,
    progress: 60,
    isVirtual: true,
    meta: { goalsH: 1, goalsA: 0, minute: 54 },
  },
];

export const INITIAL_HISTORY: GameHistoryEntry[] = [
  {
    id: 'hist-101',
    timestamp: '09:42:18',
    category: 'Cricket',
    gameTitle: 'Mumbai Royals vs Bengaluru Titans',
    detail: 'Pick: Mumbai Royals @ 1.72',
    stake: 300,
    payout: 516,
    net: 216,
    status: 'WON',
    balanceAfter: 10000,
  },
  {
    id: 'hist-102',
    timestamp: '09:35:04',
    category: 'Roulette',
    gameTitle: 'Royal Roulette',
    detail: 'Color: Red (Hit 18 Red)',
    stake: 250,
    payout: 500,
    net: 250,
    status: 'WON',
    balanceAfter: 9784,
  },
  {
    id: 'hist-103',
    timestamp: '09:28:41',
    category: 'Slots',
    gameTitle: 'Gold Sovereign Slots',
    detail: 'Triple Crown Payline (4x)',
    stake: 150,
    payout: 600,
    net: 450,
    status: 'WON',
    balanceAfter: 9534,
  },
  {
    id: 'hist-104',
    timestamp: '09:20:11',
    category: 'Football',
    gameTitle: 'Arsenal vs Liverpool',
    detail: 'Pick: Draw @ 3.20',
    stake: 250,
    payout: 0,
    net: -250,
    status: 'LOST',
    balanceAfter: 9084,
  },
  {
    id: 'hist-105',
    timestamp: '09:11:52',
    category: 'Cards',
    gameTitle: 'Dragon Tiger Studio',
    detail: 'Pick: Dragon (Q vs 7)',
    stake: 200,
    payout: 400,
    net: 200,
    status: 'WON',
    balanceAfter: 9334,
  },
  {
    id: 'hist-106',
    timestamp: '09:04:09',
    category: 'Ludo',
    gameTitle: 'Imperial Ludo',
    detail: '4-Player Demo Match · Finished 2nd',
    stake: 300,
    payout: 0,
    net: -300,
    status: 'LOST',
    balanceAfter: 9134,
  },
];

export const INITIAL_BALANCE_CURVE: BalancePoint[] = [
  { label: 'Start', balance: 9590 },
  { label: '#1', balance: 9134 },
  { label: '#2', balance: 9334 },
  { label: '#3', balance: 9084 },
  { label: '#4', balance: 9534 },
  { label: '#5', balance: 9784 },
  { label: '#6', balance: 10000 },
];

export const DEMO_ACTORS = [
  'Aarav K.',
  'Elena R.',
  'Vikram S.',
  'Maya L.',
  'Daniel W.',
  'Priya N.',
  'Oliver T.',
  'Sofia M.',
  'Rohan P.',
  'Hannah B.',
];

export const INITIAL_ADMIN_FEED: AdminActivityEvent[] = [
  {
    id: 'adm-1',
    timestamp: '09:50:12',
    actor: 'Aarav K.',
    category: 'Cricket',
    action: 'Simulated pick on Mumbai Royals @ 1.72',
    stake: 500,
    payout: 0,
    status: 'PENDING',
  },
  {
    id: 'adm-2',
    timestamp: '09:49:44',
    actor: 'Elena R.',
    category: 'Roulette',
    action: 'European wheel hit 23 Red (Even/Odd)',
    stake: 400,
    payout: 800,
    status: 'WON',
  },
  {
    id: 'adm-3',
    timestamp: '09:48:30',
    actor: 'Vikram S.',
    category: 'Slots',
    action: 'Auto-spin batch round · Lion x2',
    stake: 200,
    payout: 500,
    status: 'WON',
  },
  {
    id: 'adm-4',
    timestamp: '09:47:19',
    actor: 'Maya L.',
    category: 'Football',
    action: 'Simulated pick on Real Madrid @ 1.65',
    stake: 1200,
    payout: 0,
    status: 'PENDING',
  },
  {
    id: 'adm-5',
    timestamp: '09:46:05',
    actor: 'Daniel W.',
    category: 'Cards',
    action: 'Blackjack Lite · Dealer bust (24)',
    stake: 350,
    payout: 700,
    status: 'WON',
  },
  {
    id: 'adm-6',
    timestamp: '09:44:51',
    actor: 'Priya N.',
    category: 'Ludo',
    action: 'Imperial Ludo automated round finished',
    stake: 250,
    payout: 0,
    status: 'LOST',
  },
];

export const INITIAL_ADMIN_ALERTS: AdminAlert[] = [
  {
    id: 'alt-1',
    timestamp: '09:47:19',
    severity: 'MEDIUM',
    title: 'Large demo stake recorded',
    detail: 'Maya L. simulated 1,200 demo pts on Real Madrid vs Manchester City.',
    dismissed: false,
  },
  {
    id: 'alt-2',
    timestamp: '09:40:02',
    severity: 'LOW',
    title: 'High auto-spin activity',
    detail: 'Gold Sovereign Slots recorded 42 automated demo rounds in the last 10 minutes.',
    dismissed: false,
  },
];

export function formatPts(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function getTimeStamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

/** Advance a live match realistically on each simulation tick */
export function tickSportMatch(match: SportMatch): SportMatch {
  if (match.status === 'FINAL') {
    if (match.isVirtual) {
      // Restart virtual match smoothly
      return {
        ...match,
        status: 'LIVE',
        progress: 5,
        homeScore: match.sport === 'Virtual Sports' && match.id === 'vrt-1' ? '0/0' : '0',
        awayScore: match.sport === 'Virtual Sports' && match.id === 'vrt-1' ? '0/0' : '0',
        homeOvers: match.id === 'vrt-1' ? '1.0 ov' : undefined,
        awayOvers: match.id === 'vrt-1' ? '0.1 ov' : undefined,
        clock: match.id === 'vrt-1' ? '0.1 ov · Rapid Sim' : "1' · Rapid Sim",
        commentary: 'Fresh automated virtual round underway.',
        meta:
          match.id === 'vrt-1'
            ? { runsH: 0, wktsH: 0, oversH: 1, runsA: 0, wktsA: 0, oversA: 0.1 }
            : { goalsH: 0, goalsA: 0, minute: 1 },
      };
    }
    return match;
  }

  const m = { ...match.meta };
  let { homeScore, awayScore, homeOvers, awayOvers, clock, commentary, progress, volumePts } = match;
  let status: SportMatch['status'] = match.status;
  let odds = { ...match.odds };
  const predictionVotes = { ...match.predictionVotes };
  volumePts += Math.floor(150 + Math.random() * 650);

  const driftOdds = (base: number, delta: number) =>
    Number(Math.min(7.5, Math.max(1.18, base + delta)).toFixed(2));

  if (match.sport === 'Cricket' || match.id === 'vrt-1') {
    const ballOutcome = Math.random();
    let runs = 0;
    let wkt = 0;
    if (ballOutcome < 0.28) {
      runs = 0;
      commentary = 'Dot ball, tight line outside off stump.';
    } else if (ballOutcome < 0.62) {
      runs = 1;
      commentary = 'Worked cleanly into the gap for a quick single.';
    } else if (ballOutcome < 0.78) {
      runs = 2;
      commentary = 'Driven past mid-off; batters sprint back for two.';
    } else if (ballOutcome < 0.9) {
      runs = 4;
      commentary = 'Pierced the infield — racing away for four.';
    } else if (ballOutcome < 0.95) {
      runs = 6;
      commentary = 'Launched high over deep mid-wicket for a massive six.';
    } else {
      wkt = 1;
      commentary = 'Big breakthrough! Sharp catch taken at deep cover.';
    }
    m.runsA = (m.runsA ?? 100) + runs;
    m.wktsA = Math.min(9, (m.wktsA ?? 2) + wkt);
    const curOver = m.oversA ?? 10;
    const whole = Math.floor(curOver);
    const balls = Math.round((curOver - whole) * 10) + 1;
    m.oversA = balls >= 6 ? whole + 1 : Number((whole + balls / 10).toFixed(1));
    awayScore = `${m.runsA}/${m.wktsA}`;
    awayOvers = `${m.oversA.toFixed(1)} ov`;
    clock = match.isVirtual ? `${m.oversA.toFixed(1)} ov · Rapid Sim` : `${m.oversA.toFixed(1)} ov · 2nd Inn`;
    progress = Math.min(98, progress + (match.isVirtual ? 12 : 3));
    const shift = wkt ? -0.09 : runs >= 4 ? 0.08 : 0.01;
    odds = {
      ...odds,
      home: driftOdds(odds.home, shift),
      away: driftOdds(odds.away, -shift),
    };
    predictionVotes.home += wkt ? 8 : 2;
    predictionVotes.away += runs >= 4 ? 10 : 3;
  } else if (match.sport === 'Football' || match.sport === 'Hockey' || match.id === 'vrt-2') {
    const isFootball = match.sport === 'Football' || match.id === 'vrt-2';
    m.minute = (m.minute ?? 45) + (match.isVirtual ? 6 : 2);
    const roll = Math.random();
    if (roll > 0.88) {
      if (Math.random() > 0.48) {
        m.goalsH = (m.goalsH ?? 0) + 1;
        commentary = `${match.homeTeam} strike! Clinical finish sends the crowd roaring.`;
        odds.home = driftOdds(odds.home, -0.22);
        odds.away = driftOdds(odds.away, 0.28);
      } else {
        m.goalsA = (m.goalsA ?? 0) + 1;
        commentary = `${match.awayTeam} reply with a crisp counter-attacking goal.`;
        odds.home = driftOdds(odds.home, 0.24);
        odds.away = driftOdds(odds.away, -0.22);
      }
    } else {
      commentary = isFootball
        ? 'High-tempo possession battle across midfield.'
        : 'Sharp stickwork inside the attacking circle.';
      const j = (Math.random() - 0.5) * 0.06;
      odds.home = driftOdds(odds.home, j);
      odds.away = driftOdds(odds.away, -j);
    }
    homeScore = String(m.goalsH ?? 0);
    awayScore = String(m.goalsA ?? 0);
    if (isFootball) {
      const clampedMin = Math.min(90, m.minute);
      clock = match.isVirtual ? `${clampedMin}' · Rapid Sim` : `${clampedMin}'`;
      progress = Math.min(100, Math.round((clampedMin / 90) * 100));
      if (clampedMin >= 90) status = 'FINAL';
    } else {
      clock = `Q${Math.min(4, m.quarter ?? 3)} · ${String(Math.floor(Math.random() * 14)).padStart(2, '0')}:${String(Math.floor(Math.random() * 59)).padStart(2, '0')}`;
      progress = Math.min(98, progress + 4);
    }
  } else if (match.sport === 'Basketball') {
    const hAdd = Math.random() > 0.45 ? (Math.random() > 0.72 ? 3 : 2) : 0;
    const aAdd = Math.random() > 0.45 ? (Math.random() > 0.72 ? 3 : 2) : 0;
    m.ptsH = (m.ptsH ?? 70) + hAdd;
    m.ptsA = (m.ptsA ?? 70) + aAdd;
    homeScore = String(m.ptsH);
    awayScore = String(m.ptsA);
    commentary =
      hAdd >= aAdd
        ? `${match.homeTeam} convert cleanly on a crisp perimeter sequence.`
        : `${match.awayTeam} push the pace in transition for quick points.`;
    const diff = (m.ptsH - m.ptsA) * 0.008;
    odds = {
      home: driftOdds(odds.home, -diff),
      away: driftOdds(odds.away, diff),
    };
    progress = Math.min(98, progress + 3);
    const q = progress > 75 ? 4 : progress > 50 ? 3 : 2;
    clock = `Q${q} · ${String(Math.max(1, 12 - Math.floor((progress % 25) / 2))).padStart(2, '0')}:${String(Math.floor(Math.random() * 50) + 5).padStart(2, '0')}`;
  } else if (match.sport === 'Tennis') {
    const hWin = Math.random() > 0.48;
    if (hWin) {
      m.gamesH = Math.min(6, (m.gamesH ?? 3) + (Math.random() > 0.65 ? 1 : 0));
      commentary = `${match.homeTeam} dictates baseline depth with heavy forehands.`;
    } else {
      m.gamesA = Math.min(6, (m.gamesA ?? 3) + (Math.random() > 0.65 ? 1 : 0));
      commentary = `${match.awayTeam} hits a sharp cross-court winner on the stretch.`;
    }
    homeScore = `${m.setsH ? '6-4' : '3-6'}, ${m.gamesH}-${m.gamesA}`;
    awayScore = `${m.setsH ? '4-6' : '6-3'}, ${m.gamesA}-${m.gamesH}`;
    const j = hWin ? -0.05 : 0.05;
    odds = {
      home: driftOdds(odds.home, j),
      away: driftOdds(odds.away, -j),
    };
    progress = Math.min(98, progress + 3);
  } else if (match.sport === 'Badminton') {
    if (Math.random() > 0.48) {
      m.currentGamePtsH = Math.min(21, (m.currentGamePtsH ?? 12) + 1);
      commentary = `${match.homeTeam} wins the net exchange with a deceptive flick.`;
    } else {
      m.currentGamePtsA = Math.min(21, (m.currentGamePtsA ?? 12) + 1);
      commentary = `${match.awayTeam} answers with a steep jump smash down the line.`;
    }
    homeScore = `${m.setsH ? '21-17' : '19-21'}, ${m.currentGamePtsH}-${m.currentGamePtsA}`;
    awayScore = `${m.setsH ? '17-21' : '21-19'}, ${m.currentGamePtsA}-${m.currentGamePtsH}`;
    const j = (m.currentGamePtsH ?? 0) > (m.currentGamePtsA ?? 0) ? -0.05 : 0.05;
    odds = { home: driftOdds(odds.home, j), away: driftOdds(odds.away, -j) };
    progress = Math.min(98, progress + 4);
  }

  return {
    ...match,
    homeScore,
    awayScore,
    homeOvers,
    awayOvers,
    clock,
    commentary,
    odds,
    predictionVotes,
    progress,
    status,
    volumePts,
    meta: m,
  };
}

/** Generate a realistic background simulated admin event */
export function createSimulatedAdminEvent(): AdminActivityEvent {
  const actor = DEMO_ACTORS[Math.floor(Math.random() * DEMO_ACTORS.length)];
  const categories: HistoryCategory[] = [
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
  const category = categories[Math.floor(Math.random() * categories.length)];
  const stakes = [100, 150, 200, 250, 350, 500, 750, 1000];
  const stake = stakes[Math.floor(Math.random() * stakes.length)];
  const r = Math.random();
  const isWin = r < 0.44;
  const isPending = r >= 0.44 && r < 0.58 && !['Slots', 'Roulette', 'Cards', 'Ludo'].includes(category);
  const multiplier = isWin ? Number((1.45 + Math.random() * 1.9).toFixed(2)) : 0;
  const payout = isWin ? Math.round(stake * multiplier) : 0;

  const actions: Record<HistoryCategory, string> = {
    Cricket: 'Simulated T20 match pick',
    Football: 'Simulated full-time result pick',
    Basketball: 'Simulated moneyline round',
    Tennis: 'Simulated set winner round',
    Badminton: 'Simulated match winner round',
    Hockey: 'Simulated regulation round',
    'Virtual Sports': 'Automated rapid derby round',
    Slots: 'Gold Sovereign auto-spin round',
    Roulette: 'Royal Roulette color/number spin',
    Cards: 'Blackjack Lite / Dragon Tiger hand',
    Ludo: 'Imperial Ludo 4-player simulation',
  };

  return {
    id: `adm-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: getTimeStamp(),
    actor,
    category,
    action: `${actions[category]} · ${isWin ? `${multiplier}x` : isPending ? 'Open' : 'Settled'}`,
    stake,
    payout,
    status: isPending ? 'PENDING' : isWin ? 'WON' : 'LOST',
  };
}
