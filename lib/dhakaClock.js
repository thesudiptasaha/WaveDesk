/* Date and time in Bangladesh Standard Time (Asia/Dhaka, UTC+6). Pure functions: no React, no DOM.
   Examples (ms = 2026-12-22T09:44:12Z):
     dhakaClockParts(ms) -> { date: 'Tuesday, 22 December 2026', time: '3:44:12 PM', zone: 'BST' }
     dhakaClockParts(Date.UTC(2026, 11, 31, 18, 5, 0)) -> { date: 'Friday, 1 January 2027', time: '12:05:00 AM', zone: 'BST' } (late evening UTC is already the next day in Dhaka) */
export function dhakaClockParts(ms) {
  const d = new Date(ms);
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(d)
    .replace(/^(\w+) /, '$1, ');
  const time = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).format(d);
  return { date, time, zone: 'BST' };
}
