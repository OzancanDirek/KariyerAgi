import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Scene } from '../../../design/Scene.jsx';
import { Go, Ic } from '../../../design/icons.jsx';
import { Empty } from '../../../design/ui.jsx';
import { cvApi } from '../../profile/api/cvApi.js';
import { cvAnalysisApi } from '../api/cvAnalysisApi.js';

const sectionNames = () => (i18n.language === 'en'
  ? { ozet: 'Summary', deneyim: 'Experience', egitim: 'Education', beceriler: 'Skills', projeler: 'Projects', sertifikalar: 'Certificates', genel: 'General' }
  : { ozet: 'Özet', deneyim: 'Deneyim', egitim: 'Eğitim', beceriler: 'Beceriler', projeler: 'Projeler', sertifikalar: 'Sertifikalar', genel: 'Genel' });

// Öneri; varsa CV'deki cümle ve daha iyi hali yan yana.
function Suggestion({ text, detail, onPoint, onLeave }) {
  const [copied, setCopied] = useState(false);
  const en = i18n.language === 'en';
  const section = sectionNames()[detail?.section];
  async function copy() {
    try { await navigator.clipboard.writeText(detail.suggested); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* Pano kapalıysa cümle elle seçilebilir. */ }
  }
  return <li className="find" tabIndex={0} onMouseEnter={onPoint} onFocus={onPoint} onMouseLeave={onLeave} onBlur={onLeave}><div className="stack tight2">
    {section && <p className="sm dim"><b>{section}</b></p>}
    <p>{text}</p>
    {detail?.current && detail?.suggested && <div className="two">
      <div className="sub-card stack tight2"><p className="sm dim"><b>{en ? 'In your CV now' : 'CV’nde şu an'}</b></p><p className="brk">{detail.current}</p></div>
      <div className="sub-card stack tight2 better"><p className="sm"><b>{en ? 'Write it like this' : 'Şöyle yazabilirsin'}</b></p><p className="brk">{detail.suggested}</p><button type="button" onClick={copy} className="btn t sm self"><span aria-live="polite">{copied ? (en ? 'Copied' : 'Kopyalandı') : (en ? 'Copy sentence' : 'Cümleyi kopyala')}</span></button></div>
    </div>}
  </div></li>;
}

function ScoreRow({ title, score, checks, color }) {
  if (score == null) return null;
  return <li><div className="crit"><span>{title}</span><span className="bar" role="img" aria-label={`${title}: ${score}/100`}><i style={{ '--v': `${Math.min(100, Math.max(0, score))}%`, '--c': `var(${color})` }} /></span><b>{score}</b></div>
    {checks?.length > 0 && <details className="sm"><summary><Ic n="next" s={18} />{i18n.t('Puan nasıl hesaplandı?')}</summary><ul className="list kv">{checks.map((check) => <li key={check.label} className="row sp py-2"><span className="row tight">{check.passed ? <Ic n="ok" s={16} /> : <span className="nochk" aria-hidden="true" />}{check.label}</span><b>{check.passed ? `+${check.points}` : '0'}</b></li>)}</ul></details>}</li>;
}

