import { Blocks, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { eyebrowClass, iconButtonClass } from './ui.js';

export function Logo({ editor = false }) {
  return <div className={`flex items-center gap-[10px] whitespace-nowrap text-[17px] font-bold tracking-[-.7px] ${editor ? 'max-[600px]:text-[0px]' : ''}`}>
    <span className="grid size-8 place-items-center rounded-[9px] bg-[#273a29] text-[#d9ec9b]"><Blocks size={19} strokeWidth={2.2} /></span>
    <span>system<span className="text-[#8eaf45]">.</span>design <small className={`ml-1 text-[9px] tracking-[1.2px] text-[#899187] ${editor ? 'max-[600px]:hidden' : ''}`}>STUDIO</small></span>
  </div>;
}

export function Dialog({ title, eyebrow, onClose, children, wide = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  return <dialog
    ref={ref}
    className={`m-auto max-h-[calc(100%-40px)] rounded-[13px] border border-[#e5eae1] bg-white p-[27px] text-[#263227] shadow-[0_20px_70px_#26362625] backdrop:bg-[#1b281f88] ${wide ? 'w-[min(760px,calc(100%-32px))]' : 'w-[min(560px,calc(100%-32px))]'}`}
    onCancel={onClose}
    onClick={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <div className="flex items-start justify-between gap-5">
      <div><div className={eyebrowClass}>{eyebrow}</div><h2 className="mt-2 font-display text-[30px] font-normal">{title}</h2></div>
      <button className={iconButtonClass} onClick={onClose} aria-label="Fechar"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}
