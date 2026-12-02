async function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

// Keep words together where possible, including a fallback for a long unbroken caption.
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/u)) {
    if (line && ctx.measureText(line + ' ' + word).width <= width) {
      line += ' ' + word;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const letter of word) {
      if (line && ctx.measureText(line + letter).width > width) {
        lines.push(line);
        line = '';
      }
      line += letter;
    }
  }
  return [...lines, line];
}

async function postcardCanvas() {
  await document.fonts.load('70px Kereru', 'С Новым годом!').catch(() => []);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return ctx;
}

function png(ctx: CanvasRenderingContext2D): Promise<Blob> {
  return new Promise((resolve, reject) => ctx.canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png'));
}

export const ballWidthPercent = 11.5;
export const defaultGreeting = 'С Новым годом!';

// The live preview and PNG share a 270px footer below the lowest branch.
export function paintGreeting(ctx: CanvasRenderingContext2D, greeting: string) {
  const { width, height } = ctx.canvas;
  const paragraphs = greeting.split(/\n/).map(s => s.trim()).filter(Boolean);
  if (paragraphs.length > 4) paragraphs.splice(3, Infinity, paragraphs.slice(3).join(' '));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let size = 76; size >= 16; size -= 2) {
    ctx.font = `${size}px Kereru, Georgia, serif`;
    const groups = paragraphs.map(p => wrap(ctx, p, 956));
    const step = size * 1.16;
    const block = step * groups.reduce((count, lines) => count + lines.length, 0);
    if (block > 204 && size > 16) continue;
    // Balance automatic wraps without introducing extra lines or splitting short words.
    const lines = groups.flatMap((rows, i) => {
      if (rows.length === 1) return rows;
      const paragraph = paragraphs[i];
      let low = Math.max(...paragraph.split(/\s+/u).map(word => ctx.measureText(word).width));
      let high = 956;
      while (high - low > 4) {
        const mid = (low + high) / 2;
        if (wrap(ctx, paragraph, mid).length > rows.length) low = mid;
        else high = mid;
      }
      return wrap(ctx, paragraph, high);
    });
    const center = height - Math.max(85, 28 + block / 2);
    const top = height - (lines.length > 1 ? 270 : 220);
    const shade = ctx.createLinearGradient(0, top, 0, height);
    shade.addColorStop(0, 'rgba(7,19,36,0)');
    if (lines.length > 1) shade.addColorStop(.23, 'rgba(7,19,36,.78)');
    shade.addColorStop(1, '#071324');
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = shade;
    ctx.fillRect(0, top, width, height - top);
    ctx.fillStyle = '#ffe7b5';
    ctx.shadowColor = '#071324';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    lines.forEach((line, i) => ctx.fillText(line, width/2, center + (i - (lines.length-1)/2)*step, 956));
    break;
  }
  ctx.restore();
}

export async function treePostcard(placements: {scene: string; x: number; y: number}[], greeting = defaultGreeting) {
  const [ctx, tree, balls] = await Promise.all([
    postcardCanvas(),
    loadImage('/winter/tree.webp'),
    Promise.all(placements.map(({scene}) => loadImage(`/winter/ball-${scene}-small.webp`))),
  ]);
  const { width, height } = ctx.canvas;
  ctx.drawImage(tree, 0, 0, width, height);
  ctx.shadowColor = '#071324';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  const size = width * ballWidthPercent / 100;
  placements.forEach(({x,y}, i) => {
    const h = size * balls[i].naturalHeight / balls[i].naturalWidth;
    ctx.drawImage(balls[i], x*width/100-size/2, y*height/100-h/2, size, h);
  });
  paintGreeting(ctx, greeting);
  return png(ctx);
}

export async function winterPostcard(scene: string, memory: string): Promise<Blob> {
  const [ctx, paper, ball] = await Promise.all([
    postcardCanvas(),
    loadImage('/winter/postcard.webp'),
    loadImage(`/winter/ball-${scene}.webp`),
  ]);
  ctx.drawImage(paper, 0, 0, 1080, 1350);
  ctx.fillStyle = '#e5c487';
  ctx.fillRect(537, 0, 5, 62);
  ctx.drawImage(ball, 264, 47, 552, 666);

  ctx.fillStyle = '#842738';
  ctx.font = '66px Kereru, Georgia, serif';
  ctx.fillText('С Новым годом!', 540, 838, 710);
  ctx.fillStyle = '#3e292b';
  for (let size = 52; size >= 20; size--) {
    ctx.font = `${size}px Georgia, serif`;
    const lines = wrap(ctx, memory, 825);
    const step = size * 1.22;
    if (step * lines.length > 226 && size > 20) continue;
    lines.forEach((line, i) => ctx.fillText(line, 540, 1006 + (i - (lines.length - 1) / 2) * step, 825));
    break;
  }
  ctx.font = '30px Kereru, Georgia, serif';
  ctx.fillStyle = '#765225';
  ctx.fillText('КрасноЦарство · 2026', 540, 1157);
  return png(ctx);
}
