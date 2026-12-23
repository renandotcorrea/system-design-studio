import { test } from 'node:test';
import { deepStrictEqual, notStrictEqual, strictEqual } from 'node:assert';
import { getPropertyFields, withDefaultProperties } from './componentProperties.js';

test('todos os tipos recebem réplicas e propriedades específicas com valores padrão', () => {
  for (const kind of ['client', 'service', 'database', 'queue', 'cache', 'other']) {
    const fields = getPropertyFields(kind);
    const data = withDefaultProperties({ kind, label: 'Teste' });
    strictEqual(data.properties.replicas, 1);
    strictEqual(data.properties.maxRpsPerReplica, 1000);
    strictEqual(data.properties.timeoutMs, 1000);
    for (const field of fields) {
      strictEqual(data.properties[field.key], field.defaultValue);
      if (field.options) strictEqual(field.options.some((option) => option.value === field.defaultValue), true);
    }
  }
});

test('preserva propriedades salvas e adiciona padrões ausentes sem compartilhá-los', () => {
  const original = { kind: 'cache', label: 'Cache', properties: { replicas: 3, topology: 'cluster', extra: 'valor' } };
  const loaded = withDefaultProperties(original);
  deepStrictEqual(loaded, { ...original, properties: { ...original.properties, maxRpsPerReplica: 1000, timeoutMs: 1000 } });
  notStrictEqual(loaded.properties, original.properties);
  deepStrictEqual(withDefaultProperties({ kind: 'cache', properties: { replicas: 2, maxRpsPerReplica: 500, timeoutMs: 250 } }).properties, { replicas: 2, maxRpsPerReplica: 500, timeoutMs: 250, topology: 'standalone' });
  deepStrictEqual(withDefaultProperties({ kind: 'queue', properties: { delivery: 'at-most-once' } }).properties, { replicas: 1, maxRpsPerReplica: 1000, timeoutMs: 1000, queueLimit: 10000, delivery: 'at-most-once' });
  strictEqual(withDefaultProperties({ kind: 'queue', properties: { queueLimit: 200 } }).properties.queueLimit, 200);
  strictEqual('queueLimit' in withDefaultProperties({ kind: 'cache' }).properties, false);
});
