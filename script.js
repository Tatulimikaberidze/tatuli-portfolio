'use strict';

// These are the seven portfolio topics. Change titles or image paths here.
const stories = {
  1: { title: 'მე არ ვარ მარცვალი', image: 'assets/pages/01-seed.webp' },
  2: { title: 'გზაში ნასწავლი', image: 'assets/pages/02-journey.webp' },
  3: { title: 'მე შევდგები ყველაფრისგან, რაც კი ოდესმე მყვარებია', image: 'assets/pages/03-memory.webp' },
  4: { title: 'ვცადე და გამოვიდა', image: 'assets/pages/04-zilina.webp' },
  5: { title: 'რამდენ მაგიდას ხედავ ოთახში?', image: 'assets/pages/05-table.webp' },
  6: { title: 'ჩემი არქივი', image: 'assets/pages/06-archive.webp' },
  7: { title: 'აქედან სად?' }
};
const photos = (folder, order, description) => order.map(i => ({
  src: 'assets/' + folder + '/' + String(i).padStart(2, '0') + '.webp',
  alt: description + ' — ფოტო ' + i
}));
const galleryLists = {
  zilina: photos('zilina', [1,2,3,4,5,6], 'ზილინასთვის შექმნილი კონტენტი'),
  street: photos('street', [1,2,3,4,5,6,7,8], 'Street Photography'),
  everyday: photos('everyday', [2,1,3,5,4,6,7], 'Everyday Moments')
};
const $ = id => document.getElementById(id);
const screens = ['intro', 'game', 'story'];
const motionOff = window.matchMedia('(prefers-reduced-motion: reduce)');
const SVG_NS = 'http://www.w3.org/2000/svg';
const coords = [
  {n:1,x:135,y:400}, {n:2,x:135,y:310}, {n:3,x:90,y:220},
  {n:4,x:180,y:220}, {n:5,x:135,y:130},
  {n:6,x:90,y:40}, {n:7,x:180,y:40}
];
const startPosition = { x:180, y:527 };
let visited = new Set();
let rolling = false;
let activeStory = null;
let currentScreen = 'intro';
let lastLanded = null;
let animationToken = 0;
let galleryObserver = null;
let chosenAnswer = null;
let viewerPhotos = [];
let viewerIndex = 0;
let previousFocus = null;

function svgElement(name, attributes = {}) {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function buildBoard() {
  for (const {n,x,y} of coords) {
    const group = svgElement('g', {id:'cell-'+n, class:'cell', role:'button',
      tabindex:'-1', 'aria-disabled':'true', 'aria-label': n + '. ' + stories[n].title});
    group.style.setProperty('--order', n - 1);
    const d = 'M ' + (x+.3) + ' ' + (y+.5) + ' L ' + (x+89.5) + ' ' + (y-.35) +
      ' L ' + (x+90.3) + ' ' + (y+89.55) + ' L ' + (x-.25) + ' ' + (y+90) + ' Z';
    group.append(svgElement('path', {d, class:'cell-edge'}));
    group.append(svgElement('path', {d:'M '+(x+1.4)+' '+(y+1.5)+' L '+(x+88.5)+' '+(y+.4)+' L '+(x+89.1)+' '+(y+89.6)+' L '+(x+1.4)+' '+(y+88.3)+' Z', class:'chalk-ghost'}));
    const number=svgElement('text',{x:x+45,y:y+57,class:'cell-number',
      transform:'rotate('+ (n%2? -5:4) +' '+(x+45)+' '+(y+45)+')'});
    number.textContent=n;
    group.append(number);
    group.append(svgElement('path',{d:'M '+(x+64)+' '+(y+18)+' l6 7 l11 -14',class:'check'}));
    const click=()=>{if(!rolling && visited.has(n)) navigate('cell-'+n);};
    group.addEventListener('click',click);
    group.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();click();}});
    $('cells').append(group);
  }
}

