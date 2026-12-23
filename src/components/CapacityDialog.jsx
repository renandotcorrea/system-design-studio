import { useState } from 'react';
import { estimateCapacity } from '../capacityEstimate.js';
import { Dialog } from './Brand.jsx';
import { secondaryButtonClass } from './ui.js';

const statusLabels = {
  ok: { label: 'Normal', className: 'bg-[#edf5ee] text-[#527c5b]' },
  warn: { label: 'Atenção', className: 'bg-[#fbf4df] text-[#907328]' },
  saturated: { label: 'Saturado', className: 'bg-[#fff0eb] text-[#a04c3d]' },
};

const formatNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const formatPercent = (value) => `${formatNumber.format(value * 100)}%`;

function CapacityDialog({ nodes, edges, trafficRps, onTrafficChange, onClose }) {
  const [draft, setDraft] = useState(trafficRps === null ? '' : String(trafficRps));
  const parsed = Number(draft);
  const valid = draft.trim() !== '' && Number.isFinite(parsed) && parsed >= 0;
  const clients = nodes.filter((node) => node.data.kind === 'client').length;
  let estimate;
  let error = '';

  if (valid && clients > 0) {
    try {
      estimate = estimateCapacity({ nodes, edges }, { totalRps: parsed });
    } catch (cause) {
      error = `Não foi possível estimar a capacidade: ${cause.message}`;
    }
  }

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const ordered = estimate && [
    ...estimate.bottlenecks,
    ...estimate.nodes.filter((node) => node.status === 'ok'),
  ];

  return <Dialog eyebrow="ANÁLISE DO DESENHO" title="Estimativa de capacidade" onClose={onClose} wide>
    <p className="mt-[15px] text-[13px] leading-[1.7] text-[#788578]">Informe a carga de pico aplicada a cada cliente. A proporção de leitura é definida nas propriedades de cada bloco Cliente.</p>
    <div className="mt-5">
      <label className="mb-[7px] block text-[11px] font-bold text-[#71806e]" htmlFor="capacity-traffic">RPS total por cliente</label>
      <input id="capacity-traffic" className="w-full max-w-[240px] rounded-[6px] border border-[#dfe6dc] bg-white p-[9px] text-[13px] text-[#344335]" type="number" min="0" step="any" value={draft} aria-invalid={draft !== '' && !valid} aria-describedby={draft !== '' && !valid ? 'capacity-traffic-error' : undefined} onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        if (next === '') onTrafficChange(null);
        else if (Number.isFinite(Number(next)) && Number(next) >= 0) onTrafficChange(Number(next));
      }} />
      {draft !== '' && !valid && <p id="capacity-traffic-error" className="mt-1 text-[12px] text-[#a04c3d]" role="alert">Informe um número finito maior ou igual a zero.</p>}
    </div>
    {!nodes.length ? <p className="mt-5 text-[13px] text-[#788578]">Adicione componentes ao desenho para estimar a capacidade.</p>
      : clients === 0 ? <p className="mt-5 text-[13px] text-[#a04c3d]" role="alert">Adicione um componente Cliente para informar a origem do tráfego.</p>
        : draft === '' ? <p className="mt-5 text-[13px] text-[#788578]">Informe o RPS para calcular a estimativa.</p> : null}
    {clients > 1 && <p className="mt-3 text-[12px] leading-[1.6] text-[#907328]">A carga informada é aplicada integralmente a cada um dos {clients} clientes.</p>}
    {error && <p className="mt-5 rounded-lg border border-[#ebc7bb] bg-[#fff4ef] p-3 text-[12px] text-[#a04c3d]" role="alert">{error}</p>}
    {estimate && <>
      <div className="mt-5 flex flex-wrap gap-2 text-[12px] font-bold">
        <span className="rounded-full bg-[#f0f3ed] px-3 py-1 text-[#61705d]">{estimate.summary.totalNodes} componentes</span>
        <span className="rounded-full bg-[#fbf4df] px-3 py-1 text-[#907328]">{estimate.summary.warnCount} em atenção</span>
        <span className="rounded-full bg-[#fff0eb] px-3 py-1 text-[#a04c3d]">{estimate.summary.saturatedCount} saturados</span>
      </div>
      <p className="mt-3 text-[11px] leading-[1.6] text-[#899587]">Origens das propriedades: {estimate.summary.provenance.user} do usuário, {estimate.summary.provenance.rubric} da rubrica e {estimate.summary.provenance.default} padrão.</p>
      <div className="mt-4 flex flex-col gap-3">
        {ordered.map((item) => {
          const label = nodeById.get(item.nodeId)?.data.label || 'Componente sem nome';
          const status = statusLabels[item.status];
          return <section key={item.nodeId} className="rounded-lg border border-[#e7ece3] p-3">
            <div className="flex items-center justify-between gap-3"><h3 className="min-w-0 break-words text-[13px] font-bold">{label}</h3><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${status.className}`}>{status.label}</span></div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] leading-[1.6] text-[#788578]">
              <span>Leitura: {formatNumber.format(item.readRps)} RPS</span><span>Escrita: {formatNumber.format(item.writeRps)} RPS</span>
              <span>Carga efetiva: {formatNumber.format(item.effectiveRps)} RPS</span><span>Capacidade: {formatNumber.format(item.capacityRps)} RPS</span>
              <span>Utilização: {formatPercent(item.utilization)}</span><span>Concorrência: {formatPercent(item.concurrencyPressure)}</span>
            </div>
            {item.warnings.length > 0 && <ul className="mt-2 list-inside list-disc text-[11px] leading-[1.6] text-[#a04c3d]">{item.warnings.map((warning, index) => <li key={index}>{warning.startsWith(`${item.nodeId}: `) ? warning.slice(item.nodeId.length + 2) : warning}</li>)}</ul>}
          </section>;
        })}
      </div>
      <p className="mt-4 text-[11px] leading-[1.6] text-[#899587]">Estimativa estática, sem garantia de desempenho. Só componentes alcançáveis a partir de um Cliente recebem tráfego; cada conexão recebe 100% por padrão. O estado considera valores antes do arredondamento.</p>
    </>}
    <div className="mt-6 flex justify-end border-t border-[#edf0eb] pt-[18px]"><button className={secondaryButtonClass} onClick={onClose}>Fechar</button></div>
  </Dialog>;
}

export default CapacityDialog;
