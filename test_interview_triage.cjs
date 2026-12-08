const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('hh_interview_triage.user.js', 'utf8').replace(/\n  boot\(\);\n\}\)\(\);\s*$/, '\n})();');
const storage = new Map();
const key = 'codex_hh_interview_triage_v4';
let chatClicks = 0;
let declineClicks = 0;
let confirmClicks = 0;
let declined = false;
let popupShown = false;

const row = {
  querySelector: (selector) => {
    if (selector === 'button[data-qa="open_chat"]') return { click: () => { chatClicks += 1; } };
    if (selector === 'button[data-qa="negotiations-decline"]' && !declined) {
      return { click: () => { declineClicks += 1; popupShown = true; } };
    }
    return null;
  },
  querySelectorAll: () => [{ textContent: 'Компания' }],
};
const link = {
  getAttribute: () => '/vacancy/123',
  closest: () => row,
  textContent: 'Тестовая вакансия',
};
const dialog = {
  textContent: 'Отправить работодателю отказ?',
  querySelectorAll: () => [{ textContent: 'Да', click: () => { confirmClicks += 1; declined = true; popupShown = false; } }],
};
const location = {
  href: 'https://hh.ru/applicant/negotiations?filter=all&state=INTERVIEW&page=0',
  hostname: 'test.local',
  origin: 'https://hh.ru',
  get pathname() { return new URL(this.href).pathname; },
};
const runtime = {
  URL,
  location,
  document: {
    querySelectorAll: (selector) => {
      if (selector.includes('a[href*="/vacancy/"]')) return [link];
      if (selector === '[role="alertdialog"]') return popupShown ? [dialog] : [];
      return [];
    },
    querySelector: () => row,
  },
  localStorage: { getItem: (name) => storage.get(name), setItem: (name, value) => storage.set(name, value) },
  setTimeout: () => 1,
  globalThis: {},
};
vm.createContext(runtime);
vm.runInContext(source, runtime);
const t = runtime.globalThis.__HH_INTERVIEW_TRIAGE_TEST__;
const readState = () => JSON.parse(storage.get(key));
const scanState = () => ({
  version: 4, running: true, phase: 'scan', index: 0, maxPages: 1,
  queue: [{ id: '123', title: 'Тестовая вакансия', page: 0 }], results: {},
});

assert.equal(t.isSupportedFormUrl('https://forms.gle/abc'), true);
assert.equal(t.isSupportedFormUrl('https://docs.google.com/forms/d/e/abc/viewform'), true);
assert.equal(t.isSupportedFormUrl('https://hh.ru/away?to=https%3A%2F%2Fdocs.google.com%2Fforms%2Fd%2Fe%2Fabc%2Fviewform'), true);
assert.equal(t.isSupportedFormUrl('https://forms.yandex.ru/u/123abc/'), true);
assert.equal(t.isSupportedFormUrl('https://forms.yandex.com/cloud/u/123abc/'), true);
assert.equal(t.isSupportedFormUrl('https://hh.ru/away?to=https%3A%2F%2Fforms.yandex.ru%2Fcloud%2Fu%2F123abc%2F'), true);
assert.equal(t.isSupportedFormUrl('https://docs.google.com/document/d/abc'), false);
assert.equal(t.isSupportedFormUrl('https://forms.yandex.ru/admin/'), false);
assert.equal(t.isSupportedFormUrl('https://forms.yandex.ru.evil.test/u/abc/'), false);
assert.equal(t.findFormLink(['https://hh.ru/away?to=https%3A%2F%2Fforms.gle%2Fabc'], ''), 'https://forms.gle/abc');
assert.equal(t.findFormLink([], 'Анкета: forms.gle/abc.'), 'https://forms.gle/abc');
assert.equal(t.findFormLink([], 'Анкета: forms.yandex.ru/u/123abc/.'), 'https://forms.yandex.ru/u/123abc/');
assert.equal(t.findFormLink([], 'Анкета: https://forms.yandex.com/cloud/u/123abc/'), 'https://forms.yandex.com/cloud/u/123abc/');
assert.equal(t.findFormLink([], 'https://notforms.gle/abc'), '');
assert.equal(t.collectItems()[0].id, '123');

