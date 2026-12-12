// Capas das playlists com o mascote novo (gato de bandana), 12/12/2026.
// Títulos em Hubot Sans Black Condensed e apoio em Inter (mesma tipografia do site).
const { chromium } = require('playwright'); const path=require('path'); const fs=require('fs');
const D='/mnt/project-files/design/'; const u=f=>'file://'+f;
const FONT='/mnt/project-files/posts/armada-nao-havera-reves/assets/HubotSans-Black-Condensed.ttf';
const GATO=D+'gato-bandana-sticker-recorte.png';
const css=`@font-face{font-family:Hubot;src:url('${u(FONT)}')}*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1080px;overflow:hidden}
.c{position:relative;width:1080px;height:1080px;overflow:hidden;background-size:cover}
.gato{position:absolute;filter:drop-shadow(0 14px 18px rgba(0,0,0,.35))}
h1{font-family:Hubot;text-transform:uppercase;line-height:.88;position:absolute;left:70px;right:70px}
.s{position:absolute;left:72px;font:700 34px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase}`;
const pages={
 'capa-oficial':`<div class="c" style="background-image:url('${u(D+'textura-case-amarela.jpg')}')">
   <img class="gato" src="${u(GATO)}" style="width:600px;left:430px;top:46px;transform:rotate(-7deg)">
   <h1 style="bottom:150px;font-size:230px;color:#0C0C0C">Under<br>Brazil</h1>
   <div class="s" style="bottom:80px;color:#0C0C0C">Punk rock brazuca · oficial</div></div>`,
 'capa-A-preta':`<div class="c" style="background-image:url('${u(D+'textura-case-preta.jpg')}')">
   <img class="gato" src="${u(GATO)}" style="width:620px;left:410px;top:40px;transform:rotate(8deg)">
   <h1 style="bottom:150px;font-size:230px;color:#FFFBF4">Radar<br><span style="color:#F2C94C">Under</span></h1>
   <div class="s" style="bottom:80px;color:#FFFBF4">Nova geração do punk BR</div></div>`,
};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1080}});
for(const[n,h]of Object.entries(pages)){const t=path.join(__dirname,`_${n}.html`);fs.writeFileSync(t,`<html><head><meta charset="utf-8"><style>${css}</style></head><body>${h}</body></html>`);await p.goto(u(t));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.screenshot({path:path.join(__dirname,n+'.png')});await p.screenshot({path:path.join(__dirname,n+'.jpg'),type:'jpeg',quality:85});fs.unlinkSync(t);}
await b.close();})();
