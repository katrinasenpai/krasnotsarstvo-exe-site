import ts from 'typescript';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const modules = {};
for (const name of ['characters', 'quiz']) {
  const code = ts.transpileModule(await readFile(`src/data/${name}.ts`, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const context = {exports:{},require: id => modules[id.replace('./','')]};
  vm.runInNewContext(code, context);
  modules[name] = context.exports;
}
const {quizTypes, quizResults, quizQuestions, scoreAnswers} = modules.quiz;
const reached = new Set(); let ties = 0;
const examplePaths = {};
for(let n = 0; n < 5 ** quizQuestions.length; n++) {
  let code=n; const answers=quizQuestions.map(() => {const value=code%5; code=Math.floor(code/5);return value;});
  const winners=scoreAnswers(answers);
  assert(winners.length>0);
  if(winners.length>1) ties++;
  else { reached.add(winners[0]); examplePaths[winners[0]] ||= answers; }
}
assert.equal(reached.size,quizTypes.length,'Every result must be reachable without a tie');
const places=JSON.parse(await readFile('src/data/atlas.json','utf8'));
assert.equal(places.length,36); assert.equal(places.filter(p=>p.library).length,14);
assert.equal(new Set(places.map(p=>p.id)).size,36);
for(const p of places) for(const ref of [p.landmark,p.real_info.image,p.fantasy_info.image,p.real_info.mobileImage,p.fantasy_info.mobileImage]) assert((await stat(`public${ref}`)).size>0,ref);
for(const c of modules.characters.charactersData) for(const ref of [c.image,...(c.variants||[]).map(v=>v.src)]) assert((await stat(`public${ref}`)).size>0,ref);
for(const id of quizTypes) assert(quizResults[id]?.desc && quizResults[id]?.img,id);
const glb=await readFile('public/ar/iskin-projection-billboard.glb');
assert.equal(glb.toString('utf8',0,4),'glTF');
const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const motion = await import('../src/data/projection-motion.mjs');
assert.deepEqual(model.images.map(image=>image.name),['Poses','Leaf']);
assert.equal(model.materials.length,2,'Only two transparent surfaces in Scene Viewer');
assert.equal(model.meshes.length,2);
for(const pose of motion.poses) {
  const bone=model.nodes.findIndex(n=>n.name===pose+'Low');
  assert(model.animations[0].channels.some(channel=>channel.target.node===bone && channel.target.path==='scale'),pose+' is animated');
}
assert.equal(model.skins.length,1,'Projection and turning leaf use a native skeletal animation');
assert(model.animations[0].samplers.every(s=>s.interpolation==='LINEAR'));
assert(model.animations.length>0);
assert.equal(glb.readUInt32LE(8),glb.length,'GLB declared length');
const binaryStart=28+glb.readUInt32LE(12);
for(const view of model.bufferViews) assert(binaryStart+(view.byteOffset||0)+view.byteLength<=glb.length,'GLB buffer range');
for(const image of model.images) {
  const view=model.bufferViews[image.bufferView];
  assert.equal(glb.subarray(binaryStart+view.byteOffset,binaryStart+view.byteOffset+8).toString('hex'),'89504e470d0a1a0a','Embedded PNG frame');
}
assert(model.materials.every(material=>material.alphaMode==='BLEND'),'Projection retains translucent light');
assert(glb.length<1_000_000,'AR mobile download budget');
const usdz=await readFile('public/ar/iskin-projection-billboard.usdz');
assert.equal(usdz.readUInt32LE(0),0x04034b50,'USDZ archive');
const entries=[];
for(let offset=0;usdz.readUInt32LE(offset)===0x04034b50;) {
  const nameEnd=offset+30+usdz.readUInt16LE(offset+26);
  const dataStart=nameEnd+usdz.readUInt16LE(offset+28);
  const name=usdz.toString('utf8',offset+30,nameEnd);
  assert.equal(dataStart%64,0,'Quick Look alignment for '+name);
  assert.equal(usdz.readUInt16LE(offset+8),0,'Stored entry '+name);
  if(entries.length===0) assert.equal(usdz.toString('ascii',dataStart,dataStart+8),'PXR-USDC');
  entries.push(name);
  offset=dataStart+usdz.readUInt32LE(offset+18);
}
assert.deepEqual(entries,['projection.usdc',...[...motion.poses,'Leaf'].map(name=>'textures/'+name+'.png')]);
assert(usdz.length<1_000_000,'Quick Look mobile download budget');
const config=ts.readConfigFile('tsconfig.app.json',ts.sys.readFile);
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,'.');
const program=ts.createProgram(parsed.fileNames,parsed.options);
const diagnostics=ts.getPreEmitDiagnostics(program);
const legacy=diagnostics.filter(d=>d.file?.fileName.replaceAll('\\','/').endsWith('/SplashCursor.tsx'));
const current=diagnostics.filter(d=>!legacy.includes(d));
if(current.length) { console.error(ts.formatDiagnosticsWithColorAndContext(current,{getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:f=>f,getNewLine:()=> '\n'})); process.exitCode=1; }
console.log(JSON.stringify({locations:places.length,libraries:14,characters:modules.characters.charactersData.length,quizQuestions:quizQuestions.length,quizResults:reached.size,pathsChecked:5**quizQuestions.length,ties,arPoses:motion.poses.length,arMaterials:model.materials.length,typeErrorsOutsideLegacy:current.length,existingSplashCursorTypeErrors:legacy.length,examplePaths},null,2));
await mkdir('tmp',{recursive:true});
await writeFile('tmp/quiz-paths.json',JSON.stringify(examplePaths));
