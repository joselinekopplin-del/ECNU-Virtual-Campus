import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const dir=process.env.OUT||'screenshots'
const meta=JSON.parse(readFileSync(dir+'/index.json','utf8'))
const items=meta.frames
if(!items.every(x=>existsSync(dir+'/'+x.src))||items.length!==30)throw Error('Expected 30 rendered frames')
const getTime=v=>String(Math.floor(v)).padStart(2,'0')+':'+String(Math.round((v%1)*60)).padStart(2,'0')
const mode={walk:'步行',orbit:'俯瞰',fly:'飞行',tour:'自动导览'}
const cells=items.map((r,i)=>`<button type="button" data-n="${i}" aria-label="放大${r.title}"><img src="${r.src}" alt="${r.title}" loading="${i>4?'lazy':'eager'}"><span><b>${String(i+1).padStart(2,'0')}</b>${r.title}</span><small>${mode[r.mode]} · ${r.season} · ${r.weather} · ${getTime(r.hour)}</small></button>`).join('\n')
const html=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>闵行校区 · 实机截图库</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f6f3;color:#252328;font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif}
header,main,footer{max-width:1540px;padding:0 clamp(20px,4vw,72px);margin:0 auto}
header{display:flex;flex-wrap:wrap;align-items:center;gap:18px;justify-content:space-between;margin-block:48px 26px}
h1{font-size:clamp(23px,2.3vw,32px);font-weight:660;margin:0 0 6px}
p{color:#69666b;margin:0;font-size:14px}
a{color:#9f233f}header a{text-decoration:none;background:#a52240;color:white;padding:11px 19px;border-radius:28px;font-size:14px;font-weight:610}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,355px),1fr));gap:23px}
button{font:inherit;cursor:pointer;background:white;color:inherit;border:0}
main button{padding:0 0 18px;text-align:left;overflow:hidden;border-radius:20px;box-shadow:0 2px 10px #27211e0c;transition:transform .18s}
main button:hover{transform:translateY(-3px)}
button img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
button span{display:block;margin:15px 17px 6px;font-weight:580}
button b{margin-right:11px;color:#a52240;font:600 13px 'Segoe UI',sans-serif}
button small{display:block;color:#77747b;font-size:12px;margin-left:44px}
footer{margin-block:34px;font-size:12px;color:#67646b}
dialog{margin:auto;padding:0;border:0;border-radius:20px;background:#19191b;color:white;max-width:min(96vw,1700px);max-height:96dvh;overflow:auto}
dialog::backdrop{background:#151417d9}
dialog img{display:block;max-width:100%;max-height:82dvh;margin:auto;object-fit:contain}
dialog div{display:flex;align-items:center;gap:10px;padding:12px 16px}dialog strong{font-weight:500;flex:1}dialog button{padding:8px 13px;background:#ffffff18;color:#fff;border-radius:20px}
@media(max-width:600px){dialog div{font-size:12px;gap:5px}dialog button{padding:6px 9px}}
</style></head>
<body><header><div><h1>华东师范大学闵行校区 · 实机截图库</h1><p>ECNU Virtual Campus　·　${items.length} 个视角　·　${meta.width} × ${meta.height}　·　点击图片查看大图</p></div>
<a href="http://127.0.0.1:5188/">进入本机三维校园 ↗</a></header>
<main>${cells}</main>
<footer>本页为浏览器实际运行截图。进入实时场景前，请先运行项目中的“启动数字校园.cmd”。图书馆实拍授权见 <a href="../docs/PHOTO_LICENSES.md">照片署名表</a>。地图数据 © OpenStreetMap 贡献者。</footer>
<dialog><img alt=""><div><strong></strong><button data-dir="-1">上一张</button><button data-dir="1">下一张</button><button id="close">关闭</button></div></dialog>
<script>
 const buttons=[...document.querySelectorAll('main button')],d=document.querySelector('dialog')
 let n=0
 function show(i){n=(i+buttons.length)%buttons.length;const src=buttons[n].querySelector('img');d.querySelector('img').src=src.src;d.querySelector('img').alt=src.alt;d.querySelector('strong').textContent=(n+1)+' / '+buttons.length+'　'+src.alt;if(!d.open)d.showModal()}
 buttons.forEach((b,i)=>b.onclick=()=>show(i));d.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>show(n+(+b.dataset.dir)))
 document.getElementById('close').onclick=()=>d.close()
 document.addEventListener('keydown',e=>{if(!d.open)return;if(e.key==='ArrowLeft')show(n-1);if(e.key==='ArrowRight')show(n+1)})
</script>
</body></html>`
writeFileSync(dir+'/index.html',html,'utf8')
console.log(items.length,'screenshots indexed')
