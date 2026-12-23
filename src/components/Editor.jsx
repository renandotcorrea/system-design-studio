import ReactMarkdown from 'react-markdown';
import {
  Activity, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Blocks, BookOpen, ChevronRight,
  CircleHelp, Code2, MousePointer2, Plus, Sparkles, Trash2, X,
} from 'lucide-react';
import {
  Background, BackgroundVariant, Controls, ReactFlow, addEdge,
  useEdgesState, useNodesState, useReactFlow,
} from '@xyflow/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import DesignNode from './DesignNode.jsx';
import CapacityDialog from './CapacityDialog.jsx';
import { getPropertyFields, isValidPropertyNumber, withDefaultProperties } from './componentProperties.js';
import { Dialog, Logo } from './Brand.jsx';
import MermaidDialog from './MermaidDialog.jsx';
import {
  componentColors, components, darkButtonClass, defaultEdgeOptions, eyebrowClass,
  iconButtonClass, labelClass, secondaryButtonClass,
} from './ui.js';

const nodeTypes = { design: DesignNode };

function readSaved(id) {
  try {
    const raw = localStorage.getItem(`system-design-studio:${id}`);
    if (!raw) return { nodes: [], edges: [] };
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.nodes) || !Array.isArray(saved.edges) ||
      saved.nodes.some((node) => !node.id || !node.position || !node.data || typeof node.data.label !== 'string') ||
      saved.edges.some((edge) => !edge.id || !edge.source || !edge.target) ||
      (saved.capacityTrafficRps != null && (typeof saved.capacityTrafficRps !== 'number' || !Number.isFinite(saved.capacityTrafficRps) || saved.capacityTrafficRps < 0))) {
      throw new Error('Dados salvos em formato inválido.');
    }
    return { ...saved, nodes: saved.nodes.map((node) => ({ ...node, data: withDefaultProperties(node.data) })) };
  } catch (error) {
    return { nodes: [], edges: [], error: `Não foi possível carregar o desenho salvo. O salvamento automático está desativado: ${error.message}` };
  }
}

function PropertyNumberInput({ value, onChange, className, id, field }) {
  const [draft, setDraft] = useState(String(value));
  const valid = isValidPropertyNumber(draft, field);
  const description = field.max === undefined
    ? `Informe um número ${field.step === 'any' ? '' : 'inteiro '}maior ou igual a ${field.min ?? 1}.`
    : `Informe um número entre ${field.min ?? 1} e ${field.max}.`;

  return <><input id={id} className={className} type="number" min={field.min ?? 1} max={field.max} step={field.step ?? 1} value={draft} aria-invalid={!valid} aria-describedby={!valid ? `${id}-error` : undefined} onChange={(event) => {
    const next = event.target.value;
    setDraft(next);
    if (isValidPropertyNumber(next, field)) onChange(Number(next));
  }} onBlur={() => setDraft(String(value))} />
  {!valid && <span id={`${id}-error`} role="alert" className="mt-1 block text-[11px] text-[#aa7066]">{description}</span>}</>;
}

