import { lazy, Suspense, useState, useEffect } from 'react';
import event from '../data/winterEvent.json';
import WinterSnowflakes from './WinterSnowflakes';
import './MemoryTree.css';

const SharedTree = lazy(() => import('./SharedTree'));
const opening = Date.parse(event.opensAt);
const openingDay = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', day: 'numeric', month: 'long',
}).format(opening);

export default function MemoryTree() {
  const [now,setNow] = useState<number>();
  const open = now !== undefined && now >= opening;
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
  return <section className="memory-tree ym-hide-content" id="tree" aria-labelledby="tree-title">
    <h2 id="tree-title">Общая ёлка КрасноЦарства</h2>
    {open ? <Suspense fallback={<p className="tree-intro">Зажигаем огни…</p>}><SharedTree openingDay={openingDay} /></Suspense>
      : <div className="tree-eve">
        <div className="tree-eve-text">
          <h3>Зажжём ёлку вместе</h3>
          <p>Когда на ветках зажгутся огни, выберите шар и оставьте на нём новогоднее пожелание или тёплое воспоминание. После проверки его смогут прочитать все гости.</p>
          <p className="tree-opening">Ёлка зажжётся <time dateTime={event.opensAt}>{openingDay} в 00:00</time> по Москве.</p>
          <div className="tree-clock" role="timer" aria-label="До открытия ёлки" aria-live="off">
            {units.map(([value,label]) => <span key={label}><b>{now === undefined ? '··' : String(value).padStart(2,'0')}</b><small>{label}</small></span>)}
          </div>
        </div>
        <WinterSnowflakes />
      </div>}
  </section>;
}
