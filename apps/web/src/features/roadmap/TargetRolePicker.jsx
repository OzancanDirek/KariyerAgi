import { useId, useState } from 'react';
import i18n from '../../i18n.js';
import { fieldMessage } from '../../shared/forms/validationMessages.js';
import { RoleOptions } from './RoleOptions.jsx';
import { findRole, roleTitleProblem, saveTargetTitle } from './targetRole.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const OTHER = 'other';

/**
 * Hedef meslek seçimi. Yol haritası, beceri haritası ve öğrenme ekranı aynı bileşeni kullanır:
 * listeden seçilen ve elle yazılan meslek kariyer hedefine kaydedilir. Geçmiş sonuçlar silinmez.
 */
export function TargetRolePicker({ roadmap, runAuthenticated, onChanged, label = L('Hedef mesleğin', 'Your target profession'), dark = false }) {
  const id = useId();
  const unlisted = !roadmap.roleId && roadmap.targetTitle ? roadmap.targetTitle : '';
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(name, roleId) {
    setSaving(true);
    setError('');
    try {
      await saveTargetTitle(runAuthenticated, name);
      setWriting(false);
      onChanged(roleId);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  function choose(value) {
    setError('');
    if (value === OTHER) { setTitle(unlisted); setWriting(true); return; }
    setWriting(false);
    const role = roadmap.roles.find((item) => item.id === value);
    if (role) save(role.name, role.id);
  }

  function submit(event) {
    event.preventDefault();
    const problem = roleTitleProblem(title);
    if (problem) {
      setError(problem === 'characters' ? L('Yalnızca meslek adını yaz.', 'Enter only the name of the profession.') : fieldMessage(problem, problem === 'tooLong' ? 100 : 3));
      document.getElementById(`${id}-title`)?.focus();
      return;
    }
    const known = findRole(roadmap.roles, title);
    save(known?.name ?? title.trim().replace(/\s+/g, ' '), known?.id ?? null);
  }

  const control = 'min-h-12 w-full rounded-md border border-line-strong bg-surface px-3 text-base font-semibold text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink disabled:opacity-60';
  return <div className="w-full max-w-md">
    <label htmlFor={id} className={`block text-base font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{label}</label>
    <select id={id} disabled={saving} value={writing ? OTHER : roadmap.roleId ?? (unlisted ? 'unlisted' : '')} onChange={(event) => choose(event.target.value)} className={`${control} mt-2`}>
      <option value="" disabled>{i18n.t('Rol seç')}</option>
      {unlisted && <option value="unlisted" disabled>{L(`${unlisted} (listede yok)`, `${unlisted} (not in the list)`)}</option>}
      <option value={OTHER}>{L('Mesleğim listede yok, kendim yazacağım', 'My profession is not listed, I will type it')}</option>
      <RoleOptions roles={roadmap.roles} />
    </select>
    {writing && <form onSubmit={submit} noValidate className="mt-3">
      <label htmlFor={`${id}-title`} className={`block text-base font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{L('Mesleğinin adı', 'Name of your profession')}</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row"><input id={`${id}-title`} autoFocus value={title} maxLength={100} disabled={saving} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} placeholder={L('Örneğin: Gemi Kaptanı', 'For example: Ship Captain')} onChange={(event) => { setTitle(event.target.value); setError(''); }} className={`${control} font-normal`} />
        <button type="submit" disabled={saving} className={`min-h-12 shrink-0 rounded-md px-5 text-base font-semibold disabled:opacity-60 ${dark ? 'bg-accent text-ink' : 'bg-ink text-white hover:bg-ink-hover'}`}>{saving ? i18n.t('Kaydediliyor...') : i18n.t('Kaydet')}</button></div>
    </form>}
    {error && <p id={`${id}-error`} role="alert" className="mt-2 rounded-md bg-danger-bg px-3 py-2 text-base font-semibold text-danger">{error}</p>}
  </div>;
}
