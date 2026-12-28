import i18n from '../../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, LoaderCircle, Sparkles, TriangleAlert } from 'lucide-react';
import { cvApi } from '../../profile/api/cvApi.js';
import { cvAnalysisApi } from '../api/cvAnalysisApi.js';

function Findings({ title, items, icon: Icon, danger = false }) {
  if (!items?.length) {
    return null;
  }
  return <section className="border-t-2 border-ink pt-4">
    <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><Icon size={19} className={danger ? 'text-danger' : 'text-ok'} aria-hidden="true" />{title}</h2>
    <ul className="mt-3 divide-y divide-line text-base leading-7 text-ink">{items.map((item, index) => <li key={`${index}-${item}`} className="py-3">{item}</li>)}</ul>
  </section>;
}

const sectionNames = () => (i18n.language === 'en'
  ? { ozet: 'Summary', deneyim: 'Experience', egitim: 'Education', beceriler: 'Skills', projeler: 'Projects', sertifikalar: 'Certificates', genel: 'General' }
  : { ozet: 'Özet', deneyim: 'Deneyim', egitim: 'Eğitim', beceriler: 'Beceriler', projeler: 'Projeler', sertifikalar: 'Sertifikalar', genel: 'Genel' });

// Öneri; varsa CV'deki cümle ve daha iyi hali yan yana.
function Suggestion({ text, detail }) {
  const [copied, setCopied] = useState(false);
  const en = i18n.language === 'en';
  const section = sectionNames()[detail?.section];
  async function copy() {
    try { await navigator.clipboard.writeText(detail.suggested); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* Pano kapalıysa cümle elle seçilebilir. */ }
  }
  return <li className="py-5">
    {section && <p className="text-sm font-semibold text-link">{section}</p>}
    <p className="max-w-[68ch] text-base leading-7 text-ink">{text}</p>
    {detail?.current && detail?.suggested && <div className="mt-3 grid overflow-hidden rounded-md border border-line-strong md:grid-cols-2">
      <div className="bg-wash p-4"><p className="text-sm font-semibold text-muted">{en ? 'In your CV now' : 'CV’nde şu an'}</p><p className="mt-1 text-base leading-7 text-ink [overflow-wrap:anywhere]">{detail.current}</p></div>
      <div className="border-line-strong bg-surface p-4 max-md:border-t md:border-l"><p className="text-sm font-semibold text-ok">{en ? 'Write it like this' : 'Şöyle yazabilirsin'}</p><p className="mt-1 text-base leading-7 text-ink [overflow-wrap:anywhere]">{detail.suggested}</p><button type="button" onClick={copy} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink">{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}<span aria-live="polite">{copied ? (en ? 'Copied' : 'Kopyalandı') : (en ? 'Copy sentence' : 'Cümleyi kopyala')}</span></button></div>
    </div>}
  </li>;
}

