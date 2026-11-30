export interface PackshotBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProductSpec {
  id: number;
  title: string;
  price: string;
  pillName: string;
  pillSub: string;
  wearFile: string;
  box: PackshotBox;
}

export const CLOUDFRONT_PREFIX =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';

export const BASE_PLATE_FILE =
  'hf_20261115_071307_1d0f42d5-b05f-4e21-bf76-f52fb4b12bb5.png';

export const PACKSHOT_SHEET_FILE =
  'hf_20261115_071304_55f839b8-7976-43af-8b07-b439c6be0936.png';

export const PRODUCTS: ProductSpec[] = [
  {
    id: 0,
    title: 'Alpine Puffer',
    price: '$238.00',
    pillName: 'Alpine Puffer Jacket',
    pillSub: 'Ice Grey',
    wearFile: 'hf_20261115_071402_80cf9c12-dd74-45cf-a639-1f8580543ff3.png',
    box: { x: 134, y: 79, w: 760, h: 863 },
  },
  {
    id: 1,
    title: 'Ridge Fleece',
    price: '$148.00',
    pillName: 'Ridge Fleece Jacket',
    pillSub: 'Sage',
    wearFile: 'hf_20261115_071402_63307d14-96fd-4b18-bae5-034018df0692.png',
    box: { x: 1138, y: 79, w: 790, h: 863 },
  },
  {
    id: 2,
    title: 'Drift Shell',
    price: '$196.00',
    pillName: 'Drift Shell Jacket',
    pillSub: 'Light Grey',
    wearFile: 'hf_20261115_071402_01ef6ea1-a2e6-4d0d-83ce-cbae31202ccc.png',
    box: { x: 137, y: 1024, w: 748, h: 901 },
  },
  {
    id: 3,
    title: 'Harbor Parka',
    price: '$284.00',
    pillName: 'Harbor Parka',
    pillSub: 'Navy',
    wearFile: 'hf_20261115_071400_47a4d43c-8f7c-4f0a-b860-1dc753202b92.png',
    box: { x: 1146, y: 1011, w: 776, h: 966 },
  },
];

