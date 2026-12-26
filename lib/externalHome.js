/* Pure logic for the external person's home page (N202, no React, no database).
   Example: items [live, published] -> splitExternalItems gives { current: [live], past: [published] }. */

const SPECIAL_ROLE_LABELS = {
  presenter_name: 'Presenter',
  writer: 'Research & Script Writer',
};

/* Same wording as the database message.
   Example: 'video_editor' -> 'Video Editor'; 'presenter_name' -> 'Presenter' */
export function roleLabel(field) {
  if (SPECIAL_ROLE_LABELS[field]) return SPECIAL_ROLE_LABELS[field];
  return String(field || '')
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/* Current and upcoming first, finished (Published / Dropped) in 'past'. The database already sorts them.
   Example: [{is_past:false},{is_past:true}] -> { current: [first], past: [second] } */
export function splitExternalItems(items) {
  const current = [];
  const past = [];
  (items || []).forEach((it) => (it.is_past ? past : current).push(it));
  return { current, past };
}

/* What the person can do with the booking of one item.
   'answer' = still open for an answer, 'confirmed' / 'declined' = answered (can still be changed), 'closed' = time is over, 'none' = no booking.
   Example: { booking: { status:'sent', can_answer:true } } -> 'answer'; { booking: { status:'confirmed', can_answer:false } } -> 'closed' */
export function bookingState(item) {
  const b = item && item.booking;
  if (!b) return 'none';
  if (!b.can_answer) return 'closed';
  if (b.status === 'confirmed') return 'confirmed';
  if (b.status === 'declined') return 'declined';
  return 'answer';
}

/* Items that wait for an answer (shown on top).
   Example: [{booking:{status:'sent',can_answer:true}}, {booking:null}] -> 1 item */
export function needsAnswer(items) {
  return (items || []).filter((it) => bookingState(it) === 'answer');
}

/* Short Dhaka-time text, e.g. 'Sat, 27 Dec, 9:41 AM'. Empty text for no date. */
export function dhakaWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
    }).format(d);
  } catch {
    return '';
  }
}

/* Shoot time as one line: '9:41 AM' to '11:00 AM' on the same day, or both full when the day differs.
   Examples: (Sun 27 Dec 9:41 am, same day 11:00 am) -> 'Sun 27 Dec, 9:41 am - 11:00 am'; only a start -> the start; none -> ''. */
export function dhakaRange(startIso, endIso) {
  const a = dhakaWhen(startIso);
  if (!a) return '';
  const b = dhakaWhen(endIso);
  if (!b) return a;
  const dayA = a.slice(0, a.lastIndexOf(','));
  const dayB = b.slice(0, b.lastIndexOf(','));
  if (dayA === dayB) return `${a} - ${b.slice(b.lastIndexOf(',') + 1).trim()}`;
  return `${a} - ${b}`;
}

const PHONE_RE = /^\+[1-9][0-9]{7,14}$/;

/* Checks the profile form before it is sent (the database checks again).
   Examples: { nickname:'Rani', phone:'+8801712345678', whatsapp:'' } -> {}   (no errors)
             { nickname:' ', phone:'0171', whatsapp:'abc' } -> { nickname, phone, whatsapp } (each with a message) */
export function validateExternalProfile({ nickname, phone, whatsapp }) {
  const errors = {};
  const nick = String(nickname || '').trim();
  if (nick.length < 1 || nick.length > 60) errors.nickname = 'Write your screen name (up to 60 characters)';
  if (!PHONE_RE.test(String(phone || '').trim())) errors.phone = 'Use the international format, like +8801712345678';
  const wa = String(whatsapp || '').trim();
  if (wa && !PHONE_RE.test(wa)) errors.whatsapp = 'Use the international format, like +8801712345678';
  return errors;
}

/* How many messages are unread. Example: [{read:false},{read:true},{read:false}] -> 2 */
export function unreadCount(updates) {
  return (updates || []).filter((u) => u && u.read === false).length;
}
