import { useTranslation } from 'react-i18next';

export function LanguageSwitch() {
  const { i18n } = useTranslation();
  return <div className="seg" role="group" aria-label="Language / Dil">{['tr', 'en'].map((language) => <button key={language} type="button" lang={language} aria-pressed={i18n.language === language} onClick={() => i18n.changeLanguage(language)}>{language.toUpperCase()}</button>)}</div>;
}
