import { ArrowLeft, ArrowUpRight, ChevronDown, Compass, Ticket } from 'lucide-react';
import { useEffect, useRef } from 'react';

export const registrationUrl = 'https://biblioteka-rzhevskaya.timepad.ru/event/4355140/';
const stops = [
  ['program', 'Программа'], ['duck', 'Найди утку'], ['tree', 'Ёлку КрасноЦарства'],
  ['prediction', 'Книжный оракул'], ['books', 'Книжная полка'],
] as const;

export default function FestivalNav() {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) menu.current.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector('summary')?.focus();
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const links = stops.map(([id, label]) => <a key={id} href={'#' + id} onClick={() => {
    if (menu.current) menu.current.open = false;
  }}>{label}</a>);
  return <nav className="festival-nav" aria-label="Меню фестиваля">
    <a className="festival-nav__home" href="/" aria-label="На сайт новеллы"><ArrowLeft size={17} aria-hidden="true" /><span>К новелле</span></a>
    <div className="festival-nav__wide"><Compass aria-hidden="true" size={19} />{links}</div>
    <details className="festival-nav__compact" ref={menu}>
      <summary><Compass size={19} aria-hidden="true" /> Меню <ChevronDown size={15} aria-hidden="true" /></summary>
      <div>{links}</div>
    </details>
    <a className="festival-nav__ticket" href={registrationUrl} target="_blank" rel="noopener noreferrer">
      <Ticket size={17} aria-hidden="true" /> Регистрация <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  </nav>;
}
