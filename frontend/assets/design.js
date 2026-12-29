(()=>{
document.querySelectorAll(".land main>section:not(.stage)").forEach(s=>{const b=s.appendChild(document.createElement("b"));b.className="vp-star";b.textContent="*";b.ariaHidden="true"});

document.addEventListener("pointerout",e=>{const f=e.target.closest?.(".folder");if(f&&!f.contains(e.relatedTarget)&&f.contains(document.activeElement))document.activeElement.blur()});
document.querySelectorAll("footer .fl,.site-links").forEach(n=>{if(n.children.length<8)return;n.classList.add("vp-less");const b=n.appendChild(document.createElement("button"));b.className="vp-more btn";b.textContent="Toate paginile";b.onclick=()=>b.textContent=n.classList.toggle("vp-less")?"Toate paginile":"Mai puține"});
document.querySelectorAll("main section,main p").forEach(e=>{const t=e.textContent;if(!t.startsWith("Autentifică-te"))return;e.classList.add("vp-wait");const done=()=>{e.classList.remove("vp-wait");o.disconnect()},o=new MutationObserver(done);o.observe(e,{childList:true});setTimeout(done,4000)});
})();
(()=>{const root=document.documentElement;let y=scrollY,t;
addEventListener("scroll",()=>{root.classList.toggle("vp-hide",scrollY>y&&scrollY>80);y=scrollY},{passive:true});
for(const ev of["pointermove","pointerdown"])addEventListener(ev,e=>{if(e.clientY>innerHeight-90)root.classList.remove("vp-hide")},{passive:true});
const io=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){x.target.classList.remove("vp-off");io.unobserve(x.target)}}));
const seen=new WeakSet(),scan=()=>document.querySelectorAll(".folder").forEach(f=>{if(seen.has(f))return;seen.add(f);f.classList.add("vp-off");io.observe(f)});
scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
const real=window.fetch;let n=0,el;window.fetch=async(u,o)=>{const url=String(u.url||u);if(!url.includes("/api/")||/sync|signal|ping|meet\//.test(url))return real(u,o);n++;const d=setTimeout(()=>{if(!el){el=document.body.appendChild(document.createElement("div"));el.className="vp-busy";el.role="status";el.ariaLabel="Aștept răspunsul serverului"}},400);try{return await real(u,o)}finally{clearTimeout(d);if(!--n){el?.remove();el=null}}};})();
