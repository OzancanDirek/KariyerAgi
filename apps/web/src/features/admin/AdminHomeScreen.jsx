import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Building2, Link2, RefreshCw } from 'lucide-react';
import { MapPanel } from '../../shared/ui/RouteMap.jsx';
import { request } from '../../shared/api/request.js';
import { alertBox, btnOutline } from '../marketplace/employerUi.jsx';
import { companyApi } from '../marketplace/companyApi.js';
import { L, daysSince } from '../marketplace/recruitment.js';
import { isStale, skillCoverage } from './adminContent.js';

const cellFill = { full: 'bg-[#F9FAF8]', course: 'bg-[#8FB3A3]', resource: 'bg-[#6F8BB0]', none: 'bg-white/15' };

function CoverageMap({ coverage, onOpen }) {
  const total = coverage.length;
  const count = (state) => coverage.filter((item) => item.state === state).length;
  const rows = [
    ['full', L('Ders ve kaynak var', 'Course and resources'), null],
    ['course', L('Yalnızca ders var', 'Course only'), null],
    ['resource', L('Yalnızca kaynak var', 'Resources only'), null],
    ['none', L('Henüz içerik yok', 'No content yet'), () => onOpen('resource-management', '?show=missing')],
  ];
  return <div className="grid items-center gap-x-10 gap-y-6 border-t border-white/15 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_300px]">
    <div><h2 className="text-lg font-semibold">{L(`Katalogdaki ${total} beceri`, `${total} skills in the catalog`)}</h2>
      <div role="img" aria-label={rows.map(([key, text]) => `${text}: ${count(key)}`).join(', ')} className="mt-4 flex flex-wrap gap-1">{coverage.map((item) => <span key={item.id} title={`${i18n.t(item.name)}: ${rows.find(([key]) => key === item.state)[1]}`} className={`size-4 rounded-[3px] sm:size-5 ${cellFill[item.state]}`} />)}</div></div>
    <ul>{rows.map(([key, text, open]) => { const body = <><span aria-hidden="true" className={`size-4 shrink-0 rounded-[3px] ${cellFill[key]}`} /><span className="flex-1">{text}</span><strong className="font-display text-2xl font-semibold tabular-nums">{count(key)}</strong></>; return <li key={key}>{open && count(key) > 0 ? <button type="button" onClick={open} className="flex min-h-12 w-full items-center gap-3 rounded-md text-left text-base underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:outline-white">{body}</button> : <div className="flex min-h-12 items-center gap-3 text-base">{body}</div>}</li>; })}</ul>
  </div>;
}

export function AdminHomeScreen({ runAuthenticated, onOpen }) {
  const [data, setData] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    runAuthenticated((token) => Promise.allSettled([
      companyApi.pending(token), request('learning-resources', 'manage', { token }), request('learning-resources', 'manage/skills', { token }), request('quiz', 'manage', { token }),
    ]).then((results) => {
      // Oturum yenileme mekanizması yalnızca fırlatılan hatayı görür.
      const expired = results.find((result) => result.reason?.status === 401);
      if (expired) throw expired.reason;
      return results;
    })).then((results) => { if (active) setData({ values: results.map((result) => result.value ?? null), errors: [...new Set(results.filter((result) => result.reason).map((result) => result.reason.message))] }); })
      .catch((cause) => { if (active) setData({ values: [null, null, null, null], errors: [cause.message] }); });
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  if (!data) return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8"><p className="text-base text-muted">{i18n.t('Yükleniyor...')}</p></main>;
  const [companies, resources, skills, courses] = data.values;
  const waiting = companies?.length ?? 0;
  const coverage = skills && resources && courses ? skillCoverage(skills, resources, courses) : null;
  const drafts = (courses ?? []).filter((item) => !item.published);
  const stale = (resources ?? []).filter((item) => item.active && isStale(item));
  const hidden = (resources ?? []).filter((item) => !item.active);
  const oldest = (companies ?? []).reduce((days, item) => Math.max(days, daysSince(item.updatedAt ?? item.createdAt)), 0);
  const title = companies === null ? L('Şirketler yüklenemedi', 'Companies could not be loaded') : waiting ? L(`${waiting} şirket onayını bekliyor`, `${waiting} compan${waiting === 1 ? 'y is' : 'ies are'} waiting for approval`) : L('Onay bekleyen şirket yok', 'No companies are waiting');
  const jobs = [
    waiting && { icon: Building2, title: L('Şirketleri incele', 'Review companies'), detail: oldest ? L(`En eskisi ${oldest} gündür bekliyor`, `The oldest has waited ${oldest} days`) : L('Bugün geldi', 'Arrived today'), late: oldest >= 3, count: waiting, to: ['company-review'] },
    drafts.length && { icon: BookOpen, title: L('Taslak dersleri tamamla', 'Finish draft courses'), detail: L('Adaylar bunları göremiyor', 'Candidates cannot see these'), count: drafts.length, to: ['quiz-management'] },
    stale.length && { icon: RefreshCw, title: L('Eski bağlantıları kontrol et', 'Check old links'), detail: L('6 aydır kontrol edilmedi', 'Not checked for 6 months'), count: stale.length, to: ['resource-management', '?show=stale'] },
    hidden.length && { icon: Link2, title: L('Gizli kaynaklara bak', 'Look at hidden resources'), detail: L('Yayında değiller', 'They are not live'), count: hidden.length, to: ['resource-management', '?show=hidden'] },
  ].filter(Boolean);

  return <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 md:py-9">
    {data.errors.length > 0 && <div role="alert" className={`${alertBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{data.errors.join(' ')}</span><button type="button" onClick={() => { setData(null); setReloadKey((key) => key + 1); }} className={btnOutline}>{i18n.t('Yeniden dene')}</button></div>}
    <MapPanel className="page-in">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-6 sm:px-9 sm:py-8"><h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>{waiting > 0 && <button type="button" onClick={() => onOpen('company-review')} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-5 text-base font-semibold text-ink hover:bg-wash focus-visible:outline-white">{L('Şirketleri incele', 'Review companies')}<ArrowRight size={18} aria-hidden="true" /></button>}</div>
      {coverage?.length > 0 && <CoverageMap coverage={coverage} onOpen={onOpen} />}
    </MapPanel>
    <section aria-labelledby="admin-queue" className="mt-9"><h2 id="admin-queue" className="font-display text-2xl font-semibold text-ink">{L('Sıradaki işlerin', 'Up next')}</h2>
      {jobs.length === 0 ? <p className="mt-4 rounded-md border border-line-strong bg-surface p-6 text-base text-muted">{data.errors.length ? L('Bilgilerin tamamı yüklenemedi.', 'Some information could not be loaded.') : L('Bekleyen işin yok.', 'Nothing is waiting.')}</p>
        : <ul className="mt-4 divide-y divide-line rounded-md border border-line-strong bg-surface">{jobs.map(({ icon: Icon, title: text, detail, late, count, to }) => <li key={text}><button type="button" onClick={() => onOpen(...to)} className="flex min-h-[72px] w-full items-center gap-4 px-4 py-3 text-left hover:bg-wash sm:px-5"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-wash text-ink"><Icon size={21} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block text-base font-semibold text-ink">{text}</span><span className={`block text-sm ${late ? 'font-semibold text-danger' : 'text-muted'}`}>{detail}</span></span><span className="font-display text-3xl font-semibold tabular-nums text-ink">{count}</span><ArrowRight size={18} className="text-link" aria-hidden="true" /></button></li>)}</ul>}
    </section>
  </main>;
}
