import { deepStrictEqual, match, strictEqual, throws } from 'node:assert';
import { test } from 'node:test';
import { estimateCapacity } from './capacityEstimate.js';

const node = (id, kind, properties = {}, sources = {}) => ({ id, data: { kind, properties, sources } });
const edge = (source, target, data) => ({ source, target, data });

test('calcula tráfego, utilização, concorrência e proveniência', () => {
  const graph = {
    nodes: [
      node('client', 'client', { readRatio: 0.8, serviceTimeMs: 0, maxRpsPerReplica: 2000 }, { readRatio: 'user' }),
      node('api', 'service', { replicas: 2, maxRpsPerReplica: 500, concurrency: 10, serviceTimeMs: 20 }, { replicas: 'rubric' }),
      node('db', 'database', { maxRpsPerReplica: 2000, concurrency: 1000, writeCostFactor: 2 }, { maxRpsPerReplica: 'default' }),
    ],
    edges: [edge('client', 'api'), edge('api', 'db')],
  };
  const result = estimateCapacity(graph, { totalRps: 1000 });
  deepStrictEqual(result.nodes[1], {
    nodeId: 'api', kind: 'service', readRps: 800, writeRps: 200, effectiveRps: 1000,
    capacityRps: 1000, utilization: 1, concurrencyPressure: 1, status: 'warn', warnings: [],
  });
  strictEqual(result.nodes[2].effectiveRps, 1200);
  deepStrictEqual(result.summary.provenance, { user: 1, rubric: 1, default: 1 });
  strictEqual(result.summary.warnCount, 1);
  strictEqual(result.bottlenecks[0].nodeId, 'api');
});

test('propaga convergências uma única vez independentemente da ordem das conexões', () => {
  const graph = {
    nodes: [node('client', 'client'), node('a', 'service'), node('b', 'service'), node('c', 'service'), node('join', 'service'), node('db', 'database')],
    edges: [
      edge('client', 'a', { share: 25 }), edge('client', 'b', { share: 25 }), edge('client', 'c', { share: 50 }),
      edge('a', 'join'), edge('b', 'join'), edge('c', 'join'), edge('join', 'db'),
    ],
  };
  const result = estimateCapacity(graph, { readRps: 100, writeRps: 20 });
  for (const id of ['join', 'db']) {
    const item = result.nodes.find((entry) => entry.nodeId === id);
    strictEqual(item.readRps, 100);
    strictEqual(item.writeRps, 20);
  }
  deepStrictEqual(estimateCapacity({ ...graph, edges: [...graph.edges].reverse() }, { readRps: 100, writeRps: 20 }).nodes, result.nodes);
});

test('aplica share, operação e política de escrita do cache', () => {
  const graph = {
    nodes: [node('client', 'client'), node('cache', 'cache', { cacheHitRatio: 0.75, writeMode: 'write-behind' }), node('db', 'database'), node('reader', 'service')],
    edges: [edge('client', 'cache'), edge('cache', 'db'), edge('client', 'reader', { operation: 'read', share: 0.5 })],
  };
  const result = estimateCapacity(graph, { readRps: 800, writeRps: 200 });
  const db = result.nodes.find((entry) => entry.nodeId === 'db');
  strictEqual(db.readRps, 200);
  strictEqual(db.writeRps, 0);
  const reader = result.nodes.find((entry) => entry.nodeId === 'reader');
  strictEqual(reader.readRps, 400);
  strictEqual(reader.writeRps, 0);
});

test('respeita limiares e ordena gargalos pela pressão real antes de arredondar', () => {
  const graph = {
    nodes: [node('client', 'client', { serviceTimeMs: 0 }), node('a', 'service', { serviceTimeMs: 0 }), node('b', 'service', { serviceTimeMs: 0 })],
    edges: [edge('client', 'a', { share: 0.701 }), edge('client', 'b', { share: 0.704 })],
  };
  const result = estimateCapacity(graph, { readRps: 1000 });
  strictEqual(result.nodes[0].status, 'warn');
  deepStrictEqual(result.bottlenecks.map((item) => item.nodeId), ['client', 'b', 'a']);
  const high = estimateCapacity(graph, { readRps: 1001 });
  strictEqual(high.nodes[0].status, 'saturated');
  const low = estimateCapacity({ nodes: [node('client', 'client', { serviceTimeMs: 0 })], edges: [] }, { readRps: 700 });
  strictEqual(low.nodes[0].status, 'ok');
});

test('informa risco de banco e acúmulo em fila', () => {
  const graph = {
    nodes: [node('client', 'client'), node('db', 'database', { serviceTimeMs: 100, maxConnections: 500 }), node('queue', 'queue', { drainRps: 1000, queueLimit: 500 })],
    edges: [edge('client', 'db'), edge('client', 'queue')],
  };
  const result = estimateCapacity(graph, { readRps: 6000 });
  match(result.nodes[1].warnings[0], /sem réplicas de leitura/);
  match(result.nodes[1].warnings[1], /conexões estimadas \(600\)/);
  match(result.nodes[2].warnings[0], /5000 msg\/s \(limite 500\)/);
});

test('rejeita ciclos, conexões inválidas e dados numéricos inválidos', () => {
  const nodes = [node('a', 'client'), node('b', 'service')];
  throws(() => estimateCapacity({ nodes, edges: [edge('a', 'b'), edge('b', 'a')] }), /ciclos/);
  throws(() => estimateCapacity({ nodes, edges: [edge('b', 'b')] }), /ciclos/);
  throws(() => estimateCapacity({ nodes, edges: [edge('a', 'missing')] }), /componentes existentes/);
  throws(() => estimateCapacity({ nodes: [nodes[0], nodes[0]], edges: [] }), /id único/);
  throws(() => estimateCapacity({ nodes, edges: [edge('a', 'b', { operation: 'delete' })] }), /Operação inválida/);
  throws(() => estimateCapacity({ nodes, edges: [] }, { readRps: null }), /readRps/);
});

test('suporta nós simples, grafo vazio e fallback de tráfego ausente', () => {
  deepStrictEqual(estimateCapacity({ nodes: [], edges: [] }).summary, {
    totalNodes: 0, saturatedCount: 0, warnCount: 0, provenance: { user: 0, rubric: 0, default: 1 },
  });
  const result = estimateCapacity({ nodes: [{ id: 'c', kind: 'client', properties: { readRatio: 0.25 } }], edges: [] }, { totalRps: 200 });
  strictEqual(result.nodes[0].readRps, 50);
  strictEqual(result.nodes[0].writeRps, 150);
});
