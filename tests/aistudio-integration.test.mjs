import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { getCatalog, linkedBook, readerUrl, readProgress, readRecent } from '../src/lib/integration.mts';
import { createServer } from 'vite';

const editions = [
  ['paradoksat-na-bolkata', 2, '600a497f3550eca4c4d624e10379a03a7805f8546fe6d619ce92c0e628b53116'],
  ['paradoksat-na-maskata', 1, 'c5bb2a7bfcfc8f32bfc6edf4e27a570ac7bd87ef7526fd5a2b5a89974e623cfc'],
  ['chovekat-presechna-tochka', 1, '2e87e9e403bf44c5f9c0656696714823b01632b90ec8d899b86cf97907575593'],
  ['syankata-na-lyava', 2, 'a47b2bbc5b931a9455055441db090b19fc77ccb877aadbe7c5c0cf0028549515'],
];

const coverAssets = [
  ['/covers/paradoksat-na-bolkata.png', 'image/png'],
  ['/covers/2_paradoksat-na-maskata.png', 'image/png'],
  ['/covers/chovekat-presechna-tochka.png', 'image/png'],
  ['/covers/syankata-na-lyava.webp', 'image/webp'],
];

let server;
let origin;
before(async () => {
  const env = { ...process.env, PORT: '0' };
  delete env.SUPABASE_URL;
  delete env.SUPABASE_ANON_KEY;
  server = spawn(process.execPath, ['server.js', '--dist'], { env });
  origin = await new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(new Error('Preview startup timeout')), 5000);
    server.on('error', reject);
    server.on('exit', (code) => reject(new Error('Preview exited: ' + code)));
    server.stdout.on('data', (data) => {
      stdout += data;
      const match = stdout.match(/Server started on (http:\/\/127\.0\.0\.1:\d+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
  });
});
after(() => server?.kill());

test('Vite dev server serves the four original book covers', async () => {
  const vite = await createServer({
    server: { host: '127.0.0.1', port: 0 },
    logLevel: 'silent',
  });
  try {
    await vite.listen();
    const address = vite.httpServer.address();
    assert.ok(address && typeof address !== 'string');
    for (const [path, contentType] of coverAssets) {
      const response = await fetch(`http://127.0.0.1:${address.port}${path}`);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('content-type')?.split(';')[0], contentType, path);
      assert.deepEqual(
        Buffer.from(await response.arrayBuffer()),
        await readFile(new URL('../public' + path, import.meta.url)),
        path,
      );
    }
  } finally {
    await vite.close();
  }
});

async function json(path) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /application\/json/);
  return response.json();
}

