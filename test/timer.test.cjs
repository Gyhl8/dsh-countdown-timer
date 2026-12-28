'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8');

class MemoryStorage {
  constructor(entries) { this.map = new Map(entries || []); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

function createClock(start) {
  let now = start;
  let nextId = 1;
  const intervals = new Map();
  const timeouts = new Map();
  function setIntervalFake(fn, ms) {
    const id = nextId++;
    intervals.set(id, { fn, ms, at: now + ms });
    return id;
  }
  function clearIntervalFake(id) { intervals.delete(id); }
  function setTimeoutFake(fn, ms) {
    const id = nextId++;
    timeouts.set(id, { fn, at: now + ms });
    return id;
  }
  function clearTimeoutFake(id) { timeouts.delete(id); }
  function advance(ms) {
    const target = now + ms;
    for (;;) {
      let next = null;
      for (const [id, item] of intervals) {
        if (item.at <= target && (next === null || item.at < next.item.at)) next = { kind: 'interval', id, item };
      }
      for (const [id, item] of timeouts) {
        if (item.at <= target && (next === null || item.at < next.item.at)) next = { kind: 'timeout', id, item };
      }
      if (next === null) break;
      now = next.item.at;
      if (next.kind === 'interval') next.item.at += next.item.ms;
      else timeouts.delete(next.id);
      next.item.fn();
    }
    now = target;
  }
  return {
    now: () => now,
    setInterval: setIntervalFake,
    clearInterval: clearIntervalFake,
    setTimeout: setTimeoutFake,
    clearTimeout: clearTimeoutFake,
    advance,
    pendingIntervals: () => intervals.size,
  };
}

function boot(options) {
  const settings = options || {};
  const clock = settings.clock || createClock(1_795_000_000_000);
  const storage = settings.storage || new MemoryStorage();
  class FakeDate extends Date {}
  FakeDate.now = () => clock.now();
  let registration = null;
  const windowObject = {
    localStorage: storage,
    __ModuleLoader__: { load(record) { registration = record; } },
  };
  const sandbox = {
    window: windowObject,
    Date: FakeDate,
    console,
    setInterval: clock.setInterval,
    clearInterval: clock.clearInterval,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
  };
  vm.createContext(sandbox);
  new vm.Script(source, { filename: 'client.js' }).runInContext(sandbox);
  assert.ok(registration, 'client registers a lazy module');
  assert.equal(registration.id, '@local/dsh-countdown-timer');
  const ReactStub = {
    Fragment: 'Fragment',
    createElement(type, props, ...children) { return { type, props: props || {}, children }; },
    useId() { return ':r:'; },
    useState(initial) { return [typeof initial === 'function' ? initial() : initial, function () {}]; },
  };
  const plugin = registration.factory(function (name) {
    if (name === 'react') return ReactStub;
    throw new Error('unexpected external module ' + name);
  });
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);
  const cleanups = [];
  const contributions = {};
  const dictionary = {};
  const ctx = {
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') cleanups.push(dispose); },
    locale: {
      register(namespace, dictionaries) { dictionary[namespace] = dictionaries; return () => {}; },
      bind() { return (key, params) => key + (params ? ' ' + JSON.stringify(params) : ''); },
    },
    slots: {
      inject(name, factory) { contributions[name] = factory(); },
      register(options, component) { return { options, component }; },
    },
  };
  plugin.apply(ctx);
  const main = contributions.main;
  const overlay = contributions['shell.overlay'];
  const sidebar = contributions['sidebar.panellist'];
  const trailing = contributions['sidebar.panellist.trailing'];
  assert.ok(main && overlay && sidebar && trailing, 'all four contributions are registered');
  const api = main.options.inject();
  webtestAccess(api, clock, storage, dictionary, contributions);
  return {
    clock, storage, api, contributions, dictionary,
    engineSnapshot: () => api.hooks.timer.getSnapshot(),
    dispose() { for (const fn of cleanups.splice(0).reverse()) fn(); },
  };
}

function webtestAccess(api, clock, storage, dictionary, contributions) {
  api.clock = clock;
  api.storage = storage;
  api.dictionary = dictionary;
  api.contributions = contributions;
}

test('defaults to a 25 minute idle timer with sound enabled', () => {
  const app = boot();
  try {
    const state = app.engineSnapshot();
    assert.equal(state.phase, 'idle');
    assert.equal(state.durationMs, 25 * 60 * 1000);
    assert.equal(state.remainingMs, 25 * 60 * 1000);
    assert.equal(state.soundOn, true);
    assert.equal(state.alertPending, false);
    assert.equal(app.clock.pendingIntervals(), 0);
  } finally { app.dispose(); }
});

test('counts down by wall clock and fires exactly once at zero', () => {
  const app = boot();
  try {
    assert.equal(app.api.onStart(3000), undefined);
    let state = app.engineSnapshot();
    assert.equal(state.phase, 'running');
    assert.equal(state.endsAt, app.clock.now() + 3000);
    assert.equal(app.clock.pendingIntervals(), 1);
    app.clock.advance(1000);
    state = app.engineSnapshot();
    assert.equal(state.phase, 'running');
    assert.equal(state.remainingMs, 2000);
    app.clock.advance(1999);
    assert.equal(app.engineSnapshot().phase, 'running');
    assert.ok(app.engineSnapshot().remainingMs > 0 && app.engineSnapshot().remainingMs <= 200, 'the last tick still reports positive remaining time');
    app.clock.advance(1);
    state = app.engineSnapshot();
    assert.equal(state.phase, 'finished');
    assert.equal(state.remainingMs, 0);
    assert.equal(state.alertPending, true);
    assert.equal(state.endsAt, null);
    assert.equal(state.completedAt, app.clock.now());
    assert.equal(app.clock.pendingIntervals(), 0, 'ticker stops at the due time');
    app.clock.advance(60000);
    assert.equal(app.engineSnapshot().completedAt, state.completedAt, 'a finished timer never re-fires');
  } finally { app.dispose(); }
});

test('pause freezes remaining time, resume continues from it, reset restores idle', () => {
  const app = boot();
  try {
    app.api.onStart(10_000);
    app.clock.advance(2500);
    app.api.onPause();
    let state = app.engineSnapshot();
    assert.equal(state.phase, 'paused');
    assert.equal(state.remainingMs, 7500);
    assert.equal(state.endsAt, null);
    assert.equal(app.clock.pendingIntervals(), 0);
    app.clock.advance(30_000);
    assert.equal(app.engineSnapshot().remainingMs, 7500, 'paused timers do not age');
    app.api.onResume();
    state = app.engineSnapshot();
    assert.equal(state.phase, 'running');
    assert.equal(state.endsAt, app.clock.now() + 7500);
    app.clock.advance(7499);
    assert.equal(app.engineSnapshot().phase, 'running');
    app.api.onReset();
    state = app.engineSnapshot();
    assert.equal(state.phase, 'idle');
    assert.equal(state.remainingMs, 10_000);
    assert.equal(state.alertPending, false);
    assert.equal(app.clock.pendingIntervals(), 0);
  } finally { app.dispose(); }
});

test('duration presets and custom fields accept only valid whole-second ranges', () => {
  const app = boot();
  try {
    assert.equal(app.api.onSetDuration(5 * 60 * 1000), undefined);
    assert.equal(app.engineSnapshot().durationMs, 300_000);
    assert.equal(app.engineSnapshot().remainingMs, 300_000);
    assert.equal(app.api.onSetDuration(0), undefined);
    assert.equal(app.api.onSetDuration(999), undefined);
    assert.equal(app.api.onSetDuration(24 * 3600 * 1000), undefined);
    assert.equal(app.api.onSetDuration(1234.5), undefined);
    assert.equal(app.engineSnapshot().durationMs, 300_000, 'invalid durations leave the previous value');
    assert.equal(app.api.onSetDuration(23 * 3600 * 1000 + 59 * 60 * 1000 + 59 * 1000), undefined);
    assert.equal(app.engineSnapshot().durationMs, 86_399_000, '23:59:59 is accepted');
    app.api.onStart(4000);
    app.api.onSetDuration(60_000);
    assert.equal(app.engineSnapshot().durationMs, 4000, 'active timers cannot be edited');
    assert.equal(app.engineSnapshot().phase, 'running');
  } finally { app.dispose(); }
});

test('dismissing an alert keeps the finished state but removes the overlay flag', () => {
  const app = boot();
  try {
    app.api.onStart(1000);
    app.clock.advance(1000);
    assert.equal(app.engineSnapshot().alertPending, true);
    app.api.onReset();
    assert.equal(app.engineSnapshot().phase, 'idle');
  } finally { app.dispose(); }
  const second = boot();
  try {
    second.api.onStart(1000);
    second.clock.advance(1000);
    const overlay = second.contributions['shell.overlay'].options.inject();
    let focused = 0;
    let focusOptions = null;
    second.api.primaryButton.current = { focus(options) { focused++; focusOptions = options; } };
    overlay.acknowledge();
    assert.equal(second.engineSnapshot().phase, 'finished');
    assert.equal(second.engineSnapshot().alertPending, false);
    assert.equal(focused, 0, 'focus restoration is scheduled after the overlay unmounts');
    second.clock.advance(0);
    assert.equal(focused, 1, 'focus returns to the primary restart control');
    assert.equal(focusOptions.preventScroll, true);
    overlay.acknowledge();
    assert.equal(focused, 1, 'a repeated acknowledgement is a no-op');
  } finally { second.dispose(); }
});

test('sound preference is persisted and switching it off silences future alarms', () => {
  const app = boot();
  try {
    app.api.onToggleSound(false);
    assert.equal(app.engineSnapshot().soundOn, false);
    const saved = JSON.parse(app.storage.getItem('dsh-countdown-timer:v1'));
    assert.equal(saved.soundOn, false);
    app.api.onStart(1000);
    app.clock.advance(1000);
    assert.equal(app.engineSnapshot().phase, 'finished');
    assert.equal(app.engineSnapshot().alertPending, true, 'the visual reminder still appears when muted');
  } finally { app.dispose(); }
});

test('a running timer survives a reload and keeps its original due time', () => {
  const storage = new MemoryStorage();
  const first = boot({ storage });
  first.api.onStart(5000);
  const endsAt = first.engineSnapshot().endsAt;
  first.dispose();
  const second = boot({ storage, clock: createClock(endsAt - 3000) });
  try {
    let state = second.engineSnapshot();
    assert.equal(state.phase, 'running');
    assert.equal(state.endsAt, endsAt);
    assert.equal(state.remainingMs, 3000);
    second.clock.advance(3000);
    state = second.engineSnapshot();
    assert.equal(state.phase, 'finished');
    assert.equal(state.alertPending, true);
  } finally { second.dispose(); }
});

test('a timer that expired while the page was closed is reported on reload', () => {
  const storage = new MemoryStorage();
  const first = boot({ storage });
  first.api.onStart(3000);
  const endedAt = first.engineSnapshot().endsAt;
  first.dispose();
  const second = boot({ storage, clock: createClock(endedAt + 60_000) });
  try {
    const state = second.engineSnapshot();
    assert.equal(state.phase, 'finished');
    assert.equal(state.remainingMs, 0);
    assert.equal(state.alertPending, true);
    assert.equal(state.completedAt, endedAt);
  } finally { second.dispose(); }
});

test('paused remaining time survives a reload', () => {
  const storage = new MemoryStorage();
  const first = boot({ storage });
  first.api.onStart(9000);
  first.clock.advance(2000);
  first.api.onPause();
  first.dispose();
  const second = boot({ storage, clock: createClock(first.clock.now() + 50_000) });
  try {
    assert.equal(second.engineSnapshot().phase, 'paused');
    assert.equal(second.engineSnapshot().remainingMs, 7000);
    second.api.onResume();
    assert.equal(second.clock.pendingIntervals(), 1);
  } finally { second.dispose(); }
});

test('corrupt or out-of-range persisted data falls back to defaults', () => {
  for (const bad of ['not json', '{}', JSON.stringify({ version: 1, durationMs: 1, phase: 'running', endsAt: 1 }), JSON.stringify({ version: 1, durationMs: 100000, phase: 'bogus' })]) {
    const storage = new MemoryStorage([['dsh-countdown-timer:v1', bad]]);
    const app = boot({ storage });
    try {
      const state = app.engineSnapshot();
      if (bad.includes('100000')) assert.equal(state.phase, 'idle');
      assert.ok(state.phase === 'idle' || state.phase === 'finished');
    } finally { app.dispose(); }
  }
});

function translator(app, locale) {
  const dictionary = app.dictionary.timer[locale || 'zh'];
  return function (key, params) {
    let text = dictionary[key];
    if (text === undefined) return key;
    if (params) text = text.replace(/\{(\w+)\}/g, function (_, name) { return String(params[name]); });
    return text;
  };
}

function findAll(node, predicate, out) {
  const results = out || [];
  if (node && typeof node === 'object') {
    if (predicate(node)) results.push(node);
    for (const child of node.children || []) findAll(child, predicate, results);
  }
  return results;
}

function collectText(node) {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object') return '';
  return (node.children || []).map(collectText).join('');
}

test('the final reminder keeps its button outside the assertive live region', () => {
  const app = boot();
  try {
    app.api.onStart(3000);
    app.clock.advance(3000);
    let acknowledged = 0;
    const tree = app.contributions['shell.overlay'].component({
      t: translator(app), useTimer(select) { return select(app.engineSnapshot()); }, acknowledge() { acknowledged++; },
    });
    const alerts = findAll(tree, node => node.props && node.props.role === 'alert');
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].props['aria-live'], 'assertive');
    assert.equal(alerts[0].props['aria-atomic'], 'true');
    const alertText = collectText(alerts[0]);
    assert.match(alertText, /时间到！/);
    assert.match(alertText, /00:03 的倒计时已结束，休息一下吧。/);
    assert.equal(findAll(alerts[0], node => node.type === 'button').length, 0, 'the live region contains only the message');
    const buttons = findAll(tree, node => node.type === 'button');
    assert.equal(buttons.length, 1);
    assert.equal(collectText(buttons[0]), '知道了');
    assert.equal(buttons[0].props.autoFocus, undefined, 'the reminder does not steal keyboard focus');
    buttons[0].props.onClick();
    assert.equal(acknowledged, 1);
  } finally { app.dispose(); }
});

