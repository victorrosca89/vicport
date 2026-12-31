(()=>{

document.addEventListener("pointerout",e=>{const f=e.target.closest?.(".folder");if(f&&!f.contains(e.relatedTarget)&&f.contains(document.activeElement))document.activeElement.blur()});
document.querySelectorAll("footer .fl,.site-links").forEach(n=>{if(n.children.length<8)return;n.classList.add("vp-less");const b=n.appendChild(document.createElement("button"));b.className="vp-more btn";b.textContent="Toate paginile";b.onclick=()=>b.textContent=n.classList.toggle("vp-less")?"Toate paginile":"Mai puține"});
document.querySelectorAll("main section,main p").forEach(e=>{const t=e.textContent;if(!t.startsWith("Autentifică-te"))return;e.classList.add("vp-wait");const done=()=>{e.classList.remove("vp-wait");o.disconnect()},o=new MutationObserver(done);o.observe(e,{childList:true});setTimeout(done,4000)});
})();
(()=>{const root=document.documentElement;let y=scrollY,t;
addEventListener("scroll",()=>{root.classList.toggle("vp-hide",scrollY>y&&scrollY>80);y=scrollY},{passive:true});
for(const ev of["pointermove","pointerdown"])addEventListener(ev,e=>{if(e.clientY>innerHeight-90)root.classList.remove("vp-hide")},{passive:true});

const real=window.fetch;let n=0,el;window.fetch=async(u,o)=>{const url=String(u.url||u);if(!url.includes("/api/")||/sync|signal|ping|meet\//.test(url))return real(u,o);n++;const d=setTimeout(()=>{if(!el){el=document.body.appendChild(document.createElement("div"));el.className="vp-busy";el.role="status";el.ariaLabel="Aștept răspunsul serverului"}},400);try{return await real(u,o)}finally{clearTimeout(d);if(!--n){el?.remove();el=null}}};})();


(()=>{const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
// dosarele intră la derulare; se mișcă tot dosarul, deci fila rămâne lipită
const io=new IntersectionObserver(l=>{let i=0;for(const x of l){if(!x.isIntersecting)continue;io.unobserve(x.target);x.target.animate([{opacity:0,translate:(i%2?"90px":"-90px")+" 130px",scale:".85"},{opacity:1,translate:"0 0",scale:"1"}],{duration:1100,delay:i++*140,easing:"cubic-bezier(.2,1.25,.3,1)",fill:"backwards"})}},{threshold:.01});
if(!still)document.querySelectorAll(".folder").forEach(f=>io.observe(f));
// meniul de jos: culoarea textului după ce se află în spatele lui
let wait=0;const tone=()=>{wait=0;for(const nav of document.querySelectorAll("nav, .nav-links")){const s=getComputedStyle(nav),r=nav.getBoundingClientRect();if(s.position!=="fixed"&&getComputedStyle(nav.parentElement).position!=="fixed")continue;if(!r.height||r.top<innerHeight/2)continue;
let dark=document.documentElement.dataset.theme==="dark";for(const e of document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2)){if(nav.contains(e)||e.contains(nav)&&e!==document.body)continue;const c=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);if(c&&(c[3]===undefined||+c[3]>.5)){dark=.299*c[0]+.587*c[1]+.114*c[2]<140;break}}
nav.classList.add("vp-glass");nav.classList.toggle("vp-dark",dark)}};
const later=()=>{if(!wait)wait=setTimeout(tone,100)};addEventListener("scroll",later,{passive:true,capture:true});addEventListener("resize",later);setTimeout(tone,300);setInterval(tone,700)})();

// permisiunea pentru notificări: browserul o cere la prima atingere sau clic
(()=>{if(!("Notification" in window)||!("serviceWorker" in navigator))return;
const subscribe=async()=>{try{const push=await import("./push.js?v=102"),{onAuthChange}=await import("./firebase.js?v=102");onAuthChange(u=>{if(u&&!push.isSubscribed())push.enablePush().catch(e=>console.warn("push:",e.message))})}catch(e){console.warn("push:",e.message)}};
if(Notification.permission==="granted")return subscribe();
if(Notification.permission!=="default")return;
try{if(sessionStorage.getItem("vp-perm"))return}catch{}
addEventListener("click",()=>{try{sessionStorage.setItem("vp-perm","1")}catch{}if(Notification.permission==="default")Notification.requestPermission().then(p=>{if(p==="granted"){document.querySelector(".vp-pop.ask")?.remove();subscribe()}})},{once:true,capture:true})})();
