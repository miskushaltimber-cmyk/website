{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,root=document.documentElement;
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const store=(k,v)=>{try{if(v===undefined)return sessionStorage[k];sessionStorage[k]=v}catch(e){}};
function fit(c){const d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight,W=Math.round(w*d),H=Math.round(h*d),ch=c.width!==W||c.height!==H;if(ch){c.width=W;c.height=H}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return[g,w,h,ch]}
let loops=[];                       // things on this page that draw while they are in view

/* ---------- log to bundle: rendered frames, moved by the scroll ---------- */
const FRAMES=44,film=[];
function loadFilm(){if(film.length)return;const order=[...Array(FRAMES).keys()].sort((a,b)=>(a%8?a%4?a%2?3:2:1:0)-(b%8?b%4?b%2?3:2:1:0)||a-b);let live=0;const next=()=>{while(live<5&&order.length){const i=order.shift(),im=new Image();live++;im.onload=()=>{film[i]=im;live--;dirty=true;next()};im.onerror=()=>{live--;next()};im.src='film/'+String(i).padStart(2,'0')+'.webp'}};film.length=FRAMES;next()}
let dirty=true;
function setFilm(sec){
  const cv=$('#fc'),caps=$$('.cap'),rail=$$('.rail button'),CUT=[0,.05,.21,.47,.72,1.01],GO=[0,.15,.36,.6,1];let p=-1,shown=-1,on=-1,was=-1;
  const near=i=>{for(let d=0;d<FRAMES;d++){if(film[i-d])return i-d;if(film[i+d])return i+d}return-1};
  rail.forEach((b,i)=>b.onclick=()=>scrollTo({top:sec.offsetTop+(sec.offsetHeight-innerHeight)*GO[i],behavior:calm?'auto':'smooth'}));
  loops.push({el:sec,draw(){const y0=cl((scrollY-sec.offsetTop)/(sec.offsetHeight-innerHeight)),t=y0===was?Math.round(y0*(FRAMES-1))/(FRAMES-1):y0,q=p<0||calm?t:p+(t-p)*.16,[g,W,H,ch]=fit(cv);if(Math.abs(q-shown)<.0004&&!ch&&!dirty)return;p=q;shown=q;was=y0;dirty=false;
    const f=q*(FRAMES-1),i=Math.floor(f),k=f-i;g.clearRect(0,0,W,H);const tall=W<760,w=tall?Math.min(W*1.5,H*1.1):Math.min(W*.86,(H-132)*1.72,1500),h=w*9/16,x=tall?(W-w)*.5:Math.min(W-w*.97,(W-w)*.5+W*.17),y=tall?H*.56-h*.5:72+(H-132-h)*.5;
    const a=film[i]?i:near(i);if(a>=0){g.globalAlpha=1;g.drawImage(film[a],x,y,w,h);if(a===i&&k>.02&&film[i+1]){g.globalAlpha=k;g.drawImage(film[i+1],x,y,w,h);g.globalAlpha=1}}
    const n=cl(CUT.findIndex(c=>q<c)-1,0,4);if(n!==on){on=n;caps.forEach((c,j)=>c.classList.toggle('on',j===n));rail.forEach((b,j)=>{b.classList.toggle('on',j===n);j===n?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})}}});
  const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){loadFilm();io.disconnect()}},{rootMargin:'150%'});io.observe(sec)}

