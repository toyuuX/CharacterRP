const $=s=>document.querySelector(s),u=encodeURI,
BG="Assets/Backgrounds/",CH="Assets/Characters/",MU="Assets/Music/",SF="Assets/Sfx/",RI="Assets/Random/",
SCRIPTS=["Story/Prelude1.txt","Story/Prelude2.txt","Story/Prelude3.txt","Story/Tuesday1.txt","Story/Wednesday1.txt","Story/Thursday1.txt","Story/Friday1.txt","Story/FridayEvening.txt","Story/LindverneTrustEvent1.txt","Story/SingleEnding.txt","Story/LindverneEnding.txt","Story/Credits.txt"],PASS="AdminYuki",
NARR=["IdU","Action","Note"],MENU_BGM="NoMoreWhatIfs.opus",LETTER_BGM="Memories_Maroon5.opus",LETTER_VOL=.35, // letter music plays at 35% of the Music slider
clean=s=>s.replace(/[<>&"]/g,"").trim(),
DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],SLOTS=5,MAXPTS=6,
CHARS={"Deadpool":"Deadpool","Vodyanitsa":"Vodyanitsa","Ye Shungguang":"Ysg","Lindverne":"Lindverne"}, // speaker name -> Assets/Characters/<folder>
FADE=1800, // music crossfade (ms)
GIRLS=[{n:"Vodyanitsa",f:"Vodyanitsa/Vodya1.png",x:20,y:38},{n:"Lindverne",f:"Lindverne/lindvernebasic.png",x:50,y:5},{n:"Ye Shungguang",f:"Ysg/Ysg1.png",x:80,y:26}], // hub spots (% of screen)
MENUGIRLS=[{f:"Ysg/Ysg1.png",x:61,h:88,z:2,d:.45},{f:"Vodyanitsa/Vodya1.png",x:75,h:80,z:1,d:.3},{f:"Lindverne/lindvernebasic.png",x:87,h:90,z:3,d:.15}],
ENDINGS=[{k:"ysg",t:"Sensei Knows Best",s:"Ye Shungguang Ending",x:""},{k:"lind",t:"Your Star",s:"Lindverne Ending",x:"A Saturday visit to Lindverne’s house starts with spicy noodles and a comic-book movie - until the screen stops holding her attention. What begins as nervous glances turns into a quiet confession and a late-night question in the dark that changes everything..."},{k:"vody",t:"Her Love Song",s:"Vodyanitsa Ending",x:""},{k:"single",t:"SINGLE-Player",s:"A normal lonely Saturday...",x:"It was a normal Saturday, nothing to summarize!"}], // x = summary text shown when the ending is tapped
HUBMSG="Eh, I should probably head home for today. I'm tired.",
TR="transform .6s cubic-bezier(.2,.9,.3,1),opacity .4s,scale .25s,filter .25s",
SPR={main:$("#spr"),add:$("#spr2")};
let L=[],P={},LB={},i=0,shown=0,ready=false,V={name:"Player"},lock=true,playing=false,typing=null,cur="",nobox=false,
admin=sessionStorage.adm=="1",vol=JSON.parse(localStorage.crp_vol||'{"m":0.6,"s":0.8}');
const fresh=()=>({bg:"",music:"",spr:{main:null,add:null},day:"Monday",pts:{},miss:{},stack:[],cg:false,flags:{},amb:"",phone:null});
let st=fresh();
const S=new Audio(u(SF+"Button1.wav")),SFX={},AUD={},imgs=[];S.preload="auto";let curF="",tmr=null,last=0;
const sub=s=>s.replace(/\{name\}/g,V.name);

/* ---------- audio (crossfading music) ---------- */
const trk=f=>AUD[f]||(AUD[f]={a:Object.assign(new Audio(u(MU+f)),{loop:true,preload:"auto"}),g:0,t:0}),
 vl=k=>Math.sin(k.g*Math.PI/2)*vol.m*(k.q||1); // equal-power curve so the blend has no volume dip
function setVol(){Object.values(AUD).forEach(k=>k.a.volume=vl(k))}
function tick(){const n=performance.now(),d=(n-last)/FADE;last=n;let busy=false;
 Object.values(AUD).forEach(k=>{if(k.g!=k.t){busy=true;k.g=k.t>k.g?Math.min(k.t,k.g+d):Math.max(k.t,k.g-d);k.a.volume=vl(k)}
  if(k.g==0&&k.t==0&&!k.a.paused)k.a.pause()});
 if(!busy){clearInterval(tmr);tmr=null}}
function kick(){if(!tmr){last=performance.now();tmr=setInterval(tick,40)}}
function music(f,at){
 if(curF&&curF!=f)trk(curF).t=0 // fade the old track out (also covers stop)
 if(!f||f=="stop"){curF="";kick();return}
 const k=trk(f);curF=f;
 if(k.a.paused){if(k.g==0){try{k.a.currentTime=at||0}catch(e){}}k.a.play().catch(()=>{})}
 k.t=1;kick()}
function kickAudio(){const k=curF&&AUD[curF];if(k&&k.a.paused){k.g=0;k.a.volume=0;k.a.play().catch(()=>{});kick()}} // first tap: browsers block autoplay until then
const curT=()=>{const k=curF&&AUD[curF];return k?k.a.currentTime||0:0};
function sfx(){const s=S.cloneNode();s.volume=vol.s;s.play().catch(()=>{})}
const ACT=new Set(); // sfx currently playing (so @stopsfx can cut them)
function sfxFile(x){const [f,lp]=x.trim().split(/\s+/),s=(SFX[f]||new Audio(u(SF+f))).cloneNode();s.volume=vol.s;if(lp=="loop")s.loop=true;ACT.add(s);s.onended=()=>ACT.delete(s);s.play().catch(()=>{})}
function stopSfx(){ACT.forEach(s=>{s.pause();s.currentTime=0});ACT.clear()}
/* chatter bubbles (@chatter Text | @chatter off): random speech bubbles, e.g. people talking on the train */
function chatter(t){const b=document.createElement("div");b.className="cb";b.textContent=sub(t);
 b.style.left=b.style.top="0";b.style.setProperty("--r",(Math.random()*8-4)+"deg");
 const c=$("#chat");c.append(b); // measure first, then find a spot that no other bubble covers
 const W=c.clientWidth,H=c.clientHeight,w=b.offsetWidth,h=b.offsetHeight,G=18, // G = gap (leaves room for the tilt)
  x0=W*.06,x1=Math.max(x0,W*.94-w),y0=H*.16,y1=Math.max(y0,H*.88-h),
  old=[...c.children].filter(o=>o!=b&&!o.classList.contains("out")),
  free=(x,y)=>old.every(o=>x+w+G<=o.offsetLeft||x>=o.offsetLeft+o.offsetWidth+G||y+h+G<=o.offsetTop||y>=o.offsetTop+o.offsetHeight+G),
  find=()=>{for(let n=0;n<80;n++){const x=x0+Math.random()*(x1-x0),y=y0+Math.random()*(y1-y0);if(free(x,y))return[x,y]}
   for(let y=y0;y<=y1;y+=8)for(let x=x0;x<=x1;x+=8)if(free(x,y))return[x,y]};
 let p;while(!(p=find())&&old.length)old.shift().remove(); // screen full: drop the oldest bubble
 if(p){b.style.left=p[0]/W*100+"%";b.style.top=p[1]/H*100+"%"}}
function chatterOff(){const c=$("#chat");[...c.children].forEach(b=>{b.classList.add("out");setTimeout(()=>b.remove(),400)})}
async function fs(){try{await document.documentElement.requestFullscreen();await screen.orientation.lock("landscape")}catch(e){}}

/* ---------- endings / letter / backup ---------- */
const getEnd=()=>{try{return JSON.parse(localStorage.crp_end||"{}")}catch(e){return{}}};
function unlockEnd(k){const e=ENDINGS.find(x=>x.k==k);if(!e)return;const o=getEnd();if(o[k])return;o[k]=1;localStorage.crp_end=JSON.stringify(o);toast("★ ENDING: "+e.t)}
function endings(){const o=getEnd(),n=ENDINGS.filter(e=>o[e.k]).length;
 modal(`<h3>Endings ${n}/${ENDINGS.length}</h3>`+ENDINGS.map((e,k)=>o[e.k]?`<button class="slot" data-e="${k}">${k+1}. ${e.t}<br><small>${e.s}</small></button>`:`<button class="slot off">${k+1}. ???</button>`).join("")+`<button class="sec" id="cx">Close</button>`);
 $("#cx").onclick=closeM;document.querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>endInfo(+b.dataset.e))}
