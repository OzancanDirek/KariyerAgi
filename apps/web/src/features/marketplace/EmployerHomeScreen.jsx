import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useEffect, useState } from 'react';
import i18n from '../../i18n.js';
import { companyMemberApi } from './companyMemberApi.js';
import { ArrowRight, CalendarClock, ListChecks, Plus } from 'lucide-react';
import { MapPanel, RouteMap } from '../../shared/ui/RouteMap.jsx';
import { Avatar, StageBar, alertBox, btnOutline, btnSmall, warnBox } from './employerUi.jsx';
import { L, candidateName, countStages, daysSince, daysUntil, deadlineText, formatDate, isExpired, jobTerms, stageName, stageSummary, stages, useRecruitment } from './recruitment.js';

const lightButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-white px-5 text-base font-semibold text-ink hover:bg-wash focus-visible:outline-white';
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
  return <MapPanel className="page-in p-6 sm:p-9">
    <h1 className="font-display text-3xl font-semibold sm:text-4xl">{copy[0]}</h1>
    <p className="mt-2 max-w-[52ch] text-lg leading-7 text-white/80">{copy[1]}</p>
    <button type="button" onClick={copy[3]} className={`${lightButton} mt-5`}>{copy[2]}</button>
    <div className="mt-6"><RouteMap stops={stops} goal={L('İlk işe alım', 'First hire')} label={L('Kurulum adımları', 'Setup steps')} /></div>
  </MapPanel>;
}

// İmza öğesi: adaylar, bulundukları durağın altında yüzleriyle durur.
function HiringLine({ applications, onOpen }) {
  const groups = stages.map((key) => ({ key, people: applications.filter((item) => item.status === key) }));
  const waiting = groups[0].people.length;
  const total = groups.reduce((sum, group) => sum + group.people.length, 0);
  const title = waiting > 0
    ? L(`${waiting} yeni başvuru seni bekliyor`, `${waiting} new application${waiting > 1 ? 's' : ''} waiting for you`)
    : total > 0 ? L('Yeni başvuruların hepsine baktın', 'You have seen every new application') : L('Şu an süreçte aday yok', 'No candidates in progress');
  return <MapPanel className="page-in">
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-6 sm:px-9 sm:pt-8">
      <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
      <button type="button" onClick={() => onOpen('employer-candidates', waiting > 0 ? '?stage=gonderildi' : '')} className={lightButton}>{waiting > 0 ? L('Başvuruları incele', 'Review applications') : L('Adaylara git', 'Go to candidates')}<ArrowRight size={18} aria-hidden="true" /></button>
    </div>
    <ol className="relative grid px-6 pb-6 sm:px-9 sm:pb-8 md:grid-cols-4" aria-label={L('Adayların bulunduğu aşamalar', 'Where candidates are')}>
      {groups.map(({ key, people }, index) => {
        const here = index === 0 && waiting > 0;
        return <li key={key} className="relative">
          <span aria-hidden="true" className={`absolute hidden h-0.5 bg-white/40 md:block ${index === stages.length - 1 ? 'w-0' : 'inset-x-0'} top-[17px]`} />
          <span aria-hidden="true" className={`absolute left-[13px] w-0.5 bg-white/40 md:hidden ${index === stages.length - 1 ? 'h-0' : 'inset-y-0'} top-5`} />
          <button type="button" onClick={() => onOpen('employer-candidates', `?stage=${key}`)} className="group relative flex w-full items-center gap-4 rounded-md py-3 text-left focus-visible:outline-white md:block md:py-0 md:pr-4">
            <span aria-hidden="true" className={`flex size-7 shrink-0 md:mt-1 ${here ? 'bg-accent ring-4 ring-ink' : 'rounded-full border-2 border-white/70 bg-ink ring-4 ring-ink'}`} />
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 md:mt-4 md:block">
              <span className="flex items-baseline gap-3 md:block"><span className="font-display text-4xl font-semibold leading-none tabular-nums md:text-5xl">{people.length}</span><span className="text-base font-semibold group-hover:underline md:mt-2 md:block">{stageName(key)}</span></span>
              <span className="flex min-h-10 items-center md:mt-4">{people.slice(0, 4).map((item) => <Avatar key={item.id} name={candidateName(item)} size="sm" className="-mr-2 ring-2 ring-ink max-md:hidden" />)}{people.length > 4 && <span className="ml-4 text-sm font-semibold text-white/80 max-md:hidden">+{people.length - 4}</span>}<ArrowRight size={18} className="text-white/70 md:hidden" aria-hidden="true" /></span>
            </span>
          </button>
        </li>;
      })}
    </ol>
  </MapPanel>;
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
    id: `sure-${job.id}`, icon: CalendarClock, title: job.title, detail: jobTerms(job), late: isExpired(job), reason: deadlineText(job), action: L('Süreyi uzat', 'Extend'), to: ['employer-jobs', `?edit=${job.id}`],
  }));
  const noCriteria = live.filter((job) => criteria[job.id] && !criteria[job.id].version && applications.some((item) => item.jobId === job.id)).map((job) => ({
    id: `olcut-${job.id}`, icon: ListChecks, title: job.title, detail: L('Ölçüt olmadan CV’ler puanlanamaz', 'CVs cannot be scored without criteria'), reason: L('Ölçütler eksik', 'No criteria yet'), action: L('Ölçüt belirle', 'Set criteria'), to: ['employer-jobs', `?criteria=${job.id}`],
  }));
  return [...fresh.slice(0, 3), ...closing.slice(0, 2), ...stuck.slice(0, 2), ...noCriteria.slice(0, 1), ...fresh.slice(3)].slice(0, 6);
}