// 3D CV'de ilgili bölüm öne çıkar: özet üstte, deneyim ortada, diğerleri altta.
const sceneSection = { ozet: 0, genel: 0, deneyim: 1 };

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
  const [hot, setHot] = useState(-1);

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
  const en = i18n.language === 'en';
  return <main className="in">
    <div className="ph"><h1>{en ? 'Review my CV' : 'CV’mi değerlendir'}</h1><p className="sub">{i18n.t('CV’ndeki beceri, eğitim ve deneyim bilgilerini incele. Öneriler yapay zekâ değerlendirmesidir.')}</p></div>
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}
    <div className="an">
      <section className="card left"><Scene name="cv" eager state={{ scan: analyzing, hot }} label={en ? 'A 3D CV being scanned' : 'Taranan 3D CV'} />
        <div className="stack g18 pad">{files.length > 0 ? <>
          <div className="f"><label htmlFor="analysis-cv">{i18n.t('Analiz edilecek CV')}</label><select id="analysis-cv" value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setAcknowledged(false); }}>{files.map((file) => <option key={file.id} value={file.id}>{file.fileName}{file.isPrimary ? ` · ${i18n.t('Birincil')}` : ''}</option>)}</select></div>
          <label className="ck"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /><span>{i18n.t("Seçtiğim CV dosyasının analiz için Google Gemini hizmetine gönderileceğini ve analiz sonucunun hesabımda saklanacağını anladım. Bu işlem isteğe bağlıdır; onay vermeden diğer özellikleri kullanabilirim.")}</span></label>
          <button type="button" disabled={analyzeDisabled} onClick={analyze} className="btn a">{i18n.t(analyzing ? 'Analiz ediliyor...' : analysis ? 'Yeniden analiz et' : 'CV’yi analiz et')}</button>
          {quota && <p className="sm dim">{i18n.t("Bugün kalan analiz hakkı:")} <strong>{quota.remaining}/{quota.dailyLimit}</strong>{quota.remaining === 0 && (i18n.language === 'en' ? ` · Resets on ${new Date(quota.resetsAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.` : ` · ${new Date(quota.resetsAt).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })} tarihinde yenilenir.`)}</p>}
        </> : !loading && <><p><b>{i18n.t('Analiz için önce CV yükle.')}</b></p><button type="button" onClick={onOpenCvs} className="btn a self">{i18n.t('CV yükle')} <Go /></button></>}</div></section>
      <section className="stack g28">
        {analyzing ? <PathoraLoader message={i18n.t('CV’n analiz ediliyor…')} hint={en ? 'This can take up to a minute. You can stay on this page.' : 'Bu işlem bir dakikayı bulabilir. Bu sayfada bekleyebilirsin.'} /> : loading && <PathoraLoader message={i18n.t('CV bilgilerin yükleniyor…')} />}
        {!loading && !analyzing && selectedFile && !analysis && <Empty as="h2" title={selectedFile.fileName} text={i18n.t('için henüz analiz yapılmadı.')} />}
        {analysis && !analyzing && <>
          <div><p className="sm dim brk">{en ? `${i18n.t('için değerlendirme')} ${selectedFile?.fileName || 'CV'}` : `${selectedFile?.fileName || 'CV'} ${i18n.t('için değerlendirme')}`} · {analysis.createdAt && !Number.isNaN(Date.parse(analysis.createdAt)) ? new Date(analysis.createdAt).toLocaleString(en ? 'en-US' : 'tr-TR', { dateStyle: 'long', timeStyle: 'short' }) : i18n.t('Analiz tarihi belirtilmedi')}</p>
            <div className="row score">{analysis.overallScore != null && <span className="big">{analysis.overallScore}<small> / 100</small></span>}<div><h2>{i18n.t('Genel CV puanı')}</h2><p className="sub">{analysis.summary}</p></div></div>
            {(analysis.atsScore != null || analysis.formatScore != null || analysis.contentScore != null) && <ul className="list">
              <ScoreRow title={i18n.t('ATS ayrıştırılabilirliği')} score={analysis.atsScore} checks={analysis.scoreDetails?.atsChecks} color="--teal" />
              <ScoreRow title={i18n.t('Biçim ve düzen')} score={analysis.formatScore} checks={analysis.scoreDetails?.formatChecks} color="--blue" />
              <ScoreRow title={i18n.t('İçerik derinliği')} score={analysis.contentScore} checks={analysis.scoreDetails?.contentChecks} color="--amber" />
            </ul>}</div>
          {analysis.suggestions.length > 0 && <div><h2>{i18n.t('Geliştirilmesi gereken alanlar')}</h2>
            {analysis.suggestionDetails.some((item) => item.suggested) && <p className="sub sm">{en ? 'Use a suggested sentence only if it is true for you. Fill in the parts in [brackets] yourself.' : 'Önerilen cümleyi yalnızca senin için doğruysa kullan. [Köşeli parantez] içindeki yerleri kendin doldur.'}</p>}
            <ul className="finds">{analysis.suggestions.map((text, index) => <Suggestion key={`${index}-${text}`} text={text} detail={analysis.suggestionDetails[index]} onPoint={() => setHot(sceneSection[analysis.suggestionDetails[index]?.section] ?? 2)} onLeave={() => setHot(-1)} />)}</ul></div>}
          {analysis.strengths?.length > 0 && <div><h2>{i18n.t('Güçlü yönler')}</h2><ul className="finds">{analysis.strengths.map((item, index) => <li key={`${index}-${item}`} className="find g"><span>{item}</span></li>)}</ul></div>}
          <dl className="list kv wide3"><div><dt>{i18n.t('Deneyim')}</dt><dd>{analysis.experienceSummary || i18n.t('CV’de deneyim bilgisi tespit edilmedi.')}</dd></div><div><dt>{i18n.t('Eğitim')}</dt><dd>{analysis.educationSummary || i18n.t('CV’de eğitim bilgisi tespit edilmedi.')}</dd></div></dl>
          <div><h2>{i18n.t('Tespit edilen beceriler')} {analysis.skills?.length ? `(${analysis.skills.length})` : ''}</h2><p className="sub sm">{i18n.t('CV içeriğinde geçen beceriler. Yetkinlik seviyesi ve doğrulama anlamına gelmez.')}</p>
            {analysis.skills?.length ? <ul className="row wrap chips sec1">{analysis.skills.map((skill) => <li key={skill} className="tag">{skill}</li>)}</ul> : <p className="sm dim">{i18n.t('Beceri tespit edilmedi.')}</p>}</div>
          <p className="sm dim">{i18n.t('Puanlar CV için tanımlı ölçütlerden hesaplanır. ATS ayrıştırılabilirliği belirli bir şirketin filtresini geçme garantisi değildir. İlan eşleşmesi, şirket ilanlarıyla ayrıca hesaplanacaktır.')}</p>
        </>}
      </section>
    </div>
  </main>;
}
