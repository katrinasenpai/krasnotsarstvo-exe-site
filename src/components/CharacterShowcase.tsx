import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { charactersData } from '../data/characters';
import { ResponsiveArtwork } from './ResponsiveArtwork';
import library from '../assets/backgrounds/bg1.webp';
import libraryMobile from '../assets/backgrounds/bg1-mobile.webp';
import './CharacterShowcase.css';

const cast = [
  { id: 'traveler', label: 'Вы', caption: 'Герой' },
  { id: 'iskin', label: 'Искин', caption: 'Искусственный интеллект' },
  { id: 'archmage', label: 'Архимаг', caption: 'Хранитель тайн' },
  { id: 'apprentice', label: 'Подмастерье', caption: 'Первый союзник' },
  { id: 'albino-elves', label: 'Эльфы-альбиносы', caption: 'Хранители артефактов' },
  { id: 'seer', label: 'Гадалка', caption: 'Хранительница хронокарт' },
  { id: 'antagonist', label: 'Тёмный маг', caption: 'Главный антагонист' },
].map(entry => ({ ...charactersData.find(character => character.id === entry.id)!, ...entry }));

export function CharacterShowcase() {
  const [selected, setSelected] = useState(0);
  const [appearances, setAppearances] = useState<Record<string, number>>({});
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const character = cast[selected];
  const appearance = appearances[character.id] ?? 0;
  const portrait = character.variants?.[appearance];
  const isTraveler = character.id === 'traveler';
  const isHeroine = isTraveler && (appearance === 0 || appearance === 2);
  const name = isHeroine ? 'Путница между мирами' : character.name;
  const role = isHeroine ? 'Читательница из Петербурга' : character.role;

  const moveFocus = (index: number) => {
    setSelected(index);
    tabs.current[index]?.focus();
  };

  return <div className="cast-showcase">
    <div className="cast-tabs" role="tablist" aria-label="Главные герои">
      {cast.map((entry, index) => <button
        key={entry.id}
        ref={element => { tabs.current[index] = element; }}
        type="button"
        role="tab"
        id={`cast-tab-${entry.id}`}
        aria-selected={selected === index}
        aria-controls="cast-story"
        tabIndex={selected === index ? 0 : -1}
        onClick={() => setSelected(index)}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          moveFocus(event.key === 'Home' ? 0 : event.key === 'End' ? cast.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + cast.length) % cast.length);
        }}
      ><span><strong>{entry.label}</strong><small>{entry.caption}</small></span></button>)}
    </div>

    <div id="cast-story" className="cast-story" role="tabpanel" aria-labelledby={`cast-tab-${character.id}`} tabIndex={0}>
      <div className="cast-portrait" data-character={character.id}>
        <ResponsiveArtwork pictureClass="cast-portrait__backdrop" mobile={libraryMobile} desktop={library} alt="" decoding="async" />
        <span className="cast-portrait__orbit" aria-hidden="true" />
        <img key={`${character.id}-${appearance}`} className="cast-portrait__figure" src={portrait?.src || character.image} alt={portrait?.label || character.imageAlt || character.name} decoding="async" />
        {character.variants && <div className="cast-appearances">
          <p>{isTraveler ? 'Выберите свой облик' : 'Выберите портрет'}</p>
          <div role="group" aria-label={isTraveler ? 'Облик главного героя' : 'Портреты эльфов-альбиносов'}>
            {character.variants.map((variant, index) => <button
              key={variant.src}
              type="button"
              aria-label={variant.label}
              aria-pressed={appearance === index}
              onClick={() => setAppearances(current => ({ ...current, [character.id]: index }))}
            >
              <img loading="lazy" src={variant.src} alt="" />
              <span aria-hidden="true">0{index + 1}</span>
            </button>)}
          </div>
        </div>}
      </div>
      <div className="cast-copy" key={character.id}>
        <p className="cast-copy__eyebrow">{character.status}</p>
        <h3>{name}</h3>
        <p className="cast-copy__role">{role}</p>
        <div className="cast-copy__rule" aria-hidden="true" />
        <p className="cast-copy__description">{character.description}</p>
        {character.facts && <dl className="cast-facts">{character.facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
      </div>
    </div>
    <div className="cast-epilogue"><p>А за порогом библиотеки вас ждёт целый мир со своими жителями и историями.</p><a href="#map">Отправиться по карте<ArrowUpRight size={18} /></a></div>
  </div>;
}
