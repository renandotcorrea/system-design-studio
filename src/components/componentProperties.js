const commonFields = [
  { key: 'replicas', label: 'Número de réplicas', type: 'number', defaultValue: 1 },
  { key: 'maxRpsPerReplica', label: 'Máximo de RPS por réplica', type: 'number', defaultValue: 1000 },
  { key: 'timeoutMs', label: 'Timeout (ms)', type: 'number', defaultValue: 1000 },
  { key: 'concurrency', label: 'Concorrência por réplica', type: 'number', defaultValue: 100 },
  { key: 'serviceTimeMs', label: 'Tempo médio de processamento (ms)', type: 'number', min: 0, step: 'any', defaultValue: 20 },
];

const fieldsByKind = {
  client: [
    { key: 'readRatio', label: 'Proporção de leituras (0 a 1)', type: 'number', min: 0, max: 1, step: 'any', defaultValue: 0.8 },
    { key: 'platform', label: 'Plataforma', defaultValue: 'web', options: [
      { value: 'web', label: 'Web' },
      { value: 'mobile', label: 'Mobile' },
      { value: 'other', label: 'Outra' },
    ] },
  ],
  service: [
    { key: 'poolSize', label: 'Conexões por réplica', type: 'number', defaultValue: 10 },
    { key: 'protocol', label: 'Protocolo', defaultValue: 'http', options: [
      { value: 'http', label: 'HTTP' },
      { value: 'grpc', label: 'gRPC' },
      { value: 'other', label: 'Outro' },
    ] },
  ],
  database: [
    { key: 'readReplicas', label: 'Réplicas de leitura', type: 'number', min: 0, defaultValue: 0 },
    { key: 'writeCostFactor', label: 'Fator de custo de escrita', type: 'number', min: 0, step: 'any', defaultValue: 2 },
    { key: 'maxConnections', label: 'Máximo de conexões', type: 'number', defaultValue: 500 },
    { key: 'model', label: 'Modelo de dados', defaultValue: 'relational', options: [
      { value: 'relational', label: 'Relacional' },
      { value: 'document', label: 'Documentos' },
      { value: 'key-value', label: 'Chave-valor' },
      { value: 'other', label: 'Outro' },
    ] },
  ],
  queue: [
    { key: 'drainRps', label: 'Taxa de consumo (RPS)', type: 'number', defaultValue: 2000 },
    { key: 'queueLimit', label: 'Limite da fila (mensagens)', type: 'number', defaultValue: 10000 },
    { key: 'delivery', label: 'Garantia de entrega', defaultValue: 'at-least-once', options: [
      { value: 'at-least-once', label: 'Ao menos uma vez' },
      { value: 'at-most-once', label: 'No máximo uma vez' },
      { value: 'exactly-once', label: 'Exatamente uma vez' },
    ] },
  ],
  cache: [
    { key: 'cacheHitRatio', label: 'Taxa de acerto do cache (0 a 1)', type: 'number', min: 0, max: 1, step: 'any', defaultValue: 0.85 },
    { key: 'writeMode', label: 'Modo de escrita', defaultValue: 'cache-aside', options: [
      { value: 'cache-aside', label: 'Cache-aside' },
      { value: 'write-through', label: 'Write-through' },
      { value: 'write-behind', label: 'Write-behind' },
    ] },
    { key: 'topology', label: 'Topologia do cache', defaultValue: 'standalone', options: [
      { value: 'standalone', label: 'Instância única' },
      { value: 'primary-replica', label: 'Primário e réplicas' },
      { value: 'cluster', label: 'Cluster' },
    ] },
  ],
  other: [
    { key: 'role', label: 'Função', defaultValue: 'processing', options: [
      { value: 'processing', label: 'Processamento' },
      { value: 'storage', label: 'Armazenamento' },
      { value: 'network', label: 'Rede' },
      { value: 'other', label: 'Outra' },
    ] },
  ],
};

export function getPropertyFields(kind) {
  return [...commonFields, ...(fieldsByKind[kind] ?? fieldsByKind.other)];
}

export function withDefaultProperties(data) {
  const defaults = Object.fromEntries(getPropertyFields(data.kind).map((field) => [field.key, field.defaultValue]));
  const properties = { ...defaults, ...data.properties };
  const sources = Object.fromEntries(Object.keys(properties).map((key) => [
    key, Object.hasOwn(data.properties ?? {}, key) ? (data.sources?.[key] ?? 'default') : 'default',
  ]));
  return { ...data, properties, sources };
}

export function isValidPropertyNumber(value, field) {
  if (value.trim() === '') return false;
  const number = Number(value);
  return Number.isFinite(number) && number >= (field.min ?? 1) &&
    (field.max === undefined || number <= field.max) &&
    (field.step === 'any' || Number.isSafeInteger(number));
}