test('built library and legacy reader share the API origin', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (url, options) => {
      assert.equal(url, '/api/books');
      return originalFetch(origin + url, options);
    };
    const books = await getCatalog();
    assert.deepEqual(books.map(({ id, bookVersion }) => [id, bookVersion]), editions.map(([id, version]) => [id, version]));
    for (const book of books) {
      for (const field of ['id', 'title', 'subtitle', 'author', 'cover', 'seriesId', 'seriesTitle', 'seriesOrder', 'category', 'language', 'bookVersion', 'publishedAt']) {
        assert.ok(Object.hasOwn(book, field), field);
      }
      assert.match((await originalFetch(origin + book.cover)).headers.get('content-type'), /^image\//);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  const library = await (await fetch(origin)).text();
  assert.match(library, /id="root"/);
  assert.equal(await (await fetch(origin + '/read/paradoksat-na-bolkata')).text(), library);
  const legacy = await (await fetch(origin + '/legacy-reader.html')).text();
  assert.match(legacy, /<canvas[^>]+id="reader-canvas"/);
  assert.match(legacy, /href="\/#\/library"/);
  assert.deepEqual(await readFile('dist/js/reader.js'), await readFile('public/js/reader.js'));
});

for (const [id, version, sha256] of editions) {
  test(`API conserves the full text and version of ${id}`, async () => {
    const path = '/api/books/' + id;
    const meta = await json(path + '/read');
    assert.equal(meta.id, id);
    assert.equal(meta.bookVersion, version);
    assert.equal(meta.chunkRanges.length, meta.chunkCount);
    assert.equal(meta.totalPages, meta.chunkCount + 1);
    assert.equal(meta.chunkRanges.at(-1), meta.totalChars);
    const key = Buffer.from(meta.meta, 'base64');
    assert.ok(key.length > 0);
    const decode = (content) => Buffer.from(Buffer.from(content, 'base64').map((byte, i) => byte ^ key[i % key.length])).toString('utf8');
    const cover = await json(path + '/page/1');
    assert.equal(cover.pageNumber, 1);
    assert.equal(decode(cover.content), '##COVER##');
    const text = [];
    for (let from = 0; from < meta.chunkCount; from += 64) {
      const to = Math.min(from + 63, meta.chunkCount - 1);
      const batch = await json(path + `/chunks?from=${from}&to=${to}`);
      assert.equal(batch.bookId, id);
      assert.equal(batch.from, from);
      assert.equal(batch.to, to);
      assert.equal(batch.chunks.length, to - from + 1);
      for (const chunk of batch.chunks) {
        const i = text.length;
        const plaintext = decode(chunk.content);
        assert.equal(chunk.index, i);
        assert.equal(chunk.startOffset, i ? meta.chunkRanges[i - 1] : 0);
        assert.equal(chunk.endOffset, meta.chunkRanges[i]);
        assert.equal(plaintext.length, chunk.endOffset - chunk.startOffset);
        text.push(plaintext);
      }
    }
    // Windows checkouts can expand LF to CRLF. Compare against the Git/Netlify LF baseline.
    const fullText = text.join('');
    assert.equal(fullText.length, meta.totalChars);
    assert.equal(createHash('sha256').update(fullText.replace(/\r\n/g, '\n')).digest('hex'), sha256);
  });
}

test('deep links and legacy progress remain compatible', () => {
  assert.equal(readerUrl('book id'), '/legacy-reader.html#/read/book%20id');
  assert.equal(linkedBook('/', '#/read/book%20id'), 'book id');
  assert.equal(linkedBook('/read/book%20id', ''), 'book id');
  assert.equal(linkedBook('/', '#/read/bad%'), null);
  const book = { id: 'book', bookVersion: 2 };
  const values = new Map([
    ['arie_p_book', JSON.stringify({ v: 2, bv: 2, visualPage: 4, visualTotal: 10, percent: 0.3, ts: 123 })],
    ['arie_recent', JSON.stringify(['book'])],
  ]);
  const storage = { getItem: (key) => values.get(key) ?? null };
  assert.deepEqual(readProgress(storage, book), { page: 4, totalPages: 10, percent: 0.3, updatedAt: 123 });
  assert.equal(readProgress(storage, { ...book, bookVersion: 3 }), null);
  assert.deepEqual(readRecent(storage), ['book']);
});

test('build excludes book files and audio functionality', async () => {
  const paths = await readdir('dist', { recursive: true });
  assert.ok(!paths.some((path) => /(^|[\\/])(uploads|data|sw\.js|service-worker\.js|workbox[^\\/]*)($|[\\/])/.test(path)));
  assert.ok(!paths.some((path) => /\.(?:bak\.[^\\/]+|log|tmp|mp3|wav)$/i.test(path)));
  for (const path of paths.filter((name) => /^assets[\\/].+\.js$/.test(name))) {
    assert.doesNotMatch(await readFile('dist/' + path, 'utf8'), /UPSTREAM_ORIGIN|arie-bookreaderapp\.netlify\.app|\/api\/tts|__local-audio|createArieAudiobook|Слушай аудио|Борислав|Калина|audioMode|indexedDB|serviceWorker/);
  }
  const legacy = await readFile('dist/legacy-reader.html', 'utf8');
  assert.doesNotMatch(legacy, /audiobook|Слушай аудио|Чети на глас|id="audiobook-/i);
  const tts = await fetch(origin + '/api/tts', { method: 'POST' });
  assert.equal(tts.status, 404);
  assert.equal((await fetch(origin + '/__local-audio')).status, 404);
  assert.equal((await fetch(origin + '/__local-audio', { method: 'POST' })).status, 404);
});
