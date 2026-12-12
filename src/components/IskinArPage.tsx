import { Camera, Smartphone } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { ModelViewerElement } from '@google/model-viewer';
import { QRCodeSVG } from 'qrcode.react';
import { IskinProjection } from './IskinProjection';
import { IskinCamera } from './IskinCamera';
import { OptionalFeature } from './OptionalFeature';
import { getIskinArUrl } from '../utils/iskinProjectionUrl';
import { arModel, quickLookModel } from '../utils/arAssets';
import './IskinArPage.css';

const ArModelPreview=lazy(()=>import('./ArModelPreview'));
function sceneViewerIntent() {
  const file=new URL(arModel,window.location.origin).toString();
  const fallback=new URL('/iskin-ar/?scene-viewer=unavailable',window.location.origin).toString();
  return `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(file)}&mode=ar_preferred&title=${encodeURIComponent('Искин читает виртуальную книгу')}&resizable=false#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(fallback)};end;`;
}
type Mode = 'projection' | 'webxr' | 'preview' | 'camera';

export default function IskinArPage() {
  const device = typeof window === 'undefined' ? undefined : window.navigator;
  const agent = device?.userAgent ?? '';
  const android=/android/i.test(agent);
  const apple=/iPad|iPhone|iPod/.test(agent)||(/Macintosh/.test(agent)&&(device?.maxTouchPoints ?? 0)>1);
  const secure=typeof window !== 'undefined' && window.isSecureContext;
  const fallback=new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search).get('scene-viewer')==='unavailable';
  const [mode,setMode]=useState<Mode>('projection');
  const [viewer,setViewer]=useState<ModelViewerElement|null>(null);
  const [message,setMessage]=useState(fallback?'Google не открыл проекцию. Попробуйте камеру прямо на этой странице.':'');
  const camera=mode==='camera';
  const preview=mode==='preview'||mode==='webxr';
  const webXR=mode==='webxr';
  const cameraAvailable=android && secure && !!device?.mediaDevices?.getUserMedia;
  const close=useCallback((reason='')=>{
    setViewer(null);
    setMessage(reason);
    setMode('projection');
  },[]);
  const failed=useCallback(()=>close(webXR
    ? 'Не удалось запустить AR с привязкой к поверхности. Можно открыть обычную камеру ниже.'
    : 'Не удалось загрузить 3D-модель. Анимация Искина по-прежнему доступна.'),[close,webXR]);

  useEffect(()=>{
    // Prefer in-page AR. Only an explicit secondary link can leave this tab.
    if (!android || !secure || fallback) return;
    const xr=(navigator as Navigator & {xr?: {isSessionSupported?: (mode:string)=>Promise<boolean>}}).xr;
    if (!xr?.isSessionSupported) return;
    let active=true;
    void xr.isSessionSupported('immersive-ar').then(supported=>{
      if (active && supported) setMode(current=>current==='projection'?'webxr':current);
    }).catch(()=>{ /* The local camera does not require WebXR. */ });
    return ()=>{active=false;};
  },[android,secure,fallback]);

  useEffect(()=>{
    if(!preview || viewer) return;
    const timeout=window.setTimeout(failed,35000);
    return ()=>window.clearTimeout(timeout);
  },[preview,viewer,failed]);

  const startAR=()=>{
    if(!viewer?.canActivateAR) {failed();return;}
    void viewer.activateAR().catch(failed);
  };
  const openCamera=()=>{
    setMessage('');
    setViewer(null);
    setMode('camera');
  };
  return <main className="iskin-ar-page">
    <a className="iskin-ar-page__back" href="/#iskin">На сайт КрасноЦарства</a>
    <section className="iskin-ar-page__content" aria-labelledby="iskin-ar-title">
      <p className="iskin-ar-page__eyebrow">ДОПОЛНЕННАЯ РЕАЛЬНОСТЬ</p>
      <h1 id="iskin-ar-title">Искин рядом с вами</h1>
      <p className="iskin-ar-page__lead">Пока Искин сверяется с виртуальной книгой, его проекция может появиться рядом с вами. Найдите свободное место и пригласите проводника в свой мир.</p>
      <div className="iskin-ar-page__viewer-wrap">
        {camera ? <IskinCamera onClose={close}/> : preview ?
          <OptionalFeature onError={failed} fallback={<IskinProjection eager/>}>
            <Suspense fallback={<IskinProjection eager/>}>
              <ArModelPreview webXR={webXR} onLoad={setViewer} onError={failed}/>
            </Suspense>
          </OptionalFeature> : <IskinProjection eager />}
      </div>
      {message&&<p className="iskin-ar-page__scene-viewer-fallback" role="status">{message}</p>}
      {webXR&&<button type="button" className="iskin-ar-page__scene-viewer-button" disabled={!viewer} onClick={startAR}>
        <Camera size={22} aria-hidden="true" /> {viewer?'Вызвать Искина в камере':'Готовим проекцию…'}
      </button>}
      {camera&&<button type="button" className="iskin-ar-page__scene-viewer-button" onClick={()=>close()}>Выключить камеру</button>}
      {cameraAvailable&&!camera&&<button type="button" className={webXR?'iskin-ar-page__preview-button':'iskin-ar-page__scene-viewer-button'} onClick={openCamera}>
        {webXR?'Открыть камеру без привязки к полу':<><Camera size={22} aria-hidden="true" /> Вызвать Искина в камере</>}
      </button>}
      {apple&&<a className="iskin-ar-page__scene-viewer-button" rel="ar" href={secure?quickLookModel:undefined} aria-disabled={!secure}><img src="/characters/iskin-projection-reading.webp" width="30" height="42" alt="" /> Вызвать Искина в камере</a>}
      {(android||apple)&&<p className="iskin-ar-page__security">{
        !secure?'Для размещения откройте эту страницу на сайте по HTTPS.':
        apple||webXR?'Наведите камеру на пол или стол, дождитесь появления поверхности и разместите проекцию.':
        cameraAvailable?'В лёгком режиме Искин остаётся в центре кадра. Камера работает только на вашем устройстве.':
        'В этом браузере нет доступа к камере. Откройте страницу в Chrome.'
      }</p>}
      {android&&secure&&!fallback&&!camera&&<a className="iskin-ar-page__native-link" href={sceneViewerIntent()}>Разместить на поверхности через Google</a>}
      {!android&&!apple&&<div className="iskin-ar-page__desktop-invite"><QRCodeSVG value={getIskinArUrl().url} size={120} bgColor="#f4e7cc" fgColor="#142632" marginSize={2} /><div><h2><Smartphone size={20} aria-hidden="true" /> Откройте на телефоне</h2><p>Отсканируйте QR-код камерой смартфона. На компьютере можно рассмотреть проекцию ниже.</p></div></div>}
      {!camera&&<button type="button" className="iskin-ar-page__preview-button" onClick={()=>{
        if(preview) close();
        else {setMessage('');setMode('preview');}
      }}>{preview?'Вернуться к анимации':'Рассмотреть проекцию здесь'}</button>}
      <details className="iskin-ar-page__fallback">
        <summary>Как вызвать Искина?</summary>
        <p>На Android откройте страницу в Chrome, на iPhone или iPad в Safari. Нажмите «Вызвать Искина в камере» и разрешите доступ к камере. Для размещения на полу или столе устройство должно поддерживать AR.</p>
        <p>На Android можно выбрать лёгкий режим. Искин появится поверх изображения с камеры, без привязки к поверхности. Нажмите «Выключить камеру», чтобы вернуться к анимации.</p>
      </details>
    </section>
  </main>;
}