/* ---------- CFT calculator ---------- */
let calcLog;
function setCalc(cv){
  const I=Object.fromEntries(['len','gir','num'].map(k=>[k,[$('#'+k),$('#'+k+'r')]])),v={},sh={};let go=true;for(const k in I)v[k]=+I[k][0].value;const one=()=>Math.round(v.len*v.gir*v.gir*2.2072/1e4)/100;Object.assign(sh,{len:v.len,gir:v.gir,cft:one()*v.num});
  if(!calcLog){calcLog=new Image();calcLog.src='img/calc.webp'}calcLog.addEventListener('load',()=>{go=true});
  for(const k in I){I[k].forEach((e,j)=>e.addEventListener('input',()=>{const n=+e.value;if(!(n>0))return;v[k]=Math.min(n,+I[k][0].max);I[k][1-j].value=v[k];go=true}));I[k][0].addEventListener('change',()=>{v[k]=Math.max(+I[k][0].min,v[k]);I[k][0].value=v[k];go=true})}
  const f=n=>n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  loops.push({el:cv,draw(){const[g,W,H,ch]=fit(cv);if(!go&&!ch)return;let mv=false;for(const[k,to]of[['len',v.len],['gir',v.gir],['cft',one()*v.num]]){const d=to-sh[k];if(Math.abs(d)>Math.abs(to)*.0006&&!calm){sh[k]+=d*.2;mv=true}else sh[k]=to}go=mv;
    $('#cft').textContent=f(sh.cft);$('#one').textContent=f(one());g.clearRect(0,0,W,H);const im=calcLog;if(!im.naturalWidth)return;
    const iw=im.naturalWidth,ih=im.naturalHeight,h=H*(.2+.8*Math.sqrt((sh.gir-30)/270)),s=h/ih,cap=Math.round(iw*.17),tail=Math.round(iw*.1),L=Math.max((cap+tail)*s+10,W*(.2+.8*(sh.len-100)/1100)),x=(W-L)/2,y=(H-h)/2,mid=L-(cap+tail)*s,src=Math.min(iw-cap-tail,mid/s);
    if(mid/s<=iw-cap-tail)g.drawImage(im,cap,0,src,ih,x+cap*s-.5,y,mid+1,h);else g.drawImage(im,cap,0,iw-cap-tail,ih,x+cap*s-.5,y,mid+1,h);g.drawImage(im,0,0,cap,ih,x,y,cap*s,h);g.drawImage(im,iw-tail,0,tail,ih,x+L-tail*s,y,tail*s,h)}});
  $('#use').onclick=()=>{store('ktAsk',Math.round(one()*v.num)+' CFT, '+v.num+' logs of '+v.len+' x '+v.gir+' cm');go2('contact.html#logs')}}

/* ---------- quote ---------- */
function setQuote(form,hash){
  const pick={logs:'round-logs',sawn:'sawn-timber',core:'core-veneer',fuel:'saw-dust','m-size':'sawn-timber','m-core':'core-veneer'}[hash]||(hash||'').replace(/^m-/,'');const r=pick&&document.getElementById('w-'+pick);if(r)r.checked=true;
  const ask=store('ktAsk');if(ask){$('#qty').value=ask;try{delete sessionStorage.ktAsk}catch(e){}}
  const upd=()=>{const g=i=>$('#'+i).value.trim(),w=$('input[name=what]:checked').value.toLowerCase().replace(/^frame/,'Frame').replace('laafa neema','Laafa Neema');const m='Hello Kushal Timber,\nI need '+w+'.'+(g('qty')?'\nQuantity: '+g('qty'):'')+(g('size')?'\nSize: '+g('size'):'')+(g('city')?'\nDeliver to: '+g('city'):'')+(g('firm')?'\nFirm: '+g('firm'):'')+'\nPlease send me your rate.';$('#msg').textContent=m;$('#wa').href='https://wa.me/?text='+encodeURIComponent(m)};
  form.addEventListener('input',upd);form.addEventListener('change',upd);form.addEventListener('submit',e=>{e.preventDefault();$('#wa').click()});upd();
  $('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('#msg').textContent);b.textContent='Copied'}catch(x){const s=getSelection();s.selectAllChildren($('#msg'));b.textContent='Selected. Copy it now'}setTimeout(()=>b.textContent='Copy message',2200)}}

/* ---------- start a page ---------- */
function boot(hash){loops=[];dirty=true;const f=$('#film'),c=$('#cv'),q=$('#qf');if(f)setFilm(f);if(c)setCalc(c);if(q)setQuote(q,hash);
  $$('.acc').forEach(a=>$$('details',a).forEach(d=>d.addEventListener('toggle',()=>{if(d.open)$$('details',a).forEach(o=>{if(o!==d)o.open=false})})))}
function frame(){for(const l of loops){const r=l.el.getBoundingClientRect();if(r.bottom>-80&&r.top<innerHeight+80)l.draw()}requestAnimationFrame(frame)}

/* ---------- menu ---------- */
const mb=$('.mb'),menu=o=>{root.classList.toggle('menu',o);mb.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''};mb.onclick=()=>menu(!root.classList.contains('menu'));addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});matchMedia('(min-width:1021px)').addEventListener('change',()=>menu(false));

