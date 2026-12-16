const $=s=>document.querySelector(s),
BG="Assets/Backgrounds/",CH="Assets/Characters/",MU="Assets/Music/",SF="Assets/Sfx/",
SCRIPTS=["Story/Prelude1.txt","Story/Prelude2.txt"],PASS="AdminYuki",
NARR=["IdU","Action","Note"],MENU_BGM="NoMoreWhatIfs.opus",clean=s=>s.replace(/[<>&"]/g,"").trim(),
DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],SLOTS=5,MAXPTS=9,
CHARS={"Vodyanitsa":"Vodyanitsa","Ye Shungguang":"Ysg","Lindverne":"Lindverne"}, // speaker name -> Assets/Characters/<folder>
TR="transform .6s cubic-bezier(.2,.9,.3,1),opacity .4s,scale .25s,filter .25s",
SPR={main:$("#spr"),add:$("#spr2")};
let L=[],P={},LB={},i=0,shown=0,ready=false,V={name:"Player"},lock=true,playing=false,typing=null,cur="",nobox=false,
admin=sessionStorage.adm=="1",vol=JSON.parse(localStorage.crp_vol||'{"m":0.6,"s":0.8}');
const fresh=()=>({bg:"",music:"",spr:{main:null,add:null},day:"Monday",pts:{},miss:{},stack:[],cg:false});
let st=fresh();
const A=new Audio(),S=new Audio(SF+"Button1.wav");A.loop=true;A.volume=vol.m;
const sub=s=>s.replace(/\{name\}/g,V.name);

/* ---------- audio ---------- */
function music(f,at){if(!f||f=="stop"){A.pause();return}
 if(!A.src.endsWith(MU+f)){A.src=MU+f;if(at)A.addEventListener("loadedmetadata",()=>{try{A.currentTime=at}catch(e){}},{once:true})}
 A.play().catch(()=>{})}
function sfx(){const s=S.cloneNode();s.volume=vol.s;s.play().catch(()=>{})}
function sfxFile(f){const s=new Audio(SF+f);s.volume=vol.s;s.play().catch(()=>{})}
async function fs(){try{await document.documentElement.requestFullscreen();await screen.orientation.lock("landscape")}catch(e){}}

/* ---------- HUD / calendar ---------- */
function ui(){$("#hud").style.display=playing?"flex":"none";$("#stage").classList.toggle("cg",playing&&st.cg)}
function renderCal(){const n=DAYS.indexOf(st.day);
 $("#cal").innerHTML=DAYS.map((d,k)=>`<b class="${k==n?"on":k<n?"past":""}"><span>${d.slice(0,3).toUpperCase()}</span></b>`).join("")}
function dayCard(d){const c=$("#daycard");c.querySelector("b").textContent=d.toUpperCase();
 c.classList.remove("on");void c.offsetWidth;c.classList.add("on");setTimeout(()=>c.classList.remove("on"),1900)}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.remove("on");void e.offsetWidth;e.classList.add("on")}
function setNobox(v){nobox=v;$("#stage").classList.toggle("nobox",v)}

/* ---------- background ---------- */
function setBg(f,now){const b=$("#bg");b.onload=()=>b.style.opacity=1;
 if(b.src.endsWith(BG+f)){b.style.opacity=1;return}
 if(now||!b.getAttribute("src")){b.src=BG+f;return}
 b.style.opacity=0;setTimeout(()=>b.src=BG+f,250)}

