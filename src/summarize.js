const { LLM_BASE_URL, LLM_API_KEY, LLM_MODEL } = process.env;

export async function summarize(transcript, fetchImpl = fetch) {
  const res = await fetchImpl(`${LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${LLM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: 'Summarize the transcript in one paragraph.' },
        { role: 'user', content: transcript },
      ],
    }),
  });
  if (!res.ok) throw Object.assign(new Error(`summarization failed: ${res.status}`), { status: 502 });

  return (await res.json()).choices[0].message.content;
}
