(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let C=null;
const wa=(txt)=>'https://wa.me/'+C.settings.whatsapp+(txt?'?text='+encodeURIComponent(txt):'');

const API=(window.SAPPHIRE_API||'').replace(/\/$/,'');let CFG=null;
const tmo=ms=>AbortSignal.timeout(ms);
const resolveImgs=o=>{if(typeof o==='string')return /^u:\d+$/.test(o)?API+'/api/img/'+o.slice(2):o;if(Array.isArray(o))return o.map(resolveImgs);if(o&&typeof o==='object'){for(const k in o)o[k]=resolveImgs(o[k]);}return o};
const loadContent=async()=>{if(API){try{const r=await fetch(API+'/api/content',{signal:tmo(6000)});if(r.ok)return r.json()}catch(e){}}const r=await fetch('content.json?v='+Date.now());return r.json()};
const loadCfg=async()=>{if(!API)return null;try{const r=await fetch(API+'/api/public-config',{signal:tmo(6000)});return r.ok?r.json():null}catch(e){return null}};
Promise.all([loadContent(),loadCfg()]).then(([d,cfg])=>{C=resolveImgs(d);CFG=cfg;init();}).catch(e=>{console.error(e);document.body.insertAdjacentHTML('afterbegin','<p style="padding:20px;background:#fee">Content failed to load. Open this site through a web server (not file://).</p>');});

function init(){
  const S=C.settings;
  setTimeout(()=>{try{window.SapphireAI&&window.SapphireAI.init({C,cfg:CFG,API,img:x=>x,wa})}catch(e){console.error(e)}},0);
  document.title='SAPPHIRE — Bridal Makeup, Mehendi & Styling in Mumbai | Beauty • Creativity • Elegance';
  // announcement
  if(S.announcementOn&&S.announcement&&!sessionStorage.getItem('annx')){const a=$('#announce');a.hidden=false;a.innerHTML=esc(S.announcement)+' <a href="#contact" style="text-decoration:underline">Book now</a><button aria-label="Close">✕</button>';a.querySelector('button').onclick=()=>{a.hidden=true;try{sessionStorage.setItem('annx',1)}catch(e){}};}
  $('#tbPhone').href='tel:'+S.phone.replace(/\s/g,'');$('#tbPhone').textContent=S.phone;$('#tbWa').href=wa('Hello SAPPHIRE, I would like to book an appointment.');
  ['waFounder','waBridal','ccWa','fab'].forEach(id=>{$('#'+id).href=wa(id==='waBridal'?'Hello SAPPHIRE, I would like to enquire about bridal / wedding styling.':'Hello SAPPHIRE, I would like to book an appointment.')});
  $('#ccTel').href='tel:'+S.phone.replace(/\s/g,'');$('#ccTelT').textContent=S.phone;
  $('#ig').href=S.instagram;$('#fb').href=S.facebook;
  $('#hours').innerHTML=S.hours.map(h=>'<li>'+esc(h)+'</li>').join('');
  $('#areas').innerHTML=(S.areas||[]).map(a=>'<span>'+esc(a)+'</span>').join('');
  $('#yr').textContent=new Date().getFullYear();
  $('#stats').innerHTML=C.stats.map(s=>'<div><b>'+esc(s.n)+'</b><span>'+esc(s.l)+'</span></div>').join('');
  $('#steps').innerHTML=C.process.map(p=>'<div class="step"><h3>'+esc(p.t)+'</h3><p>'+esc(p.d)+'</p></div>').join('');
  $('#svcGrid').innerHTML=C.services.map((s,i)=>'<article class="card" data-i="'+i+'" tabindex="0"><img loading="lazy" src="'+esc(s.image)+'" alt="'+esc(s.title)+'"><div class="cb"><small>'+esc((s.eyebrow||'').toUpperCase())+'</small><h3>'+esc(s.title)+'</h3><p>'+esc(s.shortDescription)+'</p><span class="more">EXPLORE OFFERINGS →</span></div></article>').join('');
  document.querySelectorAll('#svcGrid .card').forEach(c=>{c.onclick=()=>openSvc(+c.dataset.i);c.onkeydown=e=>{if(e.key==='Enter')openSvc(+c.dataset.i)}});
  $('#fService').innerHTML='<option value="">Select a service</option>'+C.services.map(s=>'<option>'+esc(s.title)+'</option>').join('')+'<option>Customized Bridal / Family Package Enquiry</option>';
  // gallery
  drawGal();drawShop();openNail();window.addEventListener('hashchange',openNail);new MutationObserver(()=>{if($('#modal').hidden&&/^#nail=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)}).observe($('#modal'),{attributes:true,attributeFilter:['hidden']});['sapphire:lang','sapphire:dict'].forEach(v=>document.addEventListener(v,()=>{drawGal();drawShop()}));
  $('#aud').onclick=e=>{const b=e.target.closest('button');if(!b)return;gA=b.dataset.a;gS='all';drawGal()};
  $('#filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;gS=b.dataset.s;drawGal()};
  // packages
  $('#pk').innerHTML=C.packages.map(p=>'<div class="pc'+(p.featured?' f':'')+'"><small>'+esc((p.tierLabel||'').toUpperCase())+'</small><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><ul class="ticks">'+(p.highlights||[]).map(h=>'<li>'+esc(h)+'</li>').join('')+'</ul><div class="pr">Customized Pricing Upon Enquiry</div><a class="btn '+(p.featured?'btn-gold':'btn-dark')+'" target="_blank" rel="noopener" href="'+wa('Hello SAPPHIRE, I would like a custom quote for: '+p.name)+'">Request Custom Quote</a></div>').join('');
  $('#tg').innerHTML=C.testimonials.map(t=>'<div class="t"><p>“'+esc(t.quote)+'”</p><b>'+esc(t.name)+'</b><span>'+esc(t.role)+' • '+esc(t.occasion)+'</span></div>').join('');
  $('#jr').innerHTML=(C.journal||[]).map((j,i)=>'<article class="card jc" data-j="'+i+'" tabindex="0">'+(j.image?'<img loading="lazy" src="'+esc(j.image)+'" alt="'+esc(j.title)+'">':'')+'<div class="cb"><small>'+esc((j.tag||'').toUpperCase())+'</small><h3>'+esc(j.title)+'</h3><time>'+esc(j.date||'')+'</time><span class="more">READ →</span></div></article>').join('');
  document.querySelectorAll('#jr .card').forEach(c=>{c.onclick=()=>openPost(+c.dataset.j)});
  $('#faqList').innerHTML=C.faq.map(f=>'<details><summary>'+esc(f.q)+'</summary><p>'+esc(f.a)+'</p></details>').join('');
  // FAQ schema
  const sc=document.createElement('script');sc.type='application/ld+json';sc.textContent=JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:C.faq.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))});document.head.appendChild(sc);
  lookFinder();
  // nav
  $('#burger').onclick=()=>$('#menu').classList.toggle('open');$('#menu').onclick=()=>$('#menu').classList.remove('open');
  $('#mx').onclick=()=>$('#modal').hidden=true;$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').hidden=true};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#modal').hidden=true;$('#lb').hidden=true}if(!$('#lb').hidden){if(e.key==='ArrowRight')lbGo(1);if(e.key==='ArrowLeft')lbGo(-1)}});
  $('#lbx').onclick=()=>$('#lb').hidden=true;$('#lbp').onclick=()=>lbGo(-1);$('#lbnx').onclick=()=>lbGo(1);
  const d=new Date();d.setDate(d.getDate()+1);$('#fDate').min=d.toISOString().slice(0,10);
  $('#form').addEventListener('submit',submitForm);
  $('#waForm').onclick=()=>window.open(wa(formMsg(new FormData($('#form')))),'_blank');
}