function Editor({ challenge, onBack }) {
  const [initial] = useState(() => readSaved(challenge.id));
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const [capacityTrafficRps, setCapacityTrafficRps] = useState(initial.capacityTrafficRps ?? null);
  const [storageError, setStorageError] = useState(initial.error ?? '');
  const [modal, setModal] = useState('');
  const [editingLabelId, setEditingLabelId] = useState(null);
  const [helpVisible, setHelpVisible] = useState(true);
  const canvasRef = useRef(null);
  const labelInputRef = useRef(null);
  const { screenToFlowPosition } = useReactFlow();
  const selectedNode = nodes.find((node) => node.selected);
  const selectedEdge = edges.find((edge) => edge.selected);

  useEffect(() => {
    if (editingLabelId && labelInputRef.current) {
      labelInputRef.current.focus();
      labelInputRef.current.select();
    }
  }, [editingLabelId]);

  useEffect(() => {
    if (initial.error) return;
    try {
      localStorage.setItem(`system-design-studio:${challenge.id}`, JSON.stringify({ nodes, edges, capacityTrafficRps }));
      setStorageError('');
    } catch (error) {
      setStorageError(`Não foi possível salvar o desenho no navegador: ${error.message}`);
    }
  }, [nodes, edges, capacityTrafficRps, challenge.id, initial.error]);

  const onConnect = useCallback((connection) => setEdges((current) => addEdge(connection, current)), [setEdges]);

  function addNode(item, dropPosition) {
    let position = dropPosition && { x: dropPosition.x - 80, y: dropPosition.y - 30 };
    if (!position) {
      const bounds = canvasRef.current.getBoundingClientRect();
      const count = nodes.length;
      const center = screenToFlowPosition({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
      position = { x: center.x - 80 + [0, 200, -200][count % 3], y: center.y - 30 + Math.floor(count / 3) * 100 };
    }
    const id = globalThis.crypto.randomUUID();
    setNodes((current) => [...current.map((node) => ({ ...node, selected: false })), { id, type: 'design', position, data: withDefaultProperties({ label: item.label, kind: item.kind }), selected: true }]);
    setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
  }

  function handleDragStart(event, item) {
    event.dataTransfer.setData('application/system-design-component', item.kind);
    event.dataTransfer.effectAllowed = 'copy';
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }

  function handleDrop(event) {
    event.preventDefault();
    const kind = event.dataTransfer.getData('application/system-design-component');
    const item = components.find((component) => component.kind === kind);
    if (!item) return;
    const dropPosition = screenToFlowPosition({ x: event.clientX, y: event.clientY });
    addNode(item, dropPosition);
  }

  function deleteSelected() {
    if (selectedNode) {
      setNodes((current) => current.filter((node) => node.id !== selectedNode.id));
      setEdges((current) => current.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
    } else if (selectedEdge) {
      setEdges((current) => current.filter((edge) => edge.id !== selectedEdge.id));
    }
  }

  function editNodeLabel(_event, targetNode) {
    setNodes((current) => current.map((node) => ({ ...node, selected: node.id === targetNode.id })));
    setEdges((current) => current.map((edge) => ({ ...edge, selected: false })));
    setEditingLabelId(targetNode.id);
  }

  function editEdgeLabel(_event, targetEdge) {
    setEdges((current) => current.map((edge) => ({ ...edge, selected: edge.id === targetEdge.id })));
    setNodes((current) => current.map((node) => ({ ...node, selected: false })));
    setEditingLabelId(targetEdge.id);
  }

  return <div className="flex h-screen flex-col overflow-hidden">
    <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[#e8ebe4] bg-white px-[25px] max-[600px]:gap-1 max-[600px]:px-[10px]">
      <div className="flex min-w-0 items-center gap-4 max-[600px]:gap-1"><button className={iconButtonClass} onClick={onBack} aria-label="Voltar aos desafios"><ArrowLeft size={18} /></button><Logo editor /><span className="mx-1 h-[26px] w-px bg-[#e8ebe5] max-[850px]:hidden" /><div className="flex items-center gap-[9px] overflow-hidden whitespace-nowrap text-[10px] tracking-[.8px] text-[#a2aba0] max-[850px]:hidden"><span>DESAFIOS</span><ChevronRight size={14} /><strong className="overflow-hidden text-ellipsis text-[12px] tracking-normal text-[#4b594b]">{challenge.title}</strong></div></div>
      <div className="flex shrink-0 items-center gap-[10px] max-[600px]:gap-[5px]"><button className={`${secondaryButtonClass} max-[600px]:p-[9px]`} onClick={() => setModal('challenge')} aria-label="Ver desafio"><BookOpen size={16} /> <span className="max-[600px]:hidden">Ver desafio</span></button><button className={`${secondaryButtonClass} max-[600px]:p-[9px]`} onClick={() => setModal('capacity')} aria-label="Estimar capacidade"><Activity size={16} /> <span className="max-[600px]:hidden">Estimar capacidade</span></button><button className={`${darkButtonClass} max-[600px]:p-[9px]`} onClick={() => setModal('mermaid')}><Code2 size={16} /> <span>Exportar Mermaid</span><ArrowUpRight size={15} className="max-[600px]:hidden" /></button></div>
    </header>
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-[270px] shrink-0 flex-col overflow-y-auto border-r border-[#e7ebe3] bg-white max-[850px]:w-[230px] max-[600px]:w-[72px]">
        <div className="px-[22px] pt-[30px] pb-6 max-[850px]:pt-[22px] max-[600px]:px-2 max-[600px]:py-5"><div className={`${eyebrowClass} max-[600px]:hidden`}>BIBLIOTECA</div><h2 className="my-2 font-display text-[25px] font-normal max-[600px]:text-center max-[600px]:font-sans max-[600px]:text-[9px] max-[600px]:font-bold">Componentes</h2><p className="text-[12px] leading-[1.6] text-[#9aa398] max-[600px]:hidden">Clique ou arraste blocos para construir sua solução.</p></div>
        <div className={`${labelClass} px-[22px]`}>BLOCOS DISPONÍVEIS <span className="text-[#bac2b6]">{String(components.length).padStart(2, '0')}</span></div>
        <div className="px-3 max-[600px]:px-[7px]">{components.map((item) => {
          const Icon = item.icon;
          return <button className="flex w-full items-center gap-[11px] rounded-lg border-0 bg-transparent px-[10px] py-[9px] text-left text-[#425042] hover:bg-[#f5f8f1] max-[600px]:justify-center max-[600px]:p-2" key={item.kind} onClick={() => addNode(item)} onDragStart={(event) => handleDragStart(event, item)} draggable aria-label={item.label}>
            <span className={`grid size-[38px] shrink-0 place-items-center rounded-[9px] ${componentColors[item.kind]}`}><Icon size={18} /></span><span className="flex min-w-0 flex-col gap-1 max-[600px]:hidden"><strong className="text-[12px]">{item.label}</strong><small className="text-[10px] text-[#a0a99d]">{item.detail}</small></span><Plus size={16} className="ml-auto text-[#b1beab] max-[600px]:hidden" />
          </button>;
        })}</div>
        {(selectedNode || selectedEdge) && <div className="mx-[22px] mt-[22px] border-t border-[#edf0ea] pt-[19px] max-[600px]:fixed max-[600px]:right-3 max-[600px]:bottom-[85px] max-[600px]:z-10 max-[600px]:m-0 max-[600px]:max-h-[50vh] max-[600px]:w-[220px] max-[600px]:overflow-y-auto max-[600px]:rounded-lg max-[600px]:border max-[600px]:bg-white max-[600px]:p-3 max-[600px]:shadow-lg">
          <div className="mb-3 flex justify-between text-[9px] font-bold tracking-[1.35px] text-[#a1aa9e]">PROPRIEDADES</div>
          <label className="mb-[7px] block text-[11px] font-bold text-[#71806e]" htmlFor="element-label">{selectedNode ? 'Nome do componente' : 'Nome da conexão'}</label>
          <input ref={labelInputRef} onBlur={() => setEditingLabelId(null)} className="w-full rounded-[6px] border border-[#dfe6dc] bg-white p-[9px] text-[#344335]" id="element-label" value={selectedNode ? selectedNode.data.label : (selectedEdge.label ?? '')} onChange={(event) => {
            const value = event.target.value;
            if (selectedNode) setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, label: value } } : node));
            else setEdges((current) => current.map((edge) => edge.id === selectedEdge.id ? { ...edge, label: value } : edge));
          }} />
          {selectedNode && getPropertyFields(selectedNode.data.kind).map((field) => {
            const value = selectedNode.data.properties[field.key];
            const update = (next) => setNodes((current) => current.map((node) => node.id === selectedNode.id
              ? { ...node, data: { ...node.data, properties: { ...node.data.properties, [field.key]: next }, sources: { ...node.data.sources, [field.key]: 'user' } } }
              : node));
            const className = 'w-full rounded-[6px] border border-[#dfe6dc] bg-white p-[9px] text-[12px] text-[#344335]';
            const id = `property-${field.key}`;
            return <div className="mt-3" key={field.key}>
              <label className="mb-[7px] block text-[11px] font-bold text-[#71806e]" htmlFor={id}>{field.label}</label>
              {field.type === 'number'
                ? <PropertyNumberInput key={selectedNode.id} id={id} className={className} value={value} field={field} onChange={update} />
                : <select id={id} className={className} value={value} onChange={(event) => update(event.target.value)}>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}
            </div>;
          })}
          <button className="mt-3 flex items-center gap-[7px] border-0 bg-transparent p-0 text-[11px] font-bold text-[#aa7066]" onClick={deleteSelected}><Trash2 size={15} /> Excluir selecionado</button>
        </div>}
        <div className="mx-[14px] mt-auto mb-4 flex gap-[10px] rounded-lg bg-[#f6f8f2] p-[13px] max-[600px]:hidden"><span className="text-[#8eaa6b]"><Sparkles size={17} /></span><div><strong className="text-[11px]">Uma ideia de cada vez.</strong><p className="mt-[5px] text-[10px] leading-[1.6] text-[#9aa398]">Não existe um único jeito certo de começar.</p></div></div>
      </aside>
      <main className="workspace relative min-w-0 flex-1 bg-[#f8faf6]" ref={canvasRef} onDragOver={handleDragOver} onDrop={handleDrop}>
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeDoubleClick={editNodeLabel} onEdgeDoubleClick={editEdgeLabel} nodeTypes={nodeTypes} defaultEdgeOptions={defaultEdgeOptions} deleteKeyCode={['Backspace', 'Delete']} fitView fitViewOptions={{ maxZoom: 1 }} minZoom={0.25} maxZoom={2}>
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#d4d8cf" />
          <Controls showInteractive={false} />
        </ReactFlow>
        <div className="pointer-events-none absolute top-[31px] left-[34px] max-[850px]:left-6 max-[600px]:top-[22px] max-[600px]:left-[18px]"><div className={`${eyebrowClass} flex items-center gap-[7px] text-[9px]`}><span className="inline-block size-[7px] shrink-0 rounded-full bg-[#a3c66b]" /> SEU ESPAÇO DE CRIAÇÃO</div><h1 className="mt-[10px] font-display text-[28px] font-normal max-[600px]:text-[22px]">{challenge.title}</h1><p className="mt-[6px] text-[12px] text-[#9aa59a] max-[600px]:hidden">Desenhe, conecte e dê forma à sua solução.</p></div>
        {nodes.length === 0 && <div className="pointer-events-none absolute top-[47%] left-1/2 w-[85%] -translate-x-1/2 -translate-y-1/2 text-center"><span className="m-auto grid size-[54px] place-items-center rounded-[15px] border border-[#e5ebdf] bg-white text-[#a3ba8e] shadow-[0_6px_20px_#475b390a]"><Blocks size={25} /></span><h2 className="mt-[18px] mb-2 font-display text-[21px] font-normal text-[#667663] max-[600px]:text-[18px]">Seu próximo sistema começa aqui.</h2><p className="text-[12px] text-[#a5aea2]">Adicione um componente ao lado para começar a desenhar.</p><span className="mt-5 inline-flex items-center gap-2 text-[9px] font-bold tracking-[1px] text-[#9ba98f]"><ArrowDownLeft size={16} /> ESCOLHA UM BLOCO NA BIBLIOTECA</span></div>}
        {storageError && <div className="absolute top-[125px] right-[30px] left-[30px] rounded-lg border border-[#ebc7bb] bg-[#fff4ef] p-3 text-[12px] text-[#a04c3d]" role="alert">{storageError}</div>}
        {helpVisible && <div className="absolute right-[25px] bottom-[25px] flex w-[290px] items-start gap-[10px] rounded-[9px] border border-[#e8ede3] bg-white p-[13px] text-[#9ab17d] shadow-[0_5px_20px_#4153360c] max-[600px]:right-[10px] max-[600px]:bottom-[55px] max-[600px]:w-[210px]"><CircleHelp size={17} /><div className="flex flex-col gap-[5px]"><strong className="text-[11px] text-[#61705d]">Dica rápida</strong><span className="text-[10px] leading-[1.5] text-[#98a294]">Conecte os pontos nas laterais. Dê duplo clique para editar; selecione e pressione Delete para excluir.</span></div><button className="border-0 bg-transparent p-0 text-[#abb4a7]" onClick={() => setHelpVisible(false)} aria-label="Dispensar dica"><X size={15} /></button></div>}
        <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-[9px] font-bold tracking-[1.35px] text-[#a4aea0] max-[600px]:bottom-[15px] max-[600px]:text-[8px]"><MousePointer2 size={14} /> {nodes.length} {nodes.length === 1 ? 'COMPONENTE' : 'COMPONENTES'} <span className="size-[3px] rounded-full bg-[#c1cabd]" /> {edges.length} {edges.length === 1 ? 'CONEXÃO' : 'CONEXÕES'}</div>
      </main>
    </div>
    {modal === 'challenge' && <Dialog eyebrow="LEITURA" title="Enunciado do desafio" onClose={() => setModal('')}><div className="markdown mt-[15px] text-[14px] leading-[1.8] text-[#788578]"><ReactMarkdown>{challenge.content}</ReactMarkdown></div><div className="mt-6 flex justify-end gap-[9px] border-t border-[#edf0eb] pt-[18px]"><button className={darkButtonClass} onClick={() => setModal('')}>Continuar desenhando <ArrowRight size={16} /></button></div></Dialog>}
    {modal === 'capacity' && <CapacityDialog nodes={nodes} edges={edges} trafficRps={capacityTrafficRps} onTrafficChange={setCapacityTrafficRps} onClose={() => setModal('')} />}
    {modal === 'mermaid' && <MermaidDialog nodes={nodes} edges={edges} onClose={() => setModal('')} />}
  </div>;
}

export default Editor;
