import { ArrowDown, BookOpen, RotateCcw, Shuffle, Snowflake } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { cardBack, chronocards, createChronicleState, shuffleRemaining } from '../data/chronocards';
import { winterBooks } from '../data/winterBooks';
import './WinterOracle.css';

const half = chronocards.length / 2;
const lanterns = Array.from({ length: 41 }, (_, i) => {
  const t = (i % 20) / 20;
  return { x: i * 30, y: 4 + 188 * t * (1 - t) };
});

function Garland() {
  return <div className="winter-oracle__garland" aria-hidden="true">
    <svg viewBox="0 0 1200 120" fill="none">
      <defs>
        <radialGradient id="winter-bulb">
          <stop stopColor="#fffbdc" />
          <stop offset=".14" stopColor="#ffcf60" />
          <stop offset=".42" stopColor="#ff9238" stopOpacity=".35" />
          <stop offset="1" stopColor="#ff7625" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 4Q300 98 600 4Q900 98 1200 4" stroke="#c5914a" strokeWidth="1.6" />
      {lanterns.map(({x,y}) => <g key={x} transform={`translate(${x} ${y})`}>
        <circle r="18" fill="url(#winter-bulb)" />
        <circle r="2.7" fill="#fff6c7" />
      </g>)}
      {[120, 420, 600, 780, 1080].map((x,i) => <g key={x} transform={`translate(${x} ${lanterns[x/30].y})`}>
        <path d="M0 0V38" stroke="#d9a653" />
        <circle cy="23" r="2.5" fill="#f9cc77" />
        <path transform={`translate(0 45) scale(${i === 2 ? 1 : .65})`}
          d="M0 -23 4 -5 15 0 4 5 0 23 -4 5 -15 0 -4 -5Z" fill="#f5cf83" stroke="#fff2c6" />
        <circle cy="45" r="17" fill="url(#winter-bulb)" />
      </g>)}
    </svg>
    <img loading="lazy" src="/winter/aquarelle/real-most-small.webp" alt="" width="160" height="193" />
    <img loading="lazy" src="/winter/aquarelle/hall-small.webp" alt="" width="160" height="193" />
  </div>;
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>, slot: number) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const buttons = event.currentTarget.closest('[role="group"]')!.querySelectorAll('button');
  const next = (slot + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  if (event.key === 'Home') buttons[0].focus();
  else if (event.key === 'End') buttons[buttons.length - 1].focus();
  else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    const down = event.key === 'ArrowDown';
    const mobile = window.matchMedia('(max-width: 860px)').matches;
    const rows = mobile ? [0, 6, half, half + 6, buttons.length] : [0, half, buttons.length];
    const row = rows.findIndex(start => start > slot) - 1;
    const targetRow = row + (down ? 1 : -1);
    if (targetRow < 0 || targetRow >= rows.length - 1) return;
    buttons[Math.min(rows[targetRow] + slot - rows[row], rows[targetRow + 1] - 1)].focus();
  } else buttons[next].focus();
}

