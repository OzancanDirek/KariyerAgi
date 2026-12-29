import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useCallback, useEffect, useState } from 'react';
import i18n from '../../i18n.js';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { companyMemberApi } from './companyMemberApi.js';
import { Note, Person, RetryNote, RouteStrip, StageLine } from './hireUi.jsx';
import { L, candidateName, countStages, daysSince, daysUntil, deadlineText, formatDate, isExpired, jobTerms, stageName, stageSummary, stages, useRecruitment } from './recruitment.js';

const CHART_DAYS = 14;

// Kurulum: şirket kaydı, onay, ilk ilan, ilk başvuru.
function SetupRoute({ companies, jobs, onOpen }) {
  const approved = companies.some((company) => company.verificationStatus === 'onaylandi');
  const rejected = !approved && companies.some((company) => company.verificationStatus === 'reddedildi');
  const published = jobs.some((job) => job.status === 'yayinda');
  const done = [companies.length > 0, approved, published];
  const current = done.indexOf(false) === -1 ? 3 : done.indexOf(false);
  const stops = [[L('Şirketini tanıt', 'Add your company')], [L('Şirket onayı', 'Company approval')], [L('İlanını yayınla', 'Publish a job')], [L('Başvurular gelsin', 'Receive applications')]]
    .map(([text], index) => ({ id: `kurulum-${index}`, label: text, state: index < current ? 'done' : index === current ? 'current' : 'next' }));
  const copy = [
    [L('Önce şirketini tanıt', 'Start with your company'), L('Adını ve kısa bir açıklama yazman yeterli.', 'A name and a short description are enough.'), L('Şirketimi ekle', 'Add my company'), () => onOpen('company')],
    rejected
      ? [L('Şirket bilgilerini düzelt', 'Fix your company details'), L('Başvurun onaylanmadı. Bilgileri düzenleyip yeniden gönder.', 'Your request was not approved. Edit the details and send again.'), L('Bilgileri düzenle', 'Edit details'), () => onOpen('company')]
      : [L('Şirketin inceleniyor', 'Your company is under review'), L('Beklerken ilk ilanını taslak olarak hazırlayabilirsin.', 'Meanwhile you can draft your first job.'), L('Taslak ilan hazırla', 'Draft a job'), () => onOpen('employer-jobs', '?new=1')],
    [L('İlk ilanını yayınla', 'Publish your first job'), L('Şirketin onaylandı. Adaylar ilanını hemen görecek.', 'Your company is approved. Candidates will see the job right away.'), jobs.length ? L('İlanlarıma git', 'Go to my jobs') : L('İlan oluştur', 'Create a job'), () => onOpen('employer-jobs', jobs.length ? '' : '?new=1')],
    [L('İlanın yayında', 'Your job is live'), L('İlk başvuru gelince burada göreceksin.', 'The first application will show up here.'), L('İlanı gör', 'View the job'), () => onOpen('employer-jobs')],
  ][current];
  return <section className="card on today" aria-labelledby="setup-title">
    <div className="tx"><h1 id="setup-title">{copy[0]}</h1><p className="sub">{copy[1]}</p><div className="row wrap act"><button type="button" onClick={copy[3]} className="btn a">{copy[2]} <Go /></button></div></div>
    <Scene name="stairs" tone="dark" eager n={4} state={{ at: current, done: stops.map((stop) => (stop.state === 'done' ? 1 : 0)) }} label={L(`Kurulumun ${current} adımı bitti`, `${current} setup steps done`)} />
    <RouteStrip stops={stops.map((stop) => (stop.state === 'current' ? { ...stop, detail: <b className="here">{L('Buradasın', 'You are here')}</b> } : stop))} goal={L('İlk işe alım', 'First hire')} label={L('Kurulum adımları', 'Setup steps')} />
  </section>;
}

