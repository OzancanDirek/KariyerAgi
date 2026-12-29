import { Go, Ic } from '../../../design/icons.jsx';
import i18n from '../../../i18n.js';
import { useState } from 'react';
import { AuthFrame } from '../../../shared/ui/AuthFrame.jsx';
import { FormInput } from '../../../shared/ui/FormInput.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { revealFirstInvalid } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../../shared/forms/apiFieldErrors.js';
import { isEmail } from '../../../shared/forms/validationRules.js';
import { authenticationApi } from '../api/authenticationApi.js';

export function PasswordResetScreen({ recoveryToken, onBack, onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});

  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const nextErrors = {};
    if (recoveryToken) {
      if (password.length < 6) nextErrors.password = 'Şifre en az 6 karakter olmalıdır.';
      if (password !== confirmation) nextErrors.confirmation = 'Şifreler eşleşmiyor.';
    } else if (!isEmail(email)) {
      nextErrors.email = 'Geçerli bir e-posta adresi girin.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      revealFirstInvalid(formElement);
      return;
    }
    setWorking(true);
    try {
      if (recoveryToken) {
        await authenticationApi.updatePassword(recoveryToken, password);
        onDone();
      } else {
        await authenticationApi.requestPasswordReset(email.trim());
        setMessage(i18n.t('Bu e-posta için bir hesap varsa şifre yenileme bağlantısı gönderildi. Gelen kutunu kontrol et.'));
      }
    } catch (failure) {
      const name = fieldsForError(failure.code).find((field) => field === (recoveryToken ? 'password' : 'email'));
      setErrors({ [name ?? 'general']: failure.message });
      if (name) revealFirstInvalid(formElement);
    } finally {
      setWorking(false);
    }
  }

  return <AuthFrame isEmployer={false} heading={recoveryToken ? i18n.t("Yeni şifre oluştur") : i18n.t("Şifreni yenile")} supportingText={recoveryToken ? i18n.t("Mevcut şifrenden farklı, en az 6 karakterli yeni bir şifre belirle.") : i18n.t("Hesabının e-posta adresine yenileme bağlantısı göndereceğiz.")} brandHeading={i18n.t("Kariyer yolculuğuna devam et.")} brandText={i18n.t("Hesabına güvenle yeniden eriş.")} footer={<button type="button" onClick={onBack} className="lk sm self"><Ic n="back" s={20} />{i18n.t("Giriş ekranına dön")}</button>}>
    {errors.general && <p role="alert" className="msg bad">{errors.general}</p>}
    {message && <p role="status" className="msg ok">{message}</p>}
    <form onSubmit={submit} noValidate>
      {recoveryToken ? <><FormInput label={i18n.t("Yeni şifre")} id="reset-password" error={errors.password} isPassword required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /><FormInput label={i18n.t("Yeni şifre tekrar")} id="reset-password-repeat" error={errors.confirmation} isPassword required autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></> : <FormInput label="E-posta adresi" id="reset-email" error={errors.email} type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
      <Button type="submit" variant="accent" isLoading={working} className="wide">{recoveryToken ? i18n.t("Şifreyi kaydet") : i18n.t("Yenileme bağlantısı gönder")} <Go /></Button>
    </form>
  </AuthFrame>;
}
