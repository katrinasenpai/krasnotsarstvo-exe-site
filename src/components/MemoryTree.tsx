import { lazy, Suspense, useState, useEffect } from 'react';
import event from '../data/winterEvent.json';
import { OptionalFeature } from './OptionalFeature';
import WinterSnowflakes from './WinterSnowflakes';
import './MemoryTree.css';

const SharedTree = lazy(() => import('./SharedTree'));
const opening = Date.parse(event.opensAt);
const demo = import.meta.env.DEV && import.meta.env.MODE === 'tree-demo';
const openingDay = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', day: 'numeric', month: 'long',
}).format(opening);

export type TreeInvite = 'countdown' | 'add' | 'mine' | 'requested';
export type TreeInviteProps = { invite: TreeInvite; setInvite: (next: TreeInvite) => void };

export default function MemoryTree({invite, setInvite}: TreeInviteProps) {
  const [now,setNow] = useState<number>();
  const open = demo || (now !== undefined && now >= opening);
  const [stage, setStage] = useState<'idle' | 'active' | 'paused'>('idle');
  useEffect(() => {
    if (!open) return;
    setInvite('add');
    const section = document.getElementById('tree');
    let near = !section || !('IntersectionObserver' in window);
    // Load once, then keep the selected ball and any unfinished message on scroll.
    const update = () => setStage(previous => near && !document.hidden
      ? 'active' : previous === 'idle' ? 'idle' : 'paused');
    const observer = near ? null : new IntersectionObserver(entries => {
      near = entries[entries.length - 1].isIntersecting;
      update();
    }, {rootMargin:'500px 0px'});
    if (observer && section) observer.observe(section);
    else update();
    document.addEventListener('visibilitychange', update);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [open, setInvite]);
  useEffect(() => {
    if (open) return;
    function tick() { setNow(Date.now()); }
    tick();
    const timer = setInterval(tick,1000);
    document.addEventListener('visibilitychange',tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange',tick); };
  }, [open]);
  useEffect(() => {
    if (location.hash === '#tree') document.getElementById('tree')?.scrollIntoView();
  }, []);
  const seconds = Math.max(0,Math.ceil((opening - (now ?? opening))/1000));
  const units = [
    [Math.floor(seconds/86400),'Дни'],[Math.floor(seconds/3600)%24,'Часы'],
    [Math.floor(seconds/60)%60,'Минуты'],[seconds%60,'Секунды'],
  ];
  return <section className="memory-tree ym-hide-content" data-open={open} data-stage={stage} id="tree" aria-labelledby="tree-title">
    <h2 id="tree-title">Ёлка КрасноЦарства</h2>
    <p className="tree-invitation">
      Давайте вместе нарядим ёлку КрасноЦарства и Красногвардейского района!
      На шарах — места из игры и знакомые уголки района, от Станции дирижаблей до Большеохтинского моста.
      У каждой из 14 библиотек района тоже есть свой шар.
      Выберите любой, напишите на нём новогоднее пожелание или тёплое воспоминание и повесьте на ветку.
    </p>
    {demo && <p className="tree-demo">Локальное превью · Примеры посланий</p>}
    {open ? stage !== 'idle' && <OptionalFeature onError={()=>setInvite('add')} fallback={<p className="tree-intro" role="alert">
      Ёлка не загрузилась. <button className="tree-link" onClick={()=>window.location.reload()}>Обновить страницу</button>
    </p>}>
      <Suspense fallback={<p className="tree-intro">Зажигаем огни…</p>}>
        <SharedTree openingDay={openingDay} active={stage === 'active'} invite={invite} setInvite={setInvite} />
      </Suspense>
    </OptionalFeature>
      : <div className="tree-eve">
        <div className="tree-eve-text">
          <p className="tree-opening">Ёлка зажжётся <time dateTime={event.opensAt}>{openingDay} в 00:00</time> по Москве.</p>
          <div className="tree-clock" role="timer" aria-label="До открытия ёлки" aria-live="off">
            {units.map(([value,label]) => <span key={label}><b>{now === undefined ? '··' : String(value).padStart(2,'0')}</b><small>{label}</small></span>)}
          </div>
        </div>
        <WinterSnowflakes />
      </div>}
  </section>;
}