export default function WinterOracle({ onBookSelect }: { onBookSelect: (index: number) => void }) {
  const [hand, setHand] = useState(() => createChronicleState().hand);
  const [selected, setSelected] = useState<number | null>(null);
  const [shuffles, setShuffles] = useState(0);
  const stage = useRef<HTMLElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const firstCard = useRef<HTMLButtonElement>(null);
  const card = selected === null ? null : chronocards[selected];
  const bookIndex = winterBooks.findIndex(book => book.fortune.card === card?.id);
  const book = winterBooks[bookIndex];

  useEffect(() => {
    if (location.hash === '#prediction') stage.current?.scrollIntoView();
  }, []);

  useEffect(() => {
    if (selected === null) return;
    result.current?.focus({ preventScroll: true });
    const tent = stage.current;
    if (tent) tent.scrollIntoView({ block: tent.offsetHeight > window.innerHeight ? 'start' : 'nearest' });
  }, [selected]);

  function restart() {
    setHand(createChronicleState().hand);
    setSelected(null);
    setShuffles(0);
    requestAnimationFrame(() => {
      firstCard.current?.focus({ preventScroll: true });
      stage.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  return <section id="prediction" ref={stage} aria-labelledby="prediction-title"
    className={card ? 'winter-oracle winter-oracle--read' : 'winter-oracle'}>
    <img loading="lazy" className="winter-oracle__tent" src="/chronocards/tent.webp" width="1920" height="1080"
      decoding="async" alt="" />
    <Garland />
    <div className="winter-oracle__portrait">
      <div className="winter-oracle__seer">
        <img loading="lazy" src={card ? '/chronocards/seer-read.webp' : '/chronocards/seer-welcome.webp'}
          width="512" height="1024" alt="Гадалка со снежинками в синих косах держит хронокарты" />
        <Snowflake className="winter-pin" aria-hidden="true" />
        <Snowflake className="winter-pin" aria-hidden="true" />
        <Snowflake className="winter-pin" aria-hidden="true" />
      </div>
    </div>
    <header className="winter-oracle__intro">
      <p>Шатёр Гадалки</p>
      <h2 id="prediction-title">Предсказание на 2027 год</h2>
      {!card && <p>«Загадай желание и вытяни одну хронокарту. К ней я подберу тебе книгу на каникулы».</p>}
    </header>
    {!card ? <div className="winter-oracle__choice">
      <div role="group" className="winter-oracle__deck" aria-label="Выберите одну из 22 хронокарт" key={shuffles}>
        {[0, half].map(start => <div key={start} className="winter-oracle__fan">
          {hand.slice(start, start + half).map((number, i) => {
            const slot = start + i;
            const offset = i - (half - 1) / 2;
            return <button key={number} type="button" ref={slot === 0 ? firstCard : undefined}
              className="winter-oracle__back" aria-label={`Вытянуть хронокарту ${slot + 1} из ${hand.length}`}
              style={{ '--angle': `${offset * 2.2}deg`, '--drop': `${offset ** 2 * .85}%`,
                '--delay': `${Math.abs(offset) * 32}ms` } as CSSProperties}
              onKeyDown={event => moveFocus(event, slot)} onClick={() => setSelected(number)}>
              <img loading="lazy" src={cardBack} alt="" width="620" height="930" />
            </button>;
          })}
        </div>)}
      </div>
      <div className="winter-oracle__actions">
        <button type="button" onClick={() => { setHand(shuffleRemaining(hand, [])); setShuffles(n => n + 1); }}>
          <Shuffle size={17} aria-hidden="true" /> Перетасовать
        </button>
        <span role="status">{shuffles > 0 && <span key={shuffles} className="sr-only">Колода перетасована. </span>}
          {hand.length} хронокарты</span>
      </div>
    </div> : <div className="winter-oracle__result">
      <div className="winter-oracle__reading">
        <div className="winter-oracle__turn">
          <img src={card.image} alt={`Хронокарта «${card.title}»`} width="620" height="930" />
          <img src={cardBack} alt="" width="620" height="930" />
        </div>
        <div className="winter-oracle__words">
          <h3 tabIndex={-1} ref={result}>{card.title}</h3>
          <p>{book.fortune.prediction}</p>
          <h4>Напутствие Гадалки</h4>
          <p>{book.fortune.advice}</p>
        </div>
      </div>
      <a className="winter-oracle__book" href="#books" onClick={() => onBookSelect(bookIndex)}>
        <BookOpen aria-hidden="true" />
        <span><small>Книга на каникулы</small><strong>{book.title}</strong>{book.author}</span>
        <span>На полку <ArrowDown size={17} aria-hidden="true" /></span>
      </a>
      <div className="winter-oracle__actions">
        <button type="button" onClick={restart}><RotateCcw size={16} aria-hidden="true" /> Погадать заново</button>
      </div>
    </div>}
  </section>;
}
