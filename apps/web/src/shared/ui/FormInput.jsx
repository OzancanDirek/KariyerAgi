import i18n from '../../i18n.js';
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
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
  return <div className="w-full">
      <div className="flex justify-between items-baseline mb-1.5">
        <label
    htmlFor={id}
    className="block text-sm font-semibold text-ink"
  >
          {i18n.t(label)}
          {required && <span className="text-danger ml-0.5" aria-hidden="true">*</span>}
        </label>
      </div>

      <div className="relative">
        <input
    id={id}
    type={effectiveType}
    aria-invalid={!!error}
    aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : void 0}
    className={`auth-input w-full min-h-12 px-3.5 py-2.5 text-base bg-surface text-ink placeholder-soft/70 rounded-md border transition-colors duration-150 outline-none
            ${error ? "border-danger focus:border-danger focus:ring-1 focus:ring-danger" : "border-line-strong hover:border-ink/60 focus:border-ink focus:ring-1 focus:ring-ink"}
            ${isPassword ? "pr-11" : ""}
            ${className}`}
    {...props}
  />

        {isPassword && <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted hover:text-ink transition-colors focus:outline-none"
    aria-label={showPassword ? i18n.t("Şifreyi gizle") : i18n.t("Şifreyi göster")}
    tabIndex={-1}
  >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>}
      </div>

      {error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
          
          {i18n.t(error)}
        </p> : helperText ? <p id={`${id}-helper`} className="mt-1.5 text-sm text-muted">
          {i18n.t(helperText)}
        </p> : null}
    </div>;
};
export {
  FormInput
};
