import { ArrowLeft, ArrowUpRight, BookOpen, Camera, Mail, MapPin, Snowflake, Star } from 'lucide-react';
import './NewYearPage.css';
import MemoryTree from './MemoryTree';
import WinterShelf from './WinterShelf';

const program = [
  { icon: BookOpen, title: 'Презентация игры', text: 'Познакомьтесь с «КрасноЦарством.exe», фэнтезийной визуальной новеллой о Красногвардейском районе Петербурга.' },
  { icon: Camera, title: 'Фотозона с Искином', text: 'Сделайте снимок на память рядом с проводником по КрасноЦарству.' },
  { icon: Mail, title: 'Письмо в будущее', text: 'Напишите письмо себе в будущее. Его можно запечатать сургучом, чтобы до него не добралось Заклятие Забвения.' },
  { icon: Star, title: 'Новогодняя игрушка', text: 'На мастер-классе вы своими руками сделаете украшение для ёлки.' },
];

const address = 'Индустриальный проспект, 35, корп. 1';

export default function NewYearPage() {
  return <main className="new-year">
    <header className="new-year__hall">
      <picture>
        <source media="(max-width: 720px)" srcSet="/winter/hall-small.webp" />
        <img className="new-year__scene" src="/winter/hall.webp" alt="" />
      </picture>
      <a className="new-year__back" href="/" aria-label="На сайт новеллы"><ArrowLeft size={20} aria-hidden="true" /><span>На сайт новеллы</span></a>
      <img className="new-year__host" src="/winter/iskin.webp" width="768" height="1152"
        alt="Искин в новогодней шапке держит письмо с сургучной печатью" />
      <div className="new-year__invitation">
        <h1>Новый год <span>в КрасноЦарстве</span></h1>
        <time dateTime="2026-12-26T13:00:00+03:00">26 декабря 2026 <b>13:00</b></time>
        <a className="new-year__address" href={'https://yandex.ru/maps/?text=' + encodeURIComponent('Санкт-Петербург, '+address)}
          target="_blank" rel="noopener noreferrer">
          <MapPin size={22} aria-hidden="true" />
          <span>Библиотека «Ржевская»<small>Санкт-Петербург, {address} <ArrowUpRight size={16} aria-hidden="true" /></small></span>
        </a>
      </div>
    </header>
    <section className="new-year__program" aria-labelledby="program-title">
      <h2 id="program-title"><Snowflake aria-hidden="true" /> Программа встречи <Snowflake aria-hidden="true" /></h2>
      <ul>
        {program.map(({icon: Icon, title, text}) => <li key={title}>
          <Icon className="new-year__icon" size={32} strokeWidth={1.45} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{text}</p>
        </li>)}
      </ul>
    </section>
    <MemoryTree />
    <WinterShelf />
  </main>;
}
