import i18n from '../../i18n.js';
import { useMemo, useState } from 'react';
import { Check, LoaderCircle, Plus, Search } from 'lucide-react';
import { Modal } from '../../shared/ui/Modal.jsx';
import { FieldError, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { catalogName, searchKey } from '../../shared/i18n/catalogName.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const control = 'min-h-12 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';

export function SkillCatalogModal({ isOpen, onClose, categories, skills, pending, error, failure, onAdd, onAddCustom }) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [customName, setCustomName] = useState('');
  const [customCategoryId, setCustomCategoryId] = useState('');
  const locale = i18n.language === 'en' ? 'en' : 'tr';
  const catalog = useMemo(() => skills.filter((skill) => !skill.custom)
    .map((skill) => ({ skill, label: catalogName(skill), key: searchKey(skill.name, skill.nameEn) }))
    .sort((left, right) => left.label.localeCompare(right.label, locale)), [skills, locale]);
  const filtered = useMemo(() => {
    const term = searchKey(query.trim());
    return catalog.filter(({ skill, key }) => (categoryId === 'all' || skill.categoryId === categoryId) && key.includes(term));
  }, [catalog, categoryId, query]);
  const counts = useMemo(() => {
    const result = new Map();
    for (const { skill } of catalog) result.set(skill.categoryId, (result.get(skill.categoryId) || 0) + 1);
    return result;
  }, [catalog]);
  const adding = pending.has('custom');

  async function submitCustom() {
    if (await onAddCustom(customName.trim(), customCategoryId)) {
      setCustomName('');
      setCustomCategoryId('');
      onClose();
    }
  }

  const categoryButton = (id, label, count) => <button key={id} type="button" onClick={() => { setCategoryId(id); if (id !== 'all') setQuery(''); }} aria-pressed={categoryId === id} className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left text-sm font-semibold ${categoryId === id ? 'bg-ink text-white' : 'text-ink hover:bg-wash'}`}><span>{label}</span><span className="shrink-0 tabular-nums opacity-70">{count}</span></button>;
  return <Modal isOpen={isOpen} onClose={onClose} title={i18n.t('Beceri ekle')} subtitle={i18n.t('Bir kategori seç veya beceri adıyla ara.')} maxWidth="2xl">
    <div className="space-y-5">
      <label className="flex min-h-12 items-center gap-3 rounded-md border border-line-strong bg-surface px-3 text-muted focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
        <Search size={19} aria-hidden="true" />
        <input value={query} onChange={(event) => { setQuery(event.target.value); setCategoryId('all'); }} placeholder={i18n.t('Beceri ara: satış, finans, tasarım...')} aria-label={L('Katalogda beceri ara', 'Search the skill catalogue')} className="w-full bg-transparent text-base text-ink outline-none placeholder:text-soft" />
      </label>
      {error && !failure && <p role="alert" className="rounded-md border border-danger/40 bg-danger-bg p-3 text-base text-danger">{error}</p>}
      <div className="grid gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label={L('Beceri kategorileri', 'Skill categories')} className="max-h-[180px] space-y-0.5 overflow-y-auto rounded-md border border-line-strong bg-surface p-2 md:max-h-[390px]">
          {categoryButton('all', i18n.t('Tüm beceriler'), catalog.length)}
          {categories.filter((category) => counts.has(category.id)).map((category) => categoryButton(category.id, catalogName(category), counts.get(category.id)))}
        </nav>
        <section aria-label={i18n.t('Beceri sonuçları')} className="max-h-[390px] min-h-[220px] overflow-y-auto rounded-md border border-line-strong p-3">
          <div className="mb-3 flex items-center justify-between border-b border-line px-1 pb-3"><h4 className="text-base font-semibold text-ink">{categoryId === 'all' ? i18n.t('Tüm beceriler') : catalogName(categories.find((category) => category.id === categoryId))}</h4><span className="text-sm text-soft">{L(`${filtered.length} beceri`, `${filtered.length} ${filtered.length === 1 ? 'skill' : 'skills'}`)}</span></div>
          {filtered.length ? <div className="grid gap-2 sm:grid-cols-2">{filtered.map(({ skill, label }) => {
            const busy = pending.has(skill.id);
            return <button key={skill.id} type="button" onClick={() => onAdd(skill)} disabled={busy || skill.selected} aria-busy={busy || undefined} className={`flex min-h-12 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-base ${skill.selected ? 'border-ok/50 bg-ok-bg text-ok' : 'border-line-strong bg-surface text-ink hover:border-ink hover:bg-wash'} disabled:cursor-default`}><span className="min-w-0 font-medium [overflow-wrap:anywhere]">{label}</span>{busy ? <LoaderCircle className="shrink-0 animate-spin" size={18} aria-label={i18n.t('Kaydediliyor...')} /> : skill.selected ? <Check className="shrink-0" size={18} aria-label={i18n.t('Kaydedildi')} /> : <Plus className="shrink-0 text-ok" size={18} aria-hidden="true" />}</button>;
          })}</div> : <p className="px-2 py-12 text-center text-base text-muted">{i18n.t('Bu aramada beceri bulunamadı. Aşağıdan kendi becerini ekleyebilirsin.')}</p>}
        </section>
      </div>
      <ValidatedForm guard={false} onSubmit={submitCustom} failure={failure} className="rounded-md border border-line-strong bg-wash p-4">
        <p className="text-base font-semibold text-ink">{i18n.t('Katalogda yok mu?')}</p>
        <div className="mt-2 grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <div><input name="skillName" required aria-label={i18n.t('Beceri adını yaz')} value={customName} onChange={(event) => setCustomName(event.target.value)} maxLength={80} placeholder={i18n.t('Beceri adını yaz')} className={control} /><FieldError name="skillName" /></div>
          <div><select name="skillCategory" required aria-label={i18n.t('Yeni becerinin alanı')} value={customCategoryId} onChange={(event) => setCustomCategoryId(event.target.value)} className={control}><option value="">{i18n.t('Alan seç')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select><FieldError name="skillCategory" /></div>
          <button type="submit" disabled={adding} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50">{adding ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{i18n.t('Beceriyi ekle')}</button>
        </div>
      </ValidatedForm>
    </div>
  </Modal>;
}
