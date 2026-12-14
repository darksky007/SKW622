'use strict';

const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { test } = require('node:test');

const lock = require('../package-lock.json');
const serverLock = require('../../server/package-lock.json');

test('the client and server lockfiles contain no affected cross-spawn versions', () => {
  for (const [label, { packages }] of [['client', lock], ['server', serverLock]]) {
    assert.ok(packages, `Missing dependency inventory: ${label}`);
    for (const [path, { version }] of Object.entries(packages)) {
      if (!path.endsWith('/cross-spawn')) continue;
      const [major, minor, patch] = version.split('.').map(Number);
      assert.match(version, /^\d+\.\d+\.\d+$/, path);
      assert.ok(major > 7 ||
        (major === 7 && (minor > 1 || (minor === 1 && patch >= 1))) ||
        (major === 6 && (minor > 0 || patch >= 8)),
      `${label}: ${path} resolves to ${version}`);
    }
  }
});

for (const [path, { dependencies }] of Object.entries(lock.packages)) {
  if (!dependencies?.['cross-spawn']) continue;
  test(`${path} can run a normal command with separate arguments`, () => {
    const requireFromParent = createRequire(resolve(__dirname, '..', path, 'package.json'));
    const args = ['-e', 'console.log(process.argv[1])', 'two words'];
    if (path.endsWith('/execa')) {
      const execa = requireFromParent('./index.js');
      assert.equal(execa.sync(process.execPath, args).stdout, 'two words');
    } else {
      const result = requireFromParent('cross-spawn').sync(process.execPath, args, { encoding: 'utf8' });
      assert.ifError(result.error);
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trimEnd(), 'two words');
    }
  });
}
