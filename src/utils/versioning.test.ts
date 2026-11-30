import test from 'node:test';
import assert from 'node:assert/strict';
import { bumpVersion, computeVersionCode, formatApkArtifactName } from './versioning';

test('computeVersionCode calculates monotonic Android versionCode', () => {
  assert.equal(computeVersionCode('1.0.0', 0), 10000);
  assert.equal(computeVersionCode('1.2.3', 45), 10248);
});

test('bumpVersion increments patch, minor, and major versions cleanly', () => {
  assert.equal(bumpVersion('1.2.3', 'patch'), '1.2.4');
  assert.equal(bumpVersion('1.2.3', 'minor'), '1.3.0');
  assert.equal(bumpVersion('1.2.3', 'major'), '2.0.0');
  assert.equal(bumpVersion('1.2.3', 'none'), '1.2.3');
});

test('formatApkArtifactName formats versioned APK filename', () => {
  assert.equal(
    formatApkArtifactName('1.0.0', 10042, 'release-signed'),
    'arxivLab-v1.0.0-b10042-release-signed.apk'
  );
});
