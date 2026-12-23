import { useEffect, useMemo, useState } from 'react';
import {
  Check, Clipboard, Download,
} from 'lucide-react';
import { toMermaid } from '../mermaid.js';
import { Dialog } from './Brand.jsx';
import { darkButtonClass, secondaryButtonClass } from './ui.js';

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
    <div className="flex min-h-[160px] max-h-[260px] items-center justify-center overflow-auto rounded-lg border border-[#edf1ea] bg-[#f8faf6] p-5 text-[12px] text-[#9ba79a] [&_svg]:h-auto [&_svg]:max-w-full">
      {!nodes.length ? <span>Adicione componentes ao canvas para visualizar o diagrama.</span> : svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <span>{error || 'Gerando prévia...'}</span>}
    </div>
    <div className="mt-5 flex items-center justify-between text-[10px] font-bold tracking-[1.35px] text-[#9ba79a]"><span>CÓDIGO MERMAID</span><button className="flex items-center gap-[6px] border-0 bg-transparent text-[11px] font-bold tracking-normal text-[#7c9a63]" onClick={copy}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? 'Copiado' : 'Copiar código'}</button></div>
    <pre className="my-[1em] overflow-auto rounded-lg bg-[#273a2c] p-4 font-mono text-[12px] leading-[1.6] text-[#e3efda]"><code>{source}</code></pre>
    {error && <p className="mt-[10px] text-[12px] text-[#a04c3d]" role="alert">{error}</p>}
    <div className="mt-6 flex justify-end gap-[9px] border-t border-[#edf0eb] pt-[18px]"><button className={secondaryButtonClass} onClick={onClose}>Fechar</button><button className={darkButtonClass} onClick={download}><Download size={16} /> Baixar .mmd</button></div>
  </Dialog>;
}

export default MermaidDialog;
