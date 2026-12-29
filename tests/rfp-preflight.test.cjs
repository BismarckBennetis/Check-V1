const test = require('node:test');
const assert = require('node:assert/strict');
const { inspect } = require('../scripts/rfp-preflight.cjs');

test('RFP-005 bloqueia colisao Git', () => {
  assert.deepEqual(
    inspect('function Git { git }'),
    ['RFP-005']
  );
});

test('RFP-005 aceita nome distinto', () => {
  assert.deepEqual(
    inspect('function Invoke-RepoGit { & $gitExe @args }'),
    []
  );
});

test('RFP-009 bloqueia argumento sem aspas', () => {
  assert.deepEqual(
    inspect('Invoke-RepoGit -c core.whitespace=blank-at-eol,cr-at-eol diff'),
    ['RFP-009']
  );
});

test('RFP-009 aceita argumento delimitado', () => {
  assert.deepEqual(
    inspect('Invoke-RepoGit -c "core.whitespace=blank-at-eol,cr-at-eol" diff'),
    []
  );
});

test('STAGING-AMPLO bloqueia staging indiscriminado', () => {
  assert.deepEqual(inspect('git add .'), ['STAGING-AMPLO']);
});

test('STAGING-AMPLO aceita staging seletivo', () => {
  assert.deepEqual(inspect('git add -- docs/RFP-01.md'), []);
});
