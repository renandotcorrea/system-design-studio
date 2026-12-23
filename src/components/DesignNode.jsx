import { Handle, Position } from '@xyflow/react';
import { componentColors, components } from './ui.js';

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

export default DesignNode;
