import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('first setup requires only nickname, major, year and avatar; other details stay optional', () => {
  const required = ['nickname','major','year'];
  for (const field of required) {
    assert.ok(appSource.includes(`'${field}'`), `missing required field: ${field}`);
  }
  assert.doesNotMatch(appSource, /學歷|education-profile|name="education"/);
  assert.match(appSource, /name="nickname"[^>]*required/);
  assert.match(appSource, /name="year" required/);
  assert.match(appSource, /function validateOnboardingStep\(\)[\s\S]*?const missing = \['nickname','major','year'\]/);
  assert.match(appSource, /if \(step\.type === 'avatar'[\s\S]*?if \(!selectedRole\)/);
  const basicStart = appSource.indexOf('function renderOnboardingBasicPage');
  const basicEnd = appSource.indexOf('\nfunction renderOnboardingOptionPage', basicStart);
  const basicPage = appSource.slice(basicStart, basicEnd);
  for (const [field, label] of [['gender','性別（選填）'],['zodiac','星座（選填）'],['mbti','MBTI（選填）'],['religion','宗教信仰（選填）'],['hometown','家鄉（選填）']]) {
    assert.match(basicPage, new RegExp(`renderWizardOptions\\('${label}'[\\s\\S]*?'${field}', false, false\\)`));
  }
});
