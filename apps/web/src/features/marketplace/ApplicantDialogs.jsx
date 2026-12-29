import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Ic } from '../../design/icons.jsx';
import { Back } from '../../design/ui.jsx';
import { Person, StageTag, StageTrack } from './hireUi.jsx';
import { matchVerdicts } from './matchVerdicts.js';
import { L, agoText, candidateName, canReject, isClosed, moveLabel, nextStage } from './recruitment.js';

const verdictOrder = ['matched', 'partial', 'not_found', 'cannot_determine'];
const lower = (text) => text.toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr').replace('cv', 'CV');

function MatchResult({ match }) {
  const verdicts = matchVerdicts();
  const rows = [...match.evidence].sort((left, right) => verdictOrder.indexOf(left.verdict) - verdictOrder.indexOf(right.verdict) || right.weight - left.weight);
  const score = Math.min(100, Math.max(0, Number(match.score) || 0));
  return <>
    <div className="row score wrap"><p className={`big ${score >= 70 ? 'hi' : ''}`}>%{score}</p>
      <div className="grow stack"><div aria-hidden="true" className="vline">{rows.map((row, index) => <i key={`${row.title}-${index}`} title={row.title} className={(verdicts[row.verdict] ?? verdicts.cannot_determine).tone} style={{ flexGrow: row.weight || 1 }} />)}</div>
        <p className="vkey sm">{verdictOrder.filter((key) => rows.some((row) => row.verdict === key)).map((key) => <span key={key} className={verdicts[key].tone}><i aria-hidden="true" />{rows.filter((row) => row.verdict === key).length} {lower(verdicts[key].label)}</span>)}</p></div></div>
    <ul className="list vlist">{rows.map((row, index) => {
      const verdict = verdicts[row.verdict] ?? verdicts.cannot_determine;
      return <li key={`${row.title}-${index}`} className={verdict.tone}><details>
        <summary><span className="vi"><Ic n={verdict.icon} s={18} /></span><span className="grow brk">{row.title}{row.required && <span className="sm dim"> {L('gerekli', 'required')}</span>}</span><span className="sm vt">{verdict.label}</span><Ic n="next" s={18} /></summary>
        <p className="sub">{row.evidence || i18n.t('CV’de bu ölçüt için açıklayıcı kanıt bulunamadı.')}</p>
      </details></li>;
    })}</ul>
  </>;
}

