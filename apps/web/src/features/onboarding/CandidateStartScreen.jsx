import i18n from '../../i18n.js';
import { LanguageSwitch } from '../../shared/ui/LanguageSwitch.jsx';
import { useEffect, useState } from 'react';
import { Brand } from '../../design/CandidateShell.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { cvApi } from '../profile/api/cvApi.js';
import { skillsApi } from '../skills/skillsApi.js';

const steps = [
  { key: 'goal', title: 'Hedef mesleğini belirle', detail: 'Yol haritanı kişiselleştirmek için hedeflediğin pozisyonu kaydet.', screen: 'career-goals', icon: 'aim' },
  { key: 'cv', title: 'CV dosyanı ekle', detail: 'PDF özgeçmişini hesabına yükle. Yapay zekâ analizi isteğe bağlıdır.', screen: 'records-cv', icon: 'cv' },
  { key: 'skills', title: 'Becerilerini seç', detail: 'Sahip olduğun becerileri işaretle; gelişim önerileri buna göre hazırlanır.', screen: 'skill-map', icon: 'tree' },
];

export function CandidateStartScreen({ runAuthenticated, onNavigate, onLogout, onComplete }) {
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      runAuthenticated(careerProfileApi.getCareerProfile),
      runAuthenticated(cvApi.list),
      runAuthenticated(skillsApi.getMap),
    ]).then(([profile, cvs, skills]) => {
      if (!active) { return; }
      if ([profile, cvs, skills].some((result) => result.status === 'rejected')) {
        setError(i18n.language === 'en' ? 'The steps could not be loaded. Refresh the page and try again.' : 'Başlangıç adımları yüklenemedi. Sayfayı yenileyip tekrar dene.');
        return;
      }
      setDone({ goal: Boolean(profile.value.targetTitle?.trim()), cv: cvs.value.length > 0, skills: skills.value.skills.some((skill) => skill.selected) });
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  async function finish() {
    setSaving(true);
    setError('');
    try {
      await runAuthenticated(careerProfileApi.completeInitialSetup);
      onComplete();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  const completed = done ? Object.values(done).filter(Boolean).length : 0;
  return <div className="outer">
    <header className="head"><Brand /><span className="grow" /><LanguageSwitch /><button type="button" onClick={onLogout} className="btn g sm outbtn"><Ic n="out" s={20} /><span>{i18n.t("Çıkış yap")}</span></button></header>
    <main className="in">
      <div className="ph"><h1>{i18n.t("Kariyer yolculuğunu başlat")}</h1><p className="sub">{i18n.t("Hedefini, özgeçmişini ve becerilerini ekle. Tamamladıktan sonra bu ekran kapanır; bilgilerini dilediğin zaman ilgili sayfalardan düzenleyebilirsin.")}</p></div>
      <p><b>{done ? (i18n.language === 'en' ? `${completed} of 3 steps completed` : `${completed} / 3 adım tamamlandı`) : i18n.t("Adımlar yükleniyor…")}</b></p>
      <div className="segs te sec1" aria-hidden="true">{steps.map(({ key }, index) => <i key={key} className={index < completed ? 'x' : ''} />)}</div>
      {error && <p role="alert" className="msg bad sec1">{error}</p>}
      <ol className="acc">{steps.map(({ key, title, detail, screen, icon }, index) => <li key={key} className={done?.[key] ? 'd' : ''}><section className="ah startstep"><span className="dot">{done?.[key] ? <Ic n="ok" /> : index + 1}</span><span className="row"><Ic n={icon} s={26} /><span><h2 className="h3">{i18n.t(title)}</h2><span className="sm dim">{i18n.t(detail)}</span></span></span><span className={`tag ${done?.[key] ? 'ok' : ''}`}>{done?.[key] ? i18n.t("Tamamlandı") : i18n.t("Bekliyor")}</span><button type="button" disabled={!done} onClick={() => onNavigate(screen)} className="btn g sm">{done?.[key] ? i18n.t("Görüntüle") : i18n.t("Başla")} <Go /></button></section></li>)}</ol>
      {done && completed === 3 && <button type="button" onClick={finish} disabled={saving} className="btn a">{saving ? i18n.t("Tamamlanıyor…") : i18n.t("Kurulumu tamamla ve panele geç")} <Go /></button>}
    </main>
  </div>;
}
