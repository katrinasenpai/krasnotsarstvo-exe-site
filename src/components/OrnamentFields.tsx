import { Check } from 'lucide-react';
import { collections } from '../data/winterEvent.json';
import { ornamentUrl, sceneNames, sceneWorld } from '../utils/treeBranches';

const collectionFor = (id: string) => collections.find(group => group.scenes.some(scene => scene.id === id));
const phrases = [
  'Пусть в новом году у каждого найдётся время для тех, с кем так хорошо пить чай.',
  'Первый снег. Мы вышли всего на пять минут, а вернулись с мокрыми варежками и фотографией снеговика.',
  'Чай давно остыл, а мы всё сидели на кухне и смеялись над одной и той же историей.',
  'В библиотеке мне попалась книга, ради которой хотелось поскорее вернуться домой.',
  'Белой ночью мы гуляли вдоль Невы и совсем забыли посмотреть на часы.',
  'Помню, как после долгих попыток у меня наконец получилось. И как хотелось сразу кому-нибудь позвонить.',
  'В коробке нашлась та самая ёлочная игрушка из детства. Теперь она снова висит на нашей ёлке.',
];
export const limit = 140;
export const signatureLimit = 40;
export type Ornament = { scene: string; memory: string; signature: string };
type Group = typeof collections[number];

export function OrnamentFields({ entry, change, groupScene }: {
  entry: Ornament; change: (ball: Ornament) => void; groupScene: (group: Group) => string;
}) {
  const collection = collectionFor(entry.scene) ?? collections[0];
  return <>
    <fieldset>
      <legend>Выберите шар</legend>
      <div className="tree-worlds" role="group" aria-label="Коллекции шаров">
        {collections.map(group => <button key={group.name} type="button" aria-pressed={group===collection}
          onClick={() => {
            if (group === collection) return;
            const scene = groupScene(group);
            change({...entry, scene});
          }}>
          {group.shortName
            ? <><span className="tree-group-full">{group.name}</span><span className="tree-group-short">{group.shortName}</span></>
            : group.name}
        </button>)}
      </div>
      <div className="tree-options">
        {collection.scenes.map(({id,name}) => <label key={id}>
          <input type="radio" name="ornament" checked={entry.scene===id} onChange={()=>change({...entry,scene:id})} />
          <span>
            <img loading="lazy" src={ornamentUrl(id)} width="160" height="193" alt="" />
            {name}<Check size={16} aria-hidden="true" />
          </span>
        </label>)}
      </div>
    </fieldset>
    <p className="tree-chosen" aria-live="polite">{sceneNames.get(entry.scene)} · {sceneWorld(entry.scene)}</p>
    <label htmlFor="tree-memory">Ваше пожелание или воспоминание</label>
    <details className="tree-phrases">
      <summary>Выбрать готовую фразу</summary>
      <p>Выбранную фразу можно изменить.</p>
      {phrases.map(phrase => <button type="button" key={phrase} onClick={event => {
        if (entry.memory.trim() && !phrases.includes(entry.memory) &&
            !window.confirm('Заменить ваш текст выбранной фразой?')) return;
        change({...entry, memory:phrase});
        const picker = event.currentTarget.closest('details')!;
        picker.open = false;
        picker.querySelector('summary')?.focus();
      }}>{phrase}</button>)}
    </details>
    <textarea id="tree-memory" className="ym-disable-keys" rows={3} maxLength={limit}
      autoComplete="off" value={entry.memory} placeholder="Тот вечер, когда мы всей семьёй гуляли по заснеженной Охте…"
      onChange={event=>change({...entry,memory:event.target.value})} aria-describedby="tree-privacy" />
    <div className="tree-note">
      <small>До {limit} знаков</small>
      <small>{entry.memory.length}/{limit}</small>
    </div>
    <label htmlFor="tree-signature">Подпись <small>по желанию</small></label>
    <input id="tree-signature" className="tree-input ym-disable-keys" type="text" maxLength={signatureLimit}
      autoComplete="off" placeholder="Имя или псевдоним" value={entry.signature} aria-describedby="tree-privacy"
      onChange={event=>change({...entry,signature:event.target.value})} />
    <div className="tree-note">
      <small id="tree-privacy">Послание и подпись увидят все гости. Не оставляйте адреса и контакты.</small>
      <small>{entry.signature.length}/{signatureLimit}</small>
    </div>
  </>;
}
