{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
const scenes=$$('main>section'),mails=$$('.emailscene'),nb=$('#nb');
/* small-viewport height: stays put when a phone's address bar slides away, so nothing jumps */
const V=()=>$('#svh').offsetHeight||innerHeight,small=matchMedia('(max-width:660px)');
const bf=c=>`<svg class="bf" style="--c:var(--${c})"><use href="#b"/></svg>`;

/* each email plays like a timeline: rest on a note, glide on, and finish at the email's last line */
function plan(s){
  const v=V(),st=$('.sticky',s),ph=$('.phone',s),img=$('.mail',s),sc=img.clientWidth/375,end=Math.max(0,img.clientHeight-img.parentElement.clientHeight);
  const pin=small.matches?ph.offsetTop-14:0,at=$$('.notes li',s).map(l=>Math.min(+l.dataset.y*sc,end)),rest=v*(small.matches?.34:.26),seg=[];let t=0;
  at.forEach((y,i)=>{if(i){const g=Math.max(v*.4,(y-at[i-1])/2);seg.push({a:t,b:t+g,from:at[i-1],to:y});t+=g}seg.push({a:t,b:t+rest,from:y,to:y,note:i});t+=rest});
  const last=at.at(-1);if(end-last>4){const g=Math.max(v*.4,(end-last)/2);seg.push({a:t,b:t+g,from:last,to:end});t+=g}
  s.style.setProperty('--pin',pin+'px');s.style.height=st.offsetHeight+t+'px';s.plan={pin,seg,len:t}}
function size(){mails.forEach(plan);$$('[data-map]').forEach(trail);paint()}

/* everything that follows the scroll */
let cur=-1;
function paint(){
  const y=scrollY,mid=y+innerHeight*.5,max=document.documentElement.scrollHeight-innerHeight;
  let i=scenes.findLastIndex(s=>s.offsetTop<=mid);if(i<0)i=0;
  if(i!==cur){cur=i;const s=scenes[i];scenes.forEach(q=>q.classList.toggle("cur",q===s));document.body.style.backgroundColor=`var(--${s.dataset.bg})`;nb.style.setProperty('--c',`var(--${s.dataset.c})`);$('#where').textContent=s.dataset.name}
  nb.style.left=clamp(y/max,0,1)*100+'%';
  $('#prev').disabled=y<4;$('#next').disabled=y>max-4;
  for(const s of mails){
    if(s.offsetTop>y+innerHeight||s.offsetTop+s.offsetHeight<y)continue;
    const {pin,seg,len}=s.plan,t=y-s.offsetTop-pin,q=clamp(t,0,len),g=seg.find(g=>q<=g.b)||seg.at(-1),f=clamp((q-g.a)/(g.b-g.a),0,1);
    $('.mail',s).style.transform=`translate3d(0,${-(g.from+(g.to-g.from)*(f+ease(f))/2)}px,0)`;
    /* wide screens always show the nearest note. On phones the card steps aside while the email moves */
    const soft=V()*.1;let n=-1;
    for(const k of seg)if(k.note!=null&&(small.matches?t>k.a-soft&&t<k.b+soft:!k.note||t>k.a-V()*.2))n=k.note;
    $$('.notes li',s).forEach((l,j)=>l.classList.toggle('now',j===n));
  }
}
addEventListener('scroll',()=>requestAnimationFrame(paint),{passive:true});

/* next and back: one stop per screen or note */
function stops(){const o=[],vh=innerHeight,nav=vh-$('nav').getBoundingClientRect().top+14;
  for(const s of scenes){const a=s.offsetTop,end=a+s.offsetHeight-vh;o.push(a);
    if(s.plan){const {pin,seg}=s.plan;for(const g of seg)if(g.note!=null&&(g.note||pin))o.push(a+pin+(g.a+g.b)/2);o.push(end)}
    else if('demo' in s.dataset){const ph=$('.phone',s),tx=$('.txt',s),b=a+ph.offsetTop+ph.offsetHeight+nav-vh;
      if(b>a+4){if(ph.offsetTop>tx.offsetTop+tx.offsetHeight-4)o.push(b);else o[o.length-1]=b}
      if(end>Math.max(a,b)+90)o.push(end)}
    else if(a&&end>a&&end-a<80)o[o.length-1]=end;
    else{for(let v=a+vh*.75;v<end-vh*.3;v+=vh*.75)o.push(v);if(end>a+20)o.push(end)}}
  return o.map(Math.round)}
function move(d){const o=stops(),y=scrollY,t=d>0?o.find(v=>v>y+8):o.findLast(v=>v<y-8);if(t!=null)scrollTo({top:t,behavior:calm?'auto':'smooth'})}
$('#next').onclick=()=>move(1);$('#prev').onclick=()=>move(-1);$('[data-go]').onclick=()=>move(1);
addEventListener('keydown',e=>{if($('#dlg').open||e.target.matches('input'))return;
  if(['ArrowRight','ArrowDown','PageDown'].includes(e.key)||(e.key===' '&&!e.target.closest('button,a'))){e.preventDefault();move(1)}
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();move(-1)}});