function endInfo(k){const e=ENDINGS[k];
 modal(`<h3>${e.t}</h3><p><i>${e.s}</i></p><p style="white-space:pre-wrap">${e.x||"Summary coming soon."}</p><button id="cx">Back</button>`);$("#cx").onclick=endings}
const LETTER_DATE=new Date(2026,11,28), // opens 28 December 2026 and stays open afterwards
letterOpen=()=>admin||new Date()>=LETTER_DATE; // admin can always read it
function letter(){
 if(!letterOpen()){modal(`<h3>🔒 Letter</h3><p>This letter unlocks on</p><p class="ld">28 December</p><button id="cx">Close</button>`);return void($("#cx").onclick=closeM)}
 const at=curT(),back=()=>{closeM();music(MENU_BGM,at)}; // closing the letter brings the menu music back
 trk(LETTER_BGM).q=LETTER_VOL;music(LETTER_BGM); // started right on the tap, so phones don't block it
 fetch("Story/LetterToAlina.txt?v="+Date.now()).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{
  modal(`<div class="lh"><b>To: Alina</b><b>From: Yuki</b></div><pre id="lt"></pre><button id="cx">Close</button>`);
  $("#modal").firstChild.classList.add("lcard");$("#lt").textContent=t.trim();$("#cx").onclick=back})
 .catch(()=>{modal(`<h3>Letter</h3><p>Could not load the letter.</p><button id="cx">Close</button>`);$("#cx").onclick=back})}
