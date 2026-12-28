/* Credits (N212): who is shown in a "Credit" column. Credits are stored as full names; one slot may hold several names
   (presenters and voice artists), written with commas, semicolons, "&" or new lines. Pure logic, no database calls. */

/* Examples: 'Rina Akter' -> ['Rina Akter']; 'Rina Akter, Karim Uddin' -> ['Rina Akter','Karim Uddin']; 'Rina, rina' -> ['Rina']; null -> [] */
export function creditNames(value) {
  const seen = new Set();
  return String(value || '')
    .split(/[,;&\n]/)
    .map((s) => s.trim())
    .filter((s) => {
      if (!s || seen.has(s.toLowerCase())) return false;
      seen.add(s.toLowerCase());
      return true;
    });
}

/* The lines of one Credit column. spec = [{ label, field, required }]. A line without names is dropped, unless it is required
   (then it stays and the screen writes "Unassigned").
   Examples: ({ writer: 'Ana' }, [{label:'Writer',field:'writer'},{label:'Presenter',field:'presenter_name'}]) -> [{label:'Writer',names:['Ana'],required:false}]
   ({}, [{label:'Video Editor',field:'video_editor',required:true}]) -> [{label:'Video Editor',names:[],required:true}] */
export function creditLines(source, spec) {
  const src = source || {};
  return (spec || [])
    .map((s) => ({ label: s.label, names: creditNames(src[s.field]), required: !!s.required }))
    .filter((l) => l.names.length > 0 || l.required);
}
