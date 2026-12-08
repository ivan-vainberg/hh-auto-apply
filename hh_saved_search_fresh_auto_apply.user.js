// ==UserScript==
// @name         Автоотклик · HH
// @namespace    https://github.com/ivan-vainberg/hh-auto-apply
// @author       вайнберг.рф
// @version      2.74
// @description  Откликается на ещё не обработанные вакансии из выбранных автопоисков HH.
// @match        https://hh.ru/*
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const STORAGE_KEY = 'codex_hh_fresh_saved_searches_v2';
  const SETTINGS_KEY = 'codex_hh_fresh_saved_searches_settings_v1';
  const SETTINGS_VIEW_KEY = 'codex_hh_fresh_saved_searches_settings_view_v1';
  const SETTINGS_TAB_KEY = 'codex_hh_fresh_saved_searches_settings_tab_v1';
  const RUN_OWNER_KEY = 'codex_hh_fresh_saved_searches_run_owner_v1';
  const TAB_ID_KEY = 'codex_hh_fresh_saved_searches_tab_id_v1';
  const PANEL_ID = 'codex-hh-fresh-saved-searches-panel-v2';
  const PANEL_COLLAPSED_KEY = `${PANEL_ID}-collapsed`;
  const NOTICE_ID = 'codex-hh-fresh-saved-searches-notice-v2';
  const LEGACY_GENERAL_STORAGE_KEY = 'codex_hh_auto_apply_v1';
  const LEGACY_GENERAL_PANEL_ID = 'codex-hh-auto-apply-panel';
  const LEGACY_FRESH_STORAGE_KEY = 'codex_hh_fresh_saved_searches_v1';
  const LEGACY_FRESH_PANEL_ID = 'codex-hh-fresh-saved-searches-panel';
  const AUTOSEARCH_URL = 'https://hh.ru/applicant/favorites?tab=searches';
  const RESUMES_URL = 'https://hh.ru/applicant/my_resumes';
  // Public release: searches and resumes are discovered and configured in the widget.
  // Never include account-specific identifiers or cover letters in this file.
  const TARGET_SEARCHES = [];
  const MIN_DELAY_MS = 3000;
  const MAX_DELAY_MS = 5200;
  const DEFAULT_SUBMISSION_MIN_SECONDS = 20;
  const DEFAULT_SUBMISSION_MAX_SECONDS = 40;
  const DEFAULT_TITLE_EXCLUSIONS = [];
  const DEFAULT_COVER_LETTER_MODE = 'always';
  const SCRIPT_VERSION = '2.74';
  const SCRIPT_REVISION = 155;
  const HH_DAILY_DISPLAY_LIMIT = 200;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const nextChatOpenInterval = () => 1 + Math.floor(Math.random() * 2);
  const STOP_SIGNAL_FREQUENCIES = [880, 660, 880, 660, 1047];
  const STOP_SIGNAL_PEAK_GAIN = 0.34;
  const HH_LOGO = 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgZmlsbD0ibm9uZSI+PGcgY2xpcC1wYXRoPSJ1cmwoI2EpIj48cGF0aCBmaWxsPSIjRkYwMDAyIiBkPSJNMjAgNDBjMTEuMDQ2IDAgMjAtOC45NTQgMjAtMjBTMzEuMDQ2IDAgMjAgMCAwIDguOTU0IDAgMjBzOC45NTQgMjAgMjAgMjAiLz48cGF0aCBmaWxsPSIjZmZmIiBkPSJNMjkuNzMgMTcuMDVjLS42MDUtLjYyNC0xLjQ2NS0uOTY1LTIuNTE1LS45NjUtMS4zMDUgMC0yLjMwNy41My0yLjg4NCAxLjUyM1YxMi42OGgtMy4wMjZ2MTMuNTA0aDMuMDI2di00Ljc0OGMwLTEuMTA2LjIyNy0xLjgxNS41NjgtMi4yMzEuMzMtLjQxNi43OTQtLjU3NyAxLjI5NS0uNTc3LjQ0NSAwIC43OTQuMTQyIDEuMDQuMzk3LjI0Ni4yNjUuMzg4LjY3Mi4zODggMS4yMzl2NS45MWgzLjAyNnYtNi41MDZjMC0xLjEwNi0uMzIyLTIuMDA1LS45MTctMi42Mm0tMTMuNTMyLS45NjNjLTEuMzA1IDAtMi4zMDguNTMtMi44ODQgMS41MjNWMTIuNjhoLTMuMDI2djEzLjUwNGgzLjAyNnYtNC43NDhjMC0xLjEwNi4yMjYtMS44MTUuNTY3LTIuMjMxLjMzLS40MTYuNzk0LS41NzcgMS4yOTYtLjU3Ny40NDQgMCAuNzk0LjE0MiAxLjA0LjM5Ny4yNDUuMjY1LjM4Ny42NzIuMzg3IDEuMjM5djUuOTFoMy4wMjZ2LTYuNTA2YzAtMS4xMDYtLjMyMS0yLjAwNS0uOTI2LTIuNjI5LS41OTYtLjYyNC0xLjQ1Ny0uOTU1LTIuNTA2LS45NTUiLz48L2c+PGRlZnM+PGNsaXBQYXRoIGlkPSJhIj48cGF0aCBmaWxsPSIjZmZmIiBkPSJNMCAwaDQwdjQwSDB6Ii8+PC9jbGlwUGF0aD48L2RlZnM+PC9zdmc+';
  // Bootstrap Icons 1.11.3 (MIT), встроены как data URI: виджет не зависит от CDN.
  const ICONS = {
    'dash-lg': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktZGFzaC1sZyIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0yIDhhLjUuNSAwIDAgMSAuNS0uNWgxMWEuNS41IDAgMCAxIDAgMWgtMTFBLjUuNSAwIDAgMSAyIDgiLz4KPC9zdmc+',
    'arrows-angle-expand': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktYXJyb3dzLWFuZ2xlLWV4cGFuZCIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik01LjgyOCAxMC4xNzJhLjUuNSAwIDAgMC0uNzA3IDBsLTQuMDk2IDQuMDk2VjExLjVhLjUuNSAwIDAgMC0xIDB2My45NzVhLjUuNSAwIDAgMCAuNS41SDQuNWEuNS41IDAgMCAwIDAtMUgxLjczMmw0LjA5Ni00LjA5NmEuNS41IDAgMCAwIDAtLjcwN200LjM0NC00LjM0NGEuNS41IDAgMCAwIC43MDcgMGw0LjA5Ni00LjA5NlY0LjVhLjUuNSAwIDEgMCAxIDBWLjUyNWEuNS41IDAgMCAwLS41LS41SDExLjVhLjUuNSAwIDAgMCAwIDFoMi43NjhsLTQuMDk2IDQuMDk2YS41LjUgMCAwIDAgMCAuNzA3Ii8+Cjwvc3ZnPg==',
    'play-fill': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktcGxheS1maWxsIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Im0xMS41OTYgOC42OTctNi4zNjMgMy42OTJjLS41NC4zMTMtMS4yMzMtLjA2Ni0xLjIzMy0uNjk3VjQuMzA4YzAtLjYzLjY5Mi0xLjAxIDEuMjMzLS42OTZsNi4zNjMgMy42OTJhLjgwMi44MDIgMCAwIDEgMCAxLjM5MyIvPgo8L3N2Zz4=',
    'pause-fill': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktcGF1c2UtZmlsbCIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBkPSJNNS41IDMuNUExLjUgMS41IDAgMCAxIDcgNXY2YTEuNSAxLjUgMCAwIDEtMyAwVjVhMS41IDEuNSAwIDAgMSAxLjUtMS41bTUgMEExLjUgMS41IDAgMCAxIDEyIDV2NmExLjUgMS41IDAgMCAxLTMgMFY1YTEuNSAxLjUgMCAwIDEgMS41LTEuNSIvPgo8L3N2Zz4=',
    'arrow-repeat': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktYXJyb3ctcmVwZWF0IiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Ik0xMS41MzQgN2gzLjkzMmEuMjUuMjUgMCAwIDEgLjE5Mi40MWwtMS45NjYgMi4zNmEuMjUuMjUgMCAwIDEtLjM4NCAwbC0xLjk2Ni0yLjM2YS4yNS4yNSAwIDAgMSAuMTkyLS40MW0tMTEgMmgzLjkzMmEuMjUuMjUgMCAwIDAgLjE5Mi0uNDFMMi42OTIgNi4yM2EuMjUuMjUgMCAwIDAtLjM4NCAwTC4zNDIgOC41OUEuMjUuMjUgMCAwIDAgLjUzNCA5Ii8+CiAgPHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNOCAzYy0xLjU1MiAwLTIuOTQuNzA3LTMuODU3IDEuODE4YS41LjUgMCAxIDEtLjc3MS0uNjM2QTYuMDAyIDYuMDAyIDAgMCAxIDEzLjkxNyA3SDEyLjlBNSA1IDAgMCAwIDggM00zLjEgOWE1LjAwMiA1LjAwMiAwIDAgMCA4Ljc1NyAyLjE4Mi41LjUgMCAxIDEgLjc3MS42MzZBNi4wMDIgNi4wMDIgMCAwIDEgMi4wODMgOXoiLz4KPC9zdmc+',
    'list-ul': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktbGlzdC11bCIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik01IDExLjVhLjUuNSAwIDAgMSAuNS0uNWg5YS41LjUgMCAwIDEgMCAxaC05YS41LjUgMCAwIDEtLjUtLjVtMC00YS41LjUgMCAwIDEgLjUtLjVoOWEuNS41IDAgMCAxIDAgMWgtOWEuNS41IDAgMCAxLS41LS41bTAtNGEuNS41IDAgMCAxIC41LS41aDlhLjUuNSAwIDAgMSAwIDFoLTlhLjUuNSAwIDAgMS0uNS0uNW0tMyAxYTEgMSAwIDEgMCAwLTIgMSAxIDAgMCAwIDAgMm0wIDRhMSAxIDAgMSAwIDAtMiAxIDEgMCAwIDAgMCAybTAgNGExIDEgMCAxIDAgMC0yIDEgMSAwIDAgMCAwIDIiLz4KPC9zdmc+',
    'journal-text': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktam91cm5hbC10ZXh0IiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Ik01IDEwLjVhLjUuNSAwIDAgMSAuNS0uNWgyYS41LjUgMCAwIDEgMCAxaC0yYS41LjUgMCAwIDEtLjUtLjVtMC0yYS41LjUgMCAwIDEgLjUtLjVoNWEuNS41IDAgMCAxIDAgMWgtNWEuNS41IDAgMCAxLS41LS41bTAtMmEuNS41IDAgMCAxIC41LS41aDVhLjUuNSAwIDAgMSAwIDFoLTVhLjUuNSAwIDAgMS0uNS0uNW0wLTJhLjUuNSAwIDAgMSAuNS0uNWg1YS41LjUgMCAwIDEgMCAxaC01YS41LjUgMCAwIDEtLjUtLjUiLz4KICA8cGF0aCBkPSJNMyAwaDEwYTIgMiAwIDAgMSAyIDJ2MTJhMiAyIDAgMCAxLTIgMkgzYTIgMiAwIDAgMS0yLTJ2LTFoMXYxYTEgMSAwIDAgMCAxIDFoMTBhMSAxIDAgMCAwIDEtMVYyYTEgMSAwIDAgMC0xLTFIM2ExIDEgMCAwIDAtMSAxdjFIMVYyYTIgMiAwIDAgMSAyLTIiLz4KICA8cGF0aCBkPSJNMSA1di0uNWEuNS41IDAgMCAxIDEgMFY1aC41YS41LjUgMCAwIDEgMCAxaC0yYS41LjUgMCAwIDEgMC0xem0wIDN2LS41YS41LjUgMCAwIDEgMSAwVjhoLjVhLjUgMCAwIDEgMCAxaC0yYS41LjUgMCAwIDEgMC0xem0wIDN2LS41YS41LjUgMCAwIDEgMSAwVjExaC41YS41LjUgMCAwIDEgMCAxaC0yYS41LjUgMCAwIDEgMC0xeiIvPgo8L3N2Zz4=',
    'skip-end-fill': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktc2tpcC1lbmQtZmlsbCIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBkPSJNMTIuNSA0YS41LjUgMCAwIDAtMSAwdjMuMjQ4TDUuMjMzIDMuNjEyQzQuNjkzIDMuMyA0IDMuNjc4IDQgNC4zMDh2Ny4zODRjMCAuNjMuNjkyIDEuMDEgMS4yMzMuNjk3TDExLjUgOC43NTNWMTJhLjUuNSAwIDAgMCAxIDB6Ii8+Cjwvc3ZnPg==',
    gear: 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktZ2VhciIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBkPSJNOCA0Ljc1NGEzLjI0NiAzLjI0NiAwIDEgMCAwIDYuNDkyIDMuMjQ2IDMuMjQ2IDAgMCAwIDAtNi40OTJNNS43NTQgOGEyLjI0NiAyLjI0NiAwIDEgMSA0LjQ5MiAwIDIuMjQ2IDIuMjQ2IDAgMCAxLTQuNDkyIDAiLz4KICA8cGF0aCBkPSJNOS43OTYgMS4zNDNjLS41MjctMS43OS0zLjA2NS0xLjc5LTMuNTkyIDBsLS4wOTQuMzE5YS44NzMuODczIDAgMCAxLTEuMjU1LjUybC0uMjkyLS4xNmMtMS42NC0uODkyLTMuNDMzLjkwMi0yLjU0IDIuNTQxbC4xNTkuMjkyYS44NzMuODczIDAgMCAxLS41MiAxLjI1NWwtLjMxOS4wOTRjLTEuNzkuNTI3LTEuNzkgMy4wNjUgMCAzLjU5MmwuMzE5LjA5NGEuODczLjg3MyAwIDAgMSAuNTIgMS4yNTVsLS4xNi4yOTJjLS44OTIgMS42NC45MDEgMy40MzQgMi41NDEgMi41NGwuMjkyLS4xNTlhLjg3My44NzMgMCAwIDEgMS4yNTUuNTJsLjA5NC4zMTljLjUyNyAxLjc5IDMuMDY1IDEuNzkgMy41OTIgMGwuMDk0LS4zMTlhLjg3My44NzMgMCAwIDEgMS4yNTUtLjUybC4yOTIuMTZjMS42NC44OTMgMy40MzQtLjkwMiAyLjU0LTIuNTQxbC0uMTU5LS4yOTJhLjg3My44NzMgMCAwIDEgLjUyLTEuMjU1bC4zMTktLjA5NGMxLjc5LS41MjcgMS43OS0zLjA2NSAwLTMuNTkybC0uMzE5LS4wOTRhLjg3My44NzMgMCAwIDEtLjUyLTEuMjU1bC4xNi0uMjkyYy44OTMtMS42NC0uOTAyLTMuNDMzLTIuNTQxLTIuNTRsLS4yOTIuMTU5YS44NzMuODczIDAgMCAxLTEuMjU1LS41MnptLTIuNjMzLjI4M2MuMjQ2LS44MzUgMS40MjgtLjgzNSAxLjY3NCAwbC4wOTQuMzE5YTEuODczIDEuODczIDAgMCAwIDIuNjkzIDEuMTE1bC4yOTEtLjE2Yy43NjQtLjQxNSAxLjYuNDIgMS4xODQgMS4xODVsLS4xNTkuMjkyYTEuODczIDEuODczIDAgMCAwIDEuMTE2IDIuNjkybC4zMTguMDk0Yy44MzUuMjQ2LjgzNSAxLjQyOCAwIDEuNjc0bC0uMzE5LjA5NGExLjg3MyAxLjg3MyAwIDAgMC0xLjExNSAyLjY5M2wuMTYuMjkxYy40MTUuNzY0LS40MiAxLjYtMS4xODUgMS4xODRsLS4yOTEtLjE1OWExLjg3MyAxLjg3MyAwIDAgMC0yLjY5MyAxLjExNmwtLjA5NC4zMThjLS4yNDYuODM1LTEuNDI4LjgzNS0xLjY3NCAwbC0uMDk0LS4zMTlhMS44NzMgMS44NzMgMCAwIDAtMi42OTItMS4xMTVsLS4yOTIuMTZjLS43NjQuNDE1LTEuNi0uNDItMS4xODQtMS4xODVsLjE1OS0uMjkxQTEuODczIDEuODczIDAgMCAwIDEuOTQ1IDguOTNsLS4zMTktLjA5NGMtLjgzNS0uMjQ2LS44MzUtMS40MjggMC0xLjY3NGwuMzE5LS4wOTRBMS44NzMgMS44NzMgMCAwIDAgMy4wNiA0LjM3N2wtLjE2LS4yOTJjLS40MTUtLjc2NC40Mi0xLjYgMS4xODUtMS4xODRsLjI5Mi4xNTlhMS44NzMgMS44NzMgMCAwIDAgMi42OTItMS4xMTV6Ii8+Cjwvc3ZnPg==',
    'file-earmark-arrow-down': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktZmlsZS1lYXJtYXJrLWFycm93LWRvd24iIHZpZXdCb3g9IjAgMCAxNiAxNiI+CiAgPHBhdGggZD0iTTguNSA2LjVhLjUuNSAwIDAgMC0xIDB2My43OTNMNi4zNTQgOS4xNDZhLjUuNSAwIDEgMC0uNzA4LjcwOGwyIDJhLjUuNSAwIDAgMCAuNzA4IDBsMi0yYS41LjUgMCAwIDAtLjcwOC0uNzA4TDguNSAxMC4yOTN6Ii8+CiAgPHBhdGggZD0iTTE0IDE0VjQuNUw5LjUgMEg0YTIgMiAwIDAgMC0yIDJ2MTJhMiAyIDAgMCAwIDIgMmg4YTIgMiAwIDAgMCAyLTJNOS41IDNBMS41IDEuNSAwIDAgMCAxMSA0LjVoMlYxNGExIDEgMCAwIDEtMSAxSDRhMSAxIDAgMCAxLTEtMVYyYTEgMSAwIDAgMSAxLTFoNS41eiIvPgo8L3N2Zz4=',
    trash3: 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktdHJhc2gzIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Ik02LjUgMWgzYS41LjUgMCAwIDEgLjUuNXYxSDZ2LTFhLjUuNSAwIDAgMSAuNS0uNU0xMSAyLjV2LTFBMS41IDEuNSAwIDAgMCA5LjUgMGgtM0ExLjUgMS41IDAgMCAwIDUgMS41djFIMS41YS41LjUgMCAwIDAgMCAxaC41MzhsLjg1MyAxMC42NkEyIDIgMCAwIDAgNC44ODUgMTZoNi4yM2EyIDIgMCAwIDAgMS45OTQtMS44NGwuODUzLTEwLjY2aC41MzhhLjUuNSAwIDAgMCAwLTF6bTEuOTU4IDEtLjg0NiAxMC41OGExIDEgMCAwIDEtLjk5Ny45MmgtNi4yM2ExIDEgMCAwIDEtLjk5Ny0uOTJMMy4wNDIgMy41em0tNy40ODcgMWEuNS41IDAgMCAxIC41MjguNDdsLjUgOC41YS41LjUgMCAwIDEtLjk5OC4wNkw1IDUuMDNhLjUuNSAwIDAgMSAuNDctLjUzWm01LjA1OCAwYS41LjUgMCAwIDEgLjQ3LjUzbC0uNSA4LjVhLjUuNSAwIDEgMS0uOTk4LS4wNmwuNS04LjVhLjUuNSAwIDAgMSAuNTI4LS40N004IDQuNWEuNS41IDAgMCAxIC41LjV2OC41YS41LjUgMCAwIDEtMSAwVjVhLjUuNSAwIDAgMSAuNS0uNSIvPgo8L3N2Zz4=',
    'check2-circle': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktY2hlY2syLWNpcmNsZSIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBkPSJNMi41IDhhNS41IDUuNSAwIDAgMSA4LjI1LTQuNzY0LjUuNSAwIDAgMCAuNS0uODY2QTYuNSA2LjUgMCAxIDAgMTQuNSA4YS41LjUgMCAwIDAtMSAwIDUuNSA1LjUgMCAxIDEtMTEgMCIvPgogIDxwYXRoIGQ9Ik0xNS4zNTQgMy4zNTRhLjUuNSAwIDAgMC0uNzA4LS43MDhMOCA5LjI5MyA1LjM1NCA2LjY0NmEuNS41IDAgMSAwLS43MDguNzA4bDMgM2EuNS41IDAgMCAwIC43MDggMHoiLz4KPC9zdmc+',
    'arrow-right': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktYXJyb3ctcmlnaHQiIHZpZXdCb3g9IjAgMCAxNiAxNiI+CiAgPHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMSA4YS41LjUgMCAwIDEgLjUtLjVoMTEuNzkzbC0zLjE0Ny0zLjE0NmEuNS41IDAgMCAxIC43MDgtLjcwOGw0IDRhLjUuNSAwIDAgMSAwIC43MDhsLTQgNGEuNS41IDAgMCAxLS43MDgtLjcwOEwxMy4yOTMgOC41SDEuNUEuNS41IDAgMCAxIDEgOCIvPgo8L3N2Zz4=',
    'x-lg': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmkteC1sZyIgdmlld0JveD0iMCAwIDE2IDE2Ij4KICA8cGF0aCBkPSJNMi4xNDYgMi44NTRhLjUuNSAwIDEgMSAuNzA4LS43MDhMOCA3LjI5M2w1LjE0Ni01LjE0N2EuNS41IDAgMCAxIC43MDguNzA4TDguNzA3IDhsNS4xNDcgNS4xNDZhLjUuNSAwIDAgMS0uNzA4LjcwOEw4IDguNzA3bC01LjE0NiA1LjE0N2EuNS41IDAgMCAxLS43MDgtLjcwOEw3LjI5MyA4eiIvPgo8L3N2Zz4=',
    'exclamation-circle': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktZXhjbGFtYXRpb24tY2lyY2xlIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Ik04IDE1QTcgNyAwIDEgMSA4IDFhNyA3IDAgMCAxIDAgMTRtMCAxQTggOCAwIDEgMCA4IDBhOCA4IDAgMCAwIDAgMTYiLz4KICA8cGF0aCBkPSJNNy4wMDIgMTFhMSAxIDAgMSAxIDIgMCAxIDEgMCAwIDEtMiAwTTcuMSA0Ljk5NWEuOTA1LjkwNSAwIDEgMSAxLjggMGwtLjM1IDMuNTA3YS41NTIuNTUyIDAgMCAxLTEuMSAweiIvPgo8L3N2Zz4=',
    'shield-exclamation': 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgZmlsbD0iY3VycmVudENvbG9yIiBjbGFzcz0iYmkgYmktc2hpZWxkLWV4Y2xhbWF0aW9uIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgogIDxwYXRoIGQ9Ik01LjMzOCAxLjU5YTYxIDYxIDAgMCAwLTIuODM3Ljg1Ni40OC40OCAwIDAgMC0uMzI4LjM5Yy0uNTU0IDQuMTU3LjcyNiA3LjE5IDIuMjUzIDkuMTg4YTEwLjcgMTAuNyAwIDAgMCAyLjI4NyAyLjIzM2MuMzQ2LjI0NC42NTIuNDIuODkzLjUzM3EuMTguMDg1LjI5My4xMThhMSAxIDAgMCAwIC4xMDEuMDI1IDEgMSAwIDAgMCAuMS0uMDI1cS4xMTQtLjAzNC4yOTQtLjExOGMuMjQtLjExMy41NDctLjI5Ljg5My0uNTMzYTEwLjcgMTAuNyAwIDAgMCAyLjI4Ny0yLjIzM2MxLjUyNy0xLjk5NyAyLjgwNy01LjAzMSAyLjI1My05LjE4OGEuNDguNDggMCAwIDAtLjMyOC0uMzljLS42NTEtLjIxMy0xLjc1LS41Ni0yLjgzNy0uODU1QzkuNTUyIDEuMjkgOC41MzEgMS4wNjcgOCAxLjA2N2MtLjUzIDAtMS41NTIuMjIzLTIuNjYyLjUyNHpNNS4wNzIuNTZDNi4xNTcuMjY1IDcuMzEgMCA4IDBzMS44NDMuMjY1IDIuOTI4LjU2YzEuMTEuMyAyLjIyOS42NTUgMi44ODcuODdhMS41NCAxLjU0IDAgMCAxIDEuMDQ0IDEuMjYyYy41OTYgNC40NzctLjc4NyA3Ljc5NS0yLjQ2NSA5Ljk5YTExLjggMTEuOCAwIDAgMS0yLjUxNyAyLjQ1MyA3IDcgMCAwIDEtMS4wNDguNjI1Yy0uMjguMTMyLS41ODEuMjQtLjgyOS4yNHMtLjU0OC0uMTA4LS44MjktLjI0YTcgNyAwIDAgMS0xLjA0OC0uNjI1IDExLjggMTEuOCAwIDAgMS0yLjUxNy0yLjQ1M0MxLjkyOCAxMC40ODcuNTQ1IDcuMTY5IDEuMTQxIDIuNjkyQTEuNTQgMS41NCAwIDAgMSAyLjE4NSAxLjQzIDYzIDYzIDAgMCAxIDUuMDcyLjU2Ii8+CiAgPHBhdGggZD0iTTcuMDAxIDExYTEgMSAwIDEgMSAyIDAgMSAxIDAgMCAxLTIgME03LjEgNC45OTVhLjkwNS45MDUgMCAxIDEgMS44IDBsLS4zNSAzLjUwN2EuNTUzLjU1MyAwIDAgMS0xLjEgMHoiLz4KPC9zdmc+',
  };
  const icon = (name) => `<span class="codex-icon" aria-hidden="true" style="--codex-icon:url(data:image/svg+xml;base64,${ICONS[name]})"></span>`;
  const APPLICATION_PROFILES = {};

  // User mappings live in browser storage, separately from application history.
  function defaultSettings() {
    const resumes = [...new Map(Object.values(APPLICATION_PROFILES)
      .map((profile) => [profile.id, { id: profile.id, title: profile.title }])).values()];
    return {
      version: 1,
      searches: TARGET_SEARCHES.map((search) => {
        const profile = APPLICATION_PROFILES[search.profile];
        return {
          ...search,
          enabled: true,
          resumeId: profile.id,
          resumeTitle: profile.title,
          letter: profile.letter,
        };
      }),
      resumes,
      submissionMinSeconds: DEFAULT_SUBMISSION_MIN_SECONDS,
      submissionMaxSeconds: DEFAULT_SUBMISSION_MAX_SECONDS,
      titleExclusions: [...DEFAULT_TITLE_EXCLUSIONS],
      salaryAnswer: '',
      coverLetterMode: DEFAULT_COVER_LETTER_MODE,
      updatedAt: new Date().toISOString(),
    };
  }

  function deletedSearchesLast(searches) {
    return [
      ...searches.filter((search) => !search.deletedOnHh),
      ...searches.filter((search) => search.deletedOnHh),
    ];
  }

  function loadSettings() {
    try {
      const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (stored?.version === 1 && Array.isArray(stored.searches)) {
        return { ...stored, searches: deletedSearchesLast(stored.searches),
          resumes: Array.isArray(stored.resumes) ? stored.resumes : [],
          titleExclusions: normalizeTitleExclusions(stored.titleExclusions ?? DEFAULT_TITLE_EXCLUSIONS),
          salaryAnswer: typeof stored.salaryAnswer === 'string' ? stored.salaryAnswer.trim() : '',
          coverLetterMode: stored.coverLetterMode === 'required' ? 'required' : DEFAULT_COVER_LETTER_MODE,
          ...submissionIntervalSettings(stored) };
      }
    } catch {
      // Keep the migration defaults available if local storage was damaged.
    }
    return defaultSettings();
  }

  function saveSettings(settings) {
    Object.assign(settings, submissionIntervalSettings(settings));
    settings.titleExclusions = normalizeTitleExclusions(settings.titleExclusions);
    settings.salaryAnswer = typeof settings.salaryAnswer === 'string' ? settings.salaryAnswer.trim() : '';
    settings.coverLetterMode = settings.coverLetterMode === 'required' ? 'required' : DEFAULT_COVER_LETTER_MODE;
    settings.searches = deletedSearchesLast(settings.searches);
    settings.updatedAt = new Date().toISOString();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (typeof document.getElementById === 'function') renderPanel(loadState());
  }

  function settingsView() {
    try { return sessionStorage.getItem(SETTINGS_VIEW_KEY) || 'main'; }
    catch { return 'main'; }
  }

  function setSettingsView(value) {
    pendingDeleteSearchId = '';
    try { sessionStorage.setItem(SETTINGS_VIEW_KEY, value); }
    catch { /* The main widget remains usable without session storage. */ }
    renderPanel(loadState());
  }

  function settingsTab() {
    try { return sessionStorage.getItem(SETTINGS_TAB_KEY) === 'general' ? 'general' : 'mapping'; }
    catch { return 'mapping'; }
  }

  function setSettingsTab(value) {
    try { sessionStorage.setItem(SETTINGS_TAB_KEY, value === 'general' ? 'general' : 'mapping'); }
    catch { /* Вкладка по умолчанию остаётся доступной без sessionStorage. */ }
    renderPanel(loadState());
  }

  function configuredSearches(settings = loadSettings()) {
    return settings.searches.filter((search) => search.enabled && !search.deletedOnHh);
  }

  let pendingDeleteSearchId = '';
  let settingsListScrollTop = 0;

  function deleteRetiredSearch(id) {
    const settings = loadSettings();
    const index = settings.searches.findIndex((search) => search.id === id && search.deletedOnHh);
    if (index < 0) return false;
    settings.searches.splice(index, 1);
    saveSettings(settings);
    return true;
  }

  function settingsAreComplete(search) {
    return Boolean(search?.resumeId && normalizeText(search.resumeTitle)
      && normalizeLetterText(search.letter));
  }

  function coverLetterMode(settings = loadSettings()) {
    return settings.coverLetterMode === 'required' ? 'required' : DEFAULT_COVER_LETTER_MODE;
  }

  function normalizeTitleExclusions(value) {
    const entries = Array.isArray(value) ? value : String(value || '').split(/[\n,;]+/);
    return [...new Set(entries.map((entry) => normalizeText(entry).toLowerCase().replaceAll('ё', 'е'))
      .filter(Boolean))].slice(0, 100);
  }

  function excludedTitleTerm(title, settings = loadSettings()) {
    const normalized = normalizeText(title).toLowerCase().replaceAll('ё', 'е');
    return normalizeTitleExclusions(settings.titleExclusions).find((term) => normalized.includes(term)) || '';
  }

  function submissionIntervalSettings(settings) {
    const min = Number(settings?.submissionMinSeconds);
    const max = Number(settings?.submissionMaxSeconds);
    const submissionMinSeconds = Number.isInteger(min) && min >= 5 && min <= 600
      ? min : DEFAULT_SUBMISSION_MIN_SECONDS;
    const submissionMaxSeconds = Number.isInteger(max) && max >= submissionMinSeconds && max <= 600
      ? max : Math.max(submissionMinSeconds, DEFAULT_SUBMISSION_MAX_SECONDS);
    return { submissionMinSeconds, submissionMaxSeconds };
  }

  const emptyState = () => ({
    version: 1,
    scriptRevision: SCRIPT_REVISION,
    running: false,
    mode: 'apply',
    phase: 'idle',
    searches: [],
    searchIndex: 0,
    panelSearchName: '',
    searchUrl: '',
    page: 0,
    maxPage: null,
    queue: [],
    current: null,
    freshQueue: [],
    resumeQueue: [],
    savedQueue: [],
    manualReviewQueue: [],
    manualReviewCurrent: null,
    manualReviewPaused: false,
    resumeLift: null,
    lastResumeLift: null,
    knownVacancies: {},
    observedBySearch: {},
    candidatesBySearch: {},
    candidateTrackingActive: false,
    priorApplicationRechecks: {},
    seen: {},
    sent: [],
    sentSinceChatOpen: 0,
    nextChatOpenAfterSent: 0,
    chatOpenCount: 0,
    chatOpenStatus: '',
    notificationSentCount: 0,
    nextNotificationOpenAtSentCount: null,
    notificationOpenCount: 0,
    notificationOpenStatus: '',
    skipped: [],
    errors: [],
    dailyLimit: null,
    dailyLimitDetectedAt: '',
    dailyLimitMessage: '',
    captchaActive: false,
    captchaDetectedAt: '',
    captchaClearedAt: '',
    captchaUrl: '',
    captchaEvidence: '',
    captchaEvents: [],
    captchaTotal: 0,
    lastSubmissionAt: '',
    nextSubmissionAt: '',
    lastAction: 'Нажмите «Лайв режим» или «Собрать в очередь» с любой страницы HH',
    updatedAt: new Date().toISOString(),
  });

  function loadState() {
    try {
      let value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!value) {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_FRESH_STORAGE_KEY) || 'null');
        if (legacy?.version === 1) {
          value = {
            ...legacy,
            running: false,
            dailyLimit: null,
            dailyLimitDetectedAt: '',
            dailyLimitMessage: '',
            lastAction: 'Состояние перенесено в версию 1.0.7 — готово к продолжению',
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
        }
      }
      if (!value || value.version !== 1) return emptyState();
      const state = { ...emptyState(), ...value };
      if (Number(state.scriptRevision || 0) < SCRIPT_REVISION) {
        const restoredManualReview = [...(state.manualReviewQueue || [])];
        const keptSkipped = [];
        for (const row of state.skipped || []) {
          const seenResult = state.seen?.[row.id];
          if (row.id && row.reason === 'обязательные вопросы работодателя'
            && seenResult?.reason === 'обязательные вопросы работодателя') {
            const target = targetSearch(row.searchName || '', '');
            restoredManualReview.push({
              id: row.id,
              title: row.title || `Вакансия ${row.id}`,
              url: `https://hh.ru/vacancy/${row.id}`,
              responseUrl: '',
              searchName: row.searchName || '',
              savedSearchId: target?.id || '',
              stage: 'manual-review',
              questions: [],
              reviewReason: 'обязательные вопросы работодателя',
              addedAt: row.at || new Date().toISOString(),
            });
            state.seen[row.id] = {
              kind: 'manual-review',
              reason: 'обязательные вопросы работодателя',
              at: row.at || new Date().toISOString(),
              title: row.title || '',
              searchName: row.searchName || '',
            };
          } else keptSkipped.push(row);
        }
        state.skipped = keptSkipped;
        state.manualReviewQueue = uniqueManualReviewItems(restoredManualReview);
        // HH sometimes shows a generic warning about questions on a form
        // containing only the cover-letter editor. Recheck those vacancies;
        // do not disturb entries that include an actual question.
        const falseQuestionEntries = state.manualReviewQueue.filter(genericQuestionNoticeOnly);
        state.manualReviewQueue = state.manualReviewQueue.filter((entry) => !genericQuestionNoticeOnly(entry));
        for (const entry of falseQuestionEntries) {
          if (state.seen?.[entry.id]?.kind === 'manual-review') delete state.seen[entry.id];
        }
        // Сохранённые поиски HH уже задают профессию и поиск по названию.
        // Возвращаем в обход все вакансии, ранее пропущенные только нашим
        // дополнительным фильтром заголовка. Остальные причины сохраняются.
        for (const [id, result] of Object.entries(state.seen || {})) {
          if (result.kind === 'skipped'
            && /^(?:нет маркет \/ market \/ CMO в заголовке:|заголовок не соответствует профилю [^:]+:)/.test(result.reason || '')) {
            delete state.seen[id];
          }
        }
        const knownVacancies = { ...(state.knownVacancies || {}) };
        const remember = (id, searchName = '') => {
          if (!id || knownVacancies[id]) return;
          knownVacancies[id] = {
            firstSeenAt: new Date().toISOString(),
            searchName,
          };
        };
        for (const [id, result] of Object.entries(state.seen || {})) {
          remember(id, result?.searchName || '');
        }
        for (const item of [
          state.current,
          ...(state.queue || []),
          ...(state.freshQueue || []),
          ...(state.resumeQueue || []),
        ]) {
          remember(item?.id, item?.searchName || '');
        }
        for (const ids of Object.values(state.observedBySearch || {})) {
          for (const id of Object.keys(ids || {})) remember(id);
        }

        const carried = uniqueQueueItems([
          state.current,
          ...falseQuestionEntries,
          ...(state.queue || []),
          ...(state.freshQueue || []),
          ...(state.resumeQueue || []),
          ...(state.savedQueue || []),
        ], state.seen || {});
        state.savedQueue = carried;

        state.scriptRevision = SCRIPT_REVISION;
        state.running = false;
        state.queue = [];
        state.current = null;
        state.freshQueue = [];
        state.resumeQueue = carried;
        state.searches = [];
        state.searchIndex = 0;
        state.searchUrl = '';
        state.phase = 'idle';
        state.knownVacancies = knownVacancies;
        state.lastAction = `Версия ${SCRIPT_VERSION}: очередь сохранена, проверьте интервал откликов и запустите проход. Общий хвост: ${carried.length}`;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      // Versions up to 1.0.3 could mistake this script's own panel text for
      // an HH notification. Clear only that recognizable false positive.
      if (/HH\s*·\s*новые из автопоисков/i.test(state.dailyLimitMessage || '')) {
        state.dailyLimitDetectedAt = '';
        state.dailyLimitMessage = '';
        if (/HH сообщил лимит/i.test(state.lastAction || '')) {
          state.lastAction = 'Ложное срабатывание детектора устранено — можно продолжать';
        }
      }
      state.savedQueue = uniqueQueueItems([
        ...(state.savedQueue || []),
        state.current,
        ...(state.queue || []),
        ...(state.freshQueue || []),
        ...(state.resumeQueue || []),
      ], state.seen || {});
      state.manualReviewQueue = uniqueManualReviewItems(state.manualReviewQueue || []);
      if (state.manualReviewCurrent) {
        state.manualReviewCurrent = uniqueManualReviewItems([state.manualReviewCurrent])[0] || null;
      }
      return state;
    } catch {
      return emptyState();
    }
  }

  function saveState(state) {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (state.running) renewRunOwnership();
    else releaseRunOwnership();
    scheduleLimitProgressRefresh(state);
    void syncScreenWakeLock(state);
    renderPanel(state);
  }

  let limitProgressTimer = null;
  function limitPushIsRecent(state, now = Date.now()) {
    const at = Date.parse(state.dailyLimitDetectedAt || '');
    return Number.isFinite(at) && at <= now && now - at < DAY_MS;
  }

  function dailyProgressState(state, now = Date.now()) {
    const recorded = sentToday(state, now);
    // The push confirms 200 only at the moment HH stops this run. A saved
    // timestamp is historical evidence, not proof that the rolling quota is
    // still exhausted after the user resumes or a different stop occurs.
    const pushConfirmed = limitPushIsRecent(state, now)
      && !state.running
      && /^Пауза: HH сообщил лимит(?: \d+)? откликов/.test(state.lastAction || '');
    const count = pushConfirmed ? HH_DAILY_DISPLAY_LIMIT : recorded;
    return {
      recorded,
      count,
      pushConfirmed,
      percent: Math.min(100, Math.floor((count / HH_DAILY_DISPLAY_LIMIT) * 100)),
    };
  }

  function scheduleLimitProgressRefresh(state) {
    if (limitProgressTimer !== null && typeof clearTimeout === 'function') {
      clearTimeout(limitProgressTimer);
      limitProgressTimer = null;
    }
    if (!limitPushIsRecent(state)) return;
    const expiresAt = Date.parse(state.dailyLimitDetectedAt) + DAY_MS;
    limitProgressTimer = setTimeout(() => {
      limitProgressTimer = null;
      if (settingsView() === 'main') renderPanel(loadState());
    }, Math.max(0, expiresAt - Date.now()) + 50);
  }

  let screenWakeLock = null;
  let screenWakeLockRequest = null;
  let screenWakeLockError = '';

  function shouldHoldScreenWakeLock(state) {
    if (state.captchaActive) return false;
    return state.running && ownsRun()
      || state.mode === 'manual-review' && Boolean(state.manualReviewCurrent) && !state.manualReviewPaused;
  }

  function screenWakeLockStatus(state) {
    if (typeof navigator === 'undefined' || !navigator.wakeLock?.request) return 'не поддерживается браузером';
    if (!shouldHoldScreenWakeLock(state)) return 'выключена — проход не активен';
    if (document.visibilityState !== 'visible') return 'недоступна — вкладка не видна';
    if (screenWakeLock && !screenWakeLock.released) return 'активна';
    return screenWakeLockError || 'запрашивается';
  }

  async function syncScreenWakeLock(state = loadState()) {
    const available = typeof navigator !== 'undefined' && Boolean(navigator.wakeLock?.request);
    const wanted = available && document.visibilityState === 'visible' && shouldHoldScreenWakeLock(state);
    if (!wanted) {
      const current = screenWakeLock;
      screenWakeLock = null;
      if (current && !current.released) {
        try { await current.release(); } catch { /* Браузер мог снять блокировку сам. */ }
      }
      return false;
    }
    if (screenWakeLock && !screenWakeLock.released) return true;
    if (screenWakeLockRequest) return screenWakeLockRequest;
    screenWakeLockRequest = navigator.wakeLock.request('screen')
      .then(async (sentinel) => {
        if (document.visibilityState !== 'visible' || !shouldHoldScreenWakeLock(loadState())) {
          await sentinel.release();
          return false;
        }
        screenWakeLock = sentinel;
        screenWakeLockError = '';
        sentinel.addEventListener('release', () => {
          if (screenWakeLock === sentinel) screenWakeLock = null;
        });
        return true;
      })
      .catch((error) => {
        screenWakeLockError = `ошибка: ${error?.message || error}`;
        return false;
      })
      .finally(() => { screenWakeLockRequest = null; });
    return screenWakeLockRequest;
  }

  function disableLegacyScript() {
    for (const key of [LEGACY_GENERAL_STORAGE_KEY, LEGACY_FRESH_STORAGE_KEY]) {
      try {
        const legacy = JSON.parse(localStorage.getItem(key) || 'null');
        if (legacy) {
          legacy.running = false;
          legacy.lastAction = 'Остановлен: активна изолированная версия свежих автопоисков 1.0.7';
          legacy.updatedAt = new Date().toISOString();
          localStorage.setItem(key, JSON.stringify(legacy));
        }
      } catch {
        // Повреждённое состояние старого скрипта не должно мешать новому.
      }
    }

    let style = document.getElementById(`${PANEL_ID}-legacy-guard`);
    if (!style) {
      style = document.createElement('style');
      style.id = `${PANEL_ID}-legacy-guard`;
      style.textContent = `#${LEGACY_GENERAL_PANEL_ID},#${LEGACY_FRESH_PANEL_ID}{display:none!important}`;
      (document.head || document.documentElement).appendChild(style);
    }
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const randomDelay = () => MIN_DELAY_MS
    + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1));

  function tabId() {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  }

  function runOwner() {
    try { return JSON.parse(localStorage.getItem(RUN_OWNER_KEY) || 'null'); }
    catch { return null; }
  }

  function claimRunOwnership(notify = true) {
    const owner = runOwner();
    if (owner?.id && owner.id !== tabId() && owner.until > Date.now()) {
      if (notify) showNotice('Проход уже работает в другой вкладке HH. Остановите его там перед запуском здесь.');
      return false;
    }
    localStorage.setItem(RUN_OWNER_KEY, JSON.stringify({ id: tabId(), until: Date.now() + 90000 }));
    return runOwner()?.id === tabId();
  }

  function ownsRun() {
    const owner = runOwner();
    return owner?.id === tabId() && owner.until > Date.now();
  }

  function renewRunOwnership() {
    if (!ownsRun()) return false;
    localStorage.setItem(RUN_OWNER_KEY, JSON.stringify({ id: tabId(), until: Date.now() + 90000 }));
    return true;
  }

  function releaseRunOwnership() {
    if (runOwner()?.id === tabId()) localStorage.removeItem(RUN_OWNER_KEY);
  }

  function nextSubmissionTime(now = Date.now(), settings = loadSettings()) {
    const { submissionMinSeconds, submissionMaxSeconds } = submissionIntervalSettings(settings);
    const seconds = submissionMinSeconds
      + Math.floor(Math.random() * (submissionMaxSeconds - submissionMinSeconds + 1));
    return new Date(now + seconds * 1000).toISOString();
  }

  function nextVacancyReadyTime(now = Date.now(), settings = loadSettings()) {
    const { submissionMinSeconds, submissionMaxSeconds } = submissionIntervalSettings(settings);
    const seconds = submissionMinSeconds
      + Math.floor(Math.random() * (submissionMaxSeconds - submissionMinSeconds + 1));
    // About 2.5 times shorter than the configured send-to-send interval.
    return new Date(now + seconds * 400).toISOString();
  }

  async function waitForVacancySlot(state, item) {
    if (!item.vacancyReadyAt) {
      item.vacancyReadyAt = nextVacancyReadyTime();
      state.current = item;
      setAction(state, `Пауза на вакансии до ${new Date(item.vacancyReadyAt).toLocaleTimeString()}: ${item.title}`);
    }
    const deadline = Date.parse(item.vacancyReadyAt) || 0;
    while (Date.now() < deadline) {
      const latest = loadState();
      if (!latest.running || latest.current?.id !== item.id || !ownsRun() || guardCaptcha(latest)) return false;
      const notice = observedDailyLimitNotice();
      if (notice) { pauseForDailyLimit(latest, notice); return false; }
      await sleep(Math.min(1000, deadline - Date.now()));
    }
    const latest = loadState();
    if (!latest.running || latest.current?.id !== item.id || !ownsRun() || guardCaptcha(latest)) return false;
    const notice = observedDailyLimitNotice();
    if (notice) { pauseForDailyLimit(latest, notice); return false; }
    return true;
  }

  async function waitForSubmissionSlot(state, item) {
    const deadline = Date.parse(state.nextSubmissionAt || '') || 0;
    let announced = false;
    while (Date.now() < deadline) {
      const latest = loadState();
      if (!latest.running || latest.current?.id !== item.id || !ownsRun() || guardCaptcha(latest)) return false;
      const notice = observedDailyLimitNotice();
      if (notice) { pauseForDailyLimit(latest, notice); return false; }
      if (!announced) {
        setAction(latest, `Пауза между откликами до ${new Date(deadline).toLocaleTimeString()}: ${item.title}`);
        announced = true;
      }
      await sleep(Math.min(1000, deadline - Date.now()));
    }
    const latest = loadState();
    if (!latest.running || latest.current?.id !== item.id || !ownsRun() || guardCaptcha(latest)) return false;
    const notice = observedDailyLimitNotice();
    if (notice) { pauseForDailyLimit(latest, notice); return false; }
    return true;
  }

  function recordSubmissionAttempt(state) {
    state.lastSubmissionAt = new Date().toISOString();
    state.nextSubmissionAt = nextSubmissionTime(Date.now());
    saveState(state);
  }

  function playAutomaticStopSignal() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const play = () => {
        const started = context.currentTime + 0.03;
        STOP_SIGNAL_FREQUENCIES.forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = started + (index * 0.28);
          oscillator.type = 'triangle';
          oscillator.frequency.setValueAtTime(frequency, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(STOP_SIGNAL_PEAK_GAIN, at + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(at);
          oscillator.stop(at + 0.25);
        });
        setTimeout(() => { try { void context.close(); } catch {} }, 1900);
      };
      if (context.state === 'suspended') void context.resume().then(play).catch(() => {});
      else play();
    } catch {
      // Звуковой сигнал не должен мешать сохранению безопасной паузы.
    }
  }

  function normalizeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function normalizeLetterText(value) {
    return String(value || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u00a0/g, ' ')
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function textOf(root = document.body) {
    const readableRoot = root?.body || root;
    return normalizeText(readableRoot?.innerText || '');
  }

  function vacancyPageTitle() {
    return textOf(document.querySelector('[data-qa="vacancy-title"], h1'));
  }

  function archivedVacancyReason(root = document) {
    const title = root.querySelector('[data-qa="vacancy-title"], h1');
    if (!title || !visible(title)) return '';
    const titleText = textOf(title);
    if (/в\s+архиве\s+с\s+\d/i.test(titleText)) return 'вакансия в архиве';
    const archiveHeading = [...root.querySelectorAll('h2, [data-qa*="archive"]')]
      .find((element) => visible(element) && /^вакансия\s+в\s+архиве$/i.test(textOf(element)));
    return archiveHeading ? 'вакансия в архиве' : '';
  }

  function unavailableVacancyReason(root = document) {
    const pageText = root === document && typeof NodeFilter !== 'undefined' && document.createTreeWalker
      ? visiblePageText() : textOf(root);
    return /вам\s+недоступна\s+эта\s+вакансия(?:[.!?]|\s|$)/i.test(pageText)
      ? 'вакансия недоступна на HH' : '';
  }

  function closedVacancyReason(root = document) {
    return unavailableVacancyReason(root) || archivedVacancyReason(root);
  }

  function isMarketingRoleTitle(value) {
    const title = normalizeText(value).toLowerCase()
      .replace(/маркет[\s-]*плейс[\p{L}\p{N}]*|market[\s-]*place[\p{L}\p{N}]*/gu, ' ')
      .replace(/(?:супер|гипер|мини|теле)[\s-]*маркет[\p{L}\p{N}]*|(?:super|hyper|mini)[\s-]*market[\p{L}\p{N}]*/gu, ' ');
    // Исключаются только слова про торговые площадки/магазины:
    // «Маркетолог маркетплейсов» всё ещё проходит по «маркетолог».
    return isPromotionRoleTitle(title) || /маркет|market/u.test(title)
      || /(?:^|[^\p{L}\p{N}_])cmo(?:$|[^\p{L}\p{N}_])/u.test(title);
  }

  function isPromotionRoleTitle(value) {
    return /(?:^|[^\p{L}\p{N}_])менеджер\s+по\s+продвижению(?:$|[^\p{L}\p{N}_])/iu.test(normalizeText(value));
  }

  function isCrmRoleTitle(value) {
    return /(?:^|[^\p{L}\p{N}_])(?:crm|срм)(?:$|[^\p{L}\p{N}_])/iu.test(normalizeText(value));
  }

  function isCommercialRoleTitle(value) {
    const title = normalizeText(value).toLowerCase();
    return /коммерческ[\p{L}]*\s+директор|директор\s+по\s+коммерц|commercial\s+director|chief\s+commercial\s+officer/iu.test(title)
      || /(?:^|[^\p{L}\p{N}_])cco(?:$|[^\p{L}\p{N}_])/u.test(title);
  }

  function isProductRoleTitle(value) {
    const title = normalizeText(value).toLowerCase().replaceAll('ё', 'е');
    return /(?:^|[^\p{L}\p{N}_])(?:продакт|product)[\s-]*(?:менеджер|manager)(?:$|[^\p{L}\p{N}_])/iu.test(title)
      || /(?:^|[^\p{L}\p{N}_])(?:менеджер|руководитель|владелец)\s+(?:по\s+)?продукт[а-я]*(?:$|[^\p{L}\p{N}_])/iu.test(title)
      || /(?:^|[^\p{L}\p{N}_])product\s+(?:owner|lead)(?:$|[^\p{L}\p{N}_])/iu.test(title);
  }

  function targetSearch(name = '', id = '') {
    const searches = loadSettings().searches;
    if (id) return searches.find((search) => search.id === String(id)
      || search.legacyIds?.includes(String(id))) || null;
    const normalized = normalizeText(name).toLowerCase().replaceAll('ё', 'е');
    return searches.find((search) => normalizeText(search.name).toLowerCase().replaceAll('ё', 'е') === normalized
      || search.legacyNames?.includes(normalized)) || null;
  }

  function profileKeyFor(item) {
    return targetSearch(item?.searchName, item?.savedSearchId)?.profile
      || '';
  }

  function profileFor(item) {
    const search = targetSearch(item?.searchName, item?.savedSearchId);
    if (!settingsAreComplete(search)) return null;
    return { id: search.resumeId, title: search.resumeTitle, letter: normalizeLetterText(search.letter) };
  }

  function isTargetRoleTitle(item) {
    // Профиль определяется сохранённым поиском; собственный whitelist не
    // сужает выдачу HH. Редактируемые исключения проверяют только заголовок.
    const search = targetSearch(item?.searchName, item?.savedSearchId);
    return Boolean(search?.enabled && settingsAreComplete(search)
      && !excludedTitleTerm(item?.title || ''));
  }

  function selectedResumeTitle(root = document) {
    if (!root) return null;
    return [...root.querySelectorAll('[data-qa="resume-title"]')].find(visible);
  }

  function resumeOption(profile, root = document) {
    const selector = `[role="option"][data-qa="magritte-select-option-${profile.id}"]`;
    const exactOptions = [...root.querySelectorAll(selector)];
    const exactVisible = exactOptions.find(visible);
    if (exactVisible) return exactVisible;

    // HH sometimes leaves a hidden copy of the previous popup in the DOM.
    // querySelector() then returns that stale copy even though the current,
    // visible option is present later in the document. Use the radio value as
    // a second stable anchor and always prefer a visible container.
    const radios = [...root.querySelectorAll(`input[type="radio"][value="${profile.id}"]`)];
    for (const radio of radios) {
      const container = radio.closest?.('[role="option"], label, [data-qa*="magritte-select-option-"]');
      if (container && visible(container)) return container;
    }
    return null;
  }

  function activatePickerTrigger(element) {
    if (!element) return;
    try { element.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch {}
    try { element.focus({ preventScroll: true }); } catch {}
    // Magritte cards used by the current HH resume picker react to the full
    // pointer/mouse gesture, not to HTMLElement.click() alone.
    if (typeof MouseEvent !== 'function') {
      element.click();
      return;
    }
    const mouseInit = { bubbles: true, cancelable: true, view: window, button: 0 };
    if (typeof PointerEvent === 'function') {
      element.dispatchEvent(new PointerEvent('pointerdown', {
        ...mouseInit, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true,
      }));
    }
    element.dispatchEvent(new MouseEvent('mousedown', { ...mouseInit, buttons: 1 }));
    if (typeof PointerEvent === 'function') {
      element.dispatchEvent(new PointerEvent('pointerup', {
        ...mouseInit, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true,
      }));
    }
    element.dispatchEvent(new MouseEvent('mouseup', { ...mouseInit, buttons: 0 }));
    element.dispatchEvent(new MouseEvent('click', { ...mouseInit, buttons: 0 }));
  }

  async function ensureApplicationResume(state, item, {
    allowPaused = false, rootForTitle = () => document,
  } = {}) {
    const profile = profileFor(item);
    if (!profile) {
      pauseForBlock(state, `для поиска «${item.searchName || item.savedSearchId}» не настроены резюме и письмо`);
      return false;
    }
    delete item.verifiedResumeId;
    let title = selectedResumeTitle(rootForTitle());
    let opener = title?.closest('button, [role="button"]');
    for (let attempt = 0; !opener && attempt < 40; attempt += 1) {
      if (!loadState().running && !allowPaused) return false;
      await sleep(200);
      title = selectedResumeTitle(rootForTitle());
      opener = title?.closest('button, [role="button"]');
    }
    if (!opener) {
      pauseForBlock(state, `не найден переключатель резюме «${profile.title}»; отклик не отправлен`);
      return false;
    }
    if (normalizeText(textOf(title)) === normalizeText(profile.title)) {
      item.verifiedResumeId = profile.id;
      return true;
    }
    setAction(state, `Проверяю резюме: ${profile.title}`);
    // The response form is painted before HH attaches the Magritte press
    // handlers. Clicking as soon as the title appears is therefore lost.
    await sleep(2200);
    if (!loadState().running && !allowPaused) return false;
    title = selectedResumeTitle(rootForTitle());
    opener = title?.closest('button, [role="button"]');
    if (!title || !opener) {
      pauseForBlock(state, `форма HH не завершила загрузку переключателя «${profile.title}»`);
      return false;
    }
    if (normalizeText(textOf(title)) === normalizeText(profile.title)) {
      item.verifiedResumeId = profile.id;
      return true;
    }
    let option = resumeOption(profile);
    // Do not toggle an already opened picker closed.
    // A real pointer click lands on the inner title, not on the outer
    // Magritte card. HH currently ignores a synthetic click targeted at the
    // outer card, so reproduce the actual target first.
    if (!option) title.click();
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (!loadState().running && !allowPaused) return false;
      const notice = observedDailyLimitNotice();
      if (notice) { pauseForDailyLimit(state, notice); return false; }
      option = resumeOption(profile);
      if (option) break;
      // The first click can be swallowed while HH hydrates the response form.
      if (attempt === 20 || attempt === 45) activatePickerTrigger(title);
      await sleep(150);
    }
    const radio = option?.querySelector('input[type="radio"]');
    // HH may append salary to the visible option label. The option and radio
    // both carry the stable resume hash, so compare IDs instead of full text.
    if (!option || !visible(option) || !radio || radio.value !== profile.id || radio.disabled) {
      pauseForBlock(state, `HH не предложил нужное резюме «${profile.title}»; отправка запрещена`);
      return false;
    }
    // Native radio activation produces the change event expected by the
    // controlled HH form more reliably than clicking the option wrapper.
    if (typeof radio.click === 'function') radio.click();
    else option.click();
    let selected = false;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      await sleep(150);
      if (!loadState().running && !allowPaused) return false;
      if (normalizeText(textOf(selectedResumeTitle(rootForTitle()))) === normalizeText(profile.title)) {
        selected = true;
        break;
      }
    }
    if (!selected) {
      pauseForBlock(state, 'HH не подтвердил выбор нужного резюме');
      return false;
    }
    item.verifiedResumeId = profile.id;
    return true;
  }

  function submissionPrepared(item) {
    const profile = profileFor(item);
    const mode = coverLetterMode();
    const expected = mode === 'always' || item.verifiedLetterRequired ? profile?.letter : '';
    return Boolean(profile && item.verifiedResumeId === profile.id
      && (item.verifiedLetterMode === mode || mode === 'always' && !item.verifiedLetterMode)
      && item.verifiedLetter === expected);
  }

  function escapeHtml(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function showNotice(message, tone = 'warning') {
    // Notifications now live in the widget's own alert slot. Remove a toast
    // left by an older installed revision so it cannot overlap the new panel.
    const legacyNotice = document.getElementById(NOTICE_ID);
    if (legacyNotice?.remove) legacyNotice.remove();
    if (panelIsCollapsed()) {
      try { localStorage.setItem(PANEL_COLLAPSED_KEY, 'false'); } catch {}
      renderPanel(loadState());
    }
    const alert = document.querySelector(`#${PANEL_ID} .codex-alert`);
    if (!alert) return;
    alert.classList.toggle('is-blocked', tone === 'error');
    alert.classList.toggle('is-ok', tone === 'ok');
    alert.innerHTML = `${tone === 'error' ? icon('exclamation-circle') : ''}<span>${escapeHtml(message)}</span>`;
  }

  function visible(element) {
    if (!(element instanceof Element)) return false;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0
      && rect.height > 0
      && style.visibility !== 'hidden'
      && style.display !== 'none';
  }

  function coverLetterEditor(root = document) {
    const exact = [...root.querySelectorAll([
      '[data-qa="vacancy-response-popup-form-letter-input"]',
      'textarea[data-qa*="letter-input"]',
      'textarea[name*="letter"]',
      '[contenteditable="true"][data-qa*="letter"]',
      '[role="textbox"][data-qa*="letter"]',
    ].join(','))].find(visible);
    if (exact) return exact;

    const direct = [...root.querySelectorAll('textarea, [contenteditable="true"], [role="textbox"]')]
      .filter((element) => visible(element)
        && !/^task_\d+/i.test(element.getAttribute('name') || ''));
    return direct.find((element) => /сопровод|cover.?letter|letter/i.test([
      element.getAttribute('data-qa'),
      element.getAttribute('name'),
      element.getAttribute('aria-label'),
      element.getAttribute('placeholder'),
      element.closest('[data-qa]')?.getAttribute('data-qa'),
      textOf(element.closest('label')),
      String(element.getAttribute('aria-labelledby') || '').split(/\s+/)
        .map((id) => textOf(document.getElementById?.(id))).join(' '),
    ].filter(Boolean).join(' '))) || null;
  }

  function editorValue(editor) {
    if (!editor) return '';
    return normalizeLetterText('value' in editor ? editor.value : editor.innerText || editor.textContent);
  }

  function setCoverLetterValue(editor, value, useInsertText = false) {
    const formattedValue = normalizeLetterText(value);
    editor.focus();
    let insertedByBrowser = false;
    if (editor.tagName === 'TEXTAREA') {
      if (useInsertText && typeof editor.select === 'function' && typeof document.execCommand === 'function') {
        editor.select();
        try { insertedByBrowser = document.execCommand('insertText', false, formattedValue); }
        catch { insertedByBrowser = false; }
      }
      if (!insertedByBrowser) {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
        if (setter) setter.call(editor, formattedValue);
        else editor.value = formattedValue;
      }
    } else {
      editor.replaceChildren();
      formattedValue.split('\n').forEach((line, index) => {
        if (index) editor.appendChild(document.createElement('br'));
        if (line) editor.appendChild(document.createTextNode(line));
      });
    }
    if (!insertedByBrowser) {
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: formattedValue,
      }));
    }
    editor.dispatchEvent(new Event('change', { bubbles: true }));
    if (typeof editor.blur === 'function') editor.blur();
    else editor.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  async function stabilizeCoverLetter(editor, value, isActive,
    rootForEditor = () => document.querySelector('main') || document) {
    const expected = normalizeLetterText(value);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (!isActive()) return null;
      const latestRoot = rootForEditor();
      if (!latestRoot) return null;
      editor = coverLetterEditor(latestRoot) || (editor?.isConnected ? editor : null);
      if (!editor) return null;
      if (editorValue(editor) === expected) return editor;
      setCoverLetterValue(editor, value, attempt === 1);
      await sleep(500 + attempt * 300);
    }
    if (!isActive()) return null;
    const latestRoot = rootForEditor();
    return latestRoot ? coverLetterEditor(latestRoot) : null;
  }

  async function waitForCoverLetterEditor(root = document, timeoutMs = 6000,
    rootForEditor = () => document.querySelector('main') || document) {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      // HH can replace <main> while hydrating the response form. A root
      // captured before that replacement no longer contains the textarea.
      const currentRoot = rootForEditor();
      const editor = currentRoot ? coverLetterEditor(currentRoot)
        || (root !== currentRoot && root?.isConnected ? coverLetterEditor(root) : null) : null;
      if (editor) return editor;
      await sleep(200);
    }
    return null;
  }

  function coverLetterIsRequired(root, editor = null) {
    if (!root) return false;
    if (editor && (editor.required || editor.getAttribute?.('required') !== null
      && editor.getAttribute?.('required') !== undefined
      || editor.getAttribute?.('aria-required') === 'true'
      || editor.getAttribute?.('data-required') === 'true'
      || editor.matches?.(':required'))) return true;
    const form = root.querySelector('#RESPONSE_MODAL_FORM_ID, form[name="vacancy_response"]') || root;
    const markers = [...form.querySelectorAll('label, [data-qa*="letter"], [data-qa*="cover"], [role="alert"]')];
    // HH renders "Сопроводительное письмо обязательное для этой вакансии"
    // as a plain leaf <div>, without required/aria-required or a data-qa marker.
    markers.push(...[...form.querySelectorAll('div, span, p')]
      .filter((element) => element.children.length === 0));
    if (editor?.id) markers.push(...[...root.querySelectorAll('label')]
      .filter((label) => label.getAttribute?.('for') === editor.id));
    if (editor?.parentElement) markers.push(editor.parentElement, editor.parentElement.parentElement);
    return markers.filter((element) => element && visible(element)).some((element) => {
      const label = normalizeText(textOf(element));
      return label.length <= 240 && /сопроводител|cover.?letter/i.test(label)
        && !/не\s*обязател|optional/i.test(label)
        && (/(?:сопроводител|cover.?letter).{0,65}(?:обязател|required)/i.test(label)
          || /(?:обязател|required).{0,65}(?:сопроводител|cover.?letter)/i.test(label)
          || /сопроводител.{0,25}\*/i.test(label));
    });
  }

  function coverLetterNeeded(root, editor, mode = coverLetterMode()) {
    return mode === 'always' || coverLetterIsRequired(root, editor)
      || coverLetterValidationError(root, editor);
  }

  function coverLetterValidationError(root, editor = null) {
    if (!root) return false;
    if (editor?.validity?.valueMissing && coverLetterIsRequired(root, editor)) return true;
    if (editor?.getAttribute?.('aria-invalid') === 'true'
      && coverLetterIsRequired(root, editor)) return true;
    return [...root.querySelectorAll('[role="alert"], [data-qa*="error"], [class*="error"]')]
      .filter(visible).some((element) => {
        const message = normalizeText(textOf(element));
        return message.length <= 240 && /сопроводител|cover.?letter/i.test(message)
          && /обязател|заполн|укаж|необходимо|required/i.test(message);
      });
  }

  async function prepareCoverLetterForForm(rootForEditor, profile, isActive, timeoutMs) {
    const mode = coverLetterMode();
    let main = rootForEditor();
    if (!main) return { status: 'missing-form' };
    let editor = await waitForCoverLetterEditor(main,
      mode === 'always' ? timeoutMs : Math.min(timeoutMs, 1500), rootForEditor);
    if (!isActive()) return { status: 'stopped' };
    main = rootForEditor();
    if (!main) return { status: 'missing-form' };
    const required = coverLetterNeeded(main, editor, mode);
    if (required && !editor) {
      const reveal = main.querySelector('[data-qa="vacancy-response-letter-toggle"], [data-qa="add-cover-letter"]')
        || elementByHtmlText('Добавить сопроводительное письмо', main)
        || elementByHtmlText('Добавить сопроводительное', main)
        || elementByHtmlText('Сопроводительное письмо', main)
        || elementByHtmlText('Написать письмо', main);
      if (reveal && !/сгенерировать/i.test(textOf(reveal))) {
        reveal.click();
        editor = await waitForCoverLetterEditor(main, 6000, rootForEditor);
        if (!isActive()) return { status: 'stopped' };
      }
    }
    main = rootForEditor();
    if (!main) return { status: 'missing-form' };
    editor = coverLetterEditor(main);
    if (required && editor && editorValue(editor) !== normalizeLetterText(profile.letter)) {
      editor = await stabilizeCoverLetter(editor, profile.letter, isActive, rootForEditor);
      if (!isActive()) return { status: 'stopped' };
    }
    main = rootForEditor();
    if (!main) return { status: 'missing-form' };
    editor = coverLetterEditor(main);
    if (required && !editor) return { status: 'missing-letter' };
    if (required && editorValue(editor) !== normalizeLetterText(profile.letter)) {
      return { status: 'unstable-letter' };
    }
    return { status: 'ready', mode, required, editor };
  }

  function buttonByText(label, root = document) {
    const normalizedLabel = label.toLowerCase();
    const candidates = [...root.querySelectorAll('button, [role="button"]')].filter(visible);
    return candidates.find((element) => textOf(element).toLowerCase() === normalizedLabel)
      || candidates.find((element) => textOf(element).toLowerCase().includes(normalizedLabel));
  }

  function responseSubmitButton(root = document, mode = 'standard') {
    const withoutTest = mode === 'without-test';
    const expected = withoutTest ? 'откликнуться без теста' : 'откликнуться';
    const selector = withoutTest
      ? '[data-qa="vacancy-response-link-no-questions"]'
      : '[data-qa="vacancy-response-submit-popup"]';
    return [...root.querySelectorAll(selector)].find((button) => visible(button)
      && textOf(button).toLowerCase() === expected)
      || (!withoutTest ? [...root.querySelectorAll('button, [role="button"]')]
        .find((button) => visible(button) && textOf(button).toLowerCase() === expected) : null);
  }

  function employerQuestionsFingerprint(root = document) {
    const form = root.querySelector('#RESPONSE_MODAL_FORM_ID') || root;
    return [...form.querySelectorAll('[data-qa="task-body"]')].filter(visible)
      .map((block) => `${textOf(block.querySelector('[data-qa="task-question"]'))}|${[
        ...block.querySelectorAll('[name^="task_"]')].filter(visible)
        .map((field) => field.getAttribute('name') || '').join(',')}`)
      .join('||');
  }

  function responseSubmissionRoute(mode, questionPlan, root = document) {
    if (questionPlan.kind !== 'manual') return 'standard';
    if (mode !== 'live' && mode !== 'apply') return 'manual';
    const form = root.querySelector('#RESPONSE_MODAL_FORM_ID') || root;
    const taskFields = [...form.querySelectorAll('[name^="task_"]')].filter(visible);
    const blocks = [...form.querySelectorAll('[data-qa="task-body"]')].filter(visible);
    const onlySalaryQuestion = taskFields.length === 1 && blocks.length === 1
      && isSalaryExpectationQuestion(textOf(blocks[0].querySelector('[data-qa="task-question"]')));
    const skipTest = responseSubmitButton(root, 'without-test');
    // HH may change question markup while keeping the explicit skip-test
    // button. Its presence, not the internal task selector, is decisive.
    return !onlySalaryQuestion && skipTest && !skipTest.disabled ? 'without-test' : 'manual';
  }

  function unconfirmedNoTestAttempt(item, root) {
    if (!root || !responseSubmitButton(root, 'without-test')) return false;
    if (item.submitMode === 'without-test') return true;
    // Recover an in-flight attempt saved by an older version, which did not
    // persist the chosen submit button.
    return !item.submitMode && employerQuestionPlan(root).kind === 'manual';
  }

  function countryConfirmationButton(root = document) {
    const relocationDialog = [...root.querySelectorAll('[role="alertdialog"], [role="dialog"]')]
      .find((dialog) => visible(dialog)
        && /вы откликаетесь на вакансию в другой стране/i.test(textOf(dialog)));
    const exact = relocationDialog?.querySelector('[data-qa="relocation-warning-confirm"]');
    if (exact && visible(exact)) return exact;
    const button = buttonByText('Всё равно откликнуться', root)
      || buttonByText('Все равно откликнуться', root);
    if (!button) return null;
    let contextNode = button.parentElement;
    for (let depth = 0; contextNode && contextNode !== document.body && depth < 10; depth += 1) {
      const context = textOf(contextNode);
      if (/непрямой работодатель|другой сайт|телеграм-канал/i.test(context)) return null;
      if (/друг(?:ой|ую)\s+стран|ваканси[юя]\s+в\s+друг/i.test(context)) return button;
      contextNode = contextNode.parentElement;
    }
    return null;
  }

  function responseConfirmationDialog(root = document) {
    const dialogs = [...root.querySelectorAll('[role="alertdialog"], [role="dialog"]')];
    for (const dialog of dialogs) {
      if (!visible(dialog) || dialog.querySelector('#RESPONSE_MODAL_FORM_ID')) continue;
      if (dialog.querySelector('[data-qa="task-body"], [name^="task_"], [data-qa*="captcha"]')) continue;
      const content = normalizeText(textOf(dialog)).toLowerCase();
      if (!/(?:отклик|ваканси|работодател)/i.test(content)
        || /капч|не робот|ответьте на вопросы|вопросы работодателя|24 час|не более 200 отклик|услови[яе] соглашени|оплатить|подписк/i.test(content)) continue;
      const buttons = [...dialog.querySelectorAll('button, [role="button"]')].filter((button) => {
        if (!visible(button) || button.disabled) return false;
        const rect = button.getBoundingClientRect();
        const top = document.elementFromPoint?.(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return !top || button === top || button.contains(top);
      });
      const button = buttons.find((candidate) => candidate.matches?.('[data-qa="relocation-warning-confirm"]'))
        || buttons.find((candidate) => /^(?:вс[её] равно откликнуться|откликнуться|продолжить(?: отклик)?|подтвердить(?: отклик)?|перейти к отклику|отправить отклик)$/i
          .test(normalizeText(textOf(candidate))));
      if (!button) continue;
      return { button, fingerprint: content.slice(0, 300) };
    }
    return null;
  }

  async function waitForResponseFormAfterNativeClick(state, item, { manual = false } = {}) {
    const active = () => manual ? manualReviewIsActive(item.id) : currentItemIsActive(item);
    const confirmed = new Set(item.preFormConfirmedDialogs || []);
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (!active() || guardCaptcha(state)) return 'stopped';
      const limit = observedDailyLimitNotice();
      if (limit) { pauseForDailyLimit(state, limit); return 'stopped'; }
      if (responseFormRoot(item)) return 'form';
      if (confirmedCurrentVacancyResponse()) return 'sent';
      const warning = responseConfirmationDialog();
      if (warning && !confirmed.has(warning.fingerprint)) {
        if (confirmed.size >= 4) return 'too-many-confirmations';
        // A warning before the form is not proof that HH selected the right
        // resume or letter. Those are checked afresh on the actual form.
        item.verifiedResumeId = '';
        item.verifiedLetter = '';
        item.verifiedLetterMode = '';
        item.verifiedLetterRequired = false;
        confirmed.add(warning.fingerprint);
        item.preFormConfirmedDialogs = [...confirmed];
        if (manual) state.manualReviewCurrent = item;
        else state.current = item;
        state.lastAction = `Подтверждаю предупреждение HH перед формой: ${item.title}`;
        saveState(state);
        if (!active() || guardCaptcha(state)) return 'stopped';
        warning.button.click();
      }
      if (attempt < 59) await sleep(200);
    }
    return 'timeout';
  }

  function isIndirectEmployer(root = document) {
    const pageText = textOf(root);
    return /непрямой работодатель/i.test(pageText)
      && /после\s+отклика[^.]{0,180}(?:другой\s+сайт|телеграм(?:-канал)?)/i.test(pageText);
  }

  function elementByHtmlText(label, root = document) {
    const normalizedLabel = normalizeText(label).toLowerCase();
    const elements = [...root.querySelectorAll('*')].filter(visible);
    const exactMatches = elements.filter((element) => textOf(element).toLowerCase() === normalizedLabel);
    const partialMatches = elements.filter((element) => {
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent || '')
        .join(' ');
      return normalizeText(ownText).toLowerCase().includes(normalizedLabel);
    });
    const matches = exactMatches.length ? exactMatches : partialMatches;
    const textElement = matches.find((element) => !matches.some(
      (other) => other !== element && element.contains(other),
    ));
    if (!textElement) return null;
    return textElement.closest(
      'button, a, [role="button"], input[type="button"], input[type="submit"], [tabindex]',
    ) || textElement;
  }

  function vacancyIdFromUrl(value) {
    return String(value || '').match(/\/vacancy\/(\d+)|[?&]vacancyId=(\d+)/)
      ?.slice(1)
      .find(Boolean) || '';
  }

  function validatedResponseUrl(value, vacancyId) {
    if (!value || !vacancyId) return '';
    try {
      const url = new URL(value, location.origin);
      return url.origin === location.origin
        && url.pathname === '/applicant/vacancy_response'
        && url.searchParams.getAll('vacancyId').length === 1
        && url.searchParams.get('vacancyId') === String(vacancyId) ? url.href : '';
    } catch { return ''; }
  }

  function responseUrlForItem(item, root = document) {
    // Рекомендации HH на той же странице содержат отклики на ДРУГИЕ ID.
    // Даже сохранённая ссылка могла попасть в очередь из такого блока.
    const links = [...root.querySelectorAll('a[href*="/applicant/vacancy_response"]')];
    return links.map((link) => validatedResponseUrl(link.href, item.id)).find(Boolean)
      || validatedResponseUrl(item.responseUrl, item.id);
  }

  function responseLinkForItem(item, root = document) {
    // Native HH click opens the response modal without leaving the vacancy.
    // Never click a recommendation or a one-click control with another ID.
    const links = [...root.querySelectorAll('a[href*="/applicant/vacancy_response"]')];
    const matching = links.filter((link) => validatedResponseUrl(link.href, item.id) && visible(link));
    return matching.find((link) => /vacancy-response-link-(?:top|bottom)/.test(
      link.getAttribute('data-qa') || '',
    )) || matching[0] || null;
  }

  function responseFormRoot(item) {
    if (!item?.id) return null;
    if (validatedResponseUrl(location.href, item.id)) {
      return document.querySelector('main') || document;
    }
    if (vacancyIdFromUrl(location.href) !== item.id) return null;
    return [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].find((dialog) => visible(dialog)
      && dialog.querySelector('#RESPONSE_MODAL_FORM_ID')) || null;
  }

  function priorApplicationReason(root = document) {
    const again = [...root.querySelectorAll('[data-qa="vacancy-response-link-top-again"]')].find(visible);
    if (again) return 'отклик уже был: HH предлагает отклик другим резюме';
    // Recommended vacancy cards have their own "Вы откликнулись" statuses.
    // They never establish the application state of the vacancy being viewed.
    const statuses = /^(?:вам отказали|вы откликнулись|отклик отправлен|резюме доставлено)[.!]?$/i;
    const status = [...root.querySelectorAll('span, div, p')].find((element) =>
      !element.closest(`#${PANEL_ID}, #${NOTICE_ID}`)
      && !element.closest('[data-qa="vacancy-serp__vacancy_responded"], [class*="vacancy-card"]')
      && visible(element) && statuses.test(textOf(element)));
    return status ? `отклик уже был: ${textOf(status)}` : '';
  }

  function confirmedCurrentVacancyResponse(root = document) {
    return /^отклик уже был: (?:HH предлагает отклик другим резюме|вы откликнулись|отклик отправлен|резюме доставлено)/i
      .test(priorApplicationReason(root));
  }

  function prepareResponseRecovery(item) {
    const attempts = Number(item.responseRecoveries || 0);
    if (attempts >= 1) return false;
    item.responseRecoveries = attempts + 1;
    item.responseUrl = '';
    item.stage = 'inspect';
    item.verifiedResumeId = '';
    item.verifiedLetter = '';
    item.verifiedLetterMode = '';
    item.verifiedLetterRequired = false;
    return true;
  }

  function prepareResponseAttempt(item, url) {
    const validated = validatedResponseUrl(url, item.id);
    if (!validated || Number(item.responseOpenAttempts || 0) >= 2) return false;
    item.responseOpenAttempts = Number(item.responseOpenAttempts || 0) + 1;
    item.responseUrl = validated;
    item.stage = 'response';
    item.preFormConfirmedDialogs = [];
    item.coverLetterRequiredRetries = 0;
    // A new native click may be intercepted before HH shows a form. Proof
    // from an earlier form must never authorize that warning's confirm button.
    item.verifiedResumeId = '';
    item.verifiedLetter = '';
    item.verifiedLetterMode = '';
    item.verifiedLetterRequired = false;
    return true;
  }

  function queueItemForRetry(item) {
    if (!item?.id || !item?.url) return null;
    return {
      ...item,
      stage: 'inspect',
      responseUrl: validatedResponseUrl(item.responseUrl, item.id),
      responseRecoveries: 0,
      responseOpenAttempts: 0,
      coverLetterRequiredRetries: 0,
      verifiedResumeId: '',
      verifiedLetter: '',
      verifiedLetterMode: '',
      verifiedLetterRequired: false,
    };
  }

  function uniqueQueueItems(items, seen = {}) {
    const unique = [];
    const ids = new Set();
    for (const raw of items || []) {
      const item = queueItemForRetry(raw);
      if (!item || seen[item.id] || ids.has(item.id)) continue;
      ids.add(item.id);
      unique.push(item);
    }
    return unique;
  }

  function byConfiguredPriority(items) {
    const order = new Map(configuredSearches().map((search, index) => [search.id, index]));
    return items.map((item, index) => ({ item, index })).sort((left, right) => {
      const leftId = targetSearch(left.item.searchName, left.item.savedSearchId)?.id;
      const rightId = targetSearch(right.item.searchName, right.item.savedSearchId)?.id;
      return (order.get(leftId) ?? Number.MAX_SAFE_INTEGER)
        - (order.get(rightId) ?? Number.MAX_SAFE_INTEGER) || left.index - right.index;
    }).map(({ item }) => item);
  }

  function uniqueManualReviewItems(items) {
    const unique = [];
    const ids = new Set();
    for (const raw of items || []) {
      if (!raw?.id || ids.has(String(raw.id))) continue;
      // A saved HH search can be recreated with a new ID but the same exact
      // name. Only manual-review entries may safely fall back to that name;
      // ordinary queue entries still require a matching saved-search ID.
      const target = targetSearch(raw.searchName || '', raw.savedSearchId || '')
        || (raw.searchName ? targetSearch(raw.searchName, '') : null);
      ids.add(String(raw.id));
      unique.push({
        ...raw,
        id: String(raw.id),
        title: raw.title || `Вакансия ${raw.id}`,
        url: raw.url || `https://hh.ru/vacancy/${raw.id}`,
        responseUrl: validatedResponseUrl(raw.responseUrl, raw.id),
        searchName: target?.name || raw.searchName || '',
        savedSearchId: target?.id || raw.savedSearchId || '',
        stage: 'manual-review',
        questions: Array.isArray(raw.questions) ? raw.questions : [],
        reviewReason: raw.reviewReason || 'обязательные вопросы работодателя',
        addedAt: raw.addedAt || new Date().toISOString(),
      });
    }
    return unique;
  }

  function pendingIds(state) {
    return new Set([
      ...(state.queue || []),
      ...(state.freshQueue || []),
      ...(state.resumeQueue || []),
      ...(state.savedQueue || []),
      ...(state.manualReviewQueue || []),
      state.manualReviewCurrent,
      state.current,
    ].filter(Boolean).map((item) => item.id));
  }

  function rememberVacancy(state, id, searchName = '') {
    if (!id) return false;
    if (!state.knownVacancies) state.knownVacancies = {};
    const isNew = !state.knownVacancies[id];
    if (isNew) {
      state.knownVacancies[id] = {
        firstSeenAt: new Date().toISOString(),
        searchName,
      };
    }
    return isNew;
  }

  function finalizeCollectedQueues(state) {
    const fresh = byConfiguredPriority(uniqueQueueItems(state.freshQueue, state.seen));
    const freshIds = new Set(fresh.map((item) => item.id));
    const resume = byConfiguredPriority(uniqueQueueItems(state.resumeQueue, state.seen)
      .filter((item) => !freshIds.has(item.id)));
    state.queue = [...fresh, ...resume];
    state.freshQueue = [];
    state.resumeQueue = [];
    state.current = null;
    return { fresh: fresh.length, resume: resume.length, total: state.queue.length };
  }

  function isAutosearchPage() {
    return location.pathname === '/applicant/autosearch.xml'
      || location.pathname === '/applicant/autosearch'
      || (location.pathname === '/applicant/favorites'
        && new URLSearchParams(location.search).get('tab') === 'searches');
  }

  function isSearchPage() {
    return location.pathname === '/search/vacancy';
  }

  function isResponsePage() {
    return location.pathname === '/applicant/vacancy_response';
  }

  function currentSearch(state) {
    return state.searches[state.searchIndex] || null;
  }

  function searchKey(search) {
    const base = search?.savedSearchId || search?.name || 'unknown';
    return `${base}:${search?.scope || search?.source || 'all'}`;
  }

  function parseCount(value) {
    const match = normalizeText(value).match(/\d[\d\s]*/);
    return match ? Number(match[0].replace(/\s/g, '')) : 0;
  }

  function isFreshLink(link) {
    const label = textOf(link).toLowerCase();
    return /\d[\d\s]*\s+нов[а-яё]*\s+ваканси/i.test(label)
      && String(link.href || '').includes('/search/vacancy');
  }

  function findAutosearchCard(titleNode) {
    let element = titleNode;
    while (element && element !== document.body) {
      const titles = element.querySelectorAll('[data-qa="autosearch__title"], h2');
      const searchLinks = element.querySelectorAll('a[href*="/search/vacancy"]');
      if (titles.length === 1 && searchLinks.length) return element;
      element = element.parentElement;
    }
    return null;
  }

  function findFavoritesSearchCard(checkbox) {
    let element = checkbox;
    while (element && element !== document.body) {
      const checkboxes = element.querySelectorAll('[data-qa="favorites-saved-search-checkbox"]');
      const searchLinks = element.querySelectorAll('a[data-qa^="favorites-saved-search-counter-"][href*="/search/vacancy"]');
      if (checkboxes.length === 1 && searchLinks.length) return element;
      element = element.parentElement;
    }
    return null;
  }

  function prepareAutosearchUrl(value) {
    const url = new URL(value, location.origin);
    url.pathname = '/search/vacancy';
    url.searchParams.delete('page');
    url.searchParams.delete('search_session_id');
    url.searchParams.set('order_by', 'publication_time');
    url.searchParams.set('items_on_page', '100');
    url.searchParams.set('L_is_autosearch', 'true');
    url.searchParams.set('hhtmFrom', 'vacancy_autosearch_list');
    return url.href;
  }

  function discoverSavedSearches() {
    const byId = new Map();

    // Новая страница /applicant/favorites?tab=searches.
    for (const checkbox of document.querySelectorAll('[data-qa="favorites-saved-search-checkbox"]')) {
      const name = normalizeText(checkbox.getAttribute('aria-label'));
      const card = findFavoritesSearchCard(checkbox);
      if (!card) continue;
      const freshLink = card.querySelector('a[data-qa="favorites-saved-search-counter-new"][href*="/search/vacancy"]');
      const allLink = [...card.querySelectorAll('a[href*="/search/vacancy"]')]
        .find((link) => link !== freshLink);
      const search = savedSearchFromLinks(name, freshLink, allLink);
      if (search.savedSearchId && !byId.has(search.savedSearchId)) {
        byId.set(search.savedSearchId, search);
      }
    }

    // Запасной разбор прежней страницы /applicant/autosearch.xml.
    const titleNodes = [...document.querySelectorAll('[data-qa="autosearch__title"], main h2')];

    for (const titleNode of titleNodes) {
      const name = normalizeText(titleNode.innerText);
      const card = findAutosearchCard(titleNode);
      if (!card) continue;
      const searchLinks = [...card.querySelectorAll('a[href*="/search/vacancy"]')];
      const freshLink = searchLinks.find(isFreshLink);
      const allLink = searchLinks.find((link) => link !== freshLink);
      const search = savedSearchFromLinks(name, freshLink, allLink);
      if (search.savedSearchId && !byId.has(search.savedSearchId)) {
        byId.set(search.savedSearchId, search);
      }
    }

    return [...byId.values()];
  }

  function mergeSearchCatalog(discovered) {
    if (!discovered.length) return false;
    const settings = loadSettings();
    let changed = false;
    for (const found of discovered) {
      const existing = settings.searches.find((search) => search.id === found.savedSearchId
        || search.legacyIds?.includes(found.savedSearchId));
      if (existing) {
        if (existing.deletedOnHh) {
          existing.deletedOnHh = false;
          changed = true;
        }
        if (existing.name !== found.name || existing.id !== found.savedSearchId) {
          if (existing.id !== found.savedSearchId) {
            existing.legacyIds = [...new Set([...(existing.legacyIds || []), existing.id])];
          }
          existing.name = found.name;
          existing.id = found.savedSearchId;
          changed = true;
        }
      } else {
        settings.searches.push({
          id: found.savedSearchId,
          name: found.name,
          enabled: false,
          resumeId: '',
          resumeTitle: '',
          letter: '',
        });
        changed = true;
      }
    }
    if (changed) saveSettings(settings);
    return changed;
  }

  // Only the unfiltered, fully rendered favorites page represents the whole
  // HH catalog. A partial/autosearch page may safely add searches, but must
  // never classify absent ones as deleted.
  function completeFavoritesCatalog(discovered) {
    if (location.pathname !== '/applicant/favorites'
      || new URLSearchParams(location.search).get('tab') !== 'searches') return false;
    const selectedTab = document.querySelector('[role="tab"][aria-selected="true"]');
    const filter = document.querySelector('main [role="combobox"]');
    const checkboxes = document.querySelectorAll('[data-qa="favorites-saved-search-checkbox"]');
    if (!selectedTab || !/^поиски$/i.test(normalizeText(selectedTab.textContent))
      || !filter || !/^все поиски$/i.test(normalizeText(filter.textContent))
      || !checkboxes.length || discovered.length !== checkboxes.length
      || new Set(discovered.map((search) => search.savedSearchId)).size !== checkboxes.length) return false;
    return !document.querySelector('main [aria-busy="true"], main [data-qa*="skeleton"], main [data-qa*="loading"], [data-qa*="pager"], [data-qa*="pagination"], a[href*="/applicant/favorites"][href*="page="]');
  }

  function retireMissingSearches(discovered) {
    if (!completeFavoritesCatalog(discovered)) return false;
    const present = new Set(discovered.map((search) => search.savedSearchId));
    const settings = loadSettings();
    let changed = false;
    for (const search of settings.searches) {
      if (present.has(search.id) || search.deletedOnHh) continue;
      search.deletedOnHh = true;
      search.enabled = false;
      changed = true;
    }
    if (changed) saveSettings(settings);
    return changed;
  }

  async function refreshSearchCatalog({ retireMissing = false } = {}) {
    const first = discoverSavedSearches();
    mergeSearchCatalog(first);
    if (!retireMissing || !completeFavoritesCatalog(first)) return first;
    await sleep(650);
    const second = discoverSavedSearches();
    mergeSearchCatalog(second);
    const firstIds = first.map((search) => search.savedSearchId).sort().join(',');
    const secondIds = second.map((search) => search.savedSearchId).sort().join(',');
    if (firstIds === secondIds && completeFavoritesCatalog(second)) retireMissingSearches(second);
    return second;
  }

  function discoverTargetSearches() {
    const discovered = discoverSavedSearches();
    mergeSearchCatalog(discovered);
    const byId = new Map(discovered.map((search) => [search.savedSearchId, search]));

    return configuredSearches().map((target) => byId.get(target.id) || {
      name: target.name,
      freshCount: 0,
      url: '',
      savedSearchId: target.id,
      hasDateFrom: false,
      reason: 'выбранный поиск не найден',
    });
  }

  function discoverResumes(root = document) {
    const byId = new Map();
    for (const heading of root.querySelectorAll('h3[data-qa="title"]')) {
      const title = normalizeText(heading.textContent);
      if (!title) continue;
      let container = heading;
      for (let depth = 0; container && depth < 15; depth += 1, container = container.parentElement) {
        const link = container.querySelector?.('a[href*="resumeHash="]');
        if (!link) continue;
        const id = new URL(link.href, location.origin).searchParams.get('resumeHash');
        if (/^[a-f\d]{32,}$/i.test(id || '')) byId.set(id, { id, title });
        break;
      }
    }
    return [...byId.values()];
  }

  function resumeLiftTargets(root = document) {
    return [...new Set([...root.querySelectorAll('[data-qa="resume"]')]
      .map((card) => card.querySelector('[data-qa^="resume-card-link-"]')
        ?.getAttribute('data-qa')?.replace(/^resume-card-link-/, ''))
      .filter((id) => /^[a-f\d]{32,}$/i.test(id || '')))];
  }

  function resumeCardById(id, root = document) {
    if (!/^[a-f\d]{32,}$/i.test(id || '')) return null;
    return root.querySelector(`[data-qa="resume-card-link-${id}"]`)?.closest('[data-qa="resume"]') || null;
  }

  function resumeRaiseButton(card) {
    return card && [...card.querySelectorAll('button[data-qa*="resume-update-button"]')]
      .find((button) => visible(button) && !button.disabled
        && button.getAttribute('aria-disabled') !== 'true'
        && normalizeText(textOf(button)) === 'Поднять в поиске') || null;
  }

  function prepareResumeLift(state) {
    state.resumeLift = {
      status: 'pending', scope: 'all-resume-cards', ids: [], index: 0, inFlightId: '',
      raised: [], unavailable: [], uncertain: [],
      startedAt: new Date().toISOString(),
    };
    state.lastAction = 'Перед проходом проверяю все резюме на странице HH';
    return true;
  }

  function openResumeLift(state) {
    saveState(state);
    if (location.pathname === '/applicant/my_resumes') void run();
    else location.assign(RESUMES_URL);
  }

  function mergeResumeCatalog(discovered) {
    if (!discovered.length) return false;
    const settings = loadSettings();
    const before = JSON.stringify(settings.resumes);
    const wasSynced = Boolean(settings.resumesSyncedAt);
    settings.resumes = discovered;
    settings.resumesSyncedAt = new Date().toISOString();
    let changed = !wasSynced || before !== JSON.stringify(settings.resumes);
    for (const search of settings.searches) {
      const resume = discovered.find((entry) => entry.id === search.resumeId);
      if (resume && search.resumeTitle !== resume.title) {
        search.resumeTitle = resume.title;
        changed = true;
      }
    }
    if (changed) saveSettings(settings);
    return changed;
  }

  function syncCatalogOnPage() {
    if (isAutosearchPage()) mergeSearchCatalog(discoverSavedSearches());
    if (location.pathname === '/applicant/my_resumes') mergeResumeCatalog(discoverResumes());
  }

  function savedSearchFromLinks(name, freshLink, allLink) {
    const link = allLink || freshLink;
    if (!link) return {
      name, freshCount: 0, url: '', savedSearchId: '',
      freshUrl: '', allUrl: '', hasDateFrom: false,
      reason: 'ссылка на выдачу не найдена',
    };
    const fresh = freshLink ? new URL(freshLink.href, location.origin) : null;
    const all = new URL((allLink || freshLink).href, location.origin);
    // Даже когда HH показывает отдельную ссылку «новые», после неё нужен
    // полный обход. Так новые вакансии идут первыми, но общий хвост поиска
    // (включая 999+ результатов) не теряется.
    all.searchParams.delete('date_from');
    const freshUrl = fresh ? prepareAutosearchUrl(fresh.href) : '';
    const allUrl = prepareAutosearchUrl(all.href);
    return {
      name,
      source: freshLink ? 'fresh' : 'all',
      freshCount: freshLink ? parseCount(textOf(freshLink)) : 0,
      // url сохраняется для совместимости с состояниями прежних версий.
      url: freshUrl || allUrl,
      freshUrl,
      allUrl,
      savedSearchId: all.searchParams.get('saved_search_id')
        || fresh?.searchParams.get('saved_search_id') || '',
      hasDateFrom: Boolean(fresh?.searchParams.has('date_from')),
      reason: '',
    };
  }

  function buildSearchPasses(discovered) {
    const fresh = [];
    const all = [];
    for (const search of discovered) {
      if (search.freshUrl) {
        fresh.push({
          ...search,
          url: search.freshUrl,
          source: 'fresh',
          scope: 'fresh',
          hasDateFrom: new URL(search.freshUrl, location.origin).searchParams.has('date_from'),
        });
      }
      if (search.allUrl) {
        all.push({
          ...search,
          url: search.allUrl,
          source: 'all',
          scope: 'all',
          freshCount: 0,
          hasDateFrom: false,
        });
      }
    }
    // Сначала все счётчики «новые» по утверждённому приоритету, затем
    // полные выдачи в том же приоритете. Дубликаты отсеиваются по ID.
    return [...fresh, ...all];
  }

  function sameValues(left, right, key) {
    const a = left.searchParams.getAll(key).sort();
    const b = right.searchParams.getAll(key).sort();
    return a.length === b.length && a.every((value, index) => value === b[index]);
  }

  function isExpectedSearchPage(search, value = location.href) {
    if (!search?.url) return false;
    const actual = new URL(value, location.origin);
    const expected = new URL(search.url, location.origin);
    const scalarKeys = ['saved_search_id', 'date_from', 'text', 'work_format', 'employer_id'];
    return scalarKeys.every((key) => actual.searchParams.get(key) === expected.searchParams.get(key))
      && sameValues(actual, expected, 'area');
  }

  function searchPageUrl(search, page = 0) {
    const url = new URL(search.url, location.origin);
    url.searchParams.delete('page');
    if (page > 0) url.searchParams.set('page', String(page));
    return url.href;
  }

  function setAction(state, message) {
    state.lastAction = message;
    saveState(state);
  }

  function sentToday(state, now = Date.now()) {
    const cutoff = now - DAY_MS;
    let previousScriptSent = [];
    try {
      const previousState = JSON.parse(localStorage.getItem('codex_hh_auto_apply_v1') || 'null');
      if (Array.isArray(previousState?.sent)) previousScriptSent = previousState.sent;
    } catch {
      previousScriptSent = [];
    }
    const unique = new Map();
    for (const item of [...previousScriptSent, ...state.sent]) {
      const key = item?.id || `${item?.at || ''}:${item?.title || ''}`;
      if (key) unique.set(key, item);
    }
    return [...unique.values()].filter((item) => {
      const timestamp = new Date(item.at).getTime();
      return Number.isFinite(timestamp) && timestamp >= cutoff;
    }).length;
  }

  function visiblePageText() {
    const chunks = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const parent = node.parentElement;
      if (parent
        && !parent.closest(`#${PANEL_ID}`)
        && !parent.closest('script, style, noscript, template')
        && visible(parent)) chunks.push(node.textContent || '');
      node = walker.nextNode();
    }
    return normalizeText(chunks.join(' '));
  }

  function parseDailyLimitMessage(value) {
    const message = normalizeText(value);
    const normalized = message.toLowerCase();
    const period = /(?:за\s+(?:день|сутки)|в\s+сутки|сегодня|24\s*час)/i;
    const limit = /(?:лимит|огранич|не\s+более|достиг|исчерп|превыш)/i;
    if (!period.test(normalized) || !limit.test(normalized) || !/отклик/i.test(normalized)) return null;
    const number = message.match(/(?:не\s+более|лимит|максимум)[^\d]{0,80}(\d{2,4})/i)
      || message.match(/(\d{2,4})\s*отклик/i);
    return { limit: number ? Number(number[1]) : null, message: message.slice(0, 500) };
  }

  function dailyLimitCandidates() {
    const selector = [
      '.bloko-translate-guard',
      '[role="alert"]',
      '[role="status"]',
      '[aria-live]',
      '[data-qa*="notification"]',
      '[data-qa*="toast"]',
      '[class*="notification"]',
      '[class*="toast"]',
      '[class*="snackbar"]',
    ].join(',');
    return [...new Set(document.querySelectorAll(selector))]
      .filter((element) => !insideOwnPanel(element));
  }

  function dailyLimitNotice() {
    for (const push of dailyLimitCandidates()) {
      // textContent намеренно используется без проверки размеров: HH сначала
      // вставляет пуш скрытым, а затем показывает его CSS-анимацией.
      const notice = parseDailyLimitMessage(push.textContent || textOf(push));
      if (notice) return notice;
    }
    return null;
  }

  let capturedDailyLimitNotice = null;
  let dailyLimitObserver = null;
  let dailyLimitPauseInProgress = false;
  let dailyLimitRescanTimers = [];

  function insideOwnPanel(node) {
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    return Boolean(element?.closest?.(`#${PANEL_ID}`));
  }

  function startDailyLimitObserver() {
    if (dailyLimitObserver || !document.documentElement) return;

    const scanAndPause = () => {
      const notice = dailyLimitNotice();
      if (!notice) return false;
      capturedDailyLimitNotice = notice;
      if (!dailyLimitPauseInProgress) {
        const state = loadState();
        if (state.running) {
          dailyLimitPauseInProgress = true;
          pauseForDailyLimit(state, notice);
          showNotice('HH сообщил лимит откликов. Проход остановлен.', 'error');
        }
      }
      return true;
    };

    const scheduleDelayedScans = () => {
      if (dailyLimitRescanTimers.length) return;
      dailyLimitRescanTimers = [50, 150, 400, 900].map((delay) => setTimeout(() => {
        scanAndPause();
      }, delay));
      setTimeout(() => { dailyLimitRescanTimers = []; }, 950);
    };

    dailyLimitObserver = new MutationObserver(() => {
      if (scanAndPause()) return;
      // Пуш может стать читаемым после вставки без новой DOM-мутации.
      scheduleDelayedScans();
    });
    dailyLimitObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden'],
    });
    scanAndPause();
  }

  function observedDailyLimitNotice() {
    return capturedDailyLimitNotice || dailyLimitNotice();
  }

  function captchaNotice(root = document) {
    const stableSelectors = [
      '[data-qa="account-captcha-picture"]',
      '[data-qa="account-captcha-input"]',
      '[data-qa="captcha-renew-text"]',
      '[data-qa="account-captcha-error"]',
      'img[src*="/captcha/picture"]',
      'input[name="captchaText"]',
      '[data-sitekey]',
      'iframe[src*="captcha" i]',
      'iframe[src*="recaptcha" i]',
      'iframe[src*="hcaptcha" i]',
    ];
    for (const selector of stableSelectors) {
      const element = root.querySelector?.(selector);
      if (element && visible(element)) {
        return {
          evidence: element.getAttribute?.('data-qa') || element.getAttribute?.('name')
            || element.getAttribute?.('src') || selector,
        };
      }
    }

    const dialogs = [...(root.querySelectorAll?.('[role="dialog"]') || [])].filter(visible);
    const captchaDialog = dialogs.find((dialog) => /пройдите\s+капчу|подтвердите,?\s+что\s+вы\s+не\s+робот/i.test(textOf(dialog)));
    if (captchaDialog) return { evidence: textOf(captchaDialog).slice(0, 300) };

    const pageText = root === document && typeof NodeFilter !== 'undefined' && document.createTreeWalker
      ? visiblePageText() : textOf(root);
    const phrase = pageText.match(/пройдите\s+капчу|подтвердите,?\s+что\s+вы\s+не\s+робот|проверка\s+безопасности/i);
    return phrase ? { evidence: phrase[0] } : null;
  }

  function isRateLimitPage() {
    const pageText = typeof NodeFilter !== 'undefined' && document.createTreeWalker
      ? visiblePageText() : textOf();
    return /слишком\s+много\s+запросов/i.test(pageText);
  }

  function pauseForCaptcha(state, notice = captchaNotice()) {
    const firstDetection = !state.captchaActive;
    const wasRunning = state.running;
    state.running = false;
    if (state.mode === 'manual-review') state.manualReviewPaused = true;
    state.captchaActive = true;
    if (firstDetection || !state.captchaDetectedAt) state.captchaDetectedAt = new Date().toISOString();
    state.captchaUrl = location.href || `${location.pathname || ''}${location.search || ''}`;
    state.captchaEvidence = normalizeText(notice?.evidence || 'CAPTCHA HH').slice(0, 500);
    if (firstDetection) {
      state.captchaTotal = Number(state.captchaTotal || 0) + 1;
      state.captchaEvents = [...(state.captchaEvents || []), {
        at: state.captchaDetectedAt,
        url: state.captchaUrl,
        evidence: state.captchaEvidence,
        phase: state.phase,
        searchName: state.current?.searchName || state.panelSearchName || '',
        vacancyId: state.current?.id || '',
        sent24h: sentToday(state),
      }].slice(-50);
    }
    state.lastAction = 'CAPTCHA — пауза. Решите её вручную; после исчезновения проверки запуск останется ручным';
    saveState(state);
    if (firstDetection || wasRunning) playAutomaticStopSignal();
    if (firstDetection) showNotice('HH показал CAPTCHA. Очередь сохранена, проход остановлен.', 'error');
  }

  function guardCaptcha(state = loadState()) {
    const notice = captchaNotice();
    if (notice) {
      pauseForCaptcha(state, notice);
      return true;
    }
    if (state.captchaActive) {
      state.running = false;
      if (state.mode === 'manual-review') state.manualReviewPaused = true;
      state.lastAction = 'CAPTCHA зафиксирована — жду исчезновения проверки';
      saveState(state);
      return true;
    }
    return false;
  }

  function clearResolvedCaptcha(state = loadState(), notice = captchaNotice()) {
    if (!state.captchaActive || notice) return false;
    state.captchaActive = false;
    state.captchaClearedAt = new Date().toISOString();
    state.running = false;
    if (state.mode === 'manual-review') state.manualReviewPaused = true;
    state.lastAction = canResumeAutomatedRun(state) || state.mode === 'manual-review' && state.manualReviewCurrent
      ? 'CAPTCHA исчезла. Проход остаётся на паузе — нажмите кнопку нужного режима'
      : 'CAPTCHA исчезла. Сохранённую очередь можно запустить отдельно';
    saveState(state);
    return true;
  }

  let captchaObserver = null;
  let captchaScanTimers = [];
  let captchaClearTimer = null;

  function startCaptchaObserver() {
    if (captchaObserver || !document.documentElement) return;

    const scanAndPause = () => {
      const notice = captchaNotice();
      if (!notice) {
        if (!captchaClearTimer && loadState().captchaActive) {
          // A short stable absence avoids clearing the latch during HH hydration.
          captchaClearTimer = setTimeout(() => {
            captchaClearTimer = null;
            clearResolvedCaptcha();
          }, 2500);
        }
        return false;
      }
      if (captchaClearTimer) {
        clearTimeout(captchaClearTimer);
        captchaClearTimer = null;
      }
      const state = loadState();
      if (!state.captchaActive || state.running) pauseForCaptcha(state, notice);
      return true;
    };
    const scheduleDelayedScans = () => {
      if (captchaScanTimers.length) return;
      captchaScanTimers = [50, 150, 400, 900].map((delay) => setTimeout(scanAndPause, delay));
      setTimeout(() => { captchaScanTimers = []; }, 950);
    };

    captchaObserver = new MutationObserver(() => {
      if (scanAndPause()) return;
      scheduleDelayedScans();
    });
    captchaObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden', 'src', 'data-qa'],
    });
    scanAndPause();
  }

  function pauseForBlock(state, reason) {
    const shouldSignal = state.running || state.mode === 'manual-review';
    state.running = false;
    if (state.mode === 'manual-review') state.manualReviewPaused = true;
    state.lastAction = `Пауза: ${reason}`;
    saveState(state);
    if (shouldSignal) playAutomaticStopSignal();
  }

  function pauseForDailyLimit(state, notice) {
    const shouldSignal = state.running || state.mode === 'manual-review';
    const detectedLimit = Number.isFinite(Number(notice.limit)) && Number(notice.limit) > 0
      ? Number(notice.limit) : HH_DAILY_DISPLAY_LIMIT;
    state.dailyLimit = detectedLimit;
    state.dailyLimitDetectedAt = new Date().toISOString();
    state.dailyLimitMessage = notice.message;
    state.running = false;
    if (state.mode === 'manual-review') state.manualReviewPaused = true;
    state.lastAction = detectedLimit
      ? `Пауза: HH сообщил лимит ${detectedLimit} откликов за 24 часа`
      : 'Пауза: HH сообщил лимит откликов';
    saveState(state);
    if (shouldSignal) playAutomaticStopSignal();
    console.warn('[HH Fresh Saved Searches] Лимит HH:', notice.message);
  }

  function forgetRetryableErrors(state) {
    for (const [id, result] of Object.entries(state.seen || {})) {
      if (result?.kind === 'error') delete state.seen[id];
    }
  }

  function recordOutcome(state, kind, item, reason = '', { manualReview = false } = {}) {
    if (!item?.id) return;
    const at = new Date().toISOString();
    const profile = profileFor(item);
    state.seen[item.id] = { kind, reason, at, title: item.title, searchName: item.searchName || '' };
    const row = {
      id: item.id,
      title: item.title,
      searchName: item.searchName || '',
      resumeTitle: profile?.title || item.resumeTitle || '',
      resumeId: manualReview
        ? profile?.id || item.resumeId || ''
        : item.verifiedResumeId || item.resumeId || '',
      reason,
      at,
    };
    if (kind === 'sent') state.sent.push(row);
    if (kind === 'skipped') state.skipped.push(row);
    if (kind === 'error') state.errors.push(row);
    if (kind === 'sent' || kind === 'skipped') {
      state.savedQueue = (state.savedQueue || []).filter((saved) => saved.id !== item.id);
    }
  }

  function markResult(state, kind, item, reason = '') {
    if (!item?.id) return;
    // A live skip can happen while an older async vacancy/form handler is
    // waiting. Never let that handler overwrite the user's explicit choice.
    if (loadState().seen[item.id]?.reason === 'пропущено вручную: отклик невозможен') return;
    recordOutcome(state, kind, item, reason);
    if (kind === 'sent') {
      state.sentSinceChatOpen = Math.max(0, Number(state.sentSinceChatOpen) || 0) + 1;
      state.notificationSentCount = Math.max(0, Number(state.notificationSentCount) || 0) + 1;
      if (![1, 2].includes(state.nextChatOpenAfterSent)) {
        state.nextChatOpenAfterSent = nextChatOpenInterval();
      }
    }
    state.current = null;
    saveState(state);
  }

  async function maybeOpenTopNotificationsBeforeSubmit(state, item) {
    // The vacancy response can be an overlay. Clicking the header behind an
    // open dialog may dismiss that dialog and discard its verified fields.
    // On that route the optional bell is attempted before opening the modal.
    if (responseFormRoot(item)?.getAttribute?.('role') === 'dialog') return true;
    const sentCount = Math.max(0, Number(state.notificationSentCount) || 0);
    if (!Number.isInteger(state.nextNotificationOpenAtSentCount)) {
      // The first visit happens before either the first or the second send.
      state.nextNotificationOpenAtSentCount = sentCount + Math.floor(Math.random() * 2);
      saveState(state);
    }
    if (sentCount < state.nextNotificationOpenAtSentCount) return true;
    if (!currentItemIsActive(item) || !ownsRun() || guardCaptcha(state)) return false;

    const findButton = () => document.querySelector('header button[aria-label="Уведомления"]')
      || document.querySelector('button[aria-label="Уведомления"]');
    let button;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      button = findButton();
      if (button && !button.disabled && visible(button)) break;
      if (!currentItemIsActive(item) || !ownsRun()) return false;
      await sleep(250);
    }
    if (!button || button.disabled || !visible(button)) {
      state.notificationOpenStatus = 'колокольчик не появился';
      saveState(state);
      return true; // Decorative action must not block a validated application.
    }
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
    await sleep(250);
    if (!currentItemIsActive(item) || !ownsRun() || guardCaptcha(state)) return false;
    if (button.getAttribute('aria-expanded') === 'true') {
      state.nextNotificationOpenAtSentCount = sentCount + nextChatOpenInterval();
      state.notificationOpenCount = Math.max(0, Number(state.notificationOpenCount) || 0) + 1;
      state.notificationOpenStatus = `открыты ${new Date().toLocaleTimeString()}`;
    } else {
      state.notificationOpenStatus = 'нажатие не открыло уведомления';
    }
    saveState(state);
    // HH dismisses this popover on the following click outside it. Do not
    // toggle the bell again; the existing submit/confirmation click follows.
    return true;
  }

  async function maybeOpenTopChatsAfterSent(item) {
    const state = loadState();
    if ((Number(state.sentSinceChatOpen) || 0) < state.nextChatOpenAfterSent
      || ![1, 2].includes(state.nextChatOpenAfterSent)) return false;
    if (!item?.id || state.seen[item.id]?.kind !== 'sent') return false;
    if (!state.running || !ownsRun() || guardCaptcha(state)) {
      state.chatOpenStatus = 'ожидает активного прохода';
      saveState(state);
      return false;
    }
    const findButton = () => document.querySelector('button[data-qa="chatikActivator-button"]')
      || document.querySelector('header button[aria-label="Чаты"]');
    let button;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      button = findButton();
      if (button && !button.disabled && visible(button)) break;
      if (!loadState().running || !ownsRun()) return false;
      await sleep(250);
    }
    if (!button || button.disabled || !visible(button)) {
      state.chatOpenStatus = 'кнопка чатов не появилась';
      saveState(state);
      return false;
    }
    if (button.getAttribute('aria-expanded') === 'true') {
      state.chatOpenStatus = 'панель уже открыта';
      saveState(state);
      return false;
    }
    if (!loadState().running || !ownsRun() || guardCaptcha(state)) return false;
    button.click();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await sleep(250);
      if (findButton()?.getAttribute('aria-expanded') === 'true') {
        const openedState = loadState();
        openedState.sentSinceChatOpen = 0;
        openedState.nextChatOpenAfterSent = nextChatOpenInterval();
        openedState.chatOpenCount = Math.max(0, Number(openedState.chatOpenCount) || 0) + 1;
        openedState.chatOpenStatus = `открыта ${new Date().toLocaleTimeString()}`;
        saveState(openedState);
        // Только открываем верхнюю панель. Переписки не выбираем и ничего не пишем.
        // Не закрываем вручную: даём панели побыть открытой до следующего перехода.
        await sleep(5000 + Math.floor(Math.random() * 3000));
        return true;
      }
      if (!loadState().running || !ownsRun()) return false;
    }
    state.chatOpenStatus = 'нажатие не открыло панель';
    saveState(state);
    return false;
  }

  function finishRun(state, message) {
    state.running = false;
    state.phase = 'complete';
    state.current = null;
    state.searchUrl = '';
    state.lastAction = message;
    saveState(state);
    if (!isAutosearchPage()) location.assign(AUTOSEARCH_URL);
  }

  function currentItemIsActive(item) {
    const latest = loadState();
    return Boolean(item?.id && latest.running && latest.current?.id === item.id && !latest.seen[item.id]);
  }

  function deferExcludedCurrent(state, item, term) {
    if (!currentItemIsActive(item)) return;
    // Фильтр — не окончательный отказ: при удалении слова из настроек
    // вакансия снова будет доступна в следующем проходе.
    state.current = null;
    state.lastAction = `Исключено по названию «${term}»: ${item.title}`;
    saveState(state);
    nextItem(state);
  }

  function nextItem(state) {
    if (!loadState().running) return;
    if (!ownsRun()) return;
    if (state.current && !currentItemIsActive(state.current)) return;
    if (guardCaptcha(state)) return;

    while (state.queue.length) {
      const item = state.queue.shift();
      if (!state.seen[item.id]) {
        if (!isTargetRoleTitle(item)) {
          // A disabled or incomplete search keeps its pending vacancies in
          // savedQueue, without marking them skipped in the application history.
          continue;
        }
        state.current = item;
        state.panelSearchName = item.searchName || '';
        state.lastAction = `Открываю: ${item.title}`;
        saveState(state);
        location.assign(item.url);
        return;
      }
    }

    state.current = null;
    if (state.phase === 'apply-preview') {
      finishRun(state, 'Готово: очередь предварительного сканирования обработана');
      return;
    }
    if (state.searchUrl) {
      if (state.mode === 'live') state.phase = 'search';
      state.lastAction = 'Возвращаюсь к списку новых вакансий';
      saveState(state);
      location.assign(state.searchUrl);
      return;
    }
    finishRun(state, 'Готово: очередь обработана');
  }

  function observedIdsFor(state, search) {
    const key = searchKey(search);
    if (!state.observedBySearch[key]) state.observedBySearch[key] = {};
    return state.observedBySearch[key];
  }

  function isEmptySearchResults(root = document) {
    // HH still renders "Вакансии по похожим запросам" (with article cards)
    // underneath a zero-results heading. Those cards are not part of the
    // saved search and must never enter its automatic application queue.
    return /ничего не найдено|вакансии не найдены|нет подходящих вакансий|найдено\s*0\s*ваканс/i
      .test(textOf(root.querySelector('h1')));
  }

  function serpApplicationStatus(article) {
    const status = article.querySelector('[data-qa="vacancy-serp__vacancy_responded"]');
    if (status) return textOf(status) || 'Отклик отправлен';
    return String(article.innerText || '').split(/\r?\n/).map(normalizeText)
      .find((line) => /^(?:вы откликнулись|вам отказали|отклик отправлен|резюме доставлено)[.!]?$/i.test(line)) || '';
  }

  function collectSearchTargets(state) {
    if (isEmptySearchResults()) return [];
    const search = currentSearch(state);
    if (!search) return [];
    if (state.mode === 'live' && (state.current || state.queue.length)) return [];
    // Остаток прошлого прохода не блокирует добавление: найденные сейчас
    // вакансии поднимаются перед ним в порядке приоритета поисков.
    const existing = new Set([
      ...state.queue, ...state.freshQueue, state.current,
    ].filter(Boolean).map((item) => item.id));
    const observed = observedIdsFor(state, search);
    const targets = [];

    for (const article of document.querySelectorAll('article')) {
      const titleNode = article.querySelector('[data-qa="serp-item__title"]')
        || article.querySelector('h2 a[href*="/vacancy/"], h3 a[href*="/vacancy/"]');
      const titleLink = titleNode?.closest('a[href*="/vacancy/"]')
        || (titleNode?.matches?.('a[href*="/vacancy/"]') ? titleNode : null);
      const responseLink = article.querySelector('a[href*="/applicant/vacancy_response"]');
      const applyAction = article.querySelector('[data-qa="vacancy-serp__vacancy_response"]') || responseLink;
      const title = textOf(titleLink);
      const id = vacancyIdFromUrl(titleLink?.href || responseLink?.href);
      if (!id || !titleLink) continue;

      if (!observed[id]) {
        const observedCount = Object.keys(observed).length;
        if (!search.hasDateFrom && search.freshCount > 0 && observedCount >= search.freshCount) continue;
        observed[id] = true;
      }
      rememberVacancy(state, id, search.name);

      const applicationStatus = serpApplicationStatus(article);
      if (applicationStatus) {
        if (!state.seen[id] || state.seen[id].kind === 'error') {
          state.seen[id] = {
            kind: 'sent-before-script',
            reason: `отклик уже был: ${applicationStatus}`,
            title,
            searchName: search.name,
            at: new Date().toISOString(),
          };
        }
        state.savedQueue = (state.savedQueue || []).filter((saved) => saved.id !== id);
        continue;
      }
      // Слова исключений действуют и при сборе очереди, и в лайв-выдаче.
      // Не записываем такой заголовок как окончательный пропуск: настройки
      // можно изменить, и вакансия снова станет доступна.
      if (excludedTitleTerm(title)) continue;
      // HH может отрисовать заголовок раньше состояния отклика. Пока не
      // появилась настоящая кнопка, карточку нельзя считать доступной.
      if (!/^откликнуться(?:$|\s)/i.test(textOf(applyAction))) continue;
      // Recheck one historical "already applied" skip when HH still offers
      // an apply button. A second contradictory observation must not create
      // an endless search -> vacancy -> search loop.
      if (state.seen[id]?.kind === 'skipped'
        && /^отклик уже был:/.test(state.seen[id].reason || '')
        && /^Откликнуться$/i.test(textOf(applyAction))
        && !state.priorApplicationRechecks[id]) {
        state.priorApplicationRechecks[id] = 1;
        delete state.seen[id];
      }
      // Сохранённая очередь — не история откликов. В лайв-проходе вакансия
      // из неё остаётся доступной, если HH ещё не подтвердил отклик.
      if (state.seen[id] || existing.has(id)) continue;

      const item = {
        id,
        title,
        url: titleLink.href,
        responseUrl: validatedResponseUrl(responseLink?.href, id),
        stage: 'inspect',
        searchName: search.name,
        savedSearchId: search.savedSearchId,
      };
      // Нецелевое совпадение в ранней выдаче не забирает ID у подходящего
      // профиля из следующего поиска. На странице повторно проверяем h1.
      if (!isTargetRoleTitle(item)) continue;
      if (!state.candidatesBySearch) state.candidatesBySearch = {};
      if (!state.candidatesBySearch[search.savedSearchId]) {
        state.candidatesBySearch[search.savedSearchId] = {};
      }
      state.candidatesBySearch[search.savedSearchId][id] = title;
      if (state.mode === 'live') {
        // Лайв-проход держит только одну вакансию: после неё вернёмся на эту
        // страницу поиска. Старую очередь не запускаем отдельным проходом.
        state.queue.push(item);
      } else {
        if (!(state.savedQueue || []).some((saved) => saved.id === id)) {
          state.savedQueue.push(queueItemForRetry(item));
        }
        state.freshQueue.push(item);
        state.resumeQueue = state.resumeQueue.filter((saved) => saved.id !== id);
      }
      targets.push({ ...item, queueKind: 'fresh' });
      existing.add(id);
      if (state.mode === 'live') break;
    }
    return targets;
  }

  async function loadAndCollectCards(state) {
    let added = 0;
    let bottomChecks = 0;
    let bottomSignature = '';

    const collectLoaded = () => {
      const found = collectSearchTargets(state);
      added += found.length;
    };

    collectLoaded();
    if (state.mode === 'live' && added) return added;
    for (let step = 0; step < 180 && bottomChecks < 8; step += 1) {
      if (!loadState().running) break;
      const scrollStep = Math.max(650, window.innerHeight * (0.65 + Math.random() * 0.25));
      window.scrollBy(0, scrollStep);
      await sleep(180 + Math.floor(Math.random() * 140));
      collectLoaded();
      if (state.mode === 'live' && added) break;
      const scrolling = document.scrollingElement || document.documentElement;
      const atBottom = scrolling.scrollTop + scrolling.clientHeight >= scrolling.scrollHeight - 10;
      const signature = `${scrolling.scrollHeight}:${document.querySelectorAll('article').length}`;
      bottomChecks = atBottom && signature === bottomSignature ? bottomChecks + 1 : 0;
      bottomSignature = atBottom ? signature : '';
    }
    return added;
  }

  async function waitForSearchResults(state, maxAttempts = 80) {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      if (!loadState().running) return false;
      if (guardCaptcha(state)) return false;
      const limitNotice = observedDailyLimitNotice();
      if (limitNotice) { pauseForDailyLimit(state, limitNotice); return false; }

      if (isEmptySearchResults()) return true;

      const cards = [...document.querySelectorAll('article')];
      if (cards.some((article) => article.querySelector(
        '[data-qa="serp-item__title"], h2 a[href*="/vacancy/"], h3 a[href*="/vacancy/"]',
      ))) return true;
      const main = document.querySelector('main') || document;
      if (/ничего не найдено|вакансии не найдены|нет подходящих вакансий|найдено\s*0\s*ваканс/i
        .test(textOf(main))) return true;
      if (attempt + 1 < maxAttempts) await sleep(250);
    }
    pauseForBlock(state, `HH не загрузил выдачу: ${currentSearch(state)?.name || 'автопоиск'}. Проход остановлен без пропуска вакансий`);
    return false;
  }

  function readPagination() {
    const url = new URL(location.href);
    const current = Number(url.searchParams.get('page') || 0);
    const links = [
      ...document.querySelectorAll('nav[aria-label="Пагинация"] a[href*="page="], [data-qa="pager-page"][href*="page="]'),
    ];
    const pages = links
      .map((link) => Number(new URL(link.href, location.origin).searchParams.get('page')))
      .filter(Number.isFinite);
    return { current, max: pages.length ? Math.max(...pages) : current };
  }

  async function advanceSearch(state) {
    if (guardCaptcha(state)) return;
    if (state.searchIndex + 1 < state.searches.length) {
      state.searchIndex += 1;
      state.page = 0;
      state.maxPage = null;
      const search = currentSearch(state);
      state.searchUrl = searchPageUrl(search, 0);
      state.lastAction = `Перехожу к автопоиску: ${search.name}`;
      saveState(state);
      await sleep(randomDelay());
      if (!loadState().running) return;
      location.assign(state.searchUrl);
      return;
    }

    if (state.mode === 'live') {
      state.searchUrl = '';
      finishRun(state, 'Лайв-проход завершён: все доступные выдачи просмотрены. Сохранённая очередь не затронута');
      return;
    }

    const collected = finalizeCollectedQueues(state);
    state.searchUrl = '';

    if (state.mode === 'scan') {
      state.running = false;
      state.phase = 'preview';
      state.lastAction = `Сканирование завершено: свежих ${collected.fresh}, из общего хвоста ${collected.resume}`;
      saveState(state);
      if (!isAutosearchPage()) location.assign(AUTOSEARCH_URL);
      return;
    }

    if (!state.queue.length) {
      finishRun(state, 'Готово: свежих вакансий и незавершённого хвоста нет');
      return;
    }

    state.phase = 'apply';
    state.lastAction = `Сначала свежие: ${collected.fresh}; затем общий хвост: ${collected.resume}`;
    saveState(state);
    await sleep(randomDelay());
    if (!loadState().running) return;
    nextItem(state);
  }

  async function handleAutosearch(state) {
    if (state.phase !== 'discover') return;
    if (guardCaptcha(state)) return;
    await refreshSearchCatalog({ retireMissing: true });
    if (!loadState().running) return;
    const discovered = discoverTargetSearches();
    if (discovered.some((search) => !search.allUrl)) {
      pauseForBlock(state, `не найдены полные выдачи: ${discovered.filter((search) => !search.allUrl).map((search) => search.name).join(', ')}. Старую очередь не запускаю без проверки свежих`);
      return;
    }
    const active = buildSearchPasses(discovered);
    state.searches = active;
    state.searchIndex = 0;
    state.page = 0;
    state.maxPage = null;
    state.observedBySearch = {};
    state.candidatesBySearch = {};
    state.candidateTrackingActive = true;

    if (!active.length) {
      if (state.mode === 'live') {
        finishRun(state, 'Лайв-проход завершён: включённых выдач нет. Сохранённая очередь не затронута');
        return;
      }
      const collected = finalizeCollectedQueues(state);
      state.searchUrl = '';

      if (state.mode === 'scan') {
        state.running = false;
        state.phase = 'preview';
        state.lastAction = collected.total
          ? `Свежих выдач нет; общий хвост готов: ${collected.resume}`
          : 'Свежих выдач и незавершённого хвоста нет';
        saveState(state);
        return;
      }

      if (collected.total) {
        state.phase = 'apply';
        state.lastAction = `Свежих выдач нет — продолжаю общий хвост: ${collected.resume}`;
        saveState(state);
        await sleep(randomDelay());
        if (!loadState().running) return;
        nextItem(state);
        return;
      }

      state.running = false;
      state.phase = 'complete';
      state.lastAction = 'Свежих выдач и незавершённого хвоста нет';
      saveState(state);
      return;
    }

    state.phase = 'search';
    state.searchUrl = searchPageUrl(active[0], 0);
    state.lastAction = `Начинаю обход ${active.length} выдач. Открываю ${active[0].name}`;
    saveState(state);
    await sleep(randomDelay());
    if (!loadState().running) return;
    location.assign(state.searchUrl);
  }

  async function handleSearch(state) {
    if (guardCaptcha(state)) return;
    const search = currentSearch(state);
    if (!search) {
      finishRun(state, 'Готово: активных автопоисков больше нет');
      return;
    }
    if (!isExpectedSearchPage(search)) {
      state.page = 0;
      state.maxPage = null;
      state.searchUrl = searchPageUrl(search, 0);
      state.lastAction = `Восстанавливаю свежую выдачу: ${search.name}`;
      saveState(state);
      location.replace(state.searchUrl);
      return;
    }

    state.searchUrl = location.href;
    setAction(state, `${search.name}: ищу ещё не обработанные вакансии`);
    if (!await waitForSearchResults(state)) return;
    if (isEmptySearchResults()) {
      state.page = 0;
      state.maxPage = 0;
      state.lastAction = `${search.name}: совпадений нет; похожие вакансии HH игнорирую`;
      saveState(state);
      await advanceSearch(state);
      return;
    }
    const foundCount = await loadAndCollectCards(state);
    if (!loadState().running) return;

    const pagination = readPagination();
    state.page = pagination.current;
    state.maxPage = pagination.max;

    if (state.mode === 'live' && foundCount) {
      state.phase = 'apply';
      state.lastAction = `${search.name}, страница ${pagination.current + 1}: найдена вакансия, откликаюсь до продолжения поиска`;
      saveState(state);
      await sleep(randomDelay());
      if (!loadState().running) return;
      nextItem(state);
      return;
    }

    state.lastAction = `${search.name}, страница ${pagination.current + 1}: добавлено ${foundCount}, очередь ${state.queue.length}`;
    saveState(state);

    const observed = observedIdsFor(state, search);
    const reachedDeclaredCount = !search.hasDateFrom
      && search.freshCount > 0
      && Object.keys(observed).length >= search.freshCount;
    if (reachedDeclaredCount || pagination.current >= state.maxPage) {
      await advanceSearch(state);
      return;
    }

    const nextUrl = searchPageUrl(search, pagination.current + 1);
    state.searchUrl = nextUrl;
    state.lastAction = `${search.name}: перехожу на страницу ${pagination.current + 2}`;
    saveState(state);
    await sleep(randomDelay());
    if (!loadState().running) return;
    location.assign(nextUrl);
  }

  function hasEmployerQuestions(root = document) {
    const main = root.querySelector('main') || root;
    const form = main.querySelector('#RESPONSE_MODAL_FORM_ID') || main;
    const taskField = [...form.querySelectorAll('[name^="task_"]')].some(visible);
    const questionHeading = [...form.querySelectorAll('h2, h3')]
      .some((element) => visible(element) && /ответьте на вопросы/i.test(textOf(element)));
    // The generic HH notice alone does not prove there are answer fields.
    return taskField || questionHeading;
  }

  function isSalaryExpectationQuestion(value) {
    const question = normalizeText(value).toLowerCase().replaceAll('ё', 'е');
    const salarySubject = /(?:заработн[а-я]*\s+плат[а-я]*|зарплат[а-я]*|заработок|зарабатыва[а-я]*|доход[а-я]*|оклад[а-я]*|вознагражден[а-я]*|оплат[а-я]*\s+труд[а-я]*|(?:финансов[а-я]*|денежн[а-я]*)\s+ожидан[а-я]*|(?:денежн[а-я]*|совокупн[а-я]*|уровень)\s+компенсац[а-я]*|сумм[а-я]*.{0,30}на руки)/.test(question)
      || /(?:^|[^а-я])з\s*[/.]?\s*п(?:$|[^а-я])/.test(question)
      || /^от какой суммы (?:вы )?(?:сейчас )?рассматриваете предложения(?: о работе)?\??$/.test(question);
    const desiredAmount = /(?:жела[а-я]*|ожида[а-я]*|рассматрива[а-я]*|рассмотр[а-я]*|хотел[а-я]*|хотите|претенду[а-я]*|устроит|подход[а-я]*|комфортн[а-я]*|рассчитыва[а-я]*|ориентиру[а-я]*|планиру[а-я]*|минимальн[а-я]*|вилк[а-я]*|требован[а-я]*)/.test(question);
    const asksPastIncome = /(?:текущ[а-я]*|нынешн[а-я]*|предыдущ[а-я]*|последн[а-я]*|прошл[а-я]*|получа[а-я]*\s+сейчас)/.test(question);
    const otherCurrency = /(?:\b(?:usd|eur|kzt|aed|byn|gel|amd|cny)\b|[$€£₸]|доллар[а-я]*|евро|тенге|дирхам[а-я]*|лари|драм[а-я]*|юан[а-я]*)/i.test(question);
    return salarySubject && desiredAmount && !asksPastIncome && !otherCurrency;
  }

  function employerQuestionPlan(root = document, salaryAnswer = loadSettings().salaryAnswer,
    allowOtherQuestions = false) {
    const form = root.querySelector('#RESPONSE_MODAL_FORM_ID') || root;
    const blocks = [...form.querySelectorAll('[data-qa="task-body"]')].filter(visible);
    const fields = [...form.querySelectorAll('[name^="task_"]')].filter(visible);
    if (!blocks.length && !fields.length && !hasEmployerQuestions(root)) return { kind: 'none' };
    if (!salaryAnswer || !allowOtherQuestions && (blocks.length !== 1 || fields.length !== 1)) {
      return { kind: 'manual' };
    }
    const salaryBlocks = blocks.filter((block) => {
      const question = block.querySelector('[data-qa="task-question"]');
      return question && visible(question) && isSalaryExpectationQuestion(textOf(question));
    });
    if (salaryBlocks.length !== 1) return { kind: 'manual' };
    const block = salaryBlocks[0];
    const blockFields = fields.filter((field) => block.contains(field));
    if (blockFields.length !== 1) return { kind: 'manual' };
    const field = blockFields[0];
    const question = block.querySelector('[data-qa="task-question"]');
    const fieldType = (field.getAttribute('type') || 'text').toLowerCase();
    if (field.disabled || field.readOnly
      || !(field.tagName === 'TEXTAREA' || (field.tagName === 'INPUT' && fieldType === 'text'))) {
      return { kind: 'manual' };
    }
    return { kind: 'salary', field, question: textOf(question), otherQuestionCount: blocks.length - 1 };
  }

  function setSalaryAnswerValue(field, answer) {
    const prototype = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    field.focus();
    if (setter) setter.call(field, answer);
    else field.value = answer;
    field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: answer }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    field.blur();
  }

  async function stabilizeSalaryAnswer(question, answer, isActive, allowOtherQuestions = false,
    rootForAnswer = () => document.querySelector('main') || document) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (!isActive()) return false;
      const root = rootForAnswer();
      if (!root) return false;
      const plan = employerQuestionPlan(root, answer, allowOtherQuestions);
      if (plan.kind !== 'salary' || plan.question !== question) return false;
      if (plan.field.value.trim() === answer) return true;
      setSalaryAnswerValue(plan.field, answer);
      await sleep(500 + attempt * 300);
    }
    const root = rootForAnswer();
    if (!root) return false;
    const plan = employerQuestionPlan(root, answer, allowOtherQuestions);
    return isActive() && plan.kind === 'salary'
      && plan.question === question && plan.field.value.trim() === answer;
  }

  function genericQuestionNoticeOnly(entry) {
    const questions = (entry?.questions || []).map(normalizeText).filter(Boolean);
    return questions.length === 1
      && /^отклик на вакансию для отклика необходимо ответить на (?:несколько )?вопросов работодателя$/i
        .test(questions[0]);
  }

  function extractEmployerQuestions(root = document) {
    const ignored = /^(?:резюме для отклика|сопроводительное письмо|текст с картинки|выберите резюме)$/i;
    const values = [...root.querySelectorAll('legend, label, [data-qa*="question"], h2, h3')]
      .filter(visible)
      .map((element) => textOf(element))
      .filter((text) => text.length >= 3 && text.length <= 500 && !ignored.test(text));
    const questionNotice = [...root.querySelectorAll('p, div')]
      .filter(visible)
      .map((element) => textOf(element))
      .find((text) => text.length <= 250
        && /для отклика необходимо ответить на (?:несколько )?вопрос/i.test(text));
    return [...new Set([...(questionNotice ? [questionNotice] : []), ...values])].slice(0, 30);
  }

  function queueForManualReview(state, item, root = document,
    reason = 'обязательные вопросы работодателя') {
    const profile = profileFor(item);
    if (!profile) {
      pauseForBlock(state, `для поиска «${item.searchName}» не настроены резюме и письмо`);
      return;
    }
    const entry = {
      ...queueItemForRetry(item),
      stage: 'manual-review',
      responseUrl: validatedResponseUrl(location.href, item.id)
        || validatedResponseUrl(item.responseUrl, item.id),
      questions: extractEmployerQuestions(root),
      reviewReason: reason,
      addedAt: new Date().toISOString(),
      resumeTitle: profile.title,
      resumeId: profile.id,
    };
    state.manualReviewQueue = uniqueManualReviewItems([...(state.manualReviewQueue || []), entry]);
    state.seen[item.id] = {
      kind: 'manual-review',
      reason: entry.reviewReason,
      at: entry.addedAt,
      title: item.title,
      searchName: item.searchName || '',
    };
    state.savedQueue = (state.savedQueue || []).filter((saved) => saved.id !== item.id);
    state.current = null;
    state.lastAction = `В ручной разбор: ${item.title}. Автоматический проход продолжается`;
    saveState(state);
  }

  function manualReviewCount(state) {
    return (state.manualReviewQueue?.length || 0) + (state.manualReviewCurrent ? 1 : 0);
  }

  function pauseManualReview(state) {
    if (state.mode !== 'manual-review' || !state.manualReviewCurrent) return false;
    state.running = false;
    state.manualReviewPaused = true;
    state.phase = 'manual-review';
    state.lastAction = `Ручной разбор на паузе: ${state.manualReviewCurrent.title}. Текущая вакансия сохранена`;
    return true;
  }

  function resumeManualReview(state) {
    if (state.mode !== 'manual-review' || !state.manualReviewCurrent) return false;
    state.running = false;
    state.manualReviewPaused = false;
    state.phase = 'manual-review';
    state.lastAction = `Продолжаю ручной разбор: ${state.manualReviewCurrent.title}`;
    return true;
  }

  function exitManualReview(state) {
    if (state.manualReviewCurrent) {
      state.manualReviewQueue = uniqueManualReviewItems([
        state.manualReviewCurrent,
        ...(state.manualReviewQueue || []),
      ]);
    }
    state.manualReviewCurrent = null;
    state.manualReviewPaused = false;
    state.running = false;
    state.mode = 'apply';
    state.phase = 'idle';
    state.lastAction = 'Выход из ручного разбора. Текущая вакансия сохранена первой в ручной очереди';
    return true;
  }

  function manualReviewIsActive(itemId = '') {
    const current = loadState();
    return current.mode === 'manual-review'
      && !current.manualReviewPaused
      && Boolean(current.manualReviewCurrent)
      && (!itemId || current.manualReviewCurrent.id === itemId);
  }

  function markManualReviewResult(state, kind, item, reason) {
    if (!item?.id) return;
    recordOutcome(state, kind, item, reason, { manualReview: true });
    state.manualReviewQueue = (state.manualReviewQueue || []).filter((queued) => queued.id !== item.id);
    if (state.manualReviewCurrent?.id === item.id) state.manualReviewCurrent = null;
  }

  function completeManualReviewItem(state, kind, item, reason, message) {
    markManualReviewResult(state, kind, item, reason);
    state.lastAction = message;
    saveState(state);
    openNextManualReview(state);
  }

  function skipClosedManualReviewItem(state, item) {
    if (vacancyIdFromUrl(location.href) !== item.id) return false;
    const reason = closedVacancyReason();
    if (!reason) return false;
    completeManualReviewItem(state, 'skipped', item, reason,
      `Ручной разбор: пропущена ${item.title} — ${reason}`);
    return true;
  }

  function deferExcludedManualReviewItem(state, item, term) {
    if (!item?.id || !term) return false;
    // As in the automated pass, a title exclusion is reversible. Do not
    // record it as a permanent skip or leave a stale manual-review marker.
    if (state.seen[item.id]?.kind === 'manual-review') delete state.seen[item.id];
    state.manualReviewQueue = (state.manualReviewQueue || []).filter((entry) => entry.id !== item.id);
    if (state.manualReviewCurrent?.id === item.id) state.manualReviewCurrent = null;
    state.savedQueue = uniqueQueueItems([...(state.savedQueue || []), item], state.seen || {});
    state.lastAction = `Ручной разбор: исключено по названию «${term}» — ${item.title}`;
    return true;
  }

  function openNextManualReview(state = loadState()) {
    if (state.manualReviewPaused) {
      state.running = false;
      state.mode = 'manual-review';
      state.phase = 'manual-review';
      saveState(state);
      return;
    }
    if (state.captchaActive || captchaNotice()) {
      pauseForCaptcha(state, captchaNotice() || { evidence: state.captchaEvidence || 'CAPTCHA зафиксирована' });
      return;
    }
    state.manualReviewQueue = uniqueManualReviewItems(state.manualReviewQueue || []);
    let deferredCount = 0;
    while (state.manualReviewCurrent || state.manualReviewQueue.length) {
      const candidate = state.manualReviewCurrent || state.manualReviewQueue.shift();
      const excluded = excludedTitleTerm(candidate.title);
      if (!excluded) {
        state.manualReviewCurrent = candidate;
        break;
      }
      deferExcludedManualReviewItem(state, candidate, excluded);
      deferredCount += 1;
    }
    const item = state.manualReviewCurrent;
    state.running = false;
    state.mode = 'manual-review';
    state.phase = 'manual-review';
    state.manualReviewPaused = false;
    if (!item) {
      state.mode = 'apply';
      state.phase = 'complete';
      state.lastAction = deferredCount
        ? `Ручной разбор завершён; ${deferredCount} вакансий отложены по стоп-словам`
        : 'Ручной разбор завершён';
      saveState(state);
      return;
    }
    state.lastAction = `Ручной разбор: открываю ${item.title}`;
    saveState(state);
    // Always inspect the vacancy card first: HH may still serve a response
    // form for an archived vacancy.
    if (location.href !== item.url) location.assign(item.url);
    else void prepareManualReviewPage();
  }

  function startManualReview() {
    const state = loadState();
    if (state.resumeLift?.status === 'pending' && state.mode === 'manual-review') {
      resumePausedRun();
      return;
    }
    if (!manualReviewCount(state)) {
      showNotice('Очередь ручного разбора пуста.');
      return;
    }
    if (state.captchaActive || captchaNotice()) {
      pauseForCaptcha(state, captchaNotice() || { evidence: state.captchaEvidence || 'CAPTCHA зафиксирована' });
      return;
    }
    if (!claimRunOwnership()) return;
    state.manualReviewPaused = false;
    if (prepareResumeLift(state)) {
      state.running = true;
      state.mode = 'manual-review';
      state.phase = 'manual-review';
      openResumeLift(state);
      return;
    }
    openNextManualReview(state);
  }

  async function waitForManualReviewVacancy(state, item) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (!manualReviewIsActive(item.id) || guardCaptcha(state)) return false;
      if (closedVacancyReason()) return true;
      if (vacancyPageTitle() && (priorApplicationReason() || isIndirectEmployer(document)
        || responseUrlForItem(item))) {
        // HH can paint the title and response link before the archive banner.
        await sleep(1000);
        return manualReviewIsActive(item.id) && !guardCaptcha(state);
      }
      if (attempt < 79) await sleep(250);
    }
    if (!manualReviewIsActive(item.id)) return false;
    state.manualReviewPaused = true;
    state.lastAction = `Ручной разбор на паузе: HH не загрузил карточку вакансии ${item.title}`;
    saveState(state);
    return false;
  }

  async function prepareManualReviewPage() {
    const state = loadState();
    if (state.mode !== 'manual-review' || !state.manualReviewCurrent
      || state.running || state.manualReviewPaused) return;
    if (!location.pathname.startsWith('/vacancy/') && !isResponsePage()) return;
    if (guardCaptcha(state)) return;
    const item = state.manualReviewCurrent;

    if (location.pathname.startsWith('/vacancy/') && !responseFormRoot(item)) {
      if (vacancyIdFromUrl(location.href) !== item.id) {
        location.assign(item.url);
        return;
      }
      if (!await waitForManualReviewVacancy(state, item)) return;
      if (!manualReviewIsActive(item.id)) return;
      if (skipClosedManualReviewItem(state, item)) return;
      item.title = vacancyPageTitle() || item.title;
      const excludedOnVacancy = excludedTitleTerm(item.title);
      if (excludedOnVacancy) {
        deferExcludedManualReviewItem(state, item, excludedOnVacancy);
        openNextManualReview(state);
        return;
      }
      const confirmed = priorApplicationReason();
      if (confirmed && /отклик|резюме доставлено/i.test(confirmed)) {
        completeManualReviewItem(state, 'sent', item, `ручной разбор: ${confirmed}`,
          `Ручной отклик подтверждён: ${item.title}`);
        return;
      }
      if (responseConfirmationDialog(document)) {
        const result = await waitForResponseFormAfterNativeClick(state, item, { manual: true });
        if (result === 'form') { await prepareManualReviewPage(); return; }
        if (result === 'sent') {
          completeManualReviewItem(state, 'sent', item, 'HH отправил отклик после подтверждения',
            `Проверьте отклик без выбора резюме: ${item.title}`);
          return;
        }
        if (result === 'stopped') return;
        state.manualReviewPaused = true;
        state.lastAction = `Ручной разбор на паузе: HH не открыл форму после подтверждения — ${item.title}`;
        saveState(state);
        return;
      }
      item.archiveCheckedAt = new Date().toISOString();
      const responseLink = responseLinkForItem(item);
      const responseUrl = responseLink && validatedResponseUrl(responseLink.href, item.id);
      if (!responseLink || !responseUrl) {
        state.lastAction = `Ручной разбор: кнопка отклика недоступна для ${item.title}`;
        saveState(state);
        return;
      }
      item.responseUrl = responseUrl;
      state.manualReviewCurrent = item;
      saveState(state);
      responseLink.click();
      const result = await waitForResponseFormAfterNativeClick(state, item, { manual: true });
      if (result === 'form') { await prepareManualReviewPage(); return; }
      if (result === 'sent') {
        completeManualReviewItem(state, 'sent', item, 'HH отправил отклик сразу после клика',
          `Ручной разбор: проверьте отклик без выбранного резюме — ${item.title}`);
        return;
      }
      if (result !== 'stopped' && manualReviewIsActive(item.id)) {
        state.manualReviewPaused = true;
        state.lastAction = `Ручной разбор на паузе: HH не открыл форму для ${item.title}`;
        saveState(state);
      }
      return;
    }

    const formRoot = () => responseFormRoot(item);
    if (!formRoot()) {
      location.assign(item.url);
      return;
    }
    if (skipClosedManualReviewItem(state, item)) return;
    item.title = textOf(formRoot().querySelector('[data-qa="vacancy-credentials"], [data-qa="title-description"]')) || item.title;
    const excludedOnResponse = excludedTitleTerm(item.title);
    if (excludedOnResponse) {
      deferExcludedManualReviewItem(state, item, excludedOnResponse);
      openNextManualReview(state);
      return;
    }
    if (!item.archiveCheckedAt) {
      state.lastAction = `Ручной разбор: проверяю карточку вакансии ${item.title}`;
      saveState(state);
      location.assign(item.url);
      return;
    }
    const confirmed = priorApplicationReason();
    if (confirmed && /отклик|резюме доставлено/i.test(confirmed)) {
      completeManualReviewItem(state, 'sent', item, `ручной разбор: ${confirmed}`,
        `Ручной отклик подтверждён: ${item.title}`);
      return;
    }
    if (!await ensureApplicationResume(state, item, { allowPaused: true, rootForTitle: formRoot })) return;
    if (!manualReviewIsActive(item.id)) return;
    const profile = profileFor(item);
    if ([...document.querySelectorAll('[data-qa="hidden-resume-warning"]')].some(visible)) {
      state.lastAction = `Ручной разбор: измените видимость резюме «${profile.title}»`;
      saveState(state);
      return;
    }

    const letter = await prepareCoverLetterForForm(formRoot, profile,
      () => manualReviewIsActive(item.id), 1200);
    if (!manualReviewIsActive(item.id)) return;
    if (letter.status !== 'ready') {
      state.manualReviewPaused = true;
      state.lastAction = `Ручной разбор на паузе: сопроводительное письмо не удалось проверить — ${item.title}`;
      saveState(state);
      return;
    }
    const salaryAnswer = loadSettings().salaryAnswer;
    const questionPlan = employerQuestionPlan(formRoot() || document, salaryAnswer, true);
    if (questionPlan.kind === 'salary'
      && !await stabilizeSalaryAnswer(questionPlan.question, salaryAnswer,
        () => manualReviewIsActive(item.id), true, formRoot)) {
      if (!manualReviewIsActive(item.id)) return;
      state.manualReviewPaused = true;
      state.lastAction = `Ручной разбор на паузе: ответ о зарплате не закрепился — ${item.title}`;
      saveState(state);
      return;
    }
    item.verifiedResumeId = profile.id;
    item.verifiedLetter = letter.required ? profile.letter : '';
    item.verifiedLetterMode = letter.mode;
    item.verifiedLetterRequired = letter.required;
    item.questions = extractEmployerQuestions(formRoot() || document);
    state.manualReviewCurrent = item;
    state.lastAction = questionPlan.kind === 'salary'
      ? `Ручной разбор: ответ о зарплате заполнен; ${questionPlan.otherQuestionCount
        ? 'ответьте на остальные вопросы' : 'проверьте ответ'} и отправьте отклик сами — ${item.title}`
      : `Ручной разбор: ответьте на вопросы и отправьте отклик сами — ${item.title}`;
    saveState(state);
  }

  async function handleResponse(state) {
    if (guardCaptcha(state)) return;
    if (!state.current) {
      pauseForBlock(state, 'форма открыта вне очереди — профиль отклика неизвестен');
      return;
    }
    const item = state.current;
    if (!currentItemIsActive(item)) return;
    const formRoot = () => responseFormRoot(item);
    if (!formRoot()) {
      if (!prepareResponseRecovery(item)) {
        markResult(state, 'error', item, 'HH повторно открыл форму с другим/отсутствующим ID — цикл прерван');
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      state.lastAction = `Форма отклика не найдена; проверяю карточку: ${item.title}`;
      saveState(state);
      if (!loadState().running) return;
      location.assign(item.url);
      return;
    }

    const unavailableReason = closedVacancyReason();
    if (unavailableReason && item.stage !== 'submitting') {
      markResult(state, 'skipped', item, unavailableReason);
      await sleep(randomDelay());
      nextItem(state);
      return;
    }

    if (item.stage === 'submitting') {
      if (unconfirmedNoTestAttempt(item, formRoot())) {
        queueForManualReview(state, item, formRoot(), 'HH не подтвердил отклик без теста');
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      pauseForBlock(state, 'HH вернул форму после отправки без подтверждения — повторную отправку не выполняю');
      return;
    }

    // The response form itself can remain open after HH archives a vacancy.
    // Existing in-flight items from older versions must visit the vacancy
    // card once before we select a resume or submit anything.
    if (!item.archiveCheckedAt) {
      item.stage = 'inspect';
      state.current = item;
      state.lastAction = `Проверяю, не ушла ли вакансия в архив: ${item.title}`;
      saveState(state);
      if (!loadState().running) return;
      location.assign(item.url);
      return;
    }

    // Повторная защита перед заполнением формы, в том числе для старой очереди.
    const formTitle = textOf(formRoot()?.querySelector('[data-qa="vacancy-credentials"], [data-qa="title-description"]'));
    if (formTitle) item.title = formTitle;
    const excludedInForm = excludedTitleTerm(item.title);
    if (excludedInForm) {
      deferExcludedCurrent(state, item, excludedInForm);
      return;
    }
    if (!isTargetRoleTitle(item)) {
      pauseForBlock(state, `поиск «${item.searchName}» выключен или не настроен; вакансия сохранена`);
      return;
    }

    const profile = profileFor(item);
    if (!await ensureApplicationResume(state, item, { rootForTitle: formRoot })) return;
    if (!currentItemIsActive(item)) return;
    if ([...document.querySelectorAll('[data-qa="hidden-resume-warning"]')].some(visible)) {
      pauseForBlock(state, `HH требует изменить видимость резюме «${profile.title}»`);
      return;
    }
    const salaryAnswer = loadSettings().salaryAnswer;
    let main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
    let questionPlan = employerQuestionPlan(main, salaryAnswer);
    let submitMode = responseSubmissionRoute(state.mode, questionPlan, main);
    for (let attempt = 0; submitMode === 'manual'
      && ['live', 'apply'].includes(state.mode) && attempt < 12; attempt += 1) {
      if (!currentItemIsActive(item) || guardCaptcha(state)) return;
      const limitNotice = observedDailyLimitNotice();
      if (limitNotice) { pauseForDailyLimit(state, limitNotice); return; }
      await sleep(250);
      const latestRoot = formRoot();
      if (!latestRoot) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
      questionPlan = employerQuestionPlan(latestRoot, salaryAnswer);
      submitMode = responseSubmissionRoute(state.mode, questionPlan, latestRoot);
    }
    if (submitMode === 'manual') {
      queueForManualReview(state, item, formRoot() || document);
      await sleep(randomDelay());
      nextItem(state);
      return;
    }
    const questionFingerprint = submitMode === 'without-test'
      ? employerQuestionsFingerprint(formRoot() || document) : '';
    if (submitMode === 'standard' && questionPlan.kind === 'salary') {
      setAction(state, `Отвечаю на вопрос о желаемом доходе: ${item.title}`);
      if (!await stabilizeSalaryAnswer(questionPlan.question, salaryAnswer,
        () => currentItemIsActive(item), false, formRoot)) {
        if (!currentItemIsActive(item)) return;
        queueForManualReview(state, item, formRoot() || document);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
    }

    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
    const letter = await prepareCoverLetterForForm(formRoot, profile,
      () => currentItemIsActive(item), 10000);
    if (!currentItemIsActive(item)) return;
    if (letter.status !== 'ready') {
      pauseForBlock(state, `сопроводительное письмо не удалось проверить: ${item.title}`);
      return;
    }
    let letterEditor = letter.editor;
    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
    if ([...document.querySelectorAll('[data-qa="hidden-resume-warning"]')].some(visible)) {
      pauseForBlock(state, `HH требует изменить видимость резюме «${profile.title}»`);
      return;
    }
    item.verifiedLetter = letter.required ? profile.letter : '';
    item.verifiedLetterMode = letter.mode;
    item.verifiedLetterRequired = letter.required;

    let submit = responseSubmitButton(main, submitMode);
    for (let attempt = 0; (!submit || submit.disabled) && attempt < 40; attempt += 1) {
      if (!currentItemIsActive(item) || guardCaptcha(state)) return;
      const limitNotice = observedDailyLimitNotice();
      if (limitNotice) { pauseForDailyLimit(state, limitNotice); return; }
      await sleep(250);
      main = formRoot();
      if (!main) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
      submit = responseSubmitButton(main, submitMode);
    }
    if (!submit || submit.disabled) {
      if (submitMode === 'without-test') {
        queueForManualReview(state, item, formRoot() || document);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      pauseForBlock(state, `HH не загрузил доступную кнопку отклика: ${item.title}`);
      return;
    }

    if (!await waitForSubmissionSlot(state, item)) return;
    if (!currentItemIsActive(item)) return;
    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась: ${item.title}`); return; }
    submit = responseSubmitButton(main, submitMode);
    if (!currentItemIsActive(item) || !ownsRun()) return;
    if (!submit || submit.disabled) {
      if (submitMode === 'without-test') {
        queueForManualReview(state, item, formRoot() || document);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      pauseForBlock(state, `кнопка отклика изменилась за время ожидания: ${item.title}`);
      return;
    }
    if (!await maybeOpenTopNotificationsBeforeSubmit(state, item)) return;
    if (!currentItemIsActive(item) || !ownsRun()) return;
    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась после открытия уведомлений: ${item.title}`); return; }
    submit = responseSubmitButton(main, submitMode);
    if (!submit || submit.disabled) {
      pauseForBlock(state, `кнопка отклика изменилась после открытия уведомлений: ${item.title}`);
      return;
    }
    const finalLetter = await prepareCoverLetterForForm(formRoot, profile,
      () => currentItemIsActive(item), 1500);
    if (!currentItemIsActive(item) || !ownsRun()) return;
    if (finalLetter.status !== 'ready') {
      pauseForBlock(state, `письмо не удалось проверить перед отправкой: ${item.title}`);
      return;
    }
    item.verifiedLetter = finalLetter.required ? profile.letter : '';
    item.verifiedLetterMode = finalLetter.mode;
    item.verifiedLetterRequired = finalLetter.required;
    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась перед отправкой: ${item.title}`); return; }
    submit = responseSubmitButton(main, submitMode);
    letterEditor = coverLetterEditor(main);
    if (!submit || submit.disabled) {
      pauseForBlock(state, `кнопка отклика изменилась перед отправкой: ${item.title}`);
      return;
    }
    const beforeSubmitLimit = observedDailyLimitNotice();
    if (beforeSubmitLimit) { pauseForDailyLimit(state, beforeSubmitLimit); return; }
    if (guardCaptcha(state)) return;
    if ([...document.querySelectorAll('[data-qa="hidden-resume-warning"]')].some(visible)) {
      pauseForBlock(state, `HH требует изменить видимость резюме «${profile.title}»`);
      return;
    }
    if (normalizeText(textOf(selectedResumeTitle(main))) !== normalizeText(profile.title)
      || !submissionPrepared(item)
      || coverLetterNeeded(main, letterEditor) !== item.verifiedLetterRequired
      || item.verifiedLetterRequired
        && (!letterEditor || editorValue(letterEditor) !== normalizeLetterText(profile.letter))) {
      pauseForBlock(state, 'резюме или сопроводительное письмо не подтверждены — отправка отменена');
      return;
    }
    main = formRoot();
    if (!main) { pauseForBlock(state, `форма отклика закрылась перед отправкой: ${item.title}`); return; }
    const beforeSubmitQuestions = employerQuestionPlan(main, salaryAnswer);
    const questionsChanged = submitMode === 'without-test'
      ? responseSubmissionRoute(state.mode, beforeSubmitQuestions, main) !== 'without-test'
        || employerQuestionsFingerprint(main) !== questionFingerprint
        || responseSubmitButton(main, 'without-test') !== submit
      : questionPlan.kind === 'salary'
        ? beforeSubmitQuestions.kind !== 'salary'
          || beforeSubmitQuestions.question !== questionPlan.question
          || beforeSubmitQuestions.field.value.trim() !== salaryAnswer
        : beforeSubmitQuestions.kind !== 'none';
    if (questionsChanged) {
      queueForManualReview(state, item, formRoot() || document);
      await sleep(randomDelay());
      nextItem(state);
      return;
    }
    item.submitMode = submitMode;
    item.stage = 'submitting';
    state.current = item;
    if (!currentItemIsActive(item)) return;
    setAction(state, `Отправляю${submitMode === 'without-test' ? ' без теста' : ''} с резюме «${profile.title}»: ${item.title}`);
    recordSubmissionAttempt(state);
    submit.click();

    const started = Date.now();
    const postSubmitConfirmed = new Set();
    while (Date.now() - started < 12000) {
      if (!currentItemIsActive(item)) return;
      if (guardCaptcha(state)) return;
      const confirmation = responseConfirmationDialog(document);
      if (confirmation && !postSubmitConfirmed.has(confirmation.fingerprint)) {
        const limit = observedDailyLimitNotice();
        if (limit) { pauseForDailyLimit(state, limit); return; }
        if (guardCaptcha(state)) return;
        if (!submissionPrepared(item)) { pauseForBlock(state, 'перед подтверждением HH не проверены резюме и письмо'); return; }
        postSubmitConfirmed.add(confirmation.fingerprint);
        setAction(state, `Подтверждаю отклик после заполнения формы: ${item.title}`);
        confirmation.button.click();
        await sleep(500);
        continue;
      }
      const notice = observedDailyLimitNotice();
      if (notice) {
        pauseForDailyLimit(state, notice);
        return;
      }
      const rejectedForm = formRoot();
      if (coverLetterMode() === 'required' && !item.verifiedLetterRequired
        && !item.coverLetterRequiredRetries && rejectedForm
        && coverLetterValidationError(rejectedForm, coverLetterEditor(rejectedForm))) {
        item.coverLetterRequiredRetries = 1;
        item.stage = 'response';
        item.verifiedResumeId = '';
        item.verifiedLetter = '';
        item.verifiedLetterMode = '';
        item.verifiedLetterRequired = false;
        state.current = item;
        setAction(state, `HH потребовал письмо после проверки формы; заполняю и повторяю: ${item.title}`);
        await handleResponse(state);
        return;
      }
      if (location.pathname.startsWith('/vacancy/') && confirmedCurrentVacancyResponse()) {
        markResult(state, 'sent', item, 'подтверждено на карточке вакансии');
        await maybeOpenTopChatsAfterSent(item);
        await sleep(randomDelay());
        nextItem(loadState());
        return;
      }
      if (/отклик отправлен/i.test(textOf())) {
        markResult(state, 'sent', item, 'подтверждение HH');
        await maybeOpenTopChatsAfterSent(item);
        await sleep(randomDelay());
        nextItem(loadState());
        return;
      }
      // A native HH response modal keeps the vacancy URL unchanged. Wait for
      // the modal to close and for HH to paint a success state; do not submit
      // a second time merely because the address is still /vacancy/.
      await sleep(400);
    }

    if (!currentItemIsActive(item)) return;
    if (unconfirmedNoTestAttempt(item, formRoot())) {
      // A visible button is not proof that HH accepted the application. If
      // it silently leaves the question form open, continue the pass and
      // preserve this vacancy for manual review instead of freezing the run.
      queueForManualReview(state, item, formRoot() || document,
        'HH не подтвердил отклик без теста');
      await sleep(randomDelay());
      nextItem(state);
      return;
    }
    pauseForBlock(state, `HH не подтвердил отправку за 12 секунд: ${item.title}. Проверьте результат вручную`);
  }

  async function waitForVacancyContent(state, item, maxAttempts = 80) {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      if (!currentItemIsActive(item)) return false;
      if (guardCaptcha(state)) return false;
      const limitNotice = observedDailyLimitNotice();
      if (limitNotice) { pauseForDailyLimit(state, limitNotice); return false; }
      // HH может заменить карточку страницей доступа без h1 и кнопки отклика.
      if (unavailableVacancyReason() || item.stage !== 'submitting' && archivedVacancyReason()) return true;

      const title = vacancyPageTitle();
      if (title) {
        if (item.stage === 'submitting') {
          if (responseConfirmationDialog(document)
            || confirmedCurrentVacancyResponse()) return true;
        } else if (priorApplicationReason() || isIndirectEmployer(document)
          || responseUrlForItem({ ...item, responseUrl: '' })) return true;
      }
      if (attempt + 1 < maxAttempts) await sleep(250);
    }
    if (!currentItemIsActive(item)) return false;
    pauseForBlock(state, item.stage === 'submitting'
      ? `HH долго не подтверждает отклик: ${item.title}. Текущая вакансия сохранена`
      : `HH не загрузил заголовок или форму отклика: ${item.title}. Текущая вакансия сохранена`);
    return false;
  }

  async function handleVacancy(state) {
    if (guardCaptcha(state)) return;
    const item = state.current;
    if (!item) {
      if (state.running) {
        await sleep(randomDelay());
        nextItem(state);
      }
      return;
    }
    if (!currentItemIsActive(item)) return;

    const pageId = vacancyIdFromUrl(location.href);

    if (pageId !== item.id) {
      markResult(state, 'error', item, `открылась другая вакансия ${pageId || 'без id'}`);
      await sleep(randomDelay());
      nextItem(state);
      return;
    }

    if (!await waitForVacancyContent(state, item)) return;
    if (!currentItemIsActive(item)) return;

    const unavailableReason = closedVacancyReason();
    if (unavailableReason && item.stage !== 'submitting') {
      markResult(state, 'skipped', item, unavailableReason);
      await sleep(randomDelay());
      nextItem(state);
      return;
    }
    item.archiveCheckedAt = new Date().toISOString();
    state.current = item;

    if (item.stage !== 'submitting') {
      const previousApplication = priorApplicationReason();
      if (previousApplication) {
        markResult(state, 'skipped', item, previousApplication);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      const actualTitle = vacancyPageTitle();
      if (!actualTitle) {
        pauseForBlock(state, `HH снова скрыл заголовок вакансии: ${item.title}`);
        return;
      }
      item.title = actualTitle;
      state.current = item;

      const excludedOnPage = excludedTitleTerm(actualTitle);
      if (excludedOnPage) {
        deferExcludedCurrent(state, item, excludedOnPage);
        return;
      }

      if (!isTargetRoleTitle(item)) {
        pauseForBlock(state, `поиск «${item.searchName}» выключен или не настроен; вакансия сохранена`);
        return;
      }

      // A paused run may resume while the native HH response modal is still
      // open on this vacancy. Process it instead of clicking its opener again.
      if (responseFormRoot(item)) {
        item.stage = 'response';
        state.current = item;
        saveState(state);
        await handleResponse(state);
        return;
      }

      // A resumed native click may leave an intermediate HH warning open.
      const earlyConfirmationDeadline = Date.now() + (item.stage === 'response' ? 6000 : 0);
      let earlyConfirmation;
      do {
        if (!currentItemIsActive(item)) return;
        if (guardCaptcha(state)) return;
        const notice = observedDailyLimitNotice();
        if (notice) { pauseForDailyLimit(state, notice); return; }
        if (responseFormRoot(item)) { await handleResponse(state); return; }
        earlyConfirmation = responseConfirmationDialog(document);
        if (earlyConfirmation) break;
        if (Date.now() >= earlyConfirmationDeadline) break;
        await sleep(200);
      } while (true);

      if (earlyConfirmation) {
        const result = await waitForResponseFormAfterNativeClick(state, item);
        if (result === 'form') { await handleResponse(state); return; }
        if (result === 'sent') {
          markResult(state, 'sent', item, 'HH подтвердил отклик без открытия формы');
          pauseForBlock(loadState(), 'HH отправил отклик без проверки резюме и письма; проверьте результат');
          return;
        }
        if (result !== 'stopped') pauseForBlock(state, `HH не открыл форму после подтверждения: ${item.title}`);
        return;
      }

      const responseUrl = responseUrlForItem(item);
      if (!responseUrl) {
        pauseForBlock(state, `HH снова скрыл форму отклика для ${item.title}`);
        return;
      }

      if (item.stage !== 'response' && !await waitForVacancySlot(state, item)) return;
      if (!currentItemIsActive(item) || !ownsRun()) return;
      const afterWaitUnavailable = closedVacancyReason();
      if (afterWaitUnavailable) {
        markResult(state, 'skipped', item, afterWaitUnavailable);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      const afterWaitApplication = priorApplicationReason();
      if (afterWaitApplication) {
        markResult(state, 'skipped', item, afterWaitApplication);
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      const responseLink = responseLinkForItem(item);
      const readyResponseUrl = responseLink && validatedResponseUrl(responseLink.href, item.id);
      if (!responseLink || !readyResponseUrl) {
        pauseForBlock(state, `кнопка отклика исчезла за время ожидания: ${item.title}`);
        return;
      }

      if (!prepareResponseAttempt(item, readyResponseUrl)) {
        markResult(state, 'error', item, 'форма дважды вернула на карточку без результата — цикл прерван');
        await sleep(randomDelay());
        nextItem(state);
        return;
      }
      state.current = item;
      state.lastAction = `Заголовок проверен, нажимаю кнопку HH: ${actualTitle}`;
      saveState(state);
      if (!currentItemIsActive(item) || guardCaptcha(state)) return;
      if (!await maybeOpenTopNotificationsBeforeSubmit(state, item)) return;
      if (!currentItemIsActive(item) || guardCaptcha(state)) return;
      const clickableResponseLink = responseLinkForItem(item);
      if (!clickableResponseLink || !validatedResponseUrl(clickableResponseLink.href, item.id)) {
        pauseForBlock(state, `кнопка отклика изменилась после открытия уведомлений: ${item.title}`);
        return;
      }
      clickableResponseLink.click();
      const result = await waitForResponseFormAfterNativeClick(state, item);
      if (result === 'form') { await handleResponse(state); return; }
      if (result === 'sent') {
        markResult(state, 'sent', item, 'HH отправил отклик сразу после открытия формы');
        pauseForBlock(loadState(), 'HH отправил отклик без проверки резюме и письма; проверьте результат');
        return;
      }
      if (result !== 'stopped' && currentItemIsActive(item)) {
        pauseForBlock(state, `HH не открыл форму после штатного клика: ${item.title}`);
      }
      return;
    }

    const confirmation = responseConfirmationDialog(document);
    if (confirmation) {
      if (!currentItemIsActive(item) || guardCaptcha(state)) return;
      if (!submissionPrepared(item)) { pauseForBlock(state, 'не подтверждены резюме и письмо перед подтверждением HH'); return; }
      setAction(state, `Подтверждаю отклик после формы: ${item.title}`);
      confirmation.button.click();
      await sleep(800);
    }
    if (!currentItemIsActive(item)) return;
    const redirectedLimitNotice = observedDailyLimitNotice();
    if (redirectedLimitNotice) {
      pauseForDailyLimit(state, redirectedLimitNotice);
      return;
    }
    if (!currentItemIsActive(item)) return;
    if (confirmedCurrentVacancyResponse()) {
      markResult(state, 'sent', item, 'подтверждено страницей вакансии');
      await maybeOpenTopChatsAfterSent(item);
    } else if (unconfirmedNoTestAttempt(item, responseFormRoot(item))) {
      queueForManualReview(state, item, responseFormRoot(item), 'HH не подтвердил отклик без теста');
      await sleep(randomDelay());
      nextItem(state);
      return;
    } else {
      pauseForBlock(state, `редирект после формы без подтверждения: ${item.title}. Проверьте результат вручную`);
      return;
    }
    await sleep(randomDelay());
    nextItem(loadState());
  }

  function startNewRun(mode) {
    const state = loadState();
    if (state.mode === 'manual-review' && state.manualReviewCurrent) {
      showNotice('Сначала завершите ручной разбор. Его очередь сохранится.');
      return;
    }
    const settings = loadSettings();
    const enabled = configuredSearches(settings);
    if (!enabled.length || enabled.some((search) => !settingsAreComplete(search))) {
      showNotice(enabled.length
        ? 'У включённого поиска не выбраны резюме или сопроводительное письмо. Проверьте настройки.'
        : 'В настройках не включён ни один автопоиск.');
      return;
    }
    if (settings.resumesSyncedAt && enabled.some((search) => !settings.resumes.some((resume) => resume.id === search.resumeId))) {
      showNotice('Одно из выбранных резюме больше не найдено на HH. Обновите настройки.');
      return;
    }
    if (state.captchaActive || captchaNotice()) {
      pauseForCaptcha(state, captchaNotice() || { evidence: state.captchaEvidence || 'CAPTCHA зафиксирована' });
      return;
    }
    if (!claimRunOwnership()) return;
    forgetRetryableErrors(state);
    const carried = uniqueQueueItems([
      state.current,
      ...(state.queue || []),
      ...(state.freshQueue || []),
      ...(state.resumeQueue || []),
      ...(state.savedQueue || []),
    ], state.seen);
    state.running = true;
    state.mode = mode;
    state.phase = 'discover';
    state.searches = [];
    state.searchIndex = 0;
    state.panelSearchName = '';
    state.searchUrl = '';
    state.page = 0;
    state.maxPage = null;
    state.queue = [];
    state.current = null;
    state.freshQueue = [];
    if (mode === 'live') {
      state.savedQueue = uniqueQueueItems([...(state.savedQueue || []), ...carried], state.seen);
      state.resumeQueue = [];
    } else state.resumeQueue = carried;
    state.observedBySearch = {};
    state.candidatesBySearch = {};
    state.candidateTrackingActive = true;
    state.lastAction = mode === 'scan'
      ? `Сканирую свежие вакансии; общий хвост: ${carried.length}`
      : mode === 'live' ? 'Лайв-проход: по одной вакансии за раз, без накопления очереди'
      : `Ищу свежие вакансии перед продолжением общего хвоста (${carried.length})`;
    if (prepareResumeLift(state)) {
      openResumeLift(state);
      return;
    }
    if (!isAutosearchPage()) state.lastAction = `Открываю автопоиски HH. ${state.lastAction}`;
    saveState(state);
    if (!isAutosearchPage()) {
      location.assign(AUTOSEARCH_URL);
      return;
    }
    void run();
  }

  function canResumeAutomatedRun(state) {
    if (!state.running && !state.captchaActive && state.resumeLift?.status === 'pending') return true;
    return !state.running && !state.captchaActive
      && ['live', 'scan', 'apply'].includes(state.mode)
      && (state.mode !== 'apply' || state.phase === 'apply-preview')
      && ['discover', 'search', 'apply', 'apply-preview'].includes(state.phase)
      && Boolean(state.current || state.queue?.length || state.searchUrl || state.phase === 'discover');
  }

  function resumePausedRun() {
    const state = loadState();
    if (!canResumeAutomatedRun(state)) return false;
    const captcha = captchaNotice();
    if (captcha) {
      pauseForCaptcha(state, captcha);
      return false;
    }
    if (!claimRunOwnership()) return false;
    state.running = true;
    state.lastAction = state.resumeLift?.status === 'pending'
      ? `Продолжаю поднятие резюме: ${state.resumeLift.index}/${state.resumeLift.ids.length}`
      : state.mode === 'live'
      ? 'Продолжаю лайв-проход с сохранённого места'
      : state.mode === 'scan' ? 'Продолжаю сбор вакансий с сохранённого места'
        : 'Продолжаю сохранённый проход';

    if (state.resumeLift?.status === 'pending') {
      openResumeLift(state);
      return true;
    }

    if (state.current?.url) {
      // После паузы на форме сперва проверяем карточку: отклик мог уже уйти.
      state.current.stage = 'inspect';
      state.current.responseUrl = '';
      state.current.responseOpenAttempts = 0;
      state.current.verifiedResumeId = '';
      state.current.verifiedLetter = '';
      state.current.verifiedLetterMode = '';
      state.current.verifiedLetterRequired = false;
      state.current.coverLetterRequiredRetries = 0;
      saveState(state);
      location.assign(state.current.url);
      return true;
    }
    if (state.phase === 'discover') {
      saveState(state);
      location.assign(AUTOSEARCH_URL);
      return true;
    }
    if (state.queue?.length && state.phase !== 'search') {
      saveState(state);
      nextItem(state);
      return true;
    }
    const searchUrl = state.searchUrl || (currentSearch(state) && searchPageUrl(currentSearch(state), state.page || 0));
    if (searchUrl) {
      saveState(state);
      location.assign(searchUrl);
      return true;
    }
    state.running = false;
    state.lastAction = 'Не удалось восстановить страницу прохода. Начните новый проход; сохранённая очередь не удалена';
    saveState(state);
    return false;
  }

  function startSavedQueue() {
    const state = loadState();
    const settings = loadSettings();
    if (settings.resumesSyncedAt && configuredSearches(settings).some((search) =>
      !settings.resumes.some((resume) => resume.id === search.resumeId))) {
      showNotice('Одно из выбранных резюме больше не найдено на HH. Обновите настройки.');
      return;
    }
    if (state.captchaActive || captchaNotice()) {
      pauseForCaptcha(state, captchaNotice() || { evidence: state.captchaEvidence || 'CAPTCHA зафиксирована' });
      return;
    }
    forgetRetryableErrors(state);
    const allSaved = uniqueQueueItems([
      state.current,
      ...(state.savedQueue || []),
      ...(state.queue || []),
      ...(state.freshQueue || []),
      ...(state.resumeQueue || []),
    ], state.seen || {});
    const saved = byConfiguredPriority(allSaved.filter((item) => isTargetRoleTitle(item)));
    if (!saved.length) {
      state.running = false;
      state.lastAction = allSaved.length
        ? 'В сохранённой очереди нет вакансий из включённых и настроенных поисков'
        : 'Сохранённая очередь пуста';
      saveState(state);
      showNotice(state.lastAction);
      return;
    }
    if (!claimRunOwnership()) return;
    state.running = true;
    state.mode = 'apply';
    state.phase = 'apply-preview';
    state.searches = [];
    state.searchIndex = 0;
    state.panelSearchName = saved[0]?.searchName || '';
    state.searchUrl = '';
    state.page = 0;
    state.maxPage = null;
    state.queue = saved;
    state.savedQueue = allSaved;
    state.current = null;
    state.freshQueue = [];
    state.resumeQueue = [];
    state.candidatesBySearch = {};
    state.candidateTrackingActive = false;
    state.lastAction = `Запускаю сохранённую очередь без сканирования: ${saved.length}`;
    if (prepareResumeLift(state)) {
      openResumeLift(state);
      return;
    }
    saveState(state);
    nextItem(state);
  }

  function resumeLiftIsActive(state) {
    const latest = loadState();
    return Boolean(latest.running && ownsRun()
      && latest.resumeLift?.status === 'pending'
      && latest.resumeLift.startedAt === state.resumeLift?.startedAt);
  }

  async function processResumeLift(state) {
    const lift = state.resumeLift;
    if (!lift || lift.status !== 'pending') return;
    if (location.pathname !== '/applicant/my_resumes') {
      location.assign(RESUMES_URL);
      return;
    }
    for (let attempt = 0; attempt < 50
      && !document.querySelector('[data-qa="resume"]'); attempt += 1) {
      if (!resumeLiftIsActive(state) || guardCaptcha(state)) return;
      await sleep(200);
    }
    if (!resumeLiftIsActive(state) || guardCaptcha(state)) return;
    if (!document.querySelector('[data-qa="resume"]')) {
      pauseForBlock(state, 'HH не загрузил карточки резюме; поднятие не выполнено');
      return;
    }

    if (lift.scope !== 'all-resume-cards' || !lift.ids.length) {
      // Build the plan from HH's actual resume page, not from saved-search mappings:
      // a new resume may not yet be linked to any enabled search. Retain
      // already processed IDs when upgrading an unfinished 2.72 pass.
      const processed = lift.ids.slice(0, lift.index);
      lift.ids = [...processed, ...resumeLiftTargets().filter((id) => !processed.includes(id))];
      lift.scope = 'all-resume-cards';
      if (!lift.ids.length) {
        pauseForBlock(state, 'Не удалось прочитать ID резюме на странице HH; поднятие не выполнено');
        return;
      }
      state.lastAction = `Поднятие резюме: 0/${lift.ids.length}`;
      saveState(state);
    }

    // A reload between recording the click and seeing HH's response must
    // never click the same button a second time without user intervention.
    if (lift.inFlightId) {
      const card = resumeCardById(lift.inFlightId);
      const result = card && !resumeRaiseButton(card) ? 'raised' : 'uncertain';
      lift[result].push(lift.inFlightId);
      lift.index = Math.max(lift.index, lift.ids.indexOf(lift.inFlightId) + 1);
      lift.inFlightId = '';
      saveState(state);
    }

    for (let index = lift.index; index < lift.ids.length; index += 1) {
      if (!resumeLiftIsActive(state) || guardCaptcha(state)) return;
      const id = lift.ids[index];
      const card = resumeCardById(id);
      const button = resumeRaiseButton(card);
      if (!button) {
        lift.unavailable.push(id);
      } else {
        lift.inFlightId = id;
        state.lastAction = `Поднимаю резюме «${textOf(card.querySelector('h3[data-qa="title"]')) || id}»: ${index + 1}/${lift.ids.length}`;
        saveState(state);
        if (!resumeLiftIsActive(state)) return;
        button.click();
        let confirmed = false;
        for (let attempt = 0; attempt < 25; attempt += 1) {
          if (!resumeLiftIsActive(state) || guardCaptcha(state)) return;
          await sleep(200);
          const updatedCard = resumeCardById(id);
          if (updatedCard && !resumeRaiseButton(updatedCard)) {
            confirmed = true;
            break;
          }
        }
        lift[confirmed ? 'raised' : 'uncertain'].push(id);
        lift.inFlightId = '';
      }
      lift.index = index + 1;
      state.lastAction = `Поднятие резюме: ${lift.index}/${lift.ids.length} · успешно ${lift.raised.length} · недоступно ${lift.unavailable.length}${lift.uncertain.length ? ` · без подтверждения ${lift.uncertain.length}` : ''}`;
      saveState(state);
    }
    if (!resumeLiftIsActive(state)) return;
    state.lastResumeLift = {
      at: new Date().toISOString(),
      raised: lift.raised.length,
      unavailable: lift.unavailable.length,
      uncertain: lift.uncertain.length,
    };
    state.resumeLift = null;
    state.lastAction = `Поднятие резюме завершено: ${state.lastResumeLift.raised} поднято, ${state.lastResumeLift.unavailable} недоступно${state.lastResumeLift.uncertain ? `, ${state.lastResumeLift.uncertain} не подтверждено` : ''}`;
    saveState(state);
    if (state.mode === 'manual-review') {
      state.running = false;
      openNextManualReview(state);
    } else if (state.mode === 'apply') {
      nextItem(state);
    } else location.assign(AUTOSEARCH_URL);
  }

  function exportResults(state) {
    const manual = uniqueManualReviewItems([
      state.manualReviewCurrent,
      ...(state.manualReviewQueue || []),
    ]);
    const rows = [
      ['status', 'saved_search', 'vacancy_id', 'title', 'reason', 'timestamp', 'resume_title', 'verified_resume_id', 'vacancy_url', 'questions'],
      ...['sent', 'skipped', 'error'].flatMap((kind) => state[kind === 'error' ? 'errors' : kind]
        .map((item) => [kind, item.searchName, item.id, item.title, item.reason, item.at, item.resumeTitle, item.resumeId,
          item.id ? `https://hh.ru/vacancy/${item.id}` : '', ''])),
      ...manual.map((item) => ['manual_review', item.searchName, item.id, item.title, item.reviewReason,
        item.addedAt, profileFor(item)?.title || item.resumeTitle || '',
        profileFor(item)?.id || item.resumeId || '', item.url, item.questions.join(' | ')]),
      ...(state.captchaEvents || []).map((event) => ['captcha', event.searchName, event.vacancyId,
        '', `${event.evidence}; этап: ${event.phase}; откликов за 24 часа: ${event.sent24h}`,
        event.at, '', '', event.url, '']),
    ];
    const csv = rows.map((row) => row
      .map((value) => `"${String(value || '').replaceAll('"', '""')}"`)
      .join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hh-fresh-saved-searches-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function exportManualReview(state) {
    const manual = uniqueManualReviewItems([
      state.manualReviewCurrent,
      ...(state.manualReviewQueue || []),
    ]);
    if (!manual.length) {
      showNotice('Очередь ручного разбора пуста.');
      return;
    }
    const rows = [
      ['saved_search', 'vacancy_id', 'title', 'vacancy_url', 'resume_title', 'questions', 'added_at'],
      ...manual.map((item) => [item.searchName, item.id, item.title, item.url,
        profileFor(item)?.title || item.resumeTitle || '', item.questions.join(' | '), item.addedAt]),
    ];
    const csv = rows.map((row) => row
      .map((value) => `"${String(value || '').replaceAll('"', '""')}"`)
      .join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hh-manual-review-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function panelActiveSearchName(state) {
    if (state.mode === 'manual-review') {
      return state.manualReviewCurrent?.searchName || state.panelSearchName || '';
    }
    if (state.phase === 'discover' || state.phase === 'search') {
      return currentSearch(state)?.name || '';
    }
    if (state.phase === 'apply' || state.phase === 'apply-preview') {
      const nextPending = (state.queue || []).find((item) => !state.seen?.[item.id]);
      return state.current?.searchName || nextPending?.searchName || state.panelSearchName || '';
    }
    return '';
  }

  function searchSummary(state) {
    const settings = loadSettings();
    const configured = configuredSearches(settings);
    if (!configured.length) return '<div class="codex-search-empty">Нет включённых поисков — откройте настройки</div>';
    const summaries = new Map();
    for (const [passIndex, search] of state.searches.entries()) {
      const key = targetSearch(search.name, search.savedSearchId)?.id || search.savedSearchId || search.name;
      const current = summaries.get(key) || {
        allPassIndex: -1,
      };
      if (search.source === 'all') current.allPassIndex = passIndex;
      summaries.set(key, current);
    }
    const savedOnlyCounts = new Map();
    if (state.phase === 'apply-preview' && !state.searches.length) {
      for (const item of uniqueQueueItems([state.current, ...(state.queue || [])], state.seen || {})) {
        const target = targetSearch(item.searchName, item.savedSearchId);
        if (!target || !isTargetRoleTitle(item)) continue;
        savedOnlyCounts.set(target.id, (savedOnlyCounts.get(target.id) || 0) + 1);
      }
    }
    const activeItem = state.phase === 'discover' || state.phase === 'search'
      ? currentSearch(state)
      : state.mode === 'manual-review' ? state.manualReviewCurrent
        : state.current || (state.queue || []).find((item) => !state.seen?.[item.id]);
    const activeId = targetSearch(activeItem?.name || activeItem?.searchName, activeItem?.savedSearchId)?.id;
    return configured.map((search, index) => {
      const summary = summaries.get(search.id);
      const isActive = search.id === activeId;
      const pendingCount = summary
        ? Object.entries(state.candidatesBySearch?.[search.id] || {})
          .filter(([id, title]) => !state.seen?.[id]
            && settingsAreComplete(search) && !excludedTitleTerm(title, settings)).length
        : savedOnlyCounts.get(search.id) || 0;
      const allPassCompleted = state.candidateTrackingActive && summary?.allPassIndex >= 0 && (
        state.searchIndex > summary.allPassIndex
        || state.searchUrl === '' && ['preview', 'apply', 'complete'].includes(state.phase)
          && state.searchIndex >= summary.allPassIndex
      );
      const countLabel = pendingCount ? String(pendingCount) : allPassCompleted ? '0' : '—';
      const countHint = pendingCount ? `${pendingCount} ещё не обработано в текущем проходе`
        : allPassCompleted ? 'После полного обхода доступных вакансий нет'
          : 'Полная выдача ещё не проверена';
      const statusLabel = isActive
        ? (state.phase === 'search' || state.phase === 'discover' ? 'Ищу…' : 'В работе')
        : pendingCount ? 'В очереди'
          : allPassCompleted ? 'Пройден'
            : !summary ? 'Не считан' : 'Ожидает';
      return `<div class="codex-search-row${isActive ? ' is-active' : ''}" data-search-id="${escapeHtml(search.id)}">
        <span class="codex-search-index">${index + 1}</span>
        <span class="codex-search-name">${escapeHtml(search.name)}</span>
        <span class="codex-search-count" title="${escapeHtml(countHint)}">${escapeHtml(countLabel)}</span>
        <span class="codex-search-state"><span class="codex-search-dot" aria-hidden="true"></span>${escapeHtml(statusLabel)}</span>
      </div>`;
    }).join('');
  }

  function panelIsCollapsed() {
    try { return localStorage.getItem(PANEL_COLLAPSED_KEY) === 'true'; }
    catch { return false; }
  }

  function scrollActiveSearchIntoView(list, previousActiveId = '', force = false) {
    if (!list || typeof list.querySelector !== 'function') return;
    const active = list.querySelector('.codex-search-row.is-active');
    if (!active || !force && active.getAttribute('data-search-id') === previousActiveId) return;
    const listRect = list.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (listRect.bottom <= listRect.top || activeRect.bottom <= activeRect.top) return;
    const middleOffset = (activeRect.top + activeRect.bottom - listRect.top - listRect.bottom) / 2;
    list.scrollTop = Math.max(0, Math.min(
      Math.max(0, list.scrollHeight - list.clientHeight), list.scrollTop + middleOffset,
    ));
  }

  function attachButtonHints(panel, state) {
    const hints = {
      'manual-check': 'Проверить, подтвердил ли HH текущий отклик.',
      'manual-next': 'Отложить вакансию в конец ручной очереди.',
      'manual-exit': 'Выйти из ручного разбора, сохранив очередь.',
      scan: 'Собрать вакансии без откликов; если сбор был на паузе, продолжить его.',
      saved: 'Откликаться по сохранённой очереди без сканирования; если она была на паузе, продолжить её.',
      'manual-start': 'Открыть вакансии с вопросами для ручного разбора.',
      settings: 'Настроить поиски, приоритет, резюме и письма.',
      export: 'Скачать результаты, ручную очередь и события CAPTCHA в CSV.',
      'save-pace': 'Сохранить минимальный и максимальный интервал между отправками.',
      'save-salary-answer': 'Сохранить ответ на единственный вопрос работодателя о желаемой зарплате.',
      'save-cover-letter-mode': 'Сохранить правило заполнения сопроводительного письма для всех поисков.',
      'manual-export': 'Скачать очередь ручного разбора в CSV.',
      'reset-history': 'Удалить локальную историю и очередь; настройки поисков сохранятся.',
      'tab-mapping': 'Показать приоритеты поисков, резюме и сопроводительные письма.',
      'tab-general': 'Показать исключения, ответ о зарплате, интервал и экспорт.',
      'save-exclusions': 'Сохранить слова и фразы, исключаемые из заголовков вакансий.',
      save: 'Сохранить резюме и письмо для этого поиска.',
      back: 'Вернуться к списку, не сохраняя правки.',
      main: 'Вернуться к основному виджету.',
      'refresh-searches': 'Считать актуальные поиски со страницы HH.',
      'refresh-resumes': 'Считать актуальные резюме со страницы HH.',
      edit: 'Посмотреть и изменить резюме и письмо поиска.',
      'delete-search': 'Удалить исчезнувший поиск только из настроек скрипта. История откликов сохранится.',
    };
    for (const button of panel.querySelectorAll('button')) {
      const action = button.dataset.action || button.dataset.settingsAction;
      let hint = hints[action] || '';
      if (action === 'toggle') {
        hint = state.mode === 'manual-review' && state.manualReviewCurrent
          ? (state.manualReviewPaused ? 'Продолжить ручной разбор.' : 'Приостановить ручной разбор.')
          : state.running ? 'Приостановить автоматические отклики.'
            : state.mode === 'live' && canResumeAutomatedRun(state)
              ? 'Продолжить проход по одной вакансии с сохранённого места.'
              : 'Начать проход по одной вакансии; незавершённая очередь сохранится отдельно.';
      } else if (action === 'skip-current') {
        hint = state.captchaActive ? 'Сначала решите CAPTCHA.'
          : state.mode === 'manual-review' && state.manualReviewCurrent
            ? 'Окончательно пропустить текущую вакансию и перейти к следующей в ручном разборе.'
          : state.current?.stage === 'submitting' ? 'Отправка уже началась: сначала проверьте результат HH.'
            : state.current ? 'Пропустить текущую вакансию и продолжить проход.'
              : 'Нет текущей вакансии для пропуска.';
      } else if (action === 'move-up' || action === 'move-down') {
        hint = `${action === 'move-up' ? 'Поднять' : 'Опустить'} поиск в приоритете.`;
      } else if (action === 'toggle-search') {
        const search = loadSettings().searches.find((entry) => entry.id === button.dataset.searchId);
        hint = search?.enabled ? 'Исключить поиск из новых проходов.' : 'Включить поиск после настройки резюме и письма.';
      } else if (action === 'collapse') {
        hint = panelIsCollapsed() ? 'Развернуть виджет.' : 'Свернуть виджет.';
      }
      if (hint) {
        button.title = hint;
        button.setAttribute('aria-description', hint);
      }
    }
  }

  function renderSettingsPanel(panel, state, collapsed) {
    const panelScrollTop = panel.scrollTop || 0;
    const previousList = panel.querySelector('.codex-settings-list');
    if (previousList && panel.querySelector('[data-settings-panel="mapping"]')?.hidden !== true) {
      settingsListScrollTop = previousList.scrollTop || 0;
    }
    const settings = loadSettings();
    const pace = submissionIntervalSettings(settings);
    const vacancyPaceMin = Math.round(pace.submissionMinSeconds * 4) / 10;
    const vacancyPaceMax = Math.round(pace.submissionMaxSeconds * 4) / 10;
    const captchaEvents = state.captchaEvents || [];
    const view = settingsView();
    const activeTab = settingsTab();
    const editId = view.startsWith('edit:') ? view.slice(5) : '';
    const editing = settings.searches.find((search) => search.id === editId);
    const selectedResume = editing && settings.resumes.find((resume) => resume.id === editing.resumeId);
    const resumeOptions = [...settings.resumes];
    if (editing?.resumeId && !selectedResume) {
      resumeOptions.unshift({ id: editing.resumeId, title: `${editing.resumeTitle || editing.resumeId} — не найдено в текущем списке HH` });
    }

    panel.innerHTML = `
      <style>
        #${PANEL_ID},#${PANEL_ID} *{box-sizing:border-box}
        #${PANEL_ID}{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
        #${PANEL_ID} button,#${PANEL_ID} select,#${PANEL_ID} textarea,#${PANEL_ID} input{font:inherit}
        #${PANEL_ID} .codex-settings-header{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:10px}
        #${PANEL_ID} .codex-settings-logo{width:36px;height:36px}
        #${PANEL_ID} .codex-settings-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:700}
        #${PANEL_ID} .codex-settings-title small{color:#667085;font-size:12px;font-weight:500}
        #${PANEL_ID} .codex-icon{display:inline-block;width:16px;height:16px;background:currentColor;-webkit-mask:var(--codex-icon) center/contain no-repeat;mask:var(--codex-icon) center/contain no-repeat}
        #${PANEL_ID} .codex-settings-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:14px;padding:4px;border-radius:12px;background:#eef2f7}
        #${PANEL_ID} .codex-settings-tab{appearance:none;min-width:0;padding:8px 10px!important;border:0!important;border-radius:9px!important;background:transparent!important;color:#667085!important;font-size:13px!important;font-weight:650!important;cursor:pointer!important}
        #${PANEL_ID} .codex-settings-tab[aria-selected="true"]{background:#fff!important;color:#1d2939!important;box-shadow:0 1px 3px rgba(16,24,40,.1)}
        #${PANEL_ID} .codex-settings-tab:hover:not([aria-selected="true"]){color:#344054!important}
        #${PANEL_ID} .codex-settings-tab:focus-visible{outline:2px solid #1570ef!important;outline-offset:1px}
        #${PANEL_ID} [data-settings-panel][hidden]{display:none!important}
        #${PANEL_ID} .codex-settings-subtitle{margin:14px 0 10px;color:#475467;font-size:13px}
        #${PANEL_ID} .codex-settings-list{display:grid;gap:8px;max-height:52vh;overflow:auto}
        #${PANEL_ID} .codex-settings-row{padding:10px;border:1px solid #dfe3e8;border-radius:12px;background:#fff}
        #${PANEL_ID} .codex-settings-row.is-off{background:#f8fafc;color:#667085}
        #${PANEL_ID} .codex-settings-row-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
        #${PANEL_ID} .codex-settings-row-name{font-size:13px;font-weight:700;overflow-wrap:anywhere}
        #${PANEL_ID} .codex-settings-badge{flex:none;padding:2px 7px;border-radius:7px;background:#edf8f0;color:#176b35;font-size:11px;font-weight:700}
        #${PANEL_ID} .codex-settings-row.is-off .codex-settings-badge{background:#eef0f3;color:#667085}
        #${PANEL_ID} .codex-settings-row.is-deleted .codex-settings-badge{background:#fff1f0;color:#b42318}
        #${PANEL_ID} .codex-settings-meta{margin:5px 0 8px;color:#667085;font-size:12px;overflow-wrap:anywhere}
        #${PANEL_ID} .codex-settings-controls{display:grid;grid-template-columns:minmax(0,1fr) 36px 36px minmax(0,1fr);gap:6px}
        #${PANEL_ID} .codex-settings-button{appearance:none;min-width:0;min-height:34px;padding:6px 10px!important;border:1px solid #cfd7e3!important;border-radius:9px!important;background:#fff!important;color:#1d2939!important;cursor:pointer!important;font-size:12px!important;font-weight:650!important;overflow-wrap:anywhere}
        #${PANEL_ID} .codex-settings-button:hover:not(:disabled){background:#eef5ff!important;border-color:#9cc5ff!important}
        #${PANEL_ID} .codex-settings-button:disabled{opacity:.45;cursor:not-allowed!important}
        #${PANEL_ID} .codex-settings-button.primary{background:#17191c!important;border-color:#17191c!important;color:#fff!important}
        #${PANEL_ID} .codex-settings-button.primary:hover:not(:disabled){background:#2b2f33!important;border-color:#2b2f33!important;color:#fff!important}
        #${PANEL_ID} .codex-settings-button.danger{color:#b42318!important}
        #${PANEL_ID} .codex-settings-delete{grid-column:1/-1;color:#b42318!important;border-color:#f4b4b1!important;background:#fff9f9!important}
        #${PANEL_ID} .codex-settings-delete:hover:not(:disabled){color:#912018!important;background:#fff1f0!important;border-color:#e68c87!important}
        #${PANEL_ID} .codex-settings-export{margin-top:12px;padding:11px 12px;border:1px solid #dfe3e8;border-radius:12px;background:#f8fafc}
        #${PANEL_ID} .codex-settings-export strong{display:block;color:#344054;font-size:13px}
        #${PANEL_ID} .codex-settings-export-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
        #${PANEL_ID} .codex-settings-export-actions .codex-settings-button{display:inline-flex;align-items:center;justify-content:center;gap:7px}
        #${PANEL_ID} .codex-settings-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
        #${PANEL_ID} .codex-settings-danger-zone{margin-top:16px;padding:12px;border:1px solid #f4b4b1;border-radius:12px;background:#fff9f9}
        #${PANEL_ID} .codex-settings-danger-zone strong{display:block;color:#912018;font-size:13px}
        #${PANEL_ID} .codex-settings-danger-zone .codex-settings-note{margin:6px 0 10px}
        #${PANEL_ID} .codex-settings-danger-zone .codex-settings-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%}
        #${PANEL_ID} .codex-settings-footer{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid #e8edf3}
        #${PANEL_ID} .codex-settings-footer .codex-settings-button:first-child{grid-column:1/-1}
        #${PANEL_ID} .codex-settings-field{display:block;margin:12px 0;color:#344054;font-size:13px;font-weight:650}
        #${PANEL_ID} .codex-settings-field select,#${PANEL_ID} .codex-settings-field textarea{display:block;width:100%;margin-top:6px;padding:9px;border:1px solid #cfd7e3;border-radius:9px;background:#fff;color:#101828}
        #${PANEL_ID} .codex-settings-pace{padding:9px 12px;margin:8px 0;border:1px solid #dfe3e8;border-radius:12px;background:#f8fafc}
        #${PANEL_ID} .codex-settings-pace-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
        #${PANEL_ID} .codex-settings-pace label{font-size:12px;font-weight:650;color:#344054}
        #${PANEL_ID} .codex-settings-pace input{display:block;width:100%;min-width:0;margin-top:4px;padding:6px 9px;border:1px solid #cfd7e3;border-radius:8px;background:#fff;color:#101828}
        #${PANEL_ID} .codex-settings-pace .codex-settings-salary-input{margin:8px 0 0}
        #${PANEL_ID} .codex-settings-pace .codex-settings-note{margin:6px 0 8px}
        #${PANEL_ID} .codex-settings-pace .codex-settings-error:empty{display:none}
        #${PANEL_ID} .codex-settings-pace .codex-settings-error:not(:empty){min-height:0;margin:0 0 8px}
        #${PANEL_ID} .codex-settings-exclusions textarea{display:block;width:100%;min-height:76px;margin:7px 0 0;padding:8px 9px;border:1px solid #cfd7e3;border-radius:8px;background:#fff;color:#101828;resize:vertical;font-size:13px;line-height:1.4}
        #${PANEL_ID} .codex-settings-field textarea{min-height:190px;resize:vertical;white-space:pre-wrap;line-height:1.45}
        #${PANEL_ID} .codex-settings-error{min-height:20px;color:#b42318;font-size:12px}
        #${PANEL_ID} .codex-settings-note{margin:8px 0;color:#667085;font-size:12px}
        #${PANEL_ID} .codex-settings-checkbox{display:flex;gap:8px;align-items:center;margin:10px 0;font-size:13px}
        #${PANEL_ID} .codex-settings-checkbox input{width:17px;height:17px}
        @media(max-width:560px){#${PANEL_ID} .codex-settings-controls{grid-template-columns:minmax(0,1fr) 34px 34px}#${PANEL_ID} .codex-settings-controls .codex-settings-button:last-child{grid-column:1/-1}#${PANEL_ID} .codex-settings-footer,#${PANEL_ID} .codex-settings-export-actions,#${PANEL_ID} .codex-settings-tools{grid-template-columns:1fr}#${PANEL_ID} .codex-settings-footer .codex-settings-button:first-child{grid-column:auto}}
      </style>
      <div class="codex-settings-header">
        <img class="codex-settings-logo" src="data:image/svg+xml;base64,${HH_LOGO}" alt="hh.ru">
        <div class="codex-settings-title">${editId ? 'Настройка поиска' : 'Настройки автопоисков'} <small>v${SCRIPT_VERSION}</small></div>
        <button class="codex-settings-button" type="button" data-settings-action="collapse" aria-label="${collapsed ? 'Развернуть' : 'Свернуть'}" title="${collapsed ? 'Развернуть' : 'Свернуть'}">${icon(collapsed ? 'arrows-angle-expand' : 'dash-lg')}</button>
      </div>
      <div ${collapsed ? 'hidden' : ''}>
        ${editing ? `
          <div class="codex-settings-subtitle"><strong>${escapeHtml(editing.name)}</strong><br>ID поиска: ${escapeHtml(editing.id)}</div>
          <label class="codex-settings-checkbox"><input type="checkbox" data-settings-field="enabled" ${editing.enabled ? 'checked' : ''} ${editing.deletedOnHh ? 'disabled' : ''}>Откликаться по этому поиску</label>
          ${editing.deletedOnHh ? '<div class="codex-settings-note">Этот поиск отсутствует на HH. Настройки сохранены; включить его можно, если он снова появится.</div>' : ''}
          <label class="codex-settings-field">Резюме
            <select data-settings-field="resume">
              <option value="">Выберите резюме</option>
              ${resumeOptions.map((resume) => `<option value="${escapeHtml(resume.id)}" ${resume.id === editing.resumeId ? 'selected' : ''}>${escapeHtml(resume.title)}</option>`).join('')}
            </select>
          </label>
          <label class="codex-settings-field">Сопроводительное письмо
            <textarea data-settings-field="letter" spellcheck="true" placeholder="Текст письма для этого поиска">${escapeHtml(editing.letter || '')}</textarea>
          </label>
          <div class="codex-settings-error" role="alert"></div>
          <div class="codex-settings-note">Письмо хранится отдельно для этого поиска. Переносы абзацев сохраняются.</div>
          <div class="codex-settings-footer"><button class="codex-settings-button primary" type="button" data-settings-action="save">Сохранить</button><button class="codex-settings-button" type="button" data-settings-action="back">Назад без сохранения</button><button class="codex-settings-button" type="button" data-settings-action="refresh-resumes">Обновить резюме с HH</button></div>
        ` : `
          <div class="codex-settings-tabs" role="tablist" aria-label="Разделы настроек"><button class="codex-settings-tab" type="button" role="tab" data-settings-action="tab-mapping" aria-selected="${activeTab === 'mapping'}" aria-controls="${PANEL_ID}-mapping">Сопоставление</button><button class="codex-settings-tab" type="button" role="tab" data-settings-action="tab-general" aria-selected="${activeTab === 'general'}" aria-controls="${PANEL_ID}-general">Параметры</button></div>
          <section id="${PANEL_ID}-mapping" data-settings-panel="mapping" role="tabpanel" ${activeTab === 'mapping' ? '' : 'hidden'}>
          <div class="codex-settings-subtitle">Сначала свежие вакансии выбранных поисков, затем общий хвост. Новые поиски выключены до настройки. Отсутствующие на HH поиски помечаются после проверки полного списка.</div>
          <div class="codex-settings-list">
            ${settings.searches.map((search, index) => `<div class="codex-settings-row${search.enabled ? '' : ' is-off'}${search.deletedOnHh ? ' is-deleted' : ''}">
              <div class="codex-settings-row-top"><span class="codex-settings-row-name">${index + 1}. ${escapeHtml(search.name)}</span><span class="codex-settings-badge">${search.deletedOnHh ? 'Удалён на HH' : search.enabled ? 'Включён' : 'Выключен'}</span></div>
              <div class="codex-settings-meta">${escapeHtml(search.resumeTitle || 'Резюме не выбрано')} · ${normalizeLetterText(search.letter) ? 'письмо сохранено' : 'нет письма'}${search.deletedOnHh ? ` · старый ID: ${escapeHtml(search.id)}` : ''}</div>
              <div class="codex-settings-controls"><button class="codex-settings-button" type="button" data-settings-action="edit" data-search-id="${escapeHtml(search.id)}">Посмотреть / изменить</button><button class="codex-settings-button" type="button" data-settings-action="move-up" data-search-id="${escapeHtml(search.id)}" ${index === 0 || Boolean(settings.searches[index - 1]?.deletedOnHh) !== Boolean(search.deletedOnHh) ? 'disabled' : ''} aria-label="Поднять ${escapeHtml(search.name)}">↑</button><button class="codex-settings-button" type="button" data-settings-action="move-down" data-search-id="${escapeHtml(search.id)}" ${index === settings.searches.length - 1 || Boolean(settings.searches[index + 1]?.deletedOnHh) !== Boolean(search.deletedOnHh) ? 'disabled' : ''} aria-label="Опустить ${escapeHtml(search.name)}">↓</button><button class="codex-settings-button${search.enabled ? ' danger' : ''}" type="button" data-settings-action="toggle-search" data-search-id="${escapeHtml(search.id)}" ${search.deletedOnHh ? 'disabled' : ''}>${search.enabled ? 'Выключить' : 'Включить'}</button>${search.deletedOnHh ? `<button class="codex-settings-button codex-settings-delete" type="button" data-settings-action="delete-search" data-search-id="${escapeHtml(search.id)}">${pendingDeleteSearchId === search.id ? 'Подтвердить удаление из настроек' : 'Удалить из настроек'}</button>` : ''}</div>
            </div>`).join('')}
          </div>
          <div class="codex-settings-tools"><button class="codex-settings-button" type="button" data-settings-action="refresh-searches">Обновить поиски с HH</button><button class="codex-settings-button" type="button" data-settings-action="refresh-resumes">Обновить резюме с HH</button></div>
          </section>
          <section id="${PANEL_ID}-general" data-settings-panel="general" role="tabpanel" ${activeTab === 'general' ? '' : 'hidden'}>
          <div class="codex-settings-pace codex-settings-exclusions">
            <strong>Исключения по названию вакансии</strong>
            <textarea data-settings-field="title-exclusions" rows="3" placeholder="По одному слову или фразе в строке">${escapeHtml(settings.titleExclusions.join('\n'))}</textarea>
            <div class="codex-settings-note">По одному слову или фразе в строке. Совпадение по части заголовка, без учёта регистра; описание вакансии не проверяется. Пустой список отключает исключения.</div>
            <button class="codex-settings-button" type="button" data-settings-action="save-exclusions">Сохранить исключения</button>
          </div>
          <div class="codex-settings-pace">
            <strong>Когда добавлять сопроводительное письмо</strong>
            <label class="codex-settings-field">Правило для всех поисков
              <select data-settings-field="cover-letter-mode" aria-label="Когда добавлять сопроводительное письмо">
                <option value="always" ${coverLetterMode(settings) === 'always' ? 'selected' : ''}>Всегда, если HH даёт поле</option>
                <option value="required" ${coverLetterMode(settings) === 'required' ? 'selected' : ''}>Только если HH требует письмо</option>
              </select>
            </label>
            <div class="codex-settings-note">Текст берётся из настроек выбранного поиска. Во втором режиме скрипт не заполняет необязательное поле и не стирает уже введённый вами текст.</div>
            <button class="codex-settings-button" type="button" data-settings-action="save-cover-letter-mode">Сохранить правило</button>
          </div>
          <div class="codex-settings-pace">
            <strong>Единственный вопрос о зарплате</strong>
            <input class="codex-settings-salary-input" type="text" data-settings-field="salary-answer" value="${escapeHtml(settings.salaryAnswer)}" placeholder="Например: от 200000" aria-label="Ответ о желаемой зарплате">
            <div class="codex-settings-note">Только один однозначный вопрос о желаемой зарплате. Остальные анкеты — в ручной разбор. Пустое поле отключает автоответ.</div>
            <button class="codex-settings-button" type="button" data-settings-action="save-salary-answer">Сохранить ответ</button>
          </div>
          <div class="codex-settings-pace">
            <strong>Интервал между отправками</strong>
            <div class="codex-settings-pace-fields"><label>От, секунд<input type="number" min="5" max="600" step="1" data-settings-field="submission-min" value="${settings.submissionMinSeconds}"></label><label>До, секунд<input type="number" min="5" max="600" step="1" data-settings-field="submission-max" value="${settings.submissionMaxSeconds}"></label></div>
            <div class="codex-settings-note">По умолчанию 20–40 секунд. CAPTCHA всё равно требует ручного решения.</div>
            <div class="codex-settings-error" role="alert"></div>
            <button class="codex-settings-button" type="button" data-settings-action="save-pace">Сохранить интервал</button>
          </div>
          <div class="codex-settings-pace">
            <strong>Диагностика прохода</strong>
            <div class="codex-settings-note">На вакансии: ${vacancyPaceMin}–${vacancyPaceMax} с · между отправками: ${pace.submissionMinSeconds}–${pace.submissionMaxSeconds} с · CAPTCHA: ${state.captchaTotal || captchaEvents.length}${captchaEvents.length ? ` · последняя ${escapeHtml(new Date(captchaEvents.at(-1).at).toLocaleString())}` : ''}. Последние 50 событий включены в CSV.</div>
            <div class="codex-settings-note">Чаты: открыто ${Number(state.chatOpenCount) || 0} · откликов после открытия: ${Number(state.sentSinceChatOpen) || 0}/${[1, 2].includes(state.nextChatOpenAfterSent) ? state.nextChatOpenAfterSent : '—'}${state.chatOpenStatus ? ` · ${escapeHtml(state.chatOpenStatus)}` : ''}</div>
            <div class="codex-settings-note">Уведомления: открыто ${Number(state.notificationOpenCount) || 0}${state.notificationOpenStatus ? ` · ${escapeHtml(state.notificationOpenStatus)}` : ''}</div>
            <div class="codex-settings-note">Блокировка сна экрана: ${escapeHtml(screenWakeLockStatus(state))}. Работает только в видимой вкладке.</div>
          </div>
          <div class="codex-settings-export"><strong>Экспорт данных</strong><div class="codex-settings-export-actions"><button class="codex-settings-button" type="button" data-settings-action="export">${icon('file-earmark-arrow-down')}Общий CSV</button><button class="codex-settings-button" type="button" data-settings-action="manual-export" ${manualReviewCount(state) ? '' : 'disabled'}>${icon('file-earmark-arrow-down')}CSV ручного разбора</button></div></div>
          <div class="codex-settings-danger-zone"><strong>Данные скрипта</strong><div class="codex-settings-note">Удалит историю откликов, пропусков и очередь. Поиски, резюме и письма в настройках останутся.</div><button class="codex-settings-button codex-settings-delete" type="button" data-settings-action="reset-history">${icon('trash3')}Сбросить историю и очередь</button></div>
          </section>
          <div class="codex-settings-footer"><button class="codex-settings-button primary" type="button" data-settings-action="main">К виджету</button></div>
        `}
      </div>`;

    panel.scrollTop = panelScrollTop;
    const settingsList = panel.querySelector('.codex-settings-list');
    if (settingsList) settingsList.scrollTop = settingsListScrollTop;

    attachButtonHints(panel, state);

    panel.querySelector('[data-settings-action="collapse"]').onclick = () => {
      pendingDeleteSearchId = '';
      localStorage.setItem(PANEL_COLLAPSED_KEY, String(!collapsed));
      renderPanel(loadState());
    };
    if (collapsed) return;
    const openResumes = () => {
      pendingDeleteSearchId = '';
      if (location.pathname === '/applicant/my_resumes') {
        mergeResumeCatalog(discoverResumes());
        renderPanel(loadState());
      } else location.assign(RESUMES_URL);
    };
    panel.querySelector('[data-settings-action="refresh-resumes"]').onclick = openResumes;
    if (editing) {
      const resumeField = panel.querySelector('[data-settings-field="resume"]');
      const letterField = panel.querySelector('[data-settings-field="letter"]');
      const enabledField = panel.querySelector('[data-settings-field="enabled"]');
      const draft = () => ({
        enabled: enabledField.checked,
        resumeId: resumeField.value,
        letter: normalizeLetterText(letterField.value),
      });
      const hasUnsavedChanges = () => {
        const value = draft();
        return value.enabled !== editing.enabled || value.resumeId !== editing.resumeId
          || value.letter !== normalizeLetterText(editing.letter);
      };
      panel.querySelector('[data-settings-action="back"]').onclick = () => {
        if (hasUnsavedChanges() && !confirm('Изменения не сохранены. Вернуться к списку?')) return;
        setSettingsView('settings');
      };
      panel.querySelector('[data-settings-action="refresh-resumes"]').onclick = () => {
        if (hasUnsavedChanges() && !confirm('Изменения не сохранены. Обновить список резюме?')) return;
        openResumes();
      };
      panel.querySelector('[data-settings-action="save"]').onclick = () => {
        const value = draft();
        const resume = resumeOptions.find((entry) => entry.id === value.resumeId);
        if (value.enabled && (!value.resumeId || !value.letter)) {
          panel.querySelector('.codex-settings-error').textContent = 'Для включённого поиска выберите резюме и заполните письмо.';
          return;
        }
        if (value.enabled && (!resume || !settings.resumes.some((entry) => entry.id === value.resumeId))) {
          panel.querySelector('.codex-settings-error').textContent = 'Резюме не найдено на HH. Обновите список резюме.';
          return;
        }
        editing.enabled = value.enabled;
        editing.resumeId = value.resumeId;
        editing.resumeTitle = resume?.title || '';
        editing.letter = value.letter;
        saveSettings(settings);
        setSettingsView('settings');
      };
    } else {
      panel.querySelector('[data-settings-action="tab-mapping"]').onclick = () => setSettingsTab('mapping');
      panel.querySelector('[data-settings-action="tab-general"]').onclick = () => setSettingsTab('general');
      panel.querySelector('[data-settings-action="save-exclusions"]').onclick = () => {
        const field = panel.querySelector('[data-settings-field="title-exclusions"]');
        settings.titleExclusions = normalizeTitleExclusions(field.value);
        saveSettings(settings);
      };
      panel.querySelector('[data-settings-action="save-cover-letter-mode"]').onclick = () => {
        settings.coverLetterMode = panel.querySelector('[data-settings-field="cover-letter-mode"]').value;
        saveSettings(settings);
      };
      panel.querySelector('[data-settings-action="save-salary-answer"]').onclick = () => {
        settings.salaryAnswer = panel.querySelector('[data-settings-field="salary-answer"]').value.trim();
        saveSettings(settings);
      };
      panel.querySelector('[data-settings-action="save-pace"]').onclick = () => {
        const minField = panel.querySelector('[data-settings-field="submission-min"]');
        const maxField = panel.querySelector('[data-settings-field="submission-max"]');
        const min = Number(minField.value);
        const max = Number(maxField.value);
        if (!Number.isInteger(min) || !Number.isInteger(max) || min < 5 || max < min || max > 600) {
          panel.querySelector('.codex-settings-pace .codex-settings-error').textContent = 'Укажите целые секунды от 5 до 600; верхняя граница не меньше нижней.';
          return;
        }
        settings.submissionMinSeconds = min;
        settings.submissionMaxSeconds = max;
        saveSettings(settings);
      };
      panel.querySelector('[data-settings-action="main"]').onclick = () => setSettingsView('main');
      panel.querySelector('[data-settings-action="refresh-searches"]').onclick = () => {
        pendingDeleteSearchId = '';
        if (isAutosearchPage()) {
          void refreshSearchCatalog({ retireMissing: true }).then(() => renderPanel(loadState()));
        } else location.assign(AUTOSEARCH_URL);
      };
      panel.querySelector('[data-settings-action="export"]').onclick = () => exportResults(loadState());
      panel.querySelector('[data-settings-action="manual-export"]').onclick = () => exportManualReview(loadState());
      panel.querySelector('[data-settings-action="reset-history"]').onclick = () => {
        if (loadState().running) {
          showNotice('Сначала остановите проход откликов.');
          return;
        }
        if (!confirm('Удалить всю локальную историю и очередь этого скрипта? Настройки поисков и письма останутся.')) return;
        const fresh = emptyState();
        fresh.lastAction = 'История и очередь удалены. Настройки сохранены';
        saveState(fresh);
      };
      for (const button of panel.querySelectorAll('[data-search-id]')) {
        button.onclick = () => {
          const id = button.dataset.searchId;
          const index = settings.searches.findIndex((search) => search.id === id);
          if (index < 0) return;
          const action = button.dataset.settingsAction;
          if (action === 'delete-search') {
            if (!settings.searches[index].deletedOnHh) return;
            if (pendingDeleteSearchId === id) {
              pendingDeleteSearchId = '';
              deleteRetiredSearch(id);
            } else {
              pendingDeleteSearchId = id;
              renderPanel(loadState());
            }
            return;
          }
          pendingDeleteSearchId = '';
          if (action === 'edit') { setSettingsView(`edit:${id}`); return; }
          if (action === 'toggle-search') {
            const search = settings.searches[index];
            if (search.deletedOnHh) return;
            if (!search.enabled && !settingsAreComplete(search)) {
              setSettingsView(`edit:${id}`);
              return;
            }
            search.enabled = !search.enabled;
          } else if (action === 'move-up' && index > 0) {
            [settings.searches[index - 1], settings.searches[index]] = [settings.searches[index], settings.searches[index - 1]];
          } else if (action === 'move-down' && index < settings.searches.length - 1) {
            [settings.searches[index + 1], settings.searches[index]] = [settings.searches[index], settings.searches[index + 1]];
          }
          saveSettings(settings);
        };
      }
    }
  }

  let searchScrollInitialized = false;
  function renderPanel(state = loadState()) {
    // Clean up the detached toast created by versions before 2.1.
    const legacyNotice = document.getElementById(NOTICE_ID);
    if (legacyNotice?.remove) legacyNotice.remove();
    let panel = document.getElementById(PANEL_ID);
    if (!panel) {
      panel = document.createElement('section');
      panel.id = PANEL_ID;
      document.body.appendChild(panel);
    }
    const panelScrollTop = panel.scrollTop || 0;
    const previousSearchList = panel.querySelector('.codex-searches');
    const searchListScrollTop = previousSearchList?.scrollTop || 0;
    const previousActiveId = previousSearchList?.querySelector?.('.codex-search-row.is-active')
      ?.getAttribute?.('data-search-id') || '';
    const searchListWasVisible = Boolean(previousSearchList?.clientHeight);
    const collapsed = panelIsCollapsed();
    panel.style.cssText = `position:fixed;right:16px;bottom:16px;z-index:2147483647;width:${collapsed ? '330px' : '560px'};max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:${collapsed ? '10px 12px' : '16px'};border:1px solid #dfe3e8;border-radius:20px;background:#fff;color:#111820;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 14px 44px rgba(16,24,40,.18)`;
    if (settingsView() !== 'main') {
      renderSettingsPanel(panel, state, collapsed);
      return;
    }

    const phaseLabel = state.resumeLift?.status === 'pending' ? 'поднимаю резюме' : ({
      idle: 'готов',
      discover: 'читаю автопоиски',
      search: state.mode === 'live' ? 'ищу следующую вакансию' : 'собираю в очередь',
      apply: 'откликаюсь',
      preview: 'очередь готова',
      'apply-preview': 'отклики из очереди',
      captcha: 'CAPTCHA — пауза',
      'manual-review': 'ручной разбор',
      complete: 'завершено',
    }[state.phase] || state.phase);

    const collecting = state.phase === 'discover' || state.phase === 'search';
    const displayedQueueCount = state.mode === 'live'
      ? state.queue.length + (state.current ? 1 : 0)
      : collecting ? (state.freshQueue?.length || 0) + (state.resumeQueue?.length || 0)
        : state.queue.length;
    const queueDetails = state.mode === 'live'
      ? ' · без накопления'
      : collecting ? ` · из текущих выдач: ${state.freshQueue?.length || 0} · общий хвост: ${state.resumeQueue?.length || 0}`
        : '';
    const savedQueueCount = uniqueQueueItems([
      state.current,
      ...(state.savedQueue || []),
      ...(state.queue || []),
      ...(state.freshQueue || []),
      ...(state.resumeQueue || []),
    ], state.seen || {}).filter(isTargetRoleTitle).length;
    const manualCount = manualReviewCount(state);
    const inManualReview = state.mode === 'manual-review' && Boolean(state.manualReviewCurrent);
    const manualReviewPaused = inManualReview && Boolean(state.manualReviewPaused);
    const dailyProgress = dailyProgressState(state);
    const isBlockingMessage = state.captchaActive || (
      !/^CAPTCHA исчезла/i.test(state.lastAction || '')
      && /(?:запрещен|ошиб|не предложил|лимит|captcha|капч)/i.test(state.lastAction || '')
    );
    const statusText = state.captchaActive
      ? 'CAPTCHA'
      : inManualReview ? (manualReviewPaused ? 'Разбор на паузе' : 'Ручной разбор')
        : state.running ? 'Работает' : state.phase === 'complete' ? 'Завершено' : 'Пауза';
    const toggleLabel = inManualReview
      ? (manualReviewPaused ? 'Продолжить разбор' : 'Пауза разбора')
      : state.running ? 'Пауза' : 'Лайв режим';
    const skipCurrentButton = `<button class="codex-action" data-action="skip-current" ${state.captchaActive || !inManualReview && (!state.current || state.current.stage === 'submitting') ? 'disabled' : ''}>${icon('skip-end-fill')}Пропустить текущую</button>`;

    panel.innerHTML = `
      <style>
        #${PANEL_ID},#${PANEL_ID} *{box-sizing:border-box}
        #${PANEL_ID} button{font-family:inherit}
        #${PANEL_ID} .codex-header{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:10px}
        #${PANEL_ID} .codex-logo{display:block;width:36px;height:36px}
        #${PANEL_ID} .codex-title{min-width:0;font-size:16px;font-weight:700;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        #${PANEL_ID} .codex-version{margin-left:4px;color:#697386;font-size:12px;font-weight:500}
        #${PANEL_ID} .codex-icon{display:inline-block;width:18px;height:18px;flex:0 0 18px;background:currentColor;-webkit-mask:var(--codex-icon) center/contain no-repeat;mask:var(--codex-icon) center/contain no-repeat}
        #${PANEL_ID} .codex-status{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:6px 12px;border:1px solid #dfe3e8;border-radius:10px;background:#f5f7f9;color:#52606d;font-size:13px;font-weight:700}
        #${PANEL_ID} .codex-status.is-running{border-color:#a9d9b7;background:#edf8f0;color:#176b35}
        #${PANEL_ID} .codex-status.is-blocked{border-color:#f4b9b9;background:#fff1f1;color:#b42318}
        #${PANEL_ID} .codex-collapse{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0!important;border:1px solid #d5dae1!important;border-radius:10px!important;background:#fff!important;color:#344054!important;cursor:pointer!important}
        #${PANEL_ID} .codex-collapse:hover{background:#f5f7f9!important;border-color:#aeb6c2!important}
        #${PANEL_ID} .codex-alert{display:flex;align-items:flex-start;gap:8px;margin:14px 0 10px;padding:11px 12px;border:1px solid #dfe3e8;border-radius:12px;background:#f8fafc;color:#344054;font-size:13px;font-weight:550}
        #${PANEL_ID} .codex-alert .codex-icon{margin-top:1px}
        #${PANEL_ID} .codex-alert.is-blocked{border-color:#f4b9b9;background:#fff1f1;color:#b42318}
        #${PANEL_ID} .codex-alert.is-ok{border-color:#a9d9b7;background:#edf8f0;color:#176b35}
        #${PANEL_ID} .codex-mode{margin:0 0 10px;color:#52606d;font-size:14px;font-weight:600}
        #${PANEL_ID} .codex-searches{max-height:230px;overflow:auto;margin:0 0 12px;border-top:1px solid #edf0f3;border-bottom:1px solid #edf0f3}
        #${PANEL_ID} .codex-search-row{display:grid;grid-template-columns:24px minmax(0,1fr) 84px 76px;align-items:center;gap:8px;min-height:32px;padding:4px 8px;border-bottom:1px solid #f0f2f5;color:#667085;font-size:12px}
        #${PANEL_ID} .codex-search-row:last-child{border-bottom:0}
        #${PANEL_ID} .codex-search-row.is-active{border-radius:10px;background:#eef5ff;color:#155eef}
        #${PANEL_ID} .codex-search-index{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#f1f3f5;color:#667085;font-weight:700}
        #${PANEL_ID} .codex-search-row:not(:last-child) .codex-search-index::after{content:"";position:absolute;z-index:-1;top:22px;left:50%;width:2px;height:10px;transform:translateX(-50%);background:#dfe4ea}
        #${PANEL_ID} .codex-search-row.is-active:not(:last-child) .codex-search-index::after{background:#a9ccff}
        #${PANEL_ID} .codex-search-row.is-active .codex-search-index{background:#1570ef;color:#fff}
        #${PANEL_ID} .codex-search-name{overflow:hidden;color:#1d2939;font-weight:650;white-space:nowrap;text-overflow:ellipsis}
        #${PANEL_ID} .codex-search-count{min-width:0;overflow:hidden;text-align:right;white-space:nowrap;text-overflow:ellipsis}
        #${PANEL_ID} .codex-search-state{display:flex;min-width:0;align-items:center;gap:5px;overflow:hidden;white-space:nowrap}
        #${PANEL_ID} .codex-search-dot{width:7px;height:7px;border-radius:50%;background:#b8c0cc}
        #${PANEL_ID} .codex-search-row.is-active .codex-search-dot{background:#1570ef}
        #${PANEL_ID} .codex-search-empty{padding:12px 4px;color:#667085;text-align:center}
        #${PANEL_ID} .codex-metrics{display:grid;grid-template-columns:repeat(4,1fr);margin:0 0 10px;padding:10px 0;border-bottom:1px solid #edf0f3}
        #${PANEL_ID} .codex-metric{padding:0 8px;border-right:1px solid #e4e7ec;text-align:center;color:#475467;font-size:12px}
        #${PANEL_ID} .codex-metric:last-child{border-right:0}
        #${PANEL_ID} .codex-metric strong{display:block;margin-top:2px;color:#101828;font-size:22px;line-height:1.15;letter-spacing:-.02em}
        #${PANEL_ID} .codex-limit{margin-bottom:13px;color:#475467;font-size:12px}
        #${PANEL_ID} .codex-progress-line{display:flex;align-items:center;gap:8px;margin-top:6px}
        #${PANEL_ID} .codex-progress-track{height:7px;flex:1;overflow:hidden;border-radius:99px;background:#e9edf2}
        #${PANEL_ID} .codex-progress-value{height:100%;border-radius:inherit;background:#1570ef}
        #${PANEL_ID} .codex-progress-label{min-width:34px;color:#344054;font-weight:700;text-align:right}
        #${PANEL_ID} .codex-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        #${PANEL_ID} .codex-action{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:0;width:100%;min-height:42px;padding:9px 12px!important;border:1px solid #d0d5dd!important;border-radius:12px!important;background:#fff!important;color:#1d2939!important;font:650 13px/1.2 inherit!important;text-align:center!important;cursor:pointer!important;box-shadow:0 1px 2px rgba(16,24,40,.04);transition:background .15s,border-color .15s,box-shadow .15s,transform .05s}
        #${PANEL_ID} .codex-action:hover:not(:disabled){border-color:#98a2b3!important;background:#f8fafc!important;box-shadow:0 2px 5px rgba(16,24,40,.08)}
        #${PANEL_ID} .codex-action:focus-visible{outline:3px solid rgba(21,112,239,.22)!important;outline-offset:2px}
        #${PANEL_ID} .codex-action:active:not(:disabled){transform:translateY(1px)}
        #${PANEL_ID} .codex-action:disabled{opacity:.4!important;cursor:not-allowed!important;box-shadow:none!important}
        #${PANEL_ID} .codex-action-wide{grid-column:1/-1}
        #${PANEL_ID} .codex-action-utility{grid-column:auto}
        #${PANEL_ID} .codex-action-primary{background:#17191c!important;border-color:#17191c!important;color:#fff!important;font-size:14px!important}
        #${PANEL_ID} .codex-action-primary:hover:not(:disabled){background:#2b2f33!important;border-color:#2b2f33!important}
        #${PANEL_ID} .codex-action-stop{background:#fff1f1!important;border-color:#f4b9b9!important;color:#b42318!important}
        #${PANEL_ID} .codex-action-manual{background:#eef5ff!important;border-color:#9cc5ff!important;color:#155eef!important}
        #${PANEL_ID} .codex-action-success{background:#edf8f0!important;border-color:#a9d9b7!important;color:#176b35!important}
        #${PANEL_ID} .codex-action-danger{background:#fff7f7!important;border-color:#f0b2b2!important;color:#b42318!important}
        #${PANEL_ID} .codex-section-label{grid-column:1/-1;margin:4px 0 -2px;color:#667085;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
        #${PANEL_ID} .codex-divider{grid-column:1/-1;height:1px;margin:2px 0;background:#edf0f3}
        @media(max-width:560px){#${PANEL_ID} .codex-search-row{grid-template-columns:22px minmax(0,1fr) 70px}#${PANEL_ID} .codex-search-state{display:none}#${PANEL_ID} .codex-actions{grid-template-columns:1fr}#${PANEL_ID} .codex-action,#${PANEL_ID} .codex-action-wide,#${PANEL_ID} .codex-action-utility{grid-column:1/-1}}
      </style>
      <div class="codex-header">
        <img class="codex-logo" src="data:image/svg+xml;base64,${HH_LOGO}" width="36" height="36" alt="hh.ru">
        <div class="codex-title">${collapsed ? 'HH' : 'Автоотклик · HH'} <span class="codex-version">v${SCRIPT_VERSION}</span></div>
        <span class="codex-status${state.captchaActive || isBlockingMessage ? ' is-blocked' : state.running || (inManualReview && !manualReviewPaused) ? ' is-running' : ''}" title="${escapeHtml(state.lastAction)}">${icon(state.captchaActive ? 'shield-exclamation' : state.running || (inManualReview && !manualReviewPaused) ? 'arrow-repeat' : 'pause-fill')}${escapeHtml(statusText)}</span>
        <button class="codex-collapse" type="button" data-action="collapse" aria-label="${collapsed ? 'Развернуть' : 'Свернуть'}" title="${collapsed ? 'Развернуть' : 'Свернуть'}" aria-expanded="${!collapsed}" aria-controls="${PANEL_ID}-details">${icon(collapsed ? 'arrows-angle-expand' : 'dash-lg')}</button>
      </div>
      <div id="${PANEL_ID}-details" ${collapsed ? 'hidden' : ''} style="display:${collapsed ? 'none' : 'block'}">
      <div class="codex-alert${isBlockingMessage ? ' is-blocked' : ''}">${isBlockingMessage ? icon('exclamation-circle') : ''}<span>${escapeHtml(state.lastAction)}</span></div>
      ${state.captchaActive ? `<div style="margin:0 0 8px;padding:8px;border:1px solid #ef9a9a;border-radius:8px;background:#ffebee;color:#9b1c1c">CAPTCHA зафиксирована${state.captchaDetectedAt ? ` · ${escapeHtml(new Date(state.captchaDetectedAt).toLocaleTimeString())}` : ''}. Очередь сохранена.</div>` : ''}
      <div class="codex-mode">Режим: ${escapeHtml(phaseLabel)} · очередь: ${displayedQueueCount}${queueDetails}</div>
      <div class="codex-searches">${searchSummary(state)}</div>
      <div class="codex-metrics">
        <div class="codex-metric">Отправлено<strong>${state.sent.length}</strong></div>
        <div class="codex-metric">Пропущено<strong>${state.skipped.length}</strong></div>
        <div class="codex-metric">Ошибки<strong>${state.errors.length}</strong></div>
        <div class="codex-metric">Ручной<strong>${manualCount}</strong></div>
      </div>
      <div class="codex-limit">За 24 часа учтено: <strong>${dailyProgress.recorded}</strong> · ${dailyProgress.pushConfirmed ? `HH сообщил: ${HH_DAILY_DISPLAY_LIMIT}` : `лимит HH: ${HH_DAILY_DISPLAY_LIMIT} (контроль по пушу)`}
        <div class="codex-progress-line"><div class="codex-progress-track" role="progressbar" aria-label="Дневной лимит откликов" aria-valuemin="0" aria-valuemax="${HH_DAILY_DISPLAY_LIMIT}" aria-valuenow="${Math.min(dailyProgress.count, HH_DAILY_DISPLAY_LIMIT)}"><div class="codex-progress-value" style="width:${dailyProgress.percent}%"></div></div><span class="codex-progress-label">${dailyProgress.percent}%</span></div>
      </div>
      <div class="codex-actions">
        ${inManualReview ? `<div class="codex-section-label">Ручной разбор</div><button class="codex-action codex-action-success" data-action="manual-check" ${state.captchaActive || manualReviewPaused ? 'disabled' : ''}>${icon('check2-circle')}Проверить отклик</button><button class="codex-action codex-action-manual" data-action="manual-next" ${state.captchaActive || manualReviewPaused ? 'disabled' : ''}>${icon('arrow-right')}Отложить</button>${skipCurrentButton}<button class="codex-action" data-action="manual-exit">${icon('x-lg')}Выйти из разбора</button><div class="codex-divider"></div>` : ''}
        <button class="codex-action codex-action-primary${state.running || (inManualReview && !manualReviewPaused) ? ' codex-action-stop' : ''}" data-action="toggle" ${state.captchaActive ? 'disabled' : ''}>${icon(state.running || (inManualReview && !manualReviewPaused) ? 'pause-fill' : 'play-fill')}${escapeHtml(toggleLabel)}</button>
        <button class="codex-action" data-action="scan" ${state.captchaActive || inManualReview || state.running ? 'disabled' : ''}>${icon('arrow-repeat')}Собрать в очередь</button>
        <button class="codex-action" data-action="saved" ${state.captchaActive || inManualReview || state.running || !savedQueueCount ? 'disabled' : ''}>${icon('list-ul')}Отклик из очереди (${savedQueueCount})</button>
        <button class="codex-action codex-action-manual" data-action="manual-start" ${state.captchaActive || state.running || inManualReview || !manualCount ? 'disabled' : ''}>${icon('journal-text')}Ручной разбор (${manualCount})</button>
        ${inManualReview ? '' : skipCurrentButton}
        <button class="codex-action" data-action="settings">${icon('gear')}Настройки</button>
      </div>
      </div>`;

    panel.scrollTop = panelScrollTop;
    const searchList = panel.querySelector('.codex-searches');
    if (searchList) {
      searchList.scrollTop = searchListScrollTop;
      if (!collapsed) {
        scrollActiveSearchIntoView(searchList, previousActiveId,
          !searchScrollInitialized || !searchListWasVisible);
        searchScrollInitialized = true;
      }
    }

    attachButtonHints(panel, state);

    panel.querySelector('[data-action="collapse"]').onclick = () => {
      try { localStorage.setItem(PANEL_COLLAPSED_KEY, String(!collapsed)); }
      catch { showNotice('Не удалось сохранить вид окна. Проверьте доступ к локальному хранилищу.'); return; }
      // Не сохраняем прежний снимок state: проход мог продвинуться во время клика.
      renderPanel(loadState());
    };

    const manualStart = panel.querySelector('[data-action="manual-start"]');
    if (manualStart) manualStart.onclick = () => startManualReview();

    const manualCheck = panel.querySelector('[data-action="manual-check"]');
    if (manualCheck) manualCheck.onclick = () => {
      const current = loadState();
      if (current.manualReviewPaused) return;
      if (current.captchaActive || captchaNotice()) { pauseForCaptcha(current, captchaNotice()); return; }
      const item = current.manualReviewCurrent;
      if (!item) return;
      if (vacancyIdFromUrl(location.href) !== item.id) {
        showNotice('Откройте текущую вакансию ручного разбора перед проверкой отклика.');
        return;
      }
      if (skipClosedManualReviewItem(current, item)) return;
      const confirmed = priorApplicationReason();
      if (!confirmed || !/отклик|резюме доставлено/i.test(confirmed)) {
        showNotice('HH пока не подтвердил отправку этого отклика.');
        return;
      }
      completeManualReviewItem(current, 'sent', item, `ручной разбор: ${confirmed}`,
        `Ручной отклик подтверждён: ${item.title}`);
    };

    const manualNext = panel.querySelector('[data-action="manual-next"]');
    if (manualNext) manualNext.onclick = () => {
      const current = loadState();
      if (current.manualReviewPaused) return;
      if (current.captchaActive || captchaNotice()) { pauseForCaptcha(current, captchaNotice()); return; }
      const item = current.manualReviewCurrent;
      if (!item) return;
      if (skipClosedManualReviewItem(current, item)) return;
      current.manualReviewQueue = uniqueManualReviewItems([...(current.manualReviewQueue || []), item]);
      current.manualReviewCurrent = null;
      current.lastAction = `Отложено до конца ручной очереди: ${item.title}`;
      saveState(current);
      openNextManualReview(current);
    };

    const manualExit = panel.querySelector('[data-action="manual-exit"]');
    if (manualExit) manualExit.onclick = () => {
      const current = loadState();
      exitManualReview(current);
      saveState(current);
      if (!isAutosearchPage()) location.assign(AUTOSEARCH_URL);
    };

    panel.querySelector('[data-action="toggle"]').onclick = () => {
      const current = loadState();
      if (current.resumeLift?.status === 'pending') {
        if (current.running) {
          if (!ownsRun()) {
            showNotice('Проход работает в другой вкладке HH. Поставьте его на паузу там.');
            return;
          }
          current.running = false;
          current.lastAction = 'Поднятие резюме остановлено пользователем';
          saveState(current);
        } else resumePausedRun();
        return;
      }
      if (current.mode === 'manual-review' && current.manualReviewCurrent) {
        if (current.manualReviewPaused) {
          resumeManualReview(current);
          saveState(current);
          openNextManualReview(current);
        } else {
          pauseManualReview(current);
          saveState(current);
        }
        return;
      }
      if (current.running) {
        if (!ownsRun()) {
          showNotice('Проход работает в другой вкладке HH. Поставьте его на паузу там.');
          return;
        }
        current.running = false;
        current.lastAction = 'Остановлено пользователем';
        saveState(current);
        return;
      }
      if (current.mode === 'live' && canResumeAutomatedRun(current)) {
        resumePausedRun();
        return;
      }
      // Новый проход читает поиски по приоритету, но сразу откликается на
      // найденную вакансию. Сканирование и сохранённая очередь остаются отдельно.
      startNewRun('live');
    };

    panel.querySelector('[data-action="skip-current"]').onclick = () => {
      const current = loadState();
      if (current.captchaActive || captchaNotice()) {
        pauseForCaptcha(current, captchaNotice());
        return;
      }
      if (current.mode === 'manual-review' && current.manualReviewCurrent) {
        const item = current.manualReviewCurrent;
        current.manualReviewPaused = false;
        completeManualReviewItem(current, 'skipped', item, 'пропущено вручную: отклик невозможен',
          `Пропущено вручную, продолжаю разбор: ${item.title}`);
        return;
      }
      const item = current.current;
      if (!item) {
        showNotice('Нет текущей вакансии для пропуска.');
        return;
      }
      if (item.stage === 'submitting') {
        showNotice('Отправка уже началась. Сначала проверьте, подтвердил ли HH отклик.');
        return;
      }
      if (current.running && !ownsRun()) {
        showNotice('Проход работает в другой вкладке HH. Пропустите вакансию там.');
        return;
      }

      // Ручной пропуск считается окончательной обработкой: вакансия больше
      // не попадёт ни в новый проход, ни в сохранённую очередь.
      if (!current.running && !claimRunOwnership()) return;
      current.running = true;
      markResult(current, 'skipped', item, 'пропущено вручную: отклик невозможен');
      current.lastAction = `Пропущено вручную, продолжаю ${current.mode === 'live' ? 'лайв-проход' : 'очередь'}: ${item.title}`;
      saveState(current);
      nextItem(current);
    };

    panel.querySelector('[data-action="saved"]').onclick = () => {
      const current = loadState();
      if (current.running) return;
      if (current.mode === 'apply' && canResumeAutomatedRun(current)) {
        resumePausedRun();
        return;
      }
      startSavedQueue();
    };

    panel.querySelector('[data-action="scan"]').onclick = () => {
      const current = loadState();
      if (current.mode === 'scan' && canResumeAutomatedRun(current)) {
        resumePausedRun();
        return;
      }
      startNewRun('scan');
    };
    panel.querySelector('[data-action="settings"]').onclick = () => {
      const current = loadState();
      if (current.running) {
        if (!ownsRun()) {
          showNotice('Проход работает в другой вкладке HH. Откройте настройки после остановки там.');
          return;
        }
        current.running = false;
        current.lastAction = 'Пауза: открыты настройки автопоисков';
        saveState(current);
      }
      if (current.mode === 'manual-review' && current.manualReviewCurrent && !current.manualReviewPaused) {
        pauseManualReview(current);
        saveState(current);
      }
      localStorage.setItem(PANEL_COLLAPSED_KEY, 'false');
      setSettingsView('settings');
    };
  }

  function keepPanelVisible() {
    if (!document.documentElement) return;
    const observer = new MutationObserver(() => {
      if (document.body && !document.getElementById(PANEL_ID)) renderPanel();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  function watchCatalogHydration() {
    if (!isAutosearchPage() && location.pathname !== '/applicant/my_resumes') return;
    let timer = null;
    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => syncCatalogOnPage(), 180);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); if (timer) clearTimeout(timer); }, 15000);
  }

  let runStarted = false;
  async function run() {
    const state = loadState();
    renderPanel(state);
    if (!state.running || runStarted) return;
    if (!claimRunOwnership(false)) return;
    runStarted = true;
    const ownershipTimer = setInterval(() => { if (loadState().running) renewRunOwnership(); }, 15000);

    try {
      if (guardCaptcha(state)) return;
      const limitNotice = observedDailyLimitNotice();
      if (limitNotice) {
        pauseForDailyLimit(state, limitNotice);
        return;
      }
      if (isRateLimitPage()) {
        pauseForBlock(state, 'ограничение частоты HH');
        return;
      }

      if (state.resumeLift?.status === 'pending') await processResumeLift(state);
      else if (isAutosearchPage()) await handleAutosearch(state);
      else if (isSearchPage()) await handleSearch(state);
      else if (isResponsePage()) await handleResponse(state);
      else if (location.pathname.startsWith('/vacancy/')) await handleVacancy(state);
      // Виджет доступен на всём hh.ru; страницы вне маршрута откликов
      // не должны останавливать проход, идущий в другой вкладке.
      else return;
    } catch (error) {
      const current = loadState();
      const wasRunning = current.running;
      current.running = false;
      current.errors.push({
        id: current.current?.id || '',
        title: current.current?.title || '',
        searchName: current.current?.searchName || '',
        reason: error?.message || String(error),
        at: new Date().toISOString(),
      });
      current.lastAction = `Ошибка: ${error?.message || error}`;
      saveState(current);
      if (wasRunning) playAutomaticStopSignal();
      console.error('[HH Fresh Saved Searches]', error);
    } finally {
      clearInterval(ownershipTimer);
      if (!loadState().running) releaseRunOwnership();
      runStarted = false;
    }
  }

  disableLegacyScript();
  syncCatalogOnPage();
  watchCatalogHydration();
  startCaptchaObserver();
  startDailyLimitObserver();
  scheduleLimitProgressRefresh(loadState());
  document.addEventListener('visibilitychange', () => { void syncScreenWakeLock(loadState()); });
  renderPanel();
  keepPanelVisible();
  void prepareManualReviewPage();
  void run();
  void syncScreenWakeLock(loadState());
})();