let slides=[],li=0,gA='all',gS='all',GI=null,GIloading=false;
const DAUD=[['men',"Men's"],['women',"Women's"],['genz','Gen-Z'],['kids','Kids']],DSEC=[['makeup','Makeup'],['hair','Hair'],['nails','Nails'],['boutique','Boutique'],['styling','Styling']];
const TX=()=>{const t=C.taxonomy||{},f=x=>({k:x[0],l:x[1]});return{aud:t.aud&&t.aud.length?t.aud:DAUD.map(f),sec:t.sec&&t.sec.length?t.sec:DSEC.map(f)}};
const tlab=o=>{const l=lng();return l==='en'?o.l:(o[l]||tl(o.l))};
const LEG={'gal-15':['genz','makeup'],'gal-24':['genz','makeup'],'gal-23':['genz','hair'],'gal-19':['genz','nails'],'gal-12':['men','styling'],'gal-13':['kids','styling'],'gal-29':['kids','styling'],'gal-30':['kids','styling'],'gal-31':['kids','styling'],'gal-34':['kids','styling'],'gal-9':['women','hair'],'gal-20':['women','hair'],'gal-28':['women','hair'],'gal-33':['women','hair'],'gal-10':['women','nails'],'gal-5':['women','boutique'],'gal-14':['women','boutique'],'gal-18':['women','boutique'],'gal-6':['women','styling'],'gal-22':['women','styling'],'gal-11':['women','styling'],'gal-35':['women','styling'],'gal-36':['women','styling'],'gal-37':['women','styling']};
const lng=()=>window.SapphireLang?window.SapphireLang.get():'en';
const tl=s=>window.SapphireLang&&window.SapphireLang.t?window.SapphireLang.t(s):s;
const gtx=(g,f)=>{const l=lng(),o=g[f]||'';if(l==='en')return o;const x=g.i18n;if(x&&x[l]&&x[l][f]&&x._s===JSON.stringify([g.title||'',g.subtitle||'',g.details||'']))return x[l][f];const y=GI&&GI[g.id];return(y&&y.en&&y.en[f]===o&&y[l]&&y[l][f])||o};
function gnorm(g){const L=LEG[g.id]||[],cat=g.category||'';const aud=g.audience||L[0]||(/groom/i.test(cat)?'men':/kid/i.test(cat)?'kids':'women');const sec=g.section||L[1]||(/hair/i.test(cat)?'hair':/nail/i.test(cat)?'nails':/mehendi|fashion|creative/i.test(cat)?'styling':'makeup');return Object.assign({},g,{aud,sec,imgs:[g.image].concat(g.images||[]).filter(Boolean)})}
const SVA={'mens-styling-groom-enhancement':['men'],'makeup-makeovers':['women','genz'],'hair-styling-hair-art':['women','genz','kids','men'],'nail-art-creativity':['women','genz'],'mehendi-art-design':['women','men','genz','kids'],'beauty-enhancement-finishing':['women','men','genz'],'kids-creative-styling':['kids'],'bridal-wedding-styling-packages':['women','men'],'creative-looks-special-occasions':['women','genz','kids','men'],'boutique-fashion-creativity':['women','genz','men','kids']};
const svcFor=k=>{const L=C.services.map((s,i)=>({s,i})),m=L.filter(x=>{const v=x.s.audiences||SVA[x.s.slug];return !v||v.includes(k)});return m.length?m:L};
const site='https://www.sapphireforme.com/';
const absu=u=>/^https?:/.test(u||'')?u:(u?site+String(u).replace(/^\//,''):'');
const isShop=o=>!!o.price||o.sec==='boutique';
const ordLabel=o=>tl(o.svc?'Book Now':isShop(o)?'Buy Now':'Book This Look');
const ordUrl=o=>wa((isShop(o)&&!o.svc?'Hello SAPPHIRE, I want to order this:':'Hello SAPPHIRE, I want to book this:')+'\n\n*'+(o.title||[o.al,o.sl].filter(Boolean).join(' - ')||'Look from website')+'*'+([o.al,o.sl].some(Boolean)?'\nCategory: '+[o.al,o.sl].filter(Boolean).join(' > '):'')+(o.price?'\nPrice shown: '+o.price:'')+(o.image?'\nPhoto: '+absu(o.image):'')+'\n\nMy name: \nDate needed: \nArea in Mumbai: ');
const ordBtn=o=>'<a class="ordb" target="_blank" rel="noopener" href="'+esc(ordUrl(o))+'">'+esc(ordLabel(o))+'</a>';
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.ordb')&&window.SapphireAI&&window.SapphireAI.track)window.SapphireAI.track('order:whatsapp')});
function drawGal(){
  const l=lng();if(l!=='en'&&!GI&&!GIloading){GIloading=true;fetch('gal-i18n.json').then(r=>r.json()).then(j=>{GI=j}).catch(()=>{GI={}}).then(()=>{GIloading=false;drawGal()})}
  const tx=TX(),AUD=tx.aud,SEC=tx.sec,all=C.gallery.map(gnorm).filter(g=>g.imgs.length);
  if(gA!=='all'&&!AUD.some(x=>x.k===gA))gA='all';
  const byA=gA==='all'?all:all.filter(g=>g.aud===gA);
  const secs=SEC.filter(x=>byA.some(g=>g.sec===x.k));if(gA==='all'&&gS==='_svc')gS='all';if(gS!=='all'&&gS!=='_svc'&&!secs.some(x=>x.k===gS))gS='all';
  $('#aud').innerHTML=[{k:'all',l:'All'}].concat(AUD).map(x=>'<button data-a="'+esc(x.k)+'" class="'+(gA===x.k?'on':'')+'">'+esc(tlab(x))+'</button>').join('');
  const chips=(secs.length>1||gA!=='all'?[{k:'all',l:'All'}]:[]).concat(secs.length>1||gA!=='all'?secs:[],gA!=='all'?[{k:'_svc',l:'Explore All Services'}]:[]);
  $('#filters').innerHTML=chips.map(x=>'<button data-s="'+esc(x.k)+'" class="'+(gS===x.k?'on':'')+(x.k==='_svc'?' xp':'')+'">'+esc(tlab(x))+'</button>').join('');
  $('#gal').className=gS==='_svc'?'cards':'masonry';
  if(gS==='_svc'){slides=[];$('#gal').innerHTML=svcFor(gA).map(({s,i})=>'<article class="card" data-i="'+i+'" tabindex="0">'+(s.image?'<img loading="lazy" src="'+esc(s.image)+'" alt="'+esc(s.title)+'">':'')+'<div class="cb"><h3>'+esc(s.title)+'</h3><p>'+esc(s.shortDescription)+'</p><span class="more">EXPLORE OFFERINGS →</span>'+ordBtn({svc:1,title:s.title,al:(AUD.find(x=>x.k===gA)||{}).l})+'</div></article>').join('');
    document.querySelectorAll('#gal .card').forEach(c=>{c.onclick=e=>{if(!e.target.closest('.ordb'))openSvc(+c.dataset.i)};c.onkeydown=e=>{if(e.key==='Enter'&&e.target===c)openSvc(+c.dataset.i)}});return}
  const items=byA.filter(g=>gS==='all'||g.sec===gS);slides=[];
  $('#gal').innerHTML=items.length?items.map(g=>{const first=slides.length,t=gtx(g,'title'),sb=gtx(g,'subtitle');const ae=AUD.find(x=>x.k===g.aud),se=SEC.find(x=>x.k===g.sec),ob={title:g.title,price:g.price,sec:g.sec,al:ae?ae.l:'',sl:se?se.l:'',image:g.imgs[0]};g.imgs.forEach(im=>slides.push({image:im,title:t,sub:sb,o:Object.assign({},ob,{image:im})}));
    const ao=AUD.find(x=>x.k===g.aud),so=SEC.find(x=>x.k===g.sec),al=ao?tlab(ao):'',sl=so?tlab(so):'';
    return '<figure class="g" data-i="'+first+'"><div class="gi"><img loading="lazy" src="'+esc(g.imgs[0])+'" alt="'+esc(t||sl)+'">'+(g.imgs.length>1?'<span class="gcount">▣ '+g.imgs.length+'</span>':'')+'<figcaption><small>'+esc([al,sl].filter(Boolean).join(' · ').toUpperCase())+'</small>'+(t?'<b>'+esc(t)+'</b>':'')+esc(sb)+'</figcaption></div><div class="gb">'+(g.price?'<b class="gp">'+esc(g.price)+'</b>':'')+ordBtn(ob)+'</div></figure>'}).join(''):'<p class="muted center gempty">'+esc(tl('New looks are being added here soon.'))+'</p>';
  document.querySelectorAll('#gal .g').forEach(f=>f.onclick=e=>{if(e.target.closest('.gb'))return;li=+f.dataset.i;lb()});
}
/* ---------- nail shop ---------- */
const NDEF={cols:[{"k": "ready", "l": "Ready-to-Wear"}, {"k": "custom", "l": "Custom Press-ons"}, {"k": "festive", "l": "Festive & Occasion"}],styles:[{"k": "minimal", "l": "Minimal"}, {"k": "glam", "l": "Glam"}, {"k": "chrome", "l": "Chrome"}, {"k": "3d", "l": "3D"}, {"k": "french", "l": "French"}, {"k": "bridal", "l": "Bridal"}],how:[{"id": "how-0", "title": "Choose or customise", "details": "Pick a ready design, or send us your own idea under Custom Press-ons. Select shape, length and size, then order on WhatsApp. SAPPHIRE confirms price, payment and delivery in chat."}, {"id": "how-1", "title": "Find your size", "details": "Place clear tape across the widest part of each nail, mark both edges, and measure the gap in millimetres. Send all ten measurements on WhatsApp. If you are between two sizes, choose the bigger one and file the sides."}, {"id": "how-2", "title": "Apply", "details": "Remove old polish, wash and dry your hands, gently push back cuticles, lightly buff the nail and wipe it clean. Apply nail glue or adhesive tabs, press from the cuticle down and hold for about 30 seconds. Keep hands dry for the next few hours."}, {"id": "how-3", "title": "Remove safely", "details": "Soak in warm soapy water for 10 to 15 minutes, add a little cuticle oil at the edges, and lift slowly from the sides. Never pull or force them off. Do not apply on broken, sore or infected nails, and stop if you feel irritation."}],shapes:['Almond','Square','Oval','Coffin','Not sure yet'],lengths:['Short','Medium','Long','Not sure yet'],sizes:['Help me find my size','XS','S','M','L']};
let nT='all',nY='all';
const NS=k=>{const v=C.nailShop&&C.nailShop[k];return v&&v.length?v:NDEF[k]};
const shopItems=()=>((C.nailShop&&C.nailShop.items)||[]).filter(x=>x.image);
const nbt=(at,k,l,on)=>'<button data-'+at+'="'+esc(k)+'" class="'+(on?'on':'')+'">'+esc(l)+'</button>';
function nCard(x){const n=1+(x.images||[]).length;return '<article class="ns'+(x.soldOut?' so':'')+'" data-id="'+esc(x.id)+'"><div class="nsi"><img loading="lazy" src="'+esc(x.image)+'" alt="'+esc(gtx(x,'title')||'Nail design')+'">'+(x.soldOut?'<span class="nst">'+esc(tl('Sold Out'))+'</span>':x.tag?'<span class="nst">'+esc(tl(x.tag))+'</span>':'')+(n>1?'<span class="gcount">▣ '+n+'</span>':'')+'</div><div class="nsb"><h3>'+esc(gtx(x,'title')||tl('Nail design'))+'</h3>'+(gtx(x,'subtitle')?'<p>'+esc(gtx(x,'subtitle'))+'</p>':'')+'<div class="nsp">'+(x.price?esc(x.price):'<small>'+esc(tl('Price on WhatsApp'))+'</small>')+'</div><button type="button" class="ordbtn"'+(x.soldOut?' disabled':'')+'>'+esc(tl(x.soldOut?'Sold Out':'Buy Now'))+'</button></div></article>'}
function drawShop(){
  const all=shopItems(),cols=NS('cols'),sty=NS('styles').filter(y=>all.some(x=>x.style===y.k)),G=$('#nsG');
  if(!['all','_style','_new','_how'].includes(nT)&&!cols.some(c=>c.k===nT))nT='all';if(nY!=='all'&&!sty.some(y=>y.k===nY))nY='all';
  $('#nsF').innerHTML=nbt('t','all',tl('Shop All'),nT==='all')+cols.map(c=>nbt('t',c.k,tlab(c),nT===c.k)).join('')+nbt('t','_style',tl('Shop by Style'),nT==='_style')+nbt('t','_new',tl('New Arrivals'),nT==='_new')+nbt('t','_how',tl('How to Order'),nT==='_how');
  $('#nsS').innerHTML=nT==='_style'&&sty.length?nbt('y','all',tl('All'),nY==='all')+sty.map(y=>nbt('y',y.k,tlab(y),nY===y.k)).join(''):'';
  $('#nsF').onclick=e=>{const b=e.target.closest('button');if(b){nT=b.dataset.t;nY='all';drawShop()}};$('#nsS').onclick=e=>{const b=e.target.closest('button');if(b){nY=b.dataset.y;drawShop()}};
  if(nT==='_how'){G.className='nsh';G.innerHTML=NS('how').map((w,i)=>{const d=NDEF.how.some(q=>q.title===w.title&&q.details===w.details),t=d?tl(w.title):gtx(w,'title'),b=d?tl(w.details):gtx(w,'details');return '<div class="nsw"><b>'+(i+1)+'</b><h3>'+esc(t)+'</h3><p>'+esc(b)+'</p></div>'}).join('');return}
  G.className='nsg';
  const L=all.filter(x=>nT==='all'?1:nT==='_new'?x.tag==='New':nT==='_style'?(nY==='all'?x.style:x.style===nY):(x.col||'ready')===nT);
  const cust=nT==='custom'||!L.length?'<article class="ns nsc" data-id="_custom"><div class="nsb"><h3>'+esc(tl('Create your own set'))+'</h3><p>'+esc(tl('Tell us the colour, theme or occasion. You can send a reference photo on WhatsApp.'))+'</p><button type="button" class="ordbtn">'+esc(tl('Request a custom design'))+'</button></div></article>':'';
  G.innerHTML=(L.length?'':'<p class="nse">'+esc(tl('New designs are being added here soon.'))+'</p>')+cust+L.map(nCard).join('');
  G.querySelectorAll('.ns').forEach(c=>c.onclick=()=>{if(c.dataset.id==='_custom')return openOrder({id:'',custom:1,title:'Custom press-on set'});const x=all.find(y=>String(y.id)===c.dataset.id);if(x)openOrder(x)});
}
function openNail(){const m=/^#nail=(.+)$/.exec(location.hash);if(!m)return;const x=shopItems().find(y=>String(y.id)===decodeURIComponent(m[1]));if(x)openOrder(x)}
function openOrder(x){
  const im=[x.image].concat(x.images||[]).filter(Boolean),ti=x.custom?tl(x.title):gtx(x,'title')||tl('Nail design'),link=x.id?site+'#nail='+encodeURIComponent(x.id):'';if(x.id)history.replaceState(null,'','#nail='+encodeURIComponent(x.id));
  const sel=(n,l,L)=>'<label>'+esc(tl(l))+'<select name="'+n+'">'+L.map(v=>'<option value="'+esc(v)+'">'+esc(tl(v))+'</option>').join('')+'</select></label>';
  $('#mbody').innerHTML='<div class="'+(im.length?'mi':'')+'">'+(im.length?'<div class="osi"><img id="osm" src="'+esc(im[0])+'" alt="">'+(im.length>1?'<div class="ost">'+im.map((u,i)=>'<img data-u="'+esc(u)+'" class="'+(i?'':'on')+'" src="'+esc(u)+'" alt="">').join('')+'</div>':'')+'</div>':'')+'<div class="mt"><h3 style="font-size:1.8rem">'+esc(ti)+'</h3>'+(gtx(x,'subtitle')?'<p>'+esc(gtx(x,'subtitle'))+'</p>':'')+(x.price?'<p class="gp">'+esc(x.price)+'</p>':'')+(gtx(x,'details')?'<p class="osd">'+esc(gtx(x,'details'))+'</p>':'')+(x.soldOut?'<p class="fmsg err">'+esc(tl('Sold Out'))+'</p></div></div>':'<form id="osf" class="osf"><div class="osr">'+sel('shape','Shape',NS('shapes'))+sel('length','Length',NS('lengths'))+sel('size','Size',NS('sizes'))+'<label>'+esc(tl('Quantity (sets)'))+'<input name="qty" type="number" min="1" max="50" value="1"></label></div>'+(x.custom||x.col==='custom'?'<label>'+esc(tl('Describe your design'))+'<textarea name="note" rows="3" maxlength="600"'+(x.custom?' required':'')+'></textarea></label>':'')+'<label>'+esc(tl('Your name'))+'<input name="name" required maxlength="80" autocomplete="name"></label><label>'+esc(tl('Mobile number'))+'<input name="phone" required type="tel" inputmode="tel" maxlength="16" autocomplete="tel"></label><label>'+esc(tl('Date needed (optional)'))+'<input name="date" type="date"></label><p class="fmsg err" id="osm2" hidden></p><button class="ordbtn" type="submit">'+esc(tl('Order on WhatsApp'))+'</button><small>'+esc(tl('WhatsApp will open with your order. Press Send there. SAPPHIRE confirms price and payment in chat.'))+'</small></form></div></div>');
  $('#modal').hidden=false;if(x.soldOut)return;$('.osf [name=date]').min=new Date().toISOString().slice(0,10);
  document.querySelectorAll('.ost img').forEach(t=>t.onclick=()=>{$('#osm').src=t.dataset.u;document.querySelectorAll('.ost img').forEach(y=>y.classList.toggle('on',y===t))});
  $('#osf').onsubmit=e=>{
    e.preventDefault();const f=new FormData(e.target),v=k=>String(f.get(k)||'').trim(),dg=v('phone').replace(/\D/g,'');
    if(!v('name')||dg.length<10){const m=$('#osm2');m.hidden=false;m.textContent=tl('Please check your name and phone number.');return}
    const t=x.title||'Nail design',msg='Hello SAPPHIRE, I want to order this nail design:\n\n*'+t+'*'+(x.price?'\nPrice shown: '+x.price:'')+'\nShape: '+v('shape')+'\nLength: '+v('length')+'\nSize: '+v('size')+'\nQuantity: '+(v('qty')||1)+(v('note')?'\nDesign idea: '+v('note'):'')+(v('date')?'\nDate needed: '+v('date'):'')+(x.image?'\nPhoto: '+absu(x.image):'')+(link?'\nDesign link: '+link:'')+'\n\nName: '+v('name')+'\nMobile: '+v('phone');
    if(API)fetch(API+'/api/lead',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({name:v('name'),phone:v('phone'),source:'form',service:'Nail Shop order: '+t.slice(0,90),event_date:v('date'),message:msg,data:{shop:'nails',design:t,price:x.price||'',shape:v('shape'),length:v('length'),size:v('size'),note:v('note'),qty:v('qty')}})}).catch(()=>{});
    if(window.SapphireAI&&window.SapphireAI.track)window.SapphireAI.track('order:nails');
    const u=wa(msg),w=window.open(u,'_blank');if(!w)location.href=u;$('#modal').hidden=true;
  };
}
function lb(){const g=slides[li];if(!g)return;$('#lbi').src=g.image;$('#lbi').alt=g.title;$('#lbc').innerHTML=esc(g.title)+'<br><small style="font-family:var(--sans);font-size:.8rem;color:#c9a86a">'+esc(g.sub||'')+'</small>'+(g.o?'<div class="lbo">'+(g.o.price?'<b class="gp">'+esc(g.o.price)+'</b>':'')+ordBtn(g.o)+'</div>':'');$('#lb').hidden=false}
function lbGo(n){li=(li+n+slides.length)%slides.length;lb()}
function openSvc(i){
  const s=C.services[i];
  $('#mbody').innerHTML='<div class="mi"><img src="'+esc(s.image)+'" alt="'+esc(s.title)+'"><div class="mt"><small style="letter-spacing:.2em;color:#c9a86a;font-size:.68rem;font-weight:700">'+esc((s.eyebrow||'').toUpperCase())+'</small><h3 style="font-size:2rem">'+esc(s.title)+'</h3><p>'+esc(s.fullDescription)+'</p>'+(s.philosophyNote?'<div class="philo">'+esc(s.philosophyNote)+'</div>':'')+(s.offerings||[]).map(o=>'<div class="og"><h4>'+esc(o.groupTitle)+'</h4><ul>'+o.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>').join('')+(s.idealFor?'<p><b>Ideal for:</b> '+s.idealFor.map(esc).join(' · ')+'</p>':'')+'<a class="btn btn-gold dark" target="_blank" rel="noopener" href="'+wa('Hello SAPPHIRE, I would like to book: '+s.title)+'">Book This Service on WhatsApp</a></div></div>';
  $('#modal').hidden=false;
}
function openPost(i){const j=C.journal[i];$('#mbody').innerHTML='<div class="mt" style="padding:36px"><small style="letter-spacing:.2em;color:#c9a86a;font-size:.68rem;font-weight:700">'+esc((j.tag||'').toUpperCase())+'</small><h3 style="font-size:2.2rem">'+esc(j.title)+'</h3>'+(j.image?'<img style="border-radius:16px;margin:12px 0;max-height:340px;width:100%;object-fit:cover" src="'+esc(j.image)+'" alt="">':'')+String(j.body||'').split(/\n\n+/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('')+'<a class="btn btn-gold dark" href="#contact" onclick="document.getElementById(\'modal\').hidden=true">Book an Appointment</a></div>';$('#modal').hidden=false}

function lookFinder(){
  const L=C.lookFinder,box=$('#lfbox');let occ='',vibe='';
  const q1=()=>{box.innerHTML='<span class="step-n">QUESTION 1 OF 2</span><h3>What are you celebrating?</h3><div class="opts">'+L.occasions.map(o=>'<button>'+esc(o)+'</button>').join('')+'</div>';box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{occ=L.occasions[i];q2()})};
  const q2=()=>{box.innerHTML='<span class="step-n">QUESTION 2 OF 2</span><h3>Which vibe feels like you?</h3><div class="opts">'+L.vibes.map(o=>'<button>'+esc(o)+'</button>').join('')+'</div>';box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{vibe=L.vibes[i];res()})};
  const res=()=>{const m=L.map[occ]||{},s=C.services.find(x=>x.slug===m.service)||C.services[0],p=C.packages.find(x=>x.id===m.pkg),g=C.gallery.find(x=>x.category===s.galleryCategory)||{image:s.image};
    const msg='Hello SAPPHIRE! I took the Look Finder: Occasion – '+occ+'; Vibe – '+vibe+'. Suggested: '+s.title+(p?' / '+p.name:'')+'. I would like to book.';
    box.innerHTML='<div class="res"><img src="'+esc(s.image)+'" alt=""><div><span class="step-n">YOUR SAPPHIRE MATCH</span><h3>'+esc(s.title)+'</h3><p><b>'+esc(occ)+'</b> · <b>'+esc(vibe)+'</b></p><p>'+esc(L.tips[vibe]||'')+'</p>'+(p?'<p><span>Goes well with:</span> <b>'+esc(p.name)+'</b></p>':'')+'<div class="cta"><a class="btn btn-gold" target="_blank" rel="noopener" href="'+wa(msg)+'">Send to SAPPHIRE on WhatsApp</a><button class="btn btn-ghost" id="lfr">Start over</button></div></div></div>';$('#lfr').onclick=q1};
  q1();
}

function formMsg(f){return 'Hello SAPPHIRE, I would like to request an appointment.\nName: '+(f.get('name')||'')+'\nPhone: '+(f.get('phone')||'')+'\nService: '+(f.get('service')||'')+'\nArrangement: '+(f.get('mode')||'')+'\nArea: '+(f.get('area')||'')+'\nDate: '+(f.get('date')||'')+'\nTime: '+(f.get('time')||'')+'\nOccasion: '+(f.get('occasion')||'')+'\nNotes: '+(f.get('notes')||'')}
async function submitForm(e){
  e.preventDefault();const f=new FormData(e.target),m=$('#formMsg');if(f.get('botcheck'))return;
  m.className='fmsg';m.textContent='Sending…';
  const key=C.settings.formKey;
  if(API&&!(CFG&&CFG.features&&CFG.features.leadForm===false)){
    try{const r=await fetch(API+'/api/lead',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.get('name'),phone:f.get('phone'),email:f.get('email')||'',service:f.get('service'),source:'form',event_date:f.get('date')||'',message:formMsg(f),data:{arrangement:f.get('mode'),area:f.get('area'),time:f.get('time'),occasion:f.get('occasion'),notes:f.get('notes')}}),signal:tmo(15000)});
      if(r.ok){m.className='fmsg ok';m.textContent='Thank you! Your request is registered as pending. SAPPHIRE will confirm after reviewing availability.';try{localStorage.setItem('sapphire_lead','1')}catch(_){}e.target.reset();return}
      if(r.status===400){m.className='fmsg err';m.textContent='Please check your name and phone number.';return}}catch(err){}
  }
  if(key){
    try{const r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:key,subject:'New SAPPHIRE appointment request — '+f.get('name'),from_name:'SAPPHIRE Website',name:f.get('name'),phone:f.get('phone'),email:f.get('email')||'-',service:f.get('service'),arrangement:f.get('mode'),area:f.get('area'),date:f.get('date'),time:f.get('time'),occasion:f.get('occasion'),notes:f.get('notes')})});
      const j=await r.json();if(j.success){m.className='fmsg ok';m.textContent='Thank you! Your request is registered as pending. SAPPHIRE will confirm after reviewing availability.';e.target.reset();return}}catch(err){}
    m.className='fmsg err';m.textContent='Could not send online — opening WhatsApp so your request still reaches us.';
  }else{m.className='fmsg ok';m.textContent='Opening WhatsApp with your request — just press send to register it.'}
  window.open(wa(formMsg(f)),'_blank');
}
})();