// İmza öğesi: adaylar, bulundukları aşamanın platformunda birer boncuk olarak durur.
function HiringLine({ applications, onOpen }) {
  const groups = stages.map((key) => ({ key, people: applications.filter((item) => item.status === key) }));
  const waiting = groups[0].people.length;
  const total = groups.reduce((sum, group) => sum + group.people.length, 0);
  const title = waiting > 0
    ? L(`${waiting} yeni başvuru seni bekliyor`, `${waiting} new application${waiting > 1 ? 's' : ''} waiting for you`)
    : total > 0 ? L('Yeni başvuruların hepsine baktın', 'You have seen every new application') : L('Şu an süreçte aday yok', 'No candidates in progress');
  const since = (item) => item.updatedAt ?? item.createdAt;
  const oldest = [...groups[0].people].sort((left, right) => new Date(since(left)) - new Date(since(right)))[0];
  const days = oldest ? daysSince(since(oldest)) : 0;
  const text = oldest
    ? days > 0 ? L(`En uzun bekleyen ${candidateName(oldest)}: ${days} gündür yanıt bekliyor.`, `${candidateName(oldest)} has waited the longest: ${days} day${days > 1 ? 's' : ''}.`) : L('Hepsi bugün geldi.', 'They all came in today.')
    : total > 0 ? L(`Süreçte ${total} aday var.`, `${total} candidate${total > 1 ? 's' : ''} in progress.`) : L('Yeni başvuru gelince burada göreceksin.', 'New applications will show up here.');
  const select = useCallback((index) => { if (stages[index]) onOpen('employer-candidates', `?stage=${stages[index]}`); }, [onOpen]);
  const names = (people) => people.length === 0 ? '' : `${people.slice(0, 2).map((item) => candidateName(item).split(/\s+/)[0]).join(', ')}${people.length > 2 ? ` +${people.length - 2}` : ''}`;
  return <section className="card on today hiring" aria-labelledby="hiring-title">
    <div className="tx"><h1 id="hiring-title">{title}</h1><p className="sub">{text}</p>
      <div className="row wrap act"><button type="button" onClick={() => onOpen('employer-candidates', waiting > 0 ? '?stage=gonderildi' : '')} className="btn a">{waiting > 0 ? L('Başvuruları incele', 'Review applications') : L('Adaylara git', 'Go to candidates')} <Go /></button></div></div>
    <Scene name="hire" tone="dark" eager onPick={select} state={{ counts: groups.map((group) => group.people.length) }} label={L('Adaylar dört aşamalı 3D yolda', 'Candidates on a 3D path with four stages')} />
    <RouteStrip label={L('Adayların bulunduğu aşamalar', 'Where candidates are')} stops={groups.map(({ key, people }, index) => ({ id: key, label: stageName(key), count: people.length, detail: names(people), state: index === 0 && waiting > 0 ? 'current' : key === 'teklif' && people.length ? 'offer' : people.length ? 'done' : 'next', onSelect: () => select(index) }))} />
  </section>;
}

