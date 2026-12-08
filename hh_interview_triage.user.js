// ==UserScript==
// @name         HH Interview Triage — Google & Yandex Forms
// @namespace    codex.hh
// @version      0.3.0
// @description  Проверяет все чаты собеседований и отказывается от вакансий со ссылкой на Google или Яндекс Формы.
// @match        https://hh.ru/applicant/negotiations*
// @match        https://chatik.hh.ru/chat/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  const VERSION = '0.3.0';
  const STORAGE_KEY = 'codex_hh_interview_triage_v4';
  const PANEL_ID = 'codex-hh-interview-triage-panel';
  const LIST_URL = 'https://hh.ru/applicant/negotiations?filter=all&state=INTERVIEW';
  const DELAY = 1200;

  const normalize = (value) => String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const vacancyIdFrom = (value) => String(value || '').match(/\/vacancy\/(\d+)/)?.[1] || '';
  const supportedFormUrl = (value) => {
    try {
      let url = new URL(value, location.href);
      for (let depth = 0; depth < 3 && url.hostname === 'hh.ru' && url.pathname === '/away' && url.searchParams.has('to'); depth += 1) {
        url = new URL(url.searchParams.get('to'));
      }
      if (url.hostname === 'forms.gle'
        || (url.hostname === 'docs.google.com' && /^\/forms(?:\/|$)/i.test(url.pathname))
        || (['forms.yandex.ru', 'forms.yandex.com'].includes(url.hostname)
          && /^\/(?:cloud\/)?u\/[^/]+(?:\/|$)/i.test(url.pathname))) {
        return url.href;
      }
    } catch (_) {
      return '';
    }
    return '';
  };
  const isSupportedFormUrl = (value) => Boolean(supportedFormUrl(value));
  const findFormLink = (links, text) => {
    for (const value of links) {
      const found = supportedFormUrl(value);
      if (found) return found;
    }
    for (const match of String(text || '').matchAll(/(?:^|[\s(\[{<"'«])((?:https?:\/\/)?(?:forms\.gle\/|docs\.google\.com\/forms\/|forms\.yandex\.(?:ru|com)\/(?:cloud\/)?u\/)[^\s<>"']+)/giu)) {
      const found = supportedFormUrl(match[1].replace(/[),.;!?»]+$/u, '').replace(/^(?!https?:\/\/)/iu, 'https://'));
      if (found) return found;
    }
    return '';
  };

  const emptyState = () => ({
    version: 4,
    running: false,
    phase: 'idle',
    page: 0,
    maxPages: 1,
    queue: [],
    index: 0,
    results: {},
    status: 'Готов к проверке',
    updatedAt: Date.now(),
  });

  const loadState = () => {
    try {
      return { ...emptyState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch (_) {
      return emptyState();
    }
  };
  const saveState = (state) => {
    state.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderPanel();
  };

  const resultCounts = (state) => Object.values(state.results || {}).reduce((acc, item) => {
    acc[item.code] = (acc[item.code] || 0) + 1;
    return acc;
  }, {});

  const buttons = () => [...document.querySelectorAll('button')];

  function addPanelStyles() {
    if (document.getElementById(`${PANEL_ID}-style`)) return;
    const style = document.createElement('style');
    style.id = `${PANEL_ID}-style`;
    style.textContent = `
      #${PANEL_ID}{position:fixed;right:18px;bottom:18px;z-index:2147483646;width:390px;background:#fff;border:1px solid #d7dce3;border-radius:20px;box-shadow:0 16px 48px rgba(0,0,0,.18);padding:18px;color:#202124;font:14px/1.4 Arial,sans-serif}
      #${PANEL_ID} *{box-sizing:border-box} #${PANEL_ID} .head{display:flex;justify-content:space-between;gap:12px;align-items:center;font-weight:700;font-size:17px}
      #${PANEL_ID} .mode{margin:10px 0;padding:9px 11px;border-radius:10px;background:#fff5cc;color:#6b5200;font-weight:700}
      #${PANEL_ID} .status{margin:8px 0;color:#59636f} #${PANEL_ID} .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0}
      #${PANEL_ID} .stat{padding:7px 9px;background:#f4f6f8;border-radius:9px} #${PANEL_ID} .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
      #${PANEL_ID} button{border:0;border-radius:9px;padding:9px 11px;cursor:pointer;background:#eef1f5;color:#1f2328} #${PANEL_ID} button.primary{background:#0d6efd;color:#fff;font-weight:700}
      #${PANEL_ID} button:disabled{opacity:.45;cursor:default} #${PANEL_ID} .mini{font-size:12px;color:#7a838d;margin-top:8px}
    `;
    document.head.appendChild(style);
  }

  function renderPanel() {
    if (location.hostname !== 'hh.ru') return;
    addPanelStyles();
    const state = loadState();
    const counts = resultCounts(state);
    let panel = document.getElementById(PANEL_ID);
    if (!panel) {
      panel = document.createElement('section');
      panel.id = PANEL_ID;
      document.body.appendChild(panel);
    }
    panel.innerHTML = `
      <div class="head"><span>HH · разбор приглашений <small>v${VERSION}</small></span><span>${state.running ? 'работает' : 'пауза'}</span></div>
      <div class="mode">Боевой режим · при Google или Яндекс Форме отправляется отказ</div>
      <div class="status">${escapeHtml(state.status)} · ${Math.min(state.index, state.queue.length)}/${state.queue.length}</div>
      <div class="grid">
        <div class="stat">📝 Отказано: <b>${counts.reject_form || 0}</b></div>
        <div class="stat">✓ Без формы: <b>${counts.no_form || 0}</b></div>
        <div class="stat">↪ Уже отказано: <b>${counts.already_rejected || 0}</b></div>
        <div class="stat">❓ Вручную: <b>${counts.manual || 0}</b></div>
        <div class="stat">⚠ Ошибки: <b>${counts.error || 0}</b></div>
      </div>
      <div class="actions">
        <button class="primary" data-action="start" ${state.running ? 'disabled' : ''}>Отказать по Google/Яндекс Формам</button>
        <button data-action="resume" ${state.running || !['collect', 'scan', 'chat', 'reject'].includes(state.phase) ? 'disabled' : ''}>Продолжить</button>
        <button data-action="pause" ${state.running ? '' : 'disabled'}>Пауза</button>
        <button data-action="csv" ${Object.keys(state.results).length ? '' : 'disabled'}>CSV</button>
        <button data-action="reset">Сброс</button>
      </div>
      <div class="mini">Чат проверяется у каждой вакансии. Отказ отправляется только при ссылке на Google или Яндекс Форму.</div>
    `;
    panel.querySelector('[data-action="start"]')?.addEventListener('click', startScan);
    panel.querySelector('[data-action="resume"]')?.addEventListener('click', resumeScan);
    panel.querySelector('[data-action="pause"]')?.addEventListener('click', pauseScan);
    panel.querySelector('[data-action="csv"]')?.addEventListener('click', exportCsv);
    panel.querySelector('[data-action="reset"]')?.addEventListener('click', resetScan);
  }

  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function startScan() {
    const state = emptyState();
    state.running = true;
    state.phase = 'collect';
    state.status = 'Собираю страницу 1';
    saveState(state);
    location.href = `${LIST_URL}&page=0`;
  }

  function pauseScan() {
    const state = loadState();
    state.running = false;
    state.status = 'Остановлено пользователем';
    saveState(state);
  }

  function resumeScan() {
    const state = loadState();
    if (state.running || !['collect', 'scan', 'chat', 'reject'].includes(state.phase)) return;
    state.running = true;
    if (state.phase === 'chat') state.phase = 'scan';
    state.status = 'Продолжаю проверку';
    saveState(state);
    if (state.phase === 'collect') {
      const next = new URL(LIST_URL);
      next.searchParams.set('page', String(state.page));
      location.href = next.href;
    } else if (state.phase === 'reject') {
      openRejectPage();
    } else {
      openCurrentChat();
    }
  }

  function resetScan() {
    if (!confirm('Сбросить результаты проверки приглашений?')) return;
    saveState(emptyState());
  }

  function collectItems() {
    const found = [];
    for (const link of document.querySelectorAll('[data-qa="negotiations-item"] a[href*="/vacancy/"]')) {
      const id = vacancyIdFrom(link.getAttribute('href'));
      const row = link.closest('[data-qa="negotiations-item"]');
      if (!id || !row?.querySelector('button[data-qa="open_chat"]')) continue;
      const employerLinks = [...row.querySelectorAll('a[href*="/employer/"]')];
      found.push({
        id,
        title: normalize(link.textContent),
        company: normalize(employerLinks[0]?.textContent),
        vacancyUrl: new URL(link.getAttribute('href'), location.origin).href,
        page: Number(new URL(location.href).searchParams.get('page') || 0),
      });
    }
    return [...new Map(found.map((item) => [item.id, item])).values()];
  }

  function detectMaxPages() {
    const pages = buttons().map((button) => Number(normalize(button.textContent))).filter((value) => Number.isInteger(value) && value > 0 && value < 100);
    return Math.max(1, ...pages);
  }

  function runCollector() {
    const state = loadState();
    if (!state.running || state.phase !== 'collect') return;
    const page = Number(new URL(location.href).searchParams.get('page') || 0);
    const items = collectItems();
    if (!items.length) {
      state.running = false;
      state.status = `Не нашёл приглашения на странице ${page + 1}`;
      saveState(state);
      return;
    }
    state.queue = [...new Map([...state.queue, ...items].map((item) => [item.id, item])).values()];
    state.maxPages = Math.max(state.maxPages, detectMaxPages());
    state.page = page;
    state.status = `Собрано ${state.queue.length}, страница ${page + 1}/${state.maxPages}`;
    saveState(state);
    if (page + 1 < state.maxPages) {
      const next = new URL(LIST_URL);
      next.searchParams.set('page', String(page + 1));
      setTimeout(() => { location.href = next.href; }, DELAY);
      return;
    }
    state.phase = 'scan';
    state.index = 0;
    state.status = `Список собран: ${state.queue.length}`;
    saveState(state);
    setTimeout(openCurrentChat, DELAY);
  }

  function recordAndNext(code, reason, extra = {}) {
    const state = loadState();
    const item = state.queue[state.index];
    if (!item) return finish(state);
    state.results[item.id] = { ...item, code, reason, checkedAt: new Date().toISOString(), ...extra };
    state.index += 1;
    state.phase = 'scan';
    delete state.pendingVacancy;
    delete state.rejectStage;
    delete state.searchPage;
    delete state.searchedPages;
    rowPolls = 0;
    rejectPolls = 0;
    state.status = `${item.title}: ${reason}`;
    saveState(state);
    setTimeout(openCurrentChat, DELAY);
  }

  function openCurrentChat() {
    const state = loadState();
    if (!state.running || state.phase !== 'scan') return;
    if (state.index >= state.queue.length) return finish(state);
    const item = state.queue[state.index];
    const row = findCurrentRow(state, openCurrentChat);
    if (!row) return;
    const chatButton = row.querySelector('button[data-qa="open_chat"]');
    if (!chatButton) return recordAndNext('manual', 'кнопка чата недоступна');
    state.phase = 'chat';
    state.pendingVacancy = { id: item.id, title: item.title };
    state.status = `${item.title}: проверяю чат`;
    saveState(state);
    chatButton.click();
    setTimeout(() => {
      const latest = loadState();
      if (latest.running && latest.phase === 'chat' && latest.pendingVacancy?.id === item.id) {
        recordAndNext('manual', 'чат не ответил за 20 секунд');
      }
    }, 20000);
  }

  function inspectChatFrame() {
    let activeVacancyId = '';
    let sentVacancyId = '';
    let activeSince = 0;
    let timer = 0;
    const inspect = () => {
      const vacancyLink = document.querySelector('a[href*="/vacancy/"]');
      const vacancyId = vacancyIdFrom(vacancyLink?.getAttribute('href'));
      if (!vacancyId) return;
      if (vacancyId !== activeVacancyId) {
        activeVacancyId = vacancyId;
        sentVacancyId = '';
        activeSince = Date.now();
        clearTimeout(timer);
        timer = 0;
      }
      if (sentVacancyId === vacancyId) return;
      const text = document.body.innerText || '';
      const links = [...document.querySelectorAll('a[href]')].map((link) => link.href);
      const formUrl = findFormLink(links, text);
      const remaining = 6000 - (Date.now() - activeSince);
      if (!formUrl && remaining > 0) {
        if (!timer) timer = setTimeout(() => { timer = 0; inspect(); }, remaining);
        return;
      }
      clearTimeout(timer);
      timer = 0;
      sentVacancyId = vacancyId;
      window.top.postMessage({ type: 'codex-hh-interview-chat', vacancyId, formUrl }, 'https://hh.ru');
    };
    const observer = new MutationObserver(inspect);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'] });
    inspect();
  }

  function onChatResult(event) {
    if (event.origin !== 'https://chatik.hh.ru' || event.data?.type !== 'codex-hh-interview-chat') return;
    const state = loadState();
    const pending = state.pendingVacancy;
    const item = state.queue[state.index];
    if (!state.running || state.phase !== 'chat' || !pending || !item
      || pending.id !== item.id || pending.id !== event.data.vacancyId) return;
    const formUrl = supportedFormUrl(event.data.formUrl);
    if (!formUrl) return recordAndNext('no_form', 'ссылка на Google или Яндекс Форму не найдена');
    state.phase = 'reject';
    state.rejectStage = 'ready';
    state.pendingVacancy.formUrl = formUrl;
    state.status = `${pending.title}: отправляю отказ по форме`;
    saveState(state);
    rejectPolls = 0;
    processReject();
  }

  function negotiationRowById(id) {
    const link = [...document.querySelectorAll('[data-qa="negotiations-item"] a[href*="/vacancy/"]')]
      .find((candidate) => vacancyIdFrom(candidate.getAttribute('href')) === id);
    return link?.closest('[data-qa="negotiations-item"]') || null;
  }

  const listPageUrl = (page) => {
    const url = new URL(LIST_URL);
    url.searchParams.set('page', String(page));
    return url.href;
  };

  let rowPolls = 0;
  function findCurrentRow(state, resume) {
    const item = state.queue[state.index];
    if (!item) return null;
    const page = Number(state.searchPage ?? item.page ?? 0);
    if (!location.pathname.startsWith('/applicant/negotiations')
      || Number(new URL(location.href).searchParams.get('page') || 0) !== page) {
      location.href = listPageUrl(page);
      return null;
    }
    const row = negotiationRowById(item.id);
    if (row) {
      rowPolls = 0;
      return row;
    }
    if (rowPolls < 2) {
      rowPolls += 1;
      setTimeout(resume, 1000);
      return null;
    }
    rowPolls = 0;
    const searched = [...new Set([...(state.searchedPages || []), page])];
    const nextPage = Array.from({ length: state.maxPages }, (_, index) => index).find((index) => !searched.includes(index));
    if (nextPage === undefined) {
      recordAndNext('manual', 'карточка исчезла из списка собеседований', { formUrl: state.pendingVacancy?.formUrl || '' });
      return null;
    }
    state.searchedPages = searched;
    state.searchPage = nextPage;
    saveState(state);
    location.href = listPageUrl(nextPage);
    return null;
  }

  function openRejectPage() {
    const state = loadState();
    if (state.running && state.phase === 'reject') processReject();
  }

  function stopOnRejectError(reason) {
    const state = loadState();
    const item = state.queue[state.index];
    state.running = false;
    state.status = `Отказ не подтверждён: ${reason}. Проверьте вакансию вручную и нажмите «Продолжить».`;
    if (item) state.results[item.id] = { ...item, code: 'error', reason, checkedAt: new Date().toISOString(), formUrl: state.pendingVacancy?.formUrl || '' };
    saveState(state);
  }

  let rejectPolls = 0;
  function processReject() {
    const state = loadState();
    if (!state.running || state.phase !== 'reject') return;
    const item = state.queue[state.index];
    if (!item || state.pendingVacancy?.id !== item.id) return stopOnRejectError('потеряна связь с вакансией');
    const retry = (reason) => {
      rejectPolls += 1;
      if (rejectPolls >= 12) return stopOnRejectError(reason);
      setTimeout(processReject, 1000);
    };
    if (state.rejectStage === 'verifying') {
      const row = negotiationRowById(item.id);
      if (!row && document.querySelector('[data-qa="negotiations-item"]')) {
        return recordAndNext('reject_form', 'отказ отправлен: Google/Яндекс Форма', { formUrl: state.pendingVacancy.formUrl });
      }
      if (!row) return retry('карточка не найдена после подтверждения отказа');
      if (!row.querySelector('button[data-qa="negotiations-decline"]')) {
        return recordAndNext('reject_form', 'отказ отправлен: Google/Яндекс Форма', { formUrl: state.pendingVacancy.formUrl });
      }
      return retry('HH не подтвердил отправку отказа');
    }
    const row = findCurrentRow(state, processReject);
    if (!row) return;
    const decline = row.querySelector('button[data-qa="negotiations-decline"]');
    if (state.rejectStage === 'ready') {
      if (!decline) return recordAndNext('already_rejected', 'отказ уже отправлен или кнопка недоступна', { formUrl: state.pendingVacancy.formUrl });
      state.rejectStage = 'confirm';
      saveState(state);
      decline.click();
      rejectPolls = 0;
      return setTimeout(processReject, 300);
    }
    if (state.rejectStage === 'confirm') {
      const dialog = [...document.querySelectorAll('[role="alertdialog"]')]
        .find((node) => /Отправить работодателю отказ\?/iu.test(normalize(node.textContent)));
      const yes = [...(dialog?.querySelectorAll('button') || [])].find((button) => normalize(button.textContent) === 'Да');
      if (!yes) return retry('подтверждение отказа не появилось');
      state.rejectStage = 'verifying';
      saveState(state);
      yes.click();
      rejectPolls = 0;
      return setTimeout(processReject, 1000);
    }
    return stopOnRejectError('неизвестный этап отказа');
  }

  function finish(state = loadState()) {
    state.running = false;
    state.phase = 'done';
    state.status = `Проверка завершена: ${Object.keys(state.results).length}`;
    saveState(state);
  }

  function exportCsv() {
    const state = loadState();
    const columns = ['id', 'title', 'company', 'code', 'reason', 'formUrl', 'vacancyUrl', 'checkedAt'];
    const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [columns, ...Object.values(state.results).map((item) => columns.map((key) => item[key] || ''))];
    const blob = new Blob([`\ufeff${rows.map((row) => row.map(quote).join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hh-interview-triage-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function boot() {
    if (location.hostname === 'chatik.hh.ru') return inspectChatFrame();
    window.addEventListener('message', onChatResult);
    renderPanel();
    const state = loadState();
    if (!state.running) return;
    if (state.phase === 'chat') {
      state.phase = 'scan';
      saveState(state);
    }
    setTimeout(() => {
      if (location.pathname.startsWith('/applicant/negotiations') && state.phase === 'collect') runCollector();
      else if (location.pathname.startsWith('/applicant/negotiations') && state.phase === 'reject') processReject();
      else if (location.pathname.startsWith('/applicant/negotiations') && state.phase === 'scan') openCurrentChat();
    }, DELAY);
  }

  globalThis.__HH_INTERVIEW_TRIAGE_TEST__ = { normalize, vacancyIdFrom, isSupportedFormUrl, findFormLink, collectItems, onChatResult, processReject, openCurrentChat, inspectChatFrame };
  boot();
})();
