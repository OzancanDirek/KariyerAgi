import { RoleOptions } from './RoleOptions.jsx';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { roadmapApi } from './roadmapApi.js';
import { RoadmapTaskBoard } from './RoadmapTaskBoard.jsx';

function roleFromUrl() {
  const query = window.location.search;
  const roleId = new URLSearchParams(query).get('roleId');
  return /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(roleId ?? '') ? roleId : null;
}

function SkillRow({ skill, index, onOpenSkills, numbered = false }) {
  return <li className="flex items-start gap-4 py-4">
    {numbered && <span className="w-7 shrink-0 pt-0.5 font-display text-lg font-semibold text-soft" aria-hidden="true">{index + 1}</span>}
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="text-base font-semibold text-ink">{i18n.t(skill.name)}</h3>{skill.selected && <span className="inline-flex items-center gap-1 text-sm font-semibold text-ok"><Check size={15} aria-hidden="true" />{i18n.t("Kayıtlı")}</span>}{skill.suggestedFromCv && !skill.selected && <span className="inline-flex items-center gap-2 text-sm text-accent-ink"><span className="size-2 bg-accent" aria-hidden="true" />{i18n.t("CV'nde görüldü")}</span>}</div><p className="mt-0.5 text-sm text-muted">{i18n.t(skill.category)} · {i18n.t(skill.required ? 'Temel beceri' : 'Destekleyici beceri')}</p></div>
    {!skill.selected && <button type="button" onClick={onOpenSkills} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-wash" aria-label={`${skill.name} becerisini haritada incele`} title={i18n.t("Beceri haritasında incele")}><ArrowRight size={18} aria-hidden="true" /></button>}
  </li>;
}

export function RoadmapScreen({ runAuthenticated, selectedRoleId, onSelectRole, onOpenSkills, onOpenGoals, onOpenResources, onOpenCustomCareer }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [roleId, setRoleId] = useState(() => roleFromUrl() || selectedRoleId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [planProgress, setPlanProgress] = useState(null);

  useEffect(() => {
    function syncRole() {
      setRoleId(roleFromUrl() || selectedRoleId);
    }

    window.addEventListener('popstate', syncRole);
    return () => window.removeEventListener('popstate', syncRole);
  }, [selectedRoleId]);

  function changeRole(nextRoleId) {
    if (nextRoleId === 'custom') {
      onOpenCustomCareer();
      return;
    }
    window.history.replaceState(null, '', `/roadmap?roleId=${encodeURIComponent(nextRoleId)}`);
    setRoleId(nextRoleId);
    onSelectRole(nextRoleId);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await runAuthenticated((token) => roadmapApi.get(token, roleId));
        if (active) {
          setData(result);
        }
      } catch (failure) {
        if (active) {
          setError(failure.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    load();
    return () => { active = false; };
  }, [runAuthenticated, roleId, retry]);

  const required = useMemo(() => data?.skills.filter((skill) => skill.required) ?? [], [data]);
  const optional = useMemo(() => data?.skills.filter((skill) => !skill.required) ?? [], [data]);
  const currentPlan = planProgress?.roleId === data?.roleId ? planProgress : null;
  const progress = currentPlan?.total ? Math.round(currentPlan.completed / currentPlan.total * 100) : 0;
  const updatePlanProgress = useCallback((updatedRoleId, counts) => {
    setPlanProgress({ roleId: updatedRoleId, ...counts });
  }, []);
  const selectedRole = data?.roles.find((role) => role.id === data.roleId);

  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 md:py-16">
    <div className="page-in flex flex-wrap items-end justify-between gap-6"><div className="max-w-2xl"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{t('Hedefine giden yol')}</h1><p className="mt-4 max-w-[56ch] text-base leading-7 text-muted">{t("Hedef rol için gereken becerilerle kaydettiklerini karşılaştır. Haftalık görevlerini tamamladıkça planındaki ilerlemeyi takip et.")}</p></div><button type="button" onClick={onOpenGoals} className="inline-flex min-h-11 items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash">{t('Kariyer hedeflerim')}</button></div>
    {error && <div role="alert" className="mt-8 rounded-md border border-danger/40 bg-danger-bg p-4 text-sm text-danger">{error} <button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-2 font-semibold underline">{t('Tekrar dene')}</button></div>}
    {loading && <p className="mt-10 text-base text-muted">{t("Yol haritası yükleniyor...")}</p>}
    {!loading && data && <>
        {data.roles.length === 0 ? <div className="mt-10 border-t-2 border-ink pt-4"><p className="text-base font-semibold text-ink">{t("Henüz rol gereksinimi tanımlanmadı.")}</p><button type="button" onClick={onOpenCustomCareer} className="mt-3 min-h-11 font-semibold text-link underline">{t("Listede olmayan mesleğimi yaz")}</button></div> : <>
        <section className="mt-12 grid gap-10 border-t-2 border-ink pt-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div><label htmlFor="roadmap-role" className="block text-sm font-semibold text-ink">{t("İncelenen rol")}</label><select id="roadmap-role" value={data.roleId ?? ''} onChange={(event) => changeRole(event.target.value)} className="mt-2 min-h-12 w-full max-w-lg rounded-md border border-line-strong bg-surface px-3 text-base font-semibold text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="" disabled>{data.targetTitle ? `${data.targetTitle} · Katalogda henüz yok` : i18n.t("Rol seç")}</option><RoleOptions roles={data.roles} /><option value="custom">{i18n.t("Listede olmayan mesleğim…")}</option></select>{selectedRole?.description && <p className="mt-4 max-w-[60ch] text-base leading-7 text-muted">{selectedRole.description}</p>}{data.targetTitle && <p className="mt-3 text-sm text-muted">{i18n.t("Profilindeki hedef:")} <span className="font-semibold text-ink">{data.targetTitle}</span></p>}</div>
          <div><p className="text-sm font-semibold text-muted">{t("Haftalık planda ilerleme")}</p><p className="mt-1 leading-none"><strong className="font-display text-7xl font-semibold text-ink">{i18n.language === 'en' ? `${progress}%` : `%${progress}`}</strong></p><div className="mt-4 h-2 overflow-hidden rounded-sm bg-wash" role="img" aria-label={i18n.language === 'en' ? `${progress}%` : `%${progress}`}><div className="h-full bg-ok transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-sm text-ink">{currentPlan ? `${currentPlan.completed} / ${currentPlan.total} ${t('görev')}` : data.roleId ? i18n.t("Yükleniyor...") : i18n.t("Henüz plan yok")}</p><p className="mt-3 text-sm leading-6 text-muted">{i18n.t("Bu oran tamamlandı olarak işaretlediğin aktif plan görevlerine göre hesaplanır; beceri kazanımını veya işe alınma olasılığını ölçmez.")}</p></div>
        </section>
        {data.skills.length === 0 ? <div className="mt-12 border-y border-line py-10 text-base text-muted">{data.roleId ? i18n.t("Bu rol için henüz katalog becerisi tanımlanmadı.") : data.targetTitle ? <><p>{data.targetTitle} {i18n.t("için becerilerini onaylayıp kişisel haftalık planını oluşturabilirsin.")}</p><button type="button" onClick={onOpenResources} className="mt-4 min-h-11 rounded-md bg-ink px-5 font-semibold text-white hover:bg-ink-hover">{t("Mesleğimin becerilerini belirle")}</button></> : i18n.t("Yol haritasını görmek için önce bir hedef meslek seç.")}</div> : <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section><div className="border-t-2 border-ink pt-4"><h2 className="font-display text-2xl font-semibold text-ink">{t('Temel beceriler')}</h2><p className="mt-1 text-sm text-muted">{t("Rol için tanımlanan öğrenme sırası")}</p></div><ol className="mt-3 divide-y divide-line border-b border-line">{required.map((skill, index) => <SkillRow key={skill.id} skill={skill} index={index} numbered onOpenSkills={onOpenSkills} />)}</ol></section>
          <div className="space-y-12">
            <section><div className="border-t-2 border-ink pt-4"><h2 className="font-display text-2xl font-semibold text-ink">{t('Destekleyici beceriler')}</h2></div>{optional.length ? <ul className="mt-3 divide-y divide-line border-b border-line">{optional.map((skill, index) => <SkillRow key={skill.id} skill={skill} index={index} onOpenSkills={onOpenSkills} />)}</ul> : <p className="mt-3 text-base text-muted">{t("Bu rol için ek beceri tanımlanmadı.")}</p>}</section>
            <section className="border-l-2 border-accent pl-4"><h2 className="text-lg font-semibold text-ink">{t('Bir beceriye zaten sahip misin?')}</h2><p className="mt-2 max-w-[48ch] text-base leading-7 text-muted">{t("Beceri haritasından kaydet. CV analizinde görülen beceriler sen onaylayana kadar öneri olarak kalır.")}</p><button type="button" onClick={onOpenSkills} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover">{t('Beceri haritama git')} <ArrowRight size={16} aria-hidden="true" /></button></section>
          </div>
        </div>}
        {data.roleId && <RoadmapTaskBoard key={data.roleId} roleId={data.roleId} runAuthenticated={runAuthenticated} missingCount={data.skills.filter((skill) => !skill.selected).length} onTasksChange={updatePlanProgress} />}
      </>}
    </>}
  </main>;
}