function Queue({ items, onOpen }) {
  return <section aria-labelledby="queue-title">
    <h2 id="queue-title" className="font-display text-2xl font-semibold text-ink">{L('Sıradaki işlerin', 'Up next')}</h2>
    {items.length === 0 ? <p className="mt-4 rounded-md border border-line-strong bg-surface p-6 text-base text-muted">{L('Bekleyen işin yok.', 'Nothing is waiting.')}</p>
      : <ul className="mt-4 divide-y divide-line rounded-md border border-line-strong bg-surface">{items.map(({ id, person, icon: Icon, title, detail, reason, late, action, to }) => <li key={id}>
        <button type="button" onClick={() => onOpen(...to)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3.5 text-left hover:bg-wash sm:px-5">
          {person ? <Avatar name={person} size="sm" /> : <span className="flex size-10 items-center justify-center rounded-md bg-wash text-ink"><Icon size={20} aria-hidden="true" /></span>}
          <span className="min-w-0 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)] sm:items-center sm:gap-4">
            <span className="block min-w-0"><span className="block truncate text-base font-semibold text-ink">{title}</span><span className="block truncate text-sm text-muted">{detail}</span></span>
            <span className={`block text-sm font-semibold ${late ? 'text-danger' : 'text-ink'}`}>{reason}</span>
          </span>
          <span className="inline-flex items-center justify-end gap-1.5 text-sm font-semibold text-link sm:min-w-28"><span className="max-sm:sr-only">{action}</span><ArrowRight size={17} aria-hidden="true" /></span>
        </button>
      </li>)}</ul>}
  </section>;
}

function ApplicationsChart({ applications }) {
  const days = Array.from({ length: CHART_DAYS }, (_, index) => {
    const ago = CHART_DAYS - 1 - index;
    const date = new Date(); date.setDate(date.getDate() - ago);
    return { ago, date, count: applications.filter((item) => daysSince(item.createdAt) === ago).length };
  });
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const top = Math.max(1, ...days.map((day) => day.count));
  return <section aria-labelledby="chart-title" className="rounded-md border border-line-strong bg-surface p-5">
    <h2 id="chart-title" className="text-base font-semibold text-ink">{L('Son 14 günde gelen başvurular', 'Applications in the last 14 days')}</h2>
    <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-ink">{total}</p>
    <div role="img" aria-label={L(`Son 14 günde ${total} başvuru geldi; en yoğun gün ${total ? top : 0} başvuru.`, `${total} applications in 14 days; busiest day had ${total ? top : 0}.`)} className="mt-4 flex h-28 items-end gap-1 border-b border-line-strong">
      {days.map((day) => <span key={day.ago} title={`${formatDate(day.date)}: ${day.count}`} className="flex h-full flex-1 flex-col items-center justify-end">
        {day.count > 0 && <span className="text-[13px] leading-5 tabular-nums text-muted">{day.count}</span>}
        <span className={`w-full rounded-t-sm ${day.count ? 'bg-stage-3' : 'bg-line'}`} style={{ height: day.count ? `${(day.count / top) * 78}%` : 2 }} />
      </span>)}
    </div>
    <p className="mt-2 flex justify-between text-[13px] text-soft"><span>{new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short' }).format(days[0].date)}</span><span>{L('Bugün', 'Today')}</span></p>
  </section>;
}

function OpenJobs({ jobs, applications, onOpen }) {
  return <section aria-labelledby="open-jobs-title">
    <div className="flex items-center justify-between gap-4"><h2 id="open-jobs-title" className="font-display text-2xl font-semibold text-ink">{L('Yayındaki ilanlar', 'Live jobs')}</h2><button type="button" onClick={() => onOpen('employer-jobs', '?new=1')} className={btnSmall}><Plus size={17} aria-hidden="true" />{i18n.t('Yeni ilan')}</button></div>
    {jobs.length === 0 ? <p className="mt-4 rounded-md border border-line-strong bg-surface p-6 text-base text-muted">{L('Yayında ilanın yok.', 'You have no live jobs.')}</p>
      : <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{jobs.map((job) => {
        const own = applications.filter((item) => item.jobId === job.id);
        const counts = countStages(own);
        const summary = stageSummary(counts) || L('Henüz aday yok', 'No candidates yet');
        return <li key={job.id}><button type="button" onClick={() => onOpen('employer-candidates', `?job=${job.id}`)} className="flex h-full w-full flex-col rounded-md border border-line-strong bg-surface p-5 text-left hover:border-ink">
          <span className="flex w-full items-start justify-between gap-4"><span className="min-w-0"><span className="block font-display text-xl font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{job.title}</span><span className="block text-sm text-muted">{jobTerms(job)}</span></span><span className="shrink-0 text-right"><span className="block font-display text-3xl font-semibold leading-none tabular-nums text-ink">{own.length}</span><span className="text-[13px] text-soft">{L('başvuru', 'applied')}</span></span></span>
          <span className="mt-auto block w-full pt-5"><StageBar counts={counts} label={summary} /></span>
          <span className="mt-2 text-sm text-muted">{summary}</span>
          <span className={`mt-1 text-sm ${isExpired(job) ? 'font-semibold text-danger' : 'text-soft'}`}>{deadlineText(job)}</span>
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
  return <div role="status" className={`${warnBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{L(`${names} seni işe alım ekibine davet etti.`, `${names} invited you to its hiring team.`)}</span><button type="button" onClick={() => onOpen('company')} className={btnOutline}>{L('Daveti gör', 'View invitation')}</button></div>;
}

export function EmployerHomeScreen({ runAuthenticated, onOpen }) {
  const data = useRecruitment(runAuthenticated);
  const { companies, jobs, applications, loading, error, failedJobs, reload } = data;
  const live = jobs.filter((job) => job.status === 'yayinda');
  return <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 md:py-9">
    {error && <div role="alert" className={`${alertBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{error}</span><button type="button" onClick={reload} className={btnOutline}>{i18n.t('Yeniden dene')}</button></div>}
    {failedJobs.length > 0 && <div role="alert" className={`${warnBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{L(`${failedJobs.length} ilanın başvuruları yüklenemedi. Sayılar eksik olabilir.`, `Applications for ${failedJobs.length} jobs could not be loaded. Counts may be incomplete.`)}</span><button type="button" onClick={reload} className={btnSmall}>{i18n.t('Yeniden dene')}</button></div>}
    <InviteNotice runAuthenticated={runAuthenticated} onOpen={onOpen} />
    {loading ? <PathoraLoader />
      : error && !companies.length ? null
        : applications.length === 0 && failedJobs.length === 0 ? <SetupRoute companies={companies} jobs={jobs} onOpen={onOpen} />
          : <div className="space-y-9">
            <HiringLine applications={applications} onOpen={onOpen} />
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]"><Queue items={buildQueue(data)} onOpen={onOpen} /><div className="lg:pt-12"><ApplicationsChart applications={applications} /></div></div>
            <OpenJobs jobs={live} applications={applications} onOpen={onOpen} />
          </div>}
  </main>;
}
