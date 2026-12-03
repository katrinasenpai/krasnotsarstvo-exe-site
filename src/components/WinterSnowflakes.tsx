import { useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

const snowflakes = [
  { place: 'на верхней ветке', x: 50, y: 36, turn: '-9deg',
    note: 'Пусть книга, которую вы откроете наугад, окажется той самой, о которой захочется рассказать другу.' },
  { place: 'слева', x: 34, y: 60, turn: '7deg',
    note: 'Желаю вам однажды проснуться от тишины, выглянуть в окно и увидеть, что за ночь весь двор стал белым.' },
  { place: 'справа', x: 68, y: 71, turn: '-5deg',
    note: 'Пусть на кухне всегда найдётся вторая чашка для того, кто заглянет с мороза.' },
];

export default function WinterSnowflakes() {
  const [selected, setSelected] = useState<number | null>(null);
  const note = useRef<HTMLDivElement>(null);

  function unfold(index: number) {
    setSelected(index);
    if (window.matchMedia('(max-width:700px)').matches) {
      requestAnimationFrame(() => note.current?.scrollIntoView({block:'nearest', behavior:'instant'}));
    }
  }

  return <>
    <div className="tree-window" role="group" aria-label="Три бумажные снежинки на ёлке">
      <img src="/winter/spruce-before-opening-420.webp"
        srcSet="/winter/spruce-before-opening-420.webp 420w, /winter/spruce-before-opening-820.webp 820w"
        sizes="(max-width:700px) min(86vw, 370px), min(39vw, 410px)" width={820} height={1025}
        loading="lazy" decoding="async" alt="Целая зелёная ель у арочных окон библиотеки. За стеклом заснеженный Петербург." />
      {snowflakes.map((flake,i) => <button key={flake.place} type="button" className="tree-paper-flake"
        style={{left:flake.x+'%', top:flake.y+'%'}} aria-pressed={selected===i}
        aria-label={'Раскрыть снежинку '+flake.place} aria-controls="tree-winter-note" onClick={() => unfold(i)}>
        <Snowflake strokeWidth={1.8} style={{rotate:flake.turn}} aria-hidden="true" />
      </button>)}
    </div>
    <div className="tree-winter-note" id="tree-winter-note" ref={note}
      role="status" aria-live="polite" aria-atomic="true">
      <Snowflake size={22} aria-hidden="true" />
      <p key={selected}>{selected === null ? 'В ветках спрятаны три бумажные снежинки. Коснитесь любой, чтобы развернуть пожелание.' : snowflakes[selected].note}</p>
    </div>
  </>;
}
