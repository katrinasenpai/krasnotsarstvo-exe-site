import { ArrowLeft, ArrowUpRight, MapPin } from 'lucide-react';
import './NewYearPage.css';
import MemoryTree from './MemoryTree';
import WinterShelf from './WinterShelf';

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
    <p className="new-year__notice">Программу новогодней встречи мы опубликуем здесь чуть позже.</p>
    <MemoryTree />
    <WinterShelf />
    <footer className="new-year__closing">
      <div className="winter-letter">
        <h2>С наступающим Новым годом!</h2>
        <p>Пусть в новом году вам почаще звонят те, по кому вы скучаете. И пусть разговор длится так долго, что чай придётся заварить ещё раз.</p>
        <div className="winter-signature"><span className="winter-seal" aria-hidden="true">И</span><span>Ваш Искин</span></div>
      </div>
      <a className="winter-home" href="/"><ArrowLeft size={17} aria-hidden="true" /> На главную КрасноЦарства</a>
    </footer>
  </main>;
}
