import { useState } from 'react';
import { Crown } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1812] via-[#121215] to-[#0A0A0B] text-[#D4AF37]/80 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Crown className="h-8 w-8 mb-2 opacity-70" aria-hidden="true" />
        {fallbackTitle && (
          <span className="font-display text-xs tracking-widest text-[#F4F1EA]/70">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
