import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { FieldError, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { fieldsForError } from '../../shared/forms/apiFieldErrors.js';
import { Scene } from '../../design/Scene.jsx';
import { companyMemberApi } from './companyMemberApi.js';
import { Person } from './hireUi.jsx';
import { L } from './recruitment.js';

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

  const statusName = (item) => i18n.t(item.status === 'aktif' ? 'Aktif' : item.status === 'beklemede' ? 'Davet bekliyor' : 'Reddedildi');
  const statusTone = (item) => item.status === 'aktif' ? 'ok' : item.status === 'beklemede' ? 'am' : 'no';
  const inviteCompanies = activeCompanyId ? ownedCompanies.filter((company) => company.id === activeCompanyId) : ownedCompanies;
  const invites = pending.length > 0 && <div className="card stack invites"><h3>{i18n.t("Bekleyen davetlerin")}</h3><ul className="list">{pending.map((item) => <li key={item.id} className="row sp wrap"><span className="grow">{item.companyName} {i18n.t("· İşe alım çalışanı")}</span><div className="row"><button disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.accept(token, item.id)), i18n.language === 'en' ? 'You accepted the invitation.' : 'Daveti kabul ettin.')} className="btn a sm">{i18n.t("Kabul et")}</button><button disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.decline(token, item.id)), i18n.language === 'en' ? 'You declined the invitation.' : 'Daveti reddettin.')} className="btn g sm">{i18n.t("Reddet")}</button></div></li>)}</ul></div>;
  const notes = <>{error && <p role="alert" className="msg bad">{error}</p>}{notice && <p role="status" className="msg ok">{notice}</p>}</>;
  if (onlyInvites) return pending.length > 0 || notice || error ? <div className="stack mb-4">{notes}{invites}</div> : null;
  const seat = (item) => (item.role === 'sahip' ? 'o' : item.status === 'aktif' ? 'a' : 'p');
  const around = ownedForTransfer.flatMap((company) => companyMembers[company.id] ?? []).filter((item) => item.status !== 'reddedildi').map(seat).sort((left, right) => 'oap'.indexOf(left) - 'oap'.indexOf(right));
  return <section aria-labelledby="team-title" className="stack g18">
    <div className="card skh"><div className="stack tx2"><h2 id="team-title" className="h2x">{i18n.t("Şirket ekibi")}</h2><p className="sub">{i18n.t("İşe alım çalışanları kendi işveren hesaplarıyla giriş yapar. Erişim, daveti kabul edince açılır.")}</p>
      {around.length > 0 && <ul className="legend lite team"><li className="gl">{i18n.t("Şirket sahibi")}</li><li className="nvy">{i18n.t("İşe alım çalışanı")}</li>{around.includes('p') && <li className="wt">{i18n.t('Davet bekliyor')}</li>}</ul>}</div>
      <Scene name="team" eager state={{ m: around.length ? around : ['a'] }} label={L('Masanın çevresindeki işe alım ekibi', 'The hiring team around the table')} /></div>
    {notes}
    {invites}
    {ownedForTransfer.map((company) => {
      const members = companyMembers[company.id] ?? [];
      const eligible = members.filter((item) => item.role === 'ise_alim' && item.status === 'aktif');
      return <div key={company.id} className="stack g18">
        <div className="card stack">
          <div className="row sp"><h3 className="brk">{company.name} {i18n.t("ekibi")} {company.archived && <span className="sm dim">· {i18n.t("Arşivlenmiş")}</span>}</h3><span className="tag">{members.length}</span></div>
          <ul className="list">{members.map((item) => { const display = item.memberName || item.memberEmail || `${i18n.language === 'en' ? 'Member' : 'Üye'} ${item.userId.slice(0, 8)}`; return <li key={item.id} className="row wrap member"><Person name={display} /><span className="grow"><b className="brk">{display}</b><span className="sm dim brk">{item.memberEmail && item.memberName ? `${item.memberEmail} · ` : ''}{item.role === 'sahip' ? i18n.t("Şirket sahibi") : i18n.t("İşe alım çalışanı")}</span></span><span className={`tag ${statusTone(item)}`}>{statusName(item)}</span>{item.role !== 'sahip' && <button type="button" disabled={busy} onClick={() => perform(() => runAuthenticated((token) => companyMemberApi.remove(token, company.id, item.id)), i18n.t("Üye erişimi kaldırıldı."))} className="btn t sm danger">{i18n.t("Erişimi kaldır")}</button>}</li>; })}</ul>
          {inviteCompanies.some((item) => item.id === company.id) && <ValidatedForm guard={false} failure={failure} onSubmit={() => { perform(() => runAuthenticated((token) => companyMemberApi.invite(token, company.id, email.trim())), i18n.t("Davet oluşturuldu. Çalışan hesabına girip kabul edebilir.")).then((success) => { if (success) { setEmail(''); } }); }} className="row wrap top invitef"><div className="f grow"><input name="inviteEmail" aria-label={i18n.t("Çalışanın e-posta adresi")} type="email" required placeholder={i18n.t("Çalışanın e-posta adresi")} value={email} onChange={(event) => setEmail(event.target.value)} /><FieldError name="inviteEmail" /></div><button disabled={busy} className="btn a">{i18n.t("Davet et")}</button></ValidatedForm>}
        </div>
        <div className="card stack risky">
          <h4 className="h3">{i18n.t("Şirket sahipliğini devret")}</h4>
          <p className="sub">{i18n.t("Hesabını kapatmak istersen önce aktif bir işe alım çalışanına sahipliği devret. Devirden sonra şirketi yeni sahibi yönetir.")}{company.archived ? i18n.t(" Bu şirket arşivde kalır.") : ''}</p>
          {eligible.length ? <div className="row wrap"><label className="f grow owner"><select aria-label={i18n.language === 'en' ? `New owner for ${company.name}` : `${company.name} için yeni şirket sahibi`} value={transferTarget[company.id] ?? ''} onChange={(event) => { setTransferTarget((current) => ({ ...current, [company.id]: event.target.value })); setConfirmTransfer(''); }}><option value="">{i18n.t("Çalışan seç")}</option>{eligible.map((item) => <option key={item.id} value={item.id}>{item.memberName || item.memberEmail || item.userId.slice(0, 8)}{item.memberEmail && item.memberName ? ` (${item.memberEmail})` : ''}</option>)}</select></label>{confirmTransfer === company.id ? <><b className="danger">{i18n.t("Bu işlem şirket yönetimini devreder.")}</b><button type="button" disabled={busy} onClick={() => transfer(company)} className="btn del">{i18n.t("Devri onayla")}</button><button type="button" onClick={() => setConfirmTransfer('')} className="btn g">{i18n.t("Vazgeç")}</button></> : <button type="button" disabled={busy || !transferTarget[company.id]} onClick={() => setConfirmTransfer(company.id)} className="btn g danger">{i18n.t("Sahipliği devret")}</button>}</div> : <p className="sm dim">{i18n.t("Önce işveren hesabı olan bir çalışanı davet et; daveti kabul edince burada seçebilirsin.")}</p>}
        </div>
      </div>;
    })}
  </section>;
}
