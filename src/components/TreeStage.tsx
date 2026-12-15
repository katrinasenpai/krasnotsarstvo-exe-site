import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { levels, ornamentUrl, sceneNames, sceneWorld } from '../utils/treeBranches';
import { paintFir, position, rings } from '../utils/fir';

type Ball = { id:number; scene:string; memory:string; signature:string };
type Props = {
  balls: Ball[];
  start: number;
  active: number;
  zoom: number;
  busy: boolean;
  onZoom: (zoom:number) => void;
  onRead: (slot:number) => void;
  onTurn: (start:number) => void;
  onFirst?: () => void;
  children: ReactNode;
};
type Drag = { id:number; x:number; time:number; width:number; pan:number; limit:number };
const clamp = (x:number,max:number) => Math.min(max,Math.max(-max,x));
const motion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Crown({angle,lit,moving}:{angle:number;lit:boolean;moving:boolean}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [sprite, setSprite] = useState<HTMLImageElement>();
  useEffect(()=>{
    const image=new Image();
    image.onload=()=>setSprite(image);
    image.src='/winter/spruce-boughs.webp';
    return ()=>{ image.onload=null; };
  },[]);
  useLayoutEffect(()=>{
    const canvas=ref.current;
    if(!canvas || !sprite)return;
    paintFir(canvas,sprite,angle,lit);
  },[sprite,angle,lit,moving]);
  return <canvas aria-hidden="true" ref={ref} width={moving?640:1120} height={moving?800:1400} />;
}

function Star({lit, toggle}:{lit:boolean;toggle:()=>void}) {
  return <button className="fir-star" type="button" aria-pressed={lit} onClick={toggle}
    title="Изменить сияние гирлянды" aria-label="Яркое сияние гирлянды">
    <svg viewBox="-54 -54 108 108" aria-hidden="true">
      {Array.from({length:8},(_,i)=><g key={i} transform={`rotate(${45*i}) scale(1 ${i%2 ? .62 : 1})`}>
        <path d="M0 -52 L-9 -10 L0 0Z" fill="#ffb02d" stroke="#ffe2a0" strokeWidth="1.5" />
        <path d="M0 -52 L9 -10 L0 0Z" fill="#fff9ba" />
      </g>)}
      <circle r="10" fill="#fffad3" />
    </svg>
  </button>;
}

const sparks = Array.from({length:38},(_,i)=>{
  const y=15+(i*37%72);
  return <i key={i} style={{top:y+'%',left:50+(y-6)*.44*Math.sin(i*17)+'%',
    animationDelay:-.314*i+'s',animationDuration:1.9+(i%6)*.55+'s'}} />;
});

