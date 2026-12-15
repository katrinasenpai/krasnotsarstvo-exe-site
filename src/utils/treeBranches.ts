import { collections } from '../data/winterEvent.json';

export const scenes = collections.flatMap(group => group.scenes);
export const sceneNames = new Map(scenes.map(({id,name}) => [id,name]));
export const ornamentUrl = (scene: string, large = false) =>
  `/winter/aquarelle/${scene}${large ? '' : '-small'}.webp`;

export const sceneWorld = (scene: string) =>
  scene.startsWith('real-') ? 'Красногвардейский район СПб' : 'КрасноЦарство';

export const levels = [
  { scale: 1, capacity: 12 },
  { scale: 1.38, capacity: 24 },
  { scale: 1.85, capacity: 42 },
];
