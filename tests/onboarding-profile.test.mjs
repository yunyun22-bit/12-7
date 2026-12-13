import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('first setup and later profile edits require every basic field', () => {
  const required = ['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'];
  for (const field of required) {
    assert.ok(appSource.includes(`'${field}'`), `missing required field: ${field}`);
  }
  assert.match(appSource, /name="nickname"[^>]*required/);
  assert.match(appSource, /name="year" required/);
  assert.match(appSource, /name="gender" required/);
  assert.match(appSource, /function validateOnboardingStep\(\)[\s\S]*?const missing = \['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'\]/);
  assert.match(appSource, /const requiredFields = \['nickname','major','year','gender','zodiac','mbti','religion','education','hometown'\]/);
});
