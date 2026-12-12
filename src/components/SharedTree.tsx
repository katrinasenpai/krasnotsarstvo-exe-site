import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Shuffle } from 'lucide-react';
import { branches, collectionFor, OrnamentFields, type Ornament } from './OrnamentFields';
import SharedPostcard from './SharedPostcard';
import { ballWidthPercent } from '../utils/winterPostcard';

type Ball = Ornament & { id: number; version: number };
type OwnBall = Ball & {status:'pending'|'approved'|'rejected'};
type Snapshot = { balls: Ball[]; own: OwnBall | null; closed?: boolean };
type Draft = { original?: Ball; entry: Ornament };
const size = branches.length;

export default function SharedTree({ openingDay }: { openingDay: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [selected, select] = useState<number>();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const tag = useRef('');
  const firstLoad = useRef(true);
  const panel = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLDivElement>(null);
  const scroll = (element: HTMLElement | null) => {
    if (matchMedia('(max-width:760px)').matches) requestAnimationFrame(() => element?.scrollIntoView({block:'start'}));
  };

  const request = useCallback(async (method = 'GET', data?: Ornament | Ball) => {
    const ticket = ++requestId.current;
    const writing = method !== 'GET';
    if (writing) setBusy(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const headers: Record<string,string> = {'X-Winter-Tree':'1'};
      if (writing) headers['Content-Type'] = 'application/json';
      else if (tag.current) headers['If-None-Match'] = tag.current;
      const response = await fetch('/api/winter-tree', {
        method, headers, body: JSON.stringify(data), signal:controller.signal, cache:'no-store',
      });
      if (ticket !== requestId.current || response.status === 304) return;
      if (response.status === 409) {
        setError('Шар уже изменился. Обновите ёлку и откройте свой шар заново.');
        setEditing(false);
        return;
      }
      if (response.status === 401) {
        setError('Чтобы сохранить свой шар, разрешите cookie для сайта и обновите ёлку.');
        return;
      }
      if (response.status === 423) { setSnapshot({closed:true,balls:[],own:null}); setEditing(false); return; }
      if (!response.ok) throw new Error();
      const next: Snapshot = await response.json();
      if (ticket !== requestId.current) return;
      tag.current = response.headers.get('ETag') ?? '';
      setSnapshot(next);
      if (writing) {
        select(next.own?.id);
        setEditing(false);
        setDraft(undefined);
        scroll(tree.current);
      }
    } catch {
      if (ticket === requestId.current) setError('Не удалось связаться с общей ёлкой. Проверьте подключение и обновите её.');
    } finally {
      clearTimeout(timeout);
      if (writing) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (busy || error) return;
    const section = document.getElementById('tree');
    let near = !section || !('IntersectionObserver' in window);
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let fetching = false;
    const refresh = async () => {
      clearTimeout(timer);
      if (disposed || fetching || document.hidden || !near) return;
      fetching = true;
      await request();
      fetching = false;
      // Spread polls from visitors who all watched the countdown finish together.
      if (!disposed && !document.hidden && near) timer = setTimeout(refresh, 19000 + Math.random() * 2000);
    };
    const observer = near ? null : new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      near = entry.isIntersecting;
      void refresh();
    }, { rootMargin: '350px 0px' });
    if (observer && section) observer.observe(section);
    else void refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      disposed = true;
      observer?.disconnect();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [busy,error,request]);

  useEffect(() => {
    if (!firstLoad.current || (!snapshot && !error)) return;
    firstLoad.current = false;
    // The shelf moves down when the tree replaces its loading indicator.
    const shelf = document.getElementById('books');
    if (location.hash === '#books' && shelf && shelf.getBoundingClientRect().top > 0 &&
        window.scrollY > (document.getElementById('tree')?.offsetTop ?? 0)) shelf.scrollIntoView();
  }, [snapshot,error]);

  const alert = error && <div className="tree-intro" role="alert">{error}{' '}
    <button className="tree-link" onClick={() => setError('')}>Обновить ёлку</button></div>;
  if (!snapshot) return alert || <p className="tree-intro" role="status">Зажигаем огни на общей ёлке…</p>;
  if (snapshot.closed) return <p className="tree-intro">Ёлка зажжётся {openingDay} в 00:00 по Москве.</p>;
  const {balls, own:mine} = snapshot;
  const own = mine?.id;
  const index = Math.max(0, balls.findIndex(b => b.id === (selected ?? own)));
  const ball = balls[index];
  const start = Math.floor(index / size) * size;
  const show = (i: number, read = false) => {
    setEditing(false);
    select(balls[(i + balls.length) % balls.length].id);
    if (read) scroll(panel.current);
  };
  const compose = () => {
    if (!draft || draft.original?.id !== mine?.id || draft.original?.version !== mine?.version) {
      setDraft({original:mine ?? undefined, entry:mine ? {scene:mine.scene,memory:mine.memory} : {scene:'hall',memory:''}});
    }
    setEditing(true);
    scroll(panel.current);
  };
  const scene = ball && collectionFor(ball.scene)?.scenes.find(s => s.id === ball.scene);

  return <div className="tree-layout tree-shared">
    <div ref={tree}>
      <div className="tree-scene" role="group" aria-label="Шары на общей ёлке">
        <img className="tree-art" src="/winter/tree.webp" width="900" height="1125" loading="lazy" alt="Общая ёлка КрасноЦарства" />
        {balls.slice(start,start+size).map((b,i) => <button className="tree-branch" key={b.id}
          disabled={busy} aria-pressed={!editing && b === ball} aria-label={'Прочитать воспоминание №' + b.id}
          style={{left:branches[i][0]+'%',top:branches[i][1]+'%',width:ballWidthPercent+'%'}}
          onClick={() => show(start+i,true)}>
          <img src={'/winter/ball-'+b.scene+'-small.webp'} alt="" />
        </button>)}
        {!ball && !mine && <button className="tree-branch" style={{left:'50%',top:'40%'}} onClick={compose}
          aria-label="Добавить первый шар"><Plus aria-hidden="true" /></button>}
      </div>
      <p className="tree-count">Шаров на общей ёлке · {balls.length}</p>
      {balls.length > size && <div className="tree-pager">
        <button aria-label="Предыдущие шары" disabled={busy || !start} onClick={() => show(start-size)}><ChevronLeft /></button>
        <select aria-label="Показать шары" disabled={busy} value={start} onChange={e => show(Number(e.target.value))}>
          {Array.from({length:Math.ceil(balls.length/size)}, (_,i) =>
            <option key={i} value={i*size}>Шары {i*size+1}–{Math.min((i+1)*size,balls.length)}</option>)}
        </select>
        <button aria-label="Следующие шары" disabled={busy || start+size>=balls.length} onClick={() => show(start+size)}><ChevronRight /></button>
      </div>}
      <div className="tree-tools">
        {balls.length > 1 && <button className="tree-link" disabled={busy}
          onClick={() => show(index+1+Math.floor(Math.random()*(balls.length-1)),true)}>
          <Shuffle size={16} aria-hidden="true" /> Случайный шар</button>}
        {mine?.status === 'approved' && <button className="tree-link" disabled={busy} onClick={() => show(balls.findIndex(b => b.id === mine.id),true)}>Мой шар</button>}
      </div>
      {!mine && !editing && <button className="tree-action tree-add" onClick={compose}>Повесить свой шар</button>}
      {ball && <SharedPostcard scenes={balls.slice(start,start+size).map(b => b.scene).join(',')} />}
    </div>
    <div className="tree-panel" ref={panel}>
      {alert}
      {editing && draft ? <fieldset disabled={busy} className="tree-editor">
        <OrnamentFields entry={draft.entry} change={entry => setDraft({...draft,entry})}
          groupScene={group => group.scenes[0].id} />
        <button className="tree-action" disabled={busy || !!error || !draft.entry.memory.trim()}
          onClick={() => void request(draft.original ? 'PUT' : 'POST',{...draft.original,...draft.entry})}>
          {busy ? 'Отправляем…' : 'Отправить на проверку'}
        </button>
        <button className="tree-link" onClick={() => {setEditing(false); setDraft(undefined); scroll(tree.current)}}>Отмена</button>
      </fieldset> : <>
        {mine && mine.status !== 'approved' && <article className="tree-own">
          <strong>{mine.status === 'pending' ? 'Ваш шар на проверке' : 'Ваш шар отклонён'}</strong>
          <p>{mine.memory}</p>
          <small>{mine.status === 'pending' ? 'Он появится на ветке после одобрения.' : 'Вы можете исправить текст и отправить его ещё раз.'}</small>
        </article>}
        {ball ? <article className="tree-story" aria-live="polite">
          <img src={'/winter/ball-'+ball.scene+'-small.webp'} alt="" />
          <small>{ball.id === own ? 'Ваш шар' : 'Шар'} №{ball.id} · {scene?.name}</small>
          <p>{ball.memory}</p>
        </article> : !mine && <div className="tree-story">
          <img src="/winter/ball-hall-small.webp" alt="" />
          <p>Что вы пожелаете гостям КрасноЦарства? Какое мгновение этого года хотите запомнить?</p>
          <small>Выберите шар и отправьте свой текст на проверку.</small>
        </div>}
        {balls.length > 1 && <div className="tree-pager">
          <button aria-label="Предыдущее воспоминание" disabled={busy} onClick={() => show(index-1)}><ChevronLeft /></button>
          <span>{index+1} из {balls.length}</span>
          <button aria-label="Следующее воспоминание" disabled={busy} onClick={() => show(index+1)}><ChevronRight /></button>
        </div>}
        {mine && (mine.status !== 'approved' || ball?.id === mine.id) && <div className="tree-tools">
          <button className="tree-link" onClick={compose} disabled={busy}>Изменить шар</button>
          <button className="tree-link" disabled={busy} onClick={() => {
            if (window.confirm('Снять ваш шар и удалить воспоминание с общей ёлки?')) void request('DELETE',mine);
          }}>Снять шар</button>
        </div>}
        <button className="tree-link tree-back" onClick={() => scroll(tree.current)}>К веткам ёлки</button>
      </>}
      <p className="tree-help">Один шар от каждого браузера. Пока сохранены cookie сайта, вы можете изменить или снять свой шар.</p>
    </div>
  </div>;
}
