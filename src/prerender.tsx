import { renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import IskinArPage from './components/IskinArPage';
import BookOraclePage from './components/BookOraclePage';
import NewYearPage from './components/NewYearPage';
import { pages, newYearPath } from './data/sitePages';
import heroMobile from './assets/backgrounds/hero-bg-mobile.webp';
import heroDesktop from './assets/backgrounds/hero-bg.webp';
export { pages, siteOrigin, pageTags } from './data/sitePages';
export { renderPageHead } from './data/renderPageHead';

export function earlyImage(path: string) {
  if (path !== '/' && path !== newYearPath) return '';
  const [cutoff, small, large] = path === '/'
    ? [700, heroMobile, heroDesktop] as const
    : [720, '/winter/festival-hall-small.webp', '/winter/festival-hall.webp'] as const;
  return renderToStaticMarkup(<>
    <link rel="preload" as="image" media={`(max-width: ${cutoff}px)`} href={small} {...{fetchpriority:'high'}} />
    <link rel="preload" as="image" media={`(min-width: ${cutoff+1}px)`} href={large} {...{fetchpriority:'high'}} />
  </>);
}

export function renderPage(path: string) {
  if (path === newYearPath) return renderToStaticMarkup(<NewYearPage />);
  if (path === pages[1].path) return renderToStaticMarkup(<IskinArPage />);
  if (path === pages[2].path) return renderToStaticMarkup(<BookOraclePage />);
  return renderToStaticMarkup(<App />);
}
