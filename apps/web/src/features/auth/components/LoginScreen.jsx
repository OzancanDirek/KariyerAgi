import i18n from '../../../i18n.js';
import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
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
      footer={<>{t("Hesabın yok mu?")}{' '}<button type="button" onClick={() => onNavigate('register')} className="font-semibold text-ink underline underline-offset-4 decoration-2 hover:decoration-accent">{t("Hesap oluştur")}</button><div className="mt-4 flex gap-6 text-sm"><button type="button" onClick={() => onNavigate('legal/privacy')} className="min-h-11 underline">{i18n.language === 'en' ? 'Privacy policy' : 'Gizlilik politikası'}</button><button type="button" onClick={() => onNavigate('legal/account-deletion')} className="min-h-11 underline">{i18n.language === 'en' ? 'Account deletion' : 'Hesap silme'}</button></div></>}
    >

            {notice && <p role="status" className="mb-4 rounded-md border border-ok/40 bg-ok-bg p-3 text-base text-ok">{notice}</p>}
            {errors.general && <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-danger/40 bg-danger-bg p-3 text-base font-medium text-danger"><AlertCircle size={16} />{errors.general}</p>}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <FormInput label={t('E-posta adresi')} id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: undefined, general: undefined })); }} error={errors.email} placeholder="example@university.edu" />
              <FormInput label={t("Şifre")} id="login-password" isPassword autoComplete="current-password" required value={password} onChange={(event) => { setPassword(event.target.value); setErrors((current) => ({ ...current, password: undefined, general: undefined })); }} error={errors.password} placeholder="••••••••" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-h-11 items-center gap-2 text-base text-ink">
                  <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="size-5 accent-ink" />
                  {t("Beni hatırla")}
                </label>
                <button type="button" onClick={() => onNavigate('forgot-password')} className="min-h-11 text-base font-semibold text-link underline underline-offset-4 decoration-1 hover:text-ink hover:decoration-2">{t("Şifremi unuttum")}</button>
              </div>
              <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="auth-submit mt-2 w-full">{t("Giriş Yap")}</Button>
            </form>
    </AuthFrame>
  );
}
