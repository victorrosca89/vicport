// tipul de sticlă ales în Setări
(()=>{const set=()=>{let v;try{v=localStorage.getItem("vp-glass-kind")}catch{}let r;try{r=JSON.parse(localStorage.getItem("vp-prefs")||"{}").reduce}catch{}document.documentElement.dataset.glass=r?"off":["frosted","dark","off"].includes(v)?v:"liquid"};set();addEventListener("storage",set)})();
(()=>{

document.addEventListener("pointerout",e=>{const f=e.target.closest?.(".folder");if(f&&!f.contains(e.relatedTarget)&&f.contains(document.activeElement))document.activeElement.blur()});
document.querySelectorAll("footer .fl,.site-links").forEach(n=>{if(n.children.length<8)return;n.classList.add("vp-less");const b=n.appendChild(document.createElement("button"));b.className="vp-more btn";b.textContent="Toate paginile";b.onclick=()=>b.textContent=n.classList.toggle("vp-less")?"Toate paginile":"Mai puține"});
document.querySelectorAll("main section,main p").forEach(e=>{const t=e.textContent;if(!t.startsWith("Autentifică-te"))return;e.classList.add("vp-hold");const done=()=>{e.classList.remove("vp-hold");o.disconnect()},o=new MutationObserver(done);o.observe(e,{childList:true});setTimeout(done,4000)});
})();
(()=>{const root=document.documentElement;let y=scrollY,t;
addEventListener("scroll",()=>{root.classList.toggle("vp-hide",scrollY>y&&scrollY>80);y=scrollY},{passive:true});
for(const ev of["pointermove","pointerdown"])addEventListener(ev,e=>{if(e.clientY>innerHeight-90)root.classList.remove("vp-hide")},{passive:true});

})();


(()=>{const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
// dosarele intră la derulare; se mișcă tot dosarul, deci fila rămâne lipită
const io=new IntersectionObserver(l=>{let i=0;for(const x of l){if(!x.isIntersecting)continue;io.unobserve(x.target);x.target.animate([{opacity:0,translate:(i%2?"90px":"-90px")+" 130px",scale:".85"},{opacity:1,translate:"0 0",scale:"1"}],{duration:1100,delay:i++*140,easing:"cubic-bezier(.2,1.25,.3,1)",fill:"backwards"})}},{threshold:.01});
if(!still)document.querySelectorAll(".folder").forEach(f=>io.observe(f));
})();

// permisiunea pentru notificări: browserul o cere la prima atingere sau clic
(()=>{if(!("Notification" in window)||!("serviceWorker" in navigator))return;
const subscribe=async()=>{try{const push=await import("./push.js?v=110"),{onAuthChange}=await import("./firebase.js?v=102");onAuthChange(u=>{if(u)push.syncPush()})}catch(e){console.warn("push:",e.message)}};
if(Notification.permission==="granted")return subscribe();
if(Notification.permission!=="default")return;
try{if(sessionStorage.getItem("vp-perm"))return}catch{}
addEventListener("click",()=>{try{sessionStorage.setItem("vp-perm","1")}catch{}if(Notification.permission==="default")Notification.requestPermission().then(p=>{if(p==="granted"){document.querySelector(".vp-pop.ask")?.remove();subscribe()}})},{once:true,capture:true})})();

// pagini blocate temporar din Admin Studio (serverul spune cine are voie)
(async()=>{const page=document.documentElement.dataset.page,API=window.VICPORT_API_BASE||"https://victorrosca89-room89.hf.space";if(!page||page==="admin")return;window.VICPORT_API_BASE=API;
try{const {onAuthChange,getIdToken,loginWithGoogle}=await import("./firebase.js?v=102");let box,user=null;
const check=async()=>{try{const headers=user?{Authorization:"Bearer "+await getIdToken()}:{};
const r=await fetch(API+"/api/pages-lock",{headers,cache:"no-store"});if(!r.ok)return;const d=await r.json();
const locked=d.pages.includes(page)&&!d.allowed;
if(!locked){if(box){box.remove();box=null;location.reload()}return}
if(!box){box=document.body.appendChild(document.createElement("div"));box.className="mnt vp-pagelock";box.setAttribute("role","alertdialog");
[...document.body.children].forEach(e=>e!==box&&(e.inert=true))}
box.innerHTML='<div class="mnt-card"><img src="assets/logo-144.png" width="72" height="72" alt=""><h1>Pagină în mentenanță</h1><p>Revenim curând. Restul site-ului funcționează.</p>'+(user?"":'<button type="button" class="btn btn-dark">Am acces: intră în cont</button>')+(page==="portofoliu"?"":'<a class="btn btn-ghost" href="portofoliu.html">Înapoi la Portofoliu</a>')+'</div>';
box.querySelector("button")?.addEventListener("click",()=>loginWithGoogle().catch(e=>alert(e.message)))
}catch(e){console.warn("pages-lock:",e.message)}};
onAuthChange(u=>{user=u;check()});setInterval(()=>{if(!document.hidden)check()},60000)
}catch(e){console.warn("pages-lock:",e.message)}})();
