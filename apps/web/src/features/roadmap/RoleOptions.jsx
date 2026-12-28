import i18n from '../../i18n.js';
import catalog from '../../data/roles.json';

export function RoleOptions({ roles = [] }) {
  const language = i18n.language === 'en' ? 'en' : 'tr';
  const known = new Set(catalog.groups.map((group) => group.id));
  const others = roles.filter((role) => !known.has(role.sectorCode));
  // Kullanıcının kendi onayladığı liste, aynı adlı hazır meslekten ayrılsın.
  const own = language === 'en' ? ' (your own list)' : ' (kendi listen)';
  const label = (role) => `${language === 'en' ? role.nameEn || role.name : role.name}${role.personal ? own : ''}`;
  return <>
    {catalog.groups.map((group) => {
      const entries = roles.filter((role) => role.sectorCode === group.id);
      return entries.length ? <optgroup key={group.id} label={group[language]}>{entries.map((role) => <option key={role.id} value={role.id}>{label(role)}</option>)}</optgroup> : null;
    })}
    {others.map((role) => <option key={role.id} value={role.id}>{label(role)}</option>)}
  </>;
}
