import {
  ArrowRight,
  CircleDot,
  Dices,
  Pause,
  Play,
  Spade,
  Trophy,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../lib/assets';
import type { ArcadeGameId, PageRoute, SportCategory, SportMatch } from '../types';
import { formatPts } from '../data/initialData';
import { SafeImage } from './SafeImage';
import { MatchCard } from './MatchCard';

interface HomeViewProps {
  matches: SportMatch[];
  isAuthenticated: boolean;
  officialBalance: number;
  autoSimRunning: boolean;
  totalAdminRounds: number;
  onToggleAutoSim: () => void;
  onNavigate: (route: PageRoute) => void;
  onOpenSport: (sport: SportCategory) => void;
  onOpenArcadeGame: (game: ArcadeGameId) => void;
  onOpenWallet: () => void;
}

const SPORTS_DIRECTORY: {
  sport: SportCategory;
  subtitle: string;
  image?: string;
}[] = [
  { sport: 'Cricket', subtitle: 'T20 · Test · Super Over', image: ASSETS.cricketStadium },
  { sport: 'Football', subtitle: 'European Cups · Live', image: ASSETS.footballPitch },
  { sport: 'Basketball', subtitle: 'Pro League · Quarters' },
  { sport: 'Tennis', subtitle: 'Grand Slam · Set Live' },
  { sport: 'Badminton', subtitle: 'Super 1000 · Rallies' },
  { sport: 'Hockey', subtitle: 'Field & Ice Tournaments' },
  { sport: 'Virtual Sports', subtitle: 'Rapid Auto Simulations' },
];

const ARCADE_SHOWCASE: {
  id: ArcadeGameId;
  title: string;
  subtitle: string;
  image?: string;
  icon: 'slots' | 'roulette' | 'cards' | 'ludo' | 'virtual';
}[] = [
  {
    id: 'roulette',
    title: 'Royal Roulette',
    subtitle: 'European wheel · Single zero · Color & number board',
    image: ASSETS.rouletteWheel,
    icon: 'roulette',
  },
  {
    id: 'cards',
    title: 'Card Studio',
    subtitle: 'Lion Blackjack & Dragon Tiger rapid showdown',
    image: ASSETS.cardsDeck,
    icon: 'cards',
  },
  {
    id: 'slots',
    title: 'Gold Sovereign Slots',
    subtitle: '3-reel luxury machine with auto-spin batches',
    icon: 'slots',
  },
  {
    id: 'ludo',
    title: 'Imperial Ludo',
    subtitle: '4-player board game with automated bot turns',
    icon: 'ludo',
  },
];

export function HomeView({
  matches,
  isAuthenticated,
  officialBalance,
  autoSimRunning,
  totalAdminRounds,
  onToggleAutoSim,
  onNavigate,
  onOpenSport,
  onOpenArcadeGame,
  onOpenWallet,
}: HomeViewProps) {
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const featuredLive = liveMatches.slice(0, 6);

  return (
    <div className="pb-20">
      {/* Hero Split — Strict 2-column balanced stretch */}
      <section className="mx-auto max-w-[1360px] px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4">
            <p className="text-xs font-medium tracking-[0.18em] text-[#D4AF37]">
              Simulation Exchange · Fictional Demo Points Only
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-semibold leading-[1.08] tracking-tight text-[#F4F1EA] [text-wrap:balance]">
              Luxury Sports &amp; Table Simulation
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A39E93]">
              Experience real-time simulated scores across cricket, football, basketball, tennis,
              badminton, hockey, and virtual sports — alongside slots, roulette, card games, and
              ludo. Admin-controlled virtual points wallet only: no cash deposits, no withdrawals,
              no payment gateway, and no cash prizes.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('sports')}
                className="gold-button inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Explore Live Sports
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('arcade')}
                className="inline-flex items-center gap-2 rounded-md border gold-hairline-strong bg-[#121215] px-6 py-3 text-sm font-medium text-[#F4F1EA] hover:bg-[#1A1A1F] transition-colors cursor-pointer whitespace-nowrap"
              >
                Enter Game Lounge
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-[320px] sm:h-[380px] lg:h-full lg:min-h-[420px] overflow-hidden border gold-hairline-strong bg-[#121215]">
              <SafeImage
                src={ASSETS.heroLion}
                alt="Sculpted brushed-gold lion relief on dark obsidian marble"
                fallbackTitle="LION EXCHANGE"
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/90 via-[#0A0A0B]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                <div>
                  <p className="text-xs text-[#D4AF37]">Featured Lounge</p>
                  <p className="mt-1 font-display text-xl text-[#F4F1EA]">
                    Live Automated Arena
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoSim}
                  className="inline-flex items-center gap-2 rounded-md border gold-hairline-strong bg-[#0A0A0B]/85 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] backdrop-blur-sm hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
                >
                  {autoSimRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Pause Sim
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Resume Sim
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip directly below hero */}
        <div className="mt-10 grid grid-cols-2 gap-px border gold-hairline bg-[#D4AF37]/14 lg:grid-cols-4">
          <div className="bg-[#101013] px-6 py-5">
            <p className="text-xs text-[#A39E93]">Live Simulated Matches</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              {liveMatches.length}
            </p>
          </div>
          <div className="bg-[#101013] px-6 py-5">
            <p className="text-xs text-[#A39E93]">Playable Arcade Games</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              5
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWallet}
            className="bg-[#101013] px-6 py-5 text-left hover:bg-[#16161B] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#A39E93]">
              {isAuthenticated ? 'Admin-Controlled Balance' : 'Member Points Wallet'}
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#E8C96A]">
              {isAuthenticated ? formatPts(officialBalance) : 'Sign In'}
            </p>
          </button>
          <div className="bg-[#101013] px-6 py-5">
            <p className="text-xs text-[#A39E93]">Total Rounds Logged</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              {formatPts(totalAdminRounds)}
            </p>
          </div>
        </div>
      </section>

      {/* Live Score Board Strip */}
      <section className="mx-auto mt-16 max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Live Scoreboard
            </h2>
            <p className="mt-1 text-sm text-[#A39E93]">
              Scores and simulation multipliers update automatically in real time
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sports')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8C96A] hover:underline cursor-pointer whitespace-nowrap"
          >
            View all {matches.length} matches
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featuredLive.map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              variant="compact"
              onOpen={(match) => onOpenSport(match.sport)}
            />
          ))}
        </div>
      </section>

      {/* Sports Categories Section */}
      <section className="mx-auto mt-16 max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="border-b border-white/10 pb-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Sports Categories
          </h2>
          <p className="mt-1 text-sm text-[#A39E93]">
            Select any arena to inspect live fixtures and run demo simulation picks
          </p>
        </div>

        {/* Two photographic flagship arenas */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {SPORTS_DIRECTORY.slice(0, 2).map((item) => (
            <button
              key={item.sport}
              type="button"
              onClick={() => onOpenSport(item.sport)}
              className="group relative h-[240px] sm:h-[260px] overflow-hidden border gold-hairline bg-[#121215] text-left cursor-pointer"
            >
              {item.image && (
                <SafeImage
                  src={item.image}
                  alt={`${item.sport} stadium under golden floodlights`}
                  fallbackTitle={item.sport}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/92 via-[#0A0A0B]/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                <div>
                  <p className="text-xs text-[#D4AF37]">{item.subtitle}</p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#F4F1EA]">
                    {item.sport}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8C96A]">
                  Enter
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Remaining 5 sports as clean editorial hairline rows/cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SPORTS_DIRECTORY.slice(2).map((item) => {
            const count = matches.filter((m) => m.sport === item.sport).length;
            return (
              <button
                key={item.sport}
                type="button"
                onClick={() => onOpenSport(item.sport)}
                className="flex flex-col justify-between border border-white/10 bg-[#121215] p-5 text-left transition-colors hover:border-[#D4AF37]/45 hover:bg-[#17171C] cursor-pointer"
              >
                <div>
                  <p className="font-mono text-xs text-[#D4AF37] tabular-nums">
                    {count} live
                  </p>
                  <h3 className="mt-2 font-display text-lg font-medium text-[#F4F1EA]">
                    {item.sport}
                  </h3>
                  <p className="mt-1 text-xs text-[#A39E93]">{item.subtitle}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#F4F1EA]/80">
                  Open Arena <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Luxury Arcade & Table Games Showcase */}
      <section className="mx-auto mt-16 max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Game Lounge
            </h2>
            <p className="mt-1 text-sm text-[#A39E93]">
              Interactive slots, roulette, card tables, ludo, and rapid virtual races
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('arcade')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8C96A] hover:underline cursor-pointer whitespace-nowrap"
          >
            Open Game Lounge
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {ARCADE_SHOWCASE.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => onOpenArcadeGame(game.id)}
              className="group flex flex-col overflow-hidden border border-white/10 bg-[#121215] text-left transition-colors hover:border-[#D4AF37]/45 cursor-pointer"
            >
              {game.image ? (
                <div className="relative h-44 w-full overflow-hidden bg-[#0E0E11]">
                  <SafeImage
                    src={game.image}
                    alt={game.title}
                    fallbackTitle={game.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121215] via-transparent to-transparent" />
                </div>
              ) : (
                <div className="relative flex h-44 w-full items-center justify-center bg-gradient-to-br from-[#191610] via-[#121215] to-[#0D0D10] border-b border-white/8">
                  <div className="flex h-16 w-16 items-center justify-center border gold-hairline-strong bg-[#0A0A0B]/70 text-[#D4AF37]">
                    {game.icon === 'slots' && <Zap className="h-7 w-7" />}
                    {game.icon === 'ludo' && <Dices className="h-7 w-7" />}
                    {game.icon === 'roulette' && <CircleDot className="h-7 w-7" />}
                    {game.icon === 'cards' && <Spade className="h-7 w-7" />}
                    {game.icon === 'virtual' && <Trophy className="h-7 w-7" />}
                  </div>
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-lg font-medium text-[#F4F1EA]">
                    {game.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A39E93]">
                    {game.subtitle}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#E8C96A]">
                  Play Demo <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