function letterTag(){$(".mi.letter em").textContent=new Date()>=LETTER_DATE?"OPEN NOW!":"🔒 UNLOCKS 28 DEC"}
function bk(){const t=localStorage.crp_bk;$("#bk").textContent="💾 Remember to export a backup in Settings so you don't lose your progress!"+(t?` Last backup: ${new Date(t).toLocaleDateString()}`:"")}
function exportData(){localStorage.crp_bk=new Date().toISOString();const d={};
 Object.keys(localStorage).filter(k=>k.startsWith("crp")).forEach(k=>d[k]=localStorage[k]);
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({game:"CharacterRP",v:1,saved:new Date().toISOString(),data:d})],{type:"application/json"}));
 a.download=`CharacterRP-backup-${new Date().toISOString().slice(0,10)}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);bk()}
function importData(f,say){const r=new FileReader();r.onerror=()=>say("Could not read that file.");
 r.onload=()=>{try{const o=JSON.parse(r.result);if(o.game!="CharacterRP"||!o.data||typeof o.data!="object")throw 0;
  const ks=Object.keys(o.data).filter(k=>{if(!/^crp/.test(k)||typeof o.data[k]!="string")return false;try{JSON.parse(o.data[k]);return true}catch(e){return false}});
  if(!ks.length)throw 0;ks.forEach(k=>localStorage[k]=o.data[k]);
  try{vol=Object.assign({m:.6,s:.8},JSON.parse(localStorage.crp_vol||"{}"))}catch(e){}setVol();bk();
  say(`Imported ${ks.length} item(s) ✔ Saves and endings are restored.`)}catch(e){say("That isn't a valid CharacterRP backup.")}};
 r.readAsText(f)}

/* ---------- HUD / calendar ---------- */
function ui(){$("#hud").style.display=playing?"flex":"none";$("#stage").classList.toggle("cg",playing&&st.cg)}
function renderCal(){const n=DAYS.indexOf(st.day);
 $("#cal").innerHTML=DAYS.map((d,k)=>`<b class="${k==n?"on":k<n?"past":""}"><span>${d.slice(0,3).toUpperCase()}</span></b>`).join("")}
function dayCard(d){const c=$("#daycard");c.querySelector("b").textContent=d.toUpperCase();
 c.classList.remove("on");void c.offsetWidth;c.classList.add("on");setTimeout(()=>c.classList.remove("on"),1900)}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.remove("on");void e.offsetWidth;e.classList.add("on")}
/* image textbox (@tb Morgana/Morgana1.png | @tb off): a full-width picture replaces the dialogue box until the next tap */
function tbOff(){const t=$("#tb");t.style.display="none";t.removeAttribute("src")}
function tbOn(f){$("#box").classList.remove("on");const t=$("#tb");t.src=u(CH+f);t.style.display="block";t.classList.remove("pop");void t.offsetWidth;t.classList.add("pop")}
function setNobox(v){nobox=v;$("#stage").classList.toggle("nobox",v)}

/* ---------- background ---------- */
function setBg(f,now){$("#stage").classList.toggle("black",f=="black");if(f=="black")return; // @bg black
 const b=$("#bg"),s=u(BG+f);b.onload=()=>b.style.opacity=1;
 if(b.getAttribute("src")==s){b.style.opacity=1;return}
 if(now||!b.getAttribute("src")){b.src=s;return}
 b.style.opacity=0;setTimeout(()=>b.src=s,250)}

/* ---------- sprites (two slots: main + add) ---------- */
function layoutSp(){const n=Object.values(SPR).filter(s=>s.style.display!="none"&&s.dataset.h!="1").length;$("#sw").classList.toggle("pair",n>1)}
function spShow(slot,a,now){const s=SPR[slot];
 s.dataset.h="";s.style.display="block";s.style.order=a.side=="left"?0:1;
 s.style.transition="none";s.src=u(CH+a.f);
 s.style.transform=now?"none":`translateX(${a.side=="left"?-160:160}%)`;s.style.opacity=now?1:0;void s.offsetWidth;
 s.style.transition=TR;s.style.transform="none";s.style.opacity=1;layoutSp()}
function spHide(slot,side,now){const s=SPR[slot];
 if(now){s.style.transition="none";s.style.opacity=0;s.style.display="none";s.dataset.h="";layoutSp();return}
 if(s.style.display=="none")return;
 s.dataset.h="1";s.style.transition=TR;s.style.transform=`translateX(${side=="left"?-160:160}%)`;s.style.opacity=0;
 setTimeout(()=>{if(s.dataset.h=="1"){s.style.display="none";s.dataset.h="";layoutSp()}},600)}
function spClear(){spHide("main",null,1);spHide("add",null,1)}
function focus(who){const f=CHARS[who]||who,ks=["main","add"],
 on=k=>!!(who&&st.spr[k]&&st.spr[k].f.startsWith(f+"/")),any=ks.some(on),pair=ks.every(k=>st.spr[k]);
 ks.forEach(k=>{SPR[k].classList.toggle("talk",on(k));SPR[k].classList.toggle("dim",pair&&any&&!on(k))})}
function shake(){const g=$("#stage");g.classList.remove("shake");void g.offsetWidth;g.classList.add("shake")}

/* ---------- scene stack (used by @push/@pop and @cg) ---------- */
function pushScene(){st.stack.push({bg:st.bg,music:st.music,at:curT(),spr:JSON.parse(JSON.stringify(st.spr))})}
function popScene(now){const o=st.stack.pop();if(!o)return;
 st.bg=o.bg;if(o.bg)setBg(o.bg,now);
 st.music=o.music;music(o.music,o.at);
 ["main","add"].forEach(k=>{if(st.spr[k]){spHide(k,st.spr[k].side,1);st.spr[k]=null}});
 ["main","add"].forEach(k=>{if(o.spr[k]){st.spr[k]=o.spr[k];spShow(k,o.spr[k],now)}})}

/* ---------- phone chat (@phone Name | @msg Name: text | @msg me: text | @phone off) ---------- */
function renderPhone(pop){const p=st.phone,e=$("#phone"),m=$("#phm");e.classList.remove("pick","peek");
 if(!p){e.classList.remove("on");$("#phr").innerHTML="";return}
 const g=GIRLS.find(x=>x.n==p.who),a=$("#pha");$("#phn").textContent=p.who;
 a.style.display=g?"block":"none";if(g)a.src=u(CH+g.f);
 m.innerHTML="";p.log.forEach(([,me,t],k)=>{const d=document.createElement("div");
  d.className="pm"+(me?" me":"")+(pop&&k==p.log.length-1?" new":"");d.textContent=t;m.append(d)});
 e.classList.add("on");m.scrollTop=m.scrollHeight}
// each message remembers its script line, so loading a save never shows it twice
function post(at,me,t){const p=st.phone;p.log=p.log.filter(x=>x[0]<at);p.log.push([at,me?1:0,sub(t)]);renderPhone(true)}

/* ---------- commands ---------- */
function apply(c,x,now){ // now = silent (resume / admin jump)
 if(c=="bg"){st.bg=x;setBg(x,now)}
 else if(c=="show"){const [f,d]=x.split(" ");if(st.spr.add){spHide("add",null,1);st.spr.add=null}
  st.spr.main={f,side:d||"right"};spShow("main",st.spr.main,now)}
 else if(c=="add"){const [f,d]=x.split(" "),m=st.spr.main;
  st.spr.add={f,side:d||(m&&m.side=="left"?"right":"left")};spShow("add",st.spr.add,now)}
 else if(c=="hide"){const sd=x.trim();["main","add"].forEach(k=>{const a=st.spr[k];
  if(a&&(!sd||a.side==sd)){spHide(k,a.side,now);st.spr[k]=null}});layoutSp()}
 else if(c=="flag"){st.flags[x.trim()]=1}
 else if(c=="phone"){st.phone=x=="off"?null:{who:x,log:[]};$("#phr").innerHTML="";$("#box").classList.remove("on");renderPhone();
  if(!now&&st.phone&&navigator.vibrate)navigator.vibrate([120,60,120])}
 else if(c=="sfx"){if(x.trim().split(/\s+/)[1]=="loop")st.amb=x.trim();if(!now)sfxFile(x)}
 else if(c=="stopsfx"){st.amb="";if(!now)stopSfx()}
 else if(c=="music"){st.music=x=="stop"?"":x;music(x)}
 else if(c=="day"){st.day=DAYS.includes(x)?x:st.day;renderCal()}
 else if(c=="push")pushScene();
 else if(c=="pop")popScene(now);
 else if(c=="cg"){pushScene();["main","add"].forEach(k=>{const a=st.spr[k];if(a){spHide(k,a.side,now);st.spr[k]=null}});
  st.bg=x;setBg(x,now);st.cg=true;setNobox(false);ui()}
 else if(c=="endcg"){popScene(now);st.cg=false;setNobox(false);ui()}
 else if(!now){
  if(c=="shake")shake();
  else if(c=="ending")unlockEnd(x.trim());
  else if(c=="point"){const k=x.lastIndexOf(" "),n=x.slice(0,k).trim(),v=+x.slice(k+1)||0;
   st.pts[n]=Math.min(MAXPTS,(st.pts[n]||0)+v);if(v<=0)st.miss[n]=(st.miss[n]||0)+1;
   if(v>0&&n!="Quiz")toast(`♥ ${n} +${v}`)}}}

/* ---------- hub (@hub locked | @hub | @hub soon=Name,Name) ---------- */
function hubOff(){const h=$("#hub");h.style.display="none";h.innerHTML=""}
function hubMsg(t){const m=$("#hubmsg");m.textContent=t;m.classList.remove("on");void m.offsetWidth;m.classList.add("on")}
const trustKey=(n,k)=>"trust_"+n.replace(/ /g,"_")+"_"+k;
function nextTrust(n){let k=1;while(st.flags[trustKey(n,k)])k++;const l=trustKey(n,k);return l in LB?l:null}
const atMax=n=>(st.pts[n]||0)>=MAXPTS;
function hub(x){const lk=x.trim()=="locked",h=$("#hub"),soon=x.startsWith("soon=")?x.slice(5).split(",").map(s=>s.trim()):[];lock=true;
 ["main","add"].forEach(k=>{if(st.spr[k]){spHide(k,null,1);st.spr[k]=null}});
 $("#box").classList.remove("on");$("#choices").style.display="none";focus("");
 h.className=lk?"locked":"";
 h.innerHTML=GIRLS.map((g,n)=>`<div class="g${atMax(g.n)?" max":""}" data-n="${g.n}" style="--x:${g.x}%;--y:${g.y}%;--d:${n*.4}s"><img src="${u(CH+g.f)}" alt=""><span>${g.n.toUpperCase()}</span>${atMax(g.n)?"<em>MAX ♥</em>":soon.includes(g.n)&&!nextTrust(g.n)?"<em>TRUST-EVENT SOON</em>":""}</div>`).join("")+
  `<div id="bars">`+GIRLS.map(g=>{const v=Math.min(MAXPTS,st.pts[g.n]||0);
   return `<div class="r"><span class="n">${g.n.toUpperCase()}</span><span class="p">${Array.from({length:MAXPTS},(_,k)=>`<i class="${k<v?"f":""}"></i>`).join("")}</span><b>${v}</b></div>`}).join("")+`</div>`+
  `<p id="hubmsg"></p><button id="proceed"><span>PROCEED TO NEXT DAY ▶</span></button>`;
 h.style.display="block";
 h.querySelectorAll(".g").forEach(e=>e.onclick=()=>{sfx();
  if(lk)return hubMsg(HUBMSG);
  const w=e.dataset.n;
  if(atMax(w))return hubMsg(`${w} and I are already at max friendship ♥`);
  const t=nextTrust(w);
  if(t){st.flags[t]=1;st.back=i;hubOff();lock=false;i=LB[t];return next()} // st.back = where the next day starts
  if(soon.includes(w))return hubMsg(`${w}'s Trust-Event is coming soon!`);
  const nm=e.dataset.n.replace(/ /g,"_"),g=["hub_"+st.day+"_"+nm,"hub_"+nm].find(k=>k in LB); // open hub: label hub_<Day>_<Name> (e.g. hub_Wednesday_Lindverne) first, then hub_<Name>
  if(g){hubOff();lock=false;i=LB[g];next()}else hubMsg(st.flags[trustKey(w,1)]?`${w}'s next Trust-Event is coming soon!`:"…")});
 $("#proceed").onclick=()=>{sfx();hubOff();lock=false;
  const ev="evening_"+st.day;if(ev in LB)i=LB[ev];next()}} // go to that day's evening scene, if one exists

