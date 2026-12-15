const $=s=>document.querySelector(s),
BG="Assets/Backgrounds/",CH="Assets/Characters/",SCRIPT="Story/Prelude1.txt",PASS="AdminYuki",
NARR=["IdU","Action","Note"];
let L=[],P={},i=0,V={name:"Player"},lock=true,playing=false,typing=null,cur="",admin=sessionStorage.adm=="1";
const sub=s=>s.replace(/\{name\}/g,V.name);

function setBg(f,now){const b=$("#bg");b.onload=()=>b.style.opacity=1;
 if(b.src.endsWith(BG+f)){b.style.opacity=1;return}
 if(now||!b.getAttribute("src")){b.src=BG+f;return}
 b.style.opacity=0;setTimeout(()=>b.src=BG+f,250)}
function show(f){const s=$("#spr");s.src=CH+f;s.classList.add("on")}
function hide(){$("#spr").classList.remove("on")}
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
 const r=L[i++];if(r[0]!="@")return line(r);
 const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2);
 if(c=="bg")setBg(x);else if(c=="show")show(x);else if(c=="hide")hide();else if(c=="shake")shake();
 else if(c=="name")return ask();else if(c=="choice")return choose();else if(c=="end")return end();
 next()}

function choose(){
 const o=[],c=$("#choices");while(L[i]&&L[i][0]==">")o.push(L[i++].slice(1));
 lock=true;c.innerHTML="";c.style.display="flex";
 o.forEach(s=>{const [t,r]=s.split("|").map(x=>x.trim()),b=document.createElement("button");
  b.textContent=sub(t);b.onclick=()=>{c.style.display="none";lock=false;line(r)};c.append(b)})}

function ask(){
 modal(`<h3>What's your name?</h3><input id="ni" maxlength="16" autocomplete="off"><button id="ok">OK</button>`);
 $("#ok").onclick=()=>{const v=$("#ni").value.trim();if(!v)return;V.name=v;closeM();next()}}

function end(){playing=false;
 modal(`<h3>End of Prelude 1</h3><p>To be continued…</p><button id="mm">Main menu</button>`);
 $("#mm").onclick=()=>{closeM();menu()}}
function menu(){playing=false;lock=true;hide();$("#box").classList.remove("on");$("#choices").style.display="none";
 setBg("MainMenu1.jpg",1);$("#menu").style.display="flex"}

function jump(n){ // restore bg/sprite from earlier lines, then start at the part
 closeM();$("#menu").style.display="none";$("#choices").style.display="none";hide();
 for(let k=0;k<P[n];k++){const r=L[k];if(r[0]!="@")continue;const c=r.slice(1).split(" ")[0],x=r.slice(c.length+2);
  if(c=="bg")setBg(x,1);if(c=="show")show(x);if(c=="hide")hide()}
 playing=true;lock=false;i=P[n];next()}

function modal(h){const m=$("#modal");m.innerHTML=`<div class="card">${h}</div>`;m.style.display="flex";lock=true;
 m.querySelectorAll("input").forEach(x=>x.onkeydown=e=>e.key=="Enter"&&$("#ok").click());
 const f=m.querySelector("input");f&&f.focus()}
function closeM(){$("#modal").style.display="none";lock=!playing||$("#choices").style.display=="flex"}

function pw(){
 modal(`<h3>Password</h3><input id="pi" type="password"><button id="ok">OK</button><button class="sec" id="cx">Cancel</button>`);
 $("#ok").onclick=()=>{if($("#pi").value==PASS){admin=true;sessionStorage.adm=1;panel()}else{$("#pi").value="";$("#pi").placeholder="Wrong password"}};
 $("#cx").onclick=closeM}
function panel(){
 modal(`<h3>Admin: jump to part</h3>`+Object.keys(P).map(k=>`<button data-p="${k}">${k}</button>`).join("")+
  `<button class="sec" id="mm">Main menu</button><button class="sec" id="cx">Close</button>`);
 document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>jump(b.dataset.p));
 $("#mm").onclick=()=>{closeM();menu()};$("#cx").onclick=closeM}

$("#stage").onclick=()=>{if(lock)return;typing?done():next()};
["#modal","#choices","#menu","#gear"].forEach(s=>$(s).addEventListener("click",e=>e.stopPropagation()));
$("#gear").onclick=()=>admin?panel():pw();
$("#start").onclick=()=>{$("#menu").style.display="none";V.name="Player";playing=true;lock=false;i=0;next()};
menu();
fetch(SCRIPT).then(r=>r.text()).then(t=>{
 t.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith("//")).forEach(r=>{
  if(r.startsWith("@part "))P[r.slice(6).trim()]=L.length;L.push(r)});
 $("#start").disabled=false;$("#start").textContent="Start"})
 .catch(()=>$("#menu p").textContent="Could not load the story. Open the game through GitHub Pages, not as a local file.");
