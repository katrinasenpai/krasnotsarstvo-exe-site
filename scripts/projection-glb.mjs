import { meshes, names, keys } from './projection-rig.mjs';
import sharp from 'sharp';
const pad=(b,fill=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,fill)]);

// Scene Viewer has a small budget for transparent materials. Use one padded
// atlas for all poses, and a separate surface for the turning page.
async function packPoses(textures) {
  const width=1024, height=2048;
  const atlas={name:'Poses',points:[],uv:[],joints:[],weights:[],indices:[]};
  const tiles=[];
  const leaf=meshes[meshes.length-1];
  for(const [i,m] of meshes.slice(0,-1).entries()) {
    const left=42+(i%2)*512, top=24+Math.floor(i/2)*672;
    const texture=textures.find(t=>t.name===m.name);
    const meta=await sharp(texture.png).metadata();
    if(meta.width!==428 || meta.height!==618 || top+meta.height>=height) throw new Error('Invalid pose tile '+m.name);
    tiles.push({input:texture.png,left,top});
    const offset=atlas.points.length;
    for (const attr of ['points','joints','weights']) atlas[attr].push(...m[attr]);
    atlas.indices.push(...m.indices.map(n=>n+offset));
    atlas.uv.push(...m.uv.map(([u,v])=>[(left+u*meta.width)/width,(top+v*meta.height)/height]));
  }
  const png=await sharp({create:{width,height,channels:4,background:'#00000000'}})
    .composite(tiles).png({palette:true,colours:256,dither:0,compressionLevel:9}).toBuffer();
  const paper=await sharp(textures.find(t=>t.name===leaf.name).png).resize(256,64,{fit:'fill'}).png().toBuffer();
  return {surfaces:[atlas,leaf],images:[{name:atlas.name,png},{name:leaf.name,png:paper}]};
}

export async function createGlb(frames) {
  const {surfaces,images:textures}=await packPoses(frames);
  const buffers=[],bufferViews=[],accessors=[];
  let size=0;
  function view(bytes,target) {
    bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length,target});
    const block=pad(bytes); size+=block.length; buffers.push(block); return bufferViews.length-1;
  }
  function accessor(values,type,componentType=5126,bounds=false,target) {
    const Typed=componentType===5126?Float32Array:componentType===5121?Uint8Array:Uint16Array;
    const flat=values.flat(), data=new Typed(flat), bufferView=view(Buffer.from(data.buffer),target);
    const entry={bufferView,type,componentType,count:values.length};
    if(bounds) {
      const n=flat.length/values.length;
      for(const [key,fn] of [['min',Math.min],['max',Math.max]])
        entry[key]=Array.from({length:n},(_,i)=>fn(...data.filter((_,j)=>j%n===i)));
    }
    accessors.push(entry); return accessors.length-1;
  }
  const vertices=(values,type,componentType=5126,bounds=false)=>accessor(values,type,componentType,bounds,34962);
  const primitives=surfaces.map((m,i)=>({name:m.name,primitives:[{
    attributes:{
      POSITION:vertices(m.points,'VEC3',5126,true),
      NORMAL:vertices(m.points.map(()=>[0,0,1]),'VEC3'),
      TEXCOORD_0:vertices(m.uv,'VEC2'),
      JOINTS_0:vertices(m.joints.map((ids,j)=>ids.map((id,k)=>m.weights[j][k]?id:0)),'VEC4',5121),
      WEIGHTS_0:vertices(m.weights,'VEC4')
    },
    indices:accessor(m.indices,'SCALAR',5123,false,34963),material:i,
  }]}));
  const images=textures.map(({name,png})=>({name,mimeType:'image/png',bufferView:view(png)}));
  const input=accessor(keys.map(k=>k.time),'SCALAR',5126,true), samplers=[],channels=[];
  for(const [i] of names.entries()) for(const path of ['translation','scale']) {
    const values=keys.map(k=>k.bones[i][path]);
    if(values.every(v=>v.every((x,j)=>x===values[0][j]))) continue;
    channels.push({sampler:samplers.length,target:{node:i+1,path}});
    samplers.push({input,output:accessor(values,'VEC3'),interpolation:'LINEAR'});
  }
  const nodeIndices=names.map((_,i)=>i+1);
  const meshNodes=surfaces.map((m,i)=>({name:m.name,mesh:i,skin:0}));
  const inverseBindMatrices=accessor(names.map(()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),'MAT4');
  const doc={asset:{version:'2.0',generator:'КрасноЦарство'},extensionsUsed:['KHR_materials_unlit'],
    scene:0,scenes:[{nodes:[0,...surfaces.map((_,i)=>1+names.length+i)]}],
    nodes:[{name:'Projection rig',children:nodeIndices},...names.map((name,i)=>({name,...keys[0].bones[i]})),...meshNodes],
    skins:[{skeleton:0,joints:nodeIndices,inverseBindMatrices}],meshes:primitives,images,
    materials:textures.map(({name},i)=>({name,doubleSided:true,alphaMode:'BLEND',extensions:{KHR_materials_unlit:{}},
      pbrMetallicRoughness:{baseColorTexture:{index:i},metallicFactor:0,roughnessFactor:1}})),
    samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],
    textures:images.map((_,source)=>({source,sampler:0})),animations:[{name:'Reading the virtual book',samplers,channels}],
    accessors,bufferViews,buffers:[{byteLength:size}]};
  const json=pad(Buffer.from(JSON.stringify(doc)),32), bin=Buffer.concat(buffers);
  const header=Buffer.alloc(20), binHeader=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
  header.writeUInt32LE(json.length,12);header.write('JSON',16);
  binHeader.writeUInt32LE(bin.length);binHeader.write('BIN',4);
  return Buffer.concat([header,json,binHeader,bin]);
}