test('the timer page exposes phase, polite status, and its primary control ref', () => {
  const app = boot();
  try {
    app.api.onStart(3000);
    app.clock.advance(1000);
    app.api.onPause();
    const render = () => app.contributions.main.component({
      ...app.api, t: translator(app), useTimer(select) { return select(app.engineSnapshot()); },
    });
    const tree = render();
    const dial = findAll(tree, node => node.props && node.props.role === 'timer')[0];
    assert.ok(dial);
    assert.equal(dial.props['aria-label'], '已暂停 · 倒计时 00:02');
    const status = findAll(tree, node => node.props && node.props.role === 'status')[0];
    assert.ok(status);
    assert.equal(status.props['aria-live'], 'polite');
    assert.equal(collectText(status), '已暂停');
    const primary = findAll(tree, node => node.type === 'button' && node.props.ref)[0];
    assert.ok(primary);
    assert.equal(primary.props.ref, app.api.primaryButton);
    assert.match(primary.props.className, /dsh-timer-btn-primary/);
    assert.equal(collectText(primary), '继续');
    app.api.onResume();
    assert.equal(collectText(findAll(render(), node => node.props && node.props.role === 'status')[0]), '计时中');
    app.clock.advance(2000);
    const finished = render();
    assert.equal(collectText(findAll(finished, node => node.props && node.props.role === 'status')[0]), '', 'the finished reminder is announced by the assertive alert instead');
    assert.equal(findAll(finished, node => node.props && node.props.role === 'timer')[0].props['aria-label'], '时间到 · 倒计时 00:00');
    assert.equal(findAll(finished, node => node.type === 'button' && node.props.ref)[0].props.ref, app.api.primaryButton);
  } finally { app.dispose(); }
});

