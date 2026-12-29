import { Ic } from '../../design/icons.jsx';
import { Back } from '../../design/ui.jsx';
import { Person, StageTag } from './hireUi.jsx';
import { matchVerdicts } from './matchVerdicts.js';
import { L, candidateName, moveLabel, nextStage } from './recruitment.js';

// Aynı ilana başvuran 2-3 adayı ölçüt ölçüt yan yana koyar.
export function CandidateCompare({ items, matches, savingId, onBack, onOpen, onMove }) {
  const best = Math.max(...items.map((item) => matches[item.id]?.score ?? 0));
  const titles = [...new Map(items.flatMap((item) => matches[item.id]?.evidence ?? []).map((row) => [row.title, row])).values()];
  const verdicts = matchVerdicts();
  return <section aria-labelledby="compare-title">
    <Back onClick={onBack}>{L('Listeye dön', 'Back to list')}</Back>
    <div className="ph"><h1 id="compare-title" className="brk">{items[0].jobTitle}</h1></div>
    <div className="card cmpc"><table className="cmp" style={{ minWidth: 200 + items.length * 190 }}>
      <thead><tr><td />{items.map((item) => {
        const name = candidateName(item);
        const score = matches[item.id]?.score ?? 0;
        return <th key={item.id} scope="col"><span className="stack"><Person name={name} className="lg" /><button type="button" onClick={() => onOpen(item)} className="cmpn brk">{name}</button><span><span className={`big ${score === best ? 'hi' : ''}`}>%{score}</span><span className="sm dim">{L('CV uyumu', 'CV match')}</span></span></span></th>;
      })}</tr></thead>
      <tbody>{titles.map((row) => <tr key={row.title}>
        <th scope="row"><b className="brk">{row.title}</b><span className="sm dim">{L(`${row.weight} puan`, `${row.weight} points`)}{row.required ? L(', gerekli', ', required') : ''}</span></th>
        {items.map((item) => {
          const found = matches[item.id]?.evidence.find((entry) => entry.title === row.title);
          const verdict = verdicts[found?.verdict ?? 'cannot_determine'] ?? verdicts.cannot_determine;
          return <td key={item.id} title={found?.evidence || undefined} className={verdict.tone}><span className="row tight"><span className="vi"><Ic n={verdict.icon} s={18} /></span><span className="vt">{verdict.label}</span></span></td>;
        })}
      </tr>)}</tbody>
      <tfoot><tr><th scope="row"><b>{L('Kararın', 'Your decision')}</b></th>{items.map((item) => <td key={item.id}><StageTag status={item.status} />{nextStage[item.status] && <div className="stack tight2 sec1"><button type="button" disabled={savingId === item.id} onClick={() => onMove(item, nextStage[item.status])} className="btn p sm">{moveLabel(item.status)}</button><button type="button" disabled={savingId === item.id} onClick={() => onMove(item, 'reddedildi')} className="btn g sm danger">{L('Reddet', 'Reject')}</button></div>}</td>)}</tr></tfoot>
    </table></div>
    <p className="sm dim sec1">{L('Puan yalnızca CV’de yazanlara bakar. Karar senindir.', 'The score only looks at what is in the CV. The decision is yours.')}</p>
  </section>;
}
