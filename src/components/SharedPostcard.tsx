import { useState,useEffect } from 'react';
import { Download,Share } from 'lucide-react';
import { winterPostcard,defaultGreeting } from '../utils/winterPostcard';
import { scenes, sceneNames, sceneWorld } from '../utils/treeBranches';
import { limit, signatureLimit, type Ornament } from './OrnamentFields';


const greetingKey = 'krasnotsarstvo.tree.2026.greeting';
const greetings = [
  defaultGreeting,
  'Пусть в новом году за вашим столом чаще собираются те, по кому вы скучали.',
  'С Новым годом! Желаю тебе смелости начать ту самую историю, о которой ты давно мечтаешь.',
  'Пусть в новом году найдётся время для долгих прогулок, хороших книг и чая вдвоём.',
  'Шлю тебе новогодний привет с берегов Охты. До встречи в новом году!',
  'Пусть самые тёплые мгновения будут сильнее Заклятия Забвения.\nС Новым годом!',
];

function ShareCard({file}: {file: File}) {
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
    </div>}
  </>;
}

type CardProps={ball?: Ornament; editable:boolean; back:()=>void; backLabel:string};

function Preview({scene,memory,signature}:Ornament) {
  const [card,setCard]=useState<{url:string;file:File}>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(failed)return;
    let active=true;
    let url='';
    const timer=window.setTimeout(async()=>{
      try {
        const image=await winterPostcard(scene,memory,signature);
        if(!active)return;
        const file=new File([image], 'КрасноЦарство-'+scene+'.png',{type:'image/png'});
        url=URL.createObjectURL(file);
        setCard({file,url});
      } catch {
        if(active)setFailed(true);
      }
    },160);
    return ()=>{
      active=false;
      window.clearTimeout(timer);
      if(url)URL.revokeObjectURL(url);
    };
  },[scene,memory,signature,failed]);
  if(failed)return <p role="status">Не удалось собрать открытку.{' '}
    <button className="tree-link" onClick={()=>setFailed(false)}>Попробовать ещё раз</button></p>;
  if(!card)return <div className="tree-card-preview" role="status">Готовим открытку…</div>;
  return <>
    <img className="tree-card-preview" width="1080" height="1350" src={card.url}
      alt={[sceneNames.get(scene),sceneWorld(scene),defaultGreeting,memory,signature].filter(Boolean).join(' · ')}/>
    <ShareCard file={card.file}/>
    <a className="tree-action" href={card.url} download={card.file.name}>
      <Download size={18} aria-hidden="true"/>Скачать открытку
    </a>
  </>;
}

export default function SharedPostcard({ball,editable,back,backLabel}:CardProps) {
  const [scene,setScene]=useState(ball?.scene ?? scenes[0].id);
  const [message,setMessage]=useState(()=>{
    if(ball)return ball.memory;
    try{return localStorage.getItem(greetingKey)?.slice(0,limit) ?? '';}
    catch{return '';}
  });
  const [author,setAuthor]=useState(ball?.signature ?? '');
  const [custom,setCustom]=useState(editable);
  function change(text:string) {
    setMessage(text);
    if(!ball)try{localStorage.setItem(greetingKey,text);}catch{/* Available in this tab. */}
  }
  return <div className="tree-download">
    <h3>Новогодняя открытка</h3>
    <details className="tree-greeting">
      <summary>{editable?'Изменить открытку':'Своё поздравление'}</summary>
      {!custom ? <div className="tree-personal">
        <p>На вашей открытке останется рисунок. Текст и подпись автора можно заменить своими.</p>
        <button className="tree-link" onClick={()=>{setCustom(true);setAuthor('');change('');}}>Написать своё</button>
      </div> : <>
        <label htmlFor="card-scene">Рисунок шара</label>
        <select id="card-scene" className="tree-input" value={scene} onChange={e=>setScene(e.target.value)}>
          {scenes.map(item=><option key={item.id} value={item.id}>{item.name} · {sceneWorld(item.id)}</option>)}
        </select>
        <label htmlFor="tree-greeting">Текст под «С Новым годом!»</label>
        <textarea id="tree-greeting" className="ym-disable-keys" rows={3} maxLength={limit} value={message}
          placeholder="Можно оставить только поздравление" autoComplete="off" onChange={e=>change(e.target.value)}/>
        <details className="tree-phrases">
          <summary>Выбрать готовое поздравление</summary>
          {greetings.map(text=><button key={text} type="button" onClick={e=>{
            change(text.replace(/^С Новым годом!\s*/,'').replace(/\s*С Новым годом!$/,''));
            e.currentTarget.closest('details')!.open=false;
          }}>{text}</button>)}
        </details>
        <label htmlFor="card-signature">Подпись</label>
        <input id="card-signature" className="tree-input ym-disable-keys" type="text" maxLength={signatureLimit}
          autoComplete="off" placeholder="Имя или псевдоним" value={author} onChange={e=>setAuthor(e.target.value)}/>
        <small>Изменения появятся только на открытке.</small>
        {ball && <button className="tree-link" onClick={()=>{
          setScene(ball.scene);setMessage(ball.memory);setAuthor(ball.signature || '');setCustom(editable);
        }}>Вернуть исходный вариант</button>}
      </>}
    </details>
    <Preview key={JSON.stringify([scene,message,author])} scene={scene} memory={message} signature={author}/>
    <button className="tree-link tree-back" onClick={back}>{backLabel}</button>
  </div>;
}
