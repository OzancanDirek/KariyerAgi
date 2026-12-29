import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { Back, Head } from '../../../design/ui.jsx';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { careerToForm, careerToPayload, initialCareerForm } from './CareerProfileFields.jsx';
import catalog from '../../../data/roles.json';
import { roleTitle, storedRoleTitle } from '../../../shared/i18n/catalogName.js';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { Button } from '../../../shared/ui/Button.jsx';

const models = [
  { value: 'uzaktan', label: 'Uzaktan', description: 'İstediğin yerden çalışma esnekliği' },
  { value: 'hibrit', label: 'Hibrit', description: 'Ofis ve uzaktan çalışma bir arada' },
  { value: 'ofis', label: 'Ofis / Yerinde', description: 'Şirket lokasyonunda çalışma' },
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
  return <div><dt>{label}</dt><dd className="pre">{children || i18n.t('Henüz belirtilmedi')}</dd></div>;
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

  return <main className="in">
    <Back onClick={onProfile}>{i18n.t('Kariyer profiline dön')}</Back>
    <Head title={i18n.t('Kariyer Hedeflerim')} text={i18n.t('Hedeflediğin pozisyonu ve çalışma tercihlerini belirle.')} />
    {loading && <PathoraLoader message={i18n.t('Kariyer hedeflerin yükleniyor…')} />}
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}
    {saved && <p role="status" className="msg ok mb-4">{i18n.t('Kariyer hedeflerin kaydedildi.')}</p>}
    {loaded && <div className="goal">
      <ValidatedForm onSubmit={saveGoals} validate={validate} failure={failure} className="card stack g22">
        <div className="f"><label htmlFor="goal-title">{i18n.t('Hedeflenen meslek veya pozisyon')}</label>
          <input name="targetTitle" id="goal-title" list="career-goal-positions" value={form.targetTitle} maxLength={150} placeholder={i18n.t('Örn. Frontend Geliştirici')} onChange={(event) => updateField('targetTitle', event.target.value)} /><FieldError name="targetTitle" />
          <datalist id="career-goal-positions">{catalog.roles.map((role) => <option key={role.id} value={i18n.language === 'en' ? role.en : role.tr} />)}</datalist></div>
        <div role="group" aria-labelledby="goal-models" className="f"><span id="goal-models">{i18n.t('Tercih edilen çalışma modeli')}</span>
          <div className="pick3">{models.map(({ value, label, description }) => <button key={value} type="button" className="optc" aria-pressed={form.workModels.includes(value)} onClick={() => toggleModel(value)}><b>{i18n.t(label)}</b><span className="sm dim">{i18n.t(description)}</span></button>)}</div>
          <span className="hint">{i18n.t('Birden fazla model seçebilirsin.')}</span></div>
        <div className="two">
          <div className="f"><label htmlFor="goal-industry">{i18n.t('İlgi duyulan sektör')}</label><input name="targetIndustry" id="goal-industry" list="career-goal-sectors" value={form.targetIndustry} maxLength={150} placeholder={i18n.t('Sektör seç veya yaz')} onChange={(event) => updateField('targetIndustry', event.target.value)} /><FieldError name="targetIndustry" /><datalist id="career-goal-sectors">{sectors.map((sector) => <option key={sector} value={i18n.t(sector)} />)}</datalist></div>
          <div className="f"><label htmlFor="goal-locations">{i18n.t('Çalışılmak istenen konum')}</label><input name="preferredLocationsText" id="goal-locations" value={form.preferredLocationsText} placeholder={i18n.t('İstanbul, Ankara')} onChange={(event) => updateField('preferredLocationsText', event.target.value)} /><FieldError name="preferredLocationsText" /><span className="hint">{i18n.t('Birden fazla konumu virgülle ayırabilirsin.')}</span></div>
        </div>
        <div role="group" aria-labelledby="goal-level" className="f"><span id="goal-level">{i18n.t('Hedef kıdem / deneyim seviyesi')}</span>
          <div className="row wrap">{levels.map(({ value, label }) => <button key={value} type="button" className="chip" aria-pressed={form.targetSeniority === value} onClick={() => updateField('targetSeniority', form.targetSeniority === value ? '' : value)}>{i18n.t(label)}</button>)}</div>
          {form.targetSeniority && <span className="hint">{i18n.t(levels.find((level) => level.value === form.targetSeniority)?.description ?? '')}</span>}</div>
        <div className="f"><label htmlFor="goal-notes">{i18n.t('Kariyer vizyonu ve beklentiler')}</label><textarea name="careerNotes" id="goal-notes" value={form.careerNotes} maxLength={2000} placeholder={i18n.t('Kariyerinde neyi başarmak istiyorsun?')} onChange={(event) => updateField('careerNotes', event.target.value)} /><FieldError name="careerNotes" /><span className="hint">{form.careerNotes.length}/2000</span></div>
        <FormFailure failure={failure} />
        <Button type="submit" variant="accent" isLoading={saving} className="self">{i18n.t('Hedeflerimi kaydet')}</Button>
      </ValidatedForm>
      <aside className="card on stickcol"><h2>{i18n.t('Canlı Hedef Özeti')}</h2><dl className="list kv sec1"><SummaryItem label={i18n.t('Hedef pozisyon')}>{form.targetTitle}</SummaryItem><SummaryItem label={i18n.t('Sektör')}>{form.targetIndustry}</SummaryItem><SummaryItem label={i18n.t('Çalışma şekli')}>{selectedModels}</SummaryItem><SummaryItem label={i18n.t('Tercih edilen konum')}>{form.preferredLocationsText}</SummaryItem><SummaryItem label={i18n.t('Hedef kıdem')}>{selectedLevel}</SummaryItem><SummaryItem label={i18n.t('Kariyer vizyonu')}>{form.careerNotes}</SummaryItem></dl><p className="sub sm sec1">{i18n.t('Özet, formdaki değişiklikleri anında gösterir. Kaydet düğmesiyle hedeflerini güncellersin.')}</p></aside>
    </div>}
  </main>;
}
