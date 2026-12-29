import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Brand } from '../../design/CandidateShell.jsx';
import { Scene } from '../../design/Scene.jsx';
import { LanguageSwitch } from './LanguageSwitch.jsx';

// Sol panelde sırayla görünen hedef roller. Beceri adları alanlar arası ortak araçlardır.
const careers = [
  { tr: 'Pazarlama Uzmanı', en: 'Marketing Specialist', skills: ['Google Ads', 'Excel', 'SEO'] },
  { tr: 'İnşaat Mühendisi', en: 'Civil Engineer', skills: ['Primavera', 'AutoCAD', 'Revit'] },
  { tr: 'Grafik Tasarımcı', en: 'Graphic Designer', skills: ['InDesign', 'Photoshop', 'Figma'] },
  { tr: 'Finans Analisti', en: 'Financial Analyst', skills: ['SQL', 'Excel', 'Power BI'] },
  { tr: 'Yazılım Geliştirici', en: 'Software Developer', skills: ['Docker', 'Git', 'REST API'] },
];

function RouteScene() {
  const { t, i18n } = useTranslation();
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let swap = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setLeaving(true);
      swap = window.setTimeout(() => { setIndex((current) => (current + 1) % careers.length); setLeaving(false); }, 260);
    }, 3600);
    return () => { window.clearInterval(timer); window.clearTimeout(swap); };
  }, []);
  const career = careers[index];
  const goal = i18n.language === 'en' ? career.en : career.tr;
  const hide = leaving ? ' sw1' : '';
  return <>
    <Scene name="hero" tone="dark" eager label={`${t('Hedef rol')}: ${goal}`}>
      <span className={`lb cvx${hide}`} data-pin="0">{career.skills[0]}</span>
      <span className={`lb own${hide}`} data-pin="1">{career.skills[1]}</span>
      <span className={`lb own${hide}`} data-pin="2">{career.skills[2]}</span>
      <span className={`lb gl${hide}`} data-pin="5">{goal}</span>
    </Scene>
    <ul className="legend"><li className="own">{t('Kayıtlı')}</li><li className="cvx">{t('CV keşfi')}</li><li className="gl">{t('Hedef rol')}</li></ul>
  </>;
}

/** Giriş, kayıt ve şifre ekranlarının ortak düzeni: solda 3D rota, sağda form. */
export function AuthFrame({ isEmployer, onToggleEmployer, switchLabel, heading, supportingText, brandHeading, brandText, footer, children }) {
  const { t } = useTranslation();
  return <main className="auth">
    <section className="on"><div className="stick">
      <Brand />
      <div className="say"><p className="authsay">{t(brandHeading)}</p><p className="sub">{t(brandText)}</p></div>
      <RouteScene />
    </div></section>
    <section className="side2">
      <div className="topbar">
        {onToggleEmployer && <button type="button" onClick={onToggleEmployer} className="btn g sm" data-employer={isEmployer || undefined}>{t(switchLabel)}</button>}
        <LanguageSwitch />
      </div>
      <div className="authform">
        <div className="stack hd"><h1>{t(heading)}</h1><p className="sub">{t(supportingText)}</p></div>
        {children}
        {footer}
      </div>
    </section>
  </main>;
}
