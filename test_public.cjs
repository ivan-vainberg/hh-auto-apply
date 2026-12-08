const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, 'hh_saved_search_fresh_auto_apply.user.js'), 'utf8');
const entry = script.lastIndexOf('  disableLegacyScript();');
assert.ok(entry > 0, 'Userscript entry point was not found');

const source = `${script.slice(0, entry)}
  globalThis.testApi = { defaultSettings, loadSettings, mergeSearchCatalog,
    configuredSearches, settingsAreComplete, saveSettings };
})();`;
const values = new Map();
const context = vm.createContext({
  URL, URLSearchParams,
  localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  },
  document: {},
});
vm.runInContext(source, context, { filename: 'hh_saved_search_fresh_auto_apply.user.js' });

const api = context.testApi;
assert.equal(api.defaultSettings().searches.length, 0);
assert.equal(api.defaultSettings().resumes.length, 0);
assert.equal(api.configuredSearches().length, 0);
assert.equal(api.mergeSearchCatalog([{ savedSearchId: '123', name: 'Тестовый поиск' }]), true);

const settings = api.loadSettings();
assert.equal(settings.searches.length, 1);
assert.equal(settings.searches[0].enabled, false);
assert.equal(api.configuredSearches().length, 0);
assert.equal(api.settingsAreComplete(settings.searches[0]), false);

settings.searches[0].enabled = true;
settings.searches[0].resumeId = 'resume-example';
settings.searches[0].resumeTitle = 'Тестовое резюме';
settings.searches[0].letter = 'Тестовое письмо';
api.saveSettings(settings);
assert.equal(api.configuredSearches().length, 1);
assert.equal(api.settingsAreComplete(api.loadSettings().searches[0]), true);

console.log('Public defaults and onboarding: OK');
