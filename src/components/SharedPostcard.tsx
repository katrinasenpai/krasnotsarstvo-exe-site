import { useState,useEffect } from 'react';
import { Download,Share } from 'lucide-react';
import { treePostcard,defaultGreeting } from '../utils/winterPostcard';
import { branches } from './OrnamentFields';

const greetingLimit = 120;
const greetingKey = 'krasnotsarstvo.tree.2026.greeting';
const greetings = [
  defaultGreeting,
  'Пусть в новом году за вашим столом чаще собираются те, по кому вы скучали.',
  'С Новым годом! Желаю тебе смелости начать ту самую историю, о которой ты давно мечтаешь.',
  'Пусть в новом году найдётся время для долгих прогулок, хороших книг и чая вдвоём.',
  'Шлю тебе новогодний привет с берегов Охты. До встречи в новом году!',
  'Пусть самые тёплые мгновения будут сильнее Заклятия Забвения.\nС Новым годом!',
];

function GreetingEditor({ value, change }: {value: string; change: (text: string) => void}) {
  const [open, setOpen] = useState(false);
  return <details className="tree-greeting" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Изменить поздравление</summary>
    {open && <>
      <label htmlFor="tree-greeting">Ваше поздравление</label>
      <textarea id="tree-greeting" className="ym-disable-keys" rows={3} maxLength={greetingLimit}
        value={value} placeholder={defaultGreeting} autoComplete="off"
        onChange={event => change(event.target.value)} />
      <small>{value.length}/{greetingLimit}</small>
      <details className="tree-phrases">
        <summary>Выбрать готовое поздравление</summary>
        {greetings.map(text => <button key={text} type="button" onClick={event => {
          if (value.trim() && !greetings.includes(value) && !window.confirm('Заменить ваше поздравление?')) return;
          change(text);
          const picker = event.currentTarget.closest('details')!;
          picker.open = false;
          picker.querySelector('summary')?.focus();
        }}>{text}</button>)}
      </details>
    </>}
  </details>;
}
function ShareTree({ file, url, greeting }: {file: File; url: string; greeting: string}) {
  const [fallback, setFallback] = useState(false);
  async function share() {
    const data = { files: [file] };
    try {
      // Use the prepared PNG immediately, while the tap still counts as user activation.
      if (navigator.share && navigator.canShare?.(data)) {
        await navigator.share(data);
        setFallback(false);
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }
    setFallback(true);
  }
  return <>
    <button type="button" className="tree-action" onClick={share}>
      <Share size={18} aria-hidden="true" />Поделиться открыткой
    </button>
    {fallback && <div className="tree-share-help">
      <p role="status">Не удалось открыть меню отправки. На телефоне нажмите и удерживайте открытку и выберите «Поделиться», если такой пункт есть. Или скачайте PNG.</p>
      <img src={url} alt={'Новогодняя ёлка. ' + greeting} />
      <button type="button" className="tree-link" onClick={() => setFallback(false)}>Скрыть открытку</button>
    </div>}
  </>;
}

function Postcard({ scenes, greeting }: {scenes:string; greeting:string}) {
  const [card, setCard] = useState<{url: string; file: File} | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) return;
    setCard(null);
    let active = true;
    let objectUrl = '';
    const render = () => treePostcard(scenes.split(',').map((scene,i) => ({scene,x:branches[i][0],y:branches[i][1]})),greeting);
    const timer = window.setTimeout(() => render().then(blob => {
      if (!active) return;
      const file = new File([blob], 'Ёлка-КрасноЦарства.png', {type: 'image/png'});
      objectUrl = URL.createObjectURL(file);
      setCard({url: objectUrl, file});
    }).catch(() => { if (active) setFailed(true); }), 300);
    return () => {
      window.clearTimeout(timer);
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [scenes, greeting, failed]);
  if (failed) return <div role="status">Не удалось собрать открытку.
    <button type="button" className="tree-link" onClick={() => setFailed(false)}>Попробовать ещё раз</button>
  </div>;
  if (!card) return <p role="status">Готовим открытку…</p>;
  const {url, file} = card;
  return <>
    <ShareTree file={file} url={url} greeting={greeting} />
    <a className="tree-action" href={url} download={file.name}>
      <Download size={18} aria-hidden="true" />Скачать открытку с ёлкой
    </a>
  </>;
}


export default function SharedPostcard({scenes}: {scenes:string}) {
  const [open,setOpen] = useState(false);
  const [message, setMessage] = useState(() => {
    try { return localStorage.getItem(greetingKey)?.slice(0,greetingLimit) ?? ''; }
    catch { return ''; }
  });
  const greeting = message.trim() || defaultGreeting;
  return <details className="tree-download" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="tree-link">Открытка с этими шарами</summary>
    {open && <>
      <GreetingEditor value={message} change={text => {
        setMessage(text);
        try { localStorage.setItem(greetingKey,text); } catch { /* The current card is still available. */ }
      }} />
      <Postcard key={scenes+':'+greeting} scenes={scenes} greeting={greeting} />
    </>}
  </details>;
}
