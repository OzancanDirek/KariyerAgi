import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Trash2, Upload, UserRound } from 'lucide-react';
import { profileApi } from '../api/profileApi.js';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { CareerProfileFields, careerLinkProblems, careerToForm, careerToPayload, initialCareerForm } from './CareerProfileFields.jsx';
import { fieldClass } from './profileFormStyles.js';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../../shared/forms/apiFieldErrors.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { useProfilePhoto } from '../hooks/useProfilePhoto.js';
import { photoSelectionError, prepareProfilePhoto } from '../utils/prepareProfilePhoto.js';

const emptyForm = { firstName: '', lastName: '', phone: '', location: '', photoUrl: '' };

function toForm(profile) {
  return {
    firstName: profile.firstName || '',
    lastName: profile.lastName || '',
    phone: profile.phone || '',
    location: profile.location || '',
    photoUrl: profile.photoUrl || '',
  };
}

function PersonalFields({ profile, form, updateField, photoSource, selectedPhoto, selectPhoto, photoInput, uploadPhoto, deletePhoto, uploadingPhoto, photoNotice, photoError }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6 md:p-9 space-y-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium">{i18n.t("Ad")} <span className="text-danger">*</span><input name="firstName" className={fieldClass} value={form.firstName} maxLength={100} required autoComplete="given-name" onChange={(event) => updateField('firstName', event.target.value)} /><FieldError name="firstName" /></label>
          <label className="block text-sm font-medium">{i18n.t("Soyad")} <span className="text-danger">*</span><input name="lastName" className={fieldClass} value={form.lastName} maxLength={100} required autoComplete="family-name" onChange={(event) => updateField('lastName', event.target.value)} /><FieldError name="lastName" /></label>
        </div>
        <label className="block text-sm font-medium">{i18n.t('E-posta adresi')}<input className={`${fieldClass} bg-wash text-muted`} value={profile.email || ''} readOnly aria-readonly="true" /><span className="mt-2 block text-xs font-normal text-soft">{i18n.t("E-posta adresin giriş hesabına bağlıdır.")}</span></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium">{i18n.t("Telefon")}<input name="phone" className={fieldClass} value={form.phone} maxLength={30} autoComplete="tel" placeholder="+90 5xx xxx xx xx" onChange={(event) => updateField('phone', event.target.value)} /><FieldError name="phone" /></label>
          <label className="block text-sm font-medium">{i18n.t("Konum")}<input name="location" className={fieldClass} value={form.location} maxLength={150} autoComplete="address-level2" placeholder={i18n.t("İstanbul, Türkiye")} onChange={(event) => updateField('location', event.target.value)} /><FieldError name="location" /></label>
        </div>
        <div className="rounded-xl border border-line bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink">{i18n.t("Profil fotoğrafı")}</h3>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink text-white">
              {photoSource ? <img src={photoSource} alt={i18n.t("Profil fotoğrafı önizlemesi")} className="h-full w-full object-cover" /> : <UserRound size={30} />}
            </div>
            <div className="min-w-0 flex-1">
              <input ref={photoInput} aria-label={i18n.t("Profil fotoğrafı seç")} type="file" accept="image/jpeg,image/png" onChange={(event) => selectPhoto(event.target.files?.[0] || null)} className="block w-full max-w-sm text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-wash file:px-3 file:py-2 file:font-semibold file:text-ink" />
              <p className="mt-2 text-xs text-soft">{i18n.t("JPG veya PNG · büyük fotoğraflar otomatik küçültülür")}</p>
              {selectedPhoto && <p className="mt-1 truncate text-sm font-medium text-ink">{i18n.t("Seçilen:")} {selectedPhoto.name}</p>}
              {photoError && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{photoError}</p>}
              {photoNotice && <p role="status" className="mt-2 text-xs font-medium text-ok">{photoNotice}</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" onClick={uploadPhoto} disabled={!selectedPhoto || uploadingPhoto}><Upload size={16} />{uploadingPhoto ? i18n.t("Yükleniyor...") : i18n.t("Fotoğrafı yükle")}</Button>
            {(profile.hasUploadedPhoto || profile.photoUrl) && <Button type="button" variant="secondary" onClick={deletePhoto} disabled={uploadingPhoto}><Trash2 size={16} />{i18n.t("Fotoğrafı kaldır")}</Button>}
          </div>
        </div>
    </section>
  );
}