/* dotted flight line through the five butterflies */
function trail(m){
  const r=m.getBoundingClientRect();
  const c=$$('.stop .bf',m).map(b=>{const t=b.style.transform,tr=b.style.transition;b.style.transition='none';b.style.transform='none';const q=b.getBoundingClientRect();b.style.transform=t;void b.offsetWidth;b.style.transition=tr;return [q.left-r.left+q.width/2,q.top-r.top+q.height/2]});
  const wide=c[4][0]-c[0][0]>c[4][1]-c[0][1];let d=`M${wide?-innerWidth*.1:c[0][0]+34} ${wide?c[0][1]+40:-14}`;
  let p=wide?[-innerWidth*.1,c[0][1]+40]:[c[0][0]+34,-14];
  for(const q of c){const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;d+=wide?`C${mx} ${p[1]} ${mx} ${q[1]} ${q}`:`C${p[0]} ${my} ${q[0]} ${my} ${q}`;p=q}
  const id='m'+m.closest('section').id;let s=$('svg.trail',m);
  if(!s){m.insertAdjacentHTML('afterbegin',`<svg class="trail" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="9000" height="9000"><path class="mk" fill="none" stroke="#fff" stroke-width="30"/></mask><path class="dots" mask="url(#${id})" fill="none" stroke="#351078" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 13"/></svg>`);s=$('svg.trail',m)}
  $$('path',s).forEach(e=>e.setAttribute('d',d));
  const k=$('.mk',s),L=k.getTotalLength();k.style.strokeDasharray=L;k.style.strokeDashoffset=m.dataset.done?0:L;
}
function flyMap(m){if(m.dataset.done)return;m.dataset.done=1;const k=$('.mk',m),L=k.getTotalLength(),st=$$('.stop',m);
  if(calm){k.style.strokeDashoffset=0;st.forEach(s=>s.classList.add('lit'));return}
  const t0=performance.now(),T=2600;(function f(t){const p=clamp((t-t0)/T,0,1);k.style.strokeDashoffset=L*(1-p);st.forEach((s,i)=>{if(p>=(i+.55)/5)s.classList.add('lit')});if(p<1)requestAnimationFrame(f)})(t0)}

/* arrivals */
const see=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('show');see.unobserve(e.target)}},{threshold:.15});
$$('.rise').forEach(e=>see.observe(e));
const mapSee=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&flyMap(e.target)),{threshold:.3});
$$('[data-map]').forEach(m=>mapSee.observe(m));

