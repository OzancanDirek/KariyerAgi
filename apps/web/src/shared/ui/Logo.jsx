import i18n from '../../i18n.js';
const Logo = ({
  className = "",
  size = "md",
  variant = "dark",
  showSubtitle = false
}) => {
  const iconSizes = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12"
  };
  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl"
  };
  const light = variant === "light";
  const textColor = light ? "text-white" : "text-ink";
  const subtitleColor = light ? "text-white/65" : "text-muted";
  return <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* Pathora simgesi: projenin kendi logo dosyası. */}
      <img src="/brand/pathora-icon-1024.png" alt="" aria-hidden="true" width="40" height="40" className={`${iconSizes[size]} shrink-0 rounded-[22%] ${light ? "ring-1 ring-white/25" : ""}`} />

      <div className="flex flex-col leading-none">
        <span className={`font-display font-semibold tracking-tight ${textSizes[size]} ${textColor}`} style={{ fontFamily: 'var(--font-display)' }}>
          Pathora
        </span>
        {showSubtitle && <span className={`text-[13px] font-medium mt-1 ${subtitleColor}`}>
            {i18n.t("Kariyer & Beceri Platformu")}
          </span>}
      </div>
    </div>;
};
export {
  Logo
};
