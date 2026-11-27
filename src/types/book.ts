export type LibraryFilter = 'all' | 'novel' | 'nonfiction' | 'series';

export interface BookMeta {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  cover: string;
  seriesId: string | null;
  seriesTitle: string | null;
  seriesOrder: number | null;
  category: string | null;
  language: string | null;
  bookVersion: number;
  publishedAt: string | null;
}

export interface BookProgress {
  percent: number;
  page: number;
  totalPages: number;
  updatedAt: number;
}
