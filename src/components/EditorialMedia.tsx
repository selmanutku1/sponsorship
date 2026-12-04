import { useState } from 'react';

interface EditorialMediaProps {
  imageUrl?: string;
  alt: string;
  title: string;
  subtitle: string;
  accentTone?: 'emerald' | 'slate' | 'clay' | 'navy';
  className?: string;
  priority?: boolean;
}

const TONE_STYLES: Record<
  NonNullable<EditorialMediaProps['accentTone']>,
  { bg: string; line: string; monogram: string }
> = {
  emerald: {
    bg: 'bg-[#0F241D]',
    line: 'stroke-[#2A5C49]',
    monogram: 'text-[#DCEBE4]',
  },
  slate: {
    bg: 'bg-[#171E24]',
    line: 'stroke-[#364450]',
    monogram: 'text-[#E1E7EC]',
  },
  clay: {
    bg: 'bg-[#2B1D17]',
    line: 'stroke-[#5E3E31]',
    monogram: 'text-[#F0E3DC]',
  },
  navy: {
    bg: 'bg-[#101C2B]',
    line: 'stroke-[#2A425E]',
    monogram: 'text-[#DCE6F2]',
  },
};

function getMonogram(title: string): string {
  const parts = title.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EditorialMedia({
  imageUrl,
  alt,
  title,
  subtitle,
  accentTone = 'emerald',
  className = 'aspect-[4/3] w-full',
  priority = false,
}: EditorialMediaProps) {
  const [failed, setFailed] = useState(false);
  const tone = TONE_STYLES[accentTone];

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#141E24] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${tone.bg} ${className} flex flex-col justify-between p-6 select-none`}
      role="img"
      aria-label={alt}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        viewBox="0 0 400 300"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <line x1="0" y1="75" x2="400" y2="75" className={tone.line} strokeWidth="1" />
        <line x1="0" y1="225" x2="400" y2="225" className={tone.line} strokeWidth="1" />
        <line x1="200" y1="0" x2="200" y2="300" className={tone.line} strokeWidth="1" />
        <circle cx="200" cy="150" r="68" className={tone.line} strokeWidth="1" />
        <circle cx="200" cy="150" r="118" className={tone.line} strokeWidth="1" strokeDasharray="4 6" />
        <rect x="24" y="24" width="352" height="252" className={tone.line} strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs font-mono tracking-wide text-white/70">
        <span>{subtitle}</span>
        <span>SPONSORSHIP</span>
      </div>

      <div className="relative z-10 flex items-end justify-between">
        <div>
          <p className="text-xs text-white/65">{subtitle}</p>
          <p className="mt-1 font-display text-lg font-semibold tracking-tight text-white">
            {title}
          </p>
        </div>
        <span
          className={`font-display text-3xl font-bold tracking-tight ${tone.monogram} opacity-90`}
        >
          {getMonogram(title)}
        </span>
      </div>
    </div>
  );
}
