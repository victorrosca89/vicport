(()=>{
document.querySelectorAll(".land main>section:not(.stage)").forEach(s=>{const b=s.appendChild(document.createElement("b"));b.className="vp-star";b.textContent="*";b.ariaHidden="true"});

document.addEventListener("pointerout",e=>{const f=e.target.closest?.(".folder");if(f&&!f.contains(e.relatedTarget)&&f.contains(document.activeElement))document.activeElement.blur()});
document.querySelectorAll("footer .fl,.site-links").forEach(n=>{if(n.children.length<8)return;n.classList.add("vp-less");const b=n.appendChild(document.createElement("button"));b.className="vp-more btn";b.textContent="Toate paginile";b.onclick=()=>b.textContent=n.classList.toggle("vp-less")?"Toate paginile":"Mai puține"});
document.querySelectorAll("main section,main p").forEach(e=>{const t=e.textContent;if(!t.startsWith("Autentifică-te"))return;e.classList.add("vp-wait");const done=()=>{e.classList.remove("vp-wait");o.disconnect()},o=new MutationObserver(done);o.observe(e,{childList:true});setTimeout(done,4000)});
})();
(()=>{const root=document.documentElement;let y=scrollY,t;
addEventListener("scroll",()=>{root.classList.toggle("vp-hide",scrollY>y&&scrollY>80);y=scrollY},{passive:true});
for(const ev of["pointermove","pointerdown"])addEventListener(ev,e=>{if(e.clientY>innerHeight-90)root.classList.remove("vp-hide")},{passive:true});

const real=window.fetch;let n=0,el;window.fetch=async(u,o)=>{const url=String(u.url||u);if(!url.includes("/api/")||/sync|signal|ping|meet\//.test(url))return real(u,o);n++;const d=setTimeout(()=>{if(!el){el=document.body.appendChild(document.createElement("div"));el.className="vp-busy";el.role="status";el.ariaLabel="Aștept răspunsul serverului"}},400);try{return await real(u,o)}finally{clearTimeout(d);if(!--n){el?.remove();el=null}}};})();

(()=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
const E="cubic-bezier(.16,1,.3,1)",SEL=".stage>*,main section h2,.folder,.rc-card,.about-card,.about-step,.vword,.rc-stats>div,.marquee,main>.card,footer.big p";
const from={folder:"perspective(1200px) translateY(160px) rotateX(-38deg) scale(.86)","rc-card":"perspective(900px) translateY(90px) rotateY(28deg) scale(.8)",vword:"translateY(60px) scale(.4) rotate(-12deg)"};
const io=new IntersectionObserver(list=>{let i=0;for(const x of list){if(!x.isIntersecting)continue;const e=x.target;io.unobserve(e);const k=Object.keys(from).find(c=>e.classList.contains(c));
e.animate([{opacity:0,transform:from[k]||"translateY(70px) scale(.94)",filter:"blur(14px)"},{opacity:1,transform:"none",filter:"blur(0)"}],{duration:1300,delay:i++*130,easing:E,fill:"backwards"})}},{threshold:.08});
const seen=new WeakSet(),scan=()=>document.querySelectorAll(SEL).forEach(e=>{if(!seen.has(e)){seen.add(e);io.observe(e)}});scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
document.addEventListener("pointermove",e=>{const c=e.target.closest?.(".rc-card,.about-card,.about-step");if(!c||e.pointerType!=="mouse")return;const r=c.getBoundingClientRect();c.style.transform=`perspective(800px) rotateX(${(.5-(e.clientY-r.top)/r.height)*10}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*12}deg) translateY(-8px)`;c.onpointerleave=()=>c.style.transform=""},{passive:true});
const bar=document.body.appendChild(document.createElement("div"));bar.className="vp-progress";bar.ariaHidden="true";addEventListener("scroll",()=>bar.style.scale=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+" 1",{passive:true});
})();
