import { L } from './recruitment.js';

/** Ölçüt sonucu: simge ve yazı birlikte durur; renk (v-*) tek başına anlam taşımaz. */
export const matchVerdicts = () => ({
  matched: { label: L('CV’de var', 'In the CV'), icon: 'ok', tone: 'v-ok' },
  partial: { label: L('Kısmen var', 'Partly'), icon: 'half', tone: 'v-am' },
  not_found: { label: L('CV’de geçmiyor', 'Not in the CV'), icon: 'x', tone: 'v-no' },
  cannot_determine: { label: L('Belli değil', 'Unclear'), icon: 'help', tone: 'v-un' },
});
