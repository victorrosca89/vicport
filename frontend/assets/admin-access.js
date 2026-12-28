(()=>{const base=document.currentScript.src;
const add=()=>document.querySelectorAll('.r403,.vp-down,.vp-404,#vp-gate>div').forEach(box=>{if(box.querySelector('.vp-admin-go'))return;
const b=document.createElement('button');b.type='button';b.className='vp-admin-go';b.textContent='Acces administrator';box.append(b);
b.onclick=async()=>{b.disabled=true;const go=u=>{sessionStorage.setItem('vp-bypass','1');location.href=new URL(u,base).href};
try{const f=await import(new URL('firebase.js?v=101',base));const a=await f.initFirebase();await a?.authStateReady();const u=a?.currentUser;
if(!u)return go('../index.html?login=1');
if((u.emailVerified&&u.email==='victorrosca89@gmail.com')||localStorage.getItem('vp-admin')==='1')return go('../admin.html');
b.textContent='Contul curent nu are acces de administrator';}catch{b.textContent='Verificarea nu a reușit. Încearcă din nou.';b.disabled=false}}});
new MutationObserver(add).observe(document.documentElement,{childList:true,subtree:true});add()})();
