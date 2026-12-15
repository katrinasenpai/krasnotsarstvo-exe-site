// Coordinates are in an 800 × 1000 orthographic view. Positive z faces the reader.
const pi = Math.PI;
const tau = pi * 2;
const { sin, cos } = Math;

function noise(n:number) {
  const x = sin(n * 13.716 + 1.937) * 43758.545;
  return x - Math.floor(x);
}

const radius = (y:number) => (y - 88) * .409 + 10;
const tiers = Array.from({length:22}, (_,i) => {
  const t = 1-i/22;
  const y = 93 + 706 * Math.pow(t,1.35);
  const r = radius(y);
  const count = 8 + Math.floor(t * 8);
  return Array.from({length:count}, (_,j) => {
    const n = i*43+j;
    return {
      y: y + (noise(n+58) - .5)*(8+t*28),
      length:(r+9) * (.93 + noise(n+42)*.19),
      angle:tau*(j + noise(n)*.32)/count + i*2.39,
      drop: 13 + r*(.065 + .12*noise(n+11)),
      texture: Math.floor(noise(n+172)*3),
    };
  });
});

const bulbs = Array.from({length:680},(_,i) => {
  const y = 115 + Math.sqrt(noise(i+67))*745;
  return { y, a:i*2.4, r:radius(y)*(.56+.44*noise(i+68)), size:.88+noise(i)*1.75 };
});

// Reuse a single glow texture for the hundreds of lights in each rotation frame.
let bulb: HTMLCanvasElement | undefined;
function lamp(ctx:CanvasRenderingContext2D,x:number,y:number,r:number) {
  if(!bulb) {
    bulb=document.createElement('canvas');
    bulb.width=bulb.height=64;
    const c=bulb.getContext('2d')!;
    const glow=c.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(.105,'#fffbd9');
    glow.addColorStop(.15,'#ffd267');
    glow.addColorStop(.23,'#ffb32da0');
    glow.addColorStop(.53,'#ff8b1933');
    glow.addColorStop(1,'#ff840000');
    c.fillStyle=glow;
    c.fillRect(0,0,64,64);
  }
  ctx.drawImage(bulb,x-r*7,y-r*7,r*14,r*14);
}