function mailLink(detail, application) {
  if (!detail?.email) return null;
  if (application.status !== 'mulakat') return `mailto:${detail.email}`;
  const subject = L(`${application.jobTitle} başvurunuz: mülakat daveti`, `Your ${application.jobTitle} application: interview invitation`);
  const body = L(`Merhaba ${candidateName(application)},\n\n${application.jobTitle} pozisyonuna başvurduğunuz için teşekkür ederiz. Sizi bir görüşmeye davet etmek istiyoruz.\n\nTarih ve saat: \nYer veya bağlantı: \n\nSize uygun değilse başka bir zaman önerebilirsiniz.\n\nİyi günler`, `Hello ${candidateName(application)},\n\nThank you for applying for the ${application.jobTitle} position. We would like to invite you to an interview.\n\nDate and time: \nPlace or link: \n\nIf this does not suit you, please suggest another time.\n\nKind regards`);
  return `mailto:${detail.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function CandidateDetail({ application, detail, error, onRetry, notices, position, total, onBack, onPrevious, onNext, match, matchBusy, matchError, onEvaluate, criteria, criteriaLoading, criteriaError, onOpenCriteria, cvLoading, onLoadCv, onDownloadCv, saving, onMove }) {
  const name = detail?.candidateName?.trim() || candidateName(application);
  const forward = nextStage[application.status];
  const closed = isClosed(application.status);
  const mail = mailLink(detail, application);
  const profiles = detail ? [['LinkedIn', detail.linkedInUrl], ['GitHub', detail.gitHubUrl], [L('Portfolyo', 'Portfolio'), detail.portfolioUrl]].filter(([, url]) => /^https:\/\//i.test(url || '')) : [];
  const toAsk = !closed && match ? match.evidence.filter((row) => row.verdict !== 'matched').sort((left, right) => Number(right.required) - Number(left.required) || right.weight - left.weight).slice(0, 4) : [];
  // Sahnede en ağır dört ölçüt görünür: bulunan bağlanır, bulunmayan açıkta kalır.
  const links = match ? [...match.evidence].sort((left, right) => right.weight - left.weight).slice(0, 4).map((row) => (row.verdict === 'matched' ? 1 : 0)).sort((left, right) => right - left) : [];
  return <article aria-labelledby="applicant-title">
    <div className="row sp backrow"><Back onClick={onBack}>{L('Adaylara dön', 'Back to candidates')}</Back>
      {position >= 0 && total > 1 && <div className="row tight"><button type="button" disabled={!onPrevious} onClick={onPrevious ?? undefined} aria-label={L('Önceki aday', 'Previous candidate')} className="ico"><span className="flip"><Ic n="next" /></span></button><span className="pos sm dim">{position + 1} / {total}</span><button type="button" disabled={!onNext} onClick={onNext ?? undefined} aria-label={L('Sonraki aday', 'Next candidate')} className="ico"><Ic n="next" /></button></div>}
    </div>
    {notices}
    <header className="card stack g22">
      <div className="row wrap ahead"><Person name={name} className="lg" />
        <div className="grow stack tight2"><h1 id="applicant-title" className="h2x brk">{name}</h1>
          {detail && (detail.title || detail.location) && <p className="sub">{[detail.title, detail.location].filter(Boolean).join(', ')}</p>}
          <p className="sm dim">{L('Başvurduğu ilan:', 'Applied for:')} <b>{application.jobTitle}</b>, {agoText(application.createdAt).toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr')}</p></div>
        <div className="row wrap decide">{forward && <button type="button" disabled={saving} onClick={() => onMove(forward)} className="btn a">{saving ? L('Kaydediliyor...', 'Saving...') : moveLabel(application.status)}</button>}{canReject(application.status) && <button type="button" disabled={saving} onClick={() => onMove('reddedildi')} className="btn g danger">{i18n.t('Reddet')}</button>}{closed && <StageTag status={application.status} />}</div>
      </div>
      {!closed && <StageTrack status={application.status} />}
    </header>
    {error && <div role="alert" className="msg bad row sp wrap sec1"><span>{error}</span>{!detail && <button type="button" onClick={onRetry} className="btn g sm">{i18n.t('Yeniden dene')}</button>}</div>}
    {!detail ? !error && <PathoraLoader message={i18n.t('Aday bilgileri yükleniyor…')} /> : <div className="jd2 sec0">
      <div className="stack g22">
        <section className="card jh"><Scene name="match" className="jscene" eager state={{ links }} label={L('Adayın CV’si ile ilanın ölçütleri arasındaki bağlar', 'Links between the CV and the job criteria')} />
          <div className="stack bd"><h2>{L('İlana ne kadar uyuyor?', 'How well does the CV match?')}</h2>
            {match ? <MatchResult match={match} /> : <>
              <p className="sub">{!detail.cvFileName ? L('CV eklenmediği için puanlanamıyor.', 'No CV attached, so there is no score.') : criteriaLoading ? i18n.t('İlan ölçütleri yükleniyor...') : criteriaError ? i18n.t('İlan ölçütleri yüklenemedi. Yeniden deneyin.') : matchError ? i18n.t('Uyum sonucu yüklenemedi. Yeniden deneyin.') : criteria?.version ? L('CV, bu ilan için belirlediğin ölçütlerle karşılaştırılır.', 'The CV is compared with the criteria you set for this job.') : L('Önce bu ilanda neye bakılacağını belirle. Sonra CV’ler puanlanır.', 'First decide what matters for this job. Then CVs can be scored.')}</p>
              {detail.cvFileName && !criteriaLoading && !criteriaError && !matchError && <button type="button" disabled={matchBusy} onClick={criteria?.version ? onEvaluate : onOpenCriteria} className="btn p self">{criteria?.version ? matchBusy ? i18n.t('Değerlendiriliyor...') : L('CV’yi puanla', 'Score the CV') : L('Ölçütleri belirle', 'Set criteria')}</button>}
            </>}
            {match && <p className="sm dim">{L('Puan yalnızca CV’de yazanlara bakar. Yazmaması bilmediği anlamına gelmez; karar senindir.', 'The score only looks at what is in the CV. Missing does not mean unable; the decision is yours.')}</p>}</div></section>
        {toAsk.length > 0 && <section className="card stack"><h2>{L('Görüşmede bunları sor', 'Ask about these')}</h2>
          <p className="sub">{L('CV’den net anlaşılmayan konular:', 'Not clear from the CV:')}</p>
          <ul className="row wrap chips">{toAsk.map((row) => <li key={row.title} className="askt"><Ic n="chat" s={20} />{row.title}</li>)}</ul></section>}
        {detail.coverLetter && <section className="card stack"><h2>{i18n.t('Ön yazı')}</h2><p className="pre">{detail.coverLetter}</p></section>}
        {detail.summary && <section className="card stack"><h2>{i18n.t('Hakkında')}</h2><p className="pre">{detail.summary}</p></section>}
      </div>
      <aside className="stack g18 stickcol">
        <section className="card stack"><h2 className="h3">{i18n.t('Başvuru CV’si')}</h2>
          <p className="row"><span className="qi"><Ic n="cv" /></span><b className="brk">{detail.cvFileName || i18n.t('Bu başvuruya CV eklenmedi.')}</b></p>
          {detail.cvFileName && <div className="row">{detail.cvContentType === 'application/pdf' && <button type="button" disabled={cvLoading} onClick={onLoadCv} className="btn p grow">{cvLoading ? i18n.t('Açılıyor...') : L('CV’yi aç', 'Open CV')}</button>}<button type="button" disabled={cvLoading} onClick={onDownloadCv} aria-label={L('CV’yi indir', 'Download CV')} className="btn g"><Ic n="load" s={20} />{detail.cvContentType !== 'application/pdf' && i18n.t('İndir')}</button></div>}
        </section>
        <section className="card stack"><h2 className="h3">{i18n.t('İletişim')}</h2>
          {mail && <a href={mail} className={`btn wide ${application.status === 'mulakat' ? 'a' : 'g'}`}><Ic n="mail" s={20} />{application.status === 'mulakat' ? L('Mülakat daveti yaz', 'Write interview invite') : L('E-posta yaz', 'Send e-mail')}</a>}{detail.phone && <a href={`tel:${detail.phone}`} className="btn g wide"><Ic n="phone" s={20} />{detail.phone}</a>}{!detail.email && !detail.phone && <p className="sub">{i18n.t('İletişim bilgisi bulunmuyor.')}</p>}
          {detail.email && <p className="sm dim break-all">{detail.email}</p>}
          {profiles.length > 0 && <div className="row wrap">{profiles.map(([text, url]) => <a key={text} href={url} target="_blank" rel="noopener noreferrer" className="lk sm">{text}<Ic n="link" s={18} /></a>)}</div>}</section>
      </aside>
    </div>}
  </article>;
}

export function CvPreviewDialog({ url, fileName, onDownload, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="mveil cvveil" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="cv-preview-title" className="mbox cvbox">
      <header className="mhead"><h2 id="cv-preview-title" className="h3 brk">{fileName}</h2><div className="row tight"><button type="button" onClick={onDownload} className="btn g sm"><Ic n="load" s={18} />{i18n.t("İndir")}</button><button type="button" aria-label={i18n.t("CV önizlemesini kapat")} onClick={onClose} className="ico"><Ic n="x" /></button></div></header>
      <iframe title={L(`${fileName} önizlemesi`, `Preview of ${fileName}`)} src={url} />
    </section>
  </div>;
}
