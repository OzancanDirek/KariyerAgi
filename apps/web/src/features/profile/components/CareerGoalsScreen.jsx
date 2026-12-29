import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Home, Laptop, Save } from 'lucide-react';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { careerToForm, careerToPayload, initialCareerForm } from './CareerProfileFields.jsx';
import catalog from '../../../data/roles.json';
import { roleTitle, storedRoleTitle } from '../../../shared/i18n/catalogName.js';
import { fieldClass } from './profileFormStyles.js';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { Button } from '../../../shared/ui/Button.jsx';

const models = [
  { value: 'uzaktan', label: 'Uzaktan', description: 'İstediğin yerden çalışma esnekliği', icon: Home },
  { value: 'hibrit', label: 'Hibrit', description: 'Ofis ve uzaktan çalışma bir arada', icon: Laptop },
  { value: 'ofis', label: 'Ofis / Yerinde', description: 'Şirket lokasyonunda çalışma', icon: Building2 },
];
const levels = [
  { value: 'stajyer', label: 'Stajyer', description: 'İlk iş deneyimi' },
  { value: 'baslangic', label: 'Junior', description: 'Kariyerinin ilk yılları' },
  { value: 'orta', label: 'Orta (Mid-level)', description: 'Deneyimli uzman' },
  { value: 'kidemli', label: 'Kıdemli', description: 'Kıdemli uzman' },
  { value: 'lider', label: 'Lider', description: 'Ekip / teknik lider' },
];
const sectors = ['Teknoloji & Yazılım', 'Finans', 'Sağlık', 'Eğitim', 'E-Ticaret', 'Oyun', 'Sigorta', 'Üretim'];

function SummaryItem({ label, children }) {
  return <div className="border-b border-line py-4 last:border-0"><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-base font-semibold text-ink">{children || <span className="font-normal text-soft">{i18n.t("Henüz belirtilmedi")}</span>}</dd></div>;
}

function Row({ id, title, hint, children }) {
  return <div role="group" aria-labelledby={id} className="grid gap-x-10 gap-y-3 border-t border-line py-7 md:grid-cols-[210px_minmax(0,1fr)]">
    <div><p id={id} className="text-base font-semibold text-ink">{title}</p>{hint && <p className="mt-1 text-sm leading-6 text-muted">{hint}</p>}</div>
    <div className="min-w-0">{children}</div>
  </div>;
}

const toForm = (profile) => { const form = careerToForm(profile); return { ...form, targetTitle: roleTitle(form.targetTitle) }; };