/* ---------- contacts (@contacts labelIfNobody) and endings (@fin key) ---------- */
function contacts(x){const ph=$("#phone"),m=$("#phm"),max=GIRLS.filter(g=>(st.pts[g.n]||0)>=MAXPTS),
 lb=n=>"text_"+st.day+"_"+n.replace(/ /g,"_"); // e.g. text_Friday_Lindverne
 st.phone=null;renderPhone();shown=i-1;$("#box").classList.remove("on");focus(""); // shown: a save made here reopens the contacts
 $("#phn").textContent=max.length?"Contacts":"Messages";$("#pha").style.display="none";m.innerHTML="";ph.classList.add("on");
 if(!max.length){ph.classList.add("peek");m.innerHTML='<p class="none">No new messages</p>';if(x in LB)i=LB[x];return} // next tap continues
 lock=true;ph.classList.add("pick");
 const go=()=>{ph.classList.remove("pick");lock=false;next()},
 add=(h,f)=>{const b=document.createElement("button");b.className="ct";b.innerHTML=h;b.onclick=e=>{e.stopPropagation();sfx();f()};m.append(b)};
 max.forEach(g=>add(`<img src="${u(CH+g.f)}" alt=""><b>${g.n}</b>${lb(g.n) in LB?"<em>NEW</em>":""}`,()=>{
  if(!(lb(g.n) in LB))return toast(`${g.n}'s message is coming soon!`);i=LB[lb(g.n)];go()}));
 if(!max.some(g=>lb(g.n) in LB))add("<b>Put phone away</b>",()=>{renderPhone();go()})}
