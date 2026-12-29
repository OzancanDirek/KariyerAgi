/* Tasarım paketinin ikonları: 24 px, 1.7 px çizgi, bölüm ikonlarında bir kehribar boncuk (.b). Lisansı pakettedir. */
const ICONS = {
  home: '<path d="M4 11.5 12 4.5l8 7V20H4z"/><circle class="b" cx="12" cy="14.500" r="2.400"/>',
  jobs: '<rect x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path d="M9 7.500V5h6v2.500"/><circle class="b" cx="12" cy="13.500" r="2.400"/>',
  road: '<path d="M5 19h9a4 4 0 0 0 0-8h-4a3.500 3.500 0 0 1 0-7h8"/><circle class="b" cx="5" cy="19" r="2.400"/>',
  cv: '<path d="M6 3.500h8.500L19 8v12.500H6z"/><path d="M9.500 13h6M9.500 16.500h4"/><circle class="b" cx="10.500" cy="8.500" r="2.200"/>',
  me: '<path d="M4.500 20.500c.6-4.200 3.600-6.300 7.500-6.300s6.900 2.100 7.500 6.300"/><circle cx="12" cy="8" r="4"/><circle class="b" cx="12" cy="8" r="1.800"/>',
  chat: '<path d="M4 5h16v11.500h-9L6.500 20v-3.500H4z"/><circle class="b" cx="12" cy="10.700" r="2.200"/>',
  aim: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.700"/><circle class="b" cx="12" cy="12" r="2"/>',
  card: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M12.500 10H17M12.500 14h3"/><circle class="b" cx="8.200" cy="12" r="2.300"/>',
  shield: '<path d="M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6z"/><circle class="b" cx="12" cy="11.500" r="2.200"/>',
  find: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  time: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  date: '<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.400"/>',
  mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4.500 7.500 7.500 5.500 7.500-5.500"/>',
  phone: '<path d="M6 4h3.500l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500V18a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4 6.200 2 2 0 0 1 6 4z"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  out: '<path d="M14 4H5v16h9M10 12h11M17.500 8.500 21 12l-3.500 3.500"/>',
  link: '<path d="M14 5h5v5M19 5l-8 8M10 6H5v13h13v-5"/>',
  back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  redo: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>',
  edit: '<path d="M5 19l.9-3.900L16.200 4.800a1.900 1.900 0 0 1 2.700 0l.3.3a1.900 1.900 0 0 1 0 2.700L8.900 18.100 5 19zM14.500 6.500l3 3"/>',
  bin: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.500 10.500v5.500M13.500 10.500v5.500"/>',
  star: '<path d="m12 4 2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z"/>',
  load: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  people: '<path d="M2.500 19.500c.5-3.400 2.900-5.200 6-5.200s5.500 1.800 6 5.200"/><circle cx="8.500" cy="8.800" r="3.400"/><path d="M15.200 5.800a3.200 3.200 0 0 1 0 6M17.500 14.700c2.200.6 3.600 2.200 4 4.800"/><circle class="b" cx="8.500" cy="8.800" r="1.700"/>',
  office: '<path d="M5 20.500V4h9v16.500M14 9.500h5v11M3 20.500h18M8 8h3M8 11.500h3"/><circle class="b" cx="9.500" cy="16" r="2.200"/>',
  post: '<rect x="5" y="4.500" width="14" height="16" rx="2.500"/><path d="M9 3h6v3H9zM9 15.500h6M12.500 11.500H15"/><circle class="b" cx="9.300" cy="11.300" r="1.900"/>',
  course: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/><circle class="b" cx="16" cy="10.500" r="2.200"/>',
  links: '<path d="M10.500 13.500a4 4 0 0 0 5.700 0l2.700-2.700a4 4 0 0 0-5.700-5.700l-1.200 1.200M13.500 10.500a4 4 0 0 0-5.700 0l-2.700 2.700a4 4 0 0 0 5.700 5.700l1.200-1.200"/><circle class="b" cx="12" cy="12" r="1.900"/>',
  list: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>',
  board: '<rect x="3.500" y="4.500" width="4.500" height="15" rx="1.500"/><rect x="10" y="4.500" width="4.500" height="10" rx="1.500"/><rect x="16.500" y="4.500" width="4.500" height="6" rx="1.500"/>',
  scale: '<path d="M12 4v16M7.500 20h9M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>',
  box: '<path d="M4 8.500h16V20H4zM3 4.500h18v4H3zM10 12.500h4"/>',
  warn: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.300h.01"/>',
  half: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12h8"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.700a2.400 2.400 0 1 1 3.300 2.200c-.7.300-1 .8-1 1.600M12 16.500h.01"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.500 3.500 5.500 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.500-3.500-8.500s1-6 3.500-8.500z"/>',
  spark: '<path d="M12 4l1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800zM18.500 16.500v4M16.500 18.500h4"/>',
  tree: '<path d="M6 5v14M6 8h6M6 16h6"/><circle cx="15" cy="8" r="2.500"/><circle class="b" cx="15" cy="16" r="2.500"/>'
};
export const ICON_NAMES = Object.keys(ICONS);

export function Ic({ n, s }) {
  return <svg className="i" viewBox="0 0 24 24" aria-hidden="true" style={s ? { width: s, height: s } : undefined} dangerouslySetInnerHTML={{ __html: ICONS[n] }} />;
}

/** Ok yerine geçen rota işareti: çizgi ve ucunda boncuk. */
export const Go = () => <span className="go" aria-hidden="true" />;
