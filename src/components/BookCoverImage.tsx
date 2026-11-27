import React, { useState } from 'react';
import { ArieLogo } from './ArieLogo';

interface BookCoverImageProps {
  src: string;
  title: string;
  progressPercent?: number;
  className?: string;
  priority?: boolean;
}

export const BookCoverImage: React.FC<BookCoverImageProps> = ({
  src,
  title,
  progressPercent = 0,
  className = '',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  const initials = title
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-[4px_10px_10px_4px] border border-white/10 bg-[#181a20] shadow-[0_14px_30px_rgba(0,0,0,0.5)] ${className}`}
    >
      {/* Subtle hardcover spine crease */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-black/45 via-white/8 to-transparent"
      />

      {src && !failed ? (
        <img
          src={src}
          alt={`Корица на „${title}“`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-between bg-gradient-to-br from-[#1f2129] via-[#15171c] to-[#0f1014] p-5 text-center">
          <ArieLogo size={30} className="opacity-85" />
          <span className="font-editorial text-2xl font-semibold tracking-wider text-[#d4af37]">
            {initials || 'A'}
          </span>
          <span className="line-clamp-2 font-editorial text-xs text-[#98938a]">{title}</span>
        </div>
      )}

      {/* Subtle top-to-bottom vignette to anchor hardcover depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
      />

      {/* Hairline progress track at bottom edge */}
      {progressPercent > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-black/55"
        >
          <div
            className="h-full bg-[#d4af37] transition-all duration-200"
            style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
          />
        </div>
      )}
    </div>
  );
};