function buildQueue({ applications, jobs, criteria }) {
  const oldestFirst = (left, right) => new Date(left.updatedAt ?? left.createdAt) - new Date(right.updatedAt ?? right.createdAt);
  const waitDays = (item) => daysSince(item.updatedAt ?? item.createdAt);
  const fresh = applications.filter((item) => item.status === 'gonderildi').sort(oldestFirst).map((item) => {
    const days = waitDays(item);
    return { id: item.id, person: candidateName(item), title: candidateName(item), detail: item.jobTitle, reason: days === 0 ? L('Bugün başvurdu', 'Applied today') : days === 1 ? L('Dün başvurdu', 'Applied yesterday') : L(`${days} gündür yanıt bekliyor`, `Waiting ${days} day${days > 1 ? 's' : ''}`), late: days >= 5, action: L('İncele', 'Review'), to: ['employer-candidates', `?candidate=${item.id}`] };
  });
  const stuck = applications.filter((item) => ['inceleniyor', 'mulakat'].includes(item.status) && waitDays(item) >= 5).sort(oldestFirst).map((item) => ({
    id: item.id, person: candidateName(item), title: candidateName(item), detail: item.jobTitle, late: waitDays(item) >= 10, reason: L(`${waitDays(item)} gündür “${stageName(item.status)}” aşamasında`, `In “${stageName(item.status)}” for ${waitDays(item)} days`), action: L('Karar ver', 'Decide'), to: ['employer-candidates', `?candidate=${item.id}`],
  }));
  const live = jobs.filter((job) => job.status === 'yayinda');
  const closing = live.filter((job) => job.applicationDeadline && daysUntil(job.applicationDeadline) <= 3).map((job) => ({
    id: `sure-${job.id}`, icon: 'date', title: job.title, detail: jobTerms(job), late: isExpired(job), reason: deadlineText(job), action: L('Süreyi uzat', 'Extend'), to: ['employer-jobs', `?edit=${job.id}`],
  }));
  const noCriteria = live.filter((job) => criteria[job.id] && !criteria[job.id].version && applications.some((item) => item.jobId === job.id)).map((job) => ({
    id: `olcut-${job.id}`, icon: 'aim', title: job.title, detail: L('Ölçüt olmadan CV’ler puanlanamaz', 'CVs cannot be scored without criteria'), reason: L('Ölçütler eksik', 'No criteria yet'), action: L('Ölçüt belirle', 'Set criteria'), to: ['employer-jobs', `?criteria=${job.id}`],
  }));
  return [...fresh.slice(0, 3), ...closing.slice(0, 2), ...stuck.slice(0, 2), ...noCriteria.slice(0, 1), ...fresh.slice(3)].slice(0, 6);
}

function Queue({ items, onOpen }) {
  return <section aria-labelledby="queue-title">
    <div className="row"><h2 id="queue-title">{L('Sıradaki işlerin', 'Up next')}</h2></div>
    {items.length === 0 ? <p className="card sub">{L('Bekleyen işin yok.', 'Nothing is waiting.')}</p>
      : <ul className="card list queue">{items.map(({ id, person, icon, title, detail, reason, late, action, to }) => <li key={id}><button type="button" onClick={() => onOpen(...to)} className="qrow">
        {person ? <Person name={person} /> : <span className="qi"><Ic n={icon} /></span>}
        <span><b className="brk">{title}</b><span className="sm dim">{detail}</span></span>
        <span className={`sm why ${late ? 'over' : ''}`}>{reason}</span>
        <span className="lk sm"><span className="act">{action}</span> <Go /></span>
      </button></li>)}</ul>}
  </section>;
}

