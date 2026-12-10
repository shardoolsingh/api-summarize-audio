const { TRANSCRIBE_BASE_URL, TRANSCRIBE_API_KEY, TRANSCRIBE_MODEL } = process.env;

export async function transcribe(url, fetchImpl = fetch) {
  const audio = await fetchImpl(url);
  if (!audio.ok) throw Object.assign(new Error(`audio download failed: ${audio.status}`), { status: 422 });

  const form = new FormData();
  form.append('file', await audio.blob(), 'recording');
  form.append('model', TRANSCRIBE_MODEL);

  const res = await fetchImpl(`${TRANSCRIBE_BASE_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TRANSCRIBE_API_KEY}` },
    body: form,
  });
  if (!res.ok) throw Object.assign(new Error(`transcription failed: ${res.status}`), { status: 502 });

  return (await res.json()).text;
}