// A painted sprig is attached to each radial limb. Draw back to front within each tier.
export function paintFir(canvas:HTMLCanvasElement, sprite:HTMLImageElement, rotation:number, lit:boolean) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  const k = canvas.width/800;
  ctx.setTransform(k,0,0,k,400*k,0);
  ctx.clearRect(-400,0,800,1000);
  const bark=ctx.createLinearGradient(-24,0,24,0);
  bark.addColorStop(0,'#80553a');
  bark.addColorStop(.24,'#3b2b21');
  bark.addColorStop(.6,'#110f13');
  bark.addColorStop(1,'#532f19');
  ctx.fillStyle=bark;
  ctx.beginPath();
  ctx.moveTo(-20,790);
  ctx.bezierCurveTo(-22,889,-16,916,-44,929);
  ctx.quadraticCurveTo(0,946,41,931);
  ctx.bezierCurveTo(21,914,21,866,20,790);
  ctx.fill();
  ctx.fillStyle='#071f20';
  ctx.beginPath();
  ctx.moveTo(0,92);
  ctx.lineTo(-265,850);
  ctx.quadraticCurveTo(0,890,265,850);
  ctx.fill();
  for(const tier of tiers) {
    const limbs=tier.map(b => ({...b, x:sin(b.angle+rotation),z:cos(b.angle+rotation)}));
    limbs.sort((a,b)=>a.z-b.z);
    for(const limb of limbs) {
      const {x,z,y,length,texture,drop} = limb;
      const dx = x*length;
      const dy = drop + z*length*.135;
      const width = Math.hypot(dx,dy);
      const thickness = (length*.205+15) * (.78+Math.abs(x)*.25);
      ctx.save();
      ctx.translate(0,y);
      ctx.scale(Math.sign(dx)||1,1);
      ctx.rotate(Math.atan2(dy,Math.abs(dx)));
      ctx.drawImage(sprite,0,texture*192,576,192,-6,-thickness*.42,width+6,thickness);
      ctx.restore();
      // Secondary fans attached to the tips facing the viewer fill the crown's near side.
      if(z>.14) {
        for(const side of [-1,1]) {
          ctx.save();
          ctx.translate(dx*.68, y+dy*.69);
          ctx.scale(side,1);
          ctx.rotate(.17 + .28*z - side*x*.21);
          const span = (length*.34+9)*z;
          ctx.drawImage(sprite,0,texture*192,576,192,-4,-span*.22,span,span*.55);
          ctx.restore();
        }
      }
    }
  }

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha=lit ? .76 : .27;
  for(const b of bulbs) {
    const a=b.a+rotation, z=cos(a);
    if(z<0)continue;
    lamp(ctx,sin(a)*b.r,b.y+.095*z*b.r,b.size);
  }
  // Each wire droops between successive points on a helix around the tree.
  for(let turn=0;turn<6;turn++) {
    const y0=136+turn*122;
    const steps=20+turn*11;
    let connected=false;
    const points=[];
    ctx.beginPath();
    for(let i=0;i<=steps*3;i++) {
      const a=i/(steps*3)*tau;
      const x=sin(a+rotation),z=cos(a+rotation);
      if(z<0) {connected=false; continue;}
      const y=y0 + i/(steps*3)*122;
      const r=radius(y)*.91;
      const px=x*r;
      const py=y + z*r*.105 + (1-cos(a*5+turn*1.4))*(5+turn*1.6);
      if(connected)ctx.lineTo(px,py);
      else ctx.moveTo(px,py);
      connected=true;
      if(i%3===0 && i<steps*3)points.push({px,py,i,z});
    }
    ctx.lineWidth=1.05;
    ctx.globalAlpha=lit ? .8 : .55;
    ctx.strokeStyle='#ffcc78b0';
    ctx.stroke();
    for(const p of points) {
      ctx.globalAlpha=(lit ? .97 : .6)*(.62+.38*p.z);
      const r=(lit ? 2.15 : 1.15)*(1+.41*noise(p.i+turn*163));
      lamp(ctx,p.px,p.py,r);
    }
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
}

// Populate a hemisphere in alternating rows, leaving space for the handles above each ball.
export function ringPositions(level:number) {
  const rows = [[1,2,2,3,4],[1,2,3,3,4,5,6],[1,2,3,4,5,5,6,7,9]][level];
  const result: {a:number; y:number; r:number; width:number}[] = [];
  for(let row=0;row<rows.length;row++) {
    const count=rows[row];
    const y=202-level*10 + row*(590+level*14)/(rows.length-1);
    const reach=count===2 ? .65 : count===3 ? .79 : count===4 ? .86 : .91;
    for(let i=0;i<count;i++) {
      const x=count===1?0:(2*i/(count-1)-1)*reach;
      const slot=result.length;
      result.push({
        a:Math.asin(x)+.047*sin(row*5+.9),
        y:y+sin(slot*11.3)*10,
        r:radius(y)*.98,
        width:[87,65,49][level]*(1+.045*cos(slot*7.7)),
      });
    }
  }
  // With only a handful of visitors spread their wishes throughout the tree.
  if(!level) return [0,3,7,9,11,1,2,4,5,6,8,10].map(i=>result[i]);
  return result;
}

export const rings = [0,1,2].map(ringPositions);

export function position(slot:ReturnType<typeof ringPositions>[number], rotation:number) {
  const a=slot.a+rotation;
  const z=cos(a);
  return {
    x:50 + sin(a)*slot.r/8,
    y:(slot.y + .1*slot.r*z)/10,
    width:slot.width*(.78+.22*z)/8,
    opacity:Math.max(0,Math.min(1,z*5)),
  };
}
