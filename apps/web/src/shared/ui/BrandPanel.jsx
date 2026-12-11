import { useEffect, useState } from 'react';
import i18n from '../../i18n.js';
import { Logo } from "./Logo.jsx";

// Pathora'nın kendi beceri ağacının küçültülmüş hâli: kayıtlı beceriler düz çizgiyle,
// CV'den keşfedilenler kesik çizgiyle, hedef rol safran işaretle gösterilir.
const positions = {
  saved: [{ x: 60, y: 330 }, { x: 200, y: 340 }, { x: 320, y: 280 }],
  discovered: [{ x: 400, y: 200 }, { x: 470, y: 130 }],
};

// Her meslek için üç kayıtlı, iki CV'den keşfedilen beceri. Beceri adları alanlar arası ortak araç isimleridir.
const careers = [
  { tr: 'Pazarlama Uzmanı', en: 'Marketing Specialist', saved: ['Excel', 'SEO', 'Canva'], discovered: ['Google Ads', 'GA4'] },
  { tr: 'İnşaat Mühendisi', en: 'Civil Engineer', saved: ['AutoCAD', 'Revit', 'Excel'], discovered: ['Primavera', 'MS Project'] },
  { tr: 'Grafik Tasarımcı', en: 'Graphic Designer', saved: ['Photoshop', 'Illustrator', 'Figma'], discovered: ['InDesign', 'After Effects'] },
  { tr: 'Finans Analisti', en: 'Financial Analyst', saved: ['Excel', 'Power BI', 'SAP'], discovered: ['SQL', 'Tableau'] },
  { tr: 'Yazılım Geliştirici', en: 'Software Developer', saved: ['Git', 'SQL', 'REST API'], discovered: ['Docker', 'React'] },
];

const routeCss = `
.route-done { stroke-dasharray: 1; stroke-dashoffset: 1; animation: route-draw 1500ms cubic-bezier(.4,0,.2,1) 250ms forwards; }
.route-next { opacity: 0; animation: route-fade 600ms ease-out 1500ms forwards; }
.route-node { opacity: 0; animation: route-fade 450ms ease-out forwards; }
.route-goal { opacity: 0; transform-box: fill-box; transform-origin: center; animation: route-goal 700ms cubic-bezier(.2,.8,.2,1) 2100ms forwards; }
@keyframes route-draw { to { stroke-dashoffset: 0; } }
@keyframes route-fade { to { opacity: 1; } }
@keyframes route-goal { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: scale(1); } }
@media (prefers-reduced-motion: reduce) {
  .route-done, .route-next, .route-node, .route-goal { animation: none; opacity: 1; stroke-dashoffset: 0; transform: none; }
}
`;

function Chip({ label, x, y, dashed, delay }) {
  const width = Math.max(58, label.length * 8.6 + 36);
  return <g className="route-node" style={{ animationDelay: `${delay}ms` }}>
    <circle cx={x} cy={y} r="6" fill={dashed ? '#14233B' : '#F9FAF8'} stroke={dashed ? '#E8A317' : '#F9FAF8'} strokeWidth="2" strokeDasharray={dashed ? '3 3' : undefined} />
    <rect x={x + 12} y={y + 8} width={width} height="30" rx="6" fill={dashed ? 'none' : '#F9FAF8'} stroke={dashed ? '#E8A317' : 'none'} strokeWidth="1.5" strokeDasharray={dashed ? '5 4' : undefined} />
    {!dashed && <rect x={x + 21} y={y + 19} width="8" height="8" fill="#24694B" />}
    <text x={x + (dashed ? 25 : 37)} y={y + 28} fontSize="14" fontWeight="600" fill={dashed ? '#FFFFFF' : '#14233B'}>{label}</text>
  </g>;
}

const BrandPanel = ({ heading, supportingText }) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setIndex((current) => (current + 1) % careers.length), 8000);
    return () => clearInterval(timer);
  }, []);
  const career = careers[index];
  const goalName = i18n.language === 'en' ? career.en : career.tr;
  return <div className="relative flex h-full min-h-[640px] flex-col overflow-hidden bg-ink p-10 text-white xl:p-14" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      <style>{routeCss}</style>
      <div className="relative z-10">
        <Logo size="md" variant="light" showSubtitle />
      </div>

      <div className="relative z-10 mt-10 max-w-xl xl:mt-14">
        <h1 className="font-display text-5xl font-semibold leading-[1.02] text-white xl:text-6xl">{heading}</h1>
        <p className="mt-6 max-w-[46ch] text-lg leading-8 text-white/80">{supportingText}</p>
      </div>

      <div className="relative z-10 mt-6 flex min-h-0 flex-1 flex-col">
        <svg key={index} viewBox="0 0 660 400" preserveAspectRatio="xMinYMax meet" className="block min-h-0 w-full max-w-[700px] flex-1 select-none" role="img" aria-label={`${i18n.t("Hedef rol")}: ${goalName}`}>
          <path className="route-done" pathLength="1" d="M60 330 C130 345 150 345 200 340 S 285 315 320 280" stroke="#F9FAF8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path className="route-next" d="M320 280 S 380 230 400 200 S 450 160 470 130 S 545 95 585 66" stroke="#F9FAF8" strokeOpacity=".55" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
          {career.saved.map((label, i) => <Chip key={label} label={label} {...positions.saved[i]} delay={350 + i * 420} />)}
          {career.discovered.map((label, i) => <Chip key={label} label={label} {...positions.discovered[i]} dashed delay={1700 + i * 250} />)}
          <g className="route-goal">
            <circle cx="585" cy="66" r="24" fill="none" stroke="#E8A317" strokeOpacity=".45" strokeWidth="1.5" />
            <circle cx="585" cy="66" r="13" fill="#E8A317" />
            <rect x="368" y="14" width="190" height="52" rx="6" fill="#F9FAF8" />
            <text x="384" y="34" fontSize="13" fontWeight="500" fill="#3F4B5C">{i18n.t("Hedef rol")}</text>
            <text x="384" y="55" fontSize="15" fontWeight="700" fill="#14233B">{goalName}</text>
          </g>
        </svg>
        <ul className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-sm text-white/80">
          <li className="flex items-center gap-2"><span className="size-2.5 bg-ok-bg" aria-hidden="true" />{i18n.t("Kayıtlı")}</li>
          <li className="flex items-center gap-2"><span className="size-2.5 border border-dashed border-accent" aria-hidden="true" />{i18n.t("CV keşfi")}</li>
          <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-accent" aria-hidden="true" />{i18n.t("Hedef rol")}</li>
        </ul>
      </div>
    </div>;
};
export {
  BrandPanel
};
