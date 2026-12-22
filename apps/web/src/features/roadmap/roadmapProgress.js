// Haftalık plan görevlerinden "neredeyim, sırada ne var?" bilgisini çıkaran ortak yardımcılar.
const priorityOrder = { yuksek: 0, orta: 1, dusuk: 2 };

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => a.week - b.week
    || (a.dueDate ?? '').localeCompare(b.dueDate ?? '')
    || (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3));
}

export function nextTask(tasks) {
  return sortTasks(tasks).find((task) => !task.completed) ?? null;
}

export function weekList(tasks) {
  return [...new Set(tasks.map((task) => task.week))].sort((a, b) => a - b);
}

/** RouteMap durakları: her hafta bir durak. Şu anki hafta, bitmemiş görevi olan ilk haftadır. */
export function weekStops(tasks, language, onSelect) {
  const current = nextTask(tasks)?.week ?? null;
  return weekList(tasks).map((week) => {
    const items = tasks.filter((task) => task.week === week);
    const done = items.filter((task) => task.completed).length;
    return {
      id: week,
      label: language === 'en' ? `Week ${week}` : `${week}. hafta`,
      detail: language === 'en' ? `${done} of ${items.length} done` : `${done} / ${items.length} görev`,
      state: week === current ? 'current' : done === items.length ? 'done' : 'todo',
      onSelect: onSelect ? () => onSelect(week) : undefined,
    };
  });
}

export function todayKey() {
  return new Date().toLocaleDateString('sv-SE');
}

export function isOverdue(task) {
  return !task.completed && Boolean(task.dueDate) && task.dueDate < todayKey();
}
