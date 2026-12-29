import { PathoraSpinner } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useMemo, useState } from 'react';
import { Ic } from '../../design/icons.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';
import { FieldError, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { catalogName, searchKey } from '../../shared/i18n/catalogName.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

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
      <label className="search"><Ic n="find" /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setCategoryId('all'); }} placeholder={i18n.t('Beceri ara: satış, finans, tasarım...')} aria-label={L('Katalogda beceri ara', 'Search the skill catalogue')} /></label>
      {error && !failure && <p role="alert" className="msg bad">{error}</p>}
      <div className="grid gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label={L('Beceri kategorileri', 'Skill categories')} className="max-h-[180px] space-y-0.5 overflow-y-auto rounded-md border border-line-strong bg-surface p-2 md:max-h-[390px]">
          {categoryButton('all', i18n.t('Tüm beceriler'), catalog.length)}
          {categories.filter((category) => counts.has(category.id)).map((category) => categoryButton(category.id, catalogName(category), counts.get(category.id)))}
        </nav>
        <section aria-label={i18n.t('Beceri sonuçları')} className="max-h-[390px] min-h-[220px] overflow-y-auto rounded-md border border-line-strong p-3">
          <div className="mb-3 flex items-center justify-between border-b border-line px-1 pb-3"><h4 className="text-base font-semibold text-ink">{categoryId === 'all' ? i18n.t('Tüm beceriler') : catalogName(categories.find((category) => category.id === categoryId))}</h4><span className="text-sm text-soft">{L(`${filtered.length} beceri`, `${filtered.length} ${filtered.length === 1 ? 'skill' : 'skills'}`)}</span></div>
          {filtered.length ? <div className="grid gap-2 sm:grid-cols-2">{filtered.map(({ skill, label }) => {
            const busy = pending.has(skill.id);
            return <button key={skill.id} type="button" onClick={() => onAdd(skill)} disabled={busy || skill.selected} aria-busy={busy || undefined} className={`chip pickskill ${skill.selected ? 'got' : ''}`}>{busy ? <PathoraSpinner className="size-5" /> : <Ic n={skill.selected ? 'ok' : 'plus'} s={16} />}<span className="brk">{label}</span>{skill.selected && <span className="sr">{i18n.t('Kaydedildi')}</span>}</button>;
          })}</div> : <p className="px-2 py-12 text-center text-base text-muted">{i18n.t('Bu aramada beceri bulunamadı. Aşağıdan kendi becerini ekleyebilirsin.')}</p>}
        </section>
      </div>
      <ValidatedForm guard={false} onSubmit={submitCustom} failure={failure} className="card stack">
        <h3>{i18n.t('Katalogda yok mu?')}</h3>
        <div className="skn">
          <div><input name="skillName" required aria-label={i18n.t('Beceri adını yaz')} value={customName} onChange={(event) => setCustomName(event.target.value)} maxLength={80} placeholder={i18n.t('Beceri adını yaz')} /><FieldError name="skillName" /></div>
          <div><select name="skillCategory" required aria-label={i18n.t('Yeni becerinin alanı')} value={customCategoryId} onChange={(event) => setCustomCategoryId(event.target.value)}><option value="">{i18n.t('Alan seç')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select><FieldError name="skillCategory" /></div>
          <button type="submit" disabled={adding} className="btn p self">{adding ? <PathoraSpinner className="size-5" /> : <Ic n="plus" s={18} />}{i18n.t('Beceriyi ekle')}</button>
        </div>
      </ValidatedForm>
    </div>
  </Modal>;
}
