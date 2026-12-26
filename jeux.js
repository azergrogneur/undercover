/* Les autres jeux. Chaque jeu décrit : start / act / check / force / drop (chez l'hôte),
   view (ce qu'un joueur a le droit de savoir), render (son écran) et bot.
   X, fourni par index.html, donne accès à l'état et aux outils. S.g = l'état du jeu en cours. */
const GAMES={};
const pick=a=>a[X.rnd(a.length)];
const top1=votes=>{const n={};for(const v of Object.values(votes))n[v]=(n[v]||0)+1;const m=Math.max(0,...Object.values(n));return Object.keys(n).filter(k=>n[k]===m)};
const byTarget=votes=>{const t={};for(const[a,b]of Object.entries(votes))(t[b]=t[b]||[]).push(a);return t};
const names=ids=>ids.map(i=>X.esc(X.find(i).name)).join(', ');
const doBtn=(a,t,v='',cls='')=>X.pend?X.wait('Envoi…'):`<button class="btn ${cls}" data-a="do" data-do="${a}" data-v="${X.esc(v)}">${t}</button>`;
const choose=(list,o={})=>`<div class="people">${list.map(p=>X.card(p,{cls:X.ui.sel===p.id?'on':'',sub:o.sub?o.sub(p):'',act:`data-a="set" data-k="sel" data-v="${p.id}" aria-pressed="${X.ui.sel===p.id}"`})).join('')}</div>`;
const waiting=ids=>ids.length?`<p class="c soft" role="status">On attend ${names(ids)}.</p>`:'';
const seenBtn=()=>X.peeked()?doBtn('seen',"J'ai retenu"):X.wait("Regarde d'abord ta carte");

