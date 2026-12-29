import { Component } from 'react';
import i18n from '../../i18n.js';
import { candidateDesign } from '../../design/mode.js';
import { closeBoot } from './loader/bootScreen.js';

/** Bir ekran beklenmedik biçimde hata verirse yalnız o ekranın yerine uyarı gösterir; menü ve diğer sayfalar çalışmaya devam eder. */
export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() { closeBoot(); }

  render() {
    if (!this.state.failed) return this.props.children;
    const en = i18n.language === 'en';
    if (candidateDesign()) return <main className="in"><div className="ph"><h1>{en ? 'This page could not be opened' : 'Bu sayfa açılamadı'}</h1><p className="sub">{en ? 'Your information is safe. Reload the page or continue from another section.' : 'Bilgilerin güvende. Sayfayı yenile veya başka bir bölümden devam et.'}</p></div><button type="button" onClick={() => window.location.reload()} className="btn a">{en ? 'Reload the page' : 'Sayfayı yenile'}</button></main>;
    return <main className="mx-auto max-w-3xl px-5 py-16 text-ink sm:px-8">
      <h1 className="font-display text-3xl font-semibold">{en ? 'This page could not be opened' : 'Bu sayfa açılamadı'}</h1>
      <p className="mt-3 text-lg leading-8 text-muted">{en ? 'Your information is safe. Reload the page or continue from another section.' : 'Bilgilerin güvende. Sayfayı yenile veya başka bir bölümden devam et.'}</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex min-h-12 items-center rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{en ? 'Reload the page' : 'Sayfayı yenile'}</button>
    </main>;
  }
}