function fin(k){const n=ENDINGS.findIndex(e=>e.k==k),e=ENDINGS[n];if(!e)return end();
 unlockEnd(k);playing=false;ui();stopSfx();
 modal(`<h3>Ending ${n+1}: ${e.t}</h3><p><i>${e.s}</i></p><button id="mm">Main menu</button>`);
 $("#mm").onclick=()=>{closeM();menu()}}

/* ---------- special effects: @freeze @popup @pausesign @wait @closedp @roll @mainmenu ---------- */
let gen=0,busy=false; // gen: cancels pending timers when the scene is left
function el(id){let e=$("#"+id);if(!e){e=document.createElement("div");e.id=id;$("#stage").append(e)}return e}
let sl=null; // running picture slideshow
function slidesOff(){if(sl)clearInterval(sl.t);sl=null;const e=$("#slides");if(e)e.remove()}
function slides(at,sec){slidesOff();const list=[];for(let k=at+1;L[k]&&L[k][0]==">";k++)list.push(L[k].slice(1).split("|"));
 const box=el("slides"),me=sl={n:0,done:null},show=()=>{const [f,t]=list[me.n++],d=document.createElement("figure");
  d.style.setProperty("--r",(Math.random()*16-8)+"deg");d.style.visibility="hidden";
  if(t){const p=document.createElement("p");p.textContent=sub(t);d.append(p)}
  const put=()=>{if(sl==me)scatter(box,d)};
  if(!f){box.append(d);return put()}
  const img=new Image();img.alt="";img.style.maxHeight=(26+Math.random()*12)+"vh";
  img.onload=put;img.onerror=()=>{img.remove();put()};d.prepend(img);box.append(d);img.src=u(RI+f)};
 show();me.t=setInterval(()=>{if($("#modal").style.display=="flex")return; // paused while a menu is open
  if(me.n<list.length)return show();
  clearInterval(me.t);const f=me.done;slidesOff();st.slides=null;if(f)f()},sec*1000)}
/* drop a picture at a random free spot above the dialogue box, like the chatter bubbles */
function scatter(c,d){const W=c.clientWidth,H=c.clientHeight,w=d.offsetWidth,h=d.offsetHeight,G=10,
  x0=W*.02,x1=Math.max(x0,W*.98-w),y0=H*.13,y1=Math.max(y0,H*.68-h),
  old=[...c.children].filter(o=>o!=d&&o.style.visibility!="hidden"&&!o.classList.contains("out")),
  drop=()=>{const o=old.shift();o.classList.add("out");setTimeout(()=>o.remove(),400)},
  free=(x,y)=>old.every(o=>x+w+G<=o.offsetLeft||x>=o.offsetLeft+o.offsetWidth+G||y+h+G<=o.offsetTop||y>=o.offsetTop+o.offsetHeight+G);
 while(old.length>2)drop(); // at most 3 on screen
 let p;while(!p){for(let n=0;n<80&&!p;n++){const x=x0+Math.random()*(x1-x0),y=y0+Math.random()*(y1-y0);if(free(x,y))p=[x,y]}
  if(!p)drop()} // no room: the oldest one goes (an empty screen always has room)
 d.style.left=p[0]+"px";d.style.top=p[1]+"px";d.style.visibility=""}
function fxOff(){slidesOff();gen++;busy=false;["popup","pausesign","roll"].forEach(id=>{const e=$("#"+id);if(e)e.remove()});
 $("#stage").classList.remove("frozen","front","rolling");$("#box").classList.remove("dp")}
function later(ms,f){const g=gen;lock=busy=true;setTimeout(()=>{if(g!=gen)return;busy=false;lock=false;f()},ms)}
function popup(text,btn,f,head="Confirm"){const p=el("popup");lock=true;
 p.innerHTML=`<div class="win"><header>${head}<i>✕</i></header><p></p><button></button></div>`;
 p.onclick=e=>e.stopPropagation();p.querySelector("p").textContent=sub(text);
 const b=p.querySelector("button");b.textContent=btn;b.onclick=()=>{sfx();f(p,b)};return p}
