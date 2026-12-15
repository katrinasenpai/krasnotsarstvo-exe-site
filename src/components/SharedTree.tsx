import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Search, ChevronLeft, ChevronRight, Mail, Plus, Shuffle, Sparkles, X } from 'lucide-react';
import { OrnamentFields, type Ornament } from './OrnamentFields';
import SharedPostcard from './SharedPostcard';
import { levels, ornamentUrl, scenes, sceneNames, sceneWorld } from '../utils/treeBranches';
import TreeStage from './TreeStage';
import type { TreeInviteProps } from './MemoryTree';

type Ball = Ornament & { id: number; version: number };
type OwnBall = Ball & {status:'pending'|'approved'|'rejected'};
type Snapshot = { balls: Ball[]; own: OwnBall | null; closed?: boolean };
type Draft = { original?: OwnBall; entry: Ornament };

type View = 'reading' | 'editing' | 'postcard';
type CardOrigin = 'reading' | 'editing' | null;
const normalize = (s:string) => s.toLowerCase().replace(/ё/g,'е').replace(/\u00ad/g,'').trim();

function FindBall({balls,show}:{balls:Ball[];show:(i:number)=>void}) {
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const search=useRef<HTMLInputElement>(null);
  useEffect(()=>{ if(open) search.current?.focus(); },[open]);
  function close() { setOpen(false); toggle.current?.focus(); }
  const term=normalize(query);
  const number=term.match(/^№\s*(\d+)$/)?.[1];
  const results=open?balls.map((item,i)=>({item,i})).reverse().filter(({item,i})=>{
    if(number)return i+1===Number(number);
    return !term || String(i+1)===term || normalize([item.signature || 'Без подписи',sceneNames.get(item.scene),
      sceneWorld(item.scene),item.memory].join(' ')).includes(term);
  }):[];
  return <div className="tree-find" onKeyDown={e=>{
    if(open && e.key==='Escape'){ e.preventDefault(); close(); }
  }}>
    <button className="tree-link" ref={toggle} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <Search size={16}/> Найти шар
    </button>
    {open && <div className="tree-search">
      <input ref={search} type="search" className="tree-input ym-disable-keys" autoComplete="off"
        aria-label="Найти по подписи, месту, тексту или номеру" placeholder="Подпись, место, текст или номер"
        value={query} onChange={e=>setQuery(e.target.value)}/>
      <div role="status">{results.length ? `Найдено ${results.length} из ${balls.length}` : 'Совпадений нет'}</div>
      <div className="tree-hits" key={term}>
        {results.map(({item,i})=><button key={item.id} onClick={()=>{ show(i);close(); }}>
          <strong>№ {i+1} · {sceneNames.get(item.scene)} · <bdi>{item.signature || 'Без подписи'}</bdi></strong>
          <span>{item.memory}</span>
        </button>)}
      </div>
    </div>}
  </div>;
}

