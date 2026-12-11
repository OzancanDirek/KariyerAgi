import i18n from '../../../i18n.js';
import { useState } from 'react';
import { AuthFrame } from '../../../shared/ui/AuthFrame.jsx';
import { FormInput } from '../../../shared/ui/FormInput.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { authenticationApi } from '../api/authenticationApi.js';

export function PasswordResetScreen({ recoveryToken, onBack, onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (recoveryToken && (password.length < 6 || password !== confirmation)) {
      setError('Şifre en az 6 karakter olmalı ve iki alan aynı olmalıdır.');
      return;
    }
    setWorking(true);
    try {
      if (recoveryToken) {
        await authenticationApi.updatePassword(recoveryToken, password);
        onDone();
      } else {
        await authenticationApi.requestPasswordReset(email.trim());
        setMessage('Bu e-posta için bir hesap varsa şifre yenileme bağlantısı gönderildi. Gelen kutunu kontrol et.');
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  return <AuthFrame isEmployer={false} heading={recoveryToken ? i18n.t("Yeni şifre oluştur") : i18n.t("Şifreni yenile")} supportingText={recoveryToken ? i18n.t("Mevcut şifrenden farklı, en az 6 karakterli yeni bir şifre belirle.") : i18n.t("Hesabının e-posta adresine yenileme bağlantısı göndereceğiz.")} brandHeading={i18n.t("Kariyer yolculuğuna devam et.")} brandText={i18n.t("Hesabına güvenle yeniden eriş.")} footer={<button type="button" onClick={onBack} className="min-h-11 font-semibold text-ink underline underline-offset-4 decoration-2 hover:decoration-accent">{i18n.t("Giriş ekranına dön")}</button>}>
    {error && <p role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger-bg p-3 text-base text-danger">{error}</p>}
    {message && <p role="status" className="mb-4 rounded-md border border-ok/40 bg-ok-bg p-3 text-base text-ok">{message}</p>}
    <form onSubmit={submit} className="space-y-5">
      {recoveryToken ? <><FormInput label={i18n.t("Yeni şifre")} id="reset-password" isPassword required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /><FormInput label={i18n.t("Yeni şifre tekrar")} id="reset-password-repeat" isPassword required autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></> : <FormInput label="E-posta adresi" id="reset-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
      <Button type="submit" variant="primary" size="lg" isLoading={working} className="auth-submit w-full">{recoveryToken ? i18n.t("Şifreyi kaydet") : i18n.t("Yenileme bağlantısı gönder")}</Button>
    </form>
  </AuthFrame>;
}