/* ---------- sprites (two slots: main + add) ---------- */
function layoutSp(){const n=Object.values(SPR).filter(s=>s.style.display!="none"&&s.dataset.h!="1").length;$("#sw").classList.toggle("pair",n>1)}
function spShow(slot,a,now){const s=SPR[slot];
 s.dataset.h="";s.style.display="block";s.style.order=a.side=="left"?0:1;
 s.style.transition="none";s.src=CH+a.f;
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
function pushScene(){st.stack.push({bg:st.bg,music:st.music,at:A.currentTime||0,spr:JSON.parse(JSON.stringify(st.spr))})}
function popScene(now){const o=st.stack.pop();if(!o)return;
 st.bg=o.bg;if(o.bg)setBg(o.bg,now);
 st.music=o.music;music(o.music,o.at);
 ["main","add"].forEach(k=>{if(st.spr[k]){spHide(k,st.spr[k].side,1);st.spr[k]=null}});
 ["main","add"].forEach(k=>{if(o.spr[k]){st.spr[k]=o.spr[k];spShow(k,o.spr[k],now)}})}

/* ---------- commands ---------- */
function apply(c,x,now){ // now = silent (resume / admin jump)
 if(c=="bg"){st.bg=x;setBg(x,now)}
 else if(c=="show"){const [f,d]=x.split(" ");if(st.spr.add){spHide("add",null,1);st.spr.add=null}
  st.spr.main={f,side:d||"right"};spShow("main",st.spr.main,now)}
 else if(c=="add"){const [f,d]=x.split(" "),m=st.spr.main;
  st.spr.add={f,side:d||(m&&m.side=="left"?"right":"left")};spShow("add",st.spr.add,now)}
 else if(c=="hide"){const sd=x.trim();["main","add"].forEach(k=>{const a=st.spr[k];
  if(a&&(!sd||a.side==sd)){spHide(k,a.side,now);st.spr[k]=null}});layoutSp()}
 else if(c=="music"){st.music=x=="stop"?"":x;music(x)}
 else if(c=="day"){st.day=DAYS.includes(x)?x:st.day;renderCal()}
 else if(c=="push")pushScene();
 else if(c=="pop")popScene(now);
 else if(c=="cg"){pushScene();["main","add"].forEach(k=>{const a=st.spr[k];if(a){spHide(k,a.side,now);st.spr[k]=null}});
  st.bg=x;setBg(x,now);st.cg=true;setNobox(false);ui()}
 else if(c=="endcg"){popScene(now);st.cg=false;setNobox(false);ui()}
 else if(!now){
  if(c=="shake")shake();
  else if(c=="sfx")sfxFile(x);
  else if(c=="point"){const k=x.lastIndexOf(" "),n=x.slice(0,k).trim(),v=+x.slice(k+1)||0;
   st.pts[n]=Math.min(MAXPTS,(st.pts[n]||0)+v);if(v<=0)st.miss[n]=(st.miss[n]||0)+1;
   if(v>0&&n!="Quiz")toast(`♥ ${n} +${v}`)}}}

/* ---------- dialogue ---------- */
function say(w,t){
 w=sub(w);const n=NARR.includes(w);cur=n?sub(t):"“"+sub(t)+"”"; // spoken lines get quotation marks, narration does not
 $("#who").textContent=w;$("#who").style.display=n?"none":"block";focus(n?"":w);
 $("#txt").className=n?"narr":"";$("#box").classList.add("on");$("#more").style.opacity=0;
 let k=0;clearInterval(typing);
 typing=setInterval(()=>{$("#txt").textContent=cur.slice(0,++k);if(k>=cur.length)done()},18)}
function done(){clearInterval(typing);typing=null;$("#txt").textContent=cur;$("#more").style.opacity=1}
function line(r){const m=r.match(/^([^:]{1,24}):\s*(.*)$/);m?say(m[1],m[2]):say("Action",r)}

function next(){
 if(i>=L.length)return end();
 const r=L[i++];if(r[0]!="@"){shown=i-1;return line(r)}
 const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2).trim();
 if(c=="name")return ask();
 if(c=="choice")return choose(x);
 if(c=="end")return end();
 if(c=="goto"){if(x in LB)i=LB[x];return next()}
 if(c=="day"&&DAYS.includes(x)&&x!=st.day){apply(c,x);lock=true;dayCard(x);
  return setTimeout(()=>{lock=false;next()},1900)}
 apply(c,x);next()}

// @choice [Title | Question]  then  >Button text | response line      (old style)
//                                   >Button text | @goto label        (branching)
function choose(h){
 const o=[],c=$("#choices");while(L[i]&&L[i][0]==">")o.push(L[i++].slice(1));
 lock=true;c.innerHTML="";c.style.display="flex";
 if(h){const [t,q]=h.split("|").map(s=>s.trim());c.insertAdjacentHTML("beforeend",`<h2>${q?`<small>${clean(t)}</small>${clean(q)}`:clean(t)}</h2>`)}
 o.forEach(s=>{const k=s.indexOf("|"),t=s.slice(0,k).trim(),r=s.slice(k+1).trim(),b=document.createElement("button");
  b.textContent=sub(t);b.onclick=()=>{c.style.display="none";lock=false;sfx();
   if(r.startsWith("@goto ")){const g=r.slice(6).trim();if(g in LB)i=LB[g];next()}else line(r)};c.append(b)})}

function ask(){
 modal(`<h3>What's your name?</h3><input id="ni" maxlength="16" autocomplete="off"><button id="ok">OK</button>`);
 $("#ok").onclick=()=>{const v=clean($("#ni").value);if(!v)return;V.name=v;closeM();next()}}

function end(){playing=false;ui();const p=Object.keys(P).filter(k=>P[k]<=i).pop();
 modal(`<h3>End of ${p||"the story"}</h3><p>To be continued…</p><button id="mm">Main menu</button>`);
 $("#mm").onclick=()=>{closeM();menu()}}
