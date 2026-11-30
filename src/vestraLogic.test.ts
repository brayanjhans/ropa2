import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCTS,
  buildProxyUrl,
  getAssetWidths,
  computeLayout,
  computePackshotStyle,
  computeFlyerLanding,
  stepQueueState,
  finishSwapQueueState,
  processWheelEvent,
  fisherYatesShuffle,
  type SwapQueueState,
  type WheelAccumulatorState,
} from './vestraLogic';

test('desktop 1440x900 layout matches exact reference measurements', () => {
  const m = computeLayout(1440, 900);
  assert.equal(m.isPhone, false);
  assert.equal(m.u, 1);
  assert.ok(Math.abs(m.ps - 0.703125) < 1e-6);
  assert.equal(m.ox, 0);
  assert.ok(Math.abs(m.oy - -28.125) < 1e-6);
  assert.equal(m.slot0Left, 1047);
  assert.equal(m.slot1Left, 1320);
  assert.equal(m.dashLeft, 1047);
  assert.equal(m.dashTop, 640);

  // Fleece (product 1) in slot 0 at 1440x900: x 1047, y ~292, size ~265x289
  const fleece = PRODUCTS[1].box;
  const sprite = computePackshotStyle(fleece, m.s);
  const top = m.railCy - sprite.height / 2;
  assert.equal(Math.round(sprite.width), 265);
  assert.equal(Math.round(sprite.height), 289);
  assert.equal(Math.round(top), 292);
});

test('short wide desktop window clamps oy so head stays below nav', () => {
  const m = computeLayout(1440, 600);
  const navHeight = Math.max(44 * m.u, 40);
  const headTop = m.oy + 150 * m.ps;
  assert.ok(headTop >= navHeight + 18 * m.u - 1e-6);
  assert.ok(m.oy <= 0);
});

test('phone 390x844 layout computes garment centre at 39% viewport width', () => {
  const m = computeLayout(390, 844, 228);
  assert.equal(m.isPhone, true);
  assert.equal(m.u, 1);
  const garmentCentreX = m.ox + 1012 * m.ps;
  assert.ok(Math.abs(garmentCentreX - 0.39 * 390) < 1e-6);
  assert.equal(m.slot0Left, 390 - 102);
  assert.equal(m.slot1Left, 390 - 10);
});

test('flyer landing transform lands on torso below face', () => {
  const m = computeLayout(1440, 900);
  const fleece = PRODUCTS[1].box;
  const sprite = computePackshotStyle(fleece, m.s);
  const startTop = m.railCy - sprite.height / 2;
  const landing = computeFlyerLanding(m.slot0Left, startTop, fleece, m);
  assert.ok(Math.abs(landing.targetCx - 711.5625) < 1e-3);
  assert.ok(Math.abs(landing.targetCy - 471.09375) < 1e-3);
  assert.ok(landing.k > 1.3 && landing.k < 1.5);
});

test('proxy URLs and responsive widths follow Higgsfield proxy spec', () => {
  assert.deepEqual(getAssetWidths(1440), { plateWidth: 2048, sheetWidth: 2048 });
  assert.deepEqual(getAssetWidths(820), { plateWidth: 2048, sheetWidth: 2048 });
  assert.deepEqual(getAssetWidths(819), { plateWidth: 1280, sheetWidth: 1024 });
  const url = buildProxyUrl(PRODUCTS[0].wearFile, 2048);
  assert.ok(url.startsWith('https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F'));
  assert.ok(url.endsWith('&w=2048&q=85'));
});

test('five rapid scroll notches land five jackets along (0 -> 1)', () => {
  let state: SwapQueueState = { active: 0, swapping: false, queued: null };
  // Notch 1 -> starts swap 0 -> 1
  let res = stepQueueState(state, 1);
  state = res.nextState;
  assert.equal(res.startTarget, 1);
  assert.equal(state.active, 1);
  assert.equal(state.queued, null);

  // Notch 2 -> queues 2
  res = stepQueueState(state, 1);
  state = res.nextState;
  assert.equal(res.startTarget, null);
  assert.equal(state.queued, 2);

  // Notch 3 -> queues 3
  res = stepQueueState(state, 1);
  state = res.nextState;
  assert.equal(state.queued, 3);

  // Notch 4 -> queues 0
  res = stepQueueState(state, 1);
  state = res.nextState;
  assert.equal(state.queued, 0);

  // Notch 5 -> target is 1 (equals active), clears queue
  res = stepQueueState(state, 1);
  state = res.nextState;
  assert.equal(state.queued, null);

  // Finish swap -> settled on 1 (5 steps from 0 modulo 4)
  const done = finishSwapQueueState(state);
  assert.equal(done.nextState.active, 1);
  assert.equal(done.nextState.swapping, false);
  assert.equal(done.startTarget, null);
});

test('two rapid scroll notches land two jackets along (0 -> 1 -> 2)', () => {
  let state: SwapQueueState = { active: 0, swapping: false, queued: null };
  state = stepQueueState(state, 1).nextState;
  state = stepQueueState(state, 1).nextState;
  assert.equal(state.active, 1);
  assert.equal(state.queued, 2);

  const next = finishSwapQueueState(state);
  assert.equal(next.startTarget, 2);
  assert.equal(next.nextState.active, 2);
  assert.equal(next.nextState.swapping, true);

  const final = finishSwapQueueState(next.nextState);
  assert.equal(final.nextState.active, 2);
  assert.equal(final.nextState.swapping, false);
});

test('wheel accumulator respects 50px threshold, 140ms cooldown, direction reset and 250ms timeout', () => {
  let w: WheelAccumulatorState = { acc: 0, lastWheelTime: 0, lastStepTime: -1000 };
  // 100px notch down triggers +1
  let r = processWheelEvent(w, 100, 0, 900, 1000);
  assert.equal(r.stepDir, 1);
  w = r.nextState;

  // 50ms later another 100px notch is rate-limited by 140ms gap
  r = processWheelEvent(w, 100, 0, 900, 1050);
  assert.equal(r.stepDir, 0);
  w = r.nextState;

  // At 1150ms (150ms after step) small tick triggers because acc >= 50
  r = processWheelEvent(w, 10, 0, 900, 1150);
  assert.equal(r.stepDir, 1);
  w = r.nextState;

  // Direction flip resets accumulator
  r = processWheelEvent(w, 30, 0, 900, 1400);
  assert.equal(r.stepDir, 0);
  assert.equal(r.nextState.acc, 30);
  w = r.nextState;

  r = processWheelEvent(w, -40, 0, 900, 1450);
  assert.equal(r.stepDir, 0);
  assert.equal(r.nextState.acc, -40);
  w = r.nextState;

  // Another -15 crosses -50 threshold
  r = processWheelEvent(w, -15, 0, 900, 1480);
  assert.equal(r.stepDir, -1);
});

test('fisherYatesShuffle produces exact permutation of 0..N-1', () => {
  const perm = fisherYatesShuffle(60);
  assert.equal(perm.length, 60);
  const sorted = [...perm].sort((a, b) => a - b);
  assert.deepEqual(sorted, Array.from({ length: 60 }, (_, i) => i));
});
