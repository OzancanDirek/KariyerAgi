import i18n from '../../i18n.js';
import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { Modal } from '../../shared/ui/Modal.jsx';

export function SkillCatalogModal({ isOpen, onClose, categories, skills, busy, error, onAdd, onAddCustom }) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [customName, setCustomName] = useState('');
  const [customCategoryId, setCustomCategoryId] = useState('');
  const catalog = useMemo(() => skills.filter((skill) => !skill.custom), [skills]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('tr-TR');
    return catalog.filter((skill) => (categoryId === 'all' || skill.categoryId === categoryId)
      && skill.name.toLocaleLowerCase('tr-TR').includes(term));
  }, [catalog, categoryId, query]);
  const counts = useMemo(() => {
    const result = new Map();
    for (const skill of catalog) {
      result.set(skill.categoryId, (result.get(skill.categoryId) || 0) + 1);
    }
    return result;
  }, [catalog]);

  async function submitCustom(event) {
    event.preventDefault();
    const name = customName.trim();
    if (!name) {
      return;
    }
    if (await onAddCustom(name, customCategoryId)) {
      setCustomName('');
      setCustomCategoryId('');
      onClose();
    }
  }

  return <Modal isOpen={isOpen} onClose={onClose} title={i18n.t("Beceri ekle")} subtitle={i18n.t("Bir kategori seç veya beceri adıyla ara.")} maxWidth="2xl">
    <div className="space-y-5">
      <label className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-soft focus-within:border-line-strong focus-within:ring-2 focus-within:ring-line-strong/15">
        <Search size={19} aria-hidden="true" />
        <input value={query} onChange={(event) => { setQuery(event.target.value); setCategoryId('all'); }} placeholder={i18n.t("Beceri ara: satış, finans, tasarım...")} aria-label="Katalogda beceri ara" className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-soft" />
      </label>
      {error && <p role="alert" className="rounded-xl border border-danger/40 bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      <div className="grid gap-4 md:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="Beceri kategorileri" className="max-h-[390px] space-y-1 overflow-y-auto rounded-xl border border-line bg-surface p-2">
          <button type="button" onClick={() => setCategoryId('all')} aria-pressed={categoryId === 'all'} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold ${categoryId === 'all' ? 'bg-ink text-white' : 'text-muted hover:bg-surface'}`}><span>{i18n.t("Tüm beceriler")}</span><span className="text-xs opacity-70">{catalog.length}</span></button>
          {categories.filter((category) => counts.has(category.id)).map((category) => <button key={category.id} type="button" onClick={() => { setCategoryId(category.id); setQuery(''); }} aria-pressed={categoryId === category.id} className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${categoryId === category.id ? 'bg-ink text-white' : 'text-muted hover:bg-surface'}`}><span>{category.name}</span><span className="shrink-0 opacity-65">{counts.get(category.id)}</span></button>)}
        </nav>
        <section aria-label={i18n.t("Beceri sonuçları")} className="max-h-[390px] min-h-[220px] overflow-y-auto rounded-xl border border-line p-3">
          <div className="mb-3 flex items-center justify-between border-b border-line px-1 pb-3"><h4 className="text-sm font-bold text-ink">{categoryId === 'all' ? i18n.t("Tüm beceriler") : categories.find((category) => category.id === categoryId)?.name}</h4><span className="text-xs text-soft">{filtered.length} {i18n.t("beceri")}</span></div>
          {filtered.length ? <div className="grid gap-2 sm:grid-cols-2">{filtered.map((skill) => <button key={skill.id} type="button" onClick={() => onAdd(skill)} disabled={Boolean(busy) || skill.selected} className={`flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${skill.selected ? 'border-line-strong bg-ok-bg text-ok' : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-ok-bg'} disabled:cursor-default`}><span className="min-w-0 break-words font-medium">{skill.name}</span>{skill.selected ? <Check className="shrink-0" size={16} aria-label="Kaydedildi" /> : <Plus className="shrink-0 text-ok" size={16} aria-hidden="true" />}</button>)}</div> : <p className="px-2 py-12 text-center text-sm text-soft">{i18n.t("Bu aramada beceri bulunamadı. Aşağıdan kendi becerini ekleyebilirsin.")}</p>}
        </section>
      </div>
      <form onSubmit={submitCustom} className="rounded-xl border border-line bg-ok-bg p-4"><label htmlFor="custom-skill-name" className="mb-2 block text-sm font-bold text-ink">{i18n.t("Katalogda yok mu?")}</label><div className="flex flex-col gap-2 sm:flex-row"><input id="custom-skill-name" value={customName} onChange={(event) => setCustomName(event.target.value)} maxLength={80} placeholder={i18n.t("Beceri adını yaz")} className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-line-strong" /><select aria-label={i18n.t("Yeni becerinin alanı")} value={customCategoryId} onChange={(event) => setCustomCategoryId(event.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"><option value="">{i18n.t("Alan seç")}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><button type="submit" disabled={Boolean(busy) || !customName.trim() || !customCategoryId} className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Plus size={16} />{i18n.t("Beceriyi ekle")}</button></div></form>
    </div>
  </Modal>;
}
