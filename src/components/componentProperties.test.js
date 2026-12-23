import { test } from 'node:test';
import { deepStrictEqual, notStrictEqual, strictEqual } from 'node:assert';
import { getPropertyFields, isValidPropertyNumber, withDefaultProperties } from './componentProperties.js';

test('todos os tipos recebem réplicas e propriedades específicas com valores padrão', () => {
  for (const kind of ['client', 'service', 'database', 'queue', 'cache', 'other']) {
    const fields = getPropertyFields(kind);
    const data = withDefaultProperties({ kind, label: 'Teste' });
    strictEqual(data.properties.replicas, 1);
    strictEqual(data.properties.maxRpsPerReplica, 1000);
    strictEqual(data.properties.timeoutMs, 1000);
    strictEqual(data.properties.concurrency, 100);
    strictEqual(data.properties.serviceTimeMs, 20);
    for (const field of fields) {
      strictEqual(data.properties[field.key], field.defaultValue);
      strictEqual(data.sources[field.key], 'default');
      if (field.options) strictEqual(field.options.some((option) => option.value === field.defaultValue), true);
    }
  }
  for (const [kind, expected] of Object.entries({
    client: { readRatio: 0.8 },
    service: { poolSize: 10 },
    database: { readReplicas: 0, writeCostFactor: 2, maxConnections: 500 },
    queue: { drainRps: 2000 },
    cache: { cacheHitRatio: 0.85, writeMode: 'cache-aside' },
  })) {
    const { properties } = withDefaultProperties({ kind });
    for (const [key, value] of Object.entries(expected)) strictEqual(properties[key], value);
  }
});

test('preserva valores e origens salvas e identifica padrões e dados antigos', () => {
  const original = {
    kind: 'cache', label: 'Cache',
    properties: { replicas: 3, topology: 'cluster', cacheHitRatio: 0, extra: 'valor' },
    sources: { replicas: 'user', cacheHitRatio: 'rubric', serviceTimeMs: 'user' },
  };
  const loaded = withDefaultProperties(original);
  notStrictEqual(loaded.properties, original.properties);
  deepStrictEqual(
    { replicas: loaded.properties.replicas, topology: loaded.properties.topology, cacheHitRatio: loaded.properties.cacheHitRatio, extra: loaded.properties.extra },
    original.properties,
  );
  strictEqual(loaded.sources.replicas, 'user');
  strictEqual(loaded.sources.cacheHitRatio, 'rubric');
  strictEqual(loaded.sources.topology, 'default');
  strictEqual(loaded.sources.extra, 'default');
  strictEqual(loaded.sources.serviceTimeMs, 'default');
  const queue = withDefaultProperties({ kind: 'queue', properties: { queueLimit: 200 } });
  strictEqual(queue.properties.queueLimit, 200);
  strictEqual(queue.sources.queueLimit, 'default');
  strictEqual(queue.properties.drainRps, 2000);
  strictEqual('queueLimit' in withDefaultProperties({ kind: 'cache' }).properties, false);
});

test('valida limites, zero e frações conforme cada propriedade', () => {
  const ratio = getPropertyFields('cache').find((field) => field.key === 'cacheHitRatio');
  for (const value of ['0', '0.85', '1']) strictEqual(isValidPropertyNumber(value, ratio), true);
  for (const value of ['', '-0.1', '1.01', 'Infinity']) strictEqual(isValidPropertyNumber(value, ratio), false);
  const replicas = getPropertyFields('database').find((field) => field.key === 'readReplicas');
  for (const value of ['0', '1']) strictEqual(isValidPropertyNumber(value, replicas), true);
  for (const value of ['-1', '1.5', '9007199254740992']) strictEqual(isValidPropertyNumber(value, replicas), false);
  const concurrency = getPropertyFields('service').find((field) => field.key === 'concurrency');
  strictEqual(isValidPropertyNumber('0', concurrency), false);
  const time = getPropertyFields('client').find((field) => field.key === 'serviceTimeMs');
  strictEqual(isValidPropertyNumber('0', time), true);
  strictEqual(isValidPropertyNumber('0.5', time), true);
});