export function PersonalProfileScreen({ runAuthenticated, onBack }) {
  const [personal, setPersonal] = useState(null);
  const [career, setCareer] = useState(null);
  const [personalForm, setPersonalForm] = useState(emptyForm);
  const [careerForm, setCareerForm] = useState(initialCareerForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [saved, setSaved] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoNotice, setPhotoNotice] = useState('');
  const photoInput = useRef(null);
  const photoSource = useProfilePhoto(personal, runAuthenticated, selectedPhoto);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const person = await runAuthenticated(profileApi.getProfile);
        const candidate = await runAuthenticated(careerProfileApi.getCareerProfile);
        if (active) {
          setPersonal(person);
          setCareer(candidate);
          setPersonalForm(toForm(person));
          setCareerForm(careerToForm(candidate));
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
    load();
    return () => { active = false; };
  }, []);

  function updatePersonal(field, value) {
    setPersonalForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function updateCareer(field, value) {
    setCareerForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function selectPhoto(file) {
    setPhotoNotice('');
    setPhotoError('');
    if (!file) {
      setSelectedPhoto(null);
      return;
    }

    const validationError = photoSelectionError(file);
    if (validationError) {
      setSelectedPhoto(null);
      setPhotoError(validationError);
      if (photoInput.current) {
        photoInput.current.value = '';
      }
      return;
    }

    setSelectedPhoto(file);
  }

  async function uploadPhoto() {
    if (!selectedPhoto) {
      return;
    }
    setPhotoError('');
    setUploadingPhoto(true);
    try {
      const prepared = await prepareProfilePhoto(selectedPhoto);
      const updated = await runAuthenticated((token) => profileApi.uploadPhoto(token, prepared.file));
      setPersonal({ ...updated, photoVersion: Date.now() });
      setPersonalForm(toForm(updated));
      setSelectedPhoto(null);
      setPhotoNotice(i18n.t(prepared.optimized ? 'Fotoğraf küçültülerek yüklendi.' : 'Fotoğraf yüklendi.'));
      if (photoInput.current) {
        photoInput.current.value = '';
      }
    } catch (failure) {
      setPhotoError(failure.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function deletePhoto() {
    setPhotoError('');
    setPhotoNotice('');
    setUploadingPhoto(true);
    try {
      const updated = await runAuthenticated(profileApi.deletePhoto);
      setPersonal(updated);
      setPersonalForm(toForm(updated));
      setSelectedPhoto(null);
      if (photoInput.current) {
        photoInput.current.value = '';
      }
    } catch (failure) {
      setPhotoError(failure.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFailure(null);
    setSaved(false);
    let personalSaved = false;
    try {
      const updatedPerson = await runAuthenticated((token) => profileApi.updateProfile(token, personalForm));
      personalSaved = true;
      setPersonal(updatedPerson);
      const updatedCareer = await runAuthenticated((token) => careerProfileApi.updateCareerProfile(token, careerToPayload(careerForm)));
      setCareer(updatedCareer);
      setPersonalForm(toForm(updatedPerson));
      setCareerForm(careerToForm(updatedCareer));
      setSaved(true);
    } catch (failure) {
      if (personalSaved && fieldsForError(failure.code).length === 0) {
        setFailure(new Error(i18n.language === 'en' ? `Personal details were saved, but career details were not: ${failure.message}` : `Kişisel bilgiler kaydedildi; kariyer bilgileri kaydedilemedi: ${failure.message}`));
      } else {
        setFailure(failure);
      }
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="text-ink">
      <main className="mx-auto max-w-4xl px-6 py-10 md:py-16">
        <button type="button" onClick={onBack} className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-link hover:text-ink"><ArrowLeft size={17} />{i18n.t("Geri dön")}</button>
        <div className="mb-9 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ok-bg text-ok"><UserRound size={26} /></div>
          <div>
            
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">{i18n.t('Profilim')}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{i18n.t("Kişisel ve genel kariyer bilgilerini buradan güncelleyebilirsin. Hedeflerin için Kariyer Hedeflerim ekranını kullan.")}</p>
          </div>
        </div>
        {loading && <p role="status" className="rounded-2xl bg-surface p-6 text-sm text-muted">{i18n.t("Profil bilgilerin yükleniyor...")}</p>}
        {error && <p role="alert" className="mb-6 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="mb-6 flex items-center gap-2 rounded-xl border border-line-strong bg-ok-bg px-4 py-3 text-sm text-ok"><CheckCircle2 size={17} />{i18n.t("Profilin kaydedildi.")}</p>}
        {personal && career && <ValidatedForm onSubmit={save} validate={() => careerLinkProblems(careerForm)} failure={failure} className="space-y-8">
          <div><h2 className="mb-4 text-lg font-semibold text-ink">{i18n.t("Kişisel bilgiler")}</h2><PersonalFields profile={personal} form={personalForm} updateField={updatePersonal} photoSource={photoSource} selectedPhoto={selectedPhoto} selectPhoto={selectPhoto} photoInput={photoInput} uploadPhoto={uploadPhoto} deletePhoto={deletePhoto} uploadingPhoto={uploadingPhoto} photoNotice={photoNotice} photoError={photoError} /></div>
          <div><h2 className="mb-4 text-lg font-semibold text-ink">{i18n.t("Kariyer bilgileri")}</h2><CareerProfileFields form={careerForm} updateField={updateCareer} /></div>
          {selectedPhoto && <p className="text-right text-sm text-muted">{i18n.t("Profili kaydetmeden önce seçtiğin fotoğrafı yükle.")}</p>}
          <FormFailure failure={failure} />
          <div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="secondary" onClick={onBack}>{i18n.t("Vazgeç")}</Button><Button type="submit" isLoading={saving} disabled={Boolean(selectedPhoto) || uploadingPhoto}>{i18n.t("Profili kaydet")}</Button></div>
        </ValidatedForm>}
      </main>
    </div>
  );
}
