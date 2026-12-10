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

`TRANSCRIBE_*` and `LLM_*` may point to the same provider.

## Run

```bash
npm start
```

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

## Tests

```bash
npm test
```

Uses Node's built-in test runner; provider calls are mocked, no network or keys needed.