function fx(c,x){
 if(c=="freeze"){music("stop");st.music="";stopSfx();$("#stage").classList.add("frozen");return later(1500,next)}
 if(c=="popup"){if(x=="off"){const p=$("#popup");if(p)p.remove();$("#stage").classList.remove("front");return next()}
  shown=i-1;const [t,b]=x.split("|").map(s=>s.trim());return void popup(t,b||"Okay",p=>{p.remove();lock=false;next()},"Error")}
 if(c=="pausesign"){if(x=="off"){const e=$("#pausesign");if(e)e.remove()}else el("pausesign").textContent="❚❚";return next()}
 if(c=="wait")return later(+x||1000,next);
 if(c=="closedp"){shown=i-1;$("#box").classList.remove("on");
  return void popup("Close Deadpool section?","Yes",()=>popup("Are you sure?","Yes",()=>{}) && later(800,()=>{ // he gets there first
   $("#stage").classList.add("front");later(600,next)}))}
 if(c=="roll"){shown=i-1;$("#box").classList.remove("on");$("#stage").classList.add("rolling");
  const r=el("roll"),p=document.createElement("p");p.textContent=sub(x);r.innerHTML="";r.append(p);return}
 if(c=="slides"){
  if(x=="end"){if(!sl){st.slides=null;return next()} // wait for the slideshow to finish
   shown=i-1;lock=busy=true;sl.done=()=>{lock=busy=false;next()};return}
  st.slides={at:i-1,sec:+x||4};slides(st.slides.at,st.slides.sec);while(L[i]&&L[i][0]==">")i++;return next()}
 if(c=="mainmenu")return menu()}

/* ---------- dialogue ---------- */
function say(w,t){
 tbOff();
 w=sub(w);const n=NARR.includes(w);cur=n?sub(t):"“"+sub(t)+"”"; // spoken lines get quotation marks, narration does not
 $("#who").textContent=w;$("#who").style.display=n?"none":"block";focus(n?"":w);
 $("#txt").className=n?"narr":"";$("#box").classList.add("on");$("#more").style.opacity=0;
 let k=0;clearInterval(typing);
 typing=setInterval(()=>{$("#txt").textContent=cur.slice(0,++k);if(k>=cur.length)done()},18)}
function done(){clearInterval(typing);typing=null;$("#txt").textContent=cur;$("#more").style.opacity=1}
function line(r){const m=r.match(/^([^:]{1,24}):\s*(.*)$/);$("#box").classList.toggle("dp",!!m&&m[1]=="Deadpool");m?say(m[1],m[2]):say("Action",r)}

function next(){
 if(i>=L.length)return end();
 const r=L[i++];if(r[0]!="@"){shown=i-1;return line(r)}
 const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2).trim();
 if(c=="name")return ask();
 if(c=="hub")return hub(x);
 if(["freeze","popup","pausesign","wait","closedp","slides","roll","mainmenu"].includes(c))return fx(c,x);
 if(c=="msg"){const m=x.match(/^([^:]+):\s*(.*)$/);if(!m||!st.phone)return next();
  shown=i-1;$("#box").classList.remove("on");post(i-1,m[1]=="me",m[2]);
  if(L[i]&&L[i].startsWith("@choice"))return next();return} // replies show right under the message
 if(c=="choice")return choose(x);
 if(c=="contacts")return contacts(x);
 if(c=="fin")return fin(x);
 if(c=="end")return end();
 if(c=="nextday"){const ev="evening_"+st.day,to=ev in LB?LB[ev]:st.back; // after a trust event
  if(to==null)return end();i=to;return next()}
 if(c=="chatter"){ // bubble pops up, then waits for a tap (the dialogue box is tucked away meanwhile)
  if(x=="off"){chatterOff();return next()}
  $("#box").classList.remove("on");chatter(x);return}
 if(c=="if"){const [k,g]=x.split(/\s+/);if(st.flags[k]&&g in LB)i=LB[g];return next()} // @if flag label: jump when the flag is set
 if(c=="tb"){if(x=="off"){tbOff();return next()}return tbOn(x)}
 if(c=="card"){lock=true;dayCard(x);return setTimeout(()=>{lock=false;next()},1900)} // time-of-day card, same animation as a new day
 if(c=="goto"){if(x in LB)i=LB[x];return next()}
 if(c=="show")$("#stage").classList.remove("frozen");
 if(c=="day"&&DAYS.includes(x)&&x!=st.day){apply(c,x);lock=true;dayCard(x);
  return setTimeout(()=>{lock=false;next()},1900)}
 apply(c,x);next()}

// @choice [Title | Question]  then  >Button text | response line      (old style)
//                                   >Button text | @goto label        (branching)
function choose(h){
 const at=i-1,ph=st.phone,o=[],c=$(ph?"#phr":"#choices");while(L[i]&&L[i][0]==">")o.push(L[i++].slice(1));
 lock=true;c.innerHTML="";
 if(ph){ph.log=ph.log.filter(x=>x[0]<at);renderPhone()}else c.style.display="flex";
 if(h&&!ph){const [t,q]=h.split("|").map(s=>s.trim());c.insertAdjacentHTML("beforeend",`<h2>${q?`<small>${clean(t)}</small>${clean(q)}`:clean(t)}</h2>`)}
 o.forEach(s=>{const k=s.indexOf("|"),t=s.slice(0,k).trim(),r=s.slice(k+1).trim(),b=document.createElement("button");
  b.textContent=sub(t);b.onclick=()=>{if(ph)c.innerHTML="";else c.style.display="none";lock=false;sfx();
   const g=r.startsWith("@goto ")?r.slice(6).trim():null;if(g in LB)i=LB[g];
   if(ph)return post(at,true,t); // your reply appears in the chat, tap to continue
   if(g!==null)next();else line(r)};c.append(b)});
 if(ph)$("#phm").scrollTop=$("#phm").scrollHeight}

