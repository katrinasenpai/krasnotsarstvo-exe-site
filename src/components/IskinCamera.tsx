import { useEffect, useRef, useState } from 'react';
import { IskinProjection } from './IskinProjection';

// Lightweight overlay for Android browsers without surface tracking. Frames
// go directly from the local camera to the video element, with no recording.
export function IskinCamera({onClose}: {onClose: (message?: string) => void}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let active = true;
    let stream: MediaStream | undefined;
    const stop = () => {
      active = false;
      stream?.getTracks().forEach(track => track.stop());
      element.srcObject = null;
    };
    const close = () => { stop(); onClose(); };
    const hidden = () => { if (document.hidden) close(); };
    const open = async () => {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: {facingMode: {ideal: 'environment'}, width: {ideal: 960}, height: {ideal: 720}},
          audio: false,
        });
        if (!active) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }
        stream = camera;
        camera.getVideoTracks()[0]?.addEventListener('ended', close);
        element.srcObject = camera;
        await element.play();
        if (active) setReady(true);
      } catch (error) {
        if (!active) return;
        stop();
        onClose(error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'Нет доступа к камере. Разрешите его в настройках сайта или посмотрите проекцию без камеры.'
          : 'Камера недоступна. Закройте другие приложения с камерой и откройте эту страницу в Chrome.');
      }
    };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', close);
    void Promise.resolve().then(() => { if (active) void open(); });
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', close);
      stream?.getVideoTracks()[0]?.removeEventListener('ended', close);
      stop();
    };
  }, [onClose]);

  return <>
    <video ref={video} className="iskin-ar-page__camera" muted playsInline aria-hidden="true" />
    <IskinProjection eager />
    {!ready && <p className="iskin-ar-page__camera-pending" role="status">Открываем камеру…</p>}
  </>;
}