/* ---------- pages change without a reload; a normal link still works if this fails ---------- */
const cache={},file=u=>u.split('#')[0].split('?')[0].split('/').pop()||'index.html',get=f=>cache[f]||(cache[f]=fetch(f).then(r=>{if(!r.ok)throw 0;return r.text()}).catch(e=>{delete cache[f];throw e}));
let here=file(location.pathname);if(!/\.html$/.test(here))here='index.html';
const jump=(h,smooth)=>{const e=h&&document.getElementById(h);e?e.scrollIntoView({behavior:smooth&&!calm?'smooth':'auto'}):scrollTo({top:0,behavior:'auto'})};
async function go2(href,back){const f=file(href)||here,h=href.split('#')[1]||'';menu(false);
  if(f===here&&!back){if(f==='contact.html'&&$('#qf'))setQuote($('#qf'),h);else jump(h,true);return}
  let t;try{t=await get(f)}catch(e){location.href=href;return}
  const d=new DOMParser().parseFromString(t,'text/html'),swap=()=>{root.style.scrollBehavior='auto';$('main').replaceWith(document.importNode($('main',d),true));document.title=d.title;here=f;$$('nav a').forEach(a=>file(a.getAttribute('href'))===f?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));boot(h);if(back&&back.y!=null)scrollTo(0,back.y);else jump(h);root.style.scrollBehavior=''};
  if(!back)try{history.replaceState({y:scrollY},'');history.pushState({},'',href)}catch(e){}
  if(document.startViewTransition&&!calm)document.startViewTransition(swap);else swap()}
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||a.target)return;const h=a.getAttribute('href');if(/^[a-z]+:|^\/\//i.test(h)||h==='#main')return;e.preventDefault();go2(h[0]==='#'?here+h:h)});
for(const ev of['pointerover','touchstart'])document.addEventListener(ev,e=>{const a=e.target.closest&&e.target.closest('a[href]'),h=a&&a.getAttribute('href');if(h&&/^[a-z-]+\.html/.test(h)&&file(h)!==here)get(file(h)).catch(()=>{})},{passive:true});
addEventListener('popstate',e=>{const f=file(location.pathname);go2((/\.html$/.test(f)?f:'index.html')+location.hash,e.state||{})});

/* ---------- opening: rings become the logo, once per visit ---------- */
const op=$('#open');let anims=[],shut=false;
function A(el,k,d,delay,easing='linear'){const a=el.animate(k,{duration:d,delay,easing,fill:'both'});anims.push(a);return a}
function opening(){const og=$('#orings'),NS='http://www.w3.org/2000/svg';
  [8,20,34,50,68,88,110,134,160,188].forEach((r,i)=>{let d='';for(let k=0;k<=72;k++){const a=k/72*TAU,q=r*(1+.03*Math.sin(2*a+1)+.02*Math.sin(3*a+2));d+=(k?'L':'M')+(230.5+Math.cos(a)*q).toFixed(1)+' '+(277+Math.sin(a)*q).toFixed(1)}const p=document.createElementNS(NS,'path');for(const[k,v]of Object.entries({d:d+'Z',pathLength:100,fill:'none',stroke:i===9?'#5a4232':i<4?'#a5703f':'#d3a873','stroke-width':i===9?12:3.4,'stroke-dasharray':'100 100'}))p.setAttribute(k,v);og.append(p);A(p,[{strokeDashoffset:100},{strokeDashoffset:0}],560,i*50,'cubic-bezier(.4,0,.2,1)')});
  const mid=e=>e.style.transformOrigin='230.5px 277px';mid(og);A(og,[{transform:'none',opacity:1},{transform:'scale(.38) rotate(50deg)',opacity:1,offset:.9},{transform:'scale(.36) rotate(55deg)',opacity:0}],520,980,'cubic-bezier(.7,0,.2,1)');
  const k=$('#ok');mid(k);A(k,[{transform:'scale(.2)',opacity:0},{transform:'scale(1.06)',opacity:1,offset:.7},{transform:'none',opacity:1}],440,1300,'cubic-bezier(.2,.8,.2,1)');
  for(const[c,x,y]of[['.c1',-160,-200],['.c2',-160,200],['.c3',260,0]])A($('#open '+c),[{transform:`translate(${x}px,${y}px)`,opacity:0},{transform:'none',opacity:1}],480,1420,'cubic-bezier(.16,1,.3,1)');
  A($('#osw'),[{strokeDashoffset:100},{strokeDashoffset:0}],620,1620,'cubic-bezier(.5,0,.3,1)');A(op.firstElementChild,[{opacity:1},{opacity:1}],10,2560).onfinish=close}
function close(){if(shut)return;shut=true;const s=op.firstElementChild,to=$('.brand svg'),a=s.getBoundingClientRect(),b=to.getBoundingClientRect(),k=b.height/a.height;op.classList.add('go');to.style.visibility='hidden';store('ktOpen',1);
  s.animate([{transform:'none'},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(${k})`}],{duration:600,easing:'cubic-bezier(.65,0,.2,1)',fill:'both'}).onfinish=()=>{to.style.visibility='';op.remove()}}
const skip=()=>{if(!shut&&anims.length)close()};op.onclick=skip;for(const e of['wheel','touchmove','keydown'])addEventListener(e,skip,{passive:true});
if(root.classList.contains('no-open'))op.remove();else(document.fonts?document.fonts.ready:Promise.resolve()).then(opening);

boot(location.hash.slice(1));requestAnimationFrame(frame);
}