function positionStone(x,y,rotation=0) {
  $('stone').setAttribute('transform','translate('+x+' '+y+')');
  $('stone-shape').setAttribute('transform','rotate('+rotation+')');
}

function refreshBoard(draw=false) {
  for (const {n} of coords) {
    const el=$('cell-'+n);
    el.classList.toggle('visited',visited.has(n));
    el.classList.toggle('landed',n===lastLanded);
    el.setAttribute('tabindex',visited.has(n)?'0':'-1');
    el.setAttribute('aria-disabled',visited.has(n)?'false':'true');
  }
  $('progress').textContent=visited.size+' / 7';
  $('roll').disabled=rolling;
  $('roll').innerHTML=visited.size===7
    ? 'თავიდან თამაში <span aria-hidden="true">↻</span>'
    : 'გააგორე ქვა <span aria-hidden="true">↗</span>';
  if(!rolling){
    $('game-status').textContent=visited.size===7?'შვიდივე ამბავი ნახე.': '';
    positionStone(startPosition.x,startPosition.y);
    lastLanded=null;
    document.querySelectorAll('.cell.landed').forEach(cell=>cell.classList.remove('landed'));
  }
  if(draw){
    $('board').classList.remove('drawing');
    void $('board').offsetWidth;
    $('board').classList.add('drawing');
  } else $('board').classList.remove('drawing');
}

function showScreen(screen) {
  screens.forEach(id=> {$(id).hidden=id!==screen;});
  currentScreen=screen;
  if(screen!=='story') document.title='თათული მიქაბერიძე — კლასობანა';
  window.scrollTo({top:0,behavior:'instant'});
}
function cancelRoll() {
  if(rolling) {
    animationToken++;
    rolling=false;
    lastLanded=null;
  }
}
function resetGame() {
  cancelRoll();
  visited.clear();
  chosenAnswer=null;
  lastLanded=null;
  refreshBoard(true);
}

// The hash supports forward/back in a browser, even when index.html is opened directly.
function navigate(route, replace=false) {
  const url = route==='intro' ? '#intro' : '#'+route;
  if(location.hash===url){ renderRoute(route);return; }
  if(replace) history.replaceState(null,'',url);
  else history.pushState(null,'',url);
  renderRoute(route);
}
function renderRoute(route) {
  if(route==='game') {
    const animate=currentScreen==='intro';
    cancelRoll(); activeStory=null;
    showScreen('game'); refreshBoard(animate);
  } else if(/^cell-[1-7]$/.test(route)) {
    const n=Number(route.slice(5));
    if(visited.has(n)){
      cancelRoll(); activeStory=n;
      showStory(n);
    } else navigate('game',true);
  } else {
    cancelRoll(); activeStory=null; showScreen('intro');
  }
}

function rollStone() {
  if(rolling) return;
  if(visited.size===7){resetGame();return;}
  // The last cell is deliberately saved for the ending.
  const pool = coords.filter(c=>c.n!==7&&!visited.has(c.n));
  if(!pool.length) pool.push(coords.find(c=>c.n===7));
  const target=pool[Math.floor(Math.random()*pool.length)];
  const tx=target.x+45, ty=target.y+45;
  const token=++animationToken;
  rolling=true;
  lastLanded=null;
  $('roll').disabled=true;
  $('game-status').textContent='ქვა გზაშია…';
  document.querySelectorAll('.cell.landed').forEach(cell=>cell.classList.remove('landed'));
  const reduced=motionOff.matches;
  const duration=reduced?0:1150;
  let begun=null;
  function animate(now){
    if(token!==animationToken||!rolling) return;
    if(begun===null) begun=now;
    const t=duration===0?1:Math.min(1,(now-begun)/duration);
    const p=1-Math.pow(1-t,2);
    const wobble=Math.sin(t*Math.PI*4)*12*(1-t);
    const x=startPosition.x+(tx-startPosition.x)*p+wobble;
    const y=startPosition.y+(ty-startPosition.y)*p-Math.sin(t*Math.PI)*38;
    positionStone(x,y,t*620);
    if(t<1) requestAnimationFrame(animate);
    else {
      lastLanded=target.n;
      $('cell-'+target.n).classList.add('landed');
      $('game-status').textContent='უჯრა '+target.n;
      window.setTimeout(()=>{
        if(token!==animationToken||!rolling) return;
        rolling=false;
        visited.add(target.n);
        navigate('cell-'+target.n);
      },reduced?30:580);
    }
  }
  requestAnimationFrame(animate);
}

