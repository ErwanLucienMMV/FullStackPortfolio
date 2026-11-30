const assert = require('node:assert/strict');
const { test } = require('node:test');
const { DependencyFailure, failureDetails } = require('../dist/diagnostics');

test('dependency diagnostics retain useful categories without leaking upstream messages or secrets', () => {
  const secret = 'https://private.example.test?token=secret-personal-message';
  for (const error of [new Error(secret), new TypeError(secret), new SyntaxError(secret), Object.assign(new Error(secret), { code: secret })]) {
    assert.ok(!JSON.stringify(failureDetails(error)).includes(secret));
  }
  assert.deepEqual(failureDetails(new DependencyFailure('webhook_rejected', 429)), { reason: 'webhook_rejected', status: 429 });
  assert.deepEqual(failureDetails(Object.assign(new Error(secret), { code: 'ENOENT' })), { reason: 'ENOENT' });
  assert.deepEqual(failureDetails(new DOMException(secret, 'TimeoutError')), { reason: 'timeout_or_cancelled' });
  assert.deepEqual(failureDetails(new SyntaxError(secret)), { reason: 'invalid_json' });
});
