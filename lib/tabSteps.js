/* Drawer tab steps (N187). Every tab starts with a row of its main action buttons; this file decides which buttons a tab has
   and which of them are already done. Pure functions, no database calls. The screen part is components/ui/TabSteps.js.
   A step: { key, label, kind: 'step' | 'tool', done, actionId }.
     kind 'step' counts in "x of y done"; kind 'tool' (for example Play script) is a helper button and is not counted.
     actionId is the id of the workflow action (lib/core.js getActions) that completes the step; none = the step is only a state. */
import { typeConfig, typeHasScript, typeIsCard, asArray } from './core.js';

const AFTER_SCRIPT = ['Ready for Live', 'On Air', 'Ready for Shoot', 'Shooting', 'Re-Shoot', 'Assign Editor', 'Editing', 'Video Review', 'Ready to Publish', 'Scheduled', 'Published'];
const AFTER_SHOOT = ['Assign Editor', 'Editing', 'Video Review', 'Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published'];
const AFTER_FOOTAGE = ['Assign Editor', 'Editing', 'Video Review', 'Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published'];
const FROM_EDITING = ['Editing', 'Video Review', 'Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published'];
const FROM_REVIEW = ['Video Review', 'Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published'];
const READY_PLUS = ['Ready for Live', 'On Air', 'Ready to Publish', 'Scheduled', 'Published'];
const LIVE_READY_PLUS = ['Ready for Live', 'On Air', 'Published'];
const LIVE_ON_AIR_PLUS = ['On Air', 'Published'];

/* Has the content reached one of these statuses (also when it is On Hold / Dropped now but was there before)? */
function reachedIn(row, set) {
  const status = (row && row.status) || '';
  if (set.includes(status)) return true;
  if (status === 'On Hold' || status === 'Dropped') {
    return asArray(row.history || row.audit_log).some((e) => e && e.kind === 'status' && set.includes(e.to));
  }
  return false;
}

/* Action ids that are secondary (shown as small buttons after the steps), per tab. */
export const TAB_EXTRA_ACTIONS = {
  editorial: ['return_script'],
  production: [],
  postproduction: ['revise'],
  packaging: ['unschedule', 'undo_live'],
};

/* Examples (EXPLAINER video, status 'Shooting', shoot started, no files yet), tab 'production':
   -> Production ready? done, Start shoot done, Play script (tool), Finish shoot not done, Files delivered not done.
   (PODCAST, 'Draft'), tab 'editorial' -> one step "Ready for Shoot", not done. Photo cards -> [] (they keep their own flow). */
export function stepsFor(tab, row) {
  if (!row || typeIsCard(row.content_type)) return [];
  const cfg = typeConfig(row.content_type);
  const status = row.status || '';
  if (tab === 'editorial') {
    if (!typeHasScript(row.content_type)) return [];
    if (cfg.afterDraft === 'Ready for Live') {
      return [{ key: 'ready', label: 'Ready for Live', kind: 'step', done: reachedIn(row, AFTER_SCRIPT), actionId: 'ready_for_live' }];
    }
    if (cfg.afterDraft && cfg.afterDraftBy === 'writers') {
      return [{ key: 'ready', label: 'Ready for Shoot', kind: 'step', done: reachedIn(row, AFTER_SCRIPT), actionId: 'ready_for_shoot' }];
    }
    if (cfg.afterDraft) {
      return [{ key: 'footage', label: 'Footage ready', kind: 'step', done: reachedIn(row, AFTER_FOOTAGE), actionId: 'footage_ready' }];
    }
    return [
      { key: 'submitted', label: 'Script submitted', kind: 'step', done: status !== 'Draft', actionId: 'submit' },
      { key: 'approved', label: 'Script approved', kind: 'step', done: reachedIn(row, AFTER_SCRIPT), actionId: 'approve_script' },
    ];
  }
  if (tab === 'production') {
    const steps = [];
    if (row.content_type === 'LIVE') return steps;
    if (!cfg.skipsShoot) {
      steps.push({ key: 'ready', label: 'Production ready?', kind: 'step', done: reachedIn(row, AFTER_SCRIPT), actionId: cfg.afterDraft && cfg.afterDraftBy === 'writers' ? 'ready_for_shoot' : 'approve_script' });
      steps.push({ key: 'start', label: row.content_type === 'PACKAGE' ? 'Start recording' : 'Start shoot', kind: 'step', done: !!row.shoot_started_at || reachedIn(row, AFTER_SHOOT) || status === 'Shooting', actionId: 'start_shoot' });
      if (typeHasScript(row.content_type)) steps.push({ key: 'play', label: 'Play script', kind: 'tool', done: false, actionId: '' });
      steps.push({ key: 'finish', label: row.content_type === 'PACKAGE' ? 'Finish recording' : 'Finish shoot', kind: 'step', done: !!row.shoot_finished_at || reachedIn(row, AFTER_SHOOT), actionId: 'finish_shoot' });
    }
    steps.push({ key: 'files', label: 'Files delivered', kind: 'step', done: !!row.files_delivered_at, actionId: '' });
    return steps;
  }
  if (tab === 'postproduction') {
    if (!cfg.hasPostStage) return [];
    return [
      { key: 'editor', label: 'Editor assigned', kind: 'step', done: !!row.video_editor, actionId: '' },
      { key: 'received', label: 'Files received', kind: 'step', done: !!row.files_received_at, actionId: '' },
      { key: 'edit', label: 'Send to editing', kind: 'step', done: reachedIn(row, FROM_EDITING), actionId: 'start_edit' },
      { key: 'submit', label: 'Submit video', kind: 'step', done: reachedIn(row, FROM_REVIEW), actionId: 'submit_video' },
      { key: 'approve', label: 'Video approved', kind: 'step', done: reachedIn(row, READY_PLUS), actionId: 'approve_video' },
    ];
  }
  if (tab === 'packaging') {
    if (cfg.livePipeline) {
      /* Live and Recorded Live (N217): the live buttons live here; no scheduling step. */
      return [
        { key: 'readylive', label: 'Ready for live', kind: 'step', done: reachedIn(row, LIVE_READY_PLUS), actionId: row.content_type === 'LIVE' ? 'ready_for_live' : '' },
        { key: 'startlive', label: 'Start live', kind: 'step', done: !!row.live_started_at || reachedIn(row, LIVE_ON_AIR_PLUS), actionId: 'start_live' },
        { key: 'finishlive', label: 'Finish live', kind: 'step', done: status === 'Published' || !!row.live_finished_at, actionId: 'finish_live' },
      ];
    }
    return [
      { key: 'ready', label: 'Ready to publish', kind: 'step', done: reachedIn(row, READY_PLUS), actionId: '' },
      { key: 'scheduled', label: 'Scheduled', kind: 'step', done: status === 'Scheduled' || status === 'Published' || !!row.published_at || !!row.went_live_at, actionId: 'schedule' },
      { key: 'published', label: 'Published', kind: 'step', done: status === 'Published' || !!row.published_at || !!row.went_live_at, actionId: 'publish' },
    ];
  }
  return [];
}

/* "2 of 5": tools are not counted. Example: steps with 5 steps (1 tool), 2 done -> { done: 2, total: 4 } */
export function stepCounts(steps) {
  const real = (steps || []).filter((s) => s.kind === 'step');
  return { done: real.filter((s) => s.done).length, total: real.length };
}
