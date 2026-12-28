
window.__ModuleLoader__.load({
  id: '@local/dsh-countdown-timer',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useId, useState } = React;

    const NS = 'timer';
    const PANEL_ID = 'countdown-timer';
    const STORAGE_KEY = 'dsh-countdown-timer:v1';
    const VERSION = 1;
    const TICK_MS = 200;
    const SECOND_MS = 1000;
    const MINUTE_MS = 60 * SECOND_MS;
    const HOUR_MS = 60 * MINUTE_MS;
    const MAX_DURATION_MS = 23 * HOUR_MS + 59 * MINUTE_MS + 59 * SECOND_MS;
    const MIN_DURATION_MS = SECOND_MS;
    const DEFAULT_DURATION_MS = 25 * MINUTE_MS;
    const PRESET_MINUTES = [1, 5, 15, 25, 45, 60];
    const DIAL_VIEW = 300;
    const DIAL_CENTER = 150;
    const DIAL_RADIUS = 130;
    const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

    const zh = {
      'page.title': '倒计时提醒',
      'page.subtitle': '设好时长，到点用铃声和提醒卡片通知你。',
      'sound.label': '提示音',
      'status.idle': '准备开始',
      'status.running': '计时中',
      'status.paused': '已暂停',
      'status.finished': '时间到',
      'caption.idle': '选择时长，然后开始计时',
      'caption.running': '预计 {time} 结束',
      'caption.paused': '剩余时间已保留',
      'caption.finished': '本次计时已结束',
      'dial.label': '倒计时 {time}',
      'action.start': '开始计时',
      'action.pause': '暂停',
      'action.resume': '继续',
      'action.restart': '再来一次',
      'action.reset': '重置',
      'setup.title': '设置时长',
      'setup.locked': '计时进行中，暂停或重置后可修改',
      'setup.unlocked': '可选择常用时长，或自定义时、分、秒',
      'preset.1': '1 分钟',
      'preset.5': '5 分钟',
      'preset.15': '15 分钟',
      'preset.25': '25 分钟',
      'preset.45': '45 分钟',
      'preset.60': '1 小时',
      'unit.hours': '小时',
      'unit.minutes': '分钟',
      'unit.seconds': '秒',
      'error.zero': '时长至少为 1 秒',
      'error.range': '小时需在 0–23 之间，分和秒需在 0–59 之间',
      'alert.title': '时间到！',
      'alert.body': '{clock} 的倒计时已结束，休息一下吧。',
      'alert.dismiss': '知道了',
      'sidebar.done': '到点',
    };
    const en = {
      'page.title': 'Countdown timer',
      'page.subtitle': 'Set a duration and get a chime plus a reminder card when time is up.',
      'sound.label': 'Alert sound',
      'status.idle': 'Ready',
      'status.running': 'Counting down',
      'status.paused': 'Paused',
      'status.finished': 'Time is up',
      'caption.idle': 'Pick a duration, then start the timer',
      'caption.running': 'Ends around {time}',
      'caption.paused': 'Time remaining is saved',
      'caption.finished': 'This countdown has finished',
      'dial.label': 'Countdown {time}',
      'action.start': 'Start',
      'action.pause': 'Pause',
      'action.resume': 'Resume',
      'action.restart': 'Start again',
      'action.reset': 'Reset',
      'setup.title': 'Duration',
      'setup.locked': 'Timer is running. Pause or reset to change it.',
      'setup.unlocked': 'Choose a preset, or set hours, minutes, and seconds.',
      'preset.1': '1 min',
      'preset.5': '5 min',
      'preset.15': '15 min',
      'preset.25': '25 min',
      'preset.45': '45 min',
      'preset.60': '1 hour',
      'unit.hours': 'Hours',
      'unit.minutes': 'Minutes',
      'unit.seconds': 'Seconds',
      'error.zero': 'Set a duration of at least 1 second.',
      'error.range': 'Hours must be 0–23; minutes and seconds must be 0–59.',
      'alert.title': 'Time is up!',
      'alert.body': 'Your {clock} countdown has finished. Take a break.',
      'alert.dismiss': 'Got it',
      'sidebar.done': 'Done',
    };

    const MAIN_CSS = "\n.dsh-timer-page {\n  position: relative;\n  display: flex;\n  width: 100%;\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n  overflow: hidden;\n  box-sizing: border-box;\n  background: var(--dsw-alias-bg-base);\n  color: var(--dsw-alias-label-primary);\n  font-family: var(--dsw-font-family);\n  font-size: 14px;\n  line-height: 1.6;\n}\n.dsh-timer-page *, .dsh-timer-page *::before, .dsh-timer-page *::after { box-sizing: border-box; }\n.dsh-timer-scroll {\n  flex: 1;\n  min-height: 0;\n  overflow-y: auto;\n  overflow-x: hidden;\n  background: radial-gradient(ellipse 620px 360px at 50% -100px, color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, transparent), transparent 72%);\n  scrollbar-gutter: stable;\n}\n.dsh-timer-content {\n  display: flex;\n  flex-direction: column;\n  width: 100%;\n  max-width: calc(600px + 2 * clamp(20px, 4vw, 48px));\n  min-height: 100%;\n  margin: 0 auto;\n  padding: 28px clamp(20px, 4vw, 48px) 48px;\n}\n.dsh-timer-heading {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 12px 16px;\n  margin-bottom: 24px;\n}\n.dsh-timer-heading-copy { min-width: 0; flex: 1 1 260px; }\n.dsh-timer-title {\n  margin: 0;\n  color: var(--dsw-alias-label-primary);\n  font-size: 20px;\n  line-height: 28px;\n  font-weight: 500;\n  letter-spacing: 0;\n}\n.dsh-timer-subtitle {\n  margin: 4px 0 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 13px;\n  line-height: 20px;\n}\n.dsh-timer-sound {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  height: 36px;\n  padding: 0 6px 0 12px;\n  border: 0.5px solid var(--dsw-alias-border-l3);\n  border-radius: 999px;\n  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 76%, transparent);\n  color: var(--dsw-alias-label-secondary);\n  font-size: 13px;\n  line-height: 20px;\n}\n.dsh-timer-sound-icon { display: inline-flex; flex: none; color: var(--dsw-alias-label-tertiary); transition: opacity 0.16s ease; }\n.dsh-timer-sound[data-on='false'] .dsh-timer-sound-icon { opacity: 0.55; }\n.dsh-timer-switch {\n  position: relative;\n  flex: 0 0 auto;\n  width: 36px;\n  height: 20px;\n  box-sizing: border-box;\n  padding: 2px;\n  border: 0;\n  border-radius: 999px;\n  background: var(--dsw-alias-border-l3);\n  cursor: pointer;\n  transition: background-color 0.16s ease;\n}\n.dsh-timer-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }\n.dsh-timer-switch:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }\n.dsh-timer-switch-thumb {\n  display: block;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: var(--dsw-alias-label-primary-foreground);\n  transition: transform 0.14s ease;\n}\n.dsh-timer-switch[aria-checked='false'] .dsh-timer-switch-thumb { background: var(--dsw-alias-switch-thumb); }\n.dsh-timer-switch[aria-checked='true'] .dsh-timer-switch-thumb { transform: translateX(16px); }\n\n.dsh-timer-card {\n  --dsh-timer-accent: var(--dsw-alias-state-business-primary);\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 100%;\n  padding: 32px 24px 30px;\n  overflow: hidden;\n  border: 0.5px solid var(--dsw-alias-border-l3);\n  border-radius: var(--dsw-radius-panel);\n  background:\n    radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--dsh-timer-accent) 9%, transparent), transparent 58%),\n    var(--dsw-alias-bg-layer-1);\n  transition: border-color 0.25s ease;\n}\n.dsh-timer-card[data-phase='paused'] { --dsh-timer-accent: var(--dsw-alias-state-warn-primary); }\n.dsh-timer-card[data-phase='finished'] { --dsh-timer-accent: var(--dsw-alias-state-error-primary); }\n.dsh-timer-dial {\n  position: relative;\n  display: grid;\n  place-items: center;\n  width: min(280px, 72vw);\n  aspect-ratio: 1;\n}\n.dsh-timer-ring { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }\n.dsh-timer-ring-track { fill: none; stroke: color-mix(in srgb, var(--dsw-alias-label-tertiary) 26%, transparent); }\n.dsh-timer-ring-progress {\n  fill: none;\n  stroke: var(--dsh-timer-accent);\n  stroke-linecap: round;\n  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--dsh-timer-accent) 42%, transparent));\n  transition: stroke-dashoffset 0.22s linear, stroke 0.25s ease;\n}\n.dsh-timer-card[data-phase='finished'] .dsh-timer-ring-track { stroke: color-mix(in srgb, var(--dsh-timer-accent) 38%, transparent); animation: dsh-timer-ring-pulse 1.15s ease-in-out infinite alternate; }\n.dsh-timer-dial-center {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  width: 78%;\n  text-align: center;\n  pointer-events: none;\n}\n.dsh-timer-status {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  height: 24px;\n  padding: 0 10px;\n  border-radius: 999px;\n  background: color-mix(in srgb, var(--dsh-timer-accent) 11%, transparent);\n  color: var(--dsh-timer-accent);\n  font-size: 12px;\n  line-height: 18px;\n  font-weight: 500;\n  letter-spacing: 0.02em;\n  white-space: nowrap;\n  transition: color 0.25s ease, background-color 0.25s ease;\n}\n.dsh-timer-status-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: currentColor; }\n.dsh-timer-card[data-phase='running'] .dsh-timer-status-dot { animation: dsh-timer-pulse 1.6s ease-in-out infinite; }\n.dsh-timer-card[data-phase='finished'] .dsh-timer-status-dot { animation: dsh-timer-pulse 1s ease-in-out infinite alternate; }\n.dsh-timer-digits {\n  margin-top: 10px;\n  color: var(--dsw-alias-label-primary);\n  font-size: clamp(50px, 9vw, 64px);\n  line-height: 1.05;\n  font-weight: 500;\n  letter-spacing: -0.035em;\n  font-variant-numeric: tabular-nums;\n  font-feature-settings: 'tnum' 1;\n  white-space: nowrap;\n  transition: color 0.25s ease;\n}\n.dsh-timer-digits-long { font-size: clamp(38px, 7.2vw, 52px); letter-spacing: -0.04em; }\n.dsh-timer-card[data-phase='finished'] .dsh-timer-digits { color: var(--dsw-alias-state-error-primary); }\n.dsh-timer-caption {\n  min-height: 18px;\n  margin-top: 8px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n  line-height: 18px;\n  white-space: nowrap;\n}\n.dsh-timer-actions { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 26px; }\n.dsh-timer-btn {\n  appearance: none;\n  -webkit-appearance: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  height: 44px;\n  padding: 0 24px;\n  border: none;\n  border-radius: var(--dsw-radius-md);\n  font: inherit;\n  font-size: 15px;\n  line-height: 22px;\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 0.16s ease, opacity 0.16s ease, transform 0.08s ease;\n  -webkit-tap-highlight-color: transparent;\n}\n.dsh-timer-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }\n.dsh-timer-btn:active:not(:disabled) { transform: scale(0.98); }\n.dsh-timer-btn:disabled { cursor: not-allowed; opacity: 0.4; }\n.dsh-timer-btn-primary { min-width: 152px; background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }\n.dsh-timer-btn-ghost { padding: 0 20px; background: transparent; color: var(--dsw-alias-label-primary); box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l4); }\n.dsh-timer-btn svg { flex: none; }\n@media (hover: hover) {\n  .dsh-timer-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }\n  .dsh-timer-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }\n}\n\n.dsh-timer-setup {\n  width: 100%;\n  margin-top: 20px;\n  padding: 22px 24px 24px;\n  border: 0.5px solid var(--dsw-alias-border-l3);\n  border-radius: var(--dsw-radius-lg);\n  background: var(--dsw-alias-bg-layer-2);\n}\n.dsh-timer-setup-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; margin-bottom: 14px; }\n.dsh-timer-setup-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 22px; font-weight: 500; }\n.dsh-timer-setup-note { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }\n.dsh-timer-presets { display: flex; flex-wrap: wrap; gap: 8px; }\n.dsh-timer-preset {\n  appearance: none;\n  -webkit-appearance: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  height: 36px;\n  padding: 0 14px;\n  border: 0.5px solid transparent;\n  border-radius: var(--dsw-radius-md);\n  background: transparent;\n  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l3);\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;\n}\n.dsh-timer-preset:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }\n.dsh-timer-preset[aria-pressed='true'] {\n  border-color: var(--dsw-alias-state-business-primary);\n  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent);\n  box-shadow: none;\n  color: var(--dsw-alias-state-business-primary);\n}\n.dsh-timer-preset:disabled { cursor: not-allowed; opacity: 0.42; }\n.dsh-timer-preset:disabled[aria-pressed='true'] { opacity: 0.7; }\n@media (hover: hover) {\n  .dsh-timer-preset:hover:not(:disabled):not([aria-pressed='true']) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }\n}\n.dsh-timer-custom {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  gap: 10px 16px;\n  margin-top: 16px;\n  padding-top: 16px;\n  border-top: 0.5px solid var(--dsw-alias-border-l3);\n}\n.dsh-timer-units { display: flex; align-items: flex-start; gap: 6px; }\n.dsh-timer-unit { display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 0; }\n.dsh-timer-unit-input {\n  width: 64px;\n  height: 44px;\n  box-sizing: border-box;\n  padding: 0 4px;\n  border: 0.5px solid var(--dsw-alias-border-l4);\n  border-radius: var(--dsw-radius-md);\n  outline: none;\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  font-size: 22px;\n  line-height: 28px;\n  font-weight: 500;\n  font-variant-numeric: tabular-nums;\n  text-align: center;\n  transition: border-color 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;\n}\n.dsh-timer-unit-input:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent); }\n.dsh-timer-unit-input[aria-invalid='true'] { border-color: var(--dsw-alias-state-error-primary); }\n.dsh-timer-unit-input:disabled { cursor: not-allowed; opacity: 0.5; }\n.dsh-timer-unit-label { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; cursor: pointer; user-select: none; }\n.dsh-timer-units[data-disabled='true'] .dsh-timer-unit-label { cursor: not-allowed; opacity: 0.55; }\n.dsh-timer-sep { display: flex; align-items: center; height: 44px; color: var(--dsw-alias-label-tertiary); font-size: 20px; line-height: 44px; font-weight: 500; user-select: none; }\n.dsh-timer-error { flex: 1 1 180px; align-self: center; margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }\n\n.dsh-timer-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; } @keyframes dsh-timer-pulse {\n  0% { opacity: 0.35; transform: scale(0.82); }\n  50% { opacity: 1; transform: scale(1.08); }\n  100% { opacity: 0.35; transform: scale(0.82); }\n}\n@keyframes dsh-timer-ring-pulse {\n  from { opacity: 1; }\n  to { opacity: 0.55; }\n}\n@media (max-width: 560px) {\n  .dsh-timer-content { padding: 20px 16px 32px; }\n  .dsh-timer-heading { margin-bottom: 18px; }\n  .dsh-timer-card { padding: 24px 16px 24px; border-radius: var(--dsw-radius-xl); }\n  .dsh-timer-actions { gap: 10px; margin-top: 22px; }\n  .dsh-timer-btn { height: 42px; }\n  .dsh-timer-setup { padding: 18px 16px 20px; }\n  .dsh-timer-preset { height: 34px; padding: 0 12px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dsh-timer-ring-progress { transition: none; }\n  .dsh-timer-card[data-phase='running'] .dsh-timer-status-dot,\n  .dsh-timer-card[data-phase='finished'] .dsh-timer-status-dot,\n  .dsh-timer-card[data-phase='finished'] .dsh-timer-ring-track { animation: none; }\n  .dsh-timer-btn:active:not(:disabled) { transform: none; }\n}\n";
    const ALERT_CSS = "\n.dsh-timer-alert-layer {\n  position: absolute;\n  top: max(24px, var(--dsh-frame-overlay-top, 24px));\n  left: 50%;\n  z-index: 1200;\n  width: min(460px, calc(100vw - 32px));\n  transform: translateX(-50%);\n  pointer-events: auto;\n  font-family: var(--dsw-font-family);\n}\n.dsh-timer-alert-layer * { box-sizing: border-box; }\n.dsh-timer-alert {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 14px 16px;\n  border-radius: var(--dsw-radius-xl);\n  background: var(--dsw-alias-toast-bg);\n  color: var(--dsw-alias-toast-label);\n  box-shadow: 0 18px 48px var(--dsw-alias-bg-mask-1), 0 0 0 0.5px color-mix(in srgb, var(--dsw-alias-state-warn-secondary) 45%, transparent);\n  animation: dsh-timer-alert-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;\n}\n.dsh-timer-alert-icon {\n  flex: none;\n  display: grid;\n  place-items: center;\n  width: 44px;\n  height: 44px;\n  border-radius: 50%;\n  background: color-mix(in srgb, var(--dsw-alias-state-warn-secondary) 16%, transparent);\n  color: var(--dsw-alias-state-warn-secondary);\n  transform-origin: 50% 12%;\n  animation: dsh-timer-bell 1.05s ease-in-out 0.3s 6;\n}\n.dsh-timer-alert-copy { flex: 1; min-width: 0; }\n.dsh-timer-alert-title { margin: 0; color: var(--dsw-alias-toast-label); font-size: 16px; line-height: 22px; font-weight: 600; }\n.dsh-timer-alert-body { margin: 2px 0 0; color: var(--dsw-alias-toast-label); opacity: 0.82; font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }\n.dsh-timer-alert-action {\n  flex: none;\n  appearance: none;\n  -webkit-appearance: none;\n  height: 36px;\n  padding: 0 16px;\n  border: none;\n  border-radius: var(--dsw-radius-md);\n  background: var(--dsw-alias-toast-label);\n  color: var(--dsw-alias-toast-bg);\n  font: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 600;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: opacity 0.15s ease, transform 0.08s ease;\n}\n@media (hover: hover) { .dsh-timer-alert-action:hover { opacity: 0.88; } }\n.dsh-timer-alert-action:active { transform: scale(0.98); }\n.dsh-timer-alert-action:focus-visible { outline: 2px solid var(--dsw-alias-toast-action); outline-offset: 2px; }\n@keyframes dsh-timer-alert-in {\n  from { opacity: 0; transform: translateY(-10px) scale(0.97); }\n  to { opacity: 1; transform: translateY(0) scale(1); }\n}\n@keyframes dsh-timer-bell {\n  0%, 100% { transform: rotate(0deg); }\n  15% { transform: rotate(14deg); }\n  30% { transform: rotate(-12deg); }\n  45% { transform: rotate(8deg); }\n  60% { transform: rotate(-5deg); }\n  75% { transform: rotate(3deg); }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dsh-timer-alert { animation: none; }\n  .dsh-timer-alert-icon { animation: none; }\n  .dsh-timer-alert-action:active { transform: none; }\n}\n@media (max-width: 380px) {\n  .dsh-timer-alert-layer { top: max(16px, var(--dsh-frame-overlay-top, 16px)); }\n  .dsh-timer-alert { padding: 12px 12px; gap: 10px; }\n}\n";

    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    function formatClock(ms) {
      const totalSeconds = Math.max(0, Math.ceil(ms / SECOND_MS));
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      if (hours > 0) return pad2(hours) + ':' + pad2(minutes) + ':' + pad2(seconds);
      return pad2(minutes) + ':' + pad2(seconds);
    }

    function formatEndTime(timestamp) {
      const date = new Date(timestamp);
      return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
    }

    function splitDuration(ms) {
      const totalSeconds = Math.max(0, Math.round(ms / SECOND_MS));
      return {
        h: pad2(Math.floor(totalSeconds / 3600)),
        m: pad2(Math.floor((totalSeconds % 3600) / 60)),
        s: pad2(totalSeconds % 60),
      };
    }

    function parseDraft(draft) {
      const fields = [draft.h, draft.m, draft.s];
      if (!fields.every(function (value) { return /^\d{0,2}$/.test(value); })) return { valid: false, reason: 'range' };
      const hours = draft.h === '' ? 0 : Number(draft.h);
      const minutes = draft.m === '' ? 0 : Number(draft.m);
      const seconds = draft.s === '' ? 0 : Number(draft.s);
      if (hours > 23 || minutes > 59 || seconds > 59) return { valid: false, reason: 'range' };
      const ms = hours * HOUR_MS + minutes * MINUTE_MS + seconds * SECOND_MS;
      if (ms < MIN_DURATION_MS) return { valid: false, reason: 'zero' };
      return { valid: true, ms: ms };
    }

    function isValidDuration(ms) {
      return Number.isInteger(ms) && ms >= MIN_DURATION_MS && ms <= MAX_DURATION_MS;
    }

    function defaultState() {
      return {
        phase: 'idle',
        durationMs: DEFAULT_DURATION_MS,
        remainingMs: DEFAULT_DURATION_MS,
        endsAt: null,
        soundOn: true,
        alertPending: false,
        completedAt: null,
      };
    }

    function normalizeSaved(raw, now) {
      if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return null;
      if (!Number.isFinite(raw.durationMs)) return null;
      const durationMs = Math.round(raw.durationMs);
      if (!isValidDuration(durationMs)) return null;
      const soundOn = raw.soundOn !== false;
      const idle = { phase: 'idle', durationMs: durationMs, remainingMs: durationMs, endsAt: null, soundOn: soundOn, alertPending: false, completedAt: null };
      let remainingMs = Number.isFinite(raw.remainingMs) ? Math.round(raw.remainingMs) : durationMs;
      remainingMs = Math.max(0, Math.min(durationMs, remainingMs));
      if (raw.phase === 'running') {
        if (!Number.isFinite(raw.endsAt)) return idle;
        const latestEnd = now + durationMs;
        if (raw.endsAt <= now) {
          return { phase: 'finished', durationMs: durationMs, remainingMs: 0, endsAt: null, soundOn: soundOn, alertPending: true, completedAt: raw.endsAt };
        }
        return { phase: 'running', durationMs: durationMs, remainingMs: durationMs, endsAt: Math.min(raw.endsAt, latestEnd), soundOn: soundOn, alertPending: false, completedAt: null };
      }
      if (raw.phase === 'paused') {
        if (remainingMs < SECOND_MS) {
          return { phase: 'finished', durationMs: durationMs, remainingMs: 0, endsAt: null, soundOn: soundOn, alertPending: true, completedAt: now };
        }
        return { phase: 'paused', durationMs: durationMs, remainingMs: remainingMs, endsAt: null, soundOn: soundOn, alertPending: false, completedAt: null };
      }
      if (raw.phase === 'finished') {
        return {
          phase: 'finished', durationMs: durationMs, remainingMs: 0, endsAt: null, soundOn: soundOn,
          alertPending: raw.alertPending === true,
          completedAt: Number.isFinite(raw.completedAt) ? raw.completedAt : now,
        };
      }
      return idle;
    }

    function createTimerEngine(options) {
      const settings = options || {};
      const clock = typeof settings.now === 'function' ? settings.now : Date.now;
      const storage = settings.storage || null;
      const schedule = typeof settings.setInterval === 'function' ? settings.setInterval : setInterval;
      const cancel = typeof settings.clearInterval === 'function' ? settings.clearInterval : clearInterval;
      const onAlarm = typeof settings.onAlarm === 'function' ? settings.onAlarm : null;
      const listeners = new Set();
      let ticker = null;
      let snapshot = null;
      let state = null;

      function readSaved() {
        if (!storage) return null;
        try {
          const raw = storage.getItem(STORAGE_KEY);
          return raw ? JSON.parse(raw) : null;
        } catch (error) {
          return null;
        }
      }

      function persist() {
        if (!storage) return;
        try {
          storage.setItem(STORAGE_KEY, JSON.stringify({
            version: VERSION,
            phase: state.phase,
            durationMs: state.durationMs,
            remainingMs: state.remainingMs,
            endsAt: state.endsAt,
            soundOn: state.soundOn,
            alertPending: state.alertPending,
            completedAt: state.completedAt,
          }));
        } catch (error) {}
      }

      function publish() {
        const remainingMs = state.phase === 'running' ? Math.max(0, state.endsAt - clock()) : state.remainingMs;
        snapshot = Object.freeze({
          phase: state.phase,
          durationMs: state.durationMs,
          remainingMs: remainingMs,
          endsAt: state.endsAt,
          soundOn: state.soundOn,
          alertPending: state.alertPending,
          completedAt: state.completedAt,
        });
        for (const listener of Array.from(listeners)) listener(snapshot);
      }

      function stopTicker() {
        if (ticker !== null) {
          cancel(ticker);
          ticker = null;
        }
      }

      function startTicker() {
        if (ticker === null) ticker = schedule(tick, TICK_MS);
      }

      function finish() {
        const completedAt = state.endsAt !== null ? state.endsAt : clock();
        state = { ...state, phase: 'finished', remainingMs: 0, endsAt: null, alertPending: true, completedAt: completedAt };
        stopTicker();
        persist();
        publish();
        if (state.soundOn && onAlarm) {
          try { onAlarm({ durationMs: state.durationMs, completedAt: completedAt }); } catch (error) {}
        }
      }

      function tick() {
        if (state.phase !== 'running') {
          stopTicker();
          return;
        }
        if (clock() >= state.endsAt) finish();
        else publish();
      }

      function start(ms) {
        if (state.phase === 'running' || state.phase === 'paused') return false;
        const durationMs = ms === undefined ? state.durationMs : ms;
        if (!isValidDuration(durationMs)) return false;
        state = {
          ...state, phase: 'running', durationMs: durationMs, remainingMs: durationMs,
          endsAt: clock() + durationMs, alertPending: false, completedAt: null,
        };
        persist();
        publish();
        startTicker();
        return true;
      }

      function pause() {
        if (state.phase !== 'running') return false;
        const remainingMs = Math.max(0, state.endsAt - clock());
        if (remainingMs === 0) {
          finish();
          return true;
        }
        stopTicker();
        state = { ...state, phase: 'paused', remainingMs: remainingMs, endsAt: null };
        persist();
        publish();
        return true;
      }

      function resume() {
        if (state.phase !== 'paused') return false;
        if (state.remainingMs <= 0) {
          finish();
          return true;
        }
        state = { ...state, phase: 'running', endsAt: clock() + state.remainingMs };
        persist();
        publish();
        startTicker();
        return true;
      }

      function reset() {
        stopTicker();
        state = {
          ...state, phase: 'idle', remainingMs: state.durationMs,
          endsAt: null, alertPending: false, completedAt: null,
        };
        persist();
        publish();
        return true;
      }

      function setDuration(ms) {
        if (state.phase === 'running' || state.phase === 'paused') return false;
        if (!isValidDuration(ms)) return false;
        state = {
          ...state, phase: 'idle', durationMs: ms, remainingMs: ms,
          endsAt: null, alertPending: false, completedAt: null,
        };
        persist();
        publish();
        return true;
      }

      function dismissAlert() {
        if (!state.alertPending) return false;
        state = { ...state, alertPending: false };
        persist();
        publish();
        return true;
      }

      function setSoundEnabled(enabled) {
        const next = Boolean(enabled);
        if (state.soundOn === next) return state.soundOn;
        state = { ...state, soundOn: next };
        persist();
        publish();
        return state.soundOn;
      }

      function subscribe(listener) {
        listeners.add(listener);
        return function () { listeners.delete(listener); };
      }

      function dispose() {
        stopTicker();
        listeners.clear();
      }

      const saved = normalizeSaved(readSaved(), clock());
      state = saved || defaultState();
      if (state.phase === 'running') {
        if (state.endsAt <= clock()) finish();
        else {
          publish();
          startTicker();
        }
      } else {
        publish();
      }

      return {
        getSnapshot: function () { return snapshot; },
        subscribe: subscribe,
        start: start,
        pause: pause,
        resume: resume,
        reset: reset,
        setDuration: setDuration,
        dismissAlert: dismissAlert,
        setSoundEnabled: setSoundEnabled,
        dispose: dispose,
      };
    }

    function createNotifier(t) {
      let audio = null;
      let active = new Set();
      let cyclesLeft = 0;
      let cycleTimer = null;
      const MAX_CYCLES = 6;
      const CYCLE_DELAY = 2400;

      function getAudio() {
        if (audio && audio.state !== 'closed') return audio;
        const AudioCtor = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
        if (!AudioCtor) return null;
        try { audio = new AudioCtor(); } catch (error) { audio = null; }
        return audio;
      }

      function primeAudio() {
        const context = getAudio();
        if (!context) return;
        try {
          if (context.state === 'suspended') {
            const resumed = context.resume();
            if (resumed && typeof resumed.catch === 'function') resumed.catch(function () {});
          }
        } catch (error) {}
      }

      function stopChime() {
        cyclesLeft = 0;
        if (cycleTimer !== null) {
          clearTimeout(cycleTimer);
          cycleTimer = null;
        }
        for (const osc of active) {
          try { osc.stop(); } catch (error) {}
        }
        active.clear();
      }

      function tone(context, frequency, startAt, duration, level) {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(level, startAt + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.05);
        active.add(osc);
        osc.onended = function () { active.delete(osc); };
      }

      function playCycle() {
        const context = getAudio();
        if (!context) return false;
        primeAudio();
        const base = context.currentTime + 0.03;
        const notes = [
          { hz: 659.25, offset: 0, length: 0.55, level: 0.16 },
          { hz: 783.99, offset: 0.18, length: 0.55, level: 0.15 },
          { hz: 1046.5, offset: 0.36, length: 0.95, level: 0.2 },
        ];
        for (const note of notes) tone(context, note.hz, base + note.offset, note.length, note.level);
        return true;
      }

      function ring() {
        if (cyclesLeft <= 0) return;
        if (!playCycle()) {
          cyclesLeft = 0;
          return;
        }
        cyclesLeft -= 1;
        if (cyclesLeft > 0) {
          cycleTimer = setTimeout(function () { cycleTimer = null; ring(); }, CYCLE_DELAY);
        }
      }

      function notifySystem(info) {
        try {
          if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
          const foreground = typeof document !== 'undefined' && !document.hidden && typeof document.hasFocus === 'function' && document.hasFocus();
          if (foreground) return;
          const notification = new Notification(t('alert.title'), {
            body: t('alert.body', { clock: formatClock(info.durationMs) }),
            tag: 'dsh-countdown-timer-alarm',
            renotify: true,
          });
          notification.onclick = function () {
            try { window.focus(); } catch (error) {}
            try { notification.close(); } catch (error) {}
          };
        } catch (error) {}
      }

      return {
        primeAudio: primeAudio,
        alarm: function (info) {
          stopChime();
          cyclesLeft = MAX_CYCLES;
          ring();
          notifySystem(info);
        },
        stopChime: stopChime,
        dispose: function () {
          stopChime();
          if (audio) {
            try {
              const closing = audio.close();
              if (closing && typeof closing.catch === 'function') closing.catch(function () {});
            } catch (error) {}
            audio = null;
          }
        },
      };
    }

    function getBrowserStorage() {
      try {
        const storage = window.localStorage;
        const probe = '__dsh_countdown_timer_probe__';
        storage.setItem(probe, '1');
        storage.removeItem(probe);
        return storage;
      } catch (error) {
        return null;
      }
    }

    function TimerMark(props) {
      const size = props.size || 18;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
      h('circle', { cx: 18, cy: 20, r: 10.25, stroke: '#4D7DFF', strokeWidth: 2.6 }),
      h('path', { d: 'M18 9.75V6.2M14.8 6.2h6.4', stroke: '#4D7DFF', strokeWidth: 2.6, strokeLinecap: 'round' }),
      h('path', { d: 'M18 19.9v-6.2', stroke: '#F5A623', strokeWidth: 2.6, strokeLinecap: 'round' }),
      h('circle', { cx: 18, cy: 19.9, r: 1.8, fill: '#F5A623' }));
    }

    function SidebarIcon(props) {
      return h(TimerMark, { size: props.size });
    }

    function SidebarTrailing(props) {
      const { useTimer, t, wide } = props;
      const snap = useTimer(function (value) { return value; });
      if (!wide || snap.phase === 'idle') return null;
      let text = formatClock(snap.remainingMs);
      let color = 'var(--dsw-alias-state-business-primary)';
      if (snap.phase === 'paused') color = 'var(--dsw-alias-state-warn-primary)';
      if (snap.phase === 'finished') {
        text = t('sidebar.done');
        color = 'var(--dsw-alias-state-error-primary)';
      }
      return h('span', {
        'aria-hidden': true,
        style: {
          display: 'inline-block', color: color, fontSize: '12px', lineHeight: '18px', fontWeight: 500,
          fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
        },
      }, text);
    }

    function ActionIcon(props) {
      const kind = props.kind;
      const common = {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      };
      if (kind === 'play') return h('svg', common, h('path', { d: 'M8 5.4v13.2L19 12 8 5.4z', fill: 'currentColor', strokeWidth: 1.6 }));
      if (kind === 'pause') return h('svg', common, h('path', { d: 'M8.5 5.5v13M15.5 5.5v13', strokeWidth: 2.6 }));
      return h('svg', common, h('path', { d: 'M4.5 4.5v5.5H10' }), h('path', { d: 'M5.4 15.2a7.5 7.5 0 1 0 1.5-8.5L4.5 10' }));
    }

    function SoundIcon(props) {
      const common = {
        width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      };
      const base = h('path', { d: 'M4 9.2v5.6h3.8l4.7 3.4V5.8L7.8 9.2H4z' });
      if (props.muted) return h('svg', common, base, h('path', { d: 'M16.2 9.3l4.8 5.4M21 9.3l-4.8 5.4' }));
      return h('svg', common, base, h('path', { d: 'M15.8 9.4a3.8 3.8 0 0 1 0 5.2' }), h('path', { d: 'M18.6 6.8a7.6 7.6 0 0 1 0 10.4' }));
    }

    function BellIcon() {
      return h('svg', {
        width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M18 8.3a6 6 0 0 0-12 0c0 6.2-2.4 6.3-2.4 8.1h16.8c0-1.8-2.4-1.9-2.4-8.1z' }),
      h('path', { d: 'M9.8 20.1a2.3 2.3 0 0 0 4.4 0' }),
      h('path', { d: 'M2.6 5.4a9.4 9.4 0 0 1 3.3-3.3' }),
      h('path', { d: 'M21.4 5.4a9.4 9.4 0 0 0-3.3-3.3' }));
    }

    function UnitField(props) {
      return h('div', { className: 'dsh-timer-unit' },
        h('input', {
          id: props.id, type: 'text', inputMode: 'numeric', pattern: '[0-9]*', maxLength: 2,
          autoComplete: 'off', spellCheck: false, className: 'dsh-timer-unit-input',
          'aria-label': props.label, 'aria-invalid': props.invalid ? 'true' : undefined,
          'aria-describedby': props.describedBy,
          value: props.value, disabled: props.disabled,
          onChange: function (event) { props.onChange(event.target.value); },
          onFocus: function (event) { event.target.select(); },
          onBlur: props.onBlur,
        }),
        h('label', { htmlFor: props.id, className: 'dsh-timer-unit-label' }, props.label));
    }

    function TimerPage(props) {
      const { t, useTimer, onStart, onPause, onResume, onReset, onSetDuration, onToggleSound, primaryButton } = props;
      const snap = useTimer(function (value) { return value; });
      const uid = useId();
      const [draft, setDraft] = useState(function () { return splitDuration(snap.durationMs); });
      const active = snap.phase === 'running' || snap.phase === 'paused';
      const parsed = parseDraft(draft);
      const invalid = !active && !parsed.valid;
      const errorId = uid + '-error';
      const hoursId = uid + '-hours';
      const minutesId = uid + '-minutes';
      const secondsId = uid + '-seconds';
      const setupTitleId = uid + '-setup-title';

      let shownMs = 0;
      if (snap.phase === 'running' || snap.phase === 'paused') shownMs = snap.remainingMs;
      else if (snap.phase === 'idle') shownMs = parsed.valid ? parsed.ms : 0;
      const display = formatClock(shownMs);
      const displayLong = display.length > 5;

      let ratio = 0;
      if (active) ratio = snap.durationMs > 0 ? Math.max(0, Math.min(1, snap.remainingMs / snap.durationMs)) : 0;
      else if (snap.phase === 'idle') ratio = parsed.valid ? 1 : 0;
      const dashOffset = DIAL_CIRCUMFERENCE * (1 - ratio);

      let caption = t('caption.' + snap.phase);
      if (snap.phase === 'running') caption = t('caption.running', { time: formatEndTime(snap.endsAt) });

      let primaryLabel = t('action.start');
      let primaryIcon = 'play';
      if (snap.phase === 'running') {
        primaryLabel = t('action.pause');
        primaryIcon = 'pause';
      } else if (snap.phase === 'paused') {
        primaryLabel = t('action.resume');
      } else if (snap.phase === 'finished') {
        primaryLabel = t('action.restart');
      }
      const primaryDisabled = !active && !parsed.valid;

      function choosePreset(ms) {
        if (active) return;
        setDraft(splitDuration(ms));
        onSetDuration(ms);
      }

      function changeField(field, raw) {
        if (active) return;
        const digits = raw.replace(/\D/g, '').slice(0, 2);
        const next = { ...draft, [field]: digits };
        setDraft(next);
        const check = parseDraft(next);
        if (check.valid) onSetDuration(check.ms);
      }

      function blurField(field) {
        const value = draft[field];
        const amount = value === '' ? 0 : parseInt(value, 10);
        const next = { ...draft, [field]: pad2(Number.isFinite(amount) ? amount : 0) };
        setDraft(next);
        const check = parseDraft(next);
        if (check.valid && !active) onSetDuration(check.ms);
      }

      function primaryAction() {
        if (snap.phase === 'running') {
          onPause();
          return;
        }
        if (!parsed.valid) return;
        if (snap.phase === 'paused') {
          onResume();
          return;
        }
        onStart(parsed.ms);
      }

      const rangeInvalid = {
        h: draft.h !== '' && Number(draft.h) > 23,
        m: draft.m !== '' && Number(draft.m) > 59,
        s: draft.s !== '' && Number(draft.s) > 59,
      };

      const ring = h('svg', {
        className: 'dsh-timer-ring', viewBox: '0 0 ' + DIAL_VIEW + ' ' + DIAL_VIEW, 'aria-hidden': true, focusable: 'false',
      },
      h('circle', { className: 'dsh-timer-ring-track', cx: DIAL_CENTER, cy: DIAL_CENTER, r: DIAL_RADIUS, strokeWidth: 10 }),
      h('circle', {
        className: 'dsh-timer-ring-progress', cx: DIAL_CENTER, cy: DIAL_CENTER, r: DIAL_RADIUS, strokeWidth: 10,
        strokeDasharray: DIAL_CIRCUMFERENCE.toFixed(2), strokeDashoffset: dashOffset.toFixed(2),
        transform: 'rotate(-90 ' + DIAL_CENTER + ' ' + DIAL_CENTER + ')',
      }));

      const presets = PRESET_MINUTES.map(function (minutes) {
        const pressed = parsed.valid && parsed.ms === minutes * MINUTE_MS;
        return h('button', {
          key: minutes, type: 'button', className: 'dsh-timer-preset', 'aria-pressed': pressed, disabled: active,
          onClick: function () { choosePreset(minutes * MINUTE_MS); },
        }, t('preset.' + minutes));
      });

      const fields = [
        { key: 'h', id: hoursId, label: t('unit.hours') },
        { key: 'm', id: minutesId, label: t('unit.minutes') },
        { key: 's', id: secondsId, label: t('unit.seconds') },
      ];
      const unitNodes = [];
      fields.forEach(function (field, index) {
        if (index > 0) unitNodes.push(h('span', { key: 'sep-' + field.key, className: 'dsh-timer-sep', 'aria-hidden': true }, ':'));
        unitNodes.push(h(UnitField, {
          key: field.key, id: field.id, label: field.label, value: draft[field.key], disabled: active,
          invalid: invalid && rangeInvalid[field.key], describedBy: invalid ? errorId : undefined,
          onChange: function (value) { changeField(field.key, value); },
          onBlur: function () { blurField(field.key); },
        }));
      });

      return h('div', { className: 'dsh-timer-page' },
        h('style', { key: 'styles' }, MAIN_CSS),
        h('div', { className: 'dsh-timer-scroll', key: 'scroll' },
          h('div', { className: 'dsh-timer-content' },
            h('header', { className: 'dsh-timer-heading' },
              h('div', { className: 'dsh-timer-heading-copy' },
                h('h1', { className: 'dsh-timer-title' }, t('page.title')),
                h('p', { className: 'dsh-timer-subtitle' }, t('page.subtitle'))),
              h('div', { className: 'dsh-timer-sound', 'data-on': snap.soundOn ? 'true' : 'false' },
                h('span', { className: 'dsh-timer-sound-icon' }, h(SoundIcon, { muted: !snap.soundOn })),
                h('span', null, t('sound.label')),
                h('button', {
                  type: 'button', role: 'switch', className: 'dsh-timer-switch',
                  'aria-checked': snap.soundOn, 'aria-label': t('sound.label'),
                  onClick: function () { onToggleSound(!snap.soundOn); },
                }, h('span', { className: 'dsh-timer-switch-thumb' })))),
            h('section', { className: 'dsh-timer-card', 'data-phase': snap.phase, 'aria-label': t('page.title') },
              h('span', { className: 'dsh-timer-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, snap.phase === 'finished' ? '' : t('status.' + snap.phase)),
              h('div', { className: 'dsh-timer-dial', role: 'timer', 'aria-label': t('status.' + snap.phase) + ' · ' + t('dial.label', { time: display }) },
                ring,
                h('div', { className: 'dsh-timer-dial-center', 'aria-hidden': true },
                  h('span', { className: 'dsh-timer-status' },
                    h('span', { className: 'dsh-timer-status-dot' }),
                    t('status.' + snap.phase)),
                  h('span', { className: 'dsh-timer-digits' + (displayLong ? ' dsh-timer-digits-long' : '') }, display),
                  h('span', { className: 'dsh-timer-caption' }, caption))),
              h('div', { className: 'dsh-timer-actions' },
                h('button', {
                  type: 'button', ref: primaryButton, className: 'dsh-timer-btn dsh-timer-btn-primary', disabled: primaryDisabled,
                  onClick: primaryAction,
                }, h(ActionIcon, { kind: primaryIcon }), h('span', null, primaryLabel)),
                h('button', {
                  type: 'button', className: 'dsh-timer-btn dsh-timer-btn-ghost',
                  disabled: snap.phase === 'idle', onClick: function () { onReset(); },
                }, h(ActionIcon, { kind: 'reset' }), h('span', null, t('action.reset'))))),
            h('section', { className: 'dsh-timer-setup', 'aria-labelledby': setupTitleId },
              h('div', { className: 'dsh-timer-setup-head' },
                h('h2', { className: 'dsh-timer-setup-title', id: setupTitleId }, t('setup.title')),
                h('span', { className: 'dsh-timer-setup-note' }, t(active ? 'setup.locked' : 'setup.unlocked'))),
              h('div', { className: 'dsh-timer-presets', role: 'group', 'aria-label': t('setup.title') }, presets),
              h('div', { className: 'dsh-timer-custom' },
                h('div', { className: 'dsh-timer-units', 'data-disabled': active ? 'true' : 'false' }, unitNodes),
                invalid ? h('p', { id: errorId, className: 'dsh-timer-error', role: 'alert' }, t('error.' + parsed.reason)) : null)))));
    }

    function TimerAlert(props) {
      const { t, useTimer, acknowledge } = props;
      const snap = useTimer(function (value) { return value; });
      if (!(snap.phase === 'finished' && snap.alertPending)) return null;
      return h(React.Fragment, null,
        h('style', { key: 'styles' }, ALERT_CSS),
        h('div', { className: 'dsh-timer-alert-layer', key: 'layer' },
          h('div', { className: 'dsh-timer-alert' },
          h('div', { className: 'dsh-timer-alert-icon' }, h(BellIcon)),
          h('div', {
            className: 'dsh-timer-alert-copy', role: 'alert', 'aria-live': 'assertive', 'aria-atomic': 'true',
          },
            h('p', { className: 'dsh-timer-alert-title' }, t('alert.title')),
            h('p', { className: 'dsh-timer-alert-body' }, t('alert.body', { clock: formatClock(snap.durationMs) }))),
          h('button', {
            type: 'button', className: 'dsh-timer-alert-action',
            onClick: function () { acknowledge(); },
          }, t('alert.dismiss')))));
    }

    function apply(ctx) {
      ctx.effect(function () { return ctx.locale.register(NS, { zh: zh, en: en }); }, 'dsh-countdown-timer: dictionaries');
      const t = ctx.locale.bind(NS);
      const notifier = createNotifier(t);
      const engine = createTimerEngine({
        storage: getBrowserStorage(),
        now: Date.now,
        onAlarm: function (info) { notifier.alarm(info); },
      });
      const timer = { getSnapshot: engine.getSnapshot, subscribe: engine.subscribe };
      const primaryButton = { current: null };

      ctx.effect(function () {
        return function () {
          engine.dispose();
          notifier.dispose();
        };
      }, 'dsh-countdown-timer: timer lifecycle');

      ctx.slots.inject('main', function () {
        return ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
          inject: function () {
            return {
              hooks: { timer: timer },
              primaryButton: primaryButton,
              onStart: function (ms) {
                notifier.stopChime();
                notifier.primeAudio();
                engine.start(ms);
              },
              onPause: function () { engine.pause(); },
              onResume: function () { notifier.primeAudio(); engine.resume(); },
              onReset: function () { notifier.stopChime(); engine.reset(); },
              onSetDuration: function (ms) {
                if (engine.setDuration(ms)) notifier.stopChime();
              },
              onToggleSound: function (enabled) {
                engine.setSoundEnabled(enabled);
                if (enabled) notifier.primeAudio();
                else notifier.stopChime();
              },
            };
          },
        }, TimerPage);
      });

      ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 30, locale: NS,
          label: function () { return t('page.title'); },
        }, SidebarIcon);
      });

      ctx.slots.inject('sidebar.panellist.trailing', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist.trailing', id: PANEL_ID, order: 30, locale: NS,
          inject: function () { return { hooks: { timer: timer } }; },
        }, SidebarTrailing);
      });

      ctx.slots.inject('shell.overlay', function () {
        return ctx.slots.register({
          name: 'shell.overlay', id: 'dsh-countdown-timer-alert', order: 20, locale: NS,
          inject: function () {
            return {
              hooks: { timer: timer },
              acknowledge: function () {
                if (!engine.getSnapshot().alertPending) return;
                notifier.stopChime();
                if (!engine.dismissAlert()) return;
                const restoreFocus = function () {
                  const target = primaryButton.current;
                  if (target && typeof target.focus === 'function') {
                    try { target.focus({ preventScroll: true }); } catch (error) { try { target.focus(); } catch (ignored) {} }
                  }
                };
                if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restoreFocus);
                else setTimeout(restoreFocus, 0);
              },
            };
          },
        }, TimerAlert);
      });
    }

    return { inject: ['slots', 'locale'], apply: apply };
  },
});
