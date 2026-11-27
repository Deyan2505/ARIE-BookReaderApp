import type { BookMeta, BookProgress } from '../types/book.ts';

export async function getCatalog(signal?: AbortSignal): Promise<BookMeta[]> {
  const response = await fetch('/api/books', { signal });
  if (!response.ok) throw new Error('Неуспешно зареждане на библиотеката.');
  const books = await response.json();
  if (!Array.isArray(books)) throw new Error('Невалиден каталог.');
  return books;
}

export function readerUrl(bookId: string): string {
  return '/legacy-reader.html#/read/' + encodeURIComponent(bookId);
}

export function linkedBook(path: string, hash: string): string | null {
  const prefix = '#/read/';
  const raw = hash.startsWith(prefix) ? hash.slice(prefix.length) : path.match(/^\/read\/([^/]+)\/?$/)?.[1];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export function readProgress(storage: Pick<Storage, 'getItem'>, book: BookMeta): BookProgress | null {
  try {
    const raw = JSON.parse(storage.getItem('arie_p_' + book.id) ?? 'null');
    if (!raw || raw.bv !== book.bookVersion) return null;
    const page = raw.v === 2 ? raw.visualPage : raw.page;
    const totalPages = raw.v === 2 ? raw.visualTotal : raw.total;
    if (!Number.isInteger(page) || !Number.isInteger(totalPages) || page < 1 || page > totalPages) return null;
    const percent = raw.v === 2 ? raw.percent : page / totalPages;
    if (!Number.isFinite(percent) || percent < 0 || percent > 1) return null;
    return { page, totalPages, percent, updatedAt: Number.isFinite(raw.ts) ? raw.ts : 0 };
  } catch {
    return null;
  }
}

export function readRecent(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const ids = JSON.parse(storage.getItem('arie_recent') ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
