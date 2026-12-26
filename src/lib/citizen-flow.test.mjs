import test from 'node:test';
import assert from 'node:assert/strict';
import { getReportTimeline } from './citizen-flow.mjs';

test('new reports show receipt as the current step', () => {
  const result = getReportTimeline('new');
  assert.equal(result.rejected, false);
  assert.deepEqual(result.steps.map((step) => step.state), ['current', 'upcoming', 'upcoming', 'upcoming']);
});

test('reports under review mark only the receipt step complete', () => {
  const result = getReportTimeline('under_review');
  assert.deepEqual(result.steps.map((step) => step.state), ['done', 'current', 'upcoming', 'upcoming']);
});


test('reports in field intervention mark receipt and review as complete', () => {
  const result = getReportTimeline('in_progress');
  assert.deepEqual(result.steps.map((step) => step.state), ['done', 'done', 'current', 'upcoming']);
});

test('resolved reports show the treatment stage as current', () => {
  const result = getReportTimeline('resolved');
  assert.deepEqual(result.steps.map((step) => step.state), ['done', 'done', 'done', 'current']);
});

test('rejected reports do not invent unrecorded review or intervention stages', () => {
  const result = getReportTimeline('rejected');
  assert.equal(result.rejected, true);
  assert.deepEqual(result.steps.map((step) => step.value), ['new']);
  assert.deepEqual(result.steps.map((step) => step.state), ['done']);
});

test('unknown runtime statuses safely fall back to the received state', () => {
  const result = getReportTimeline('unexpected');
  assert.equal(result.steps[0].state, 'current');
  assert.equal(result.steps[0].value, 'new');
});
