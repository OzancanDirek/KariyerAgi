import i18n from '../../i18n.js';
import englishErrors from '../../locales/en.errors.json';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const API_BASE = import.meta.env.VITE_API_URL || '';

export async function request(resource, path, { method = 'GET', body, formData, token, responseType = 'json' } = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}/api/${resource}/${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      ...(formData ? { body: formData } : {}),
      // Yanıt gelmezse ekran sonsuza kadar beklemez. Yapay zekâ istekleri 100 saniyeye kadar sürebilir.
      signal: AbortSignal.timeout(130_000),
    });
  } catch (cause) {
    const error = new Error(cause?.name === 'TimeoutError'
      ? L('Yanıt çok uzun sürdü. Lütfen tekrar dene.', 'This is taking too long. Please try again.')
      : L('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.', 'Could not connect. Check your internet connection and try again.'));
    error.offline = true;
    throw error;
  }

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const fallback = response.status === 502 || response.status === 503 || response.status === 504
      ? L('Pathora şu an yanıt vermiyor. Birkaç dakika sonra tekrar dene.', 'Pathora is not responding right now. Try again in a few minutes.')
      : response.status === 413 ? L('Dosya çok büyük.', 'The file is too large.')
      : 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
    const message = i18n.language === 'en' && englishErrors[result.code]
      ? englishErrors[result.code]
      : i18n.t(result.message || result.error || fallback);
    const error = new Error(message);
    error.status = response.status;
    error.code = result.code;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  if (responseType === 'blob') {
    return response.blob();
  }

  return response.json();
}
