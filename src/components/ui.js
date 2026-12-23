import {
  Blocks, Database, Globe, Layers2, Server, Zap,
} from 'lucide-react';

export const components = [
  { kind: 'client', label: 'Cliente', icon: Globe, detail: 'Usuário ou aplicação' },
  { kind: 'service', label: 'Serviço', icon: Server, detail: 'API ou processamento' },
  { kind: 'database', label: 'Banco de dados', icon: Database, detail: 'Armazenamento' },
  { kind: 'queue', label: 'Fila', icon: Layers2, detail: 'Mensagens e eventos' },
  { kind: 'cache', label: 'Cache', icon: Zap, detail: 'Acesso rápido' },
  { kind: 'other', label: 'Outro', icon: Blocks, detail: 'Componente genérico' },
];

export const eyebrowClass = 'text-[10px] tracking-[1.35px] font-bold text-[#81916e]';
const buttonClass = 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[7px] px-[14px] py-[10px] text-[12px] font-bold';
export const secondaryButtonClass = `${buttonClass} border border-[#e2e8de] bg-white text-[#4f5b50] hover:bg-[#f7f9f5]`;
export const darkButtonClass = `${buttonClass} border border-[#293d2d] bg-[#293d2d] text-white hover:bg-[#3a533d]`;
export const iconButtonClass = 'grid place-items-center rounded-[7px] border-0 bg-transparent p-[7px] text-[#6e7c6d] hover:bg-[#f0f3ed]';
export const labelClass = 'mb-3 flex justify-between text-[9px] font-bold tracking-[1.35px] text-[#a1aa9e] max-[600px]:hidden';

export const componentColors = {
  client: 'bg-[#edf5ee] text-[#79a482]',
  service: 'bg-[#f0f5e9] text-[#78995e]',
  database: 'bg-[#edf1fa] text-[#778db1]',
  queue: 'bg-[#f8f1e8] text-[#ba9369]',
  cache: 'bg-[#fbf4df] text-[#bc9a43]',
  other: 'bg-[#f2eff7] text-[#9a8baf]',
};

export const defaultEdgeOptions = {
  type: 'smoothstep',
  style: { stroke: '#777d72', strokeWidth: 2 },
  markerEnd: { type: 'arrowclosed', color: '#777d72' },
};
