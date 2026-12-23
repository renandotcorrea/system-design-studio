import { getPropertyFields } from './components/componentProperties.js';

const STATUS_THRESHOLDS = { warn: 0.7, saturated: 1 };

function number(value, name) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && value.trim() === '') ||
      !Number.isFinite(Number(value))) {
    throw new TypeError(`${name} deve ser um número finito.`);
  }
  return Number(value);
}

function ratio(value, name) {
  const parsed = number(value, name);
  const normalized = parsed > 1 && parsed <= 100 ? parsed / 100 : parsed;
  return Math.min(1, Math.max(0, normalized));
}

function finiteResult(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} excede o intervalo numérico suportado.`);
  return value;
}

function getProperties(node, kind) {
  const defaults = Object.fromEntries(getPropertyFields(kind).map((field) => [field.key, field.defaultValue]));
  return { ...defaults, ...(node.data?.properties ?? node.properties ?? {}) };
}

function clientTraffic(props, rubric) {
  if (rubric.readRps !== undefined || rubric.writeRps !== undefined) {
    return {
      readRps: rubric.readRps === undefined ? 0 : Math.max(0, number(rubric.readRps, 'readRps')),
      writeRps: rubric.writeRps === undefined ? 0 : Math.max(0, number(rubric.writeRps, 'writeRps')),
    };
  }
  const total = rubric.totalRps === undefined ? 0 : Math.max(0, number(rubric.totalRps, 'totalRps'));
  const readRatio = ratio(props.readRatio, 'readRatio');
  return { readRps: total * readRatio, writeRps: total * (1 - readRatio) };
}

function graphOrder(nodes, edges) {
  const nodeById = new Map();
  const outgoing = new Map();
  const inDegree = new Map();
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !node.id || nodeById.has(node.id)) {
      throw new Error('Cada componente deve ter um id único e não vazio.');
    }
    nodeById.set(node.id, node);
    outgoing.set(node.id, []);
    inDegree.set(node.id, 0);
  }
  for (const edge of edges) {
    if (!edge || !nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      throw new Error('Cada conexão deve apontar para componentes existentes.');
    }
    const operation = edge.operation ?? edge.data?.operation ?? 'all';
    if (!['all', 'read', 'write'].includes(operation)) {
      throw new Error(`Operação inválida na conexão ${edge.source} → ${edge.target}: ${operation}.`);
    }
    const share = ratio(edge.share ?? edge.data?.share ?? 1, 'share');
    outgoing.get(edge.source).push({ target: edge.target, operation, share });
    inDegree.set(edge.target, inDegree.get(edge.target) + 1);
  }

  const pending = nodes.filter((node) => inDegree.get(node.id) === 0).map((node) => node.id);
  const order = [];
  for (let index = 0; index < pending.length; index += 1) {
    const id = pending[index];
    order.push(id);
    for (const edge of outgoing.get(id)) {
      const remaining = inDegree.get(edge.target) - 1;
      inDegree.set(edge.target, remaining);
      if (remaining === 0) pending.push(edge.target);
    }
  }
  if (order.length !== nodes.length) throw new Error('Não é possível estimar capacidade: o grafo contém ciclos.');
  return { nodeById, outgoing, order };
}

function nodeWarnings(id, kind, props, traffic, effectiveRps, replicas, serviceTimeMs) {
  const warnings = [];
  if (kind === 'database') {
    const readReplicas = Math.max(0, number(props.readReplicas, 'readReplicas'));
    if (replicas === 1 && readReplicas === 0 && traffic.readRps > 5000) {
      warnings.push(`${id}: banco primário único sem réplicas de leitura para carga alta.`);
    }
    const maxConnections = Math.max(1, number(props.maxConnections, 'maxConnections'));
    const estimatedConnections = finiteResult(effectiveRps * (serviceTimeMs / 1000), 'Conexões estimadas');
    if (estimatedConnections > maxConnections) {
      warnings.push(`${id}: conexões estimadas (${Math.ceil(estimatedConnections)}) acima de maxConnections (${maxConnections}).`);
    }
  }
  if (kind === 'queue') {
    const drainRps = Math.max(0, number(props.drainRps, 'drainRps'));
    const queueLimit = Math.max(1, number(props.queueLimit, 'queueLimit'));
    if (effectiveRps > drainRps) {
      warnings.push(`${id}: acumula ~${Math.round(effectiveRps - drainRps)} msg/s (limite ${queueLimit}).`);
    }
  }
  return warnings;
}

/**
 * Estima o pico de tráfego em um grafo direcionado acíclico do React Flow.
 * Lança um erro para entradas inválidas ou ciclos.
 */
export function estimateCapacity(graph, rubric = {}) {
  const nodes = graph?.nodes ?? [];
  const edges = graph?.edges ?? [];
  if (!Array.isArray(nodes) || !Array.isArray(edges) || !rubric || typeof rubric !== 'object') {
    throw new TypeError('O grafo deve conter arrays de nós e conexões e a rubrica deve ser um objeto.');
  }
  const { nodeById, outgoing, order } = graphOrder(nodes, edges);
  const traffic = new Map();
  const propsById = new Map();
  const provenance = { user: 0, rubric: 0, default: 0 };

  for (const node of nodes) {
    const kind = node.data?.kind ?? node.kind ?? 'other';
    const props = getProperties(node, kind);
    propsById.set(node.id, props);
    traffic.set(node.id, kind === 'client' ? clientTraffic(props, rubric) : { readRps: 0, writeRps: 0 });
    for (const source of Object.values(node.data?.sources ?? node.sources ?? {})) {
      if (Object.hasOwn(provenance, source)) provenance[source] += 1;
    }
  }
  if (rubric.readRps === undefined && rubric.writeRps === undefined && rubric.totalRps === undefined) {
    provenance.default += 1;
  }

  for (const id of order) {
    const node = nodeById.get(id);
    const kind = node.data?.kind ?? node.kind ?? 'other';
    const props = propsById.get(id);
    const current = traffic.get(id);
    let { readRps, writeRps } = current;
    if (kind === 'cache') {
      readRps *= 1 - ratio(props.cacheHitRatio, 'cacheHitRatio');
      if (props.writeMode === 'write-behind') writeRps = 0;
    }
    for (const edge of outgoing.get(id)) {
      const target = traffic.get(edge.target);
      if (edge.operation !== 'write') target.readRps = finiteResult(target.readRps + readRps * edge.share, 'Tráfego de leitura');
      if (edge.operation !== 'read') target.writeRps = finiteResult(target.writeRps + writeRps * edge.share, 'Tráfego de escrita');
    }
  }

  const measured = nodes.map((node) => {
    const kind = node.data?.kind ?? node.kind ?? 'other';
    const props = propsById.get(node.id);
    const current = traffic.get(node.id);
    const replicas = Math.max(1, number(props.replicas, 'replicas'));
    const maxRps = Math.max(1, number(props.maxRpsPerReplica, 'maxRpsPerReplica'));
    const concurrency = Math.max(1, number(props.concurrency, 'concurrency'));
    const serviceTime = Math.max(0, number(props.serviceTimeMs, 'serviceTimeMs'));
    const writeCost = kind === 'database' ? Math.max(0, number(props.writeCostFactor, 'writeCostFactor')) : 1;
    const effectiveRps = finiteResult(current.readRps + current.writeRps * writeCost, 'RPS efetivo');
    const capacityRps = finiteResult(replicas * maxRps, 'Capacidade');
    const utilization = finiteResult(effectiveRps / capacityRps, 'Utilização');
    const concurrencyCapacity = finiteResult(replicas * concurrency, 'Capacidade de concorrência');
    const concurrencyPressure = finiteResult((effectiveRps * (serviceTime / 1000)) / concurrencyCapacity, 'Pressão de concorrência');
    const peak = Math.max(utilization, concurrencyPressure);
    const status = peak > STATUS_THRESHOLDS.saturated ? 'saturated' : peak > STATUS_THRESHOLDS.warn ? 'warn' : 'ok';
    return {
      peak,
      result: {
        nodeId: node.id, kind,
        readRps: Math.round(current.readRps), writeRps: Math.round(current.writeRps),
        effectiveRps: Math.round(effectiveRps), capacityRps,
        utilization: Number(utilization.toFixed(2)), concurrencyPressure: Number(concurrencyPressure.toFixed(2)),
        status, warnings: nodeWarnings(node.id, kind, props, current, effectiveRps, replicas, serviceTime),
      },
    };
  });
  const results = measured.map(({ result }) => result);
  return {
    summary: {
      totalNodes: nodes.length,
      saturatedCount: results.filter((item) => item.status === 'saturated').length,
      warnCount: results.filter((item) => item.status === 'warn').length,
      provenance,
    },
    bottlenecks: measured.filter(({ result }) => result.status !== 'ok')
      .sort((a, b) => b.peak - a.peak).map(({ result }) => result),
    nodes: results,
  };
}