function ask(){
 modal(`<h3>What's your name?</h3><input id="ni" maxlength="16" autocomplete="off"><button id="ok">OK</button>`);
 $("#ok").onclick=()=>{const v=clean($("#ni").value);if(!v)return;V.name=v;closeM();next()}}

function end(){playing=false;ui();const p=Object.keys(P).filter(k=>P[k]<=i).pop();
 modal(`<h3>End of ${p||"the story"}</h3><p>To be continued…</p><button id="mm">Main menu</button>`);
 $("#mm").onclick=()=>{closeM();menu()}}
function menu(){fxOff();playing=false;lock=true;hubOff();tbOff();$("#chat").innerHTML="";stopSfx();spClear();focus("");st=fresh();renderPhone();setNobox(false);$("#box").classList.remove("on");$("#choices").style.display="none";
 $("#daycard").classList.remove("on");setBg("MainMenu1.jpg",1);music(MENU_BGM);bk();letterTag();ui();$("#menu").style.display="flex"}

function resume(idx,name,snap){ // snap = saved state; without it, rebuild from earlier lines
 closeM();fxOff();hubOff();$("#chat").innerHTML="";stopSfx();$("#menu").style.display="none";$("#choices").style.display="none";if(name)V.name=name;
 spClear();st=fresh();setNobox(false);
 if(snap){st=Object.assign(fresh(),snap);
  if(st.bg)setBg(st.bg,1);music(st.music);
  ["main","add"].forEach(k=>{if(st.spr[k])spShow(k,st.spr[k],1)})}
 else for(let k=0;k<idx;k++){const r=L[k];if(r[0]!="@")continue;const c=r.slice(1).split(" ")[0];apply(c,r.slice(c.length+2).trim(),1)}
 $("#phr").innerHTML="";renderPhone();renderCal();tbOff();if(st.amb)sfxFile(st.amb);playing=true;lock=false;i=idx;ui();if(st.slides&&L[st.slides.at])slides(st.slides.at,st.slides.sec);next()}
const testMax=new Set; // admin only: girls set to max friendship after a jump
const jump=n=>{resume(P[n]);testMax.forEach(g=>st.pts[g]=MAXPTS)};
function newGame(){fxOff();hubOff();tbOff();$("#chat").innerHTML="";spClear();st=fresh();renderPhone();V.name="Player";renderCal();setNobox(false);
 $("#menu").style.display="none";playing=true;lock=false;i=0;ui();next()}

/* ---------- modals ---------- */
function modal(h){const m=$("#modal");m.innerHTML=`<div class="card">${h}</div>`;m.style.display="flex";lock=true;
 m.querySelectorAll("button").forEach(b=>b.addEventListener("click",sfx));
 m.querySelectorAll("input").forEach(x=>x.addEventListener("keydown",e=>{if(e.key=="Enter"&&$("#ok"))$("#ok").click()}));
 const f=m.querySelector("input");f&&f.focus()}
function closeM(){$("#modal").style.display="none";lock=!playing||busy||!!$("#popup .win")&&!$("#stage").classList.contains("front")||$("#choices").style.display=="flex"||$("#hub").style.display=="block"||$("#phr").children.length>0||$("#phone").classList.contains("pick")}

function slots(save){
 const g=n=>JSON.parse(localStorage["crp"+n]||"null"),ns=Array.from({length:SLOTS},(_,k)=>k+1);
 modal(`<h3>${save?"Save":"Load"}</h3>`+ns.map(n=>{const d=g(n);return `<button class="slot" data-s="${n}">${n}: ${d?d.label:"Empty"}</button>`}).join("")+`<button class="sec" id="cx">Cancel</button>`);
 $("#cx").onclick=closeM;
 document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const n=b.dataset.s,d=g(n);
  if(save){const p=Object.keys(P).filter(k=>P[k]<=shown).pop();
   localStorage["crp"+n]=JSON.stringify({i:shown,name:V.name,st,label:`${p||"Start"} · ${st.day.slice(0,3)} · ${V.name} · ${new Date().toLocaleDateString()}`});slots(true)}
  else if(d)resume(d.i,d.name,d.st)})}

function settings(){
 modal(`<h3>Settings</h3>`+(playing?`<label>Your name</label><input id="sn" maxlength="16" value="${V.name}">`:"")+
 `<label>Music</label><input id="vm" type="range" min="0" max="1" step=".05" value="${vol.m}"><label>Sound FX</label><input id="vs" type="range" min="0" max="1" step=".05" value="${vol.s}"><label>Backup</label><button class="sec" id="ex">Export progress</button><button class="sec" id="im">Import progress</button><input id="imf" type="file" accept=".json,application/json" hidden><p id="bkm" style="font-size:13px"></p><button id="ok">Done</button>`);
 $("#ex").onclick=()=>{exportData();$("#bkm").textContent="Backup file downloaded ✔"};
 $("#im").onclick=()=>$("#imf").click();
 $("#imf").onchange=e=>{const f=e.target.files[0];if(f&&confirm("Importing replaces your current saves and endings. Continue?"))importData(f,t=>$("#bkm").textContent=t);e.target.value=""};
 $("#vm").oninput=e=>{vol.m=+e.target.value;setVol()};$("#vs").oninput=e=>{vol.s=+e.target.value};
 $("#ok").onclick=()=>{const v=$("#sn")?clean($("#sn").value):"";if(v)V.name=v;localStorage.crp_vol=JSON.stringify(vol);closeM()}}
function pause(){
 modal(`<h3>Menu</h3><button id="a1">Save</button><button id="a2">Load</button><button id="a3">Settings</button><button class="sec" id="a4">Main menu</button><button class="sec" id="cx">Close</button>`);
 $("#a1").onclick=()=>slots(1);$("#a2").onclick=()=>slots(0);$("#a3").onclick=settings;$("#a4").onclick=()=>{closeM();menu()};$("#cx").onclick=closeM}