function ScoreRow({ title, score, checks, bar }) {
  if (score == null) {
    return null;
  }
  return <li className="py-5">
    <div className="grid items-center gap-x-6 gap-y-2 sm:grid-cols-[190px_minmax(0,1fr)_84px]">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <div className="h-2 overflow-hidden rounded-sm bg-wash" role="img" aria-label={`${title}: ${score}/100`}><div className={`h-full ${bar}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} /></div>
      <p className="text-ink sm:text-right"><strong className="font-display text-2xl font-semibold">{score}</strong><span className="text-sm text-soft"> / 100</span></p>
    </div>
    {checks?.length > 0 && <details className="mt-3 text-sm text-muted"><summary className="cursor-pointer font-semibold text-link">{i18n.t("Puan nasıl hesaplandı?")}</summary><ul className="mt-3 max-w-xl divide-y divide-line">{checks.map((check) => <li key={check.label} className="flex justify-between gap-4 py-2"><span>{check.passed ? '✓' : '○'} {check.label}</span><span className="shrink-0 font-semibold text-ink">{check.passed ? `+${check.points}` : '0'}</span></li>)}</ul></details>}
  </li>;
}

function Fact({ title, content }) {
  return <div className="grid gap-1 border-t border-line py-4 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-6">
    <dt className="text-base font-semibold text-ink">{title}</dt>
    <dd className="max-w-[62ch] text-base leading-7 text-muted">{content}</dd>
  </div>;
}

export function CvAnalysisScreen({ runAuthenticated, onOpenCvs }) {
  const { i18n: liveI18n } = useTranslation();
  const uiLanguage = liveI18n.language === 'en' ? 'en' : 'tr';
  const [files, setFiles] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [quota, setQuota] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    runAuthenticated(cvApi.list).then((result) => {
      if (!active) {
        return;
      }
      setFiles(result);
      setSelectedId((result.find((file) => file.isPrimary) || result[0])?.id || '');
    }).catch((failure) => {
      if (active) {
        setError(failure.message);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    runAuthenticated(cvAnalysisApi.getQuota).then((result) => {
      if (active) {
        setQuota(result);
      }
    }).catch((failure) => {
      if (active) {
        setError(failure.message);
      }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  useEffect(() => {
    if (!selectedId) {
      setAnalysis(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    runAuthenticated((token) => cvAnalysisApi.getLatest(token, selectedId)).then((result) => {
      if (active) {
        setAnalysis(result);
      }
    }).catch((failure) => {
      if (active) {
        setError(failure.message);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [selectedId, runAuthenticated, uiLanguage]);

  async function analyze() {
    if (!acknowledged) {
      setError(i18n.t('Analizden önce CV işleme bilgilendirmesini onayla.'));
      return;
    }
    setAnalyzing(true);
    setError('');
    try {
      const result = await runAuthenticated((token) => cvAnalysisApi.analyze(token, selectedId));
      setAnalysis(result);
      setAcknowledged(false);
      runAuthenticated(cvAnalysisApi.getQuota).then(setQuota).catch(() => {});
    } catch (failure) {
      setError(failure.message);
      if (failure.status === 429) {
        runAuthenticated(cvAnalysisApi.getQuota).then(setQuota).catch(() => {});
      }
    } finally {
      setAnalyzing(false);
    }
  }

  const selectedFile = files.find((file) => file.id === selectedId);
  const analyzeDisabled = !selectedId || analyzing || quota?.remaining === 0 || !acknowledged;
  return <main className="mx-auto max-w-7xl px-5 py-10 text-ink sm:px-8 md:py-16">
    <header className="page-in mt-4 max-w-3xl">
      <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.language === 'en' ? 'Review my CV' : 'CV’mi değerlendir'}</h1>
      <p className="mt-4 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("CV’ndeki beceri, eğitim ve deneyim bilgilerini incele. Öneriler yapay zekâ değerlendirmesidir.")}</p>
    </header>
    {error && <p role="alert" className="mt-8 max-w-3xl rounded-md border border-danger/40 bg-danger-bg p-4 text-sm text-danger">{error}</p>}
    <div className="mt-12 grid gap-12 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="self-start lg:sticky lg:top-24">
        {files.length > 0 ? <div className="border-t-2 border-ink pt-4">
          <label className="block text-sm font-semibold text-ink" htmlFor="analysis-cv">{i18n.t("Analiz edilecek CV")}</label>
          <select id="analysis-cv" value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setAcknowledged(false); }} className="mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink">{files.map((file) => <option key={file.id} value={file.id}>{file.fileName}{file.isPrimary ? ` · ${i18n.t('Birincil')}` : ''}</option>)}</select>
          <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-muted"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-1.5 size-4 shrink-0 accent-ink" /><span>{i18n.t("Seçtiğim CV dosyasının analiz için Google Gemini hizmetine gönderileceğini ve analiz sonucunun hesabımda saklanacağını anladım. Bu işlem isteğe bağlıdır; onay vermeden diğer özellikleri kullanabilirim.")}</span></label>
          <button type="button" disabled={analyzeDisabled} onClick={analyze} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50">{analyzing ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Sparkles size={17} aria-hidden="true" />}{i18n.t(analyzing ? 'Analiz ediliyor...' : analysis ? 'Yeniden analiz et' : 'CV’yi analiz et')}</button>
          {quota && <p className="mt-4 text-sm text-muted">{i18n.t("Bugün kalan analiz hakkı:")} <strong className="text-ink">{quota.remaining}/{quota.dailyLimit}</strong>{quota.remaining === 0 && (i18n.language === 'en' ? ` · Resets on ${new Date(quota.resetsAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.` : ` · ${new Date(quota.resetsAt).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })} tarihinde yenilenir.`)}</p>}
        </div> : !loading && <div className="border-t-2 border-ink pt-4"><p className="text-base font-semibold text-ink">{i18n.t("Analiz için önce CV yükle.")}</p><button type="button" onClick={onOpenCvs} className="mt-4 min-h-11 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{i18n.t("CV yükle")}</button></div>}
      </aside>
      <div className="min-w-0">
        {loading && <p className="text-base text-muted">{i18n.t("CV bilgileri yükleniyor...")}</p>}
        {!loading && selectedFile && !analysis && <div className="border-t-2 border-ink pt-4 text-base text-muted"><span className="font-semibold text-ink">{selectedFile.fileName}</span> {i18n.t("için henüz analiz yapılmadı.")}</div>}
        {analysis && <div className="space-y-12">
          <section className="grid gap-x-10 gap-y-6 border-t-2 border-ink pt-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            {analysis.overallScore != null && <div><p className="text-sm font-semibold text-muted">{i18n.t("Genel CV puanı")}</p><p className="mt-1 leading-none"><strong className="font-display text-8xl font-semibold text-ink">{analysis.overallScore}</strong><span className="ml-1 text-base text-soft">/ 100</span></p></div>}
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-ink [overflow-wrap:anywhere]">{i18n.language === 'en' ? `${i18n.t("için değerlendirme")} ${selectedFile?.fileName || 'CV'}` : `${selectedFile?.fileName || 'CV'} ${i18n.t("için değerlendirme")}`}</h2>
              <p className="mt-3 max-w-[64ch] text-base leading-7 text-ink">{analysis.summary}</p>
              <p className="mt-4 text-sm text-soft">{analysis.createdAt && !Number.isNaN(Date.parse(analysis.createdAt)) ? new Date(analysis.createdAt).toLocaleString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'long', timeStyle: 'short' }) : i18n.t('Analiz tarihi belirtilmedi')}</p>
            </div>
          </section>
          {(analysis.atsScore != null || analysis.formatScore != null || analysis.contentScore != null) && <ul className="divide-y divide-line border-y border-line">
            <ScoreRow title={i18n.t("ATS ayrıştırılabilirliği")} score={analysis.atsScore} checks={analysis.scoreDetails?.atsChecks} bar="bg-ok" />
            <ScoreRow title={i18n.t("Biçim ve düzen")} score={analysis.formatScore} checks={analysis.scoreDetails?.formatChecks} bar="bg-link" />
            <ScoreRow title={i18n.t("İçerik derinliği")} score={analysis.contentScore} checks={analysis.scoreDetails?.contentChecks} bar="bg-accent" />
          </ul>}
          {analysis.suggestions.length > 0 && <section className="border-t-2 border-ink pt-4">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><TriangleAlert size={19} className="text-danger" aria-hidden="true" />{i18n.t("Geliştirilmesi gereken alanlar")}</h2>
            {analysis.suggestionDetails.some((item) => item.suggested) && <p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{i18n.language === 'en' ? 'Use a suggested sentence only if it is true for you. Fill in the parts in [brackets] yourself.' : 'Önerilen cümleyi yalnızca senin için doğruysa kullan. [Köşeli parantez] içindeki yerleri kendin doldur.'}</p>}
            <ul className="mt-1 divide-y divide-line">{analysis.suggestions.map((text, index) => <Suggestion key={`${index}-${text}`} text={text} detail={analysis.suggestionDetails[index]} />)}</ul>
          </section>}
          <Findings title={i18n.t("Güçlü yönler")} items={analysis.strengths} icon={CheckCircle2} />
          <dl className="border-b border-line"><Fact title={i18n.t('Deneyim')} content={analysis.experienceSummary || i18n.t('CV’de deneyim bilgisi tespit edilmedi.')} /><Fact title={i18n.t("Eğitim")} content={analysis.educationSummary || i18n.t("CV’de eğitim bilgisi tespit edilmedi.")} /></dl>
          <section className="border-t-2 border-ink pt-4">
            <h2 className="font-display text-xl font-semibold text-ink">{i18n.t("Tespit edilen beceriler")} {analysis.skills?.length ? `(${analysis.skills.length})` : ''}</h2>
            <p className="mt-1 max-w-[62ch] text-sm text-muted">{i18n.t("CV içeriğinde geçen beceriler. Yetkinlik seviyesi ve doğrulama anlamına gelmez.")}</p>
            <div className="mt-4 flex flex-wrap gap-2">{analysis.skills?.length ? analysis.skills.map((skill) => <span key={skill} className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink">{skill}</span>) : <p className="text-sm text-muted">{i18n.t("Beceri tespit edilmedi.")}</p>}</div>
          </section>
          <p className="max-w-[70ch] border-l-2 border-accent pl-4 text-sm leading-6 text-muted">{i18n.t("Puanlar CV için tanımlı ölçütlerden hesaplanır. ATS ayrıştırılabilirliği belirli bir şirketin filtresini geçme garantisi değildir. İlan eşleşmesi, şirket ilanlarıyla ayrıca hesaplanacaktır.")}</p>
        </div>}
      </div>
    </div>
  </main>;
}