export default function TreeStage({balls, start, active, zoom, busy, onZoom, onRead, onTurn, onFirst, children}:Props) {
  const total=balls.length;
  const count=Math.min(total,levels[zoom].capacity);
  const scale=levels[zoom].scale;
  const [phase,setPhase]=useState(0);
  const [parity,setParity]=useState(0);
  const [pan,setPan]=useState(0);
  const [lit,setLit]=useState(true);
  const [dragging,setDragging]=useState(false);
  const [hover,setHover]=useState<number>();
  const [burst,setBurst]=useState(0);
  const drag=useRef<Drag>();
  const moved=useRef(false);
  const animation=useRef(0);
  const canopy=useRef<HTMLDivElement>(null);
  const [limit,setLimit]=useState(0);
  const slots=rings[count<=12?0:count<=24?1:2];
  const direction=phase<0?-1:1;
  const adjacent=(sign:number)=>{
    if(!total)return 0;
    if(count===total)return (start+total+sign*Math.ceil(total/2))%total;
    if(sign>0)return start+count>=total?0:start+count;
    return start>0?Math.max(0,start-count):Math.floor((total-1)/count)*count;
  };
  const incoming=adjacent(direction);
  const rotation=-Math.PI*(parity+phase);
  useEffect(()=>()=>cancelAnimationFrame(animation.current),[]);
  // The page grows with the tree. Pan sideways only when branches extend past the screen.
  useLayoutEffect(()=>{
    const tree=canopy.current!;
    const measure=()=>setLimit(Math.max(0,50*(1-tree.parentElement!.clientWidth/tree.clientWidth)));
    measure();
    const resize=new ResizeObserver(measure);
    resize.observe(tree);
    resize.observe(tree.parentElement!);
    return ()=>resize.disconnect();
  },[]);
  useLayoutEffect(()=>{
    setPan(active>=0 && slots[active]?clamp(50-position(slots[active],0).x,limit):0);
  },[limit,slots,active,start]);
  const lastZoom=useRef(zoom);
  const wheelAnchor=useRef<{fraction:number; screenY:number; height:number}>();
  const wheelGesture=useRef({last:0,sign:0});
  useEffect(()=>{
    const tree=canopy.current!;
    function wheel(event:WheelEvent) {
      if(busy || drag.current || animation.current || !event.cancelable || event.ctrlKey ||
         event.metaKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
      const box=tree.getBoundingClientRect();
      const y=(event.clientY-box.top)/box.height;
      const x=Math.abs((event.clientX-box.left)/box.width-.5);
      // Transparent corners of the canvas still belong to ordinary page scrolling.
      if(event.target===tree && (y<.04 || y>.95 || x>.047+.44*y))return;
      const sign=-Math.sign(event.deltaY);
      const now=performance.now();
      const prior=wheelGesture.current;
      // Group the trailing ticks of a trackpad flick into a single step.
      if(prior.sign===sign && now-prior.last<160) {
        event.preventDefault();
        return;
      }
      const next=zoom+sign;
      if(next<0 || next>=levels.length)return;
      event.preventDefault();
      wheelGesture.current={last:now,sign};
      wheelAnchor.current={fraction:y,screenY:event.clientY,height:tree.clientHeight};
      setHover(undefined);
      onZoom(next);
    }
    tree.addEventListener('wheel',wheel,{passive:false});
    return ()=>tree.removeEventListener('wheel',wheel);
  },[busy,zoom,onZoom]);
  useLayoutEffect(()=>{
    if(lastZoom.current===zoom)return;
    lastZoom.current=zoom;
    const tree=canopy.current!;
    const area=tree.getBoundingClientRect();
    const top=tree.closest('section')!.getBoundingClientRect().top;
    const anchor=wheelAnchor.current;
    if(anchor) {
      wheelAnchor.current=undefined;
      window.scrollBy({top:area.top+area.height*anchor.fraction-anchor.screenY,behavior:'instant'});
      if(motion())tree.animate([
        {scale:String(anchor.height/area.height),transformOrigin:`50% ${anchor.fraction*100}%`},
        {scale:'1',transformOrigin:`50% ${anchor.fraction*100}%`},
      ],{duration:245,easing:'ease-out'});
      return;
    }
    // Keep the middle branches in view when changing scale, even near the bottom of the tree.
    const delta=zoom?Math.max(top-58,area.top+area.height*.5-innerHeight*.54):top-58;
    window.scrollBy({top:delta,behavior:motion()?'smooth':'instant'});
  },[zoom]);

  function finish(from:number, target:number) {
    cancelAnimationFrame(animation.current);
    const started=performance.now();
    const duration=motion()?Math.max(135,Math.abs(target-from)*620):0;
    setHover(undefined);
    function tick(now:number) {
      const t=duration?Math.min(1,Math.max(0,(now-started)/duration)):1;
      if(t<1) {
        setPhase(from+(target-from)*(1-Math.pow(1-t,3)));
        animation.current=requestAnimationFrame(tick);
        return;
      }
      animation.current=0;
      if(target){
        setParity(old=>1-old);
        if(total)onTurn(adjacent(target));
      }
      setPhase(0);
    }
    tick(started);
  }

  function begin(e:PointerEvent<HTMLDivElement>) {
    if(!e.isPrimary || e.button!==0 || animation.current || !canopy.current)return;
    moved.current=false;
    drag.current={id:e.pointerId,x:e.clientX,time:performance.now(),
      width:canopy.current.clientWidth,pan,limit};
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const d=drag.current;
    if(!d || d.id!==e.pointerId)return;
    const dx=e.clientX-d.x;
    if(!moved.current) {
      if(Math.abs(dx)<7)return;
      e.currentTarget.setPointerCapture(e.pointerId);
      moved.current=true;
      setDragging(true);
      setHover(undefined);
    }
    if(d.limit)setPan(clamp(d.pan+100*dx/d.width,d.limit));
    else setPhase(clamp(-dx/Math.min(560,d.width*.76),1));
  }
  function end(e:PointerEvent<HTMLDivElement>) {
    const d=drag.current;
    if(!d || d.id!==e.pointerId)return;
    drag.current=undefined;
    setDragging(false);
    if(!moved.current || d.limit)return;
    const dx=e.clientX-d.x;
    const flick=Math.abs(dx)>24 && Math.abs(dx)/(performance.now()-d.time)>.32;
    const turn=e.type==='pointerup' && (Math.abs(dx)>.19*Math.min(560,d.width*.76) || flick);
    finish(phase,turn?-Math.sign(dx):0);
  }
  function turn(sign:number) {
    if(!animation.current && !dragging)finish(0,sign);
  }
  function strand(next:boolean) {
    const first=next?incoming:start;
    const offset=((next?direction:0)-phase)*Math.PI;
    return slots.slice(0,count).map((slot,i)=>{
      const index=(first+i)%total;
      const item=balls[index];
      const p=position(slot,offset);
      if(!p.opacity)return null;
      const image=<img src={ornamentUrl(item.scene)} alt="" draggable="false" />;
      const style={left:p.x+'%',top:p.y+'%',width:p.width+'%',opacity:p.opacity};
      if(next)return <span key={'next'+i} className="tree-branch" style={style}>{image}</span>;
      return <button key={i} type="button" className="tree-branch" style={style} aria-pressed={active===i}
        aria-haspopup="dialog" disabled={busy}
        aria-label={`Прочитать послание №${index+1}, ${sceneNames.get(item.scene)}, ${sceneWorld(item.scene)}, ${item.signature || 'Без подписи'}`}
        onPointerEnter={e=>{if(e.pointerType==='mouse' && !drag.current && !phase)setHover(i);}}
        onPointerLeave={()=>setHover(undefined)}
        onFocus={e=>{if(e.currentTarget.matches(':focus-visible')){
          setHover(i);
          setPan(clamp(50-p.x,limit));
        }}}
        onBlur={()=>setHover(undefined)}
        onClick={()=>{if(!phase){setHover(undefined);onRead(i);}}}>
        {image}
      </button>;
    });
  }
  const preview=hover!==undefined && hover<count && !phase?balls[(start+hover)%total]:null;
  const hint=preview && hover!==undefined?position(slots[hover],0):null;

  return <div className="tree-stage" data-zoomed={!!zoom}
    style={{height:`calc(var(--fir-h) * ${scale} + var(--foot-h))`}}>
    <div className="tree-viewport" data-zoomed={!!zoom} data-dragging={dragging}
      onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={e=>{if(e.target===e.currentTarget)end(e);}}
      onClickCapture={e=>{if(moved.current && e.detail)e.stopPropagation();}}
      onKeyDown={e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft') {e.preventDefault();turn(e.key==='ArrowRight'?1:-1);}
      }}>
      <div className="tree-canopy" ref={canopy} role="group" aria-label="Шары на общей ёлке"
        data-lit={lit} data-turning={!!phase} style={{transform:`translateX(${pan}%)`}}>
        <Crown angle={rotation} lit={lit} moving={!!phase} />
        <div className="fir-sparks" aria-hidden="true">{sparks}</div>
        <Star lit={lit} toggle={()=>{setLit(old=>!old);setBurst(b=>b+1);}} />
        {burst>0 && <div key={burst} className="fir-burst" aria-hidden="true">{sparks}</div>}
        {!total && onFirst && <button className="tree-first" aria-label="Добавить первый шар" onClick={onFirst}>
          <Plus aria-hidden="true" />
        </button>}
        {strand(false)}
        {phase!==0 && strand(true)}
      </div>
      {preview && hint && <aside className="fir-preview" aria-hidden="true"
        data-side={hint.x<50?'left':'right'} style={{top:hint.y+'%'}}>
        <small>{sceneNames.get(preview.scene)}</small>
        <span className="tree-world">{sceneWorld(preview.scene)}</span>
        <p>{preview.memory}</p>
        <bdi className="tree-signed">{preview.signature || 'Без подписи'}</bdi>
      </aside>}
    </div>
    <div className="fir-wheel">
      <button aria-label="Повернуть ёлку влево" disabled={busy} onClick={()=>turn(-1)}><ChevronLeft /></button>
      <button aria-label="Повернуть ёлку вправо" disabled={busy} onClick={()=>turn(1)}><ChevronRight /></button>
    </div>
    <div className="tree-controls">
      {children}
    </div>
    <div className="tree-zoom-track"><div className="tree-zoom" role="group" aria-label="Масштаб ёлки">
      <button aria-label="Приблизить ёлку" title="Приблизить ёлку" disabled={zoom===levels.length-1} onClick={()=>onZoom(zoom+1)}><Plus /></button>
      {zoom>0 && <button aria-label="Показать ёлку целиком" title="Показать ёлку целиком" onClick={()=>onZoom(0)}><RotateCcw /></button>}
      <button aria-label="Отдалить ёлку" title="Отдалить ёлку" disabled={!zoom} onClick={()=>onZoom(zoom-1)}><Minus /></button>
    </div></div>
    <p className="tree-guide" role="status">{total?`На ветках ${count} из ${total}`:'Первый шар за вами'}
      {zoom>0 && ` · ${Math.round(scale*100)}%`}</p>
  </div>;
}