/* ================= Nom de code ================= */
const TEAM={r:'Rouges',b:'Bleus'},other=t=>t==='r'?'b':'r';
GAMES.codenames={
  name:'Nom de code',icon:'🕵️',min:4,desc:'Deux équipes, un mot indice',
  info:n=>'Deux équipes. Vous choisirez les équipes et les chefs juste après le lancement.',
  rules:["Deux équipes, chacune avec un chef. 25 mots sont affichés sur tous les téléphones.","Seuls les chefs voient la couleur des mots. Chefs, cachez votre écran !","Le chef donne un seul mot indice et un nombre : « Animal, 3 » veut dire que 3 mots ont un lien avec Animal.","Son équipe discute, touche un mot, puis le révèle. Elle peut tenter un mot de plus que le nombre annoncé.","Mot neutre ou de l'autre équipe : c'est à l'autre équipe de jouer.","Mot noir : l'équipe perd tout de suite !","La première équipe dont tous les mots sont trouvés gagne. Gagner rapporte 3 points."],
  start(){const S=X.S;S.g={k:0,team:{},chief:{}};this.shuffle();X.phase('cnteams')},
  shuffle(){const S=X.S,o=X.mix(S.players.filter(p=>p.role)),g=S.g;g.team={};g.chief={};
    // les humains d'abord dans le rôle de chef, un robot ne sait pas donner d'indice
    o.sort((a,b)=>!!a.bot-!!b.bot).forEach((p,i)=>{g.team[p.id]=i%2?'b':'r'});for(const t of 'rb')g.chief[t]=o.find(p=>g.team[p.id]===t).id},
  mates(t){const g=X.S.g;return X.S.players.filter(p=>g.team[p.id]===t)},
  ready(){return ['r','b'].every(t=>this.mates(t).length>1&&X.P(X.S.g.chief[t]))},
  deal(){const g=X.S.g;let used=X.load('uc-cn')||[],pool=CODE_WORDS.filter(w=>!used.includes(w));if(pool.length<25){used=[];pool=CODE_WORDS}
    g.words=X.mix(pool).slice(0,25);X.save('uc-cn',[...used,...g.words]);
    g.turn=pick(['r','b']);const o=other(g.turn);g.col=X.mix([...Array(9).fill(g.turn),...Array(8).fill(o),...Array(7).fill('n'),'x']);
    g.shown=Array(25).fill(false);g.clue=null;g.k++;X.phase('cnclue')},
  left(t){const g=X.S.g;return g.col.filter((c,i)=>c===t&&!g.shown[i]).length},
  pass(){const g=X.S.g;g.turn=other(g.turn);g.clue=null;g.k++;X.phase('cnclue')},
  win(t,why){const g=X.S.g;g.why=why;X.finish(this.mates(t).map(p=>p.id),3,`Les ${TEAM[t]} gagnent !`)},
  act(p,a,v){const S=X.S,g=S.g,t=g.team[p.id],chief=g.chief[t]===p.id,ph=S.phase;
    if(ph==='cnteams'){
      if(a==='team'&&/^[rb]c?$/.test(v)){const n=v[0];if(chief&&(n!==t||!v[1]))g.chief[t]=null;g.team[p.id]=n;if(v[1])g.chief[n]=p.id;
        for(const q of 'rb')if(!g.chief[q]){const m=this.mates(q).find(x=>x!==p||v[1])||null;g.chief[q]=m&&m.id}return}
      if(a==='mix'&&X.boss(p)){this.shuffle();return}
      if(a==='deal'&&X.boss(p)&&this.ready()){this.deal();return}
      return false}
    if(t!==g.turn)return false;
    if(ph==='cnclue'&&a==='clue'&&chief&&v){const w=String(v.w||'').trim().slice(0,24),n=Math.min(9,Math.max(0,v.n|0));if(!w)return false;g.clue={w,n,left:n?n+1:25,done:0};g.k++;X.phase('cnguess');return}
    if(ph==='cnguess'&&!chief){
      if(a==='stop'&&g.clue.done){this.pass();return}
      const i=v|0;if(a!=='flip'||!(i>=0&&i<25)||g.shown[i])return false;
      g.shown[i]=true;g.last=i;g.clue.done++;g.clue.left--;const c=g.col[i];
      if(c==='x')this.win(other(t),`Les ${TEAM[t]} ont touché le mot noir : ${g.words[i]}.`);
      else if(!this.left('r'))this.win('r','Tous les mots rouges sont trouvés.');
      else if(!this.left('b'))this.win('b','Tous les mots bleus sont trouvés.');
      else if(c!==t||!g.clue.left)this.pass();
      else S.step++;
      return}
    return false},
  force(){const ph=X.S.phase;if(ph==='cnteams'){if(this.ready())this.deal()}else this.pass()},
  drop(id){const g=X.S.g,t=g.team[id];delete g.team[id];if(g.chief[t]===id){const m=this.mates(t)[0];g.chief[t]=m?m.id:null;g.k++;X.S.step++}
    if(X.S.phase!=='cnteams'&&!this.ready())X.toLobby()},
  view(p){const g=X.S.g,end=X.S.phase==='end',ph=X.S.phase,t=g.team[p.id],chief=g.chief[t]===p.id;
    const v={team:g.team,chief:g.chief,turn:g.turn,ready:ph==='cnteams'&&this.ready(),why:end?g.why:'',mine:ph!=='cnteams'&&t===g.turn&&(ph==='cnclue')===chief};
    if(g.words&&ph!=='cnteams')Object.assign(v,{words:g.words,shown:g.shown,last:g.last,clue:g.clue,rem:{r:this.left('r'),b:this.left('b')},col:g.col.map((c,i)=>end||chief||g.shown[i]?c:null)});
    return v},
  board(can){const g=X.V.g;return `<div class="board">${g.words.map((w,i)=>`<button class="cell ${g.col[i]?'k-'+g.col[i]:''} ${g.shown[i]?'shown':''} ${X.ui.sel===''+i?'sel':''}" style="--n:${Math.max(5,w.length)}" ${can&&!g.shown[i]?`data-a="set" data-k="sel" data-v="${i}"`:'disabled'}>${X.esc(w)}</button>`).join('')}</div>`},
  render(){const V=X.V,g=V.g,me=V.me.id,t=g.team[me],chief=g.chief[t]===me;
    if(V.phase==='cnteams'){
      const col=q=>`<section class="team k-${q}"><h2>${TEAM[q]}</h2>${V.players.filter(p=>g.team[p.id]===q).map(p=>`<div class="mate">${X.av(p.av)}<span><b>${X.esc(p.name)}</b>${g.chief[q]===p.id?'<small>Chef</small>':''}</span></div>`).join('')}
        <button class="btn alt" data-a="do" data-do="team" data-v="${q}" ${t===q&&!chief?'disabled':''}>Équipier</button><button class="btn alt" data-a="do" data-do="team" data-v="${q}c" ${t===q&&chief?'disabled':''}>Chef</button></section>`;
      return `<main><h2>Les équipes</h2><p class="soft">Change d'équipe ou deviens chef si tu veux. Le chef voit les couleurs et donne les indices.</p><div class="teams">${col('r')}${col('b')}</div></main>
      <footer>${X.isHost()?(g.ready?doBtn('deal','Commencer'):X.wait('Il faut 2 joueurs par équipe'))+doBtn('mix','Mélanger les équipes','','alt'):X.wait('L\'hôte va commencer')}</footer>`}
    const clue=V.phase==='cnclue',turn=t===g.turn,T=TEAM[g.turn],n=X.ui.n??1,sel=X.ui.sel;
    const head=clue?(turn&&chief?'À toi de donner un indice':`Le chef des ${T} réfléchit`):turn&&!chief?'À vous de deviner !':`Les ${T} devinent`;
    const foot=clue&&turn&&chief?`<div class="row"><input class="field" id="clue" maxlength="24" autocomplete="off" placeholder="Un seul mot" aria-label="Ton indice" value="${X.esc(X.ui.clue||'')}"><span class="step"><button data-a="set" data-k="n" data-num="1" data-v="${Math.max(0,n-1)}" aria-label="Moins">−</button><b>${n||'∞'}</b><button data-a="set" data-k="n" data-num="1" data-v="${Math.min(9,n+1)}" aria-label="Plus">+</button></span></div>${X.pend?X.wait('Envoi…'):'<button class="btn" data-a="clue">Donner cet indice</button>'}`
      :!clue&&turn&&!chief?(sel!=null&&!g.shown[sel]?doBtn('flip','Révéler « '+X.esc(g.words[sel])+' »',sel):X.wait('Touchez un mot'))+(g.clue.done?doBtn('stop','On s\'arrête là','','alt'):'')
      :X.wait(clue?'On attend l\'indice':turn?'Ton équipe cherche, reste impassible':'Au tour des '+T);
    return `<main class="tight"><div class="rem"><span class="k-r ${g.turn==='r'?'cur':''}">Rouges <b>${g.rem.r}</b></span><span class="k-b ${g.turn==='b'?'cur':''}">Bleus <b>${g.rem.b}</b></span></div>
      <h2 class="c" style="font-size:25px">${head}</h2>${g.clue?`<p class="c clue"><b>${X.esc(g.clue.w)}</b> ${g.clue.n||'∞'}</p>`:''}
      ${this.board(!clue&&turn&&!chief)}<p class="c soft">Tu es ${chief?'<b>chef</b> des ':'avec les '}${TEAM[t]}.${chief?' Cache ton écran !':''}</p></main><footer>${foot}</footer>`},
  end(){const g=X.V.g;return `<p class="c">${X.esc(g.why||'')}</p>${g.words?this.board(false):''}`},
  role(id){const g=X.V.g,t=g.team[id];return t?TEAM[t]+(g.chief[t]===id?', chef':''):'Spectateur'},
  bot(l){const S=X.S,g=S.g,ch=g.chief[g.turn];
    if(S.phase==='cnclue'){const p=l.find(q=>q.id===ch);return p&&[p,'clue',{w:'Bip bip',n:1}]}
    if(S.phase==='cnguess'){const m=this.mates(g.turn).filter(q=>q.id!==ch);if(m.some(q=>!q.bot)||!m.length)return;
      if(g.clue.done)return[m[0],'stop'];return[m[0],'flip',pick(g.shown.map((s,i)=>s?-1:i).filter(i=>i>=0))]}}
};

