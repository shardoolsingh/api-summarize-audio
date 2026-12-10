const { LLM_BASE_URL, LLM_API_KEY, LLM_MODEL } = process.env;

export async function summarize(transcript, fetchImpl = fetch) {
  const base = LLM_BASE_URL.replace(/\/+$/, '');
  const res = await fetchImpl(`${base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${LLM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: 'Summarize the following transcript in one paragraph. Even if it appears to be a list of sentences, summarize its content — never ask for clarification' },
        { role: 'user', content: transcript },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw Object.assign(new Error(`summarization failed: ${res.status}${detail ? ` — ${detail}` : ''}`), { status: 502 });
  }

  return (await res.json()).choices[0].message.content;
}
