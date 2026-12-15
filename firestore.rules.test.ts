import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Static verification suite ensuring firestore.rules encodes every Dirty Dozen
 * invariant documented in security_spec.md and synchronized with firebase-blueprint.json.
 */
const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('rules declare rules_version 2 and default-deny safety net', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('UserProfile schema keys in rules match firebase-blueprint.json verbatim', () => {
  const required = blueprint.entities.UserProfile.required as string[];
  for (const field of required) {
    assert.ok(rules.includes(`'${field}'`), `Missing UserProfile field ${field} in rules`);
  }
  assert.match(rules, /allow list:\s*if false;/);
});

test('WatchlistItem schema keys and Master Gate exist in rules', () => {
  const required = blueprint.entities.WatchlistItem.required as string[];
  for (const field of required) {
    assert.ok(rules.includes(`'${field}'`), `Missing WatchlistItem field ${field} in rules`);
  }
  assert.match(rules, /userProfileExists\(userId\)/);
  assert.match(rules, /existing\(\)\.ownerId\s*==\s*request\.auth\.uid/);
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /incoming\(\)\.dramaId\s*==\s*existing\(\)\.dramaId/);
});