/* ================= Loup-garou ================= */
const LG={lg:['Loup-garou','🐺','La nuit, tu choisis une victime avec les autres loups. Le jour, fais-toi oublier.'],vi:['Villageois','🧑‍🌾','Trouve les loups et fais-les éliminer au vote.'],vo:['Voyante','🔮','Chaque nuit, tu découvres la carte d\'un joueur.'],so:['Sorcière','🧪','Une potion pour sauver la victime, une pour éliminer quelqu\'un. Une seule fois chacune.'],ch:['Chasseur','🏹','Si tu es éliminé, tu emportes un joueur avec toi.']};
GAMES.loup={
  name:'Loup-garou',icon:'🐺',min:5,desc:'Le village contre les loups',
  cards(n){const w=n<8?1:n<12?2:n<16?3:4,c=[...Array(w).fill('lg'),'vo'];if(n>5)c.push('so');if(n>6)c.push('ch');while(c.length<n)c.push('vi');return c},
  info(n){const c=this.cards(n);return Object.keys(LG).map(k=>[c.filter(x=>x===k).length,LG[k][0]]).filter(x=>x[0]).map(x=>x[0]+' '+x[1]).join(', ')+'.'},
  rules:["Chacun reçoit une carte secrète. Pas besoin de meneur : les téléphones s'en occupent.","La nuit, tout le monde touche son écran en silence, même les villageois. Comme ça, personne ne sait qui agit.","Les loups choisissent une victime. La voyante découvre une carte. La sorcière peut sauver ou éliminer.","Le matin, on découvre qui a été éliminé et sa carte.","Le jour, débattez puis votez pour éliminer un suspect. Égalité : on revote une fois.","Le chasseur éliminé emporte quelqu'un avec lui.","Le village gagne quand il n'y a plus de loup. Les loups gagnent quand ils sont aussi nombreux que les autres. Gagner rapporte 3 points."],
  start(){const S=X.S,p=S.players,c=X.mix(this.cards(p.length));p.forEach((q,i)=>q.role=c[i]);S.g={k:0,ready:{},pick:{},seer:{},votes:{},night:0,heal:true,poison:true,dead:[]};X.phase('lgrole')},
  wolves(){return X.living().filter(p=>p.role==='lg')},
  winner(){const w=this.wolves().length,l=X.living().length;return !w?'v':w*2>=l?'l':null},
  night(){const g=X.S.g;g.night++;g.k++;g.pick={};g.ready={};g.victim=g.kill=null;g.saved=false;g.dead=[];g.tally=null;X.phase('lgnuit')},
  endNight(){const g=X.S.g,v={};for(const w of this.wolves())if(g.pick[w.id])v[w.id]=g.pick[w.id];const t=top1(v);g.victim=t.length?pick(t):null;g.ready={};g.k++;
    if(X.living().some(p=>p.role==='so')&&(g.heal||g.poison))X.phase('lgsorc');else this.settle([g.victim],'matin')},
  settle(ids,next){const g=X.S.g;ids=[...new Set(ids)].filter(i=>i&&X.P(i)&&X.P(i).alive);g.dead=ids;g.next=next;g.shot=null;g.k++;for(const i of ids)X.P(i).alive=false;
    const h=ids.find(i=>X.P(i).role==='ch');g.hunter=h||null;X.phase(h?'lgchass':'lg'+next)},
  vote(){const g=X.S.g;g.votes={};g.tied=null;g.k++;X.phase('lgvote')},
  count(){const g=X.S.g,t=top1(g.votes);if(t.length>1&&!g.tied){g.tied=t;g.votes={};g.k++;X.phase('lgvote');return}
    g.tally=byTarget(g.votes);g.tied=null;this.settle(t.length===1?t:[],'soir')},
  check(){const S=X.S,g=S.g,all=m=>X.living().every(p=>m[p.id]);
    if(S.phase==='lgrole'&&all(g.ready))this.night();else if(S.phase==='lgnuit'&&all(g.pick))this.endNight();
    else if(S.phase==='lgsorc'&&all(g.ready))this.settle([g.saved?null:g.victim,g.kill],'matin');else if(S.phase==='lgvote'&&all(g.votes))this.count()},
  over(w){const l=X.S.players.filter(p=>p.role);X.finish(l.filter(p=>(p.role==='lg')===(w==='l')).map(p=>p.id),3,w==='l'?'Les loups gagnent !':'Le village gagne !')},
  next(){const g=X.S.g,w=this.winner();if(w)this.over(w);else if(g.next==='matin')this.vote();else this.night()},
  act(p,a,v){const S=X.S,g=S.g,ph=S.phase,t=X.P(v);
    if(ph==='lgchass'){if(a!=='shoot'||g.hunter!==p.id||!t||!t.alive)return false;t.alive=false;g.dead.push(t.id);g.shot=t.id;g.hunter=null;g.k++;X.phase('lg'+g.next);return}
    if(a==='next'&&X.boss(p)&&(ph==='lgmatin'||ph==='lgsoir')){this.next();return}
    if(!p.alive)return false;
    if(ph==='lgrole'&&a==='seen')g.ready[p.id]=1;
    else if(ph==='lgnuit'&&a==='pick'){if(!t||!t.alive||t===p||(p.role==='lg'?t.role==='lg':g.pick[p.id]))return false;g.pick[p.id]=t.id;if(p.role==='vo')g.seer[t.id]=t.role}
    else if(ph==='lgsorc'&&a==='potion'){if(g.ready[p.id])return false;g.ready[p.id]=1;
      if(p.role==='so'){if(v==='save'&&g.heal&&g.victim){g.heal=false;g.saved=true}else if(t&&t.alive&&t!==p&&g.poison){g.poison=false;g.kill=t.id}}}
    else if(ph==='lgvote'&&a==='vote'){if(!t||!t.alive||t===p||(g.tied&&!g.tied.includes(t.id)))return false;g.votes[p.id]=t.id}
    else return false;
    this.check()},
  force(){const S=X.S,g=S.g,ph=S.phase;if(ph==='lgrole')this.night();else if(ph==='lgnuit')this.endNight();else if(ph==='lgsorc')this.settle([g.saved?null:g.victim,g.kill],'matin');
    else if(ph==='lgchass'){g.hunter=null;g.k++;X.phase('lg'+g.next)}else if(ph==='lgvote')this.count();else this.next()},
  drop(id){const S=X.S,g=S.g;for(const m of [g.pick,g.votes,g.ready,g.seer]){delete m[id];for(const k in m)if(m[k]===id)delete m[k]}
    g.dead=g.dead.filter(x=>x!==id);if(g.tally){delete g.tally[id];for(const k in g.tally)g.tally[k]=g.tally[k].filter(x=>x!==id)}if(g.victim===id)g.victim=null;if(g.kill===id)g.kill=null;if(g.shot===id)g.shot=null;
    if(g.tied){g.tied=g.tied.filter(x=>x!==id);if(g.tied.length<2)g.tied=null}
    if(g.hunter===id)return this.force();
    if(['lgrole','lgnuit','lgsorc','lgvote'].includes(S.phase)){const w=this.winner();if(w)this.over(w);else this.check()}},
  view(p){const S=X.S,g=S.g,ph=S.phase,w=p.role==='lg',m=ph==='lgrole'||ph==='lgsorc'?g.ready:ph==='lgnuit'?g.pick:ph==='lgvote'?g.votes:null;
    const v={role:p.role,dead:g.dead,night:g.night,hunter:g.hunter,shot:g.shot,tied:g.tied,over:['lgmatin','lgsoir'].includes(ph)&&!!this.winner(),tally:ph==='lgsoir'?g.tally:null,
      wait:m?X.living().filter(q=>!m[q.id]).map(q=>q.id):[],did:m?m[p.id]||null:null,mine:ph==='lgvote'&&p.alive||g.hunter===p.id};
    if(w)v.pack=S.players.filter(q=>q.role==='lg').map(q=>({id:q.id,pick:ph==='lgnuit'?g.pick[q.id]||null:null}));
    if(p.role==='vo')v.seer=g.seer;
    if(p.role==='so'){v.heal=g.heal;v.poison=g.poison;if(ph==='lgsorc'&&p.alive)v.victim=g.victim}
    return v},
  card(sm){const g=X.V.g,r=LG[g.role],vis=Object.entries(g.seer||{}).filter(([i])=>X.V.players.some(p=>p.id===i)).map(([i,x])=>X.esc(X.find(i).name)+' : '+LG[x][0]).join('<br>'),pk=(g.pack||[]).filter(x=>x.id!==X.V.me.id).map(x=>x.id);
    return X.box(`<span>${r[1]} ${r[0]}</span><small>${sm?'':r[2]}${pk.length?'<br>Avec toi : '+names(pk):''}${vis?(sm?'':'<br>')+vis:''}</small>`,sm,g.role==='vo'&&vis?'Ma carte et mes visions':'Revoir ma carte','Touche pour voir ta carte')},
  render(){const V=X.V,g=V.g,me=V.me.id,al=V.players.filter(p=>p.alive),ph=V.phase,sel=X.ui.sel,sn=sel&&X.esc(X.find(sel).name);
    const out=()=>`<main><div class="now">${X.av(X.find(me).av)}<h2>Tu es éliminé</h2><p class="soft">Garde le silence et profite du spectacle.</p></div><div class="people">${V.players.filter(p=>p.playing).map(p=>X.card(p,{cls:p.alive?'':'dead',sub:p.role?LG[p.role][0]:''})).join('')}</div></main>`;
    if(ph==='lgrole')return g.did?`<main><h2>C'est noté !</h2>${waiting(g.wait)}${this.card(1)}</main>`:`<main><h2>Ta carte secrète</h2>${this.card()}</main><footer>${seenBtn()}</footer>`;
    if(ph==='lgchass'||ph==='lgmatin'||ph==='lgsoir'){
      const d=g.dead.map(X.find),hunt=g.hunter===me,title=!d.length?(g.next==='x'||ph==='lgsoir'?'Personne n\'est éliminé':'Personne n\'est mort cette nuit !'):d.length>1?'Éliminés':X.esc(d[0].name)+' est éliminé';
      return `<main><h2 class="c">${ph==='lgmatin'?'☀️ Le village se réveille<br>':''}${title}</h2><div class="people">${d.map(p=>X.card(p,{sub:p.role?LG[p.role][1]+' '+LG[p.role][0]:''})).join('')}</div>
      ${g.shot&&g.dead.includes(g.shot)?`<p class="c">Le chasseur a emporté <b>${names([g.shot])}</b> avec lui.</p>`:''}
      ${hunt?'<p><b>Tu étais le chasseur. Qui emportes-tu avec toi ?</b></p>'+choose(al):g.hunter?`<p class="c soft">Le chasseur choisit qui il emporte…</p>`:''}${g.tally?X.tally(g.tally):''}${V.me.alive?this.card(1):''}</main>
      <footer>${hunt?(sel?doBtn('shoot','Emporter '+sn,sel):X.wait('Choisis un joueur')):g.hunter?X.wait('Le chasseur vise…'):X.isHost()?doBtn('next',g.over?'Voir la fin':ph==='lgmatin'?'Passer au débat et au vote':'La nuit tombe'):X.wait('L\'hôte va continuer')}</footer>`}
    if(!V.me.alive)return out();
    if(ph==='lgnuit'){const w=g.role==='lg',vo=g.role==='vo',done=g.did&&!w,l=al.filter(p=>w?!g.pack.some(x=>x.id===p.id):p.id!==me);
      if(done)return `<main><h2>🌙 Nuit ${g.night}</h2>${vo?`<p>Ta vision : <b>${X.esc(X.find(g.did).name)}</b> est <b>${LG[g.seer[g.did]][0]}</b>.</p>`:'<p>Chut… tu dors.</p>'}${waiting(g.wait)}${this.card(1)}</main>`;
      return `<main><h2>🌙 Nuit ${g.night}</h2><p>${w?'<b>Qui dévorez-vous ?</b> En cas de désaccord, la majorité décide.':vo?'<b>De qui veux-tu voir la carte ?</b>':'<b>Qui soupçonnes-tu ?</b> Ça ne change rien, mais les loups ne sauront pas qui agit.'}</p>
      ${choose(l,{sub:p=>w?g.pack.filter(x=>x.pick===p.id).map(x=>x.id===me?'Toi':X.esc(X.find(x.id).name)).join(', '):''})}${g.did?waiting(g.wait):''}</main>
      <footer>${sel&&sel!==g.did?doBtn('pick','Choisir '+sn,sel):X.wait(g.did?'C\'est noté':'Choisis un joueur')}</footer>`}
    if(ph==='lgsorc'){if(g.did)return `<main><h2>🌙 Nuit ${g.night}</h2><p>Chut… la nuit se termine.</p>${waiting(g.wait)}${this.card(1)}</main>`;
      if(g.role!=='so')return `<main><h2>🌙 Nuit ${g.night}</h2><p>La sorcière se réveille peut-être. Touche le bouton pour faire comme si de rien n'était.</p>${this.card(1)}</main><footer>${doBtn('potion','Je dors','none')}</footer>`;
      const vic=g.victim&&X.esc(X.find(g.victim).name);
      return `<main><h2>🌙 Nuit ${g.night}</h2><p>${vic?`Les loups ont visé <b>${g.victim===me?'toi':vic}</b>.`:'Les loups n\'ont visé personne.'}</p>${g.poison?'<p class="soft">Tu peux aussi éliminer quelqu\'un avec ta potion :</p>'+choose(al.filter(p=>p.id!==me)):''}</main>
      <footer>${g.poison&&sel?doBtn('potion','Éliminer '+sn,sel):g.heal&&vic?doBtn('potion','Sauver '+(g.victim===me?'ma peau':vic),'save'):''}${doBtn('potion','Ne rien faire','none','alt')}</footer>`}
    const l=al.filter(p=>p.id!==me&&(!g.tied||g.tied.includes(p.id)));
    return `<main><h2>${g.tied?'Égalité ! On revote':'Qui est un loup ?'}</h2><p class="soft">Débattez d'abord, puis votez.</p>${choose(l,{sub:p=>g.did===p.id?'Ton vote':''})}${waiting(g.wait)}${this.card(1)}</main>
    <footer>${sel&&sel!==g.did?doBtn('vote','Voter contre '+sn,sel):X.wait(g.did?'A voté !':'Choisis un joueur')}</footer>`},
  end(){return ''},role(id){const r=X.find(id).role;return LG[r]?LG[r][1]+' '+LG[r][0]:'Spectateur'},
  bot(l){const S=X.S,g=S.g,al=X.living();let p;
    if(S.phase==='lgrole'&&(p=l.find(q=>!g.ready[q.id])))return[p,'seen'];
    if(S.phase==='lgnuit'&&(p=l.find(q=>!g.pick[q.id])))return[p,'pick',pick(al.filter(q=>q!==p&&(p.role!=='lg'||q.role!=='lg'))).id];
    if(S.phase==='lgsorc'&&(p=l.find(q=>!g.ready[q.id])))return[p,'potion',X.rnd(2)?'save':'none'];
    if(S.phase==='lgvote'&&(p=l.find(q=>!g.votes[q.id])))return[p,'vote',pick(al.filter(q=>q!==p&&(!g.tied||g.tied.includes(q.id)))).id];
    if(S.phase==='lgchass'&&(p=X.P(g.hunter))&&p.bot)return[p,'shoot',pick(al).id]}
};

