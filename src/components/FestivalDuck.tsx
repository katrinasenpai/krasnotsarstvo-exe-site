import { ChefHat, Compass, Feather, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNearViewport } from './DeferredContent';
import './FestivalDuck.css';

const books = [
  { title: 'Атлас Охты', icon: Compass },
  { title: 'Легенды КрасноЦарства', icon: Feather },
  { title: 'Поваренная книга', icon: ChefHat },
];

export default function FestivalDuck() {
  const art = useNearViewport();
  const [hiding, setHiding] = useState(() => Math.floor(Math.random() * books.length));
  const [checked, setChecked] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const found = checked.includes(hiding);
  function again() {
    setHiding(current => (current + 1 + Math.floor(Math.random() * (books.length - 1))) % books.length);
    setChecked([]);
    setHint(false);
  }
  const message = found ? 'Кря! Вы нашли утку!' : hint ? `Кажется, клюв выглядывает из-за книги «${books[hiding].title}».`
    : checked.length ? 'Здесь пусто. Загляните за другую книгу!' : 'Одна утка уже прячется на нашей полке. Загляните за книгу!';
  return <section ref={art.ref} data-near={art.ready} id="duck" className="festival-duck" aria-labelledby="duck-title">
    <div className="festival-duck__copy">
      <p className="festival-kind">Квест с 23 декабря</p>
      <h2 id="duck-title">Найди утку</h2>
      <p>Мы спрячем 100 маленьких уток по всей библиотеке «Ржевская». Приходите с 23 декабря и попробуйте отыскать одну из них!</p>
      <div className="festival-duck__play">
        <p role="status" aria-live="polite" aria-atomic="true">{message}</p>
        {found ? <button type="button" onClick={again}><RotateCcw size={15} aria-hidden="true" /> Спрятать ещё раз</button>
          : <button type="button" aria-pressed={hint} onClick={() => setHint(!hint)}>Подсказка</button>}
      </div>
    </div>
    <div className="duck-shelf" role="group" aria-label="За какой книгой спряталась утка?">
      {books.map(({ title, icon: Icon }, index) => {
        const visited = checked.includes(index);
        return <button type="button" key={title} className={'duck-book' + (visited ? ' duck-book--checked' : '')}
          aria-label={`Заглянуть за книгу «${title}»`} aria-disabled={visited || found}
          onClick={() => { if (!found && !visited) { setChecked(previous => [...previous, index]); setHint(false); } }}>
          {hiding === index && <span aria-hidden="true" className={'duck-sprite' + (found ? ' duck-sprite--found' : hint ? ' duck-sprite--hint' : '')} />}
          <span className="duck-book__cover" aria-hidden="true"><Icon /><span>
            {title === 'Легенды КрасноЦарства' ? <>Легенды Красно<wbr />Царства</> : title}
          </span></span>
        </button>;
      })}
    </div>
  </section>;
}