export function buildProxyUrl(fileName: string, width: number): string {
  const original = CLOUDFRONT_PREFIX + fileName;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(original)}&w=${width}&q=85`;
}

export function getAssetWidths(vw: number): { plateWidth: number; sheetWidth: number } {
  if (vw < 820) {
    return { plateWidth: 1280, sheetWidth: 1024 };
  }
  return { plateWidth: 2048, sheetWidth: 2048 };
}

export interface LayoutMetrics {
  isPhone: boolean;
  u: number;
  ps: number;
  ox: number;
  oy: number;
  s: number;
  railCy: number;
  slot0Left: number;
  slot1Left: number;
  dashLeft: number;
  dashTop: number;
}

export function computeLayout(
  vw: number,
  vh: number,
  shopBottom = 228
): LayoutMetrics {
  const isPhone = vw < 820;
  if (!isPhone) {
    const u = Math.min(vw / 1440, vh / 900);
    const navHeight = Math.max(44 * u, 40);
    const ps = Math.max(vw / 2048, vh / 1360);
    const ox = (vw - 2048 * ps) / 2;
    let oy = (vh - 1360 * ps) / 2;
    oy = Math.min(0, Math.max(oy, navHeight + 18 * u - 150 * ps));
    const s = 0.335 * u;
    const railCy = vh * 0.5 - 13 * u;
    const slot0Left = vw - 393 * u;
    const slot1Left = vw - 120 * u;
    const dashLeft = vw - 393 * u;
    const dashTop = vh * 0.5 + 190 * u;
    return { isPhone, u, ps, ox, oy, s, railCy, slot0Left, slot1Left, dashLeft, dashTop };
  }

  const u = vw / 390;
  const stageTop = shopBottom + 8;
  const stageBottom = vh - 82;
  const stageHeight = Math.max(120, stageBottom - stageTop);
  const ps = Math.min(stageHeight / 1080, (0.64 * vw) / 600);
  const ox = 0.39 * vw - 1012 * ps;
  const oy = stageTop - 120 * ps;
  const s = 0.29 * ps;
  const railCy = stageTop + 0.4 * stageHeight;
  const slot0Left = vw - 102 * u;
  const slot1Left = vw - 10 * u;
  const dashLeft = vw - 102 * u;
  const dashTop = railCy + 500 * s;
  return { isPhone, u, ps, ox, oy, s, railCy, slot0Left, slot1Left, dashLeft, dashTop };
}

export function computePackshotStyle(box: PackshotBox, scale: number) {
  return {
    width: box.w * scale,
    height: box.h * scale,
    bgSize: 2048 * scale,
    bgPosX: -box.x * scale,
    bgPosY: -box.y * scale,
  };
}

export function computeFlyerLanding(
  startLeft: number,
  startTop: number,
  box: PackshotBox,
  layout: LayoutMetrics
) {
  const startCx = startLeft + (box.w * layout.s) / 2;
  const startCy = startTop + (box.h * layout.s) / 2;
  const targetCx = layout.ox + 1012 * layout.ps;
  const targetCy = layout.oy + 710 * layout.ps;
  const dx = targetCx - startCx;
  const dy = targetCy - startCy;
  const k = (0.86 * 600 * layout.ps) / (760 * layout.s);
  return { dx, dy, k, targetCx, targetCy };
}

export interface SwapQueueState {
  active: number;
  swapping: boolean;
  queued: number | null;
}

export function stepQueueState(
  state: SwapQueueState,
  dir: 1 | -1,
  count = PRODUCTS.length
): { nextState: SwapQueueState; startTarget: number | null } {
  const base = state.swapping && state.queued !== null ? state.queued : state.active;
  const target = ((base + dir) % count + count) % count;
  return requestQueueState(state, target);
}

export function requestQueueState(
  state: SwapQueueState,
  target: number
): { nextState: SwapQueueState; startTarget: number | null } {
  if (state.swapping) {
    return {
      nextState: {
        ...state,
        queued: target === state.active ? null : target,
      },
      startTarget: null,
    };
  }
  if (target === state.active) {
    return { nextState: state, startTarget: null };
  }
  return {
    nextState: {
      active: target,
      swapping: true,
      queued: null,
    },
    startTarget: target,
  };
}

export function finishSwapQueueState(
  state: SwapQueueState
): { nextState: SwapQueueState; startTarget: number | null } {
  if (state.queued !== null && state.queued !== state.active) {
    const target = state.queued;
    return {
      nextState: {
        active: target,
        swapping: true,
        queued: null,
      },
      startTarget: target,
    };
  }
  return {
    nextState: {
      active: state.active,
      swapping: false,
      queued: null,
    },
    startTarget: null,
  };
}

export interface WheelAccumulatorState {
  acc: number;
  lastWheelTime: number;
  lastStepTime: number;
}

export function processWheelEvent(
  state: WheelAccumulatorState,
  deltaY: number,
  deltaMode: number,
  viewportHeight: number,
  now: number
): { nextState: WheelAccumulatorState; stepDir: 1 | -1 | 0 } {
  let dy = deltaY;
  if (deltaMode === 1) dy *= 16;
  else if (deltaMode === 2) dy *= viewportHeight;

  let acc = state.acc;
  if (now - state.lastWheelTime > 250) {
    acc = 0;
  } else if (acc !== 0 && dy !== 0 && Math.sign(dy) !== Math.sign(acc)) {
    acc = 0;
  }
  acc += dy;

  if (Math.abs(acc) >= 50 && now - state.lastStepTime >= 140) {
    const stepDir: 1 | -1 = acc > 0 ? 1 : -1;
    return {
      nextState: {
        acc: 0,
        lastWheelTime: now,
        lastStepTime: now,
      },
      stepDir,
    };
  }

  return {
    nextState: {
      acc,
      lastWheelTime: now,
      lastStepTime: state.lastStepTime,
    },
    stepDir: 0,
  };
}

export function fisherYatesShuffle(length: number, rng: () => number = Math.random): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
