// The captain's log: every discovery is one dated, first-person sentence. The log
// is the game's face in the screenshots, so entries are short, concrete and
// written like a person, not a system message.
export function createLog() {
  return { entries: [], count: 0 };
}

export function addLog(log, sol, text, kind) {
  log.count += 1;
  log.entries.unshift({ id: log.count, sol, text, kind: kind || 'note' });
  if (log.entries.length > 40) log.entries.length = 40;
  return log.entries[0];
}

export function logKindLabel(kind) {
  if (kind === 'discovery') return '发现';
  if (kind === 'danger') return '险情';
  if (kind === 'station') return '灯塔站';
  if (kind === 'win') return '星图完成';
  return '手记';
}