function pw(){
 modal(`<h3>Password</h3><input id="pi" type="password"><button id="ok">OK</button><button class="sec" id="cx">Cancel</button>`);
 $("#ok").onclick=()=>{if($("#pi").value==PASS){admin=true;sessionStorage.adm=1;panel()}else{$("#pi").value="";$("#pi").placeholder="Wrong password"}};
 $("#cx").onclick=closeM}
function panel(){
 modal(`<h3>Admin: jump to part</h3>`+Object.keys(P).map(k=>`<button data-p="${k}">${k}</button>`).join("")+
  GIRLS.map(g=>`<button class="sec" data-m="${g.n}">Max ♥ ${g.n}: ${testMax.has(g.n)?"ON":"OFF"}</button>`).join("")+
  `<button class="sec" id="mm">Main menu</button><button class="sec" id="cx">Close</button>`);
 document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>jump(b.dataset.p));
 document.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{const g=b.dataset.m;testMax.has(g)?testMax.delete(g):testMax.add(g);panel()});
 $("#mm").onclick=()=>{closeM();menu()};$("#cx").onclick=closeM}

function pick(b,a){sfx();b.classList.add("sel");setTimeout(()=>{b.classList.remove("sel");
 if(a=="new"){if(!ready){$("#err").style.display="block";return}newGame()}
 else if(a=="load")slots(0);else if(a=="end")endings();else if(a=="let")letter();else settings()},220)}

/* ---------- boot ---------- */
$("#mg").innerHTML=MENUGIRLS.map(g=>`<img src="${u(CH+g.f)}" alt="" style="--x:${g.x}%;--h:${g.h}%;--z:${g.z};--d:${g.d}s">`).join("");
$("#logo").innerHTML="CharacterRP".split("").map((c,n)=>`<span style="--d:${n*.06}s;--r:${[-6,4,-3,6,-5,3,-4,5,-2,4,-6][n]}deg">${c}</span>`).join("");
[["new","NEW GAME"],["load","LOAD"],["set","SETTINGS"],["end","ENDINGS"],["let","LETTER"]].forEach(([a,t],n)=>{
 const b=document.createElement("button");b.className="mi";b.style.setProperty("--i",n);b.innerHTML=`<span>${t}</span>`;b.onclick=()=>pick(b,a);$("#items").append(b);
 if(a=="let"){b.classList.add("letter");b.innerHTML="<span>✉ LETTER <em></em></span>"}});

$("#stage").onclick=()=>{if(lock)return;if(nobox){setNobox(false);return}typing?done():next()};
["#modal","#choices","#phr","#menu","#gear","#hud","#eye","#hub"].forEach(s=>$(s).addEventListener("click",e=>e.stopPropagation()));
$("#menu").addEventListener("click",()=>{const m=$("#menu");if(m.classList.contains("go"))return;
 m.classList.add("go");sfx();kickAudio();if(matchMedia("(pointer:coarse)").matches)fs()});
$("#gear").onclick=()=>admin?panel():pw();
$("#hamb").onclick=pause;
$("#eye").onclick=()=>setNobox(!nobox);
/* ---------- preloading (images + music + sfx, so nothing pops in during play) ---------- */
function preload(){const I=new Set,M=new Set,F=new Set(["Button1.wav"]),miss=[];
 I.add(u(BG+"MainMenu1.jpg"));MENUGIRLS.concat(GIRLS).forEach(g=>I.add(u(CH+g.f)));M.add(MENU_BGM);M.add(LETTER_BGM);
 L.forEach(r=>{const pic=r.match(/^>([^|@]+\.(?:jpe?g|png|gif|webp))\|/i);if(pic)I.add(u(RI+pic[1]));if(r[0]!="@")return;const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2).trim();
  if((c=="bg"||c=="cg")&&x!="black")I.add(u(BG+x));else if(c=="show"||c=="add")I.add(u(CH+x.split(" ")[0]));
  else if(c=="music"&&x!="stop")M.add(x);else if(c=="sfx")F.add(x.split(" ")[0]);else if(c=="tb"&&x!="off")I.add(u(CH+x))});
 M.forEach(f=>{const a=trk(f).a;a.load()}); // music buffers in the background
 F.forEach(f=>{const a=new Audio(u(SF+f));a.preload="auto";a.load();SFX[f]=a});
 let n=0;const T=I.size,tk=()=>{$("#err").textContent=`Loading… ${++n}/${T}`};
 return Promise.all([...I].map(src=>new Promise(r=>{const m=new Image();imgs.push(m);
  m.onload=()=>(m.decode?m.decode().catch(()=>{}):Promise.resolve()).then(()=>{tk();r()});
  m.onerror=()=>{miss.push(decodeURI(src));tk();r()};m.src=src})))
 .then(()=>{$("#err").textContent=miss.length?"Missing files: "+miss.join(", "):""})}

menu();
const lost=[]; // story files that couldn't be loaded: the game still starts, and the menu names them
Promise.all(SCRIPTS.map(f=>fetch(f+"?v="+Date.now()).then(r=>{if(!r.ok)throw 0;return r.text()}).catch(()=>{lost.push(f);return ""})))
 .then(a=>{if(lost.length==SCRIPTS.length)throw 0;a.join("\n").split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith("//")).forEach(r=>{
  if(r.startsWith("@part "))P[r.slice(6).trim()]=L.length;
  if(r.startsWith("@label "))LB[r.slice(7).trim()]=L.length;
  L.push(r)});return preload()}).then(()=>{ready=true;if(lost.length)$("#err").textContent=`Missing story files: ${lost.join(", ")} ${$("#err").textContent}`})
 .catch(()=>$("#err").textContent=`Could not load the story. Open the game through GitHub Pages, not as a local file.`);
