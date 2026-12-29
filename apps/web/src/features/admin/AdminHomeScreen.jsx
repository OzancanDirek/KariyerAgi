import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { request } from '../../shared/api/request.js';
import { companyApi } from '../marketplace/companyApi.js';
import { RetryNote } from '../marketplace/hireUi.jsx';
import { L, daysSince } from '../marketplace/recruitment.js';
import { isStale, skillCoverage } from './adminContent.js';

/** Katalogdaki her beceri bir boncuk; rengi adayın o beceride ne bulacağını söyler. */
function CoverageMap({ coverage, onOpen }) {
  const total = coverage.length;
  const count = (state) => coverage.filter((item) => item.state === state).length;
  const rows = [
    ['full', L('Ders ve kaynak var', 'Course and resources'), null],
    ['course', L('Yalnızca ders var', 'Course only'), null],
    ['resource', L('Yalnızca kaynak var', 'Resources only'), null],
    ['none', L('Henüz içerik yok', 'No content yet'), () => onOpen('resource-management', '?show=missing')],
  ];
  return <section aria-labelledby="coverage-title" className="sec"><div className="card covg">
    <div className="stack g18"><h2 id="coverage-title">{L(`Katalogdaki ${total} beceri`, `${total} skills in the catalog`)}</h2>
      <div role="img" aria-label={rows.map(([key, text]) => `${text}: ${count(key)}`).join(', ')} className="cells">{coverage.map((item) => <i key={item.id} title={`${i18n.t(item.name)}: ${rows.find(([key]) => key === item.state)[1]}`} className={`c-${item.state}`} />)}</div></div>
    <ul className="list">{rows.map(([key, text, open]) => { const body = <><i aria-hidden="true" className={`cell c-${key}`} /><span className="grow">{text}</span><b className="covn">{count(key)}</b></>; return <li key={key}>{open && count(key) > 0 ? <button type="button" onClick={open} className="row covr">{body}<Go /></button> : <div className="row covr">{body}</div>}</li>; })}</ul>
  </div></section>;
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

  if (!data) return <main><PathoraLoader /></main>;
  const [companies, resources, skills, courses] = data.values;
  const waiting = companies?.length ?? 0;
  const coverage = skills && resources && courses ? skillCoverage(skills, resources, courses) : null;
  const drafts = (courses ?? []).filter((item) => !item.published);
  const stale = (resources ?? []).filter((item) => item.active && isStale(item));
  const hidden = (resources ?? []).filter((item) => !item.active);
  const oldest = (companies ?? []).reduce((days, item) => Math.max(days, daysSince(item.updatedAt ?? item.createdAt)), 0);
  const title = companies === null ? L('Şirketler yüklenemedi', 'Companies could not be loaded') : waiting ? L(`${waiting} şirket onayını bekliyor`, `${waiting} compan${waiting === 1 ? 'y is' : 'ies are'} waiting for approval`) : L('Onay bekleyen şirket yok', 'No companies are waiting');
  const jobs = [
    waiting && { icon: 'shield', title: L('Şirketleri incele', 'Review companies'), detail: oldest ? L(`En eskisi ${oldest} gündür bekliyor`, `The oldest has waited ${oldest} days`) : L('Bugün geldi', 'Arrived today'), late: oldest >= 3, count: waiting, to: ['company-review'] },
    drafts.length && { icon: 'course', title: L('Taslak dersleri tamamla', 'Finish draft courses'), detail: L('Adaylar bunları göremiyor', 'Candidates cannot see these'), count: drafts.length, to: ['quiz-management'] },
    stale.length && { icon: 'redo', title: L('Eski bağlantıları kontrol et', 'Check old links'), detail: L('6 aydır kontrol edilmedi', 'Not checked for 6 months'), count: stale.length, to: ['resource-management', '?show=stale'] },
    hidden.length && { icon: 'links', title: L('Gizli kaynaklara bak', 'Look at hidden resources'), detail: L('Yayında değiller', 'They are not live'), count: hidden.length, to: ['resource-management', '?show=hidden'] },
  ].filter(Boolean);

  const has = (state) => coverage.filter((item) => item.state === state).length;
  const uncovered = coverage ? has('none') : 0;
  return <main className="in">
    {data.errors.length > 0 && <RetryNote tone="bad" onRetry={() => { setData(null); setReloadKey((key) => key + 1); }}>{data.errors.join(' ')}</RetryNote>}
    <section className="card on today adminhero" aria-labelledby="admin-title">
      <div className="tx"><h1 id="admin-title">{title}</h1>
        {coverage?.length > 0 && <p className="sub">{uncovered ? L(`Katalogda ${coverage.length} beceri var, ${uncovered} tanesinin henüz içeriği yok.`, `${coverage.length} skills in the catalog, ${uncovered} still without content.`) : L(`Katalogdaki ${coverage.length} becerinin hepsinde içerik var.`, `All ${coverage.length} skills in the catalog have content.`)}</p>}
        {waiting > 0 && <div className="row wrap act"><button type="button" onClick={() => onOpen('company-review')} className="btn a">{L('Şirketleri incele', 'Review companies')} <Go /></button></div>}</div>
      <Scene name="city" tone="dark" eager state={coverage ? { full: has('full'), course: has('course'), resource: has('resource'), none: uncovered } : { none: 24 }} label={L('Beceri kataloğu: her blok bir beceri, yüksek bloklar hazır', 'Skill catalog: each block is a skill, tall blocks are ready')} />
    </section>
    <section aria-labelledby="admin-queue" className="sec"><h2 id="admin-queue">{L('Sıradaki işlerin', 'Up next')}</h2>
      {jobs.length === 0 ? <p className="card sub">{data.errors.length ? L('Bilgilerin tamamı yüklenemedi.', 'Some information could not be loaded.') : L('Bekleyen işin yok.', 'Nothing is waiting.')}</p>
        : <ul className="card list queue">{jobs.map(({ icon, title: text, detail, late, count, to }) => <li key={text}><button type="button" onClick={() => onOpen(...to)} className="qrow adm"><span className="qi"><Ic n={icon} /></span><span><b>{text}</b><span className={`sm ${late ? 'over' : 'dim'}`}>{detail}</span></span><b className="covn">{count}</b><Go /></button></li>)}</ul>}
    </section>
    {coverage?.length > 0 && <CoverageMap coverage={coverage} onOpen={onOpen} />}
  </main>;
}
