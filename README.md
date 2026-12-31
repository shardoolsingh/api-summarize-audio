# ExpressJS API to transcribe & summarize audio

`POST /api/summarize` takes an audio URL, transcribes it, and returns the transcript plus a one-paragraph summary. Works with any OpenAI-compatible provider (OpenAI, Groq, DeepInfra, …).

## Setup

```bash
npm install
```

Configure via `.env`-style environment variables:

| Variable | Purpose | Example |
|----------|---------|---------|
| `PORT` | Server port | `3000` |
| `TRANSCRIBE_BASE_URL` | Transcription API base | `https://api.openai.com/v1` |
| `TRANSCRIBE_API_KEY` | Transcription API key | `sk-…` |
| `TRANSCRIBE_MODEL` | Transcription model | `whisper-1` |
| `LLM_BASE_URL` | Chat API base | `https://api.openai.com/v1` |
| `LLM_API_KEY` | Chat API key | `sk-…` |
| `LLM_MODEL` | Summary model | `gpt-4o-mini` |
| `MYOPERATOR_API_TOKEN` | MyOperator Calling API token | `tS5adsXC6V2nH991` |
| `MYOPERATOR_WEBHOOK_SECRET` | Secret MyOperator must send as `x-webhook-secret` | long random string |
| `MYOPERATOR_BASE_URL` | Optional; defaults to `https://developers.myoperator.co` | — |

`TRANSCRIBE_*` and `LLM_*` may point to the same provider.

## Run

```bash
npm start
```

## Docker

```bash
docker build -t summarize-audio .
docker run --env-file .env -p 3000:3000 summarize-audio
```

`.env` is excluded from the image via `.dockerignore` and passed only at runtime.

## API

```
POST /api/summarize
Content-Type: application/json

{ "url": "https://example.com/call.mp3" }
```

**200**
```json
{
  "transcript": "full text…",
  "summary": "one paragraph…"
}
```

**Errors** — `{ "error": "message" }`

| Status | When |
|--------|------|
| 400 | missing/invalid `url` |
| 422 | audio download failed |
| 502 | transcription or summarization provider error |
| 500 | unexpected |

## MyOperator call recordings

`POST /api/myoperator/call-summary` receives MyOperator's **Call Summary** webhook (Webhook v2), resolves the recording link, then transcribes and summarizes it in the background. Results are logged to the console.

```
POST /api/myoperator/call-summary
x-webhook-secret: <MYOPERATOR_WEBHOOK_SECRET>

{ "session_id": "15.1776144484.2922", "payload": { "recording_filename": "7b8a…-v2.mp3" } }
```

**200** `{ "accepted": true }` — work continues after the response.
**200** `{ "ignored": true }` — event had no recording, nothing to do.
**401** — `x-webhook-secret` does not match.

Pipeline: `payload.recording_filename` → `GET /recordings/link?file=…` → `GET /api/summarize` logic. The recording link is only valid for 24 hours.

### MyOperator setup

1. Copy the token from **Developer API → Calling API → Manage → Authentication** into `MYOPERATOR_API_TOKEN`.
2. In **APIs & Webhooks → Webhooks → v2 tab → Add Webhook**, set the URL to `https://<your-host>/api/myoperator/call-summary` (HTTPS only).
3. Authentication: **API Key → Header**, key `x-webhook-secret`, value = `MYOPERATOR_WEBHOOK_SECRET`.
4. Under **Call events**, select **Call Summary** only.

Because the endpoint answers immediately, MyOperator's 24-hour retry schedule never re-triggers a long transcription; duplicates would only occur if a call is summarized twice, so use `event_id` for dedup if you add persistence.

## Tests

```bash
npm test
```

Uses Node's built-in test runner; provider calls are mocked, no network or keys needed.
