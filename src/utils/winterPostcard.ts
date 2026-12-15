import { ornamentUrl, sceneNames, sceneWorld } from './treeBranches';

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

async function postcardCanvas(height = 1350) {
  await document.fonts.load('70px Kereru', 'С Новым годом!').catch(() => []);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = height;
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

export const defaultGreeting = 'С Новым годом!';

// The preview, download and share sheet all use this exact PNG.
export async function winterPostcard(scene: string, memory: string, signature: string): Promise<Blob> {
  const [ctx, paper, ball] = await Promise.all([
    postcardCanvas(),
    loadImage('/winter/postcard.webp'),
    loadImage(ornamentUrl(scene, true)),
  ]);
  ctx.drawImage(paper, 0, 0, 1080, 1350);
  ctx.fillStyle = '#e5c487';
  ctx.fillRect(538, 0, 4, 59);
  ctx.save();
  ctx.shadowColor = '#040b21';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  ctx.drawImage(ball, 320, 52, 440, 531);
  ctx.fillStyle = '#ffdf9a';
  ctx.font = '56px Kereru, Georgia, serif';
  ctx.fillText((sceneNames.get(scene) ?? '').replace(/\u00ad/g,''),540,637,820);
  ctx.fillStyle = '#fff2d6';
  ctx.font = '34px Georgia, serif';
  ctx.fillText(sceneWorld(scene),540,705,750);
  ctx.restore();

  const message = memory.trim()===defaultGreeting ? '' : memory.trim();
  const author = signature.trim();
  ctx.fillStyle = '#842738';
  ctx.font = '72px Kereru, Georgia, serif';
  ctx.fillText(defaultGreeting,540,message?851:author?945:982,760);
  ctx.fillStyle = '#34202b';
  if(message) {
    const available = author ? 226 : 284;
    for(let size=53; size>=20; size--) {
      ctx.font = `${size}px Georgia, serif`;
      const lines = wrap(ctx,message,866);
      const step = size*1.19;
      if(step*lines.length>available && size>20)continue;
      lines.forEach((line,i)=>ctx.fillText(line,540,898+available/2+(i-(lines.length-1)/2)*step,866));
      break;
    }
  }
  if(author) {
    ctx.fillStyle='#75232a';
    ctx.font='italic 43px Georgia, serif';
    ctx.fillText(author,540,message?1168:1050,790);
  }
  return png(ctx);
}
