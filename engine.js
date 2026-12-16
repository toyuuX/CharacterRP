const $=s=>document.querySelector(s),
BG="Assets/Backgrounds/",CH="Assets/Characters/",MU="Assets/Music/",SF="Assets/Sfx/",SCRIPT="Story/Prelude1.txt",PASS="AdminYuki",
NARR=["IdU","Action","Note"],MENU_BGM="NoMoreWhatIfs.opus",clean=s=>s.replace(/[<>&"]/g,"").trim();
let L=[],P={},i=0,shown=0,ready=false,V={name:"Player"},lock=true,playing=false,typing=null,cur="",side="right",
admin=sessionStorage.adm=="1",vol=JSON.parse(localStorage.crp_vol||'{"m":0.6,"s":0.8}');
const A=new Audio(),S=new Audio(SF+"Button1.wav");A.loop=true;A.volume=vol.m;
const sub=s=>s.replace(/\{name\}/g,V.name);

function music(f){if(!f||f=="stop"){A.pause();return}
 if(!A.src.endsWith(MU+f))A.src=MU+f;A.play().catch(()=>{})}
function sfx(){const s=S.cloneNode();s.volume=vol.s;s.play().catch(()=>{})}
async function fs(){try{await document.documentElement.requestFullscreen();await screen.orientation.lock("landscape")}catch(e){}}
function ui(){$("#hamb").style.display=playing?"block":"none"}

function setBg(f,now){const b=$("#bg");b.onload=()=>b.style.opacity=1;
 if(b.src.endsWith(BG+f)){b.style.opacity=1;return}
 if(now||!b.getAttribute("src")){b.src=BG+f;return}
 b.style.opacity=0;setTimeout(()=>b.src=BG+f,250)}
function show(a,now){const [f,d]=a.split(" "),s=$("#spr");side=d||"right";
 s.style.transition="none";s.src=CH+f;
 s.style.transform=now?"none":`translateX(${side=="left"?-160:160}%)`;s.style.opacity=now?1:0;void s.offsetWidth;
 s.style.transition="transform .6s cubic-bezier(.2,.9,.3,1),opacity .4s";s.style.transform="none";s.style.opacity=1}
function hide(now){const s=$("#spr");
 if(now){s.style.transition="none";s.style.opacity=0;return}
 s.style.transition="transform .5s ease-in,opacity .4s";s.style.transform=`translateX(${side=="left"?-160:160}%)`;s.style.opacity=0}
function shake(){const g=$("#stage");g.classList.remove("shake");void g.offsetWidth;g.classList.add("shake")}

function say(w,t){
 w=sub(w);cur=sub(t);const n=NARR.includes(w);
 $("#who").textContent=w;$("#who").style.display=n?"none":"block";
 $("#txt").className=n?"narr":"";$("#box").classList.add("on");$("#more").style.opacity=0;
 let k=0;clearInterval(typing);
 typing=setInterval(()=>{$("#txt").textContent=cur.slice(0,++k);if(k>=cur.length)done()},18)}
function done(){clearInterval(typing);typing=null;$("#txt").textContent=cur;$("#more").style.opacity=1}
function line(r){const m=r.match(/^([^:]{1,24}):\s*(.*)$/);m?say(m[1],m[2]):say("Action",r)}

function next(){
 if(i>=L.length)return end();
 const r=L[i++];if(r[0]!="@"){shown=i-1;return line(r)}
 const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2);
 if(c=="bg")setBg(x);else if(c=="show")show(x);else if(c=="hide")hide();else if(c=="shake")shake();else if(c=="music")music(x);
 else if(c=="name")return ask();else if(c=="choice")return choose();else if(c=="end")return end();
 next()}

function choose(){
 const o=[],c=$("#choices");while(L[i]&&L[i][0]==">")o.push(L[i++].slice(1));
 lock=true;c.innerHTML="";c.style.display="flex";
 o.forEach(s=>{const [t,r]=s.split("|").map(x=>x.trim()),b=document.createElement("button");
  b.textContent=sub(t);b.onclick=()=>{c.style.display="none";lock=false;line(r)};c.append(b)})}

function ask(){
 modal(`<h3>What's your name?</h3><input id="ni" maxlength="16" autocomplete="off"><button id="ok">OK</button>`);
 $("#ok").onclick=()=>{const v=clean($("#ni").value);if(!v)return;V.name=v;closeM();next()}}

function end(){playing=false;ui();
 modal(`<h3>End of Prelude 1</h3><p>To be continued…</p><button id="mm">Main menu</button>`);
 $("#mm").onclick=()=>{closeM();menu()}}
function menu(){playing=false;lock=true;hide(1);$("#box").classList.remove("on");$("#choices").style.display="none";
 setBg("MainMenu1.jpg",1);music(MENU_BGM);ui();$("#menu").style.display="flex"}

function resume(idx,name){ // rebuild bg/sprite/music from earlier lines, then continue at idx
 closeM();$("#menu").style.display="none";$("#choices").style.display="none";hide(1);if(name)V.name=name;
 for(let k=0;k<idx;k++){const r=L[k];if(r[0]!="@")continue;const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2);
  if(c=="bg")setBg(x,1);if(c=="show")show(x,1);if(c=="hide")hide(1);if(c=="music")music(x)}
 playing=true;lock=false;i=idx;ui();next()}
