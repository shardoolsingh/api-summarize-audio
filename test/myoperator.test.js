import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRecordingUrl } from '../src/myoperator.js';

const json = (body) => new Response(JSON.stringify(body), { status: 200 });

test('returns recording url from a success response', async () => {
  let requested;
  const fake = async (url) => {
    requested = url;
    return json({ status: 'success', code: 200, url: 'https://rec.example.com/a.mp3' });
  };

  const url = await getRecordingUrl('abc-v2.mp3', fake);
  assert.equal(url, 'https://rec.example.com/a.mp3');
  assert.match(requested, /\/recordings\/link\?token=[^&]+&file=abc-v2\.mp3$/);
});

test('throws 422 when the API reports an error status', async () => {
  const fake = async () => json({ status: 'error', message: 'This not an authorized request', code: 400 });
  await assert.rejects(getRecordingUrl('abc.mp3', fake), { status: 422 });
});

test('throws 422 when no url is returned', async () => {
  const fake = async () => json({ status: 'success', code: 200 });
  await assert.rejects(getRecordingUrl('abc.mp3', fake), { status: 422 });
});
