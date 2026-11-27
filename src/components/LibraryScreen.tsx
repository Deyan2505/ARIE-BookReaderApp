import React, { useMemo } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import type { BookMeta, BookProgress, LibraryFilter } from '../types/book';
import { ArieLogo } from './ArieLogo';
import { BookCoverImage } from './BookCoverImage';

interface LibraryScreenProps {
  books: BookMeta[];
  loadingCatalog: boolean;
  progressMap: Record<string, BookProgress>;
  recentIds: string[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeFilter: LibraryFilter;
  onFilterChange: (f: LibraryFilter) => void;
  onOpenBook: (bookId: string) => void;
}

const BOOK_SYNOPSES: Partial<Record<string, string>> = {
  'paradoksat-na-bolkata':
    'Психологически роман за механиката на близостта — невидимите граници, мълчанията и цената на истинската среща между двама души.',
  'paradoksat-na-maskata':
    'Втора книга от поредицата „Парадоксът на…“. Роман за фалшивия Аз, ролите, с които оцеляваме, и смелостта да свалиш маската.',
  'syankata-na-lyava':
    'Епичната сага на фамилия Арие — историческа хроника за паметта, достойнството и силата на рода през променящите се епохи.',
  'chovekat-presechna-tochka':
    'Психо-социална архитектура на автономната личност в ерата на алгоритмите, институциите и автоматизацията.',
};

const FILTER_TABS: Array<{ id: LibraryFilter; label: string }> = [
  { id: 'all', label: 'Всички' },
  { id: 'novel', label: 'Романи' },
  { id: 'nonfiction', label: 'Нехудожествена' },
  { id: 'series', label: 'По поредици' },
];

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  books,
  loadingCatalog,
  progressMap,
  recentIds,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  onOpenBook,
}) => {

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const continueBook = useMemo(() => {
    const withProgress = books
      .filter((b) => progressMap[b.id] && progressMap[b.id].percent > 0)
      .sort((a, b) => (progressMap[b.id]?.updatedAt ?? 0) - (progressMap[a.id]?.updatedAt ?? 0));
    if (withProgress.length > 0) return withProgress[0];
    if (recentIds.length > 0) {
      const recentMatch = books.find((b) => b.id === recentIds[0]);
      if (recentMatch) return recentMatch;
    }
    return books[0] ?? null;
  }, [books, progressMap, recentIds]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (activeFilter === 'novel' && b.category !== 'novel') return false;
      if (activeFilter === 'nonfiction' && b.category !== 'nonfiction') return false;
      if (!isSearching) return true;
      const haystack = [
        b.title,
        b.subtitle,
        b.author,
        b.seriesTitle ?? '',
        b.category === 'novel' ? 'роман романи' : 'нехудожествена психология',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });
  }, [books, activeFilter, isSearching, trimmedQuery]);

  const seriesGroups = useMemo(() => {
    const groups = new Map<string, { title: string; subtitle: string; items: BookMeta[] }>();
    const standalone: BookMeta[] = [];

    for (const book of filteredBooks) {
      if (book.seriesId && book.seriesTitle) {
        const existing = groups.get(book.seriesId);
        if (existing) {
          existing.items.push(book);
        } else {
          groups.set(book.seriesId, {
            title: book.seriesTitle,
            subtitle:
              book.seriesId === 'paradoksat'
                ? 'Психологически романи за близостта и маските на Аз-а'
                : 'Историческа хроника на фамилия Арие',
            items: [book],
          });
        }
      } else {
        standalone.push(book);
      }
    }

    for (const g of groups.values()) {
      g.items.sort((a, b) => (a.seriesOrder ?? 99) - (b.seriesOrder ?? 99));
    }

    const ordered = Array.from(groups.entries()).map(([id, data]) => ({ id, ...data }));
    if (standalone.length > 0) {
      ordered.push({
        id: 'standalone',
        title: 'Самостоятелни издания',
        subtitle: 'Изследвания и нехудожествени трудове',
        items: standalone,
      });
    }
    return ordered;
  }, [filteredBooks]);

  const renderBookCard = (book: BookMeta) => {
    const prog = progressMap[book.id] ?? null;
    const pct = prog ? Math.round(prog.percent * 100) : 0;
    const hasProgress = pct > 0;

    return (
      <article key={book.id} className="group flex flex-col justify-between">
        <div>
          <button
            type="button"
            onClick={() => onOpenBook(book.id)}
            className="block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4af37] cursor-pointer"
            aria-label={`${hasProgress ? 'Продължи' : 'Отвори'} „${book.title}“`}
          >
            <BookCoverImage
              src={book.cover}
              title={book.title}
              progressPercent={pct}
              className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
            />
          </button>

          {/* Clean zero-pill metadata line */}
          <div className="mt-3.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-[#98938a]">
            {book.seriesTitle ? (
              <>
                <span className="text-[#d4af37]">{book.seriesTitle}</span>
                <span aria-hidden="true">·</span>
                <span>Кн. {book.seriesOrder}</span>
              </>
            ) : (
              <span>{book.category === 'novel' ? 'Роман' : 'Нехудожествена'}</span>
            )}
          </div>

          <h3 className="mt-1.5 font-editorial text-base font-semibold leading-snug text-[#ebe6dc] transition-colors group-hover:text-[#ecc95e] line-clamp-2">
            <button
              type="button"
              onClick={() => onOpenBook(book.id)}
              className="text-left cursor-pointer"
            >
              {book.title}
            </button>
          </h3>

          {book.subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-[#98938a] line-clamp-2">
              {book.subtitle}
            </p>
          )}

          {hasProgress && prog && (
            <p className="mt-2 text-xs tabular-nums text-[#d4af37]">
              {pct}% прочетено · стр. {prog.page} от {prog.totalPages}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenBook(book.id)}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#181a20] px-3 py-2 text-xs font-semibold text-[#ebe6dc] transition-colors duration-150 hover:border-[#d4af37]/60 hover:bg-[#d4af37]/12 hover:text-[#ecc95e] focus-visible:outline-2 focus-visible:outline-[#d4af37] whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{hasProgress ? 'Продължи' : 'Чети'}</span>
          </button>

        </div>
      </article>
    );
  };

  const heroProgress = continueBook ? progressMap[continueBook.id] ?? null : null;
  const heroPct = heroProgress ? Math.round(heroProgress.percent * 100) : 0;
  const synopsis = continueBook ? BOOK_SYNOPSES[continueBook.id] : undefined;

  return (
    <div className="min-h-dvh bg-[#111216] text-[#ebe6dc]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,rgba(212,175,55,0.065),transparent_75%)]"
      />

      {/* Sticky 3-zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#111216]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-3.5">
          <a
            href="#/library"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4af37]"
          >
            <ArieLogo size={30} />
            <span className="font-ui text-lg font-semibold tracking-[0.18em] text-[#ebe6dc]">
              ARIE
            </span>
          </a>

          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98938a]"
              aria-hidden="true"
            />
            <input
              id="lib-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Търси книга, поредица или тема..."
              aria-label="Търси в библиотеката"
              className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#181a20] pl-10 pr-9 text-sm text-[#ebe6dc] placeholder:text-[#98938a] transition-colors focus:border-[#d4af37]/60 focus:outline-none"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Изчисти търсенето"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#98938a] hover:text-[#ebe6dc] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-8 sm:pt-10">
        {loadingCatalog ? (
          <div className="flex flex-col items-center justify-center py-28 gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#d4af37] border-t-transparent" />
            <span className="text-sm text-[#98938a]">Зареждане на библиотеката...</span>
          </div>
        ) : (
          <>
            {/* Continue Reading / Curated Spotlight */}
            {!isSearching && continueBook && (
              <section
                aria-labelledby="spotlight-heading"
                className="mb-12 rounded-2xl border border-white/8 bg-[#181a20] p-6 sm:p-8"
              >
                <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[175px_1fr]">
                  <button
                    type="button"
                    onClick={() => onOpenBook(continueBook.id)}
                    className="mx-auto block w-40 md:mx-0 md:w-full rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4af37]"
                    aria-label={`Отвори „${continueBook.title}“`}
                  >
                    <BookCoverImage
                      src={continueBook.cover}
                      title={continueBook.title}
                      progressPercent={heroPct}
                      priority
                    />
                  </button>

                  <div className="flex flex-col">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-[#98938a]">
                      <span className="text-[#d4af37]">
                        {heroPct > 0 ? 'Продължи четенето' : 'Избрано издание'}
                      </span>
                      {continueBook.seriesTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {continueBook.seriesTitle} — Книга {continueBook.seriesOrder}
                          </span>
                        </>
                      )}
                    </div>

                    <h1
                      id="spotlight-heading"
                      className="mt-2.5 font-editorial text-2xl font-semibold leading-tight text-[#ebe6dc] sm:text-3xl [text-wrap:balance]"
                    >
                      {continueBook.title}
                    </h1>

                    {continueBook.subtitle && (
                      <p className="mt-1.5 font-editorial text-sm italic text-[#d4af37]/90 sm:text-base">
                        {continueBook.subtitle}
                      </p>
                    )}


                    {synopsis && (
                      <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-[#98938a]">
                        {synopsis}
                      </p>
                    )}

                    {heroProgress && heroPct > 0 && (
                      <div className="mt-5 max-w-md">
                        <div className="flex items-center justify-between text-xs text-[#98938a]">
                          <span className="shrink-0 tabular-nums text-[#d4af37]">
                            {heroPct}% · стр. {heroProgress.page} от {heroProgress.totalPages}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                          <div
                            className="h-full rounded-full bg-[#d4af37]"
                            style={{ width: `${Math.max(2, heroPct)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenBook(continueBook.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#d4af37] px-6 py-2.5 text-sm font-semibold text-[#141519] transition-colors duration-150 hover:bg-[#ecc95e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{heroPct > 0 ? 'Продължи четенето' : 'Започни четенето'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Filter Bar & Catalog */}
            <section aria-labelledby="catalog-heading">
              <div className="flex flex-col gap-4 border-b border-white/8 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="catalog-heading"
                    className="font-editorial text-xl font-semibold text-[#ebe6dc] sm:text-2xl"
                  >
                    {isSearching ? `Резултати за „${searchQuery.trim()}“` : 'Библиотека на Деян Арие'}
                  </h2>
                  <p className="mt-1 text-xs text-[#98938a] tabular-nums">
                    {filteredBooks.length}{' '}
                    {filteredBooks.length === 1 ? 'издание' : 'издания'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Филтриране на каталога"
                  className="flex items-center gap-1 overflow-x-auto rounded-lg border border-white/8 bg-[#181a20] p-1"
                >
                  {FILTER_TABS.map((tab) => {
                    const isActive = activeFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onFilterChange(tab.id)}
                        className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#d4af37] text-[#141519] font-semibold'
                            : 'text-[#98938a] hover:text-[#ebe6dc]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredBooks.length === 0 ? (
                <div className="my-16 flex flex-col items-center justify-center text-center">
                  <ArieLogo size={42} className="opacity-40" />
                  <p className="mt-4 font-editorial text-lg text-[#ebe6dc]">
                    Няма намерени книги по това търсене
                  </p>
                  <p className="mt-1 text-sm text-[#98938a]">
                    Опитай с друго заглавие, поредица или изчисти активните филтри.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      onFilterChange('all');
                    }}
                    className="mt-5 min-h-[44px] rounded-lg border border-[#d4af37]/50 px-5 py-2 text-xs font-semibold text-[#ecc95e] transition-colors hover:bg-[#d4af37]/12 cursor-pointer"
                  >
                    Изчисти филтрите
                  </button>
                </div>
              ) : activeFilter === 'series' ? (
                <div className="mt-8 space-y-12">
                  {seriesGroups.map((group) => (
                    <div key={group.id}>
                      <div className="mb-6 flex flex-col gap-1 border-b border-white/6 pb-3 sm:flex-row sm:items-baseline sm:justify-between">
                        <div>
                          <h3 className="font-editorial text-lg font-semibold text-[#ebe6dc]">
                            {group.title}
                          </h3>
                          <p className="text-xs text-[#98938a]">{group.subtitle}</p>
                        </div>
                        <span className="text-xs tabular-nums text-[#98938a]">
                          {group.items.length} {group.items.length === 1 ? 'книга' : 'книги'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
                        {group.items.map(renderBookCard)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
                  {filteredBooks.map(renderBookCard)}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-white/6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#98938a] sm:flex-row sm:px-8">
          <span>© ARIE — Библиотека на Деян Арие</span>
        </div>
      </footer>

    </div>
  );
};
