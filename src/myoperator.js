const { MYOPERATOR_API_TOKEN, MYOPERATOR_BASE_URL = 'https://developers.myoperator.co' } = process.env;

export async function getRecordingUrl(filename, fetchImpl = fetch) {
  const url = `${MYOPERATOR_BASE_URL}/recordings/link?token=${encodeURIComponent(MYOPERATOR_API_TOKEN)}&file=${encodeURIComponent(filename)}`;
  const res = await fetchImpl(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.status !== 'success' || !body.url) {
    throw Object.assign(new Error(`recording link failed: ${body.message ?? res.status}`), { status: 422 });
  }
  return body.url;
}
