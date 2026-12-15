import { ArrowLeft, ArrowUpRight, Camera, Coffee, Dice5, FlaskConical, Gamepad2, Images, Mail, MapPin, Mic, Sparkles, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import './NewYearPage.css';
import { useNearViewport } from './DeferredContent';
import { ResponsiveArtwork } from './ResponsiveArtwork';
import MemoryTree, { type TreeInvite } from './MemoryTree';
import WinterOracle from './WinterOracle';
import WinterShelf from './WinterShelf';
import FestivalNav, { registrationUrl } from './FestivalNav';
import FestivalDuck from './FestivalDuck';

const address = 'Индустриальный проспект, 35, корп. 1';
const program = [
  { icon: Gamepad2, title: 'Официальный релиз «КрасноЦарство.exe»', text: 'Узнаем, как создавалась первая часть визуальной новеллы. Одними из первых увидим новую рисовку и познакомимся с обновлённой историей мира.' },
  { icon: Mic, title: 'Лекция об играх, искусстве и памяти', text: 'Анна Столбова, искусствовед и учитель мировой художественной культуры школы № 323, расскажет, как игры и мнемотехники помогают детям запоминать новое на занятиях по искусству.' },
  { icon: Mail, title: 'Новогодние мастер-классы', text: 'Сделаем игрушку на ёлку и напишем письмо себе в будущее. Его можно запечатать сургучом, чтобы до письма не добралось Заклятие Забвения.' },
  { icon: Dice5, title: 'Настольные игры', text: 'Отправимся в приключение за игровым столом в Dungeons & Dragons. В мастерской придумаем правила и соберём прототип собственной настольной игры.' },
  { icon: FlaskConical, title: 'Слобода алхимиков', text: 'Смешаем разные вещества и понаблюдаем, что произойдёт.' },
  { icon: Sparkles, title: 'Книжный оракул', text: 'Вытянем Хронокарту и узнаем, что может ждать нас в 2027 году.' },
  { icon: Images, title: 'Выставочные зоны', text: 'Познакомимся с новогодними традициями Петербурга и узнаем, в какие игры играли на заснеженных улицах Красногвардейского района.' },
  { icon: Camera, title: 'Фотозона и подарки', text: 'Сфотографируемся у сверкающей стены с Искином, саркастическим искусственным интеллектом КрасноЦарства. Разыграем ароматическую свечу из лимитированной коллекции и другие подарки.' },
];

export default function NewYearPage() {
  const letter = useNearViewport();
  const [bookIndex, chooseBook] = useState(0);
  const [invite, setInvite] = useState<TreeInvite>('countdown');
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id === 'program' || id === 'duck' || id === 'letter') document.getElementById(id)?.scrollIntoView();
  }, []);
  return <main className="new-year">
    <FestivalNav invite={invite} setInvite={setInvite} />
    <header className="new-year__hall">
      <ResponsiveArtwork mobile="/winter/festival-hall-small.webp" desktop="/winter/festival-hall.webp"
        breakpoint={720} className="new-year__scene" {...{fetchpriority: "high"}}
        alt="Искин протягивает письмо с сургучной печатью. Рядом с настольной игрой спряталась маленькая утка." />
      <div className="new-year__invitation">
        <p className="festival-kind">Семейный фестиваль</p>
        <h1>Новый год <span>в КрасноЦарстве</span></h1>
        <p className="festival-hours"><time dateTime="2026-12-26">26 декабря 2026</time> <b>13:00–18:00</b></p>
        <a className="new-year__address" href={'https://yandex.ru/maps/?text=' + encodeURIComponent('Санкт-Петербург, '+address)}
          target="_blank" rel="noopener noreferrer">
          <MapPin size={22} aria-hidden="true" />
          <span>Библиотека «Ржевская»<small>Санкт-Петербург, {address} <ArrowUpRight size={16} aria-hidden="true" /></small></span>
        </a>
        <a className="festival-register" href={registrationUrl} target="_blank" rel="noopener noreferrer">
          <Ticket size={20} aria-hidden="true" /> Зарегистрироваться <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
    </header>
    <section className="new-year__program" id="program" aria-labelledby="program-title">
      <header className="program-heading">
        <h2 id="program-title">Программа фестиваля</h2>
        <p>Оставим декабрьские хлопоты за дверью «Ржевской». Впереди зимний день, когда можно вдоволь посмеяться, загадать желание и просто побыть вместе.</p>
      </header>
      <ul>{program.map(({ icon: Icon, title, text }) => <li key={title}>
        <Icon className="new-year__icon" size={30} strokeWidth={1.5} aria-hidden="true" />
        <h3>{title}</h3><p>{text}</p>
      </li>)}</ul>
      <div className="program-foot">
        <Coffee size={25} aria-hidden="true" />
        <p>В кафе можно согреться горячим чаем, взять с собой буклет о проекте и оставить предложение в ящике для идей.</p>
        <p>Подробные анонсы отдельных событий появятся здесь чуть позже.</p>
      </div>
    </section>
    <FestivalDuck />
    <MemoryTree invite={invite} setInvite={setInvite} />
    <WinterOracle onBookSelect={chooseBook} />
    <WinterShelf index={bookIndex} choose={chooseBook} />
    <footer ref={letter.ref} data-near={letter.ready} id="letter" className="new-year__closing">
      <details className="winter-mail">
        <summary>
          <span className="winter-flap" aria-hidden="true" />
          <span className="winter-pocket" aria-hidden="true" />
          <span className="winter-seal" aria-hidden="true">И</span>
          <span className="winter-mail__label">
            <span className="winter-mail__open">Открыть письмо Искина</span>
            <span className="winter-mail__close">Сложить письмо</span>
          </span>
        </summary>
        <div className="winter-letter">
          <h2>С наступающим Новым годом!</h2>
          <p>Пусть в новом году вам почаще звонят те, по кому вы скучаете. И пусть разговор длится так долго, что чай придётся заварить ещё раз.</p>
          <div className="winter-signature">Ваш Искин</div>
        </div>
      </details>
      <a className="winter-home" href="/"><ArrowLeft size={17} aria-hidden="true" /> На главную КрасноЦарства</a>
    </footer>
  </main>;
}
