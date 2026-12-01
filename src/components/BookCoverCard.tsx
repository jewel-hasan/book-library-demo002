import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { CATEGORY_LABELS, type BookRecord, type CoverTone } from '../types';

const TONE_PALETTES: Record<
  CoverTone,
  { bg: string; border: string; ink: string; accent: string }
> = {
  terracotta: {
    bg: 'bg-[#6D281D]',
    border: 'border-[#E6C9A8]/35',
    ink: 'text-[#FBF7F0]',
    accent: 'text-[#F3D2AE]',
  },
  lapis: {
    bg: 'bg-[#1D3557]',
    border: 'border-[#D6E2F0]/30',
    ink: 'text-[#F8FAFC]',
    accent: 'text-[#CBD5E1]',
  },
  forest: {
    bg: 'bg-[#1B4332]',
    border: 'border-[#D8E2DC]/30',
    ink: 'text-[#F7FAF8]',
    accent: 'text-[#B7D3C2]',
  },
  ochre: {
    bg: 'bg-[#7C4A1D]',
    border: 'border-[#F5DEC0]/35',
    ink: 'text-[#FFFBF5]',
    accent: 'text-[#F4D3A1]',
  },
  charcoal: {
    bg: 'bg-[#262320]',
    border: 'border-[#D6CFC4]/30',
    ink: 'text-[#FAF8F5]',
    accent: 'text-[#D6CFC4]',
  },
};

interface BookCoverCardProps {
  book: Pick<
    BookRecord,
    'titleBn' | 'titleEn' | 'authorBn' | 'authorEn' | 'accessionCode' | 'category' | 'coverImage' | 'coverTone'
  >;
  aspectClass?: string;
}

export function BookCoverCard({ book, aspectClass = 'aspect-[3/4]' }: BookCoverCardProps) {
  const [imgError, setImgError] = useState(false);
  const palette = TONE_PALETTES[book.coverTone] ?? TONE_PALETTES.terracotta;
  const showImage = Boolean(book.coverImage) && !imgError;

  if (showImage) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-lg bg-[#EFE9DE] border border-[#E5DFD3]`}>
        <img
          src={book.coverImage}
          alt={`${book.titleEn} (${book.titleBn}) by ${book.authorEn}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
          <p className="font-mono text-[11px] tracking-wider text-white/80 tabular-nums">
            {book.accessionCode}
          </p>
          <p className="font-editorial text-lg font-semibold leading-snug line-clamp-1">
            {book.titleBn}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-lg ${palette.bg} ${palette.ink} p-4 flex flex-col justify-between shadow-sm`}
    >
      {/* Left cloth spine crease */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-black/20 border-r border-white/10" />
      <div className={`relative z-10 flex-1 border ${palette.border} rounded-sm p-3.5 pl-4 flex flex-col justify-between`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`font-mono text-[10px] tracking-widest uppercase tabular-nums ${palette.accent}`}>
            {book.accessionCode}
          </span>
          <BookOpen className={`w-3.5 h-3.5 shrink-0 ${palette.accent}`} aria-hidden="true" />
        </div>

        <div className="my-auto py-3">
          <p className={`text-[11px] tracking-wide mb-1.5 ${palette.accent}`}>
            {CATEGORY_LABELS[book.category]?.bn ?? book.category}
          </p>
          <h4 className="font-editorial text-xl sm:text-2xl font-semibold leading-snug tracking-tight">
            {book.titleBn}
          </h4>
          <p className={`font-editorial italic text-sm mt-1 ${palette.accent} line-clamp-1`}>
            {book.titleEn}
          </p>
        </div>

        <div className={`pt-2.5 border-t ${palette.border}`}>
          <p className="text-xs font-medium truncate">{book.authorBn}</p>
          <p className={`text-[11px] truncate ${palette.accent}`}>{book.authorEn}</p>
        </div>
      </div>
    </div>
  );
}
