import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircle, Sparkles } from 'lucide-react';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { fieldMessage } from '../../shared/forms/validationMessages.js';
import { catalogName, searchKey } from '../../shared/i18n/catalogName.js';
import { customCareerApi } from '../resources/customCareerApi.js';
import { inLanguage } from './learningModel.js';
import { findRole, roleTitleProblem, saveTargetTitle } from '../roadmap/targetRole.js';

const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const sameTitle = (left, right) => searchKey(left ?? '').trim() === searchKey(right ?? '').trim();

/** Listede olmayan meslek: yapay zekâ becerileri önerir, kullanıcı seçer; seçilenler plana ve beceri listesine girer. */
export function CustomCareerSetup({ roadmap, catalog = [], runAuthenticated, onReady, onPickRole }) {
  const { i18n } = useTranslation();
  const L = (tr, en) => (i18n.language === 'en' ? en : tr);
  const [title, setTitle] = useState(roadmap.roleId ? '' : roadmap.targetTitle ?? '');
  const [career, setCareer] = useState(null);
  const [selected, setSelected] = useState([]);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    runAuthenticated((token) => customCareerApi.latest(token)).then((latest) => {
      if (!active || latest?.status !== 'draft') return;
      setCareer(latest);
      setSelected(latest.suggestedSkills.map((_, index) => index));
      setTitle((current) => current || latest.title);
    }).catch(() => {});
    return () => { active = false; };
  }, [runAuthenticated]);

  const nameOf = (skill) => catalogName(catalog.find((item) => item.id === skill.catalogSkillId || searchKey(item.name) === searchKey(skill.name)) ?? skill);
  const known = findRole(roadmap.roles.filter((role) => !role.personal), title);
  const draft = career?.status === 'draft' && sameTitle(career.title, title) ? career : null;

  function validate() {
    const problem = roleTitleProblem(title);
    return problem ? { roleTitle: problem === 'characters' ? L('Yalnızca meslek adını yaz.', 'Enter only the name of the profession.') : fieldMessage(problem, problem === 'tooLong' ? 100 : 3) } : {};
  }

  async function suggest() {
    if (known) { onPickRole(known); return; }
    setWorking(true); setFailure(null);
    try {
      const result = await runAuthenticated((token) => customCareerApi.createDraft(token, title.trim()));
      setCareer(result);
      setSelected(result.suggestedSkills.map((_, index) => index));
    } catch (problem) { setFailure(problem); }
    finally { setWorking(false); }
  }

  async function confirm() {
    setWorking(true); setError('');
    try {
      const result = await runAuthenticated((token) => customCareerApi.confirm(token, draft.id, selected));
      await saveTargetTitle(runAuthenticated, result.title);
      onReady(result.id);
    } catch (problem) { setError(problem.message); }
    finally { setWorking(false); }
  }

  return <section aria-labelledby="own-career" className="mt-10 rounded-lg border-2 border-ink bg-surface p-5 sm:p-8">
    <h2 id="own-career" className="font-display text-2xl font-semibold text-ink sm:text-3xl">{draft ? L(`${draft.title} için önerilen beceriler`, `Suggested skills for ${draft.title}`) : L('Mesleğinin becerilerini belirleyelim', 'Let’s set the skills of your profession')}</h2>
    {!draft && <><p className="mt-2 max-w-[60ch] text-base leading-7 text-muted">{L('Mesleğini yaz, yapay zekâ gereken becerileri önersin. Uygun olanları sen seçeceksin.', 'Type your profession and AI will suggest the skills it needs. You choose the right ones.')}</p>
      <ValidatedForm guard={false} onSubmit={suggest} validate={validate} failure={failure}>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input name="roleTitle" required aria-label={i18n.t('Meslek adı')} value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} placeholder={i18n.t('Örneğin: Restoratör')} className="min-h-12 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink" />
          <button type="submit" disabled={working} className={primary}>{working ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}{working ? i18n.t('Hazırlanıyor…') : known ? L('Hazır listeyi aç', 'Open the ready list') : L('Becerileri öner', 'Suggest skills')}</button></div>
        <FieldError name="roleTitle" /><FormFailure failure={failure} className="mt-3 rounded-md border border-danger/40 bg-danger-bg p-3 text-base text-danger" />
      </ValidatedForm>
      {known ? <p className="mt-3 text-base font-semibold text-ok">{L('Bu meslek listemizde var. Becerileri hazır.', 'This profession is in our list. Its skills are ready.')}</p> : <p className="mt-3 text-sm leading-6 text-muted">{L('Günde en fazla 2 öneri alabilirsin. Meslek adı ve kayıtlı becerilerin Gemini’ye gönderilir.', 'You can get up to 2 suggestions a day. The profession name and your saved skills are sent to Gemini.')}</p>}</>}
    {draft && <><p className="mt-2 max-w-[60ch] text-base leading-7 text-muted">{L('Mesleğine uymayanların işaretini kaldır.', 'Untick the ones that do not fit your profession.')}</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">{draft.suggestedSkills.map((skill, index) => <li key={`${skill.name}-${index}`}><label className="flex cursor-pointer items-start gap-4 px-1 py-4 hover:bg-wash"><input type="checkbox" checked={selected.includes(index)} onChange={() => setSelected((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index])} className="mt-1 size-6 shrink-0 accent-ink" /><span><strong className="text-lg text-ink">{nameOf(skill)}</strong>{inLanguage(skill.reason, i18n.language === 'en' ? 'en' : 'tr') && <span className="mt-0.5 block max-w-[66ch] text-base leading-7 text-muted">{skill.reason}</span>}</span></label></li>)}</ul>
      {error && <p role="alert" className="mt-4 text-base font-semibold text-danger">{error}</p>}
      <button type="button" disabled={working || selected.length === 0} onClick={confirm} className={`${primary} mt-5`}>{working ? i18n.t('Kaydediliyor...') : L(`${selected.length} beceriyi onayla`, `Confirm ${selected.length} ${selected.length === 1 ? 'skill' : 'skills'}`)}</button></>}
  </section>;
}
