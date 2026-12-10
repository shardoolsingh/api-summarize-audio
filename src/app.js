import express from 'express';
import { transcribe } from './transcribe.js';
import { summarize } from './summarize.js';

export function createApp(fetchImpl = fetch) {
  const app = express();
  app.use(express.json());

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
