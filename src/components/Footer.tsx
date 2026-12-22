import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t gold-hairline bg-[#08080A]">
      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-base font-semibold tracking-[0.14em] gold-text-gradient">
              LION EXCHANGE
            </p>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#A39E93]">
              Admin-controlled virtual points wallet only. No cash deposits, no withdrawals, no
              payment gateway, and no cash prizes are offered or supported. All point adjustments
              are logged in Firebase Firestore with timestamps and audit trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A39E93]">
            {(['home', 'sports', 'arcade', 'dashboard', 'admin'] as PageRoute[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onNavigate(r)}
                className="capitalize hover:text-[#E8C96A] transition-colors cursor-pointer"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 border-t border-white/8 pt-5 text-xs text-[#A39E93]/75">
          © {new Date().getFullYear()} LION EXCHANGE Demo Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
