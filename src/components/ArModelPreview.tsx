import '@google/model-viewer';
import { useEffect, useRef } from 'react';
import type { ModelViewerElement } from '@google/model-viewer';
import { arModel } from '../utils/arAssets';
import { listenMediaChange } from '../utils/mediaQuery';

type Props = {
  webXR: boolean;
  onLoad: (viewer: ModelViewerElement) => void;
  onError: () => void;
};

export default function ArModelPreview({webXR,onLoad,onError}: Props) {
  const ref=useRef<ModelViewerElement>(null);
  useEffect(()=>{
    const viewer=ref.current;
    if (!viewer) return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible=true;
    const sync=()=>{
      if (!viewer.loaded) return;
      const status=viewer.getAttribute('ar-status');
      const presenting=status==='session-started'||status==='object-placed';
      if(document.hidden||(!visible&&!presenting)||motion.matches) viewer.pause();
      else viewer.play();
    };
    const loaded=()=>{onLoad(viewer); sync();};
    const status=()=>{
      if (viewer.getAttribute('ar-status')==='failed') onError();
      else sync();
    };
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
      visible=entries.some(e=>e.isIntersecting); sync();
    });
    observer?.observe(viewer);
    viewer.addEventListener('error',onError);
    viewer.addEventListener('load',loaded);
    viewer.addEventListener('ar-status',status);
    document.addEventListener('visibilitychange',sync);
    const stopListening=listenMediaChange(motion,sync);
    if (viewer.loaded) loaded();
    return()=>{
      observer?.disconnect();
      viewer.removeEventListener('error',onError);
      viewer.removeEventListener('load',loaded);
      viewer.removeEventListener('ar-status',status);
      document.removeEventListener('visibilitychange',sync);
      stopListening();
    };
  },[onLoad,onError]);
  return <model-viewer ref={ref} class="iskin-ar-page__viewer" src={arModel}
    alt="Искин в потоке голубого света перелистывает виртуальную книгу"
    ar={webXR?'':undefined} ar-modes="webxr" ar-placement="floor" ar-scale="fixed"
    camera-controls="" camera-orbit="0deg 90deg 2.6m" camera-target="0m 0.58m 0m" field-of-view="32deg"
    shadow-intensity="0" exposure="1" touch-action="pan-y" loading="eager" animation-name="Reading the virtual book">
    <img slot="poster" src="/characters/iskin-projection-reading.webp" alt="" />
    <span slot="ar-button" hidden />
  </model-viewer>;
}
