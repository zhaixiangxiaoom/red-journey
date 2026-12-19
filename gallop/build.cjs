'use strict';
// 使用已发布的橙光版作为只读模板，仅为奔马版替换封面、数据命名空间和标题。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const at=file=>path.join(__dirname,'..',file);
const read=file=>fs.readFileSync(at(file),'utf8').replace(/\r/g,'');
const uri=file=>fs.readFileSync(at(file)).toString('base64');
const source=read('红豆党建考核-橙光版.html');
const frames=read('gallop/sequence.json').trim();
const pack=JSON.parse(frames);
assert(pack.frames.length===80 && pack.frames.length===pack.feet.length);
const model=read('gallop/stride.js').replace('/* FRAMES */null',()=>frames)+'\n'+read('gallop/horse.js'),brush=read('gallop/brush.js'),camera=read('gallop/camera.js');
const original=uri('orange/dawn.png'),mountains=uri('gallop/rising-sun.png');
let html=source.replace(original,()=>mountains);
assert.notEqual(source===html,true);
let replaced=0;
html=html.replace(/<script>([\s\S]*?)<\/script>/g,(all,s)=>{
  if(s.includes('build/three.min.js')&&s.includes('THREE')){s=brush;replaced++}
  if(s.includes('function buildEmblem()')){s=model;replaced++}
  if(s.includes('emblem=buildEmblem()')){s=camera;replaced++}
  new vm.Script(s);
  return '<script>'+s+'</script>';
});
assert.equal(replaced,3);
assert(html.includes('function horseMotion()')&&html.includes('function paintGallop('));
html=html.replaceAll('橙光版','水墨奔马版').replaceAll('hongdou-orange-assessment-demo-v1','hongdou-gallop-assessment-demo-v1')
  .replace('aria-label="进入考核工作台"','aria-label="点击水墨奔马进入考核工作台"')
  .replaceAll('enter-star','enter-horse')
  .replace('class="assessment-cover" id="cover"','class="assessment-cover preparing" id="cover"')
  .replace('<canvas id="gl" aria-hidden="true"></canvas>',()=>'<div class="ink-scene" aria-hidden="true"><canvas class="approach"></canvas><canvas class="sweep"></canvas><div class="ink-horse"><canvas class="painted"></canvas></div></div>')
  .replaceAll(',#gl,#embers',',#embers')
  .replace('<div class="curtain" aria-hidden="true"></div>','<div class="curtain" aria-hidden="true"><canvas></canvas></div>')
  .replace('alt="党建考核 致远未来" fetchpriority="high"></h1>', 'alt="党建考核 致远未来" fetchpriority="high"><span class="ink-stamp" aria-hidden="true">奋进</span></h1>')
  .replace('</style>',()=>'\n'+read('gallop/cover.css')+'\n</style>');
assert(!/THREE|SkinnedMesh|WebGLRenderer|arabian\.json|buildEmblem|makeRunner\(/.test(html)&&!html.includes('hongdou-orange-assessment-demo-v1'));
assert(!/(?:src|href)="(?:assets|https?:)|url\(["']?assets\//.test(html));
assert.equal((html.match(/<\/script>/g)||[]).length,9);
assert.equal((html.match(/data:image\/png;base64,/g)||[]).length,8);
assert(!html.includes('/* FRAMES */null'));
fs.writeFileSync(at('红豆党建考核-奔马版.html'),html);
console.log('Ink painting offline build:',Buffer.byteLength(html),'bytes');
