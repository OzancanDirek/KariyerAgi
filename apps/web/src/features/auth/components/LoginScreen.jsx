import { Go } from '../../../design/icons.jsx';
import i18n from '../../../i18n.js';
import { useState } from 'react';
import { AuthFrame } from '../../../shared/ui/AuthFrame.jsx';
import { FormInput } from '../../../shared/ui/FormInput.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { revealFirstInvalid } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../../shared/forms/apiFieldErrors.js';
import { useTranslation } from 'react-i18next';

export function LoginScreen({ onNavigate, onLogin, notice }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const nextErrors = {};

    if (!email.trim()) {
      nextErrors.email = t('E-posta adresi gereklidir.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t('Geçerli bir e-posta adresi girin.');
    }

    if (!password) {
      nextErrors.password = t('Şifre gereklidir.');
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      revealFirstInvalid(formElement);
      return;
    }

    setIsLoading(true);

    try {
      await onLogin({ email: email.trim(), password }, rememberMe);
    } catch (error) {
      const name = fieldsForError(error.code).find((field) => field in { email, password });
      setErrors({ [name ?? 'general']: error.message });
      if (name) revealFirstInvalid(formElement);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthFrame
      isEmployer={false}
      heading={i18n.t("Tekrar hoş geldin")}
      supportingText={i18n.t("Hesabına giriş yap. Aday veya işveren alanın hesap türüne göre açılır.")}
      brandHeading={t("Kariyer yolculuğuna kaldığın yerden devam et.")}
      brandText={t("Becerilerini keşfet, gelişimini takip et ve hedeflerine uygun fırsatlara ulaş.")}
      footer={<><p className="center">{t("Hesabın yok mu?")}{' '}<button type="button" onClick={() => onNavigate('register')} className="alink">{t("Hesap oluştur")}</button></p><div className="row wrap legal"><button type="button" onClick={() => onNavigate('legal/privacy')} className="alink">{i18n.language === 'en' ? 'Privacy policy' : 'Gizlilik politikası'}</button><button type="button" onClick={() => onNavigate('legal/account-deletion')} className="alink">{i18n.language === 'en' ? 'Account deletion' : 'Hesap silme'}</button></div></>}
    >

            {notice && <p role="status" className="msg ok">{notice}</p>}
            {errors.general && <p role="alert" className="msg bad">{errors.general}</p>}

            <form onSubmit={handleSubmit} noValidate>
              <FormInput label={t('E-posta adresi')} id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: undefined, general: undefined })); }} error={errors.email} placeholder="example@university.edu" />
              <FormInput label={t("Şifre")} id="login-password" isPassword autoComplete="current-password" required value={password} onChange={(event) => { setPassword(event.target.value); setErrors((current) => ({ ...current, password: undefined, general: undefined })); }} error={errors.password} placeholder="••••••••" />
              <div className="row sp wrap">
                <label className="ck">
                  <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>{t("Beni hatırla")}</span>
                </label>
                <button type="button" onClick={() => onNavigate('forgot-password')} className="alink">{t("Şifremi unuttum")}</button>
              </div>
              <Button type="submit" variant="accent" isLoading={isLoading} className="wide">{t("Giriş Yap")} <Go /></Button>
            </form>
    </AuthFrame>
  );
}
