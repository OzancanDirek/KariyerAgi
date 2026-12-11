import i18n from '../../i18n.js';
import { Building2, User } from 'lucide-react';
import { BrandPanel } from './BrandPanel.jsx';
import { Logo } from './Logo.jsx';
import { useTranslation } from 'react-i18next';
import { LanguageSwitch } from './LanguageSwitch.jsx';

export function AuthFrame({ isEmployer, onToggleEmployer, switchLabel, heading, supportingText, brandHeading, brandText, footer, children }) {
  const { t } = useTranslation();
  return (
    <main className="auth-page grid min-h-screen lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <BrandPanel heading={brandHeading} supportingText={brandText} />
      </div>

      <div className="flex min-h-screen flex-col bg-surface">
        <div className="bg-ink px-6 py-5 lg:hidden"><Logo size="sm" variant="light" /></div>
        <section className="page-in flex flex-1 flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 lg:py-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-12 flex items-center justify-end gap-2">
              <LanguageSwitch />
              {onToggleEmployer && <button type="button" onClick={onToggleEmployer} className="auth-switch inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-3 text-sm font-semibold text-ink transition-colors hover:bg-wash">
                {isEmployer ? <User size={16} aria-hidden="true" /> : <Building2 size={16} aria-hidden="true" />}
                <span>{t(switchLabel)}</span>
              </button>}
            </div>

            <div className="mb-9">
              <span className="mb-5 block h-1 w-10 bg-accent" aria-hidden="true" />
              <h1 className="font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{t(heading)}</h1>
              <p className="mt-4 max-w-[46ch] text-base leading-7 text-muted">{t(supportingText)}</p>
            </div>

            {children}
          </div>

          <div className="mx-auto mt-12 w-full max-w-md border-t border-line pt-5 text-base text-muted">{footer}</div>
        </section>
      </div>
    </main>
  );
}
