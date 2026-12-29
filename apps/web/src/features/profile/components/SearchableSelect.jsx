import i18n from '../../../i18n.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FieldError, useFormErrors } from '../../../shared/forms/ValidatedForm.jsx';
import { Ic } from '../../../design/icons.jsx';

function searchable(value) {
  return value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

function displayName(value) {
  return value.toLocaleLowerCase('tr-TR').replace(/(^|[\s-])\p{L}/gu, (part) => part.toLocaleUpperCase('tr-TR'));
}

export function SearchableSelect({ label, value, options, onChange, name, placeholder = i18n.t('Seçiniz'), disabled = false, required = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const root = useRef(null);
  const { clearError } = useFormErrors();
  const searchInput = useRef(null);
  const filtered = useMemo(() => options.filter((option) => searchable(option).includes(searchable(query))), [options, query]);

  useEffect(() => {
    function handlePointer(event) {
      if (root.current && !root.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (open) {
      searchInput.current?.focus();
    }
  }, [open]);

  return <div ref={root} className="f combo">
    <span>{label}{required && <span className="req" aria-hidden="true"> *</span>}</span>
    <button type="button" name={name} value={value || ''} data-field={name ? '' : undefined} data-required={required} aria-label={`${label}: ${value ? displayName(value) : placeholder}`} disabled={disabled} aria-haspopup="listbox" aria-expanded={open} onClick={() => { setQuery(''); setOpen((current) => !current); }} className="combobtn"><span className="truncate">{value ? displayName(value) : placeholder}</span><Ic n="down" s={18} /></button>
    {name && <FieldError name={name} />}
    {open && <div className="card combolist">
      <span className="search"><Ic n="find" s={18} /><input ref={searchInput} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={i18n.language === 'en' ? 'Search the list...' : 'Listede ara...'} /></span>
      <div role="listbox" aria-label={label}>
        {filtered.length === 0 && <p className="sm dim">{i18n.t('Sonuç bulunamadı.')}</p>}
        {filtered.map((option) => <button key={option} type="button" role="option" aria-selected={option.localeCompare(value, 'tr', { sensitivity: 'base' }) === 0} onClick={() => { onChange(option); clearError(name); setOpen(false); }}><span>{displayName(option)}</span>{option.localeCompare(value, 'tr', { sensitivity: 'base' }) === 0 && <Ic n="ok" s={16} />}</button>)}
      </div>
    </div>}
  </div>;
}
