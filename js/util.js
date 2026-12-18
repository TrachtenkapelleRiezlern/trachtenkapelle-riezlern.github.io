// Gemeinsame Helfer für Datum, Text und das Laden von JSON.

export const MONTH_SHORT = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const MONTH_LONG  = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const WEEKDAYS    = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];

export function parseDatum(t) {
  const d = new Date(t.datum + 'T00:00:00');
  return {
    day:       d.getDate(),
    month:     MONTH_SHORT[d.getMonth()],
    monthLong: MONTH_LONG[d.getMonth()],
    weekday:   WEEKDAYS[d.getDay()],
    year:      d.getFullYear(),
    time:      t.uhrzeit ? `${t.uhrzeit} Uhr` : 'Ganztags',
  };
}

export function formatResponsiveDateDisplay(datum) {
  const d = new Date(datum + 'T00:00:00');
  return `${d.getDate()}.<span class="datelong">&nbsp;${MONTH_LONG[d.getMonth()]}&nbsp;</span><span class="dateshort">${d.getMonth() + 1}.</span>${d.getFullYear()}`;
}

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} nicht gefunden (${res.status})`);
  return res.json();
}
