
const DAY = 86_400_000;
const calendarFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' });

export function today() {
  return calendarFormatter.format(new Date());
}

export function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function daysUntil(date, from) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

export function addMonths(date, months, anchorDay = Number(date.slice(8))) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(anchorDay, lastDay));
  return result.toISOString().slice(0, 10);
}
