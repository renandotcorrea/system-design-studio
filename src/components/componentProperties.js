const commonFields = [
  { key: 'replicas', label: 'Número de réplicas', type: 'number', defaultValue: 1 },
  { key: 'maxRpsPerReplica', label: 'Máximo de RPS por réplica', type: 'number', defaultValue: 1000 },
  { key: 'timeoutMs', label: 'Timeout (ms)', type: 'number', defaultValue: 1000 },
];

const fieldsByKind = {
  client: [
    { key: 'platform', label: 'Plataforma', defaultValue: 'web', options: [
      { value: 'web', label: 'Web' },
      { value: 'mobile', label: 'Mobile' },
      { value: 'other', label: 'Outra' },
    ] },
  ],
  service: [
    { key: 'protocol', label: 'Protocolo', defaultValue: 'http', options: [
      { value: 'http', label: 'HTTP' },
      { value: 'grpc', label: 'gRPC' },
      { value: 'other', label: 'Outro' },
    ] },
  ],
  database: [
    { key: 'model', label: 'Modelo de dados', defaultValue: 'relational', options: [
      { value: 'relational', label: 'Relacional' },
      { value: 'document', label: 'Documentos' },
      { value: 'key-value', label: 'Chave-valor' },
      { value: 'other', label: 'Outro' },
    ] },
  ],
  queue: [
    { key: 'queueLimit', label: 'Limite da fila (mensagens)', type: 'number', defaultValue: 10000 },
    { key: 'delivery', label: 'Garantia de entrega', defaultValue: 'at-least-once', options: [
      { value: 'at-least-once', label: 'Ao menos uma vez' },
      { value: 'at-most-once', label: 'No máximo uma vez' },
      { value: 'exactly-once', label: 'Exatamente uma vez' },
    ] },
  ],
  cache: [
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
  return { ...data, properties: { ...defaults, ...data.properties } };
}
