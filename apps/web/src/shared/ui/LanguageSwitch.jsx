import { useTranslation } from 'react-i18next';
import { candidateDesign } from '../../design/mode.js';

export function LanguageSwitch() {
  const { i18n } = useTranslation();
  if (candidateDesign()) return <div className="seg" role="group" aria-label="Language / Dil">{['tr', 'en'].map((language) => <button key={language} type="button" lang={language} aria-pressed={i18n.language === language} onClick={() => i18n.changeLanguage(language)}>{language.toUpperCase()}</button>)}</div>;
  return <div className="inline-flex rounded-lg border border-line bg-surface p-1 text-xs font-bold" role="group" aria-label="Language / Dil">
    {['tr', 'en'].map((language) => <button key={language} type="button" lang={language} aria-pressed={i18n.language === language} onClick={() => i18n.changeLanguage(language)} className={`rounded-md px-2.5 py-1.5 ${i18n.language === language ? 'bg-ink text-white' : 'text-muted hover:bg-wash'}`}>{language.toUpperCase()}</button>)}
  </div>;
}