const jump=n=>resume(P[n]);

function modal(h){const m=$("#modal");m.innerHTML=`<div class="card">${h}</div>`;m.style.display="flex";lock=true;
 m.querySelectorAll("button").forEach(b=>b.addEventListener("click",sfx));
 m.querySelectorAll("input").forEach(x=>x.addEventListener("keydown",e=>{if(e.key=="Enter"&&$("#ok"))$("#ok").click()}));
 const f=m.querySelector("input");f&&f.focus()}
function closeM(){$("#modal").style.display="none";lock=!playing||$("#choices").style.display=="flex"}

function slots(save){
 const g=n=>JSON.parse(localStorage["crp"+n]||"null");
 modal(`<h3>${save?"Save":"Load"}</h3>`+[1,2,3].map(n=>{const d=g(n);return `<button data-s="${n}">${n}: ${d?d.label:"Empty"}</button>`}).join("")+`<button class="sec" id="cx">Cancel</button>`);
 $("#cx").onclick=closeM;
 document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const n=b.dataset.s,d=g(n);
  if(save){const p=Object.keys(P).filter(k=>P[k]<=shown).pop();
   localStorage["crp"+n]=JSON.stringify({i:shown,name:V.name,label:`${p} · ${V.name} · ${new Date().toLocaleDateString()}`});slots(true)}
  else if(d)resume(d.i,d.name)})}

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
 if(a=="new"){if(!ready){$("#err").textContent="Story still loading…";return}
  $("#menu").style.display="none";V.name="Player";playing=true;lock=false;i=0;ui();next()}
 else if(a=="load")slots(0);else settings()},220)}

$("#logo").innerHTML="CharacterRP".split("").map((c,n)=>`<span style="--d:${n*.06}s;--r:${[-6,4,-3,6,-5,3,-4,5,-2,4,-6][n]}deg">${c}</span>`).join("");
[["new","NEW GAME"],["load","LOAD"],["set","SETTINGS"]].forEach(([a,t],n)=>{
 const b=document.createElement("button");b.className="mi";b.style.setProperty("--i",n);b.innerHTML=`<span>${t}</span>`;b.onclick=()=>pick(b,a);$("#items").append(b)});

$("#stage").onclick=()=>{if(lock)return;typing?done():next()};
["#modal","#choices","#menu","#gear","#hamb"].forEach(s=>$(s).addEventListener("click",e=>e.stopPropagation()));
$("#menu").addEventListener("click",()=>{const m=$("#menu");if(m.classList.contains("go"))return;
 m.classList.add("go");sfx();A.play().catch(()=>{});if(matchMedia("(pointer:coarse)").matches)fs()});
$("#gear").onclick=()=>admin?panel():pw();
$("#hamb").onclick=pause;
menu();
fetch(SCRIPT+"?v="+Date.now()).then(r=>r.text()).then(t=>{
 t.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith("//")).forEach(r=>{
  if(r.startsWith("@part "))P[r.slice(6).trim()]=L.length;L.push(r)});ready=true})
 .catch(()=>$("#err").textContent="Could not load the story. Open the game through GitHub Pages, not as a local file.");
