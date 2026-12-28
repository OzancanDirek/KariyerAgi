import { useEffect, useState } from 'react';
import i18n from '../../../i18n.js';

export function useCandidateRecords(api, runAuthenticated, emptyForm, toPayload, afterSave = null) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setFormState] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  // Alan düzenlenince eski hata mesajı kalkar.
  function setForm(value) {
    setFormState(value);
    setFailure(null);
  }

  useEffect(() => {
    let active = true;
    runAuthenticated(api.list).then((result) => {
      if (active) {
        setItems(result);
      }
    }).catch((cause) => {
      if (active) {
        setFailure(cause);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  function open(item = null) {
    setFailure(null);
    setEditing(item || 'new');
    setForm(item ? { ...emptyForm, ...item, endDate: item.endDate || '' } : { ...emptyForm });
  }

  function close() {
    if (!saving) {
      setEditing(null);
      setFailure(null);
    }
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setFailure(null);
    let savedRecord = null;
    try {
      const payload = toPayload(form);
      if (editing === 'new') {
        savedRecord = await runAuthenticated((token) => api.create(token, payload));
        setItems((current) => [savedRecord, ...current]);
      } else {
        savedRecord = await runAuthenticated((token) => api.update(token, editing.id, payload));
        setItems((current) => current.map((item) => item.id === savedRecord.id ? savedRecord : item));
      }
      if (afterSave) {
        const completeRecord = await afterSave(savedRecord, form);
        setItems((current) => current.map((item) => item.id === completeRecord.id ? completeRecord : item));
      }
      setEditing(null);
    } catch (cause) {
      if (savedRecord) {
        setEditing(savedRecord);
        setFailure(new Error(i18n.language === 'en' ? `Your details were saved, but the document could not be uploaded: ${cause.message} Try saving again.` : `Bilgiler kaydedildi, belge yüklenemedi: ${cause.message} Yeniden kaydetmeyi dene.`));
      } else {
        setFailure(cause);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    setDeleting(id);
    setFailure(null);
    try {
      await runAuthenticated((token) => api.remove(token, id));
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (cause) {
      setFailure(cause);
    } finally {
      setDeleting(null);
    }
  }

  function replaceItem(updated) {
    setItems((current) => current.map((item) => item.id === updated.id ? updated : item));
  }

  return { items, loading, error: failure?.message ?? '', failure, editing, form, setForm, saving, deleting, open, close, save, remove, replaceItem };
}