/* tap a butterfly and it flies off, then comes home */
$$('button.fly').forEach(b=>b.onclick=()=>{if(calm)return;const x=Math.random()*400-200;b.animate([{translate:'0 0'},{translate:`${x*.4}px -70px`,offset:.15},{translate:`${x}px -110vh`,offset:.5},{translate:`${-x}px -110vh`,offset:.51},{translate:`${-x*.3}px -60px`,offset:.88},{translate:'0 0'}],{duration:3000,easing:'ease-in-out'});
  $('svg',b).animate([{transform:'scaleX(1)'},{transform:'scaleX(.45)'},{transform:'scaleX(1)'}],{duration:240,iterations:12})});

/* quiz popup demo: 3 taps, email, text to activate, code */
const pop=$('#pop'),pp=$('#popphone'),CODE='JUSTAPHASE';
let timer,mine='yellow',at=0;
const ask=(q,small,opts)=>`<div class="d">${q}</div><p>${small}</p><div class="qs">${opts.map(o=>`<button class="q" data-n="+">${o}</button>`).join('')}</div>`;
const steps=[
 ()=>`<div class="d">which butterfly is so u?</div><p>3 quick taps and <b>15% off</b> is yours.</p><div class="pick">${[['purple','lilac'],['pink','pink'],['yellow','yellow'],['peach','peach']].map(([c,n])=>`<button data-n="+" data-c="${c}">${bf(c)}${n}</button>`).join('')}</div><button class="skip" data-n="x">No thanks</button>`,
 ()=>bf(mine)+ask('how often do breakouts pop up?','No judgment. It’s just a phase.',['Once in a while','Every month','Pretty much weekly']),
 ()=>bf(mine)+ask('when do u wear ur patches?','Last one.',['Overnight','All day, out and about','Both']),
 ()=>`${bf(mine)}<div class="d">ur 15% off is ready.</div><p>Off your first 3-box stash, and it ships free. Where should we send it?</p><span class="fake">you@email.com</span><button class="pbtn" data-n="+">Get my 15% off</button><button class="skip" data-n="x">No thanks</button>`,
 ()=>`<div class="off">${bf(mine)}<span>15% off</span><i>not active yet</i></div><div class="d">last step. activate it.</div><p>Add your number to switch on your discount.</p><span class="fake">Phone number</span><button class="pbtn" data-n="+">Activate my discount</button><button class="skip" data-n="+">Continue without texts</button><small>By adding your number you agree to get marketing texts from PHASEPOP. Consent isn’t a condition of purchase. Message and data rates may apply. Reply STOP to opt out.</small>`,
 ()=>`${bf(mine)}<div class="d">it’s on!<br>go get ur stash.</div><div class="coupon"><div>15%<br>off</div><div>your first 3-box stash<b>${CODE}</b>+ it ships free</div></div><button class="pbtn white" data-n="copy">Copy my code</button><button class="pbtn" data-n="order">Order my 3 boxes</button><p class="fine">We sent it to your inbox too.</p>`];
function step(n){at=n;pop.innerHTML=`<div class="qt" role="img" aria-label="Step ${n+1} of 6"><i style="width:${n*20}%"></i>${bf(mine)}</div><div class="qb">${steps[n]()}</div>`;$('.qt .bf',pop).style.left=n*20+'%'}
function play(w){clearTimeout(timer);pp.classList.remove('up');$('#homebar').textContent='🦋 free shipping on orders $20 or more 🦋';timer=setTimeout(()=>{mine='yellow';step(0);pp.classList.add('up')},w)}
step(0);
pop.onclick=async e=>{const b=e.target.closest('[data-n]');if(!b)return;const n=b.dataset.n;
  if(b.dataset.c)mine=b.dataset.c;
  if(n==='+'){b.classList.add('hit');const go=()=>{step(at+1);$('.qb button',pop)?.focus({preventScroll:true})};b.matches('.q,.pick button')&&!calm?setTimeout(go,260):go()}
  else if(n==='copy'){let ok=true;try{await navigator.clipboard.writeText(CODE)}catch{ok=false;const r=document.createRange();r.selectNodeContents($('.coupon b',pop));const s=getSelection();s.removeAllRanges();s.addRange(r);try{ok=document.execCommand('copy')}catch{}}b.textContent=ok?'Copied!':'Code selected'}
  else{pp.classList.remove('up');if(n==='order')$('#homebar').textContent=`🦋 15% off is on: ${CODE} 🦋`}};