storage.set(key, JSON.stringify(scanState()));
t.openCurrentChat();
assert.equal(chatClicks, 1);
assert.equal(readState().phase, 'chat');
assert.equal(location.pathname, '/applicant/negotiations', 'Chat opens without navigating to a vacancy');
t.onChatResult({ origin: 'https://chatik.hh.ru', data: {
  type: 'codex-hh-interview-chat', vacancyId: '123', formUrl: '',
} });
assert.equal(readState().results['123'].code, 'no_form');
assert.equal(declineClicks, 0);

storage.set(key, JSON.stringify(scanState()));
t.openCurrentChat();
t.onChatResult({ origin: 'https://chatik.hh.ru', data: {
  type: 'codex-hh-interview-chat', vacancyId: '123', formUrl: 'https://forms.gle/abc',
} });
assert.equal(declineClicks, 1);
assert.equal(readState().rejectStage, 'confirm');
t.processReject();
assert.equal(confirmClicks, 1);
assert.equal(readState().rejectStage, 'verifying');
t.processReject();
assert.equal(readState().results['123'].code, 'reject_form');
assert.equal(readState().results['123'].formUrl, 'https://forms.gle/abc');
assert.equal(declineClicks, 1);
assert.equal(confirmClicks, 1);

declined = false;
storage.set(key, JSON.stringify(scanState()));
t.openCurrentChat();
t.onChatResult({ origin: 'https://chatik.hh.ru', data: {
  type: 'codex-hh-interview-chat', vacancyId: '123', formUrl: 'https://hh.ru/away?to=https%3A%2F%2Fforms.yandex.ru%2Fu%2F123abc%2F',
} });
assert.equal(declineClicks, 2, 'Yandex Forms must trigger the same refusal flow');
t.processReject();
t.processReject();
assert.equal(confirmClicks, 2);
assert.equal(readState().results['123'].code, 'reject_form');
assert.equal(readState().results['123'].formUrl, 'https://forms.yandex.ru/u/123abc/');

let currentVacancyId = '111';
let chatText = 'Первый чат без анкеты';
let chatLinks = [];
let now = 0;
let scheduled = null;
let mutationObserver = null;
const messages = [];
const frameRuntime = {
  URL,
  location: { href: 'https://chatik.hh.ru/chat/1' },
  document: {
    querySelector: () => ({ getAttribute: () => `https://hh.ru/vacancy/${currentVacancyId}` }),
    querySelectorAll: () => chatLinks.map((href) => ({ href })),
    body: { get innerText() { return chatText; } },
    documentElement: {},
  },
  window: { top: { postMessage: (message, origin) => messages.push({ message, origin }) } },
  MutationObserver: class { constructor(callback) { mutationObserver = callback; } observe() {} },
  Date: { now: () => now },
  setTimeout: (callback) => { scheduled = callback; return 1; },
  clearTimeout: () => { scheduled = null; },
  globalThis: {},
};
vm.createContext(frameRuntime);
vm.runInContext(source, frameRuntime);
frameRuntime.globalThis.__HH_INTERVIEW_TRIAGE_TEST__.inspectChatFrame();
assert.equal(messages.length, 0);
now = 6000;
scheduled();
assert.equal(messages[0].message.vacancyId, '111');
assert.equal(messages[0].message.formUrl, '');

currentVacancyId = '222';
chatText = 'Заполните анкету по ссылке https://forms.gle/abc';
chatLinks = ['https://hh.ru/away?to=https%3A%2F%2Fforms.gle%2Fabc'];
mutationObserver();
assert.equal(messages[1].message.vacancyId, '222', 'A reused iframe must report the next chat');
assert.equal(messages[1].message.formUrl, 'https://forms.gle/abc');

console.log('PASS: list chat flow, Google/Yandex Forms links, confirmed refusal and reused chat iframe');
