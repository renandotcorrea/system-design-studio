import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Background, BackgroundVariant, Controls, Handle, Position, ReactFlow,
  ReactFlowProvider, addEdge, useEdgesState, useNodesState, useReactFlow,
} from '@xyflow/react';
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Blocks, BookOpen,
  Check, ChevronRight, CircleHelp, Clipboard, Code2, Database, Download,
  Globe, Layers2, MousePointer2, Plus, Server, Sparkles, Trash2, X, Zap,
} from 'lucide-react';
import { challenges } from './challenges.js';
import { toMermaid } from './mermaid.js';

const components = [
  { kind: 'client', label: 'Cliente', icon: Globe, detail: 'Usuário ou aplicação' },
  { kind: 'service', label: 'Serviço', icon: Server, detail: 'API ou processamento' },
  { kind: 'database', label: 'Banco de dados', icon: Database, detail: 'Armazenamento' },
  { kind: 'queue', label: 'Fila', icon: Layers2, detail: 'Mensagens e eventos' },
  { kind: 'cache', label: 'Cache', icon: Zap, detail: 'Acesso rápido' },
  { kind: 'other', label: 'Outro', icon: Blocks, detail: 'Componente genérico' },
];

const eyebrowClass = 'text-[10px] tracking-[1.35px] font-bold text-[#81916e]';
const buttonClass = 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[7px] px-[14px] py-[10px] text-[12px] font-bold';
const secondaryButtonClass = `${buttonClass} border border-[#e2e8de] bg-white text-[#4f5b50] hover:bg-[#f7f9f5]`;
const darkButtonClass = `${buttonClass} border border-[#293d2d] bg-[#293d2d] text-white hover:bg-[#3a533d]`;
const iconButtonClass = 'grid place-items-center rounded-[7px] border-0 bg-transparent p-[7px] text-[#6e7c6d] hover:bg-[#f0f3ed]';
const labelClass = 'mb-3 flex justify-between text-[9px] font-bold tracking-[1.35px] text-[#a1aa9e] max-[600px]:hidden';
const componentColors = {
  client: 'bg-[#edf5ee] text-[#79a482]',
  service: 'bg-[#f0f5e9] text-[#78995e]',
  database: 'bg-[#edf1fa] text-[#778db1]',
  queue: 'bg-[#f8f1e8] text-[#ba9369]',
  cache: 'bg-[#fbf4df] text-[#bc9a43]',
  other: 'bg-[#f2eff7] text-[#9a8baf]',
};

function Logo({ editor = false }) {
  return <div className={`flex items-center gap-[10px] whitespace-nowrap text-[17px] font-bold tracking-[-.7px] ${editor ? 'max-[600px]:text-[0px]' : ''}`}><span className="grid size-8 place-items-center rounded-[9px] bg-[#273a29] text-[#d9ec9b]"><Blocks size={19} strokeWidth={2.2} /></span><span>system<span className="text-[#8eaf45]">.</span>design <small className={`ml-1 text-[9px] tracking-[1.2px] text-[#899187] ${editor ? 'max-[600px]:hidden' : ''}`}>STUDIO</small></span></div>;
}

function DesignNode({ data, selected }) {
  const item = components.find((component) => component.kind === data.kind) ?? components[5];
  const Icon = item.icon;
  return <div className={`flex min-w-[160px] max-w-[230px] items-center gap-[10px] rounded-[9px] border bg-white p-[10px] ${selected ? 'border-[#8cab68] shadow-[0_0_0_2px_#cbe0ae]' : 'border-[#dce5d8] shadow-[0_5px_16px_#2e422e10]'}`}>
    <Handle type="target" position={Position.Left} />
    <span className={`grid size-[34px] shrink-0 place-items-center rounded-[9px] ${componentColors[item.kind]}`}><Icon size={18} /></span>
    <span className="flex min-w-0 flex-col gap-1"><strong className="text-[12px] [overflow-wrap:anywhere]">{data.label}</strong><small className="text-[10px] text-[#9ba79a]">{item.label}</small></span>
    <Handle type="source" position={Position.Right} />
  </div>;
}
const nodeTypes = { design: DesignNode };
const defaultEdgeOptions = { type: 'smoothstep', style: { stroke: '#777d72', strokeWidth: 2 }, markerEnd: { type: 'arrowclosed', color: '#777d72' } };

