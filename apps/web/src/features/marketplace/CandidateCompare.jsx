import { ArrowLeft } from 'lucide-react';
import { Avatar, btnPrimary, btnSmall, stagePill, stageTone } from './employerUi.jsx';
import { matchVerdicts } from './matchVerdicts.js';
import { L, candidateName, moveLabel, nextStage, stageName } from './recruitment.js';

// Aynı ilana başvuran 2-3 adayı ölçüt ölçüt yan yana koyar.
export function CandidateCompare({ items, matches, savingId, onBack, onOpen, onMove }) {
  const best = Math.max(...items.map((item) => matches[item.id]?.score ?? 0));
  const titles = [...new Map(items.flatMap((item) => matches[item.id]?.evidence ?? []).map((row) => [row.title, row])).values()];
  return <section aria-labelledby="compare-title">
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('Listeye dön', 'Back to list')}</button>
    <h1 id="compare-title" className="mt-1 font-display text-3xl font-semibold text-ink">{items[0].jobTitle}</h1>
    <div className="mt-6 overflow-x-auto rounded-md border border-line-strong bg-surface">
      <table className="w-full table-fixed border-collapse text-left" style={{ minWidth: 200 + items.length * 190 }}>
        <thead><tr className="border-b border-line-strong align-top"><td className="w-[24%] p-4" />{items.map((item) => {
          const name = candidateName(item);
          const score = matches[item.id]?.score ?? 0;
          return <th key={item.id} scope="col" className="border-l border-line p-4 font-normal sm:p-5">
            <Avatar name={name} />
            <button type="button" onClick={() => onOpen(item)} className="mt-3 block text-left text-lg font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-ink">{name}</button>
            <span className={`mt-3 block font-display text-5xl font-semibold leading-none tabular-nums ${score === best ? 'text-ok' : 'text-ink'}`}>%{score}</span>
            <span className="mt-1 block text-sm text-soft">{L('CV uyumu', 'CV match')}</span>
          </th>;
        })}</tr></thead>
        <tbody className="divide-y divide-line">{titles.map((row) => <tr key={row.title}>
          <th scope="row" className="p-4 align-middle font-normal"><span className="block text-base font-semibold text-ink">{row.title}</span><span className="text-sm text-soft">{L(`${row.weight} puan`, `${row.weight} points`)}{row.required ? L(', gerekli', ', required') : ''}</span></th>
          {items.map((item) => {
            const found = matches[item.id]?.evidence.find((entry) => entry.title === row.title);
            const verdict = matchVerdicts()[found?.verdict ?? 'cannot_determine'] ?? matchVerdicts().cannot_determine;
            return <td key={item.id} title={found?.evidence || undefined} className="border-l border-line p-4 sm:px-5"><span className={`flex items-center gap-2 text-base font-semibold ${verdict.text}`}><verdict.Icon size={20} className="shrink-0" aria-hidden="true" />{verdict.label}</span></td>;
          })}
        </tr>)}</tbody>
        <tfoot><tr className="border-t border-line-strong align-top"><td className="p-4 text-base font-semibold text-ink">{L('Kararın', 'Your decision')}</td>{items.map((item) => <td key={item.id} className="border-l border-line p-4 sm:px-5"><span className={`${stagePill} ${stageTone[item.status]}`}>{stageName(item.status)}</span>{nextStage[item.status] && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={savingId === item.id} onClick={() => onMove(item, nextStage[item.status])} className={`${btnPrimary} px-3.5 text-sm`}>{moveLabel(item.status)}</button><button type="button" disabled={savingId === item.id} onClick={() => onMove(item, 'reddedildi')} className={`${btnSmall} min-h-11 text-danger`}>{L('Reddet', 'Reject')}</button></div>}</td>)}</tr></tfoot>
      </table>
    </div>
    <p className="mt-4 text-sm text-muted">{L('Puan yalnızca CV’de yazanlara bakar. Karar senindir.', 'The score only looks at what is in the CV. The decision is yours.')}</p>
  </section>;
}
