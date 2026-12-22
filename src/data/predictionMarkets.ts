import type { SportMatch } from '../types';

export interface PredictionMarketGroup {
  totalLabel: string;
  totalOptions: string[];
  overUnderLabel: string;
  overUnderOptions: string[];
  playerLabel: string;
  playerOptions: string[];
}

const MATCH_PLAYERS: Record<string, string[]> = {
  'crk-1': [
    'R. Sharma 40+ Runs',
    'V. Kohli 40+ Runs',
    'J. Bumrah 2+ Wickets',
    'M. Siraj 2+ Wickets',
  ],
  'crk-2': [
    'J. Root 75+ Runs',
    'S. Smith 75+ Runs',
    'J. Anderson 3+ Wickets',
    'P. Cummins 3+ Wickets',
  ],
  'ftb-1': [
    'V. Junior Goal or Assist',
    'E. Haaland 1+ Goal',
    'J. Bellingham 2+ Shots on Target',
    'K. De Bruyne 1+ Assist',
  ],
  'ftb-2': [
    'R. Leao Goal or Assist',
    'H. Kane 1+ Goal',
    'J. Musiala 2+ Shots on Target',
    'C. Pulisic 1+ Assist',
  ],
  'bsk-1': [
    'J. Tatum 28+ Pts',
    'L. James 25+ Pts',
    'A. Davis Double-Double',
    'J. Brown 3+ Threes',
  ],
  'bsk-2': [
    'N. Jokic Triple-Double',
    'S. Curry 5+ Threes',
    'J. Murray 22+ Pts',
    'D. Green 8+ Assists',
  ],
  'tns-1': [
    'C. Alcaraz 8+ Aces',
    'J. Sinner 8+ Aces',
    'C. Alcaraz Break in Set 2',
    'J. Sinner Break in Set 2',
  ],
  'tns-2': [
    'I. Swiatek 70%+ 1st Serve',
    'A. Sabalenka 7+ Aces',
    'I. Swiatek Break in Set 2',
    'A. Sabalenka Break in Set 2',
  ],
  'bdm-1': [
    'V. Axelsen 15+ Smash Winners',
    'L. Sen 12+ Net Winners',
    'V. Axelsen Wins Game 2',
    'L. Sen Wins Game 2',
  ],
  'bdm-2': [
    'P. V. Sindhu 12+ Smash Winners',
    'A. Yamaguchi 15+ Rally Wins',
    'P. V. Sindhu Wins Game 2',
    'A. Yamaguchi Wins Game 2',
  ],
  'hky-1': [
    'H. Singh Drag-Flick Goal',
    'J. Brinkman 1+ Goal',
    'P. Sreejesh 6+ Saves',
    'T. de Geus 1+ Assist',
  ],
  'hky-2': [
    'A. Matthews 1+ Goal',
    'N. Suzuki Goal or Assist',
    'M. Marner 2+ Shots',
    'C. Caufield 1+ Goal',
  ],
  'vrt-1': [
    'Chargers Opener 10+ Runs',
    'Hawks Finisher 6 Hit',
    'Chargers 1+ Wicket',
    'Hawks 1+ Wicket',
  ],
  'vrt-2': [
    'Obsidian Striker 1+ Goal',
    'Crown Playmaker 1+ Assist',
    'Obsidian Keeper Clean Sheet',
    'Crown Winger 2+ Shots',
  ],
};

/**
 * Return authentic, sport-specific free prediction markets for any match.
 * Strictly non-monetary (zero betting odds, multipliers, or wagers).
 */
export function getPredictionMarkets(match: SportMatch): PredictionMarketGroup {
  const fallbackPlayers = [
    `${match.homeCode} Star Player`,
    `${match.awayCode} Star Player`,
    `${match.homeCode} Top Scorer`,
    `${match.awayCode} Top Scorer`,
  ];
  const playerOptions = MATCH_PLAYERS[match.id] ?? fallbackPlayers;

  if (match.sport === 'Cricket') {
    const isTest = match.league.toLowerCase().includes('test');
    return {
      totalLabel: 'Total Runs',
      totalOptions: isTest
        ? ['Under 580 Runs', '580–650 Runs', '651+ Runs']
        : ['Under 300 Runs', '300–340 Runs', '341+ Runs'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: isTest
        ? ['Over 615.5 Runs', 'Under 615.5 Runs']
        : ['Over 319.5 Runs', 'Under 319.5 Runs'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  if (match.id === 'vrt-1') {
    return {
      totalLabel: 'Total Runs',
      totalOptions: ['Under 24 Runs', '24–30 Runs', '31+ Runs'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: ['Over 26.5 Runs', 'Under 26.5 Runs'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  if (match.sport === 'Football' || match.id === 'vrt-2') {
    return {
      totalLabel: 'Total Goals',
      totalOptions: ['0–2 Goals', '3–4 Goals', '5+ Goals'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: ['Over 2.5 Goals', 'Under 2.5 Goals'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  if (match.sport === 'Basketball') {
    return {
      totalLabel: 'Total Points',
      totalOptions: ['Under 210 Pts', '210–225 Pts', '226+ Pts'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: ['Over 218.5 Pts', 'Under 218.5 Pts'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  if (match.sport === 'Tennis') {
    return {
      totalLabel: 'Total Sets',
      totalOptions: ['Straight Sets (2–0)', 'Deciding Set (2–1)'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: ['Over 22.5 Games', 'Under 22.5 Games'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  if (match.sport === 'Badminton') {
    return {
      totalLabel: 'Total Games',
      totalOptions: ['Straight Games (2–0)', 'Deciding Game (2–1)'],
      overUnderLabel: 'Over / Under',
      overUnderOptions: ['Over 78.5 Rally Pts', 'Under 78.5 Rally Pts'],
      playerLabel: 'Player Performance',
      playerOptions,
    };
  }

  // Hockey
  return {
    totalLabel: 'Total Goals',
    totalOptions: ['0–3 Goals', '4–5 Goals', '6+ Goals'],
    overUnderLabel: 'Over / Under',
    overUnderOptions: ['Over 4.5 Goals', 'Under 4.5 Goals'],
    playerLabel: 'Player Performance',
    playerOptions,
  };
}
