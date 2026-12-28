import test from 'node:test';
import assert from 'node:assert/strict';
import { getActions, canRunLive } from '../lib/core.js';
import { stepsFor } from '../lib/tabSteps.js';

const mgr = { role: 'manager', active: true, full_name: 'Boss' };
const writer = { role: 'general', active: true, full_name: 'Wri', can_write_edit_scripts: true };
const switcher = { role: 'general', active: true, full_name: 'Sw', role_live_video_switcher: true };
const cam = { role: 'general', active: true, full_name: 'Cam', role_camera_operator: true };
const reviewer = { role: 'general', active: true, full_name: 'Rev', can_review_videos: true };
const act = (row, m, id) => getActions(row, m).find((a) => a.id === id);

test('LIVE: Draft -> Ready for Live -> On Air -> Published', () => {
  const draft = { content_type: 'LIVE', status: 'Draft', script: '' };
  const a = act(draft, writer, 'ready_for_live');
  assert.equal(a.to, 'Ready for Live'); assert.equal(a.allowed, true); assert.equal(a.blocked, '');
  assert.equal(act(draft, writer, 'submit'), undefined);
  assert.equal(act({ ...draft }, cam, 'ready_for_live').allowed, false);
  const ready = { content_type: 'LIVE', status: 'Ready for Live' };
  assert.equal(act(ready, switcher, 'start_live').to, 'On Air');
  assert.equal(act(ready, switcher, 'start_live').allowed, true);
  assert.equal(act(ready, cam, 'start_live').allowed, false);
  const air = { content_type: 'LIVE', status: 'On Air' };
  assert.equal(act(air, mgr, 'finish_live').to, 'Published');
  assert.equal(act(air, mgr, 'undo_live').to, 'Ready for Live');
  assert.equal(act(air, mgr, 'hold'), undefined);
  assert.equal(act(air, mgr, 'drop'), undefined);
  assert.equal(act(ready, mgr, 'hold').to, 'On Hold');
});

test('RECORDED LIVE: no script approval, review leads to Ready for Live', () => {
  const draft = { content_type: 'RECORDED LIVE', status: 'Draft' };
  assert.equal(act(draft, writer, 'ready_for_shoot').to, 'Ready for Shoot');
  assert.equal(act(draft, writer, 'submit'), undefined);
  assert.equal(act({ content_type: 'RECORDED LIVE', status: 'Video Review' }, reviewer, 'approve_video').to, 'Ready for Live');
  assert.equal(act({ content_type: 'EXPLAINER', status: 'Video Review' }, reviewer, 'approve_video').to, 'Ready to Publish');
});

test('Explainer and Package keep Submit / Approve Script; SOT and SHOW skip it', () => {
  assert.equal(act({ content_type: 'EXPLAINER', status: 'Draft', script: 'x' }, writer, 'submit').to, 'Script Submitted');
  assert.equal(act({ content_type: 'PACKAGE', status: 'Draft', script: 'x' }, writer, 'submit').to, 'Script Submitted');
  assert.equal(act({ content_type: 'SOT', status: 'Draft' }, writer, 'ready_for_shoot').to, 'Ready for Shoot');
  assert.equal(act({ content_type: 'SHOW', status: 'Draft' }, writer, 'submit'), undefined);
  assert.equal(act({ content_type: 'SOT', status: 'Script Submitted' }, mgr, 'approve_script').to, 'Ready for Shoot');
});

test('canRunLive', () => {
  assert.equal(canRunLive(mgr), true);
  assert.equal(canRunLive(switcher), true);
  assert.equal(canRunLive(cam), false);
  assert.equal(canRunLive(null), false);
});

test('tab steps for Live', () => {
  const keys = (tab, row) => stepsFor(tab, row).map((s) => s.key).join(',');
  assert.equal(keys('packaging', { content_type: 'LIVE', status: 'On Air' }), 'readylive,startlive,finishlive');
  assert.equal(keys('production', { content_type: 'LIVE', status: 'Draft' }), '');
  assert.equal(stepsFor('editorial', { content_type: 'LIVE', status: 'Draft' })[0].actionId, 'ready_for_live');
  const s = stepsFor('packaging', { content_type: 'RECORDED LIVE', status: 'On Air', live_started_at: 'x' });
  assert.deepEqual(s.map((x) => x.done), [true, true, false]);
  assert.equal(stepsFor('packaging', { content_type: 'EXPLAINER', status: 'Draft' })[0].key, 'ready');
});