function Dialog({ title, eyebrow, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} className={`m-auto max-h-[calc(100%-40px)] rounded-[13px] border border-[#e5eae1] bg-white p-[27px] text-[#263227] shadow-[0_20px_70px_#26362625] backdrop:bg-[#1b281f88] ${wide ? 'w-[min(760px,calc(100%-32px))]' : 'w-[min(560px,calc(100%-32px))]'}`} onCancel={onClose} onClick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="flex items-start justify-between gap-5">
      <div><div className={eyebrowClass}>{eyebrow}</div><h2 className="mt-2 font-display text-[30px] font-normal">{title}</h2></div>
      <button className={iconButtonClass} onClick={onClose} aria-label="Fechar"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

function ChallengeList({ onSelect }) {
  const artNode = 'absolute flex items-center gap-[11px] rounded-[10px] border border-[#e5e9e0] bg-white px-[17px] py-[13px] text-[12px] font-bold text-[#50614b] shadow-[0_8px_26px_#34402c0c] [&_svg]:text-[#8da96b]';
  return <div className="flex min-h-screen flex-col">
    <header className="flex h-20 items-center justify-between border-b border-[#e8ebe4] bg-white px-[6.25%] max-[600px]:h-[65px]"><Logo /><span className="flex items-center gap-2 text-[10px] font-bold tracking-[1.35px] text-[#899187] max-[600px]:hidden"><span className="inline-block size-[7px] shrink-0 rounded-full bg-[#a3c66b]" /> SEU ESPAÇO DE PRÁTICA</span></header>
    <main className="mx-auto w-[min(1200px,87.5%)] flex-1">
      <div className="grid min-h-[372px] grid-cols-[1.1fr_.9fr] items-center gap-[50px] border-b border-[#e2e7dc] max-[850px]:grid-cols-[1fr_.6fr] max-[850px]:gap-[15px] max-[600px]:block max-[600px]:min-h-0 max-[600px]:py-[62px]">
        <div>
          <div className={`${eyebrowClass} flex items-center gap-[10px]`}><span className="h-[2px] w-[22px] bg-[#a6c771]" /> PRATIQUE. DESENHE. EVOLUA.</div>
          <h1 className="my-5 font-display text-[clamp(38px,4.4vw,60px)] leading-[1.1] font-normal tracking-[-1.7px] max-[850px]:text-[42px] max-[600px]:text-[40px]">Grandes sistemas<br />começam com <em className="font-normal text-[#7d9d4e]">boas ideias.</em></h1>
          <p className="max-w-[510px] text-[15px] leading-[1.8] text-[#7a8279]">Um espaço para pensar, desenhar e explorar soluções de system design. Escolha um desafio e comece pelo primeiro bloco.</p>
        </div>
        <div className="relative h-[270px] overflow-hidden max-[600px]:hidden" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(#d5ddcf_1px,transparent_1px)] bg-size-[18px_18px] [mask-image:radial-gradient(ellipse,#000_30%,transparent_75%)]" />
          <div className="absolute top-[125px] left-[31%] h-px w-[85px] origin-left rotate-[-25deg] bg-[#b9c9ad]" /><div className="absolute top-[92px] left-[61%] h-px w-20 origin-left rotate-[31deg] bg-[#b9c9ad]" /><div className="absolute top-[151px] left-[34%] h-px w-[115px] origin-left rotate-[9deg] border-t border-dashed border-[#c3cfba]" />
          <div className={`${artNode} top-[111px] left-[10%]`}><Globe size={19} /><span>Cliente</span></div>
          <div className={`${artNode} top-[64px] left-[43%]`}><Server size={19} /><span>API</span></div>
          <div className={`${artNode} top-[137px] right-[4%]`}><Database size={19} /><span>Database</span></div>
          <div className="absolute top-10 right-[17%] text-[#9ebd78]"><Sparkles size={16} /></div>
        </div>
      </div>
      <section className="pt-[55px] pb-20 max-[600px]:py-10">
        <div className="mb-[26px] flex items-end justify-between">
          <div><div className={eyebrowClass}>MÃO NA MASSA <span className="mx-[5px] text-[#c4cdbd]">—</span> {String(challenges.length).padStart(2, '0')} DESAFIOS</div><h2 className="mt-2 font-display text-[33px] font-normal tracking-[-.6px]">Escolha seu desafio<span className="text-[#8eaf45]">.</span></h2></div>
          <p className="pb-[5px] text-[12px] text-[#969e93] max-[600px]:hidden">Cada desafio, uma nova maneira de pensar.</p>
        </div>
        {challenges.length === 0 ? <div className="rounded-[10px] border border-dashed border-[#d0dac9] p-8 text-[#7b8876]">Nenhum desafio encontrado. Adicione arquivos Markdown à pasta <code>challenges</code>.</div> :
          <div className="grid grid-cols-3 gap-[18px] max-[850px]:grid-cols-2 max-[600px]:grid-cols-1">{challenges.map((challenge, index) =>
            <button className="flex min-h-[275px] flex-col items-start rounded-xl border border-[#e8ece4] bg-white px-[23px] py-[22px] text-left text-inherit transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#b9d193] hover:shadow-[0_12px_30px_#3d51220c]" key={challenge.id} onClick={() => onSelect(challenge.id)}>
              <span className="flex w-full items-center justify-between"><span className="text-[10px] font-bold tracking-[1.35px] text-[#8da46f]">{String(index + 1).padStart(2, '0')} <span className="text-[#aab2a6]">/ DESAFIO</span></span><span className="grid size-[30px] place-items-center rounded-full border border-[#e9eee5] text-[#919c8c]"><ArrowUpRight size={19} /></span></span>
              <span className="my-[17px] grid size-[42px] shrink-0 place-items-center rounded-[10px] bg-[#f0f5e9] text-[#75975a]"><Blocks size={21} /></span>
              <span className="font-display text-[22px] tracking-[-.3px]">{challenge.title}</span>
              <span className="mt-[9px] line-clamp-2 text-[12px] leading-[1.65] text-[#899287]">{challenge.description}</span>
              <span className="mt-auto flex items-center gap-[9px] pt-6 text-[9px] font-bold tracking-[1.35px] text-[#829b68]">EXPLORAR DESAFIO <ArrowRight size={15} /></span>
            </button>)}</div>}
      </section>
    </main>
    <footer className="flex min-h-[70px] items-center justify-between border-t border-[#e7ebe3] px-[6.25%] text-[9px] font-bold tracking-[1.35px] text-[#a6aea3] max-[600px]:gap-[10px] max-[600px]:text-[8px]"><span>FEITO PARA QUEM GOSTA DE CONSTRUIR.</span><span className="max-[600px]:hidden">PENSE EM SISTEMAS, UM BLOCO DE CADA VEZ <span className="text-[#8eaf45]">✳</span></span></footer>
  </div>;
}

function MermaidDialog({ nodes, edges, onClose }) {
  const source = useMemo(() => toMermaid(nodes, edges), [nodes, edges]);
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let active = true;
    if (!nodes.length) return undefined;
    import('mermaid').then(async ({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral' });
      const result = await mermaid.render(`diagram-${Date.now()}`, source);
      if (active) setSvg(result.svg);
    }).catch((err) => { if (active) setError(`Não foi possível renderizar o diagrama: ${err.message}`); });
    return () => { active = false; };
  }, [source, nodes.length]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
    } catch (err) {
      setError(`Não foi possível copiar. Selecione o código manualmente. ${err.message}`);
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'solucao.mmd';
    link.click();
    URL.revokeObjectURL(url);
  }
  return <Dialog eyebrow="DA IDEIA AO CÓDIGO" title="Exportar para Mermaid" onClose={onClose} wide>
    <p className="mt-[15px] text-[14px] leading-[1.8] text-[#788578]">Seu desenho, pronto para compartilhar e documentar.</p>
    <div className="mt-[22px] mb-2 text-[10px] font-bold tracking-[1.35px] text-[#9ba79a]">PRÉVIA DO DIAGRAMA</div>
    <div className="flex min-h-[160px] max-h-[260px] items-center justify-center overflow-auto rounded-lg border border-[#edf1ea] bg-[#f8faf6] p-5 text-[12px] text-[#9ba79a] [&_svg]:h-auto [&_svg]:max-w-full">{!nodes.length ? <span>Adicione componentes ao canvas para visualizar o diagrama.</span> : svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <span>{error || 'Gerando prévia...'}</span>}</div>
    <div className="mt-5 flex items-center justify-between text-[10px] font-bold tracking-[1.35px] text-[#9ba79a]"><span>CÓDIGO MERMAID</span><button className="flex items-center gap-[6px] border-0 bg-transparent text-[11px] font-bold tracking-normal text-[#7c9a63]" onClick={copy}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? 'Copiado' : 'Copiar código'}</button></div>
    <pre className="my-[1em] overflow-auto rounded-lg bg-[#273a2c] p-4 font-mono text-[12px] leading-[1.6] text-[#e3efda]"><code>{source}</code></pre>
    {error && <p className="mt-[10px] text-[12px] text-[#a04c3d]" role="alert">{error}</p>}
    <div className="mt-6 flex justify-end gap-[9px] border-t border-[#edf0eb] pt-[18px]"><button className={secondaryButtonClass} onClick={onClose}>Fechar</button><button className={darkButtonClass} onClick={download}><Download size={16} /> Baixar .mmd</button></div>
  </Dialog>;
}