export function CareerGoalsScreen({ runAuthenticated, onProfile, onTargetChanged }) {
  const [form, setForm] = useState(initialCareerForm);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [saved, setSaved] = useState(false);
  const savedTitle = useRef('');

  useEffect(() => {
    let active = true;
    async function loadGoals() {
      try {
        const result = await runAuthenticated(careerProfileApi.getCareerProfile);
        if (active) {
          setForm(toForm(result));
          savedTitle.current = result.targetTitle ?? '';
          setLoaded(true);
        }
      } catch (failure) {
        if (active) {
          setError(failure.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadGoals();
    return () => {
      active = false;
    };
  }, []);

  // Dil değişince katalogdaki mesleğin adı da değişir; kişinin kendi yazdığı ad aynı kalır.
  useEffect(() => { setForm((current) => ({ ...current, targetTitle: roleTitle(current.targetTitle) })); }, [i18n.language]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function toggleModel(value) {
    updateField('workModels', form.workModels.includes(value)
      ? form.workModels.filter((model) => model !== value)
      : [...form.workModels, value]);
  }

  function validate() {
    const locations = form.preferredLocationsText.split(',').map((item) => item.trim()).filter(Boolean);
    return locations.length > 10 || locations.some((item) => item.length > 150)
      ? { preferredLocationsText: i18n.language === 'en' ? 'Enter up to 10 locations, separated by commas.' : 'Virgülle ayırarak en fazla 10 konum yaz.' }
      : {};
  }

  async function saveGoals(event) {
    event.preventDefault();
    setSaving(true);
    setFailure(null);
    setSaved(false);
    try {
      const result = await runAuthenticated((token) => careerProfileApi.updateCareerProfile(token, careerToPayload({ ...form, targetTitle: storedRoleTitle(form.targetTitle) })));
      setForm(toForm(result));
      // Yeni hedef; yol haritası ve beceri ekranında önceden seçilmiş rolün yerine geçer.
      if ((result.targetTitle ?? '') !== savedTitle.current) onTargetChanged?.();
      savedTitle.current = result.targetTitle ?? '';
      setSaved(true);
    } catch (cause) {
      setFailure(cause);
    } finally {
      setSaving(false);
    }
  }

  const selectedModels = form.workModels.map((value) => models.find((model) => model.value === value)?.label || value).map((label) => i18n.t(label)).join(', ');
  const selectedLevel = i18n.t(levels.find((level) => level.value === form.targetSeniority)?.label ?? '');

  const segment = (selected, center = false) => `px-4 py-3 text-left transition-colors ${center ? 'text-center text-sm font-semibold' : ''} ${selected ? 'bg-ink text-white' : 'bg-surface text-ink hover:bg-wash'}`;

  return (
    <div className="page-in text-ink">
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <div className="mb-10"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t('Kariyer Hedeflerim')}</h1><p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Hedeflediğin pozisyonu ve çalışma tercihlerini belirle.")}</p></div>
        {loading && <p role="status" className="py-4 text-sm text-muted">{i18n.t("Kariyer hedeflerin yükleniyor...")}</p>}
        {error && <p role="alert" className="mb-5 rounded-md border border-danger/40 bg-danger-bg p-5 text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="mb-5 flex items-center gap-2 rounded-md border border-ok/40 bg-ok-bg p-4 text-sm text-ok"><CheckCircle2 size={17} />{i18n.t("Kariyer hedeflerin kaydedildi.")}</p>}
        {loaded && <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_320px]">
          <ValidatedForm onSubmit={saveGoals} validate={validate} failure={failure}>
            <div className="border-t-2 border-ink pt-4"><h2 className="font-display text-xl font-semibold text-ink">{i18n.t("Kariyer Hedefi Belirleme")}</h2><p className="mt-2 text-base leading-7 text-muted">{i18n.t("Hedeflediğin rolü ve tercihlerini burada güncelleyebilirsin.")}</p></div>
            <div className="mt-6">
              <div className="grid gap-x-10 gap-y-3 border-t border-line py-7 md:grid-cols-[210px_minmax(0,1fr)]">
                <label htmlFor="goal-title" className="text-base font-semibold text-ink">{i18n.t("Hedeflenen meslek veya pozisyon")}</label>
                <div className="min-w-0">
                  <input name="targetTitle" id="goal-title" className={fieldClass.replace('mt-2 ', '')} list="career-goal-positions" value={form.targetTitle} maxLength={150} placeholder={i18n.t("Örn. Frontend Geliştirici")} onChange={(event) => updateField('targetTitle', event.target.value)} /><FieldError name="targetTitle" />
                  <datalist id="career-goal-positions">{catalog.roles.map((role) => <option key={role.id} value={i18n.language === 'en' ? role.en : role.tr} />)}</datalist>
                </div>
              </div>
              <Row id="goal-models" title={i18n.t("Tercih edilen çalışma modeli")} hint={i18n.t("Birden fazla model seçebilirsin.")}>
                <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong sm:grid-cols-3">{models.map(({ value, label, description, icon: Icon }) => { const selected = form.workModels.includes(value); return <button key={value} type="button" aria-pressed={selected} onClick={() => toggleModel(value)} className={segment(selected)}><span className="flex items-center gap-2 text-base font-semibold"><Icon size={18} aria-hidden="true" />{i18n.t(label)}{selected && <CheckCircle2 size={16} className="ml-auto" aria-hidden="true" />}</span><span className={`mt-1 block text-sm leading-5 ${selected ? 'text-white/80' : 'text-muted'}`}>{i18n.t(description)}</span></button>; })}</div>
              </Row>
              <div className="grid gap-x-10 gap-y-5 border-t border-line py-7 md:grid-cols-[210px_minmax(0,1fr)]">
                <label htmlFor="goal-industry" className="text-base font-semibold text-ink">{i18n.t("İlgi duyulan sektör")}</label>
                <div className="min-w-0"><input name="targetIndustry" id="goal-industry" className={fieldClass.replace('mt-2 ', '')} list="career-goal-sectors" value={form.targetIndustry} maxLength={150} placeholder={i18n.t("Sektör seç veya yaz")} onChange={(event) => updateField('targetIndustry', event.target.value)} /><FieldError name="targetIndustry" /><datalist id="career-goal-sectors">{sectors.map((sector) => <option key={sector} value={i18n.t(sector)} />)}</datalist></div>
              </div>
              <div className="grid gap-x-10 gap-y-3 border-t border-line py-7 md:grid-cols-[210px_minmax(0,1fr)]">
                <label htmlFor="goal-locations" className="text-base font-semibold text-ink">{i18n.t("Çalışılmak istenen konum")}</label>
                <div className="min-w-0"><input name="preferredLocationsText" id="goal-locations" className={fieldClass.replace('mt-2 ', '')} value={form.preferredLocationsText} placeholder={i18n.t("İstanbul, Ankara")} onChange={(event) => updateField('preferredLocationsText', event.target.value)} /><FieldError name="preferredLocationsText" /><p className="mt-2 text-sm text-muted">{i18n.t("Birden fazla konumu virgülle ayırabilirsin.")}</p></div>
              </div>
              <Row id="goal-level" title={i18n.t("Hedef kıdem / deneyim seviyesi")}>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong sm:grid-cols-5">{levels.map(({ value, label }) => { const selected = form.targetSeniority === value; return <button key={value} type="button" aria-pressed={selected} onClick={() => updateField('targetSeniority', selected ? '' : value)} className={segment(selected, true)}>{i18n.t(label)}</button>; })}</div>
                {form.targetSeniority && <p className="mt-3 text-sm text-muted">{i18n.t(levels.find((level) => level.value === form.targetSeniority)?.description ?? '')}</p>}
              </Row>
              <div className="grid gap-x-10 gap-y-3 border-t border-line py-7 md:grid-cols-[210px_minmax(0,1fr)]">
                <label htmlFor="goal-notes" className="text-base font-semibold text-ink">{i18n.t("Kariyer vizyonu ve beklentiler")}</label>
                <div className="min-w-0"><textarea name="careerNotes" id="goal-notes" className={`${fieldClass.replace('mt-2 ', '')} min-h-32 resize-y`} value={form.careerNotes} maxLength={2000} placeholder={i18n.t("Kariyerinde neyi başarmak istiyorsun?")} onChange={(event) => updateField('careerNotes', event.target.value)} /><FieldError name="careerNotes" /><span className="mt-1 block text-right text-sm text-soft">{form.careerNotes.length}/2000</span></div>
              </div>
            </div>
            <FormFailure failure={failure} />
            <div className="border-t-2 border-ink pt-6"><Button type="submit" isLoading={saving} size="lg" className="gap-2"><Save size={18} />{i18n.t("Hedeflerimi kaydet")}</Button></div>
          </ValidatedForm>
          <aside className="border-t-2 border-ink pt-4 xl:sticky xl:top-6"><h2 className="font-display text-xl font-semibold text-ink">{i18n.t("Canlı Hedef Özeti")}</h2><dl className="mt-2"><SummaryItem label={i18n.t("Hedef pozisyon")}>{form.targetTitle}</SummaryItem><SummaryItem label={i18n.t("Sektör")}>{form.targetIndustry}</SummaryItem><SummaryItem label={i18n.t("Çalışma şekli")}>{selectedModels}</SummaryItem><SummaryItem label={i18n.t('Tercih edilen konum')}>{form.preferredLocationsText}</SummaryItem><SummaryItem label={i18n.t("Hedef kıdem")}>{selectedLevel}</SummaryItem><SummaryItem label={i18n.t('Kariyer vizyonu')}>{form.careerNotes}</SummaryItem></dl><p className="mt-5 text-sm leading-6 text-muted">{i18n.t("Özet, formdaki değişiklikleri anında gösterir. Kaydet düğmesiyle hedeflerini güncellersin.")}</p></aside>
        </div>}
        <button type="button" onClick={onProfile} className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} />{i18n.t("Kariyer profiline dön")}</button>
      </main>
    </div>
  );
}
