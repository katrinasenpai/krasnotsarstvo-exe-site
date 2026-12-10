import { ArrowLeft, ArrowUpRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import './NewYearPage.css';
import MemoryTree from './MemoryTree';
import WinterOracle from './WinterOracle';
import WinterShelf from './WinterShelf';

const address = 'Индустриальный проспект, 35, корп. 1';

export default function NewYearPage() {
  const [bookIndex, chooseBook] = useState(0);
  return <main className="new-year">
    <header className="new-year__hall">
      <picture>
        <source media="(max-width: 720px)" srcSet="/winter/festival-hall-small.webp" />
        <img className="new-year__scene" src="/winter/festival-hall.webp" fetchPriority="high"
          alt="Искин протягивает письмо с сургучной печатью. Рядом с настольной игрой спряталась маленькая утка." />
      </picture>
      <a className="new-year__back" href="/" aria-label="На сайт новеллы"><ArrowLeft size={20} aria-hidden="true" /><span>На сайт новеллы</span></a>
      <div className="new-year__invitation">
        <p className="festival-kind">Семейный фестиваль</p>
        <h1>Новый год <span>в КрасноЦарстве</span></h1>
        <time dateTime="2026-12-26T13:00:00+03:00">26 декабря 2026 <b>13:00</b></time>
        <a className="new-year__address" href={'https://yandex.ru/maps/?text=' + encodeURIComponent('Санкт-Петербург, '+address)}
          target="_blank" rel="noopener noreferrer">
          <MapPin size={22} aria-hidden="true" />
          <span>Библиотека «Ржевская»<small>Санкт-Петербург, {address} <ArrowUpRight size={16} aria-hidden="true" /></small></span>
        </a>
      </div>
    </header>
    <section className="festival-invite" aria-labelledby="festival-invite-title">
      <div className="festival-invite__story">
        <h2 id="festival-invite-title">Открываем портал в новогоднее КрасноЦарство</h2>
        <p>26 декабря библиотека «Ржевская» приглашает на семейный фестиваль по мотивам визуальной новеллы «КрасноЦарство.exe».</p>
        <p>В библиотеке можно будет сделать ёлочную игрушку, написать письмо себе в будущее и запечатать его сургучом, а на воркшопе попробовать придумать свою настольную игру.</p>
        <p>Загляните в «Слободу алхимиков» на опыты, оставьте желание в портале и сфотографируйтесь с Искином, виртуальным проводником из нашей игры. Для всей семьи готовим игры и задания, а ещё проведём розыгрыш.</p>
        <p className="festival-invite__update">Скоро здесь появятся подробная программа и ссылка на регистрацию в Timepad.</p>
      </div>
      <aside className="festival-quest" aria-labelledby="festival-quest-title">
        <img src="/winter/festival-duck.webp" width="446" height="231" loading="lazy" alt="" />
        <div>
          <p className="festival-quest__date">С 23 декабря</p>
          <h3 id="festival-quest-title">Квест «Найди утку»</h3>
          <p>Праздник начнётся чуть раньше. Для квеста мы приготовили сто маленьких уток. Подробности появятся на этой странице.</p>
        </div>
      </aside>
    </section>
    <MemoryTree />
    <WinterOracle onBookSelect={chooseBook} />
    <WinterShelf index={bookIndex} choose={chooseBook} />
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
