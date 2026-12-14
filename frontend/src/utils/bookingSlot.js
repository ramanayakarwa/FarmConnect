export const pad = n => String(n).padStart(2, '0');

export function clock(value) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(value).trim());
  return match ? pad(match[1]) + ':' + match[2] : null;
}

export function slot(date, from, to, now = Date.now()) {
  const start = clock(from);
  const end = clock(to);
  if (!start || !end) return { error: 'slotFormat' };
  if (start >= end) return { error: 'slotOrder' };
  const instant = Date.parse(date + 'T' + start + ':00+05:30');
  if (!Number.isFinite(instant) || instant <= now) return { error: 'slotPast' };
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return { start, end, hours: (minutes(end) - minutes(start)) / 60 };
}

export function monthGrid(iso, offset = 0) {
  const [year, month] = iso.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const last = new Date(Date.UTC(year, month + offset, 0));
  const key = first.toISOString().slice(0, 7);
  const cells = Array(first.getUTCDay()).fill(null);
  for (let i = 1; i <= last.getUTCDate(); i++) cells.push(key + '-' + pad(i));
  return { first, key, cells };
}
