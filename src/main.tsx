import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LibraryScreen } from './components/LibraryScreen';
import { getCatalog, linkedBook, readerUrl, readProgress, readRecent } from './lib/integration.mts';
import type { BookMeta, BookProgress, LibraryFilter } from './types/book';
import './index.css';

const galleryStateKey = 'arie_gallery_view';

function readGalleryView(): { query: string; filter: LibraryFilter } {
  try {
    const view = JSON.parse(sessionStorage.getItem(galleryStateKey) ?? 'null');
    return {
      query: typeof view?.query === 'string' ? view.query : '',
      filter: view?.filter === 'novel' || view?.filter === 'nonfiction' || view?.filter === 'series'
        ? view.filter
        : 'all',
    };
  } catch {
    return { query: '', filter: 'all' };
  }
}

function Library() {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(readGalleryView);
  const { query, filter } = view;
  const [, refreshStorage] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    getCatalog(request.signal).then(setBooks).catch(() => {
      if (!request.signal.aborted) setError(true);
    }).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, []);

  useEffect(() => {
    const refresh = () => refreshStorage((revision) => revision + 1);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const progressMap: Record<string, BookProgress> = {};
  let recentIds: string[] = [];
  try {
    recentIds = readRecent(window.localStorage);
    for (const book of books) {
      const progress = readProgress(window.localStorage, book);
      if (progress) progressMap[book.id] = progress;
    }
  } catch {
    // The catalog remains usable when the browser blocks storage.
  }

  if (error) {
    return <main className="mx-auto max-w-lg p-8" role="alert">
      <p>Библиотеката не може да се зареди.</p>
      <button className="mt-3 underline" onClick={() => window.location.reload()}>Опитай отново</button>
    </main>;
  }

  return <LibraryScreen
    books={books}
    loadingCatalog={loading}
    progressMap={progressMap}
    recentIds={recentIds}
    searchQuery={query}
    activeFilter={filter}
    onSearchChange={(query) => setView((previous) => ({ ...previous, query }))}
    onFilterChange={(filter) => setView((previous) => ({ ...previous, filter }))}
    onOpenBook={(id) => {
      try {
        sessionStorage.setItem(galleryStateKey, JSON.stringify(view));
      } catch {
        // Reading is still available when browser storage is disabled.
      }
      window.location.assign(readerUrl(id));
    }}
  />;
}

function followReaderLink() {
  const book = linkedBook(window.location.pathname, window.location.hash);
  if (book) window.location.replace(readerUrl(book));
  return Boolean(book);
}

if (!followReaderLink()) {
  window.addEventListener('hashchange', followReaderLink);
  createRoot(document.getElementById('root')!).render(<Library />);
}