function readSaved(id) {
  try {
    const raw = localStorage.getItem(`system-design-studio:${id}`);
    if (!raw) return { nodes: [], edges: [] };
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.nodes) || !Array.isArray(saved.edges) ||
      saved.nodes.some((node) => !node.id || !node.position || !node.data || typeof node.data.label !== 'string') ||
      saved.edges.some((edge) => !edge.id || !edge.source || !edge.target)) {
      throw new Error('Dados salvos em formato inválido.');
    }
    return saved;
  } catch (error) {
    return { nodes: [], edges: [], error: `Não foi possível carregar o desenho salvo. O salvamento automático está desativado: ${error.message}` };
  }
}

function Editor({ challenge, onBack }) {
  const [initial] = useState(() => readSaved(challenge.id));
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const [storageError, setStorageError] = useState(initial.error ?? '');
  const [modal, setModal] = useState('');
  const [helpVisible, setHelpVisible] = useState(true);
  const canvasRef = useRef(null);
  const { screenToFlowPosition } = useReactFlow();
  const selectedNode = nodes.find((node) => node.selected);
  const selectedEdge = edges.find((edge) => edge.selected);

  useEffect(() => {
    if (initial.error) return;
    try {
      localStorage.setItem(`system-design-studio:${challenge.id}`, JSON.stringify({ nodes, edges }));
      setStorageError('');
    } catch (error) {
      setStorageError(`Não foi possível salvar o desenho no navegador: ${error.message}`);
    }
  }, [nodes, edges, challenge.id, initial.error]);

  const onConnect = useCallback((connection) => setEdges((current) => addEdge(connection, current)), [setEdges]);
  function addNode(item) {
    const bounds = canvasRef.current.getBoundingClientRect();
    const count = nodes.length;
    const center = screenToFlowPosition({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    const position = { x: center.x - 80 + [0, 200, -200][count % 3], y: center.y - 30 + Math.floor(count / 3) * 100 };
    const id = globalThis.crypto.randomUUID();
    setNodes((current) => [...current.map((node) => ({ ...node, selected: false })), { id, type: 'design', position, data: { label: item.label, kind: item.kind }, selected: true }]);
    setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
  }
  function deleteSelected() {
    if (selectedNode) {
      setNodes((current) => current.filter((node) => node.id !== selectedNode.id));
      setEdges((current) => current.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
    } else if (selectedEdge) {
      setEdges((current) => current.filter((edge) => edge.id !== selectedEdge.id));
    }
  }

  return <div className="flex h-screen flex-col overflow-hidden">
    <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[#e8ebe4] bg-white px-[25px] max-[600px]:gap-1 max-[600px]:px-[10px]">
      <div className="flex min-w-0 items-center gap-4 max-[600px]:gap-1"><button className={iconButtonClass} onClick={onBack} aria-label="Voltar aos desafios"><ArrowLeft size={18} /></button><Logo editor /><span className="mx-1 h-[26px] w-px bg-[#e8ebe5] max-[850px]:hidden" /><div className="flex items-center gap-[9px] overflow-hidden whitespace-nowrap text-[10px] tracking-[.8px] text-[#a2aba0] max-[850px]:hidden"><span>DESAFIOS</span><ChevronRight size={14} /><strong className="overflow-hidden text-ellipsis text-[12px] tracking-normal text-[#4b594b]">{challenge.title}</strong></div></div>
      <div className="flex shrink-0 items-center gap-[10px] max-[600px]:gap-[5px]"><button className={`${secondaryButtonClass} max-[600px]:p-[9px]`} onClick={() => setModal('challenge')} aria-label="Ver desafio"><BookOpen size={16} /> <span className="max-[600px]:hidden">Ver desafio</span></button><button className={`${darkButtonClass} max-[600px]:p-[9px]`} onClick={() => setModal('mermaid')}><Code2 size={16} /> <span>Exportar Mermaid</span><ArrowUpRight size={15} className="max-[600px]:hidden" /></button></div>
    </header>
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-[270px] shrink-0 flex-col overflow-y-auto border-r border-[#e7ebe3] bg-white max-[850px]:w-[230px] max-[600px]:w-[72px]">
        <div className="px-[22px] pt-[30px] pb-6 max-[850px]:pt-[22px] max-[600px]:px-2 max-[600px]:py-5"><div className={`${eyebrowClass} max-[600px]:hidden`}>BIBLIOTECA</div><h2 className="my-2 font-display text-[25px] font-normal max-[600px]:text-center max-[600px]:font-sans max-[600px]:text-[9px] max-[600px]:font-bold">Componentes</h2><p className="text-[12px] leading-[1.6] text-[#9aa398] max-[600px]:hidden">Adicione blocos para construir sua solução.</p></div>
        <div className={`${labelClass} px-[22px]`}>BLOCOS DISPONÍVEIS <span className="text-[#bac2b6]">{String(components.length).padStart(2, '0')}</span></div>
        <div className="px-3 max-[600px]:px-[7px]">{components.map((item) => {
          const Icon = item.icon;
          return <button className="flex w-full items-center gap-[11px] rounded-lg border-0 bg-transparent px-[10px] py-[9px] text-left text-[#425042] hover:bg-[#f5f8f1] max-[600px]:justify-center max-[600px]:p-2" key={item.kind} onClick={() => addNode(item)} aria-label={item.label}>
            <span className={`grid size-[38px] shrink-0 place-items-center rounded-[9px] ${componentColors[item.kind]}`}><Icon size={18} /></span><span className="flex min-w-0 flex-col gap-1 max-[600px]:hidden"><strong className="text-[12px]">{item.label}</strong><small className="text-[10px] text-[#a0a99d]">{item.detail}</small></span><Plus size={16} className="ml-auto text-[#b1beab] max-[600px]:hidden" />
          </button>;
        })}</div>
        {(selectedNode || selectedEdge) && <div className="mx-[22px] mt-[22px] border-t border-[#edf0ea] pt-[19px] max-[600px]:mx-[5px] max-[600px]:mt-3 max-[600px]:pt-[10px]">
          <div className={labelClass}>PROPRIEDADES</div>
          <label className="mb-[7px] block text-[11px] font-bold text-[#71806e] max-[600px]:text-[9px]" htmlFor="element-label">{selectedNode ? 'Nome do componente' : 'Nome da conexão'}</label>
          <input className="w-full rounded-[6px] border border-[#dfe6dc] bg-white p-[9px] text-[#344335] max-[600px]:p-[5px] max-[600px]:text-[10px]" id="element-label" value={selectedNode ? selectedNode.data.label : (selectedEdge.label ?? '')} onChange={(event) => {
            const value = event.target.value;
            if (selectedNode) setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, label: value } } : node));
            else setEdges((current) => current.map((edge) => edge.id === selectedEdge.id ? { ...edge, label: value } : edge));
          }} />
          <button className="mt-3 flex items-center gap-[7px] border-0 bg-transparent p-0 text-[11px] font-bold text-[#aa7066] max-[600px]:text-[0px]" onClick={deleteSelected}><Trash2 size={15} /> Excluir selecionado</button>
        </div>}
        <div className="mx-[14px] mt-auto mb-4 flex gap-[10px] rounded-lg bg-[#f6f8f2] p-[13px] max-[600px]:hidden"><span className="text-[#8eaa6b]"><Sparkles size={17} /></span><div><strong className="text-[11px]">Uma ideia de cada vez.</strong><p className="mt-[5px] text-[10px] leading-[1.6] text-[#9aa398]">Não existe um único jeito certo de começar.</p></div></div>
      </aside>
      <main className="workspace relative min-w-0 flex-1 bg-[#f8faf6]" ref={canvasRef}>
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} defaultEdgeOptions={defaultEdgeOptions} deleteKeyCode={['Backspace', 'Delete']} fitView fitViewOptions={{ maxZoom: 1 }} minZoom={0.25} maxZoom={2}>
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#d4d8cf" />
          <Controls showInteractive={false} />
        </ReactFlow>
        <div className="pointer-events-none absolute top-[31px] left-[34px] max-[850px]:left-6 max-[600px]:top-[22px] max-[600px]:left-[18px]"><div className={`${eyebrowClass} flex items-center gap-[7px] text-[9px]`}><span className="inline-block size-[7px] shrink-0 rounded-full bg-[#a3c66b]" /> SEU ESPAÇO DE CRIAÇÃO</div><h1 className="mt-[10px] font-display text-[28px] font-normal max-[600px]:text-[22px]">{challenge.title}</h1><p className="mt-[6px] text-[12px] text-[#9aa59a] max-[600px]:hidden">Desenhe, conecte e dê forma à sua solução.</p></div>
        {nodes.length === 0 && <div className="pointer-events-none absolute top-[47%] left-1/2 w-[85%] -translate-x-1/2 -translate-y-1/2 text-center"><span className="m-auto grid size-[54px] place-items-center rounded-[15px] border border-[#e5ebdf] bg-white text-[#a3ba8e] shadow-[0_6px_20px_#475b390a]"><Blocks size={25} /></span><h2 className="mt-[18px] mb-2 font-display text-[21px] font-normal text-[#667663] max-[600px]:text-[18px]">Seu próximo sistema começa aqui.</h2><p className="text-[12px] text-[#a5aea2]">Adicione um componente ao lado para começar a desenhar.</p><span className="mt-5 inline-flex items-center gap-2 text-[9px] font-bold tracking-[1px] text-[#9ba98f]"><ArrowDownLeft size={16} /> ESCOLHA UM BLOCO NA BIBLIOTECA</span></div>}
        {storageError && <div className="absolute top-[125px] right-[30px] left-[30px] rounded-lg border border-[#ebc7bb] bg-[#fff4ef] p-3 text-[12px] text-[#a04c3d]" role="alert">{storageError}</div>}
        {helpVisible && <div className="absolute right-[25px] bottom-[25px] flex w-[290px] items-start gap-[10px] rounded-[9px] border border-[#e8ede3] bg-white p-[13px] text-[#9ab17d] shadow-[0_5px_20px_#4153360c] max-[600px]:right-[10px] max-[600px]:bottom-[55px] max-[600px]:w-[210px]"><CircleHelp size={17} /><div className="flex flex-col gap-[5px]"><strong className="text-[11px] text-[#61705d]">Dica rápida</strong><span className="text-[10px] leading-[1.5] text-[#98a294]">Conecte os pontos nas laterais dos blocos. Selecione um item para editar.</span></div><button className="border-0 bg-transparent p-0 text-[#abb4a7]" onClick={() => setHelpVisible(false)} aria-label="Dispensar dica"><X size={15} /></button></div>}
        <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-[9px] font-bold tracking-[1.35px] text-[#a4aea0] max-[600px]:bottom-[15px] max-[600px]:text-[8px]"><MousePointer2 size={14} /> {nodes.length} {nodes.length === 1 ? 'COMPONENTE' : 'COMPONENTES'} <span className="size-[3px] rounded-full bg-[#c1cabd]" /> {edges.length} {edges.length === 1 ? 'CONEXÃO' : 'CONEXÕES'}</div>
      </main>
    </div>
    {modal === 'challenge' && <Dialog eyebrow="LEITURA" title="Enunciado do desafio" onClose={() => setModal('')}><div className="markdown mt-[15px] text-[14px] leading-[1.8] text-[#788578]"><ReactMarkdown>{challenge.content}</ReactMarkdown></div><div className="mt-6 flex justify-end gap-[9px] border-t border-[#edf0eb] pt-[18px]"><button className={darkButtonClass} onClick={() => setModal('')}>Continuar desenhando <ArrowRight size={16} /></button></div></Dialog>}
    {modal === 'mermaid' && <MermaidDialog nodes={nodes} edges={edges} onClose={() => setModal('')} />}
  </div>;
}

function App() {
  const [selectedId, setSelectedId] = useState(() => decodeURIComponent(window.location.hash.slice(1)));
  useEffect(() => {
    const onHashChange = () => setSelectedId(decodeURIComponent(window.location.hash.slice(1)));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const challenge = challenges.find((item) => item.id === selectedId);
  function navigate(id) {
    window.location.hash = id ? encodeURIComponent(id) : '';
    setSelectedId(id);
  }
  return challenge ? <ReactFlowProvider><Editor key={challenge.id} challenge={challenge} onBack={() => navigate('')} /></ReactFlowProvider> : <ChallengeList onSelect={navigate} />;
}

export default App;
