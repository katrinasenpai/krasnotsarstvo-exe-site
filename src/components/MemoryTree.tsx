import { useEffect, useRef, useState } from 'react';
import { Download, Plus, Share } from 'lucide-react';
import { ballWidthPercent, defaultGreeting, paintGreeting, treePostcard, winterPostcard } from '../utils/winterPostcard';
import { branches, collectionFor, collections, limit, OrnamentFields, type Ornament } from './OrnamentFields';
import SharedTree from './SharedTree';
import './MemoryTree.css';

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

function GreetingPreview({ text }: {text: string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let active = true;
    const draw = () => {
      if (!active) return;
      ctx.clearRect(0, 0, 1080, 270);
      paintGreeting(ctx, text);
    };
    draw();
    if (!document.fonts.check('76px Kereru', text)) document.fonts.load('76px Kereru', text).then(draw, draw);
    return () => { active = false; };
  }, [text]);
  return <canvas className="tree-caption" ref={ref} width={1080} height={270} role="img" aria-label={text} />;
}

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
const keyFor = (slot: number) => 'krasnotsarstvo.tree.2026.' + slot;


function readBranch(slot: number): Ornament | null {
  try {
    const item = JSON.parse(localStorage.getItem(keyFor(slot)) || 'null');
    if (typeof item?.memory === 'string' && item.memory.trim() && item.memory.length <= limit
        && collectionFor(item.scene)) return item;
  } catch { /* Empty tree when storage is unavailable. */ }
  return null;
}

type PostcardProps =
  | { ornament: Ornament; balls?: never; greeting?: never }
  | { balls: (Ornament | null)[]; ornament?: never; greeting: string };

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

function Postcard({ ornament, balls, greeting }: PostcardProps) {
  const [card, setCard] = useState<{url: string; file: File} | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) return;
    setCard(null);
    let active = true;
    let objectUrl = '';
    const render = () => ornament ? winterPostcard(ornament.scene, ornament.memory)
      : treePostcard(balls.flatMap((ball, i) => ball ? [{
          scene: ball.scene, x: branches[i][0], y: branches[i][1],
        }] : []), greeting);
    const timer = window.setTimeout(() => render().then(blob => {
      if (!active) return;
      const file = new File([blob], ornament ? 'КрасноЦарство-2026.png' : 'Ёлка-КрасноЦарства.png', {type: 'image/png'});
      objectUrl = URL.createObjectURL(file);
      setCard({url: objectUrl, file});
    }).catch(() => { if (active) setFailed(true); }), balls ? 350 : 0);
    return () => {
      window.clearTimeout(timer);
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ornament, balls, greeting, failed]);
  if (failed) return <div role="status">Не удалось собрать открытку.
    <button type="button" className="tree-link" onClick={() => setFailed(false)}>Попробовать ещё раз</button>
  </div>;
  if (!card) return <p role="status">Готовим открытку…</p>;
  const {url, file} = card;
  return <>
    {ornament && <img className="tree-card ym-hide-content" src={url} alt={'С Новым годом! ' + ornament.memory} />}
    {balls && <ShareTree file={file} url={url} greeting={greeting} />}
    <a className="tree-action" href={url} download={file.name}>
      <Download size={18} aria-hidden="true" />{ornament ? 'Скачать открытку с шаром' : 'Скачать открытку с ёлкой'}
    </a>
  </>;
}

