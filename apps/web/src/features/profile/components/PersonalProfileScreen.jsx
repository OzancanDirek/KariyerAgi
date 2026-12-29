import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { Ic } from '../../../design/icons.jsx';
import { Back, Head } from '../../../design/ui.jsx';
import { profileApi } from '../api/profileApi.js';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { CareerProfileFields, careerLinkProblems, careerToForm, careerToPayload, initialCareerForm } from './CareerProfileFields.jsx';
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
    <>
        <div className="two">
          <label className="f"><span>{i18n.t("Ad")} <span className="req" aria-hidden="true">*</span></span><input name="firstName" value={form.firstName} maxLength={100} required autoComplete="given-name" onChange={(event) => updateField('firstName', event.target.value)} /><FieldError name="firstName" /></label>
          <label className="f"><span>{i18n.t("Soyad")} <span className="req" aria-hidden="true">*</span></span><input name="lastName" value={form.lastName} maxLength={100} required autoComplete="family-name" onChange={(event) => updateField('lastName', event.target.value)} /><FieldError name="lastName" /></label>
        </div>
        <label className="f">{i18n.t('E-posta adresi')}<input value={profile.email || ''} readOnly aria-readonly="true" /><span className="hint">{i18n.t("E-posta adresin giriş hesabına bağlıdır.")}</span></label>
        <div className="two">
          <label className="f">{i18n.t("Telefon")}<input name="phone" value={form.phone} maxLength={30} autoComplete="tel" placeholder="+90 5xx xxx xx xx" onChange={(event) => updateField('phone', event.target.value)} /><FieldError name="phone" /></label>
          <label className="f">{i18n.t("Konum")}<input name="location" value={form.location} maxLength={150} autoComplete="address-level2" placeholder={i18n.t("İstanbul, Türkiye")} onChange={(event) => updateField('location', event.target.value)} /><FieldError name="location" /></label>
        </div>
        <div className="sub-card row wrap">
          <span className="av lg photo">{photoSource ? <img src={photoSource} alt={i18n.t('Profil fotoğrafı önizlemesi')} /> : <Ic n="me" s={30} />}</span>
          <div className="stack tight2 grow"><h3>{i18n.t('Profil fotoğrafı')}</h3><p className="hint">{i18n.t('JPG veya PNG · büyük fotoğraflar otomatik küçültülür')}</p>
            {selectedPhoto && <p className="sm brk"><b>{i18n.t('Seçilen:')} {selectedPhoto.name}</b></p>}
            {photoError && <p role="alert" className="err">{photoError}</p>}
            {photoNotice && <p role="status" className="tag ok self">{photoNotice}</p>}</div>
          <input ref={photoInput} aria-label={i18n.t('Profil fotoğrafı seç')} type="file" accept="image/jpeg,image/png" onChange={(event) => selectPhoto(event.target.files?.[0] || null)} className="sr-only" tabIndex={-1} />
          <button type="button" className="btn g sm" onClick={() => photoInput.current?.click()}>{i18n.t('Profil fotoğrafı seç')}</button>
          <button type="button" className="btn p sm" onClick={uploadPhoto} disabled={!selectedPhoto || uploadingPhoto}>{uploadingPhoto ? i18n.t('Yükleniyor...') : i18n.t('Fotoğrafı yükle')}</button>
          {(profile.hasUploadedPhoto || profile.photoUrl) && <button type="button" className="btn t sm danger" onClick={deletePhoto} disabled={uploadingPhoto}>{i18n.t('Fotoğrafı kaldır')}</button>}
        </div>
    </>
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
  return <main className="in">
    <Back onClick={onBack}>{i18n.t('Geri dön')}</Back>
    <Head title={i18n.t('Profilim')} text={i18n.t('Kişisel ve genel kariyer bilgilerini buradan güncelleyebilirsin. Hedeflerin için Kariyer Hedeflerim ekranını kullan.')} />
    {loading && <PathoraLoader message={i18n.t('Profilin yükleniyor…')} />}
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}
    {saved && <p role="status" className="msg ok mb-4">{i18n.t('Profilin kaydedildi.')}</p>}
    {personal && career && <ValidatedForm onSubmit={save} validate={() => careerLinkProblems(careerForm)} failure={failure} className="stack g28 narrow">
      <section className="card stack g18"><h2>{i18n.t('Kişisel bilgiler')}</h2><PersonalFields profile={personal} form={personalForm} updateField={updatePersonal} photoSource={photoSource} selectedPhoto={selectedPhoto} selectPhoto={selectPhoto} photoInput={photoInput} uploadPhoto={uploadPhoto} deletePhoto={deletePhoto} uploadingPhoto={uploadingPhoto} photoNotice={photoNotice} photoError={photoError} /></section>
      <section className="card stack g18"><h2>{i18n.t('Kariyer bilgileri')}</h2><CareerProfileFields form={careerForm} updateField={updateCareer} /></section>
      {selectedPhoto && <p className="sub sm">{i18n.t('Profili kaydetmeden önce seçtiğin fotoğrafı yükle.')}</p>}
      <FormFailure failure={failure} />
      <div className="row wrap"><Button type="button" variant="secondary" onClick={onBack}>{i18n.t('Vazgeç')}</Button><Button type="submit" variant="accent" isLoading={saving} disabled={Boolean(selectedPhoto) || uploadingPhoto}>{i18n.t('Profili kaydet')}</Button></div>
    </ValidatedForm>}
  </main>;
}