/* ================= Le faux artiste ================= */
const INK=['#d62839','#1d6fd1','#1f8f4e','#e07a00','#7b2cbf','#00909e','#c2187a','#6b4a2b','#111111','#5a7d00','#ff5a36','#3949ab','#8a8a8a','#b8860b','#00b37a','#e754c4'];
const line=p=>p.map(Number).reduce((s,v,i)=>s+(i%2?',':' ')+v,'');
GAMES.artiste={
  name:'Le faux artiste',icon:'🎨',min:4,desc:'Un dessin à plusieurs, un imposteur',
  info:n=>`${n-1} artistes connaissent le mot, 1 faux artiste ne le connaît pas.`,
  rules:["Tout le monde reçoit le même mot à dessiner, sauf le faux artiste, qui connaît seulement la catégorie.","Chacun son tour, ajoutez un seul trait au dessin commun, sans lever le doigt. Deux tours en tout.","Assez clair pour montrer que vous connaissez le mot, assez flou pour ne pas le donner au faux artiste.","Votez pour démasquer le faux artiste.","S'il n'est pas démasqué, il gagne. S'il l'est, il peut encore gagner en devinant le mot.","Points : artistes 2, faux artiste 6."],
  start(){const S=X.S,ps=X.mix(S.players);let used=X.load('uc-fa')||[],all=Object.entries(DRAW_WORDS).flatMap(([c,l])=>l.map(w=>[c,w])),pool=all.filter(x=>!used.includes(x[1]));if(!pool.length){used=[];pool=all}
    const[cat,word]=pick(pool);X.save('uc-fa',[...used,word]);const col={};ps.forEach((p,i)=>col[p.id]=i);
    S.g={k:0,cat,word,fake:pick(ps).id,col,seq:[...ps,...ps].map(p=>p.id),turn:0,strokes:[],ready:{},votes:{}};X.phase('farole')},
  check(){const S=X.S,g=S.g,all=m=>X.living().every(p=>m[p.id]);
    if(S.phase==='farole'&&all(g.ready))X.phase('fadraw');else if(S.phase==='favote'&&all(g.votes))this.count()},
  nextTurn(){const g=X.S.g;g.turn++;g.k++;if(g.turn>=g.seq.length)X.phase('favote');else X.S.step++},
  count(){const g=X.S.g,t=top1(g.votes);g.tally=byTarget(g.votes);if(t.length===1&&t[0]===g.fake)X.phase('faguess');else this.over(true,t.length===1?`Vous avez accusé ${X.P(t[0]).name}, à tort.`:'Les votes ne désignent personne.')},
  over(fake,why){const S=X.S,g=S.g;g.why=why;X.finish(S.players.filter(p=>p.role&&(p.id===g.fake)===fake).map(p=>p.id),fake?6:2,fake?'Le faux artiste gagne !':'Les artistes gagnent !')},
  act(p,a,v){const S=X.S,g=S.g,ph=S.phase;
    if(ph==='farole'&&a==='seen'){g.ready[p.id]=1;this.check();return}
    if(ph==='fadraw'&&a==='stroke'&&g.seq[g.turn]===p.id&&Array.isArray(v)&&v.length>=4){g.strokes.push({c:g.col[p.id],p:v.slice(0,400).map(n=>Math.min(1000,Math.max(0,n|0)))});this.nextTurn();return}
    if(ph==='favote'&&a==='vote'){const t=X.P(v);if(!t||!t.role||t===p)return false;g.votes[p.id]=t.id;this.check();return}
    if(ph==='faguess'&&a==='guess'&&p.id===g.fake){const w=String(v||'').slice(0,40),ok=!!w&&X.near(w,g.word);this.over(ok,ok?`Démasqué, mais il a trouvé le mot : ${w}.`:`Démasqué ! Il a répondu : ${w||'rien'}.`);return}
    return false},
  force(){const ph=X.S.phase;if(ph==='farole')X.phase('fadraw');else if(ph==='fadraw')this.nextTurn();else if(ph==='favote')this.count();else this.act(X.P(X.S.g.fake),'guess','')},
  drop(id){const S=X.S,g=S.g;if(id===g.fake)return this.over(false,'Le faux artiste a quitté la partie.');
    if(X.living().length<3)return X.toLobby();
    const cur=g.seq[g.turn]===id;g.turn-=g.seq.slice(0,g.turn).filter(x=>x===id).length;g.seq=g.seq.filter(x=>x!==id);delete g.votes[id];for(const k in g.votes)if(g.votes[k]===id)delete g.votes[k];
    if(S.phase==='fadraw'&&cur){g.k++;if(g.turn>=g.seq.length)X.phase('favote');else S.step++}else this.check()},
  view(p){const S=X.S,g=S.g,end=S.phase==='end',ph=S.phase,m=ph==='farole'?g.ready:ph==='favote'?g.votes:null;
    return{cat:g.cat,fk:p.id===g.fake,word:end||p.id!==g.fake?g.word:null,fake:end||ph==='faguess'?g.fake:null,why:end?g.why:'',col:g.col,strokes:g.strokes,seq:g.seq,turn:g.turn,tally:end?g.tally:null,
      wait:m?X.living().filter(q=>!m[q.id]).map(q=>q.id):[],did:m?m[p.id]||null:null,mine:ph==='fadraw'&&g.seq[g.turn]===p.id||ph==='favote'}},
  card(sm){const g=X.V.g;return X.box(`<span>${g.fk?'Faux artiste !':X.esc(g.word)}</span><small>Catégorie : ${X.esc(g.cat)}</small>`,sm,'Revoir le mot','Touche pour voir le mot')},
  paper(edit){const g=X.V.g,d=X.ui.draft;return `<svg id="${edit?'paper':'dessin'}" class="paper" viewBox="0 0 1000 1000" role="img" aria-label="Le dessin commun">${g.strokes.map(s=>`<polyline points="${line(s.p)}" stroke="${INK[s.c%16]}"/>`).join('')}<polyline id="draft" points="${edit&&d?line(d):''}" stroke="${INK[(g.col[X.V.me.id]|0)%16]}"/></svg>`},
  legend(ids){const g=X.V.g;return `<div class="chips legend">${ids.map(i=>`<span><i style="background:${INK[g.col[i]%16]}"></i>${X.esc(X.find(i).name)}</span>`).join('')}</div>`},
  render(){const V=X.V,g=V.g,me=V.me.id,sel=X.ui.sel,ids=[...new Set(g.seq)];
    if(V.phase==='farole')return g.did?`<main><h2>C'est noté !</h2>${waiting(g.wait)}${this.card(1)}</main>`:`<main><h2>Ton mot à dessiner</h2>${this.card()}</main><footer>${seenBtn()}</footer>`;
    if(V.phase==='fadraw'){const id=g.seq[g.turn],mine=id===me,d=X.ui.draft;
      return `<main><h2>${mine?'À toi : un seul trait !':X.esc(X.find(id).name)+' dessine…'}</h2>${this.paper(mine)}<p class="c soft">${X.esc(g.cat)}. Trait ${g.turn+1} sur ${g.seq.length}.${!mine&&g.seq[g.turn+1]===me?' <b>Tu es juste après.</b>':''}</p>${this.legend(ids)}${this.card(1)}</main>
      <footer>${mine?(d&&d.length>=4?(X.pend?X.wait('Envoi…'):'<button class="btn" data-a="stroke">Valider mon trait</button><button class="link" data-a="erase">Effacer et recommencer</button>'):X.wait('Dessine avec ton doigt')):X.wait('Regarde bien son trait')}</footer>`}
    if(V.phase==='favote')return `<main><h2>Qui est le faux artiste ?</h2>${this.paper()}${this.legend(ids)}${choose(V.players.filter(p=>p.playing&&p.id!==me),{sub:p=>g.did===p.id?'Ton vote':''})}${waiting(g.wait)}</main>
      <footer>${sel&&sel!==g.did?doBtn('vote','Voter contre '+X.esc(X.find(sel).name),sel):X.wait(g.did?'A voté !':'Choisis un joueur')}</footer>`;
    const mine=g.fake===me;return `<main><h2>${mine?'Démasqué !':X.esc(X.find(g.fake).name)+' est démasqué !'}</h2>${mine?`<label for="guess"><b>Dernière chance : quel était le mot ? (${X.esc(g.cat)})</b></label><input class="field" id="guess" maxlength="40" autocomplete="off" value="${X.esc(X.guess)}" placeholder="Ta réponse">`:'<p>Silence ! Le faux artiste tente de deviner le mot.</p>'}${this.paper()}</main>
      <footer>${mine?(X.pend?X.wait('Envoi…'):'<button class="btn" data-a="guess">Valider ma réponse</button>'):X.wait('Il réfléchit…')}</footer>`},
  end(){const g=X.V.g;return `<p class="c">${X.esc(g.why)}</p><div class="words" style="grid-template-columns:1fr"><div>Le mot<p class="big">${X.esc(g.word)}</p></div></div>${this.paper()}${g.tally?X.tally(g.tally):''}`},
  role(id){const g=X.V.g;return id===g.fake?'Faux artiste':g.col[id]==null?'Spectateur':'Artiste'},
  bot(l){const S=X.S,g=S.g;let p;
    if(S.phase==='farole'&&(p=l.find(q=>!g.ready[q.id])))return[p,'seen'];
    if(S.phase==='fadraw'&&(p=l.find(q=>q.id===g.seq[g.turn]))){let x=200+X.rnd(600),y=200+X.rnd(600),a=X.rnd(6);const s=[];for(let i=0;i<25;i++){s.push(x|0,y|0);a+=(Math.random()-.4)*.8;x+=Math.cos(a)*22;y+=Math.sin(a)*22}return[p,'stroke',s]}
    if(S.phase==='favote'&&(p=l.find(q=>!g.votes[q.id])))return[p,'vote',pick(X.living().filter(q=>q!==p)).id];
    if(S.phase==='faguess'&&(p=X.P(g.fake))&&p.bot)return[p,'guess',pick(DRAW_WORDS[g.cat])]}
};
