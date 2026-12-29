// İlk açılış ekranı index.html içindedir: uygulama kodu inmeden görünür, oturum ve başlangıç bilgileri hazır olunca kapanır.

const bootElement = () => document.getElementById('pathora-boot');

export const bootVisible = () => Boolean(bootElement() && !bootElement().dataset.closing);

export function closeBoot() {
  const boot = bootElement();
  if (!boot || boot.dataset.closing) return;
  boot.dataset.closing = 'true';
  window.setTimeout(() => { window.stopPathoraBoot?.(); boot.remove(); }, 380);
}

/** vite.config.js bunu index.html'e yazar; dosyadaki diğer adları kullanamaz. */
export function runBoot(startLogo) {
  const boot = document.getElementById('pathora-boot');
  let saved = null;
  try { saved = localStorage.getItem('careerpath:language'); } catch { /* Kayıtlı dil okunamazsa tarayıcının dili kullanılır. */ }
  const tr = saved === 'tr' || (saved !== 'en' && navigator.language.toLowerCase().startsWith('tr'));
  const label = boot.querySelector('p');
  label.textContent = tr ? 'Yükleniyor…' : 'Loading…';
  const stop = startLogo(boot.querySelector('svg'));
  function offerRetry(text) {
    if (!boot.isConnected || boot.dataset.closing || boot.querySelector('button')) return;
    label.textContent = text;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = tr ? 'Yeniden dene' : 'Try again';
    button.onclick = () => window.location.reload();
    label.after(button);
  }
  const slow = setTimeout(() => offerRetry(tr ? 'Bağlantın yavaş görünüyor. Yüklenmeye devam ediyor…' : 'Your connection looks slow. Still loading…'), 12000);
  function onError(event) {
    if (event.target?.tagName === 'SCRIPT') offerRetry(tr ? 'Sayfa yüklenemedi. İnternetini kontrol edip yeniden dene.' : 'The page could not be loaded. Check your connection and try again.');
  }
  window.addEventListener('error', onError, true);
  window.stopPathoraBoot = () => { stop(); clearTimeout(slow); window.removeEventListener('error', onError, true); };
}
