// node test.js <partie|absent|salon|robots|codenames|loup|artiste> [chromium|webkit] [port] [adresse en ligne]   (voir README)
const fs=require('fs'),path=require('path'),http=require('http'),pw=require('playwright');
const [,,mode='partie',eng='chromium',port='8898',live]=process.argv,P=+port,OUT=process.env.OUT||'.';
const base=live||`http://127.0.0.1:${P}/`;
if(!live){
 const Aedes=require('aedes'),WS=require('ws');
 http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1)||'index.html';if(!fs.existsSync(path.join(__dirname,f))){r.statusCode=404;return r.end()}
  let b=fs.readFileSync(path.join(__dirname,f));if(f==='index.html')b=b.toString().replace(/const BROKERS=.*/,`const BROKERS=['ws://127.0.0.1:${P+1}','ws://127.0.0.1:${P+2}'];`);
  r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(b)}).listen(P);
 // deux relais, dont un lent : les messages arrivent en double et en retard, comme en vrai
 for(const [port,lag] of [[P+1,0],[P+2,1500]]){const a=Aedes({authorizePublish:(c,m,cb)=>lag?setTimeout(cb,lag,null):cb(null)});if(!lag)a.on('publish',m=>{if(/\/p\//.test(m.topic))spy(JSON.parse(m.payload))});const s=http.createServer().listen(port);
  new WS.Server({server:s}).on('connection',c=>{const d=WS.createWebSocketStream(c);d.on('error',()=>{});a.handle(d)})}
}
// Vérifie que personne ne reçoit un secret qui n'est pas pour lui
let spied=0;
function spy(v){const g=v.g;if(!g||v.phase==='end')return;spied++;const me=v.me.id,bad=t=>{if(!errs.includes('FUITE '+t))errs.push('FUITE '+t)};
 if(v.game==='codenames'&&g.col&&g.chief[g.team[me]]!==me&&g.col.some((c,i)=>c&&!g.shown[i]))bad('couleurs');
 if(v.game==='artiste'&&(g.fk&&g.word||!g.fk&&g.fake&&v.phase!=='faguess'))bad('faux artiste');
 if(v.game==='loup'&&(v.players.some(p=>p.alive&&p.role)||g.pack&&g.role!=='lg'||g.seer&&g.role!=='vo'||g.victim&&g.role!=='so'))bad('cartes')}
const errs=[],ok=(n,v)=>{console.log(v?'OK ':'RATE',n);if(!v)errs.push(n)};
let br;const ctxs=[];
async function phone(i){const c=await br.newContext({viewport:{width:375,height:720},hasTouch:true});ctxs.push(c);if(!live)await c.route(/googleapis|gstatic/,r=>r.abort());
 const p=await c.newPage();p.on('pageerror',e=>errs.push(i+': '+e.stack));p.setDefaultTimeout(15000);return p}
const click=(p,a)=>p.click(`[data-a="${a}"]`),shot=(p,n,o)=>p.screenshot({path:path.join(OUT,mode+'-'+n+'.png'),...o}),T=p=>p.textContent('#app');
async function host(p,n='Matéo'){await p.goto(base);await p.fill('#name',n);await click(p,'create');return(await p.textContent('.code')).trim()}
async function join(p,code,n){await p.goto(base+'#'+code);await p.fill('#name',n);await click(p,'join')}

async function partie(){
 const N=live?4:6,pg=await Promise.all([...Array(N).keys()].map(phone)),h=pg[0],code=await host(h);
 for(let i=1;i<N;i++){await join(pg[i],code,['','Léa','Tom','Tom','<b>Zoé','Hugo'][i]);await pg[i].waitForSelector('.code')}
 await h.waitForSelector(`text=${N} joueurs`);await shot(h,'lobby',{fullPage:true});
 for(let m=0;m<(live?2:3);m++){
  await click(h,'start');const words=[];
  for(const p of pg){await p.waitForSelector('text=Ton mot secret');await click(p,'peek');words.push(await p.textContent('.word'));if(!m&&p===h)await shot(p,'mot');await click(p,'seen')}
  console.log('manche',m+1,words.join(' | '));
  for(let g=0;g<250;g++){
   await h.waitForTimeout(live?400:100);if(/Classement/.test(await T(h)))break;
   if(m==1&&g==3){await h.reload();await h.waitForSelector('text=Manche 2');await pg[2].reload();await pg[2].waitForSelector('text=Manche 2');ok('rechargements en pleine partie',true)}
   for(const p of pg){
    if(await p.$('[data-a=said]')){if(!m)await shot(p,'indice');await p.click('[data-a=said]',{timeout:1500}).catch(()=>{})}
    if(await p.$('#guess')){await p.fill('#guess',m%2?'le '+words.filter(w=>!/White/.test(w)).sort((a,b)=>words.filter(x=>x==b).length-words.filter(x=>x==a).length)[0].toLowerCase():'zzz');await p.click('[data-a=guess]',{timeout:1500}).catch(()=>{})}
    const o=await p.$$('[data-a=pick]');if(o.length&&!/A voté/.test(await T(p))){await o[Math.floor(Math.random()*o.length)].click({timeout:1500}).catch(()=>{});if(!m)await shot(p,'vote');await p.click('[data-a=vote]',{timeout:1500}).catch(()=>{})}
   }
   if(await h.$('[data-a=go]')){if(!m)await shot(h,'resultat');await h.click('[data-a=go]',{timeout:1500}).catch(()=>{})}
  }
  await Promise.all(pg.map(p=>p.waitForSelector('text=Classement')));ok('manche '+(m+1)+' finie partout : '+await h.textContent('h1'),true);
  if(!m)await shot(h,'fin',{fullPage:true});
 }
 for(const p of pg)if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))ok('pas de débordement',false);
}
async function absent(){
 const [h,a,b,c]=await Promise.all([0,1,2,3].map(phone)),code=await host(h);
 await a.goto(base+'#'+code);await shot(a,'invite');
 await join(a,code,'Léa');await a.waitForSelector('.code');
 // hôte parti sur une autre appli : page fermée, puis rouverte
 await h.goto('about:blank');await join(b,code,'Tom');await b.waitForSelector("text=On attend l'hôte",{timeout:20000});await shot(b,'attente');
 await a.waitForSelector('text=Partie en pause',{timeout:20000});ok('hôte absent signalé',true);
 await h.goto(base);await b.waitForSelector('.code');ok('arrivé avant le retour de l\'hôte : entre tout seul',true);
 await a.waitForSelector('#net',{state:'hidden'});ok('bandeau de pause retiré',true);
}
async function salon(){
 const [h,a,b,c]=await Promise.all([0,1,2,3].map(phone)),code=await host(h);
 await join(a,code,'Léa');await a.waitForSelector('.code');await join(b,code,'Tom');await b.waitForSelector('.code');
 await h.waitForSelector('text=3 joueurs');await click(b,'quit');await h.waitForSelector('text=2 joueurs');ok('départ du salon pris en compte',true);
 await join(b,code,'Tom');await b.goto('about:blank');await join(b,code,'Tom');await b.waitForSelector('.code');await join(c,code,'Hugo');await c.waitForSelector('.code');await h.waitForSelector('text=4 joueurs');
 // thème facultatif
 ok('thèmes repliés par défaut',!await h.isVisible('[data-a=theme]'));
 await h.click('#d-th summary');await h.click('[data-v="Animaux"]');ok('menu des thèmes reste ouvert',await h.isVisible('[data-a=theme]'));
 await click(h,'start');await a.waitForSelector('text=Ton mot secret');
 const w=await h.evaluate(()=>{const s=JSON.parse(localStorage['uc-host']).S.words;return WORDS.Animaux.some(p=>p.includes(s[0])&&p.includes(s[1]))});ok('mot tiré du thème choisi',w);
 // connexion coupée puis rétablie chez un invité
 await ctxs[1].setOffline(true);await a.waitForTimeout(1500);await ctxs[1].setOffline(false);
 await click(h,'peek');await click(h,'seen');await click(h,'force');await a.waitForSelector('text=/On écoute|À toi de parler/',{timeout:30000});ok('invité resynchronisé après coupure',true);
 // retirer un joueur en partie, puis retour en retardataire
 await click(h,'menu');await h.click('.score [data-a=drop]');await a.waitForSelector('text=retiré');await a.goto('about:blank');
 await join(a,code,'Léa');const vu='text=/Partie en cours|Classement/';await a.waitForSelector(vu);await a.waitForTimeout(4000);await a.waitForSelector(vu,{timeout:1000});ok('retiré puis revenu en spectateur',true);
}
async function robots(){
 const h=await phone(0);await host(h);await click(h,'bot');await click(h,'bot');await h.waitForSelector('text=3 joueurs');await shot(h,'salon',{fullPage:true});
 for(let m=1;m<4;m++){
  await click(h,'start');await click(h,'peek');await click(h,'seen');
  for(let g=0;g<150&&!/Classement/.test(await T(h));g++){
   await h.waitForTimeout(200);for(const a of ['said','pick','vote','go'])if(await h.$(`[data-a=${a}]`)&&!(a==='pick'&&/A voté/.test(await T(h))))await h.click(`[data-a=${a}]`,{timeout:800}).catch(()=>{});
   if(await h.$('#guess')){await h.fill('#guess','zzz');await click(h,'guess')}
   if(m==2&&g==4){await h.reload();await h.waitForSelector('text=Manche 2')}
  }
  ok('manche '+m+' seul contre deux robots',/Classement/.test(await T(h)));
 }
}
// Joue au hasard à un des autres jeux : 3 téléphones et des robots
async function jeu(k){
 const pg=await Promise.all([0,1,2].map(phone)),h=pg[0],code=await host(h);
 for(let i=1;i<3;i++){await join(pg[i],code,['','Léa','Zoé'][i]);await pg[i].waitForSelector('.code')}
 await h.click('[data-a=game][data-v='+k+']');const bots=k==='loup'?5:1;for(let i=0;i<bots;i++)await click(h,'bot');await h.waitForSelector('text='+(3+bots)+' joueurs');await shot(h,'salon',{fullPage:true});
 const done=new Set(),snap=async(p,n)=>{if(!done.has(n)){done.add(n);await shot(p,n)}};
 for(let m=1;m<=(live?1:3);m++){
  await h.click('[data-a=start]');
  for(let g=0;g<400;g++){
   if(await h.$('h2:text("Classement")'))break;
   if(m===2&&g===6){await pg[1].reload();await pg[1].waitForSelector('text=Manche 2');await h.reload();await h.waitForSelector('text=Manche 2');ok('rechargements en pleine partie',true)}
   for(const p of pg){
    const title=await p.evaluate(()=>(document.querySelector('h2')||{}).textContent||'');if(m===1)await snap(p,title.replace(/[^a-zA-Zéèà ]/g,'').trim().slice(0,28).replace(/ /g,'_'));
    const paper=await p.$('#paper');if(paper&&!await p.$('[data-a=stroke]')){const b=await paper.boundingBox();if(b){const r=()=>.15+Math.random()*.7;await p.mouse.move(b.x+b.width*r(),b.y+b.height*r());await p.mouse.down();for(let i=0;i<4;i++)await p.mouse.move(b.x+b.width*r(),b.y+b.height*r(),{steps:4});await p.mouse.up();if(m===1)await snap(p,'mon_trait')}}
    for(const id of ['clue','guess'])if(await p.$('#'+id)){await p.fill('#'+id,'essai',{timeout:700}).catch(()=>{});await p.click('[data-a='+id+']',{timeout:700}).catch(()=>{})}
    if(/Ta carte secrète|Ton mot à dessiner/.test(title)&&!await p.$('[data-do=seen]'))await p.click('[data-a=peek]',{timeout:700}).catch(()=>{});
    const sel=await p.$$('main [data-k=sel]');if(sel.length)await sel[Math.floor(Math.random()*sel.length)].click({timeout:700}).catch(()=>{});
    const b=await p.$$('footer [data-a=do]:not([data-do=mix]),footer [data-a=stroke]');if(b.length)await b[Math.floor(Math.random()*b.length)].click({timeout:700}).catch(()=>{});
   }
   await h.waitForTimeout(60);
  }
  await Promise.all(pg.map(p=>p.waitForSelector('text=Classement')));ok('manche '+m+' : '+await h.textContent('h1'),true);if(m===1)await shot(pg[1],'fin',{fullPage:true});
 }
 for(const p of pg)if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))ok('pas de débordement',false);
 // départ d'un joueur en pleine partie, puis passage forcé jusqu'à la fin ou au salon
 if(!live){await h.click('[data-a=start]');await click(h,'menu');await h.click('.score [data-a=drop]');await pg[1].waitForSelector('text=retiré');
  for(let i=0;i<40;i++){const t=await T(h);if(/Classement|À quoi on joue/.test(t))break;if(await h.$('[data-a=skip]'))await h.click('[data-a=skip]',{timeout:700}).catch(()=>{});else await h.click('[data-a=menu]',{timeout:700}).catch(()=>{});await h.waitForTimeout(50)}
  ok('joueur retiré et étapes débloquées par l\'hôte',/Manche|Classement|À quoi on joue/.test(await T(h)));ok('secrets vérifiés sur '+spied+' messages',spied>10)}
}
setTimeout(()=>{console.log('TROP LONG');process.exit(1)},live?110000:80000);
(async()=>{br=await pw[eng].launch();await({partie,absent,salon,robots,codenames:()=>jeu('codenames'),loup:()=>jeu('loup'),artiste:()=>jeu('artiste')})[mode]();console.log(errs.length?'ERREURS '+errs.join('\n'):'TOUT EST BON');process.exit(errs.length?1:0)})().catch(async e=>{console.log('PLANTAGE',e.message,errs);for(const c of ctxs)for(const p of c.pages())console.log('ECRAN',(await T(p).catch(()=>'?')).replace(/\s+/g,' ').slice(0,300));process.exit(1)});