function menu(){playing=false;lock=true;spClear();focus("");st=fresh();setNobox(false);$("#box").classList.remove("on");$("#choices").style.display="none";
 $("#daycard").classList.remove("on");setBg("MainMenu1.jpg",1);music(MENU_BGM);ui();$("#menu").style.display="flex"}

function resume(idx,name,snap){ // snap = saved state; without it, rebuild from earlier lines
 closeM();$("#menu").style.display="none";$("#choices").style.display="none";if(name)V.name=name;
 spClear();st=fresh();setNobox(false);
 if(snap){st=Object.assign(fresh(),snap);
  if(st.bg)setBg(st.bg,1);music(st.music);
  ["main","add"].forEach(k=>{if(st.spr[k])spShow(k,st.spr[k],1)})}
 else for(let k=0;k<idx;k++){const r=L[k];if(r[0]!="@")continue;const c=r.slice(1).split(" ")[0];apply(c,r.slice(c.length+2).trim(),1)}
 renderCal();playing=true;lock=false;i=idx;ui();next()}
const jump=n=>resume(P[n]);
function newGame(){spClear();st=fresh();V.name="Player";renderCal();setNobox(false);
 $("#menu").style.display="none";playing=true;lock=false;i=0;ui();next()}

/* ---------- modals ---------- */
function modal(h){const m=$("#modal");m.innerHTML=`<div class="card">${h}</div>`;m.style.display="flex";lock=true;
 m.querySelectorAll("button").forEach(b=>b.addEventListener("click",sfx));
 m.querySelectorAll("input").forEach(x=>x.addEventListener("keydown",e=>{if(e.key=="Enter"&&$("#ok"))$("#ok").click()}));
 const f=m.querySelector("input");f&&f.focus()}
function closeM(){$("#modal").style.display="none";lock=!playing||$("#choices").style.display=="flex"}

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
 `<label>Music</label><input id="vm" type="range" min="0" max="1" step=".05" value="${vol.m}"><label>Sound FX</label><input id="vs" type="range" min="0" max="1" step=".05" value="${vol.s}"><button id="ok">Done</button>`);
 $("#vm").oninput=e=>{vol.m=A.volume=+e.target.value};$("#vs").oninput=e=>{vol.s=+e.target.value};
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
  `<button class="sec" id="mm">Main menu</button><button class="sec" id="cx">Close</button>`);
 document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>jump(b.dataset.p));
 $("#mm").onclick=()=>{closeM();menu()};$("#cx").onclick=closeM}

function pick(b,a){sfx();b.classList.add("sel");setTimeout(()=>{b.classList.remove("sel");
 if(a=="new"){if(!ready){$("#err").textContent="Story still loading…";return}newGame()}
 else if(a=="load")slots(0);else settings()},220)}

/* ---------- boot ---------- */
$("#logo").innerHTML="CharacterRP".split("").map((c,n)=>`<span style="--d:${n*.06}s;--r:${[-6,4,-3,6,-5,3,-4,5,-2,4,-6][n]}deg">${c}</span>`).join("");
[["new","NEW GAME"],["load","LOAD"],["set","SETTINGS"]].forEach(([a,t],n)=>{
 const b=document.createElement("button");b.className="mi";b.style.setProperty("--i",n);b.innerHTML=`<span>${t}</span>`;b.onclick=()=>pick(b,a);$("#items").append(b)});

$("#stage").onclick=()=>{if(lock)return;if(nobox){setNobox(false);return}typing?done():next()};
["#modal","#choices","#menu","#gear","#hud","#eye"].forEach(s=>$(s).addEventListener("click",e=>e.stopPropagation()));
$("#menu").addEventListener("click",()=>{const m=$("#menu");if(m.classList.contains("go"))return;
 m.classList.add("go");sfx();A.play().catch(()=>{});if(matchMedia("(pointer:coarse)").matches)fs()});
$("#gear").onclick=()=>admin?panel():pw();
$("#hamb").onclick=pause;
$("#eye").onclick=()=>setNobox(!nobox);
menu();
Promise.all(SCRIPTS.map(f=>fetch(f+"?v="+Date.now()).then(r=>{if(!r.ok)throw f;return r.text()})))
 .then(a=>{a.join("\n").split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith("//")).forEach(r=>{
  if(r.startsWith("@part "))P[r.slice(6).trim()]=L.length;
  if(r.startsWith("@label "))LB[r.slice(7).trim()]=L.length;
  L.push(r)});ready=true})
 .catch(f=>$("#err").textContent=`Could not load ${typeof f=="string"?f:"the story"}. Open the game through GitHub Pages, not as a local file.`);
