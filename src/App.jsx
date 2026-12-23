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

function Logo() {
  return <div className="brand"><span className="brand-mark"><Blocks size={19} strokeWidth={2.2} /></span><span>system<span className="brand-accent">.</span>design <small>STUDIO</small></span></div>;
}

function DesignNode({ data, selected }) {
  const item = components.find((component) => component.kind === data.kind) ?? components[5];
  const Icon = item.icon;
  return <div className={`design-node ${selected ? 'is-selected' : ''}`}>
    <Handle type="target" position={Position.Left} />
    <span className={`node-icon ${item.kind}`}><Icon size={18} /></span>
    <span className="node-copy"><strong>{data.label}</strong><small>{item.label}</small></span>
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
  return <dialog ref={ref} className={`dialog ${wide ? 'dialog-wide' : ''}`} onCancel={onClose} onClick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="dialog-heading">
      <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div>
      <button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

function ChallengeList({ onSelect }) {
  return <div className="home">
    <header className="site-header"><Logo /><span className="header-note"><span className="status-dot" /> SEU ESPAÇO DE PRÁTICA</span></header>
    <main className="home-main">
      <div className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow"><span className="eyebrow-line" /> PRATIQUE. DESENHE. EVOLUA.</div>
          <h1>Grandes sistemas<br />começam com <em>boas ideias.</em></h1>
          <p>Um espaço para pensar, desenhar e explorar soluções de system design. Escolha um desafio e comece pelo primeiro bloco.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-grid" />
          <div className="art-line art-line-one" /><div className="art-line art-line-two" /><div className="art-line art-line-three" />
          <div className="art-node art-client"><Globe size={19} /><span>Cliente</span></div>
          <div className="art-node art-api"><Server size={19} /><span>API</span></div>
          <div className="art-node art-db"><Database size={19} /><span>Database</span></div>
          <div className="art-sparkle"><Sparkles size={16} /></div>
        </div>
      </div>
      <section className="challenge-section">
        <div className="section-heading">
          <div><div className="eyebrow">MÃO NA MASSA <span className="heading-dash">—</span> {String(challenges.length).padStart(2, '0')} DESAFIOS</div><h2>Escolha seu desafio<span className="brand-accent">.</span></h2></div>
          <p>Cada desafio, uma nova maneira de pensar.</p>
        </div>
        {challenges.length === 0 ? <div className="empty-list">Nenhum desafio encontrado. Adicione arquivos Markdown à pasta <code>challenges</code>.</div> :
          <div className="challenge-grid">{challenges.map((challenge, index) =>
            <button className="challenge-card" key={challenge.id} onClick={() => onSelect(challenge.id)}>
              <span className="card-top"><span className="card-number">{String(index + 1).padStart(2, '0')} <span>/ DESAFIO</span></span><span className="card-arrow"><ArrowUpRight size={19} /></span></span>
              <span className="card-icon"><Blocks size={21} /></span>
              <span className="card-title">{challenge.title}</span>
              <span className="card-description">{challenge.description}</span>
              <span className="card-footer">EXPLORAR DESAFIO <ArrowRight size={15} /></span>
            </button>)}</div>}
      </section>
    </main>
    <footer className="site-footer"><span>FEITO PARA QUEM GOSTA DE CONSTRUIR.</span><span>PENSE EM SISTEMAS, UM BLOCO DE CADA VEZ <span className="brand-accent">✳</span></span></footer>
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
    <p className="dialog-intro">Seu desenho, pronto para compartilhar e documentar.</p>
    <div className="preview-label">PRÉVIA DO DIAGRAMA</div>
    <div className="mermaid-preview">{!nodes.length ? <span>Adicione componentes ao canvas para visualizar o diagrama.</span> : svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <span>{error || 'Gerando prévia...'}</span>}</div>
    <div className="code-heading"><span>CÓDIGO MERMAID</span><button className="text-button" onClick={copy}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? 'Copiado' : 'Copiar código'}</button></div>
    <pre className="code-block"><code>{source}</code></pre>
    {error && <p className="error-message" role="alert">{error}</p>}
    <div className="dialog-actions"><button className="button button-secondary" onClick={onClose}>Fechar</button><button className="button button-dark" onClick={download}><Download size={16} /> Baixar .mmd</button></div>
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

  return <div className="editor">
    <header className="editor-header">
      <div className="editor-header-left"><button className="back-button" onClick={onBack} aria-label="Voltar aos desafios"><ArrowLeft size={18} /></button><Logo /><span className="header-divider" /><div className="breadcrumb"><span>DESAFIOS</span><ChevronRight size={14} /><strong>{challenge.title}</strong></div></div>
      <div className="header-actions"><button className="button button-secondary challenge-button" onClick={() => setModal('challenge')}><BookOpen size={16} /> <span>Ver desafio</span></button><button className="button button-dark" onClick={() => setModal('mermaid')}><Code2 size={16} /> <span>Exportar Mermaid</span><ArrowUpRight size={15} /></button></div>
    </header>
    <div className="editor-body">
      <aside className="sidebar">
        <div className="sidebar-heading"><div className="eyebrow">BIBLIOTECA</div><h2>Componentes</h2><p>Adicione blocos para construir sua solução.</p></div>
        <div className="sidebar-label">BLOCOS DISPONÍVEIS <span>{String(components.length).padStart(2, '0')}</span></div>
        <div className="component-list">{components.map((item) => {
          const Icon = item.icon;
          return <button className="component-item" key={item.kind} onClick={() => addNode(item)}>
            <span className={`component-icon ${item.kind}`}><Icon size={18} /></span><span className="component-copy"><strong>{item.label}</strong><small>{item.detail}</small></span><Plus size={16} className="component-plus" />
          </button>;
        })}</div>
        {(selectedNode || selectedEdge) && <div className="properties">
          <div className="sidebar-label">PROPRIEDADES</div>
          <label htmlFor="element-label">{selectedNode ? 'Nome do componente' : 'Nome da conexão'}</label>
          <input id="element-label" value={selectedNode ? selectedNode.data.label : (selectedEdge.label ?? '')} onChange={(event) => {
            const value = event.target.value;
            if (selectedNode) setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, label: value } } : node));
            else setEdges((current) => current.map((edge) => edge.id === selectedEdge.id ? { ...edge, label: value } : edge));
          }} />
          <button className="delete-button" onClick={deleteSelected}><Trash2 size={15} /> Excluir selecionado</button>
        </div>}
        <div className="sidebar-bottom"><span className="sidebar-bottom-icon"><Sparkles size={17} /></span><div><strong>Uma ideia de cada vez.</strong><p>Não existe um único jeito certo de começar.</p></div></div>
      </aside>
      <main className="workspace" ref={canvasRef}>
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} defaultEdgeOptions={defaultEdgeOptions} deleteKeyCode={['Backspace', 'Delete']} fitView fitViewOptions={{ maxZoom: 1 }} minZoom={0.25} maxZoom={2}>
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#d4d8cf" />
          <Controls showInteractive={false} />
        </ReactFlow>
        <div className="canvas-heading"><div className="eyebrow"><span className="status-dot" /> SEU ESPAÇO DE CRIAÇÃO</div><h1>{challenge.title}</h1><p>Desenhe, conecte e dê forma à sua solução.</p></div>
        {nodes.length === 0 && <div className="canvas-empty"><span className="empty-icon"><Blocks size={25} /></span><h2>Seu próximo sistema começa aqui.</h2><p>Adicione um componente ao lado para começar a desenhar.</p><span><ArrowDownLeft size={16} /> ESCOLHA UM BLOCO NA BIBLIOTECA</span></div>}
        {storageError && <div className="storage-error" role="alert">{storageError}</div>}
        {helpVisible && <div className="canvas-tip"><CircleHelp size={17} /><div><strong>Dica rápida</strong><span>Conecte os pontos nas laterais dos blocos. Selecione um item para editar.</span></div><button onClick={() => setHelpVisible(false)} aria-label="Dispensar dica"><X size={15} /></button></div>}
        <div className="canvas-counter"><MousePointer2 size={14} /> {nodes.length} {nodes.length === 1 ? 'COMPONENTE' : 'COMPONENTES'} <span /> {edges.length} {edges.length === 1 ? 'CONEXÃO' : 'CONEXÕES'}</div>
      </main>
    </div>
    {modal === 'challenge' && <Dialog eyebrow="LEITURA" title="Enunciado do desafio" onClose={() => setModal('')}><div className="markdown"><ReactMarkdown>{challenge.content}</ReactMarkdown></div><div className="dialog-actions"><button className="button button-dark" onClick={() => setModal('')}>Continuar desenhando <ArrowRight size={16} /></button></div></Dialog>}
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