function artMarkup(image,title){
  return '<div class="story-frame full-art-block"><div><button class="art-button" data-art="'+image+'" aria-label="გადიდება: '+title+'"><img class="art-image" src="'+image+'" alt="'+title+' — ავტორის ორიგინალი ხელნაწერი გვერდი"></button><p class="art-note">დააჭირე გვერდს გასადიდებლად ↗</p></div></div>';
}
function galleryMarkup(key,className){
  return '<div class="'+className+'">'+galleryLists[key].map((p,i)=>
    '<button type="button" class="photo-button reveal" data-gallery="'+key+'" data-index="'+i+'" aria-label="გადიდება: '+p.alt+'"><img src="'+p.src+'" alt="'+p.alt+'" loading="lazy" decoding="async"></button>').join('')+'</div>';
}
function socialMarkup(){
  return '<div class="social-links"><a href="https://www.instagram.com/zilina.kitchen/" target="_blank" rel="noopener noreferrer">Instagram ↗</a><a href="https://www.tiktok.com/@zilina.kitchen" target="_blank" rel="noopener noreferrer">TikTok ↗</a></div>';
}
function zilinaMarkup(){
  return '<section class="story-frame project-intro"><div class="project-hero"><button class="art-button" data-art="'+stories[4].image+'" aria-label="გადიდება: ვცადე და გამოვიდა"><img src="'+stories[4].image+'" alt="ვცადე და გამოვიდა — ზილინასთვის კონტენტის შექმნის ჩემი გამოცდილება, ორიგინალი ხელნაწერი"></button><a class="scroll-work" href="#zilina-photos">Scroll to see my work ↓</a></div>'+socialMarkup()+'</section>'+
    '<section class="gallery-section" id="zilina-photos"><div class="gallery-wrap"><h2 class="gallery-heading">Made by me.</h2>'+galleryMarkup('zilina','gallery-grid zilina-gallery')+'</div></section>';
}
function questionMarkup(){
  return '<section class="question-page"><p class="premise">ოთახში ორი ადამიანია.</p><img class="question-art" src="'+stories[5].image+'" alt="რამდენ მაგიდას ხედავ? მაგიდის, სკამებისა და განათების ორიგინალი ნახატი">'+
    '<div class="answer-options" role="group" aria-label="აირჩიე პასუხი">'+[1,2,3].map(n=>'<button class="answer-button" type="button" data-answer="'+n+'" aria-pressed="'+(chosenAnswer===n)+'">'+n+'</button>').join('')+'</div>'+
    '<div id="answer-reveal" class="answer-reveal" '+(chosenAnswer?'':'hidden')+'><h2><span>ჩემი პასუხი — 3</span></h2><p>მაგიდა თავისთავად, მაგიდა ჩემი პერსპექტივიდან და მაგიდა შენი პერსპექტივიდან.</p><button class="art-button" data-art="assets/pages/05-answer.webp" aria-label="ხელნაწერი პასუხის გადიდება"><img src="assets/pages/05-answer-trim.webp" alt="ოთახში ერთი მაგიდა დგას, თუმცა მისი აღქმის იმდენი ვერსია შეიძლება არსებობდეს, რამდენი ადამიანიც მას უყურებს. სწორედ ეს მაინტერესებს კომუნიკაციაში — განსხვავება იმას შორის, რაც არსებობს და იმას შორის, თუ როგორ აღიქვამენ მას ადამიანები. პიარი ჩემთვის ამ განსხვავების გააზრებით იწყება."></button></div></section>';
}
function archiveMarkup(){
  return '<div class="archive-header"><img src="'+stories[6].image+'" alt="ჩემი არქივი"></div>'+
    '<section class="gallery-section street"><div class="gallery-wrap"><h2 class="gallery-heading">Street Photography</h2><p class="gallery-sub">The streets, through my eyes.</p>'+galleryMarkup('street','street-grid')+'</div></section>'+
    '<section class="gallery-section everyday"><div class="gallery-wrap"><h2 class="gallery-heading">Everyday Moments</h2><p class="gallery-sub">Little things I want to remember.</p>'+galleryMarkup('everyday','everyday-grid')+'</div></section>';
}
function finalMarkup(){
  return `<section class="final-page"><div><h1>აქედან სად?</h1><p>ჯერ არ ვიცი, ზუსტად სად მიმიყვანს გზა, რომელიც ავირჩიე. თუმცა ვიცი, რომ მინდა ვქმნიდე ამბებს, რომლებიც ადამიანებს ერთმანეთთან დააკავშირებს, ვიმუშაო იდეებზე, რომლებიც მხოლოდ იდეებად არ დარჩება და არასდროს დავკარგო სამყაროს მიმართ ცნობისმოყვარეობა.</p><p>ეს პორტფოლიო არ არის დასრულებული ისტორია. ის მხოლოდ ჩემი დღევანდელი თავის ანარეკლია.</p><p class="final-line">შემდეგი უჯრა ჯერ არ დამიხატავს.</p><button type="button" class="paper-button" id="replay">ვითამაშოთ თავიდან ↻</button></div>
    <svg class="final-sketch" viewBox="0 0 320 410" aria-hidden="true">
      <g stroke="#2848c7" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M115 338 L190 341 L189 267 L114 268 Z M76 268 L228 266 L228 191 L77 193 Z M152 191 L151 267 M115 193 L113 118 L190 120 L190 192" transform="rotate(-5 150 250)"/>
        <path d="M76 118 L76 43 L228 42 L227 118 L76 118 M152 43 L151 118" stroke-dasharray="9 10" opacity=".75" transform="rotate(-5 150 250)"/>
        <path d="M158 42 Q202 3 270 25 M250 14 L270 25 L252 37" stroke-dasharray="5 7"/>
        <path d="M230 305 Q260 280 278 307 Q287 326 264 344 M264 355 l-2 4"/>
        <path d="M30 170 l5 -13 l4 13 l15 5 l-14 4 l-5 14 l-4-14 l-15-4Z"/>
      </g>
      <path d="M141 321 l13 -15 l17 7 l7 13 l-8 13 l-24 -3Z" fill="#f2cd46" stroke="#2848c7" stroke-width="2"/>
      <text x="150" y="310" font-size="33" fill="#2848c7" text-anchor="middle" font-family="cursive">7</text>
      <text x="152" y="89" font-size="37" fill="#2848c7" text-anchor="middle" font-family="cursive">?</text>
    </svg></section>`;
}
function showStory(n){
  $('story-number').textContent=String(n).padStart(2,'0');
  if(galleryObserver) galleryObserver.disconnect();
  const html=n<=3?artMarkup(stories[n].image,stories[n].title):
    n===4?zilinaMarkup():n===5?questionMarkup():n===6?archiveMarkup():finalMarkup();
  $('story-content').innerHTML=html;
  showScreen('story');
  document.title=stories[n].title+' — თათული მიქაბერიძე';
  document.querySelectorAll('[data-art]').forEach(button=>button.addEventListener('click',()=>{
    openViewer([{src:button.dataset.art,alt:stories[n].title}],0);
  }));
  document.querySelectorAll('[data-gallery]').forEach(button=>button.addEventListener('click',()=>{
    openViewer(galleryLists[button.dataset.gallery],Number(button.dataset.index));
  }));
  if(n===4){
    document.querySelector('.scroll-work').addEventListener('click',event=>{
      event.preventDefault(); $('zilina-photos').scrollIntoView({behavior: motionOff.matches?'auto':'smooth'});
    });
  }
  if(n===5){
    document.querySelectorAll('[data-answer]').forEach(button=>button.addEventListener('click',()=>{
      chosenAnswer=Number(button.dataset.answer);
      document.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const reveal=$('answer-reveal'); reveal.hidden=false;
      reveal.scrollIntoView({behavior:motionOff.matches?'auto':'smooth',block:'nearest'});
    }));
  }
  if(n===7) $('replay').addEventListener('click',()=>{resetGame();navigate('intro');});
  const revealElements=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window&&!motionOff.matches){
    galleryObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('visible');galleryObserver.unobserve(entry.target);}
      });
    },{threshold:.08});
    revealElements.forEach(el=>galleryObserver.observe(el));
  } else revealElements.forEach(el=>el.classList.add('visible'));
}

