import i18n from '../../i18n.js';
import { useState } from "react";
import { Ic } from '../../design/icons.jsx';
const FormInput = ({
  label,
  id,
  error,
  helperText,
  isPassword = false,
  required = false,
  type = "text",
  className = "",
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const effectiveType = isPassword ? showPassword ? "text" : "password" : type;
  return <div className="f">
    <label htmlFor={id}>{i18n.t(label)}{required && <span className="rq" aria-hidden="true"> *</span>}</label>
    <span className={isPassword ? 'pw' : undefined}>
      <input id={id} type={effectiveType} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined} className={className || undefined} {...props} />
      {isPassword && <button type="button" className="eye" tabIndex={-1} aria-pressed={showPassword} aria-label={showPassword ? i18n.t('Şifreyi gizle') : i18n.t('Şifreyi göster')} onClick={() => setShowPassword(!showPassword)}><Ic n="eye" /></button>}
    </span>
    {error ? <p id={`${id}-error`} role="alert" className="err">{i18n.t(error)}</p> : helperText ? <p id={`${id}-helper`} className="hint">{i18n.t(helperText)}</p> : null}
  </div>;
};
export {
  FormInput
};