function TreeDialog({view,busy,close,children,closeLabel}: {
  view: View; busy: boolean; close: () => void; children: ReactNode; closeLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const labels = {reading:'Послания на ёлке', editing:'Ваш шар', postcard:'Новогодняя открытка'};
  return <dialog className="tree-panel" data-view={view} ref={ref} aria-label={labels[view]}
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    onClick={e => { if (!busy && e.target === e.currentTarget) close(); }}>
    <div className="tree-sheet">
      <button type="button" className="tree-close" aria-label={closeLabel} disabled={busy} onClick={close}><X /></button>
      {children}
    </div>
  </dialog>;
}

export default function SharedTree({ openingDay, active, invite, setInvite }: TreeInviteProps & {
  openingDay: string; active: boolean;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [selected, select] = useState<number>();
  const [zoom, setZoom] = useState(0);
  const [offset, setOffset] = useState(0);
  const [sample, setSample] = useState(0);
  const seen = useRef(new Set<string>());
  const [view, setView] = useState<View | null>(null);
  const [cardOrigin,setCardOrigin]=useState<CardOrigin>(null);
  function openCard(from:CardOrigin) {
    setCardOrigin(from);
    setView('postcard');
  }
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const tag = useRef('');
  const firstLoad = useRef(true);
  const entry = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const label = snapshot?.own ? 'mine' : 'add';
    if (invite === 'requested') {
      if (error || snapshot?.closed) { setInvite(label); return; }
      if (!snapshot || busy || !active) return;
      // Use the same entry point as the button on the branches, including saved drafts.
      if (!view) entry.current?.click();
    }
    if (invite !== label) setInvite(label);
  }, [invite, setInvite, active, snapshot, busy, error, view]);
  const picked = snapshot?.balls.find(b => b.id === (selected ?? snapshot.own?.id));
  const current = picked ?? snapshot?.balls[0];
  const currentKey = current && `${current.id}:${current.version}`;
  useEffect(() => {
    if (selected !== undefined && !picked) {
      select(undefined);
      if (view === 'reading' || (view === 'postcard' && cardOrigin!=='editing')) setView(null);
    } else if (currentKey && view === 'reading') seen.current.add(currentKey);
  }, [currentKey, view, selected, picked, cardOrigin]);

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
        setView(null);
        return;
      }
      if (response.status === 401) {
        setError('Чтобы сохранить свой шар, разрешите cookie для сайта и обновите ёлку.');
        return;
      }
      if (response.status === 423) { setSnapshot({closed:true,balls:[],own:null}); setView(null); return; }
      if (!response.ok) throw new Error();
      const next: Snapshot = await response.json();
      if (ticket !== requestId.current) return;
      tag.current = response.headers.get('ETag') ?? '';
      setSnapshot(next);
      if (writing) {
        select(next.own?.id);
        setView(next.own ? 'reading' : null);
        setDraft(undefined);
      }
    } catch {
      if (ticket === requestId.current) setError('Не удалось связаться с общей ёлкой. Проверьте подключение и обновите её.');
    } finally {
      clearTimeout(timeout);
      if (writing) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!active || busy || error) return;
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    const refresh = async () => {
      await request();
      // Spread polls from visitors who all watched the countdown finish together.
      if (!disposed) timer = setTimeout(refresh, 19000 + Math.random() * 2000);
    };
    void refresh();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [active,busy,error,request]);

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
  const index = current ? balls.indexOf(current) : 0;
  const ball = current;
  const total = balls.length;
  const count = Math.min(total, levels[zoom].capacity);
  const cycle = (i: number) => total ? (i + total) % total : 0;
  // Wrap the final group so a busy tree never ends with a nearly empty view.
  const inView = offset < total && cycle(index-offset) < count;
  const start = inView ? offset : count ? Math.floor(index / count) * count : 0;
  const cardBall=cardOrigin==='editing' ? draft?.entry :
    cardOrigin==='reading' ? current ?? {scene:scenes[sample].id,memory:'',signature:''} : picked;
  const scene = ball ? scenes.find(s => s.id === ball.scene) : scenes[sample];
  function show(i:number) {
    const next = cycle(i);
    if (cycle(next-start) >= count) setOffset(Math.floor(next / count) * count);
    else setOffset(start);
    select(balls[next].id);
    setView('reading');
  }
  function surprise() {
    if (!total) { setView('reading'); return; }
    if (total === 1) { show(0); return; }
    const others = balls.filter(b => b !== ball || (!selected && !view));
    const fresh = others.filter(b => !seen.current.has(`${b.id}:${b.version}`));
    if (!fresh.length) {
      seen.current.clear();
      if (currentKey) seen.current.add(currentKey);
    }
    const pool = fresh.length ? fresh : others;
    show(balls.indexOf(pool[Math.floor(Math.random() * pool.length)]));
  }
  function compose() {
    if (!draft || draft.original?.id !== mine?.id || draft.original?.version !== mine?.version) {
      setDraft({original:mine ?? undefined, entry:mine ? {scene:mine.scene,memory:mine.memory,signature:mine.signature ?? ''}
        : {scene:scene?.id ?? scenes[0].id,memory:'',signature:''}});
    }
    setView('editing');
  }
  function removeOwn() {
    if (mine && window.confirm('Снять ваш шар и удалить послание с общей ёлки?')) void request('DELETE',mine);
  }
  const unpublished = mine && mine.status !== 'approved';
  const actions = mine ? <button ref={entry} className="tree-action tree-add" disabled={busy}
    onClick={() => unpublished ? compose() : show(balls.findIndex(b => b.id === mine.id))}>
    <Sparkles size={18} /> Мой шар
  </button> : <button ref={entry} className="tree-action tree-add" disabled={busy} onClick={compose}>
    <Plus size={19} /> Повесить свой шар
  </button>;

  return <div className="tree-shared">
    <p className="tree-intro">{ball ? zoom ? 'Листайте страницу вдоль веток. Стрелки поворачивают ёлку.'
      : <>Потяните ёлку вбок<span className="fir-wheel-tip"> или приблизьте её колёсиком мыши</span>. Нажмите на шар, чтобы прочитать послание.</>
      : 'Огни зажглись! Оставьте на ёлке первое послание.'}</p>
    {!view && alert}
    <TreeStage balls={balls} start={start} active={selected===undefined ? -1 : cycle(index-start)} zoom={zoom} busy={busy}
      onZoom={level => {setOffset(start); setZoom(level);}}
      onRead={slot => show(start+slot)}
      onTurn={first=>{setOffset(first); select(balls[first].id);}}
      onFirst={!mine ? compose : undefined}>
      <button className="tree-discover" disabled={busy} onClick={surprise}>
        <Shuffle size={18} /> {total > 1 ? 'Случайный шар' : total ? 'Прочитать' : 'Коллекция шаров'}
      </button>
      {actions}
      <button className="tree-post" onClick={() => openCard(null)}><Mail size={18} /> Открытка</button>
    </TreeStage>
    {view && <TreeDialog key={view} view={view} busy={busy} close={() => setView(view==='postcard' ? cardOrigin : null)}
      closeLabel={view==='postcard' && cardOrigin?'Закрыть открытку':'Вернуться к ёлке'}>
      {alert}
      {view === 'editing' && draft && <>
        {unpublished && <p className="tree-help">Этот текст ещё не опубликован. Можно изменить его и повесить шар.</p>}
        <fieldset disabled={busy} className="tree-editor">
          <OrnamentFields entry={draft.entry} change={entry => setDraft({...draft,entry})}
            groupScene={group => group.scenes[0].id} />
          <button className="tree-action" disabled={busy || !!error || !draft.entry.memory.trim()}
            onClick={() => void request(draft.original ? 'PUT' : 'POST',{...draft.original,...draft.entry})}>
            {busy ? 'Публикуем…' : draft.original?.status === 'approved' ? 'Сохранить изменения' : 'Опубликовать на ёлке'}
          </button>
          <button className="tree-link" onClick={()=>openCard('editing')}>Посмотреть открытку</button>
          <button className="tree-link" onClick={() => {setView(null); setDraft(undefined)}}>Отмена</button>
        </fieldset>
        {unpublished && <button className="tree-link" disabled={busy} onClick={removeOwn}>Удалить мой текст</button>}
        <p className="tree-help">Один шар от каждого браузера. Пока сохранены cookie сайта, вы можете изменить или снять свой шар.</p>
      </>}
      {view === 'postcard' && <SharedPostcard key={cardOrigin==='editing'?'draft':currentKey}
        ball={cardBall} editable={cardOrigin==='editing' || !cardBall || picked?.id===own}
        back={()=>setView(cardOrigin)} backLabel={cardOrigin==='editing'?'Вернуться к черновику':cardOrigin==='reading'?'К посланию':'К ёлке'} />}
      {view === 'reading' && <>
          <div className="tree-reading">
            <article className="tree-story">
              <div className="tree-portrait">
                <img key={ball?.id ?? sample} src={ornamentUrl(scene?.id ?? 'hall',true)} width="440" height="531" alt="" />
              </div>
              <div className="tree-jump">
                <small>{!ball ? 'Акварели на ёлку' : ball.id === own ? 'Ваш шар на ёлке' : `Послание ${index+1} из ${total}`}</small>
                {total>1 && <FindBall balls={balls} show={show}/>}
              </div>
              <div aria-live="polite" aria-atomic="true">
                <h3>{scene?.name}</h3>
                {scene && <span className="tree-world">{sceneWorld(scene.id)}</span>}
                <p key={ball?.id ?? sample}>{ball ? ball.memory : 'Что вы пожелаете гостям КрасноЦарства? Какое мгновение этого года хотите запомнить?'}</p>
                {ball && <bdi className="tree-signed">{ball.signature || 'Без подписи'}</bdi>}
              </div>
            </article>
            {total > 1 ? <div className="tree-pager">
              <button aria-label="Предыдущее воспоминание" disabled={busy} onClick={() => show(index-1)}><ChevronLeft /></button>
              <button className="tree-random" disabled={busy} onClick={surprise}><Shuffle size={17} /> Случайный шар</button>
              <button aria-label="Следующее воспоминание" disabled={busy} onClick={() => show(index+1)}><ChevronRight /></button>
            </div> : !ball && <div className="tree-pager">
              <button aria-label="Предыдущий рисунок" onClick={() => setSample((sample+scenes.length-1)%scenes.length)}><ChevronLeft /></button>
              <span>{sample+1} из {scenes.length}</span>
              <button aria-label="Следующий рисунок" onClick={() => setSample((sample+1)%scenes.length)}><ChevronRight /></button>
            </div>}
          </div>
          <button className="tree-action tree-card-open" onClick={()=>openCard('reading')}>
            <Mail size={18}/> Открытка с этим шаром
          </button>
          {mine && own === ball?.id ? <div className="tree-tools">
            <button className="tree-link" onClick={compose} disabled={busy}>Изменить шар</button>
            <button className="tree-link" disabled={busy} onClick={removeOwn}>Снять шар</button>
          </div> : <button className="tree-link tree-other" onClick={()=>mine && !unpublished ?
            show(balls.findIndex(b=>b.id===mine.id)):compose()}>{mine?'Мой шар':'Повесить свой шар'}</button>}
      </>}
    </TreeDialog>}
  </div>;
}