function openViewer(items,index){
  viewerPhotos=items;
  viewerIndex=index;
  previousFocus=document.activeElement;
  updateViewer();
  $('lightbox').showModal();
  $('close-lightbox').focus();
}
function updateViewer(){
  const photo=viewerPhotos[viewerIndex];
  if(!photo) return;
  $('viewer-stage').classList.remove('zoomed');
  $('viewer-stage').scrollTo(0,0);
  $('zoom-image').textContent='＋';
  $('zoom-image').setAttribute('aria-label','ფოტოს გადიდება');
  $('viewer-image').src=photo.src;
  $('viewer-image').alt=photo.alt;
  $('image-count').textContent=(viewerIndex+1)+' / '+viewerPhotos.length;
  $('prev-image').disabled=viewerIndex===0;
  $('next-image').disabled=viewerIndex===viewerPhotos.length-1;
  $('prev-image').parentElement.hidden=viewerPhotos.length===1;
}
function shiftViewer(by){
  if(viewerIndex+by<0||viewerIndex+by>=viewerPhotos.length) return;
  viewerIndex+=by; updateViewer();
}
function closeViewer(){ if($('lightbox').open) $('lightbox').close(); }

buildBoard();
$('start').addEventListener('click',()=>navigate('game'));
$('home').addEventListener('click',()=>navigate('intro'));
$('roll').addEventListener('click',rollStone);
$('back-to-game').addEventListener('click',()=>navigate('game'));
$('story-return').addEventListener('click',()=>navigate('game'));
$('close-lightbox').addEventListener('click',closeViewer);
$('prev-image').addEventListener('click',()=>shiftViewer(-1));
$('next-image').addEventListener('click',()=>shiftViewer(1));
$('zoom-image').addEventListener('click',()=>{
  const zoomed=$('viewer-stage').classList.toggle('zoomed');
  $('zoom-image').textContent=zoomed?'−':'＋';
  $('zoom-image').setAttribute('aria-label',zoomed?'ფოტოს დაპატარავება':'ფოტოს გადიდება');
});
$('lightbox').addEventListener('close',()=>{previousFocus?.focus();});
document.addEventListener('keydown',event=>{
  if($('lightbox').open){
    if(event.key==='ArrowLeft'){event.preventDefault();shiftViewer(-1);}
    if(event.key==='ArrowRight'){event.preventDefault();shiftViewer(1);}
  }
});
window.addEventListener('popstate',()=>{
  closeViewer(); renderRoute(location.hash.slice(1)||'intro');
});
window.addEventListener('hashchange',()=>{
  const route=location.hash.slice(1)||'intro';
  if(route==='game'&&currentScreen!=='game'||/^cell-[1-7]$/.test(route)&&activeStory!==Number(route.slice(5))||route==='intro'&&currentScreen!=='intro') renderRoute(route);
});
navigate('intro',true);
