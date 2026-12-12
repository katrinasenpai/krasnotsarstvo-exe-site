import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Snowflake } from 'lucide-react';
import { newYearPath } from '../data/sitePages';
import './WinterInvitation.css';

const snowPreference = 'krasnotsarstvo.snow';
const flakes = Array.from({length: 26}, (_, i) => ({
  left: `${(i * 37.6 + 3) % 100}%`,
  '--size': `${2 + i % 4}px`,
  '--sway': `${(i % 5 - 2) * 24}px`,
  animationDuration: `${11 + i % 8}s`,
  animationDelay: `-${i * 3.27}s`,
} as CSSProperties));

export function WinterInvitation() {
  const marker = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);
  const [snow, setSnow] = useState(() => {
    if (typeof window === 'undefined') return false;
    try { return localStorage.getItem(snowPreference) !== 'off'; }
    catch { return true; }
  });

  useEffect(() => {
    if (!marker.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting));
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    try { localStorage.setItem(snowPreference, snow ? 'off' : 'on'); }
    catch { /* The switch still works when browser storage is disabled. */ }
    setSnow(!snow);
  };

  return <>
    <span className="winter-marker" ref={marker} aria-hidden="true" />
    {snow && <div className="winter-snow" aria-hidden="true">
      {flakes.map((style, i) => <i key={i} style={style} />)}
    </div>}
    <div className={`winter-controls${compact ? '' : ' is-at-top'}`}>
      <button className="winter-switch" type="button" aria-label="Снег" aria-pressed={snow}
        title={snow ? 'Выключить снег' : 'Включить снег'} onClick={toggle}>
        <Snowflake size={20} aria-hidden="true" />
      </button>
      <a className="winter-invite" href={newYearPath} aria-label="Новый год в КрасноЦарстве, 26 декабря. Перейти к анонсу">
        <img {...{fetchpriority:'low'}} src="/winter/iskin-small.webp" alt="Искин в новогодней шапке" draggable="false" />
        <span className="winter-invite__short">26.12</span>
        <span className="winter-invite__caption">Новый год <ArrowUpRight size={16} aria-hidden="true" /></span>
      </a>
    </div>
  </>;
}
