interface TeamLogoProps {
  code: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'h-9 w-9 text-[10px]',
  md: 'h-11 w-11 text-[11px]',
  lg: 'h-12 w-12 text-xs',
};

/**
 * Crisp geometric SVG shield emblem displaying the team's color accent and short code.
 * Works offline with zero external image requests.
 */
export function TeamLogo({ code, color, size = 'md' }: TeamLogoProps) {
  const safeId = `crest-${code}-${color}`.replace(/[^a-zA-Z0-9-]/g, '');
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${SIZE_MAP[size]}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
        <defs>
          <linearGradient id={safeId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.92" />
            <stop offset="55%" stopColor="#141418" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M24 3L41 9.5V22.5C41 33.4 33.8 41.7 24 45C14.2 41.7 7 33.4 7 22.5V9.5L24 3Z"
          fill={`url(#${safeId})`}
          stroke="#D4AF37"
          strokeWidth="1.8"
        />
        <path
          d="M24 6.8L37.5 12V22.3C37.5 31 31.8 37.8 24 40.9C16.2 37.8 10.5 31 10.5 22.3V12L24 6.8Z"
          fill="none"
          stroke="rgba(232,201,106,0.28)"
          strokeWidth="0.9"
        />
      </svg>
      <span className="relative z-10 font-mono font-bold tracking-wider text-[#F4F1EA] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {code.slice(0, 3).toUpperCase()}
      </span>
    </div>
  );
}