test('the client never asks for notification permission by itself', () => {
  assert.equal(source.includes('Notification.requestPermission'), false);
});

test('the client dictionary includes every key used by the timer and alert', () => {
  const app = boot();
  try {
    const dictionaries = app.dictionary.timer;
    assert.deepEqual(Object.keys(dictionaries).sort(), ['en', 'zh']);
    for (const locale of ['zh', 'en']) {
      for (const key of ['page.title', 'page.subtitle', 'sound.label', 'status.idle', 'status.running', 'status.paused', 'status.finished', 'caption.idle', 'caption.running', 'caption.paused', 'caption.finished', 'dial.label', 'action.start', 'action.pause', 'action.resume', 'action.restart', 'action.reset', 'setup.title', 'setup.locked', 'setup.unlocked', 'error.zero', 'error.range', 'alert.title', 'alert.body', 'alert.dismiss', 'sidebar.done']) {
        assert.equal(typeof dictionaries[locale][key], 'string', locale + ' ' + key);
      }
      for (const minutes of [1, 5, 15, 25, 45, 60]) assert.equal(typeof dictionaries[locale]['preset.' + minutes], 'string');
    }
  } finally { app.dispose(); }
});

test('the bundle manifest targets DSH 0.4 while keeping both plugin entry points', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(manifest.name, '@local/dsh-countdown-timer');
  assert.equal(manifest.version, '1.1.0');
  assert.equal(manifest.engines.dsh, '^0.4.0-rc.1');
  assert.equal(manifest.exports['.'], './index.js');
  assert.equal(manifest.exports['./client'], './client.js');
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(manifest.dsh.client.platform, 'web');
});

test('the reminder uses the DSH 0.4 frame-scoped overlay inset', () => {
  assert.match(source, /\.dsh-timer-alert-layer \{\\n  position: absolute;\\n  top: max\(24px, var\(--dsh-frame-overlay-top, 24px\)\);/);
  assert.match(source, /\.dsh-timer-alert-layer \{ top: max\(16px, var\(--dsh-frame-overlay-top, 16px\)\); \}/);
  assert.doesNotMatch(source, /\.dsh-timer-alert-layer \{\\n  position: fixed;/);
});