$('#again').onclick=()=>play(500);
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){play(1300);o.disconnect()}},{threshold:.4}).observe(pp);

/* product page and cart demo */
const price=[0,8.99,16.2,24.3],sp=$('#shopphone');let qty=2;
const usd=n=>'$'+n.toFixed(2);
$('#opts').innerHTML=[1,2,3].map(n=>`<button class="opt" data-q="${n}"><span><b>${n} box${n>1?'es':''}</b>${n>2?'<small>ships free</small>':''}</span><b>${usd(price[n])}</b></button>`).join('');
$('#boxes').innerHTML=[1,2,3].map(n=>`<img src="/showcase/phasepop/img/box.png" alt="">`).join('');
function shop(q){qty=q;const t=price[q],left=20-t,pc=clamp(t/20,0,1)*100;
  $$('.opt').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.q===q));
  $$('#boxes img').forEach((im,i)=>{const on=i<q,o=(i-(q-1)/2);im.style.opacity=on?1:0;im.style.transform=on?`translateX(${[0,100,50,0][q]}%) rotate(${o*9}deg) translateY(${Math.abs(o)*5}%)`:'scale(.3)';im.style.zIndex=i===1?2:1});
  $$('.shipmsg').forEach(e=>e.textContent=left>0?`${usd(left)} away from free shipping`:'ur stash ships free!');
  $$('.track',sp).forEach(k=>{$('i',k).style.width=pc+'%';$('.bf',k).style.left=`clamp(18px,${pc}%,calc(100% - 14px))`});
  $('#add').textContent=`Add to cart, ${usd(t)}`;$('#cq').textContent=q+(q>1?' boxes':' box');$$('.ct').forEach(e=>e.textContent=usd(t));$('#bump').hidden=q>2;$('#bump').style.display=q>2?'none':''}
$('#opts').onclick=e=>{const b=e.target.closest('.opt');if(b)shop(+b.dataset.q)};
$('#add').onclick=()=>{$('.store',sp).scrollTop=0;sp.classList.add('cartup')};$('#back').onclick=()=>sp.classList.remove('cartup');$('#bump').onclick=()=>shop(3);shop(2);

/* restock timing */
const wk=$('#wk'),cols=['purple','pink','yellow','peach'];
$('#g36').innerHTML=Array.from({length:36},(_,i)=>`<svg viewBox="-20 -20 1040 800"><use href="#p"/></svg>`).join('');
$$('#g36 svg').forEach((s,i)=>{const c=cols[i%4];s.innerHTML=`<path d="${$('#p').getAttribute('d')}" style="fill:var(--${c})"/>`});
function low(){const w=+wk.value,left=Math.min(35,Math.ceil(w*10/7)),last=Math.round(36/w*7),day=last-10;
  $('#wkn').textContent=w;$$('#g36 svg').forEach((s,i)=>s.classList.toggle('used',i<36-left));
  $('#lowmsg').innerHTML=`One box lasts about ${last>=84?Math.round(last/30.4)+' months':Math.round(last/7)+' weeks'}. The reminder flies out <mark>around day ${day}</mark>, with a few still left.`}
wk.oninput=low;low();

/* whole email */
const dlg=$('#dlg');
$$('[data-open]').forEach(b=>b.onclick=()=>{const im=$('img',dlg);im.src=`/showcase/phasepop/img/${b.dataset.open}.jpg`;im.alt=$('.mail',b.closest('section')).alt;dlg.showModal();dlg.scrollTop=0});
dlg.onclick=e=>{if(e.target.tagName!=='IMG')dlg.close()};

size();addEventListener('resize',size);addEventListener('load',size);document.fonts?.ready.then(size);
}
