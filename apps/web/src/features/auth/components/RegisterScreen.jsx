import { Go, Ic } from '../../../design/icons.jsx';
import i18n from '../../../i18n.js';
import { useState } from 'react';
import { AuthFrame } from '../../../shared/ui/AuthFrame.jsx';
import { FormInput } from '../../../shared/ui/FormInput.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { revealFirstInvalid } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../../shared/forms/apiFieldErrors.js';

export function RegisterScreen({ onNavigate, onRegister, isEmployer, onToggleEmployer }) {
  const [form, setForm] = useState({ ad: '', soyad: '', email: '', telefon: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const hasMinLength = form.password.length >= 6;

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, general: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const nextErrors = {};

    if (!form.ad.trim()) {
      nextErrors.ad = 'Ad gereklidir.';
    }

    if (!form.soyad.trim()) {
      nextErrors.soyad = 'Soyad gereklidir.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Geçerli bir e-posta adresi girin.';
    }

    const phone = form.telefon.replace(/\D/g, '').replace(/^90(?=5\d{9}$)/, '').replace(/^0(?=5\d{9}$)/, '');
    if (!/^5\d{9}$/.test(phone)) {
      nextErrors.telefon = 'Geçerli bir cep telefonu numarası girin.';
    }

    if (!hasMinLength) {
      nextErrors.password = 'Şifre en az 6 karakter olmalıdır.';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Şifre tekrarı gereklidir.';
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Şifreler eşleşmiyor.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      revealFirstInvalid(formElement);
      return;
    }

    setIsLoading(true);

    try {
      await onRegister({
        ad: form.ad.trim(),
        soyad: form.soyad.trim(),
        email: form.email.trim(),
        telefon: phone,
        password: form.password,
        rol: isEmployer ? 'isveren' : 'aday',
      });
    } catch (error) {
      const name = fieldsForError(error.code).find((field) => field in form);
      setErrors({ [name ?? 'general']: error.message });
      if (name) revealFirstInvalid(formElement);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthFrame
      isEmployer={isEmployer}
      onToggleEmployer={onToggleEmployer}
      switchLabel={isEmployer ? i18n.t("Aday Kaydı") : i18n.t("Kurumsal Kayıt")}
      heading={isEmployer ? i18n.t("İşveren Hesabı Oluştur") : i18n.t("Kariyerine ilk adımını at")}
      supportingText={isEmployer ? i18n.t("Kurumsal hesabını oluşturarak adayları keşfet.") : i18n.t("Kariyer profilini oluştur ve fırsatları takip etmeye başla.")}
      brandHeading={isEmployer ? i18n.t("Kurumsal yetenek havuzunuzu yapay zeka ile güçlendirin.") : i18n.t("Geleceğin kariyerini bugünden şekillendir.")}
      brandText={isEmployer ? i18n.t("İlanlarınız için en uygun adaylarla eşleşin.") : i18n.t("Becerilerini haritalandır, gelişim alanlarını gör ve kariyer yolunu belirle.")}
      footer={<p className="center">{i18n.t("Zaten hesabın var mı?")}{' '}<button type="button" onClick={() => onNavigate('login')} className="alink">{i18n.t("Giriş yap")}</button></p>}
    >
            {errors.general && <p role="alert" className="msg bad">{errors.general}</p>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="two">
                <FormInput label="Ad" id="register-ad" required autoComplete="given-name" value={form.ad} onChange={(event) => updateField('ad', event.target.value)} error={errors.ad} placeholder="Ahmet" />
                <FormInput label="Soyad" id="register-soyad" required autoComplete="family-name" value={form.soyad} onChange={(event) => updateField('soyad', event.target.value)} error={errors.soyad} placeholder={i18n.t("Yılmaz")} />
              </div>
              <FormInput label={isEmployer ? 'Kurumsal e-posta adresi' : 'E-posta adresi'} id="register-email" type="email" required autoComplete="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} error={errors.email} placeholder="ornek@universite.edu.tr" />
              <FormInput label="Cep telefonu" id="register-phone" type="tel" required autoComplete="tel" value={form.telefon} onChange={(event) => updateField('telefon', event.target.value)} error={errors.telefon} placeholder="05xx xxx xx xx" />
              <FormInput label={i18n.t("Şifre")} id="register-password" isPassword required autoComplete="new-password" value={form.password} onChange={(event) => updateField('password', event.target.value)} error={errors.password} placeholder="••••••••" />

              {form.password && <div className="msg sm">
                <p><b>{i18n.t("Şifre gereksinimleri")}</b></p>
                {[[hasMinLength, 'En az 6 karakter']].map(([valid, label]) => <p key={label} className="row tight"><Ic n={valid ? 'ok' : 'x'} s={16} />{i18n.t(label)}</p>)}
              </div>}

              <FormInput label={i18n.t("Şifreyi tekrar gir")} id="register-confirm" isPassword required autoComplete="new-password" value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} error={errors.confirmPassword} placeholder="••••••••" />
              <p className="sm dim">{i18n.language === 'en' ? 'Pathora is for people aged 18 and over. By creating an account you confirm that you are at least 18.' : 'Pathora 18 yaş ve üzeri içindir. Hesap oluşturarak 18 yaşını doldurduğunu onaylarsın.'} <a href="/privacy" target="_blank" rel="noopener noreferrer" className="alink">{i18n.language === 'en' ? 'Privacy policy' : 'Gizlilik politikası'}</a></p>
              <Button type="submit" variant="accent" isLoading={isLoading} className="wide">{isEmployer ? i18n.t("Kurumsal Hesap Oluştur") : i18n.t("Hesap Oluştur")} <Go /></Button>
            </form>
    </AuthFrame>
  );
}
