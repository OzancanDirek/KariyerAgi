import i18n from '../../i18n.js';

// Değişen form kendini data-dirty="true" ile işaretler (ValidatedForm ve CV hazırlama ekranı).
const MARK = '[data-dirty="true"]';

export const hasUnsavedChanges = (root = document) => Boolean(root?.querySelector(MARK));

export function forgetUnsavedChanges() {
  for (const element of document.querySelectorAll(MARK)) element.dataset.dirty = 'false';
}

export const unsavedText = () => i18n.language === 'en'
  ? { title: 'You have unsaved changes', message: 'If you leave now, what you typed will be lost.', stay: 'Keep editing', leave: 'Leave without saving' }
  : { title: 'Kaydedilmemiş değişikliklerin var', message: 'Şimdi çıkarsan yazdıkların kaybolur.', stay: 'Düzenlemeye devam et', leave: 'Kaydetmeden çık' };
