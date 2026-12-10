# Zoho PhoneBridge recording URL fails with 400 / "audio download failed"

## Symptom

`POST /api/summarize` with a DSR / Zoho Voice recording URL returns an error:

```
POST /api/summarize
{ "url": "https://phonebridge.zoho.in/phonebridge/recording/i1.1796886041.13896438?serviceID=60014630635" }
```

```json
{ "error": "audio download failed: 400", "status": 422 }
```

## Root cause

`src/transcribe.js` downloads the URL with a plain, unauthenticated `GET`:

```js
const audio = await fetchImpl(url);
if (!audio.ok) throw ... { status: 422 }
```

Zoho rejects that request:

```
HTTP/1.1 400
Content-Type: application/json

{"code":"AUTHENTICATION_FAILURE","message":"Authentication failed","status":"error"}
```

The `serviceID` query param is a lookup identifier, **not** a credential. Zoho PhoneBridge / Zoho Voice recording endpoints require OAuth. Since `transcribe.js` only sends the provider key to the transcription provider (never to the source URL), Zoho sees an anonymous request and returns `400`. Any non-OK download is mapped to `422`.

The transcription provider itself is not the problem — the file is never reached.

## Relevant code

- `src/transcribe.js` — single unauthenticated `fetch(url)`, no auth headers, no redirect/content-type handling.
- `src/app.js` — only validates that `url` is `http(s)`, then calls `transcribe()`.

## Options

1. **Pasted signed download link (no code change).** If the recording is on a Zoho CRM Call record, copy the downloadable/`download_url` link from the CRM UI and pass *that* to `/api/summarize`.
2. **Official fetch API (needs OAuth).**
   - CRM call attachment: `GET /Calls/{id}/Attachments`, scope `ZohoCRM.modules.calls.READ`.
   - Zoho Voice recording: download endpoint with `recording_filename`, scope `ZohoVoice.call.READ`.
   - Either way the API must store and refresh a Zoho OAuth token.
3. **Auth header for direct download.** Minimal change in `transcribe.js`:

   ```js
   const audio = await fetchImpl(url, { headers: { 'Zoho-oauthtoken': process.env.ZOHO_VOICE_TOKEN } });
   ```

   Caveat: Zoho access tokens expire (~1h), so a refresh step is required for production use.
4. **Mirror the file.** Have the call-logging side (Zoho webhook / Deluge function) re-upload the recording to your own storage/CDN and pass that public URL — no code change.

## Recommendation

Try option 1 first (zero code). If the raw PhoneBridge URL must be accepted in production, implement option 3 with token refresh in a small helper module, leaving `transcribe.js` otherwise unchanged.