export default function MemoryTree() {
  const [shared, setShared] = useState(import.meta.env.DEV);
  const [message, setMessage] = useState(() => {
    try { return localStorage.getItem(greetingKey)?.slice(0, greetingLimit) ?? ''; }
    catch { return ''; }
  });
  const greeting = message.trim() || defaultGreeting;
  const [balls, setBalls] = useState(() => branches.map((_, i) => typeof window === 'undefined' ? null : readBranch(i)));
  const [selected, setSelected] = useState(0);
  const [draft, setDraft] = useState<Ornament | null>(null);
  const [edit, setEdit] = useState<Ornament | null>(null);
  const [warning, setWarning] = useState('');
  const tree = useRef<HTMLDivElement>(null);
  const current = balls[selected];
  const used = new Set(balls.map(ball => ball?.scene));
  const [preferred, setPreferred] = useState(() => collectionFor(current?.scene ?? '') ?? collections[0]);
  const suggest = (group: typeof preferred) => group.scenes.find(scene => !used.has(scene.id)) ?? group.scenes[0];
  const next = [preferred, ...collections].find(group => group.scenes.some(scene => !used.has(scene.id))) ?? preferred;
  const entry = edit ?? draft ?? {scene:suggest(next).id,memory:''};
  const collection = collectionFor(entry.scene) ?? preferred;
  const change = edit ? setEdit : setDraft;
  const empty = balls.indexOf(null);

  useEffect(() => {
    if (window.location.hash === '#tree') document.getElementById('tree')?.scrollIntoView();
    const refresh = (event: StorageEvent) => {
      if (event.key === greetingKey || event.key === null) {
        setMessage(event.newValue?.slice(0, greetingLimit) ?? '');
        if (event.key) return;
      }
      setBalls(previous => previous.map((ball, i) =>
        event.key === null || event.key === keyFor(i) ? readBranch(i) : ball));
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function selectSlot(slot: number) {
    if (slot === selected) return;
    if (edit && edit !== current && !window.confirm('Перейти к другой ветке без сохранения изменений?')) return;
    setEdit(null);
    setSelected(slot);
  }

  function save(ball: Ornament | null) {
    try {
      if (ball) localStorage.setItem(keyFor(selected), JSON.stringify(ball));
      else localStorage.removeItem(keyFor(selected));
      setWarning('');
    } catch {
      setWarning(ball ? 'Браузер не сохранил шар. Скачайте открытку до закрытия страницы.'
        : 'Браузер не сохранил изменение. После перезагрузки шар может появиться снова.');
    }
    setBalls(balls.map((item, i) => i === selected ? ball : item));
    if (ball) setPreferred(collection);
    if (ball && !edit) setDraft(null);
    setEdit(null);
    tree.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true});
    if (window.matchMedia('(max-width: 760px)').matches) tree.current?.scrollIntoView({block:'start'});
  }

  return <section className="memory-tree ym-hide-content" id="tree" aria-labelledby="tree-title">
    <h2 id="tree-title">Украсьте ёлку КрасноЦарства</h2>
    {import.meta.env.DEV && <div className="tree-worlds tree-modes" role="group" aria-label="Выберите ёлку">
      <button type="button" aria-pressed={shared} onClick={() => setShared(true)}>Общая ёлка</button>
      <button type="button" aria-pressed={!shared} onClick={() => setShared(false)}>Личная ёлка</button>
    </div>}
    <p className="tree-intro">{shared
      ? 'Повесьте свой шар и почитайте воспоминания других гостей.'
      : 'Украсьте ёлку для открытки. Эти воспоминания видны только вам.'}</p>
    {import.meta.env.DEV && <SharedTree active={shared} />}
    {!shared && <div className="tree-layout">
      <div>
        <div className="tree-scene" ref={tree} role="group" aria-label="Ветки ёлки">
          <img className="tree-art" src="/winter/tree.webp" width="900" height="1125" loading="lazy" alt="Ёлка в огнях в библиотеке КрасноЦарства" />
          {balls.some(Boolean) && <GreetingPreview text={greeting} />}
          {branches.map(([x,y],i) => {
            const ball = balls[i];
            return <button type="button" className="tree-branch" key={i}
              style={{left:x+'%',top:y+'%',width:ballWidthPercent+'%'}} aria-pressed={selected===i}
              aria-label={ball ? `Открыть шар ${i+1}` : `Выбрать ветку ${i+1}`}
              onClick={()=>selectSlot(i)}>
              {ball ? <img src={`/winter/ball-${ball.scene}-small.webp`} alt="" /> : <Plus aria-hidden="true" />}
            </button>;
          })}
        </div>
        <p className="tree-help">{empty >= 0 ? 'Нажмите «+», чтобы выбрать ветку.' : 'Ёлка украшена!'} {balls.some(Boolean) && 'Коснитесь шара, чтобы открыть воспоминание.'}</p>
        <p className="tree-count">Ваша ёлка · {balls.filter(Boolean).length} из {branches.length} шаров</p>
        {balls.some(Boolean) && <div className="tree-download">
          <GreetingEditor value={message} change={text => {
            setMessage(text);
            try { localStorage.setItem(greetingKey, text); }
            catch { setWarning('Браузер не сохранил поздравление. Скачайте открытку до закрытия страницы.'); }
          }} />
          <Postcard key={balls.map(ball => ball?.scene).join('|') + ':' + greeting} balls={balls} greeting={greeting} />
        </div>}
      </div>
      <div className="tree-panel">
        {current && !edit ? <div className="tree-result">
          <h3>Ваше мгновение на ёлке</h3>
          <Postcard key={selected + current.scene + current.memory} ornament={current} />
          <div className="tree-tools">
            {empty >= 0 && <button type="button" className="tree-link" onClick={()=>selectSlot(empty)}>Ещё один шар</button>}
            <button type="button" className="tree-link" onClick={()=>setEdit(current)}>Изменить</button>
            <button type="button" className="tree-link" onClick={()=>{
              if (window.confirm('Снять этот шар и удалить его воспоминание из браузера?')) save(null);
            }}>Снять шар</button>
          </div>
        </div> : <div className="tree-editor">
          <OrnamentFields entry={entry} change={change} used={used}
            groupScene={group => edit && current && collectionFor(current.scene) === group ? current.scene : suggest(group).id} />
          <button type="button" className="tree-action" disabled={!entry.memory.trim()}
            onClick={()=>save({...entry,memory:entry.memory.trim()})}>{edit ? 'Сохранить изменения' : 'Повесить на ёлку'}</button>
          {edit && <button type="button" className="tree-link" onClick={()=>setEdit(null)}>Отмена</button>}
        </div>}
        {warning && <p role="alert">{warning}</p>}
      </div>
    </div>}
  </section>;
}
