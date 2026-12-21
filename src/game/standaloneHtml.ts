import { getNpcPortraitUrl, getSkillIconUrls } from './sprites';

function buildStandaloneHtml(): string {
  const iconsJson = JSON.stringify(getSkillIconUrls());
  const portraitUrl = getNpcPortraitUrl();

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Guardião do Pacto — Mapa Inicial &amp; Contratos</title>
<style>
  * { box-sizing: border-box; user-select: none; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #09070d; color: #f1f5f9; font-family: ui-monospace, 'Courier New', monospace; }
  canvas { display: block; width: 100%; height: 100%; cursor: crosshair; image-rendering: pixelated; image-rendering: crisp-edges; }
  .pixelated { image-rendering: pixelated; image-rendering: crisp-edges; }
  .rpg-panel { background: #14121b; border: 2px solid #07050a; box-shadow: inset 2px 2px 0 #5b5770, inset -2px -2px 0 #262235, 0 4px 0 rgba(0,0,0,0.55); }
  .rpg-violet { background: #181124; border: 2px solid #07050a; box-shadow: inset 2px 2px 0 #8b5cf6, inset -2px -2px 0 #39205d, 0 4px 0 rgba(0,0,0,0.55); }
  .rpg-amber { background: #1e160d; border: 2px solid #07050a; box-shadow: inset 2px 2px 0 #d97706, inset -2px -2px 0 #663408, 0 4px 0 rgba(0,0,0,0.55); }
  .rpg-btn { background: #221f30; border: 2px solid #07050a; box-shadow: inset 2px 2px 0 #6b6782, inset -2px -2px 0 #14111c; color: #f8fafc; cursor: pointer; font: inherit; }
  .rpg-btn:hover { background: #302c45; }
  .track { background: #0b0910; border: 2px solid #050408; box-shadow: inset 1px 1px 0 #231f2e, inset -1px -1px 0 #464259; position: relative; overflow: hidden; }
  .fill { height: 100%; transform-origin: left; }
  .hud-top { position: fixed; top: 10px; left: 10px; right: 10px; display: flex; justify-content: space-between; gap: 10px; pointer-events: none; z-index: 10; flex-wrap: wrap; }
  .left { width: 255px; pointer-events: auto; }
  .center { width: min(360px, 90vw); pointer-events: auto; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .right { width: 270px; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; pointer-events: auto; }
  .row { display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 700; margin-bottom: 3px; }
  .bartxt { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 5px; font-size: 9px; font-weight: 700; text-shadow: 1px 1px 0 #000; }
  .builds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .btn-b { padding: 5px 4px; font-size: 10px; font-weight: 700; border: 2px solid #07050a; background: #0e0c14; color: #94a3b8; cursor: pointer; }
  .btn-b.active { background: #221f30; color: #fff; box-shadow: inset 0 -3px 0 var(--acc, #60a5fa), inset 2px 2px 0 #6b6782; }
  .skill-wrap { position: fixed; bottom: 10px; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 5px; pointer-events: none; z-index: 10; }
  .skill-bar { pointer-events: auto; display: flex; align-items: flex-end; gap: 12px; padding: 8px 12px; }
  .grp { display: flex; flex-direction: column; gap: 4px; }
  .ghead { display: flex; justify-content: space-between; font-size: 9px; font-weight: 700; color: #cbd5e1; }
  .slots { display: flex; gap: 6px; }
  .sep { width: 2px; height: 54px; background: #36324a; }
  .slot { position: relative; width: 54px; height: 54px; display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; padding: 0; }
  .slot img { width: 38px; height: 38px; }
  .slot .key { position: absolute; top: 2px; left: 4px; font-size: 9px; font-weight: 700; text-shadow: 1px 1px 0 #000; color: #fff; }
  .slot .cost { position: absolute; bottom: 1px; right: 3px; font-size: 9px; font-weight: 700; text-shadow: 1px 1px 0 #000; color: #d8b4fe; }
  .slot .sweep { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); pointer-events: none; }
  .slot.gcd .sweep { background: repeating-linear-gradient(45deg, rgba(245,158,11,0.45) 0 3px, rgba(120,53,15,0.6) 3px 6px); border-top: 2px solid #fde047; }
  .slot .cdtxt { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; text-shadow: 1px 1px 0 #000; color: #fff; pointer-events: none; }
  .gcd-track { height: 6px; }
  .hint { font-size: 9px; color: #94a3b8; }
  .dlg-wrap { position: fixed; bottom: 118px; left: 0; right: 0; display: none; justify-content: center; z-index: 25; pointer-events: none; padding: 0 12px; }
  .dlg { pointer-events: auto; width: min(500px, 95vw); padding: 12px; }
  .overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(6,4,10,0.75); z-index: 30; }
  .modal { max-width: 410px; width: 92vw; padding: 22px; text-align: center; }
  .modal h1 { font-size: 18px; color: #fde68a; margin-bottom: 10px; }
  .modal p { font-size: 11px; line-height: 1.5; color: #cbd5e1; margin-bottom: 16px; }
</style>
</head>
<body>
<canvas id="game"></canvas>

<div class="hud-top">
  <div class="left rpg-panel" style="padding:8px 10px">
    <div class="row"><span>Guardião do Pacto</span><span id="p-build" style="color:#94a3b8">Bastião</span></div>
    <div class="track" style="height:14px;margin-bottom:4px"><div id="p-hp-bar" class="fill" style="background:linear-gradient(180deg,#7dd3fc,#0284c7)"></div><div class="bartxt"><span>HP</span><span id="p-hp-txt">1350/1350</span></div></div>
    <div class="track" style="height:12px"><div id="p-en-bar" class="fill" style="background:linear-gradient(180deg,#d8b4fe,#7e22ce)"></div><div class="bartxt"><span>MP +<span id="p-reg">6.5</span></span><span id="p-en-txt">100/100</span></div></div>
    <div style="display:flex;gap:12px;margin-top:5px;padding-top:4px;border-top:1px solid #2c273b;font-size:9px;font-weight:700">
      <span style="color:#fcd34d" id="gold-txt">0 Ouro</span>
      <span style="color:#c4b5fd" id="echo-txt">0 Ecos</span>
    </div>
    <div id="p-buffs" style="margin-top:4px;font-size:9px;font-weight:700;color:#fde047"></div>
  </div>

  <div class="center">
    <div id="tgt-box" class="rpg-panel" style="display:none;width:100%;padding:7px 10px">
      <div class="row"><span id="t-name" style="color:#ffe4e6">Saqueador Goblin</span><span id="t-aggro" style="color:#7dd3fc">Foco: Guardião</span></div>
      <div class="track" style="height:14px"><div id="t-hp-bar" class="fill" style="background:linear-gradient(180deg,#fb7185,#be123c,#881337)"></div><div class="bartxt" style="justify-content:center" id="t-hp-txt">380 / 380</div></div>
      <div id="t-status" style="margin-top:4px;font-size:8px;font-weight:700;color:#fde047"></div>
    </div>
    <div id="toast" class="rpg-amber" style="display:none;padding:5px 10px;font-size:10px;font-weight:700;color:#fde68a"></div>
  </div>

  <div class="right">
    <div id="tracker" class="rpg-panel" style="display:none;width:100%;padding:6px 9px;font-size:9px;font-weight:700"></div>
    <div class="rpg-panel" style="width:100%;padding:7px 8px">
      <div class="builds">
        <button class="btn-b active" data-b="bastiao" style="--acc:#60a5fa">Bastião</button>
        <button class="btn-b" data-b="erudito" style="--acc:#c084fc">Erudito</button>
        <button class="btn-b" data-b="errante" style="--acc:#34d399">Errante</button>
      </div>
      <div id="b-sum" style="margin-top:5px;font-size:9px;color:#cbd5e1;text-align:center">HP 1350 · +26% Def · MP 6.5/s</div>
    </div>
    <button class="rpg-btn" id="btn-reset" style="padding:6px 12px;font-size:10px;font-weight:700">Reiniciar Mapa</button>
  </div>
</div>

<div class="dlg-wrap" id="dlg-wrap">
  <div class="rpg-panel dlg">
    <div style="display:flex;gap:12px;align-items:flex-start">
      <div class="rpg-amber" style="width:58px;height:58px;flex-shrink:0;display:flex;align-items:center;justify-content:center;padding:3px">
        <img class="pixelated" src="${portraitUrl}" style="width:100%;height:100%" />
      </div>
      <div style="flex:1">
        <div style="font-size:10px;font-weight:700;color:#fde68a;margin-bottom:4px">Oficial Aldric · Guilda do Pacto</div>
        <div id="dlg-txt" style="font-size:10px;line-height:1.45;color:#e2e8f0"></div>
        <div id="dlg-rew" style="margin-top:6px;font-size:9px;font-weight:700;color:#cbd5e1"></div>
      </div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
      <button id="btn-accept" class="rpg-amber" style="display:none;padding:6px 12px;font-size:10px;font-weight:700;color:#fef3c7;cursor:pointer">Aceitar Contrato</button>
      <button id="btn-turnin" class="rpg-violet" style="display:none;padding:6px 12px;font-size:10px;font-weight:700;color:#fff;cursor:pointer">Entregar Contrato</button>
      <button id="btn-close-dlg" class="rpg-btn" style="padding:6px 12px;font-size:10px;font-weight:700">Fechar</button>
    </div>
  </div>
</div>

<div class="skill-wrap">
  <div class="rpg-panel skill-bar">
    <div class="grp">
      <div class="ghead"><span>Básicas</span><span style="color:#94a3b8">Sem GCD</span></div>
      <div class="slots" id="basic-slots"></div>
    </div>
    <div class="sep"></div>
    <div class="grp">
      <div class="ghead"><span style="color:#ddd6fe">Árvore (Ecos)</span><span id="gcd-lbl" style="color:#fde047">GCD 4.0S</span></div>
      <div class="track gcd-track"><div id="gcd-fill" class="fill" style="background:#f59e0b;transform:scaleX(0)"></div></div>
      <div class="slots" id="tree-slots"></div>
    </div>
  </div>
  <div class="hint">Clique no chão: Mover · Clique no NPC: Contrato · Clique no inimigo: Atacar · 1-4: Básicas · Q/E/R: Ecos (GCD 4s)</div>
</div>

<div class="overlay" id="overlay">
  <div class="rpg-panel modal">
    <h1 id="ov-title">Guardião do Pacto</h1>
    <p id="ov-desc">Fale com o Oficial Aldric no Posto da Guilda, siga pela trilha de pedra até o acampamento sul e derrote 4 saqueadores para receber Ouro e Ecos.</p>
    <button class="rpg-violet" id="btn-start" style="padding:10px 22px;font-size:12px;font-weight:700;color:#fff;cursor:pointer">Entrar no Mapa</button>
  </div>
</div>

<script>
(() => {
  const ICONS = ${iconsJson};
  const dCanvas = document.getElementById('game');
  const dCtx = dCanvas.getContext('2d', { alpha: false });
  const IW=480, IH=270, TS=16, GC=42, GR=28, WW=GC*TS, WH=GR*TS;
  const buf = document.createElement('canvas'); buf.width=IW; buf.height=IH;
  const ctx = buf.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled=false;

  const bake=(rows,pal)=>{const c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const x=c.getContext('2d');rows.forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(pal[ch]){x.fillStyle=pal[ch];x.fillRect(xx,yy,1,1);}}));return c;};
  const outline=(src)=>{const w=src.width,h=src.height,o=document.createElement('canvas');o.width=w;o.height=h;const ox=o.getContext('2d'),d=src.getContext('2d').getImageData(0,0,w,h).data;const op=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>20;ox.fillStyle='#08060c';for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!op(x,y)&&(op(x-1,y)||op(x+1,y)||op(x,y-1)||op(x,y+1)))ox.fillRect(x,y,1,1);ox.drawImage(src,0,0);return o;};

  const inOut=(x,y)=>x>=3&&x<=16&&y>=3&&y<=12;
  const inCamp=(x,y)=>(((x-31)/8.5)**2+((y-20)/5.5)**2)<=1;
  const inTrail=(x,y)=>(y>=12&&y<=15&&x>=9&&x<=12)||(y>=14&&y<=16&&x>=11&&x<=19)||(y>=15&&y<=17&&x>=17&&x<=26);
  const NPC_T={gx:10,gy:7}, CF_T={gx:31,gy:20};
  const tKey=(x,y)=>x+','+y;
  const t2w=(x,y)=>({x:x*TS+8,y:y*TS+8});
  const w2t=(x,y)=>({gx:Math.max(0,Math.min(GC-1,Math.floor(x/TS))),gy:Math.max(0,Math.min(GR-1,Math.floor(y/TS)))});

  const staticBlk=new Set();
  for(let x=0;x<GC;x++){staticBlk.add(tKey(x,0));staticBlk.add(tKey(x,1));staticBlk.add(tKey(x,GR-1));}
  for(let y=0;y<GR;y++){staticBlk.add(tKey(0,y));staticBlk.add(tKey(GC-1,y));}
  for(let x=3;x<=16;x++) staticBlk.add(tKey(x,2));
  for(let y=3;y<=11;y++){staticBlk.add(tKey(2,y));staticBlk.add(tKey(17,y));}
  staticBlk.add(tKey(NPC_T.gx,NPC_T.gy)); staticBlk.add(tKey(CF_T.gx,CF_T.gy));
  const trees=[[20,6],[22,8],[25,6],[29,5],[34,6],[31,10],[26,10],[20,11],[23,12],[29,13],[35,13],[4,16],[6,19],[8,22],[12,21],[16,22],[18,20],[22,22],[39,19],[39,23]];
  trees.forEach(([x,y])=>staticBlk.add(tKey(x,y)));

  const mapC=document.createElement('canvas'); mapC.width=WW; mapC.height=WH; const mx=mapC.getContext('2d');
  mx.fillStyle='#0c130f'; mx.fillRect(0,0,WW,WH);
  for(let y=0;y<GR;y++) for(let x=0;x<GC;x++){
    const tx=x*TS, ty=y*TS, h=(x*73+y*37)%100;
    if(inOut(x,y)){mx.fillStyle=h<30?'#202130':'#232433';mx.fillRect(tx,ty,16,16);mx.fillStyle='#12131d';mx.fillRect(tx,ty,16,1);mx.fillRect(tx,ty,1,16);}
    else if(inTrail(x,y)){mx.fillStyle='#2e2724';mx.fillRect(tx,ty,16,16);mx.fillStyle='#494246';mx.fillRect(tx+2,ty+2,6,5);mx.fillRect(tx+9,ty+8,5,6);}
    else if(inCamp(x,y)){mx.fillStyle=h<45?'#2d231d':'#332820';mx.fillRect(tx,ty,16,16);mx.fillStyle='#423328';mx.fillRect(tx+4,ty+6,2,1);}
    else{mx.fillStyle=h<45?'#1a2820':'#1e2e24';mx.fillRect(tx,ty,16,16);mx.fillStyle='#26422f';mx.fillRect(tx+3,ty+4,1,2);}
  }
  for(let x=2;x<=17;x++){mx.fillStyle='#323144';mx.fillRect(x*TS,32,TS,16);mx.fillStyle='#12111a';mx.fillRect(x*TS,38,TS,1);}

  const pSpr=outline(bake(['.....PP.....','....dllld...','...dmkvkmd.w','...cGmmmG.wl','..csPgggP.wl','..csPmdmmdGl','..csppdgp..d','...cspPPp...','....dm.md...','....dd.dd...'],{P:'#3b82f6',d:'#282c38',l:'#94a3b8',m:'#525d75',k:'#16131c',v:'#7dd3fc',c:'#1d4ed8',g:'#d99e32',G:'#f7d56e',s:'#1f2330',w:'#e2e8f0'}));
  const mSpr=outline(bake(['...rRRr...','..gGGGGg..','.ggegggeg.','..gGGGGg.w','.ccCRRCc.s','.cCcbCCc.s','..cbbbb...','...cb.c...','...bb.bb..'],{r:'#991b1b',R:'#dc2626',g:'#4d7c3f',G:'#6fa84e',e:'#fde047',c:'#5c3b28',C:'#82563a',b:'#2b1c14',w:'#e2e8f0',s:'#94a3b8'}));
  const nSpr=outline(bake(['...hHp...','..hHHHH..','..hgGGh..','..dffed..','..bBGGb..','.bBBgBBb.','.bBBgBBbw','..dBBBBd.','...k..k..'],{h:'#334155',H:'#64748b',p:'#e2e8f0',g:'#d99e32',G:'#f7d56e',f:'#f3d2b3',e:'#1e293b',b:'#581c36',B:'#8f2d56',d:'#2d0f1d',w:'#fef3c7',k:'#1e1b26'}));

  const BUILDS={bastiao:{name:'Bastião',maxHp:1350,regen:6.5,mult:0.74,spd:90,cdM:1,sum:'HP 1350 · +26% Def · MP 6.5/s'},erudito:{name:'Erudito',maxHp:900,regen:17.5,mult:1.15,spd:98,cdM:1,sum:'HP 900 · -15% Def · MP 17.5/s'},errante:{name:'Errante',maxHp:980,regen:10.8,mult:0.96,spd:122,cdM:0.8,sum:'HP 980 · +36% Vel · CD Árvore -20%'}};
  const SKILLS=[{id:'twilight_strike',k:'1',g:'basic',cost:6,cd:1.5},{id:'abyss_taunt',k:'2',g:'basic',cost:10,cd:8},{id:'lead_chains',k:'3',g:'basic',cost:12,cd:9},{id:'aegis_stance',k:'4',g:'basic',cost:10,cd:12},{id:'seismic_rupture',k:'Q',g:'tree',cost:35,cd:12},{id:'vow_sacrifice',k:'E',g:'tree',cost:30,cd:15},{id:'dark_thorns',k:'R',g:'tree',cost:30,cd:14}];
  const sEls={};
  SKILLS.forEach(s=>{const b=document.createElement('button');b.className='slot '+(s.g==='tree'?'rpg-violet':'rpg-panel');b.innerHTML='<img class="pixelated" src="'+ICONS[s.id]+'" /><span class="key">'+s.k+'</span><span class="cost">'+s.cost+'</span><div class="sweep" style="height:0%"></div><div class="cdtxt"></div>';b.onclick=()=>cast(s.id);document.getElementById(s.g==='tree'?'tree-slots':'basic-slots').appendChild(b);sEls[s.id]=b;});

  const D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[-1,1,1.414],[1,-1,1.414],[-1,-1,1.414]];
  const octH=(a,b,c,d)=>{const dx=Math.abs(a-c),dy=Math.abs(b-d);return Math.min(dx,dy)*1.414+Math.abs(dx-dy);};
  function findPath(start,goal,blk){
    const sk=tKey(start.gx,start.gy), gk=tKey(goal.gx,goal.gy); if(sk===gk)return [];
    const open=[start],inO=new Set([sk]),cl=new Set(),fr=new Map(),gS=new Map([[sk,0]]),fS=new Map([[sk,octH(start.gx,start.gy,goal.gx,goal.gy)]]);
    let best=start,bd=Math.hypot(goal.gx-start.gx,goal.gy-start.gy),bg=0,it=0;
    while(open.length&&it<900){it++;let bi=0,bf=1e9;open.forEach((n,i)=>{const f=fS.get(tKey(n.gx,n.gy))??1e9;if(f<bf){bf=f;bi=i;}});const cur=open.splice(bi,1)[0],ck=tKey(cur.gx,cur.gy);inO.delete(ck);if(ck===gk)return recon(fr,cur,sk);cl.add(ck);const cg=gS.get(ck)??1e9,dg=Math.hypot(goal.gx-cur.gx,goal.gy-cur.gy);if(dg<bd-0.01){bd=dg;best=cur;bg=cg;}for(const [dx,dy,c] of D8){const nx=cur.gx+dx,ny=cur.gy+dy;if(nx<0||ny<0||nx>=GC||ny>=GR)continue;const nk=tKey(nx,ny);if(cl.has(nk)||blk.has(nk))continue;if(dx&&dy&&(blk.has(tKey(cur.gx+dx,cur.gy))||blk.has(tKey(cur.gx,cur.gy+dy))))continue;const tg=cg+c;if(tg<(gS.get(nk)??1e9)){fr.set(nk,cur);gS.set(nk,tg);fS.set(nk,tg+octH(nx,ny,goal.gx,goal.gy));if(!inO.has(nk)){open.push({gx:nx,gy:ny});inO.add(nk);}}}}
    return tKey(best.gx,best.gy)===sk?[]:recon(fr,best,sk);
  }
  const recon=(fr,e,sk)=>{const p=[];let c=e;while(c&&tKey(c.gx,c.gy)!==sk){p.push(c);c=fr.get(tKey(c.gx,c.gy));}return p.reverse();};

  let buildId='bastiao',phase='INTRO',player,targets=[],selId=null,lastTgtT=null,pPath=[],goalT=null,pendingNpc=false,dlgOpen=false,cStat='AVAILABLE',kills=0,gold=0,echoes=0,toast='',toastT=0,cds,gcd=0,texts=[],parts=[],beams=[],camX=0,camY=0,wt=0,last=performance.now(),autoT=0;
  let vw=1280,vh=720,dx=0,dy=0,dw=1280,dh=720;
  const npcPos=t2w(NPC_T.gx,NPC_T.gy);
  const living=()=>targets.filter(t=>t.hp>0);
  const getSel=()=>selId?targets.find(t=>t.id===selId&&t.hp>0)||null:null;
  const blkSet=()=>{const s=new Set(staticBlk);living().forEach(t=>s.add(tKey(t.gx,t.gy)));return s;};
  const pathAdj=(gt)=>{const st=w2t(player.x,player.y),sk=tKey(st.gx,st.gy),b=blkSet();let bp=null;D8.forEach(([ox,oy])=>{const gx=gt.gx+ox,gy=gt.gy+oy;if(gx>=0&&gy>=0&&gx<GC&&gy<GR&&(!b.has(tKey(gx,gy))||tKey(gx,gy)===sk)){const p=findPath(st,{gx,gy},b);if(p.length&&(!bp||p.length<bp.length))bp=p;}});pPath=bp||[];goalT=pPath.length?pPath[pPath.length-1]:null;};

  function resize(){const dpr=Math.min(window.devicePixelRatio||1,2);vw=window.innerWidth;vh=window.innerHeight;dCanvas.width=vw*dpr;dCanvas.height=vh*dpr;dCtx.setTransform(dpr,0,0,dpr,0,0);dCtx.imageSmoothingEnabled=false;const sc=Math.min(vw/IW,vh/IH);dw=Math.round(IW*sc);dh=Math.round(IH*sc);dx=Math.floor((vw-dw)/2);dy=Math.floor((vh-dh)/2);}
  window.addEventListener('resize',resize); resize();

  function reset(np,keep){
    const b=BUILDS[buildId],ps=t2w(10,10); phase=np;
    player={x:ps.x,y:ps.y,hp:b.maxHp,maxHp:b.maxHp,en:100,aegis:0,vow:0,thorns:0,regAcc:0,alive:true,right:true,flash:0};
    targets=[[26,17,1],[27,20,1],[30,18,2],[34,19,2],[32,23,2]].map(([gx,gy,pk],i)=>{const w=t2w(gx,gy);return{id:'m'+i,name:'Saqueador Goblin',x:w.x,y:w.y,gx,gy,hx:gx,hy:gy,pk,hp:380,maxHp:380,ag:false,taunt:0,slow:0,stun:0,mt:1.1,right:false,flash:0};});
    cds={twilight_strike:0,abyss_taunt:0,lead_chains:0,aegis_stance:0,seismic_rupture:0,vow_sacrifice:0,dark_thorns:0};
    gcd=0;pPath=[];goalT=null;selId=null;lastTgtT=null;pendingNpc=false;dlgOpen=false;cStat='AVAILABLE';kills=0;if(!keep){gold=0;echoes=0;}toast='';toastT=0;texts=[];parts=[];beams=[];
    camX=Math.max(0,Math.min(WW-IW,player.x-IW/2));camY=Math.max(0,Math.min(WH-IH,player.y-IH/2));
    document.getElementById('overlay').style.display=np==='PLAYING'?'none':'flex';
    syncDlg();
  }
  reset('INTRO',false);

  const ft=(x,y,t,c,sz=7)=>texts.push({x,y,t,c,sz,l:0.9,m:0.9,vy:-26});
  const sparks=(x,y,c,n)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=24+Math.random()*60;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,c,l:0.3});}};
  const pullPack=(e)=>{e.ag=true;living().forEach(o=>{if(o.pk===e.pk&&!o.ag&&Math.hypot(o.x-e.x,o.y-e.y)<=92){o.ag=true;ft(o.x,o.y-20,'!','#fb7185',8);}});};
  const dmgE=(e,n,t)=>{if(phase!=='PLAYING'||e.hp<=0)return;e.hp=Math.max(0,e.hp-n);e.flash=0.12;ft(e.x,e.y-20,''+n,t==='p'?'#fff':'#c084fc',8);if(e.hp<=0){e.ag=false;if(selId===e.id){selId=null;lastTgtT=null;}if(cStat==='ACTIVE'){kills=Math.min(4,kills+1);if(kills>=4){cStat='READY';ft(player.x,player.y-30,'RETORNE A GUILDA!','#fde047',7);}}}};
  const dmgP=(raw,att)=>{if(!player.alive||phase!=='PLAYING')return;const fin=Math.max(1,Math.round(raw*BUILDS[buildId].mult*(player.aegis>0?0.65:1)*(player.vow>0?0.85:1)));player.hp=Math.max(0,player.hp-fin);player.flash=0.14;ft(player.x,player.y-22,'-'+fin,'#fff',8);if(att&&player.thorns>0&&att.hp>0){dmgE(att,38,'m');beams.push({x1:player.x,y1:player.y-8,x2:att.x,y2:att.y-8,c:'#a855f7',l:0.22});}if(player.hp<=0){player.alive=false;phase='DEFEAT';document.getElementById('ov-title').textContent='Derrota';document.getElementById('ov-desc').textContent='Os saqueadores sobrepujaram o Guardião.';document.getElementById('btn-start').textContent='Reiniciar Mapa';document.getElementById('overlay').style.display='flex';}};

  function syncDlg(){
    const w=document.getElementById('dlg-wrap'); w.style.display=dlgOpen?'flex':'none'; if(!dlgOpen)return;
    const t=document.getElementById('dlg-txt'), r=document.getElementById('dlg-rew'), ba=document.getElementById('btn-accept'), bt=document.getElementById('btn-turnin');
    ba.style.display='none'; bt.style.display='none'; r.textContent='';
    if(cStat==='AVAILABLE'){t.textContent='“Esses saqueadores estão atrapalhando a rota sul. Limpe 4 deles e a Guilda paga bem em Ouro e Ecos.”';r.textContent='Recompensa: +120 Ouro · +2 Ecos';ba.style.display='inline-block';}
    else if(cStat==='ACTIVE'){t.textContent='“Os saqueadores ainda rondam a fogueira a sudeste ('+kills+'/4). Volte quando limpar o caminho.”';}
    else if(cStat==='READY'){t.textContent='“Excelente trabalho na trilha sul! Aqui está a paga prometida pela Guilda.”';r.textContent='Recompensa: +120 Ouro · +2 Ecos';bt.style.display='inline-block';}
    else{t.textContent='“A rota sul segue segura graças à sua lâmina, Guardião.”';}
  }
  document.getElementById('btn-accept').onclick=()=>{cStat='ACTIVE';dlgOpen=false;syncDlg();ft(npcPos.x,npcPos.y-28,'CONTRATO ACEITO!','#fde047',6);};
  document.getElementById('btn-turnin').onclick=()=>{cStat='DONE';gold+=120;echoes+=2;dlgOpen=false;toast='Contrato concluído! +120 Ouro · +2 Ecos';toastT=5;syncDlg();ft(player.x,player.y-26,'+120 OURO · +2 ECOS','#fde047',7);};
  document.getElementById('btn-close-dlg').onclick=()=>{dlgOpen=false;syncDlg();};

  function cast(id){
    if(phase!=='PLAYING'||!player.alive)return;
    const s=SKILLS.find(x=>x.id===id); if(cds[id]>0)return;
    if(s.g==='tree'&&gcd>0){ft(player.x,player.y-26,'GCD '+gcd.toFixed(1),'#f59e0b',7);return;}
    if(player.en<s.cost){ft(player.x,player.y-26,'SEM MP','#facc15',7);return;}
    let tgt=getSel(); if(!tgt){let bd=130;living().forEach(t=>{const d=Math.hypot(t.x-player.x,t.y-player.y);if(d<bd){bd=d;tgt=t;}});}
    if((id==='twilight_strike'||id==='lead_chains')&&!tgt){ft(player.x,player.y-24,'SEM ALVO','#94a3b8',6);return;}
    player.en-=s.cost; cds[id]=s.g==='tree'?s.cd*BUILDS[buildId].cdM:s.cd; if(s.g==='tree')gcd=4;
    if(id==='twilight_strike'&&tgt){selId=tgt.id;pathAdj({gx:tgt.gx,gy:tgt.gy});if(Math.hypot(tgt.x-player.x,tgt.y-player.y)<=58){pullPack(tgt);dmgE(tgt,52,'p');dmgE(tgt,32,'m');sparks(tgt.x,tgt.y-8,'#c084fc',8);}}
    else if(id==='abyss_taunt'){living().forEach(t=>{if(t===tgt||Math.hypot(t.x-player.x,t.y-player.y)<=104){pullPack(t);t.taunt=8;ft(t.x,t.y-26,'PROVOCADO','#facc15',6);}});}
    else if(id==='lead_chains'&&tgt){pullPack(tgt);tgt.slow=4;dmgE(tgt,26,'m');beams.push({x1:player.x,y1:player.y-8,x2:tgt.x,y2:tgt.y-8,c:'#eab308',l:0.4});ft(tgt.x,tgt.y-26,'LENTO -35%','#facc15',6);}
    else if(id==='aegis_stance'){player.aegis=5;ft(player.x,player.y-24,'AEGIS -35%','#facc15',7);}
    else if(id==='seismic_rupture'){sparks(player.x,player.y-6,'#c084fc',20);living().forEach(t=>{if(Math.hypot(t.x-player.x,t.y-player.y)<=82){pullPack(t);dmgE(t,145,'m');if(t.hp>0){t.stun=1.5;ft(t.x,t.y-26,'ATORDOADO','#facc15',6);}}});}
    else if(id==='vow_sacrifice'){player.vow=5;ft(player.x,player.y-24,'VOTO -15%','#f472b6',7);}
    else if(id==='dark_thorns'){player.thorns=6;ft(player.x,player.y-24,'ESPINHOS 6S','#c084fc',7);}
  }

  document.querySelectorAll('.btn-b').forEach(el=>el.onclick=()=>{const id=el.dataset.b,r=player.hp/Math.max(1,player.maxHp);buildId=id;player.maxHp=BUILDS[id].maxHp;player.hp=Math.max(1,Math.round(r*player.maxHp));document.querySelectorAll('.btn-b').forEach(x=>x.classList.toggle('active',x.dataset.b===id));document.getElementById('p-build').textContent=BUILDS[id].name;document.getElementById('b-sum').textContent=BUILDS[id].sum;});
  document.getElementById('btn-reset').onclick=()=>reset('PLAYING',true);
  document.getElementById('btn-start').onclick=()=>reset('PLAYING',false);
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;if(k==='escape'&&dlgOpen){dlgOpen=false;syncDlg();return;}if(phase==='INTRO'&&(k==='enter'||k===' ')){reset('PLAYING',false);return;}if(k==='1')cast('twilight_strike');else if(k==='2')cast('abyss_taunt');else if(k==='3')cast('lead_chains');else if(k==='4')cast('aegis_stance');else if(k==='q')cast('seismic_rupture');else if(k==='e')cast('vow_sacrifice');else if(k==='r')cast('dark_thorns');});
  dCanvas.addEventListener('contextmenu',e=>e.preventDefault());
  dCanvas.addEventListener('mousedown',e=>{
    if(phase!=='PLAYING'||!player.alive)return;
    const wx=((e.clientX-dx)/dw*IW)+Math.round(camX), wy=((e.clientY-dy)/dh*IH)+Math.round(camY);
    if(Math.hypot(wx-npcPos.x,wy-(npcPos.y-8))<=18){selId=null;pendingNpc=true;if(Math.hypot(player.x-npcPos.x,player.y-npcPos.y)<=34){pendingNpc=false;pPath=[];dlgOpen=true;syncDlg();}else pathAdj(NPC_T);return;}
    let hit=null,hd=1e9; living().forEach(t=>{const d=Math.hypot(wx-t.x,wy-(t.y-8));if(d<=18&&d<hd){hd=d;hit=t;}});
    if(hit){selId=hit.id;pendingNpc=false;dlgOpen=false;syncDlg();lastTgtT={gx:hit.gx,gy:hit.gy};pathAdj(lastTgtT);return;}
    selId=null;pendingNpc=false;if(dlgOpen){dlgOpen=false;syncDlg();}pPath=findPath(w2t(player.x,player.y),w2t(wx,wy),blkSet());goalT=pPath.length?pPath[pPath.length-1]:null;
  });

  function update(dt){
    wt+=dt;
    texts=texts.filter(t=>{t.l-=dt;t.y+=t.vy*dt;t.vy*=0.92;return t.l>0;});
    parts=parts.filter(p=>{p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.l>0;});
    beams=beams.filter(b=>{b.l-=dt;return b.l>0;});
    if(toastT>0){toastT-=dt;if(toastT<=0)toast='';}
    if(phase!=='PLAYING')return;
    const b=BUILDS[buildId];
    Object.keys(cds).forEach(k=>cds[k]=Math.max(0,cds[k]-dt));
    gcd=Math.max(0,gcd-dt); autoT=Math.max(0,autoT-dt); player.en=Math.min(100,player.en+b.regen*dt);
    if(player.aegis>0){player.aegis=Math.max(0,player.aegis-dt);player.regAcc+=dt;if(player.regAcc>=0.5&&player.hp<player.maxHp){player.regAcc-=0.5;player.hp=Math.min(player.maxHp,player.hp+14);ft(player.x,player.y-18,'+14','#4ade80',6);}}
    player.vow=Math.max(0,player.vow-dt); player.thorns=Math.max(0,player.thorns-dt); player.flash=Math.max(0,player.flash-dt);

    const lk=getSel(), blk=blkSet();
    if(lk&&(!lastTgtT||lastTgtT.gx!==lk.gx||lastTgtT.gy!==lk.gy)){lastTgtT={gx:lk.gx,gy:lk.gy};pathAdj(lastTgtT);}
    else if(pPath.length&&goalT&&blk.has(tKey(pPath[0].gx,pPath[0].gy))){if(pendingNpc)pathAdj(NPC_T);else pPath=findPath(w2t(player.x,player.y),goalT,blk);}
    let mv=false;
    if(pPath.length){const w=t2w(pPath[0].gx,pPath[0].gy),ox=w.x-player.x,oy=w.y-player.y,d=Math.hypot(ox,oy),s=b.spd*dt;if(d<=Math.max(1.5,s)){player.x=w.x;player.y=w.y;pPath.shift();if(!pPath.length)goalT=null;}else{player.x+=ox/d*s;player.y+=oy/d*s;player.right=ox>=0;mv=true;}}
    if(pendingNpc&&Math.hypot(player.x-npcPos.x,player.y-npcPos.y)<=34){pendingNpc=false;pPath=[];dlgOpen=true;syncDlg();}
    if(lk&&!mv){const pt=w2t(player.x,player.y);if(Math.max(Math.abs(pt.gx-lk.gx),Math.abs(pt.gy-lk.gy))<=1&&autoT<=0){autoT=1.1;pullPack(lk);dmgE(lk,36,'p');sparks(lk.x,lk.y-8,'#f8fafc',4);}}

    living().forEach(e=>{
      e.flash=Math.max(0,e.flash-dt); e.taunt=Math.max(0,e.taunt-dt); e.slow=Math.max(0,e.slow-dt);
      if(e.stun>0){e.stun=Math.max(0,e.stun-dt);return;}
      const d=Math.hypot(player.x-e.x,player.y-e.y), sm=e.slow>0?0.65:1;
      if(!e.ag&&d<=76&&player.alive) pullPack(e);
      if(e.ag){if(d>27){e.x+=(player.x-e.x)/d*39*sm*dt;e.y+=(player.y-e.y)/d*39*sm*dt;e.right=player.x>=e.x;}const g=w2t(e.x,e.y);e.gx=g.gx;e.gy=g.gy;e.mt-=dt*sm;if(e.mt<=0&&d<=38){e.mt=2.0;dmgP(52,e);}}
    });

    camX+=(Math.max(0,Math.min(WW-IW,player.x-IW/2))-camX)*(1-Math.exp(-7.5*dt));
    camY+=(Math.max(0,Math.min(WH-IH,player.y-IH/2))-camY)*(1-Math.exp(-7.5*dt));
  }

  function render(){
    const ix=Math.round(camX), iy=Math.round(camY);
    ctx.fillStyle='#09070d'; ctx.fillRect(0,0,IW,IH);
    ctx.save(); ctx.translate(-ix,-iy);
    ctx.drawImage(mapC,ix,iy,IW,IH,ix,iy,IW,IH);
    // Trees + Campfire
    trees.forEach(([gx,gy])=>{const w=t2w(gx,gy);ctx.fillStyle='#4a3222';ctx.fillRect(w.x-2,w.y-4,4,8);ctx.fillStyle='#15291c';ctx.fillRect(w.x-9,w.y-16,18,13);ctx.fillStyle='#23402c';ctx.fillRect(w.x-7,w.y-19,14,10);});
    const cf=t2w(CF_T.gx,CF_T.gy); ctx.fillStyle='rgba(249,115,22,0.14)'; ctx.fillRect(cf.x-26,cf.y-18,52,36); ctx.fillStyle='#f97316'; ctx.fillRect(cf.x-3,cf.y-5,6,6); ctx.fillStyle='#fde047'; ctx.fillRect(cf.x-1,cf.y-3,2,3);
    // Path breadcrumbs
    pPath.forEach((n,i)=>{const w=t2w(n.gx,n.gy);ctx.fillStyle=i===pPath.length-1?'#fde047':'rgba(125,211,252,0.55)';ctx.fillRect(w.x-1,w.y-1,2,2);});
    beams.forEach(b=>{for(let i=0;i<12;i++){const t=i/12;ctx.fillStyle=b.c;ctx.fillRect(Math.round(b.x1+(b.x2-b.x1)*t),Math.round(b.y1+(b.y2-b.y1)*t),2,2);}});
    // Entities
    const draw=[
      [npcPos.y,()=>{ctx.drawImage(nSpr,Math.round(npcPos.x-4),Math.round(npcPos.y-10));if(cStat!=='DONE'){const y=Math.round(npcPos.y-20+Math.sin(wt*5)*1.5);ctx.fillStyle='#08060c';ctx.fillRect(Math.round(npcPos.x-4),y-5,9,10);ctx.fillStyle=cStat==='READY'?'#f59e0b':cStat==='ACTIVE'?'#334155':'#451a03';ctx.fillRect(Math.round(npcPos.x-3),y-4,7,8);ctx.font='700 7px monospace';ctx.textAlign='center';ctx.fillStyle='#fde047';ctx.fillText(cStat==='AVAILABLE'?'!':'?',Math.round(npcPos.x),y+2);}}],
      [player.y,()=>{if(player.aegis>0){ctx.fillStyle='rgba(56,189,248,0.22)';ctx.fillRect(Math.round(player.x-10),Math.round(player.y-14),20,18);}ctx.save();ctx.translate(Math.round(player.x),Math.round(player.y-12));if(!player.right)ctx.scale(-1,1);ctx.drawImage(pSpr,-6,0);ctx.restore();}],
      ...targets.filter(e=>e.hp>0).map(e=>[e.y,()=>{if(selId===e.id){ctx.fillStyle='#fb7185';ctx.fillRect(Math.round(e.x-7),Math.round(e.y+2),14,2);}if(e.slow>0){ctx.fillStyle='#eab308';ctx.fillRect(Math.round(e.x-6),Math.round(e.y-6),12,2);}ctx.drawImage(mSpr,Math.round(e.x-5),Math.round(e.y-11));ctx.fillStyle='#08060c';ctx.fillRect(Math.round(e.x-8),Math.round(e.y+4),16,3);ctx.fillStyle='#ef4444';ctx.fillRect(Math.round(e.x-7),Math.round(e.y+5),Math.round(14*(e.hp/e.maxHp)),1);}])
    ];
    draw.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
    parts.forEach(p=>{ctx.fillStyle=p.c;ctx.fillRect(Math.round(p.x),Math.round(p.y),2,2);});
    texts.forEach(t=>{ctx.globalAlpha=Math.max(0,t.l/t.m);ctx.font='700 '+t.sz+'px monospace';ctx.textAlign='center';ctx.fillStyle='#08060c';ctx.fillText(t.t,Math.round(t.x)+1,Math.round(t.y)+1);ctx.fillStyle=t.c;ctx.fillText(t.t,Math.round(t.x),Math.round(t.y));ctx.globalAlpha=1;});
    ctx.restore();
    dCtx.fillStyle='#09070d'; dCtx.fillRect(0,0,vw,vh);
    dCtx.drawImage(buf,0,0,IW,IH,dx,dy,dw,dh);
  }

  function syncHud(){
    document.getElementById('p-hp-txt').textContent=Math.ceil(player.hp)+'/'+player.maxHp;
    document.getElementById('p-hp-bar').style.transform='scaleX('+(player.hp/player.maxHp)+')';
    document.getElementById('p-en-txt').textContent=Math.floor(player.en)+'/100';
    document.getElementById('p-en-bar').style.transform='scaleX('+(player.en/100)+')';
    document.getElementById('p-reg').textContent=BUILDS[buildId].regen.toFixed(1);
    document.getElementById('gold-txt').textContent=gold+' Ouro';
    document.getElementById('echo-txt').textContent=echoes+' Ecos';
    const bf=[]; if(player.aegis>0)bf.push('AEGIS '+player.aegis.toFixed(1)+'S'); if(player.vow>0)bf.push('VOTO '+player.vow.toFixed(1)+'S'); if(player.thorns>0)bf.push('ESPINHOS '+player.thorns.toFixed(1)+'S');
    document.getElementById('p-buffs').textContent=bf.join(' · ');
    const tg=getSel()||living().find(e=>e.ag); const tb=document.getElementById('tgt-box');
    if(tg){tb.style.display='block';document.getElementById('t-name').textContent=tg.name;document.getElementById('t-hp-txt').textContent=Math.ceil(tg.hp)+' / '+tg.maxHp;document.getElementById('t-hp-bar').style.transform='scaleX('+(tg.hp/tg.maxHp)+')';const st=[];if(tg.taunt>0)st.push('PROVOCADO');if(tg.slow>0)st.push('LENTO -35%');if(tg.stun>0)st.push('ATORDOADO');document.getElementById('t-status').textContent=st.join(' · ');}else tb.style.display='none';
    const tr=document.getElementById('tracker');
    if(cStat==='ACTIVE'){tr.style.display='block';tr.className='rpg-panel';tr.textContent='Contrato: Derrote Saqueadores ('+kills+'/4)';}
    else if(cStat==='READY'){tr.style.display='block';tr.className='rpg-amber';tr.textContent='Retorne ao NPC da Guilda';}
    else if(cStat==='DONE'){tr.style.display='block';tr.className='rpg-violet';tr.textContent='Contrato Concluído!';}
    else tr.style.display='none';
    const to=document.getElementById('toast'); to.style.display=toast?'block':'none'; to.textContent=toast;
    document.getElementById('gcd-fill').style.transform='scaleX('+(gcd/4)+')';
    document.getElementById('gcd-lbl').textContent=gcd>0?'GCD '+gcd.toFixed(1)+'S':'GCD 4.0S';
    SKILLS.forEach(s=>{const el=sEls[s.id],lock=s.g==='tree'&&gcd>0,cd=lock?Math.max(cds[s.id],gcd):cds[s.id];el.className='slot '+(s.g==='tree'?(lock?'rpg-amber gcd':'rpg-violet'):'rpg-panel');const eff=s.g==='tree'?s.cd*BUILDS[buildId].cdM:s.cd;const pct=lock&&gcd>=cds[s.id]?gcd/4*100:cds[s.id]/eff*100;el.querySelector('.sweep').style.height=(cd>0.01?pct:0)+'%';el.querySelector('.cdtxt').innerHTML=cd>0.01?'<span>'+cd.toFixed(1)+'</span>'+(lock?'<span style="font-size:8px;color:#fde047">GCD</span>':''):'';});
  }

  const loop=(now)=>{const dt=Math.min((now-last)/1000,0.05);last=now;update(dt);render();syncHud();requestAnimationFrame(loop);};
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;
}

export function downloadStandaloneHtml(): void {
  const blob = new Blob([buildStandaloneHtml()], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'guardiao-do-pacto-contratos.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
