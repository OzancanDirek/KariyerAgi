import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { FieldError, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../shared/forms/apiFieldErrors.js';
import { companyMemberApi } from './companyMemberApi.js';
import { Avatar, alertBox, btnOutline, btnPrimary, noticeBox, rowLinkDanger, stagePill } from './employerUi.jsx';

export function CompanyMembershipPanel({ onlyInvites = false, companies, activeCompanyId, runAuthenticated, onMembershipsChange }) {
  const [memberships, setMemberships] = useState([]);
  const [companyMembers, setCompanyMembers] = useState({});
  const [email, setEmail] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [transferTarget, setTransferTarget] = useState({});
  const [confirmTransfer, setConfirmTransfer] = useState('');
  const companyKey = companies.map((company) => company.id).join(',');

  async function load() {
    const mine = await runAuthenticated((token) => companyMemberApi.mine(token));
    setMemberships(mine);
    onMembershipsChange(mine);
    const owned = mine.filter((item) => item.role === 'sahip' && item.status === 'aktif');
    const lists = await Promise.all(owned.map(async (item) => {
      const members = await runAuthenticated((token) => companyMemberApi.forCompany(token, item.companyId));
      return [item.companyId, members];
    }));
    setCompanyMembers(Object.fromEntries(lists));
  }

  useEffect(() => {
    load().catch((cause) => setError(cause.message));
    // Company creation changes the membership list through a database trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyKey]);

  const ownedCompanies = companies.filter((company) => memberships.some((item) => item.companyId === company.id && item.role === 'sahip' && item.status === 'aktif'));
  const ownedForTransfer = memberships.filter((item) => item.role === 'sahip' && item.status === 'aktif' && (!activeCompanyId || item.companyId === activeCompanyId)).map((item) =>
    companies.find((company) => company.id === item.companyId) ?? { id: item.companyId, name: item.companyName || i18n.t('Arşivlenmiş şirket'), archived: true });
  const pending = memberships.filter((item) => item.role === 'ise_alim' && item.status === 'beklemede');

  async function perform(action, success) {
    setBusy(true);
    setError('');
    setFailure(null);
    setNotice('');
    try {
      await action();
      await load();
      setNotice(success);
      return true;
    } catch (cause) {
      if (fieldsForError(cause.code).includes('inviteEmail')) setFailure(cause); else setError(cause.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function transfer(company) {
    const membershipId = transferTarget[company.id];
    if (!membershipId || confirmTransfer !== company.id) return;
    const recipient = (companyMembers[company.id] ?? []).find((member) => member.id === membershipId);
    const success = await perform(
      () => runAuthenticated((token) => companyMemberApi.transferOwnership(token, company.id, membershipId)),
      i18n.language === 'en' ? `Ownership of ${company.name} was transferred to ${recipient?.memberName || recipient?.memberEmail || 'the selected employee'}.` : `${company.name} şirketinin yeni sahibi: ${recipient?.memberName || recipient?.memberEmail || 'seçilen çalışan'}.`,
    );
    if (success) {
      setConfirmTransfer('');
      setTransferTarget((current) => ({ ...current, [company.id]: '' }));
    }
  }

  const cell = 'min-h-11 rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
  const card = 'rounded-lg border border-line-strong bg-surface p-5 sm:p-6';
  const statusName = (item) => i18n.t(item.status === 'aktif' ? 'Aktif' : item.status === 'beklemede' ? 'Davet bekliyor' : 'Reddedildi');
  const statusTone = (item) => item.status === 'aktif' ? 'bg-ok-bg text-ok' : item.status === 'beklemede' ? 'bg-accent/20 text-accent-ink' : 'bg-danger-bg text-danger';
  const inviteCompanies = activeCompanyId ? ownedCompanies.filter((company) => company.id === activeCompanyId) : ownedCompanies;
  const invites = pending.length > 0 && <div className={`${card} border-accent`}><h3 className="font-display text-xl font-semibold text-ink">{i18n.t("Bekleyen davetlerin")}</h3><ul className="mt-3 divide-y divide-line">{pending.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-base text-ink">{item.companyName} {i18n.t("· İşe alım çalışanı")}</span><div className="flex gap-2"><button disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.accept(token, item.id)), i18n.language === 'en' ? 'You accepted the invitation.' : 'Daveti kabul ettin.')} className={btnPrimary}>{i18n.t("Kabul et")}</button><button disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.decline(token, item.id)), i18n.language === 'en' ? 'You declined the invitation.' : 'Daveti reddettin.')} className={btnOutline}>{i18n.t("Reddet")}</button></div></li>)}</ul></div>;
  if (onlyInvites) return pending.length > 0 || notice || error ? <div className="mb-8 space-y-4">{error && <p role="alert" className={alertBox}>{error}</p>}{notice && <p role="status" className={noticeBox}>{notice}</p>}{invites}</div> : null;
  return <section aria-labelledby="team-title" className="space-y-4">
    <div><h2 id="team-title" className="font-display text-2xl font-semibold text-ink">{i18n.t("Şirket ekibi")}</h2><p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{i18n.t("İşe alım çalışanları kendi işveren hesaplarıyla giriş yapar. Erişim, daveti kabul edince açılır.")}</p></div>
    {error && <p role="alert" className={alertBox}>{error}</p>}
    {notice && <p role="status" className={noticeBox}>{notice}</p>}
    {invites}
    {ownedForTransfer.map((company) => {
      const members = companyMembers[company.id] ?? [];
      const eligible = members.filter((item) => item.role === 'ise_alim' && item.status === 'aktif');
      return <div key={company.id} className="space-y-4">
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-xl font-semibold text-ink">{company.name} {i18n.t("ekibi")} {company.archived && <span className="text-sm font-semibold text-muted">· {i18n.t("Arşivlenmiş")}</span>}</h3><span className="text-sm text-soft tabular-nums">{members.length}</span></div>
          <ul className="mt-3 divide-y divide-line">{members.map((item) => { const display = item.memberName || item.memberEmail || `${i18n.language === 'en' ? 'Member' : 'Üye'} ${item.userId.slice(0, 8)}`; return <li key={item.id} className="flex flex-wrap items-center gap-4 py-4"><Avatar name={display} size="sm" /><span className="min-w-0 flex-1"><strong className="block text-base font-semibold text-ink [overflow-wrap:anywhere]">{display}</strong><span className="text-sm text-muted">{item.memberEmail && item.memberName ? `${item.memberEmail} · ` : ''}{item.role === 'sahip' ? i18n.t("Şirket sahibi") : i18n.t("İşe alım çalışanı")}</span></span><span className={`${stagePill} ${statusTone(item)}`}>{statusName(item)}</span>{item.role !== 'sahip' && <button type="button" disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.remove(token, company.id, item.id)), i18n.t("Üye erişimi kaldırıldı."))} className={rowLinkDanger}>{i18n.t("Erişimi kaldır")}</button>}</li>; })}</ul>
          {inviteCompanies.some((item) => item.id === company.id) && <ValidatedForm guard={false} failure={failure} onSubmit={() => { perform(() => runAuthenticated((token) => companyMemberApi.invite(token, company.id, email.trim())), i18n.t("Davet oluşturuldu. Çalışan hesabına girip kabul edebilir.")).then((success) => { if (success) { setEmail(''); } }); }} className="mt-4 flex flex-wrap gap-3 border-t border-line pt-5"><div className="min-w-64 flex-1"><input name="inviteEmail" aria-label={i18n.t("Çalışanın e-posta adresi")} type="email" required placeholder={i18n.t("Çalışanın e-posta adresi")} value={email} onChange={(event) => setEmail(event.target.value)} className={`${cell} w-full`} /><FieldError name="inviteEmail" /></div><button disabled={busy} className={`${btnPrimary} self-start`}>{i18n.t("Davet et")}</button></ValidatedForm>}
        </div>
        <div className="rounded-lg border border-danger/40 bg-surface p-5 sm:p-6">
          <h4 className="font-display text-xl font-semibold text-ink">{i18n.t("Şirket sahipliğini devret")}</h4>
          <p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{i18n.t("Hesabını kapatmak istersen önce aktif bir işe alım çalışanına sahipliği devret. Devirden sonra şirketi yeni sahibi yönetir.")}{company.archived ? i18n.t(" Bu şirket arşivde kalır.") : ''}</p>
          {eligible.length ? <div className="mt-4 flex flex-wrap items-center gap-3"><select aria-label={i18n.language === 'en' ? `New owner for ${company.name}` : `${company.name} için yeni şirket sahibi`} value={transferTarget[company.id] ?? ''} onChange={(event) => { setTransferTarget((current) => ({ ...current, [company.id]: event.target.value })); setConfirmTransfer(''); }} className={`${cell} min-w-56`}><option value="">{i18n.t("Çalışan seç")}</option>{eligible.map((item) => <option key={item.id} value={item.id}>{item.memberName || item.memberEmail || item.userId.slice(0, 8)}{item.memberEmail && item.memberName ? ` (${item.memberEmail})` : ''}</option>)}</select>{confirmTransfer === company.id ? <><span className="text-base font-semibold text-danger">{i18n.t("Bu işlem şirket yönetimini devreder.")}</span><button type="button" disabled={busy} onClick={() => transfer(company)} className="inline-flex min-h-11 items-center rounded-md bg-danger px-4 text-base font-semibold text-white hover:opacity-90 disabled:opacity-50">{i18n.t("Devri onayla")}</button><button type="button" onClick={() => setConfirmTransfer('')} className={btnOutline}>{i18n.t("Vazgeç")}</button></> : <button type="button" disabled={busy || !transferTarget[company.id]} onClick={() => setConfirmTransfer(company.id)} className="inline-flex min-h-11 items-center rounded-md border border-danger px-4 text-base font-semibold text-danger hover:bg-danger-bg disabled:opacity-50">{i18n.t("Sahipliği devret")}</button>}</div> : <p className="mt-3 text-base text-muted">{i18n.t("Önce işveren hesabı olan bir çalışanı davet et; daveti kabul edince burada seçebilirsin.")}</p>}
        </div>
      </div>;
    })}
  </section>;
}
