import { Check } from 'lucide-react';

const fantasy = [
  { id: 'hall', name: 'Библиотека' },
  { id: 'dragon', name: 'Горыныч' },
  { id: 'harbor', name: 'Верфь' },
  { id: 'stakan', name: 'Крепость-Стакан' },
  { id: 'berega', name: 'Молочные берега' },
  { id: 'most', name: 'Арочный мост' },
];
const district = [
  { id: 'real-most', name: 'Больше\u00adохтинский мост' },
  { id: 'real-stakan', name: 'Дом-стакан' },
  { id: 'real-ohta', name: 'Река Охта' },
  { id: 'real-sloboda', name: 'Ильинская слобода' },
  { id: 'real-okhtenka', name: '«Охтенка»' },
  { id: 'real-rzevskaya', name: '«Ржевская»' },
];
export const collections = [
  { name: 'КрасноЦарство', scenes: fantasy },
  { name: 'Красногвардейский район', scenes: district },
];
export const collectionFor = (id: string) => collections.find(group => group.scenes.some(scene => scene.id === id));
const phrases = [
  'Первый снег. Мы вышли всего на пять минут, а вернулись с мокрыми варежками и фотографией снеговика.',
  'Чай давно остыл, а мы всё сидели на кухне и смеялись над одной и той же историей.',
  'В библиотеке мне попалась книга, ради которой хотелось поскорее вернуться домой.',
  'Белой ночью мы гуляли вдоль Невы и совсем забыли посмотреть на часы.',
  'Помню, как после долгих попыток у меня наконец получилось. И как хотелось сразу кому-нибудь позвонить.',
  'В коробке нашлась та самая ёлочная игрушка из детства. Теперь она снова висит на нашей ёлке.',
];
// Keep the first six storage keys and spread those ornaments across the tree.
export const branches = [
  [50,18],[33,44],[68,45],[21,70],[41,73],[79,71],
  [42,31],[59,32],[50,46],[37,57],[64,58],[60,72],
];
export const limit = 140;
export type Ornament = { scene: string; memory: string };
type Group = typeof collections[number];

export function OrnamentFields({ entry, change, groupScene, used, shared = false }: {
  entry: Ornament; change: (ball: Ornament) => void; groupScene: (group: Group) => string;
  used?: Set<string | undefined>; shared?: boolean;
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
          }}>{group.name}</button>)}
      </div>
      <div className="tree-options">
        {collection.scenes.map(({id,name}) => <label key={id}>
          <input type="radio" name="ornament" checked={entry.scene===id} onChange={()=>change({...entry,scene:id})} />
          <span>
            <img loading="lazy" src={`/winter/ball-${id}-small.webp`} width="215" height="260" alt="" />
            {name}<Check size={16} aria-hidden="true" />
            {used?.has(id) && <small>На ёлке</small>}
          </span>
        </label>)}
      </div>
    </fieldset>
    <label htmlFor="tree-memory">Какое мгновение 2026 года хочется сохранить?</label>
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
      <small id="tree-privacy">{shared ? 'Этот текст смогут прочитать все. Не указывайте имена, адреса и контакты.' : 'Воспоминания хранятся только в этом браузере.'}</small>
      <small>{entry.memory.length}/{limit}</small>
    </div>
  </>;
}
