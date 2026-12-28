import i18n from '../../i18n.js';
import { LanguageSwitch } from '../../shared/ui/LanguageSwitch.jsx';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, FileText, LogOut, Network, Target } from 'lucide-react';
import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { cvApi } from '../profile/api/cvApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { Logo } from '../../shared/ui/Logo.jsx';

const steps = [
  { key: 'goal', title: 'Hedef mesleğini belirle', detail: 'Yol haritanı kişiselleştirmek için hedeflediğin pozisyonu kaydet.', screen: 'career-goals', icon: Target },
  { key: 'cv', title: 'CV dosyanı ekle', detail: 'PDF özgeçmişini hesabına yükle. Yapay zekâ analizi isteğe bağlıdır.', screen: 'records-cv', icon: FileText },
  { key: 'skills', title: 'Becerilerini seç', detail: 'Sahip olduğun becerileri işaretle; gelişim önerileri buna göre hazırlanır.', screen: 'skill-map', icon: Network },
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
  return <div className="min-h-screen bg-wash text-ink">
    <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8"><Logo size="sm" /><div className="flex items-center gap-2"><LanguageSwitch /><button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-muted"><LogOut size={17} />{i18n.t("Çıkış yap")}</button></div></div></header>
    <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8"><div className="page-in border-b-2 border-ink pb-6"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t("Kariyer yolculuğunu başlat")}</h1><p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Hedefini, özgeçmişini ve becerilerini ekle. Tamamladıktan sonra bu ekran kapanır; bilgilerini dilediğin zaman ilgili sayfalardan düzenleyebilirsin.")}</p><p className="mt-6 text-sm font-semibold text-ink">{done ? (i18n.language === 'en' ? `${completed} of 3 steps completed` : `${completed} / 3 adım tamamlandı`) : i18n.t("Adımlar yükleniyor…")}</p><div className="mt-3 h-1.5 max-w-xl overflow-hidden bg-wash"><div className="h-full bg-accent" style={{ width: `${completed / 3 * 100}%` }} /></div></div>
      {error && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-amber-900">{error}</p>}
      <div className="mt-7 grid gap-4">{steps.map(({ key, title, detail, screen, icon: Icon }, index) => <section key={key} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6"><span className={`flex h-12 w-12 items-center justify-center rounded-xl ${done?.[key] ? 'bg-ok-bg text-ok' : 'bg-wash text-ink'}`}><Icon size={23} /></span><div className="min-w-0 flex-1"><p className="text-xs font-bold text-soft">{i18n.t("Adım")} {index + 1}</p><h2 className="mt-1 text-lg font-bold text-ink">{i18n.t(title)}</h2><p className="mt-1 text-sm text-muted">{i18n.t(detail)}</p></div><span className="flex items-center gap-1 text-sm font-semibold text-ok">{done?.[key] ? <><CheckCircle2 size={17} />{i18n.t("Tamamlandı")}</> : <><Circle size={17} />{i18n.t("Bekliyor")}</>}</span><button type="button" disabled={!done} onClick={() => onNavigate(screen)} className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-50">{done?.[key] ? i18n.t("Görüntüle") : i18n.t("Başla")} <ArrowRight size={16} /></button></section>)}</div>
      {done && completed === 3 && <button type="button" onClick={finish} disabled={saving} className="mt-7 rounded-xl bg-ink px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? i18n.t("Tamamlanıyor…") : i18n.t("Kurulumu tamamla ve panele geç")}</button>}
    </main>
  </div>;
}
