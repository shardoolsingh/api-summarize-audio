import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function withServer(fetchImpl, fn) {
  const server = createApp(fetchImpl).listen(0);
  await new Promise((r) => server.once('listening', r));
  try {
    await fn(`http://localhost:${server.address().port}`);
  } finally {
    server.close();
  }
}

const ok = (body) => new Response(JSON.stringify(body), { status: 200 });

test('returns transcript and summary', async () => {
  const fake = async (url) =>
    url.includes('/audio')
      ? ok({ text: 'hello world' })
      : url.endsWith('.mp3')
        ? new Response('audio')
        : ok({ choices: [{ message: { content: 'a summary' } }] });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { transcript: 'hello world', summary: 'a summary' });
  });
});

test('rejects invalid url with 400', async () => {
  await withServer(fetch, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'not-a-url' }),
    });
    assert.equal(res.status, 400);
  });
});

test('returns 422 when audio download fails', async () => {
  const fake = async () => new Response('', { status: 404 });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 422);
  });
});

test('returns 502 when transcription fails', async () => {
  const fake = async (url) =>
    url.endsWith('.mp3') ? new Response('audio') : new Response('', { status: 500 });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 502);
  });
});
