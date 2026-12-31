/**
 * One date format for the whole product.
 *
 * Every screen used to call toLocaleString() on its own, which meant the same timestamp
 * rendered as 31/12/2026 on one page, 2026-12-31 on another and 31 Dec 2026, 12:17 pm on a
 * third. These helpers are the single place a date becomes words, so a change here changes
 * every screen at once and no screen can invent "Invalid Date".
 *
 * The format is day-month-year, 12-hour clock with am/pm, which is how the dates read in the
 * product's own copy and in Indian B2B correspondence.
 */
const LOCALE = 'en-IN';

const DATE_OPTS = { day: 'numeric', month: 'short', year: 'numeric' };
const TIME_OPTS = { hour: 'numeric', minute: '2-digit', hour12: true };

const toDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "31 Dec 2026". Returns the fallback (an em-free dash) when there is no usable date. */
export function formatDate(value, fallback = '—') {
  const d = toDate(value);
  return d ? d.toLocaleDateString(LOCALE, DATE_OPTS) : fallback;
}

/** "12:17 pm". */
export function formatTime(value, fallback = '—') {
  const d = toDate(value);
  return d ? d.toLocaleTimeString(LOCALE, TIME_OPTS).replace(/\s?(am|pm)$/i, (m) => m.toLowerCase()) : fallback;
}

/** "31 Dec 2026, 12:17 pm". */
export function formatDateTime(value, fallback = '—') {
  const d = toDate(value);
  if (!d) return fallback;
  return `${d.toLocaleDateString(LOCALE, DATE_OPTS)}, ${d.toLocaleTimeString(LOCALE, TIME_OPTS).replace(/\s?(am|pm)$/i, (m) => m.toLowerCase())}`;
}

export default { formatDate, formatTime, formatDateTime };
