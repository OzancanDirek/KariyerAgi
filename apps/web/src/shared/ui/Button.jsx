import i18n from '../../i18n.js';
import { PathoraSpinner } from './loader/PathoraLoader.jsx';
const Button = ({
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  children,
  className = "",
  ...props
}) => {
  const look = { primary: 'p', accent: 'a', secondary: 'g', outline: 'g', ghost: 't', teal: 'p' }[variant];

  return <button
    disabled={disabled || isLoading}
    className={`btn ${look} ${size === 'sm' ? 'sm' : ''} ${className}`}
    {...props}
  >
      {isLoading ? <span className="flex items-center gap-2">
          <PathoraSpinner className="size-5" />
          <span>{i18n.t("Lütfen bekleyin...")}</span>
        </span> : children}
    </button>;
};
export {
  Button
};
