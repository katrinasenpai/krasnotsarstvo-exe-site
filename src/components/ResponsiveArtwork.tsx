import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
  mobile: string;
  desktop: string;
  breakpoint?: number;
  pictureClass?: string;
};

// WebKit can fetch the img fallback while React is still assembling the picture.
// Both sources remain in the DOM to handle rotation and window resizing.
export function ResponsiveArtwork({ mobile, desktop, breakpoint = 700, pictureClass, ...props }: Props) {
  const media = '(max-width: ' + breakpoint + 'px)';
  const useMobile = typeof window !== 'undefined' && window.matchMedia(media).matches;
  return <picture className={pictureClass}>
    <source media={media} srcSet={mobile} />
    <source srcSet={desktop} />
    <img {...props} src={useMobile ? mobile : desktop} />
  </picture>;
}
