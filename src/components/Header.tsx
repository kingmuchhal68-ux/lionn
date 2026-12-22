import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { PageRoute } from '../types';
import { formatPts } from '../data/initialData';

interface HeaderProps {
  route: PageRoute;
  isAuthenticated: boolean;
  balance: number;
  onNavigate: (route: PageRoute) => void;
  onOpenWallet: () => void;
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'sports', label: 'Sports' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'admin', label: 'Admin' },
];

export function Header({
  route,
  isAuthenticated,
  balance,
  onNavigate,
  onOpenWallet,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (id: PageRoute) => {
    onNavigate(id);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b gold-hairline bg-[#0A0A0B]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-semibold tracking-[0.14em] gold-text-gradient whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          LION EXCHANGE
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                  active ? 'text-[#E8C96A]' : 'text-[#A39E93] hover:text-[#F4F1EA]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#D4AF37]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWallet}
            className="gold-button rounded-md px-4 py-2 text-xs font-semibold tracking-wide transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96A]"
          >
            {isAuthenticated ? (
              <>
                <span className="font-mono tabular-nums">{formatPts(balance)}</span>{' '}
                <span className="hidden sm:inline">Demo Pts</span>
                <span className="sm:hidden">Pts</span>
              </>
            ) : (
              'Sign In'
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border gold-hairline text-[#F4F1EA] hover:bg-[#18181C] cursor-pointer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t gold-hairline bg-[#0E0E11] px-4 py-3">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37]/12 text-[#E8C96A]'
                      : 'text-[#A39E93] hover:bg-[#18181C] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="text-xs font-mono text-[#D4AF37]">Active</span>}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
