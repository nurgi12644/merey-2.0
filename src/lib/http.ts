export async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function getApiFailureMessage(
  res: Response,
  data: { error?: string } | null,
  fallback: string,
): string {
  if (data?.error) {
    return data.error;
  }
  if (res.status === 404) {
    return 'Сервер API бағыты табылмады (404). Хостинг баптауларын тексеріңіз.';
  }
  if (res.status >= 500) {
    return `Сервер қатесі (${res.status}). Сәл кейінірек қайталап көріңіз.`;
  }
  return fallback;
}
