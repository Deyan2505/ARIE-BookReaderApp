# AI Studio UI migration baseline

- Original GitHub and local main: `6660940ee980dce92ebb412eeeb0411408b2b507`.
- Local backup tag: `backup/pre-aistudio-ui-6660940`.
- Working branch: `migration/aistudio-ui`.
- AI Studio source main: `590fc1552f1bc66672e8d7dff9a6183dab818545`.
- Published Netlify production deploy: `6ae490c8d19d930c1d762c5c`, ready, commit `6660940ee980dce92ebb412eeeb0411408b2b507`.

## Text baseline

SHA-256 of the UTF-8 Git blobs with LF, verified against the complete production API text in the pre-migration audit. The Windows checkout may use CRLF. Offset values are UTF-16 code units against the text actually served.

| Book ID | Version | UTF-16 units | SHA-256 |
| --- | ---: | ---: | --- |
| paradoksat-na-bolkata | 2 | 444230 | `600a497f3550eca4c4d624e10379a03a7805f8546fe6d619ce92c0e628b53116` |
| paradoksat-na-maskata | 1 | 535196 | `c5bb2a7bfcfc8f32bfc6edf4e27a570ac7bd87ef7526fd5a2b5a89974e623cfc` |
| chovekat-presechna-tochka | 1 | 283012 | `2e87e9e403bf44c5f9c0656696714823b01632b90ec8d899b86cf97907575593` |
| syankata-na-lyava | 2 | 347166 | `a47b2bbc5b931a9455055441db090b19fc77ccb877aadbe7c5c0cf0028549515` |

## Current public API contract

| GET route | Response |
| --- | --- |
| `/api/books` | Published book rows with `id, title, subtitle, author, cover, seriesId, seriesTitle, seriesOrder, category, language, bookVersion, publishedAt`. |
| `/api/books/:id/read` | `id, title, subtitle, bookVersion, totalPages, totalChars, chunkCount, chunkRanges, meta`. Ranges contain exclusive end offsets. Legacy page count includes the cover. |
| `/api/books/:id/chunks?from=&to=` | Inclusive, zero-based batch of up to 64 chunks. Response contains `bookId, from, to, chunks`; each item has `index, startOffset, endOffset, content`. The existing XOR/Base64 encoding remains in use. |
| `/api/books/:id/page/:num` | Legacy one-based route with `pageNumber, content`. The first page is the virtual cover marker. |

## Local review

Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run preview`. The local preview serves the Vite build and the existing Express API on the same origin. The React library opens the original Canvas at `/legacy-reader.html#/read/:id`. Stored progress and recent books use the original browser keys. DOM rendering, book caching, a new Service Worker, and audio/TTS are excluded from the simplified release.