/** Her gün bir tel, ucundaki boncuk o gün gelen başvuru sayısı. */
function ApplicationsChart({ applications }) {
  const days = Array.from({ length: CHART_DAYS }, (_, index) => {
    const ago = CHART_DAYS - 1 - index;
    const date = new Date(); date.setDate(date.getDate() - ago);
    return { ago, date, count: applications.filter((item) => daysSince(item.createdAt) === ago).length };
  });
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const top = Math.max(1, ...days.map((day) => day.count));
  return <section aria-labelledby="chart-title">
    <div className="row"><h2 id="chart-title">{L('Son 14 günde gelen başvurular', 'Applications in the last 14 days')}</h2></div>
    <div className="card stack chartc"><p className="big">{total}</p>
      <div role="img" aria-label={L(`Son 14 günde ${total} başvuru geldi; en yoğun gün ${total ? top : 0} başvuru.`, `${total} applications in 14 days; busiest day had ${total ? top : 0}.`)} className="days">
        {days.map((day) => <span key={day.ago} title={`${formatDate(day.date)}: ${day.count}`} className={`${day.count ? 'x' : ''} ${day.ago === 0 ? 'now' : ''}`} style={{ '--h': day.count / top }}>{day.count > 0 && <b>{day.count}</b>}<i /></span>)}
      </div>
      <p className="row sp sm dim"><span>{new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short' }).format(days[0].date)}</span><span>{L('Bugün', 'Today')}</span></p></div>
  </section>;
}

function OpenJobs({ jobs, applications, onOpen }) {
  return <section aria-labelledby="open-jobs-title" className="sec">
    <div className="row sp"><h2 id="open-jobs-title">{L('Yayındaki ilanlar', 'Live jobs')}</h2><button type="button" onClick={() => onOpen('employer-jobs', '?new=1')} className="btn g sm"><Ic n="plus" s={18} />{i18n.t('Yeni ilan')}</button></div>
    {jobs.length === 0 ? <p className="card sub sec1">{L('Yayında ilanın yok.', 'You have no live jobs.')}</p>
      : <ul className="cards three">{jobs.map((job) => {
        const own = applications.filter((item) => item.jobId === job.id);
        const counts = countStages(own);
        const summary = stageSummary(counts) || L('Henüz aday yok', 'No candidates yet');
        return <li key={job.id} className="flex"><button type="button" onClick={() => onOpen('employer-candidates', `?job=${job.id}`)} className="card jc">
          <span className="row sp top"><span><b className="jt brk">{job.title}</b><span className="sm dim">{jobTerms(job)}</span></span><span className="num"><b>{own.length}</b><span className="sm dim">{L('başvuru', 'applied')}</span></span></span>
          <span className="mt-auto stack tight2"><StageLine counts={counts} label={summary} /><span className="sm">{summary}</span></span>
          <span className="foot row sp"><span className={`sm ${isExpired(job) ? 'over' : 'dim'}`}>{deadlineText(job)}</span><Go /></span>
        </button></li>;
      })}</ul>}
  </section>;
}

/** Başka bir şirketin ekip daveti; şirketi olmayan işveren de görür. */
function InviteNotice({ runAuthenticated, onOpen }) {
  const [invites, setInvites] = useState([]);
  useEffect(() => {
    let active = true;
    runAuthenticated((token) => companyMemberApi.mine(token)).then((list) => { if (active) setInvites(list.filter((item) => item.role === 'ise_alim' && item.status === 'beklemede')); }).catch(() => {});
    return () => { active = false; };
  }, [runAuthenticated]);
  if (invites.length === 0) return null;
  const names = invites.map((item) => item.companyName).filter(Boolean).join(', ');
  return <Note action={L('Daveti gör', 'View invitation')} onAction={() => onOpen('company')}>{L(`${names} seni işe alım ekibine davet etti.`, `${names} invited you to its hiring team.`)}</Note>;
}

export function EmployerHomeScreen({ runAuthenticated, onOpen }) {
  const data = useRecruitment(runAuthenticated);
  const { companies, jobs, applications, loading, error, failedJobs, reload } = data;
  const live = jobs.filter((job) => job.status === 'yayinda');
  return <main className="in">
    {error && <RetryNote tone="bad" onRetry={reload}>{error}</RetryNote>}
    {failedJobs.length > 0 && <RetryNote onRetry={reload}>{L(`${failedJobs.length} ilanın başvuruları yüklenemedi. Sayılar eksik olabilir.`, `Applications for ${failedJobs.length} jobs could not be loaded. Counts may be incomplete.`)}</RetryNote>}
    <InviteNotice runAuthenticated={runAuthenticated} onOpen={onOpen} />
    {loading ? <PathoraLoader />
      : error && !companies.length ? null
        : applications.length === 0 && failedJobs.length === 0 ? <SetupRoute companies={companies} jobs={jobs} onOpen={onOpen} />
          : <>
            <HiringLine applications={applications} onOpen={onOpen} />
            <div className="homeg sec"><Queue items={buildQueue(data)} onOpen={onOpen} /><ApplicationsChart applications={applications} /></div>
            <OpenJobs jobs={live} applications={applications} onOpen={onOpen} />
          </>}
  </main>;
}
