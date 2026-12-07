import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveTargetUrl } from '@core/url-resolver';

test('resolveTargetUrl accepts raw slug', () => {
  const result = resolveTargetUrl('sakura-twilight-express');
  assert.equal(result.slug, 'sakura-twilight-express');
  assert.ok(
    result.manifestCandidates[0].endsWith('/api/v1/animations/sakura-twilight-express/cli'),
  );
});

test('resolveTargetUrl accepts frontend share URL on localhost:3000', () => {
  const result = resolveTargetUrl('http://localhost:3000/w/cyber-neo-tokyo-rain');
  assert.equal(result.slug, 'cyber-neo-tokyo-rain');
  assert.ok(result.manifestCandidates.includes('http://localhost:3000/api/cli/cyber-neo-tokyo-rain'));
  assert.ok(
    result.manifestCandidates.includes(
      'http://localhost:4000/api/v1/animations/cyber-neo-tokyo-rain/cli',
    ),
  );
});

test('resolveTargetUrl accepts direct NestJS CLI manifest URL', () => {
  const result = resolveTargetUrl(
    'https://api.komawall.app/api/v1/animations/crimson-eclipse-slash/cli',
  );
  assert.equal(result.slug, 'crimson-eclipse-slash');
  assert.deepEqual(result.manifestCandidates, [
    'https://api.komawall.app/api/v1/animations/crimson-eclipse-slash/cli',
  ]);
});

test('resolveTargetUrl throws on invalid inputs', () => {
  assert.throws(() => resolveTargetUrl(''));
  assert.throws(() => resolveTargetUrl('ftp://invalid.example.com/w/test'));
});
