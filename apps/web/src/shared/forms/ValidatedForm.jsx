import { candidateDesign } from '../../design/mode.js';
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { fieldsForError } from './apiFieldErrors.js';
import { fieldMessage } from './validationMessages.js';
import { isHttpsUrl } from './validationRules.js';

const FormErrors = createContext({ errors: {}, formId: '', boundFailure: null, clearError: () => {} });

// Tarayıcının kendi (tarayıcı dilindeki) balonları yerine seçili dilde, alanın altında duran mesaj.
function nativeProblem(control) {
  const { validity } = control;
  if (control.disabled || !control.name) return '';
  const value = control.value.trim();
  if (validity.badInput) return fieldMessage(control.type === 'date' ? 'dateIncomplete' : 'number');
  const required = control.required || control.dataset.required === 'true';
  if (required && (control.type === 'checkbox' ? !control.checked : !value)) return fieldMessage('required');
  if (!value) return '';
  if (control.type === 'url' && !isHttpsUrl(value)) return fieldMessage('url');
  if (validity.typeMismatch) return fieldMessage(control.type === 'email' ? 'email' : 'url');
  if (control.minLength > 0 && value.length < control.minLength) return fieldMessage('tooShort', control.minLength);
  if (control.maxLength > 0 && value.length > control.maxLength) return fieldMessage('tooLong', control.maxLength);
  if (control.type === 'number' && (validity.rangeUnderflow || validity.rangeOverflow)) return fieldMessage('range', [control.min || 0, control.max]);
  if (control.type === 'date' && control.min && value < control.min) return fieldMessage('past');
  if (control.type === 'number' && validity.stepMismatch) return fieldMessage('number');
  return '';
}

// Açılır liste düğmesi gibi özel alanlar da "data-field" ile denetime katılır.
const controlsOf = (form) => [...form.elements].filter((control) => control.name && ('field' in control.dataset || !['submit', 'button', 'hidden'].includes(control.type)));

/** Kontrolü görünür alana kaydırır ve odaklar; kapalı "details" içindeyse önce açar. */
export function revealControl(control) {
  if (!control) return;
  for (let parent = control.closest('details'); parent; parent = parent.parentElement?.closest('details')) parent.open = true;
  control.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  control.focus({ preventScroll: true });
}

/** FormInput kullanan formlarda (giriş, kayıt, şifre) ilk hatalı alanı odaklar. */
export function revealFirstInvalid(form) {
  requestAnimationFrame(() => revealControl(form?.querySelector('[aria-invalid="true"]')));
}

/**
 * Hatalı alanın altında mesaj gösteren form. Alanların "name" özelliği ve yanlarında <FieldError name="..." /> olmalı.
 * Değişiklik yapılınca form data-dirty="true" olur; sayfadan çıkarken uyarı verilir. guard={false} bunu kapatır.
 * validate(): { alan: mesaj } döndürür. failure: API'den gelen Error; koduna göre doğru alana bağlanır.
 */
export function ValidatedForm({ onSubmit, validate, failure, guard = true, children, ...props }) {
  const form = useRef(null);
  const formId = useId();
  const [errors, setErrors] = useState({});
  const [boundFailure, setBoundFailure] = useState(null);

  function show(next) {
    setErrors(next);
    const first = controlsOf(form.current).find((control) => next[control.name]);
    requestAnimationFrame(() => revealControl(first));
  }

  const markDirty = (value) => { if (guard && form.current) form.current.dataset.dirty = String(value); };

  useEffect(() => {
    if (!failure || !form.current) return;
    markDirty(true);
    const names = new Set(controlsOf(form.current).map((control) => control.name));
    const name = fieldsForError(failure.code).find((field) => names.has(field));
    if (name) { setBoundFailure(failure); show({ [name]: failure.message }); }
  }, [failure]);

  useEffect(() => {
    for (const control of controlsOf(form.current)) {
      if (errors[control.name]) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', `${formId}-${control.name}`);
      } else if (control.getAttribute('aria-describedby') === `${formId}-${control.name}`) {
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
    }
  });

  function submit(event) {
    event.preventDefault();
    const next = {};
    for (const control of controlsOf(form.current)) {
      const problem = nativeProblem(control);
      if (problem && !next[control.name]) next[control.name] = problem;
    }
    for (const [name, problem] of Object.entries(validate?.(event) ?? {})) if (problem && !next[name]) next[name] = problem;
    if (Object.keys(next).length > 0) { show(next); return; }
    setErrors({});
    markDirty(false);
    onSubmit(event);
  }

  // Bir tarih değişince tarih çiftinin hatası birlikte kalkar.
  function clearError(name) {
    if (!name) return;
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== name && !(/Date$/.test(name) && /Date$/.test(key)))));
  }

  return <FormErrors.Provider value={{ errors, formId, boundFailure, clearError }}>
    <form ref={form} noValidate onSubmit={submit} onChange={(event) => { clearError(event.target.name); markDirty(true); }} onClick={(event) => { if (event.target.closest?.('[aria-pressed]')) markDirty(true); }} {...props}>{children}</form>
  </FormErrors.Provider>;
}

export const useFormErrors = () => useContext(FormErrors);

export function FieldError({ name }) {
  const { errors, formId } = useContext(FormErrors);
  return errors[name] ? <span id={`${formId}-${name}`} role="alert" className={candidateDesign() ? 'err' : 'mt-1.5 block text-sm font-semibold text-danger'}>{errors[name]}</span> : null;
}

/** API hatası bir alana bağlanabildiyse formun üstünde ikinci kez yazılmaz. */
export function FormFailure({ failure, className = candidateDesign() ? 'msg bad' : 'rounded-md border border-danger/40 bg-danger-bg p-3 text-sm text-danger' }) {
  const { boundFailure } = useContext(FormErrors);
  if (!failure || failure === boundFailure) return null;
  return <p role="alert" className={className}>{failure.message}</p>;
}
