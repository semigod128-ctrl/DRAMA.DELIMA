import { useEffect, useState } from 'react';
import type { Drama } from '../types/drama';
import { resolveAssetUrl } from '../utils/assets';
import {
  isPosterMarkedBroken,
  isSafeMediaUrl,
  markPosterBroken,
} from '../utils/selfHealing';

interface DramaArtworkProps {
  drama: Drama;
  fallbackHeroImage?: string;
  aspectClass?: string;
  priority?: boolean;
  /** When true (e.g. widescreen Hero), prioritize landscape editorial stills over portrait posters */
  preferLandscape?: boolean;
  /** Compact thumbnail mode (hides corner micro-labels and fills frame cleanly) */
  compact?: boolean;
  className?: string;
}

function RegionalArchMotif({ region }: { region: Drama['region'] }) {
  if (region === 'Pakistani') {
    return (
      <svg
        viewBox="0 0 240 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full opacity-[0.16]"
      >
        <rect x="14" y="14" width="212" height="152" stroke="currentColor" strokeWidth="0.9" />
        <rect x="22" y="22" width="196" height="136" stroke="currentColor" strokeWidth="0.5" />
        <path
          d="M54 158 V86 C54 64 76 58 92 48 C105 40 114 34 120 26 C126 34 135 40 148 48 C164 58 186 64 186 86 V158"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M68 158 V92 C68 74 86 68 100 59 C110 52 116 46 120 40 C124 46 130 52 140 59 C154 68 172 74 172 92 V158"
          stroke="currentColor"
          strokeWidth="0.6"
        />
      </svg>
    );
  }

  if (region === 'Turkish') {
    return (
      <svg
        viewBox="0 0 240 180"
        fill="none"
        aria-hidden="true"
        className="w-full h-full opacity-[0.16]"
      >
        <rect x="14" y="14" width="212" height="152" stroke="currentColor" strokeWidth="0.9" />
        <g transform="translate(120 90)">
          <rect x="-38" y="-38" width="76" height="76" stroke="currentColor" strokeWidth="0.9" />
          <rect
            x="-38"
            y="-38"
            width="76"
            height="76"
            transform="rotate(45)"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <circle r="60" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 4" />
          <circle r="18" stroke="currentColor" strokeWidth="0.7" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 180"
      fill="none"
      aria-hidden="true"
      className="w-full h-full opacity-[0.16]"
    >
      <rect x="14" y="14" width="212" height="152" stroke="currentColor" strokeWidth="0.9" />
      <path d="M40 158 V76 A26 26 0 0 1 92 76 V158" stroke="currentColor" strokeWidth="0.85" />
      <path d="M94 158 V66 A26 26 0 0 1 146 66 V158" stroke="currentColor" strokeWidth="1" />
      <path d="M148 158 V76 A26 26 0 0 1 200 76 V158" stroke="currentColor" strokeWidth="0.85" />
      <line x1="22" y1="36" x2="218" y2="36" stroke="currentColor" strokeWidth="0.5" />
    </svg>
  );
}

export function DramaArtwork({
  drama,
  fallbackHeroImage,
  aspectClass = 'aspect-[4/3]',
  priority = false,
  preferLandscape = false,
  compact = false,
  className = '',
}: DramaArtworkProps) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [stillFailed, setStillFailed] = useState(false);

  // Reset local error state when drama changes (e.g. stepping Daily Pick)
  useEffect(() => {
    setPosterFailed(false);
    setStillFailed(false);
  }, [drama.id, drama.posterUrl, drama.imageUrl]);

  const validPoster =
    drama.posterUrl &&
    isSafeMediaUrl(drama.posterUrl) &&
    !posterFailed &&
    !isPosterMarkedBroken(drama.posterUrl)
      ? resolveAssetUrl(drama.posterUrl)
      : '';

  const validStill = resolveAssetUrl(
    (drama.imageUrl && isSafeMediaUrl(drama.imageUrl) && !stillFailed ? drama.imageUrl : '') ||
      (fallbackHeroImage && !stillFailed ? fallbackHeroImage : '')
  );

  // Mode 1: Widescreen Hero prefers editorial landscape photography (with inset web poster thumbnail when available)
  if (preferLandscape && validStill) {
    return (
      <div
        className={`relative overflow-hidden bg-stone-900 ${aspectClass} ${className}`}
        style={{ backgroundColor: drama.swatch }}
      >
        <img
          src={validStill}
          alt={`${drama.title} — ${drama.region} drama editorial still`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setStillFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
        />
        {validPoster && (
          <div className="block absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-14 sm:w-20 md:w-24 aspect-[2/3] overflow-hidden rounded border border-white/30 bg-stone-950 shadow-lg">
            <img
              src={validPoster}
              alt={`${drama.title} official television poster`}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              onError={() => {
                markPosterBroken(drama.posterUrl || validPoster);
                setPosterFailed(true);
              }}
              className="h-full w-full object-cover object-top"
            />
          </div>
        )}
        <div className="pointer-events-none absolute bottom-3 left-3.5 right-20 sm:bottom-3.5 sm:left-4 sm:right-28 flex items-end justify-between text-white/95">
          <div>
            <span className="font-mono text-[11px] tracking-widest uppercase block text-white/80">
              {drama.accessionNo}
            </span>
            <span className="font-serif text-sm sm:text-base italic text-white/95">
              {drama.originalTitle}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Mode 2: Official Web Poster
  if (validPoster) {
    if (compact) {
      return (
        <div
          className={`relative overflow-hidden select-none bg-stone-950 ${aspectClass} ${className}`}
          style={{ backgroundColor: drama.swatch }}
        >
          <img
            src={validPoster}
            alt={`${drama.title} — official ${drama.region} drama poster`}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => {
              markPosterBroken(drama.posterUrl || validPoster);
              setPosterFailed(true);
            }}
            className="h-full w-full object-cover object-top"
          />
        </div>
      );
    }

    return (
      <div
        className={`relative overflow-hidden select-none text-white ${aspectClass} ${className}`}
        style={{
          backgroundColor: drama.swatch,
          backgroundImage:
            'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.09), transparent 55%), linear-gradient(165deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.48) 100%)',
        }}
      >
        {/* Subtle blurred ambient backdrop derived from the same verified web poster */}
        <img
          src={validPoster}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-110 opacity-25 blur-md"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/25"
        />

        {/* Framed full-height official poster centered cleanly */}
        <div className="relative z-10 flex h-full w-full items-center justify-center p-3.5">
          <div className="relative h-full aspect-[2/3] max-w-[64%] overflow-hidden rounded-xs border border-white/25 bg-stone-950 shadow-md transition-transform duration-200 ease-out group-hover:scale-[1.03]">
            <img
              src={validPoster}
              alt={`${drama.title} — official ${drama.region} drama poster`}
              referrerPolicy="no-referrer"
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              onError={() => {
                markPosterBroken(drama.posterUrl || validPoster);
                setPosterFailed(true);
              }}
              className="h-full w-full object-cover object-top"
            />
          </div>
        </div>

        {/* Quiet archival corner indices */}
        <span className="pointer-events-none absolute top-2.5 left-3 z-20 font-mono text-[10px] tracking-widest uppercase text-white/80">
          {drama.accessionNo}
        </span>
        <span className="pointer-events-none absolute top-2.5 right-3 z-20 font-mono text-[10px] tabular-nums text-white/80">
          {drama.year}
        </span>
      </div>
    );
  }

  // Mode 3: Editorial Photography Fallback (for works with bespoke stills)
  if (validStill) {
    return (
      <div
        className={`relative overflow-hidden bg-stone-900 ${aspectClass} ${className}`}
        style={{ backgroundColor: drama.swatch }}
      >
        <img
          src={validStill}
          alt={`${drama.title} — ${drama.region} drama editorial still`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setStillFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
        {!compact && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
            />
            <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white/95">
              <span className="font-mono text-[11px] tracking-widest uppercase">
                {drama.accessionNo}
              </span>
              <span className="font-serif text-sm italic text-white/90 truncate max-w-[65%]">
                {drama.originalTitle}
              </span>
            </div>
          </>
        )}
      </div>
    );
  }

  // Mode 4: Self-Healed Archival Monograph Plate (guaranteed zero broken images)
  if (compact) {
    return (
      <div
        className={`relative overflow-hidden select-none text-white flex items-center justify-center ${aspectClass} ${className}`}
        style={{
          backgroundColor: drama.swatch,
          backgroundImage:
            'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.12), transparent 60%), linear-gradient(160deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.3) 100%)',
        }}
      >
        <div className="absolute inset-0 p-1 text-white">
          <RegionalArchMotif region={drama.region} />
        </div>
        <span className="relative z-10 font-mono text-[10px] font-medium tracking-wider uppercase text-white/90">
          {drama.accessionNo}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden select-none text-white ${aspectClass} ${className}`}
      style={{
        backgroundColor: drama.swatch,
        backgroundImage:
          'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.11), transparent 58%), linear-gradient(160deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.28) 100%)',
      }}
    >
      <div className="absolute inset-0 p-2 text-white">
        <RegionalArchMotif region={drama.region} />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-between p-5">
        <div className="flex items-center justify-between text-[11px] font-mono tracking-widest uppercase text-white/80">
          <span>{drama.accessionNo}</span>
          <span>{drama.year}</span>
        </div>

        <div className="my-auto py-2 text-center">
          <p className="font-serif text-xl sm:text-2xl font-medium tracking-wide text-white/95 leading-snug drop-shadow-xs">
            {drama.originalTitle}
          </p>
          <p className="mt-1.5 text-[11px] tracking-[0.14em] uppercase text-white/75">
            {drama.country}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/20 pt-2.5 text-[11px] text-white/80">
          <span className="truncate">{drama.network}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">{drama.episodes} eps</span>
        </div>
      </div>
    </div>
  );
}
