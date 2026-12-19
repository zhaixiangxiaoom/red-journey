'use strict';
// 从红金版源码只读构建独立橙色单文件。无外部依赖。
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const bytes=file=>fs.readFileSync(path.join(root,file));
const read=file=>bytes(file).toString('utf8');
const out=path.join(root,'红豆党建考核-橙光版.html');
const scripts=[], sheets=[], images=new Map();
const art={
  'desktop-wallpaper':'orange/wallpaper.png', 'great-wall':'orange/dawn.png',
  annual:'orange/annual.png', laurel:'orange/laurel.png', compass:'orange/compass.png',
  community:'orange/community.png', hongdou:'assets/hongdou.png', inscription:'assets/inscription.png'
};
const keyOf=file=>path.parse(file).name;
function image(key){
  if(!images.has(key)) images.set(key,'data:image/png;base64,'+bytes(art[key]).toString('base64'));
  return images.get(key);
}
function swap(code,a,b){
  assert(code.includes(a),'Missing template: '+a);
  return code.replaceAll(a,b);
}
const colors={
  // 与面板底色配套的插画山脊、卡片和奖章
  bd3020:'fb9d2b',ff8442:'ffbb54',f4ac47:'ffdc8c',d6391e:'ff8922', '7d0719':'b43906',
  f3843b:'f69c2b',cb331e:'ef7115',bd211c:'e05a0a',b12a1e:'b6410c',
  '9e1b18':'be4309',c83626:'f46c04',ff7437:'ffb52f',db2f20:'ff7603','9f1021':'c74304',
  // 统计图的分类颜色保留区分度
  b82a28:'ed6508',e4a247:'ffb334','537e7a':'796051',
  '368c7e':'ff8c0b','9cc5ac':'ffbd66','34766d':'ea6d04',c3d5cd:'f1d9bd',
  '8e0c17':'973809',ff5034:'ffab2a',d72218:'fc6e0a',bc271c:'cc4700','98131a':'a43800',
  e63324:'fd6700',ae1717:'c44400',df2c1c:'e96500',ab1d13:'bf4100',
  // 活动记录及年度趋势
  '195e57':'854110','246961':'994006','296c62':'ac4c09',e6f2ed:'fff1dd',f4faf7:'fffbf4',
  '4d9185':'ff8503',e7f3ef:'fff1da',d6e9e5:'ffdaab','235f55':'8d4009','45675f':'6c452c',
  '59706a':'74563e','498779':'e79550','36766a':'f0862b',cfdfd7:'edd8bf','396156':'74432d',
  e7f4ed:'ffeacb',f0f7f1:'fff8ed','357a68':'ed8b15'
};
function palette(source){
  return source.replace(/#([\da-f]{6})([\da-f]{2})?\b/gi,(all,hex,alpha='')=>{
    if(colors[hex])return '#'+colors[hex]+alpha;
    // 旧版细小的红色标记和半透明阴影过渡到深橙。国旗色和反馈状态单独保留。
    if(hex==='d01313')return all;
    const [r,g,b]=hex.match(/../g).map(n=>parseInt(n,16));
    if(r-g>60 && g-b<40 && r>b+58 && g<90) {
      const amber=[Math.min(255,r+6),Math.round(.412*r+.28*g),Math.round(.41*b)];
      return '#'+amber.map(n=>n.toString(16).padStart(2,'0')).join('')+alpha;
    }
    return all;
  });
}
function prepare(src){
  let s=read(src);
  if(src==='demo.js')s=swap(s,'showingAssessment ? "党建考核" : "红豆 · 党建考核提醒"','showingAssessment ? "红豆党建考核 · 橙光版" : "红豆桌面 · 橙光版"');
  if(src==='workflow.js')s=swap(s,'hongdou-assessment-demo-v1','hongdou-orange-assessment-demo-v1');
  if(src==='workflow.js'||src==='observatory.js')s=palette(s);
  if(src==='projection.js'){
    s=swap(s,'81,239,248','255,153,31');
    s=swap(s,'210,255,255','255,244,208');
  }
  if(src==='assessment-cover.js'){
    s=swap(s,"'#ff5116','#ffc169','#a4080c','#fc2903','#8a040d','#db1309','#94070a','#ff481a','#cc1309','#ff4008'",
      "'#ff8908','#ffcf7c','#cf4200','#ff7a05','#b73603','#ea5803','#a92a04','#ff9a0c','#c34005','#ff720a'");
  }
  if(src==='emblem.js'){
    // 在着色器中分别给星徽、金边和两层动态丝绸着色
    s=swap(s,'vec3(.25,.002,.02),vec3(1.14,.055,.009)','vec3(.51,.085,.005),vec3(1.14,.305,.004)');
    s=swap(s,'vec3(.82,.23,.05)','vec3(.85,.43,.065)');
    s=swap(s,'vec3(.24,.001,.028),vec3(1.03,.045,.024)','vec3(.68,.142,.009),vec3(1.05,.465,.007)');
    s=swap(s,'vec3(1.,.34,.15)','vec3(1.,.68,.29)');
    s=swap(s,'c*=1.-.21*level','c*=1.-.085*level');
    s=swap(s,'small?-2.92:-1.22','small?-3.67:-1.80');
    s=swap(s,'small?.49:.81','small?.48:.74');
    s=swap(s,'anchorX=small?0:span*.216','anchorX=small?0:span*.18');
    s=swap(s,'anchorY=small?2.24:.42','anchorY=small?2.32:.72');
    s=swap(s,'8,.66)','8,.31)');
  }
  if(src==='assessment-cover.js'){
    s=swap(s,'small?.5:.716','small?.5:.68');
    s=swap(s,'small?.276:.458','small?.268:.428');
  }
  new vm.Script(s,{filename:src});
  return s;
}
let html=read('index.html').replace('<title>红豆 · 党建考核提醒</title>','<meta name="theme-color" content="#ff8502"><title>红豆党建考核 · 橙光版</title>');
html=swap(html,'stop-color="#fffae6"','stop-color="#ff9800"');
html=swap(html,'stop-color="#f7ae44"','stop-color="#e84a03"');
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
  sheets.push(palette(read(file)));return '';
}).replace(/<script[^>]*\ssrc="([^"]+)"[^>]*><\/script>/g,(_,file)=>{
  scripts.push(prepare(file));return '';
});
assert.equal(sheets.length,4);
assert.equal(scripts.length,8);
sheets.push(read('orange/theme.css'));
const css=sheets.join('\n').replace(/url\(["']?(assets\/[^)'"]+)["']?\)/g,(_,file)=>{
  const key=keyOf(file);
  image(key);
  return 'var(--local-'+key+')';
});
let mascot=false;
html=html.replace(/src="(assets\/[^"]+)"/g,(_,file)=>{
  const key=keyOf(file);
  if(key==='hongdou'){if(mascot)return '';mascot=true}
  return 'src="'+image(key)+'"';
});
const backgrounds=Object.fromEntries([...images].filter(([name])=>!['inscription','hongdou'].includes(name)));
function init(artwork){
  const imgs=document.querySelectorAll('.mascot img');
  for(const img of imgs)if(!img.hasAttribute('src'))img.src=imgs[0].src;
  artwork.inscription=document.querySelector('#cover-title img').src;
  for(const [name,source] of Object.entries(artwork)){
    const binary=atob(source.split(',')[1]), raw=new Uint8Array(binary.length);
    for(let i=0;i<raw.length;i++)raw[i]=binary.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([raw],{type:'image/png'}));
    document.documentElement.style.setProperty('--local-'+name,'url("'+url+'")');
  }
}
scripts.unshift('('+init.toString()+')('+JSON.stringify(backgrounds)+');');
html=html.replace('</head>',()=>'<style>\n'+css+'\n</style></head>')
  .replace('</body>',()=>'\n<!-- '+read('assets/three.LICENSE.txt')+' -->\n'+scripts.map(s=>'<script>\n'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n')+'\n</body>');
assert(!/(?:src|href)="(?:assets|https?:)|url\(["']?assets\//.test(html));
assert.equal(images.size,8);
assert.equal((html.match(/<\/script>/g)||[]).length,scripts.length);
for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
for(const [name,url] of images)assert.equal(html.split(url).length,2,name);
assert(!html.includes('hongdou-assessment-demo-v1'));
assert(html.includes('hongdou-orange-assessment-demo-v1'));
assert(Object.keys(art).every(k=>images.has(k)));
fs.writeFileSync(out,html);
assert.equal(fs.readFileSync(out,'utf8'),html);
console.log('Orange offline HTML:',fs.statSync(out).size,'bytes,',images.size,'images,',scripts.length,'inline scripts');
