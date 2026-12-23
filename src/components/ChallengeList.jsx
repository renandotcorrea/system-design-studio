import {
  ArrowRight, ArrowUpRight, Blocks, Database, Globe, Server, Sparkles,
} from 'lucide-react';
import { challenges } from '../challenges.js';
import { Logo } from './Brand.jsx';
import { eyebrowClass } from './ui.js';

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
        {challenges.length === 0
          ? <div className="rounded-[10px] border border-dashed border-[#d0dac9] p-8 text-[#7b8876]">Nenhum desafio encontrado. Adicione arquivos Markdown à pasta <code>challenges</code>.</div>
          : <div className="grid grid-cols-3 gap-[18px] max-[850px]:grid-cols-2 max-[600px]:grid-cols-1">{challenges.map((challenge, index) =>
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

export default ChallengeList;
