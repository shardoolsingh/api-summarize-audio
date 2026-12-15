import express from 'express';
import { transcribe } from './transcribe.js';
import { summarize } from './summarize.js';
import { getRecordingUrl } from './myoperator.js';

export function createApp(fetchImpl = fetch) {
  const app = express();
  app.use(express.json());

  app.post('/api/myoperator/call-summary', async (req, res) => {
    if (req.get('x-webhook-secret') !== process.env.MYOPERATOR_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'invalid webhook secret' });
    }

    const filename = req.body?.payload?.recording_filename;
    if (!filename) return res.json({ ignored: true });

    const callId = req.body.session_id;
    res.json({ accepted: true });
    summarizeCall(callId, filename, fetchImpl);
  });

  app.post('/api/summarize', async (req, res) => {
    const { url } = req.body ?? {};
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return res.status(400).json({ error: 'url must be a valid http(s) URL' });
    }
    if (!/^https?:$/.test(parsed.protocol)) return res.status(400).json({ error: 'url must be a valid http(s) URL' });

    try {
      const transcript = await transcribe(url, fetchImpl);
      const summary = await summarize(transcript, fetchImpl);
      res.json({ transcript, summary });
    } catch (err) {
      res.status(err.status ?? 500).json({ error: err.message });
    }
  });

  return app;
}

async function summarizeCall(callId, filename, fetchImpl) {
  try {
    const url = await getRecordingUrl(filename, fetchImpl);
    const transcript = await transcribe(url, fetchImpl);
    const summary = await summarize(transcript, fetchImpl);
    console.log(`[call.summary] ${callId} ${filename}\n${summary}`);
  } catch (err) {
    console.error(`[call.summary] ${callId} ${filename} failed: ${err.message}`);
  }
}
