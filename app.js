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
  const cats=['All Creations',...new Set(C.gallery.map(g=>g.category))];
  $('#filters').innerHTML=cats.map((c,i)=>'<button class="'+(i?'':'on')+'" data-c="'+esc(c)+'">'+esc(c)+'</button>').join('');
  $('#filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));drawGal(b.dataset.c)};
  drawGal('All Creations');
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

let shown=[],li=0;
function drawGal(cat){
  shown=C.gallery.filter(g=>cat==='All Creations'||g.category===cat);
  $('#gal').innerHTML=shown.map((g,i)=>'<figure class="g" data-i="'+i+'"><img loading="lazy" src="'+esc(g.image)+'" alt="'+esc(g.title)+'"><figcaption><small>'+esc((g.category||'').toUpperCase())+'</small><b>'+esc(g.title)+'</b>'+esc(g.subtitle||'')+'</figcaption></figure>').join('');
  document.querySelectorAll('#gal .g').forEach(f=>f.onclick=()=>{li=+f.dataset.i;lb()});
}
function lb(){const g=shown[li];$('#lbi').src=g.image;$('#lbi').alt=g.title;$('#lbc').innerHTML=esc(g.title)+'<br><small style="font-family:var(--sans);font-size:.8rem;color:#c9a86a">'+esc(g.subtitle||'')+'</small>';$('#lb').hidden=false}
function lbGo(n){li=(li+n+shown.length)%shown.length;lb()}
function openSvc(i){
  const s=C.services[i];
  $('#mbody').innerHTML='<div class="mi"><img src="'+esc(s.image)+'" alt="'+esc(s.title)+'"><div class="mt"><small style="letter-spacing:.2em;color:#c9a86a;font-size:.68rem;font-weight:700">'+esc((s.eyebrow||'').toUpperCase())+'</small><h3 style="font-size:2rem">'+esc(s.title)+'</h3><p>'+esc(s.fullDescription)+'</p>'+(s.philosophyNote?'<div class="philo">'+esc(s.philosophyNote)+'</div>':'')+(s.offerings||[]).map(o=>'<div class="og"><h4>'+esc(o.groupTitle)+'</h4><ul>'+o.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>').join('')+(s.idealFor?'<p><b>Ideal for:</b> '+s.idealFor.map(esc).join(' · ')+'</p>':'')+'<a class="btn btn-gold dark" target="_blank" rel="noopener" href="'+wa('Hello SAPPHIRE, I would like to book: '+s.title)+'">Book This Service on WhatsApp</a></div></div>';
  $('#modal').hidden=false;
}
function openPost(i){const j=C.journal[i];$('#mbody').innerHTML='<div class="mt" style="padding:36px"><small style="letter-spacing:.2em;color:#c9a86a;font-size:.68rem;font-weight:700">'+esc((j.tag||'').toUpperCase())+'</small><h3 style="font-size:2.2rem">'+esc(j.title)+'</h3>'+(j.image?'<img style="border-radius:16px;margin:12px 0;max-height:340px;width:100%;object-fit:cover" src="'+esc(j.image)+'" alt="">':'')+String(j.body||'').split(/\n\n+/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('')+'<a class="btn btn-gold dark" href="#contact" onclick="document.getElementById(\'modal\').hidden=true">Book an Appointment</a></div>';$('#modal').hidden=false}

function lookFinder(){
  const L=C.lookFinder,box=$('#lfbox');let occ='',vibe='';
  const q1=()=>{box.innerHTML='<span class="step-n">QUESTION 1 OF 2</span><h3>What are you celebrating?</h3><div class="opts">'+L.occasions.map(o=>'<button>'+esc(o)+'</button>').join('')+'</div>';box.querySelectorAll('button').forEach(b=>b.onclick=()=>{occ=b.textContent;q2()})};
  const q2=()=>{box.innerHTML='<span class="step-n">QUESTION 2 OF 2</span><h3>Which vibe feels like you?</h3><div class="opts">'+L.vibes.map(o=>'<button>'+esc(o)+'</button>').join('')+'</div>';box.querySelectorAll('button').forEach(b=>b.onclick=()=>{vibe=b.textContent;res()})};
  const res=()=>{const m=L.map[occ]||{},s=C.services.find(x=>x.slug===m.service)||C.services[0],p=C.packages.find(x=>x.id===m.pkg),g=C.gallery.find(x=>x.category===s.galleryCategory)||{image:s.image};
    const msg='Hello SAPPHIRE! I took the Look Finder: Occasion – '+occ+'; Vibe – '+vibe+'. Suggested: '+s.title+(p?' / '+p.name:'')+'. I would like to book.';
    box.innerHTML='<div class="res"><img src="'+esc(s.image)+'" alt=""><div><span class="step-n">YOUR SAPPHIRE MATCH</span><h3>'+esc(s.title)+'</h3><p>For <b>'+esc(occ)+'</b> with a <b>'+esc(vibe)+'</b> feel: '+esc(L.tips[vibe]||'')+'</p>'+(p?'<p>Perfect with <b>'+esc(p.name)+'</b>.</p>':'')+'<div class="cta"><a class="btn btn-gold" target="_blank" rel="noopener" href="'+wa(msg)+'">Send to SAPPHIRE on WhatsApp</a><button class="btn btn-ghost" id="lfr">Start over</button></div></div></div>';$('#lfr').onclick=q1};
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
