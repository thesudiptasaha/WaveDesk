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
