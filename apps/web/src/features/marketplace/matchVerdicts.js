import { CheckCircle2, CircleHelp, MinusCircle, SearchX } from 'lucide-react';
import { L } from './recruitment.js';

export const matchVerdicts = () => ({
  matched: { label: L('CV’de var', 'In the CV'), Icon: CheckCircle2, text: 'text-ok', fill: 'bg-ok' },
  partial: { label: L('Kısmen var', 'Partly'), Icon: MinusCircle, text: 'text-accent-ink', fill: 'bg-accent' },
  not_found: { label: L('CV’de geçmiyor', 'Not in the CV'), Icon: SearchX, text: 'text-danger', fill: 'bg-danger' },
  cannot_determine: { label: L('Belli değil', 'Unclear'), Icon: CircleHelp, text: 'text-muted', fill: 'bg-soft' },
});
