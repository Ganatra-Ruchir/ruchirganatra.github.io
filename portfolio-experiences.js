/* BOOK + CERTIFICATE WARDROBE
   Progressive enhancements only. The featured projects gallery is untouched. */
(function(){
'use strict';
var doc=document, reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
function $ (s,root){return (root||doc).querySelector(s);}
function all(s,root){return Array.from((root||doc).querySelectorAll(s));}
function canAnimate(){return !reduce.matches&&!doc.body.classList.contains('motion-paused');}
function numbered(n,total){return String(n).padStart(2,'0')+' / '+String(total).padStart(2,'0');}

/* Architectural bookcase: actual published stories from #writingList.
   Each book is keyboard-accessible and opens a native, focus-trapped reader. */
(function initArticleShelf(){
 var rack=$('#dvdRack'),source=$('#writingList'),reader=$('#articleReader');
 if(!rack||!source||!reader)return;
 var rows=all('.wrow',source).filter(function(a){try{return new URL(a.href).hostname==='ruchirganatra.medium.com';}catch(e){return false;}});
 var items=rows.map(function(a){var title=$('.wt',a);return {title:title.textContent.trim(),spine:title.getAttribute('data-spine')||title.textContent.trim(),category:$('.wcat',a).textContent.trim(),date:$('.wdate',a).textContent.trim(),url:a.href};});
 if(!items.length)return;
 var active=-1, page=0, lastCase=null, books=null, book=null, request=0, fitted=[], layoutFrame=0, flipTimer=0, busy=false;
 var mobile=matchMedia('(max-width:700px)');
 function el(tag,cls,txt){var n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
 function step(){return mobile.matches?1:2;}
 function total(){return fitted.length+1;}
 var controls={title:$('#articleReaderTitle'),num:$('#articleReaderNumber'),date:$('#articleReaderDate'),status:$('#articleReaderCount'),prev:$('#articleReaderPrev'),next:$('#articleReaderNext'),close:$('#articleReaderClose'),link:$('#articleReaderLink'),spread:$('#glSpread'),left:$('#glLeft'),right:$('#glRight')};
 var countDisplay=$('#dvdArticleCount'),statusDisplay=$('#dvdShelfStatus');if(countDisplay)countDisplay.textContent=items.length+' PUBLISHED ARTICLES';if(statusDisplay)statusDisplay.textContent=items.length+' STORIES · PICK A BOOK';
 rack.replaceChildren();var shelf;
 items.forEach(function(item,i){
  if(i%6===0){shelf=el('div','gl-shelf');rack.append(shelf);}
  var b=el('button','dvd-case gl-volume');b.type='button';b.dataset.articleIndex=String(i);b.style.setProperty('--gl-cover','url("articles/antique-cover-'+(i+1)+'.svg")');
  b.setAttribute('aria-label','Open book '+(i+1)+': '+item.title);b.setAttribute('aria-haspopup','dialog');
  var edge=el('span','dvd-case-edge');edge.append(el('span','dvd-case-serial',String(i+1).padStart(2,'0')),el('strong','dvd-case-title',item.spine),el('span','dvd-case-category','R. GANATRA'));b.append(edge);shelf.append(b);
  b.addEventListener('click',function(){open(i,b);});
 });
 function scaffold(n,index){
  n.replaceChildren();
  var body=el('div','gl-leaf-body'),footer=el('small','gl-page-no',index<total()?String(index+1):'✧');
  n.append(body,footer);return body;
 }
 function leaf(n,index){
  var body=scaffold(n,index);
  if(index===0){var cover=el('div','gl-title-page');cover.append(el('span','gl-star','✧'),el('h3','',items[active].title),el('p','','Ruchir Ganatra'),el('small','',items[active].date));body.append(cover);}
  else if(book&&index<total()){fitted[index-1].parts.forEach(function(part){body.append(el(part.tag,'',part.text));});}
  else if(!book){body.append(el('p','gl-loading','Loading original text…'));}
  else{body.append(el('div','gl-title-page gl-end','✧'));}
 }
 function blocks(){
  return book.pages.join('\n\n').split(/\n\s*\n/).map(function(s){
   s=s.trim();var heading=/^#{1,6} /.test(s);
   return {tag:heading?'h3':'p',text:s.replace(/^#{1,6} /,'').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*]+)\*/g,'$1')};
  }).filter(function(b){return b.text.length;});
 }
 function paginate(keepPosition){
  if(!book||!reader.open)return;
  var anchor=keepPosition&&page>0&&fitted[page-1]?fitted[page-1].offset:0, wasCover=page===0;
  var body=scaffold(controls.left,1);
  if(body.clientHeight<32||body.clientWidth<40)return;
  var pages=[],parts=[],offset=0,startOffset=0;
  function fits(){var last=body.lastElementChild;return body.scrollHeight<=body.clientHeight && (!last || last.getBoundingClientRect().bottom<=body.getBoundingClientRect().bottom-5);}
  function flush(){if(!parts.length)return;pages.push({parts:parts,offset:startOffset});parts=[];body.replaceChildren();startOffset=offset;}
  blocks().forEach(function(b){
   // Preserve all characters, including long URLs or unbroken strings.
   var tokens=(b.text.match(/\S+\s*|\s+/g)||[]).flatMap(function(t){return t.length>32?(t.match(/[\s\S]{1,32}/g)||[]):[t];});
   var i=0;
   while(i<tokens.length){
    var tag=b.tag==='h3'&&i===0?'h3':'p';
    var node=el(tag,'','');body.append(node);
    var lo=1,hi=tokens.length-i,best=0;
    while(lo<=hi){var mid=(lo+hi)>>1;node.textContent=tokens.slice(i,i+mid).join('');if(fits()){best=mid;lo=mid+1;}else hi=mid-1;}
    if(best===0){
     node.remove();
     if(parts.length){flush();continue;}
     // On exceptionally small viewports, use a compact type scale before retrying.
     if(!reader.classList.contains('gl-compact')){reader.classList.add('gl-compact');node=el(tag,'',tokens[i]);body.append(node);if(fits())best=1;else node.remove();}
     if(best===0){node=el(tag,'',tokens[i]);body.append(node);best=1;}
    }
    var str=tokens.slice(i,i+best).join('');node.textContent=str;parts.push({tag:tag,text:str});offset+=str.length;i+=best;
    if(i<tokens.length)flush();
   }
   // Paragraph boundary is implicit in separate DOM nodes.
  });
  flush();fitted=pages;
  if(wasCover||!keepPosition)page=0;
  else{page=1;for(var k=0;k<fitted.length;k++){if(fitted[k].offset<=anchor)page=k+1;else break;}}
  render(false);
 }
 function render(animate){
  if(active<0)return;page=Math.min(Math.max(0,page),total()-1);if(!mobile.matches)page-=page%2;
  leaf(controls.left,page);leaf(controls.right,page+1);
  controls.status.textContent=book?'Page '+(page+1)+(step()===2&&page+1<total()?'–'+(page+2):'')+' of '+total():'Loading…';
  controls.prev.disabled=page===0;controls.next.disabled=!book||page+step()>=total();
 }
 function cancelFlip(){clearTimeout(flipTimer);busy=false;controls.spread.classList.remove('gl-flip-forward','gl-flip-back');}
 async function open(i,b){
  var seq=++request;cancelFlip();active=i;lastCase=b;page=0;book=null;fitted=[];reader.classList.remove('gl-compact');
  var item=items[i];controls.title.textContent=item.title;controls.date.textContent=item.date;controls.num.textContent=String(i+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');controls.link.href=item.url;
  render(false);if(!reader.open)reader.showModal();controls.close.focus();
  try{
   if(!books){var r=await fetch('articles/library-books.json');if(!r.ok)throw Error('unavailable');books=await r.json();}
   if(seq!==request||!reader.open)return;book=books.find(function(x){return x.url===item.url;});if(!book)throw Error('unavailable');
   paginate(false);
   if(doc.fonts&&doc.fonts.ready)doc.fonts.ready.then(function(){if(seq===request&&reader.open)queueLayout();});
  }catch(e){if(seq!==request||!reader.open)return;controls.right.replaceChildren(el('p','','Original text is unavailable. Use the source link below.'));controls.left.replaceChildren(el('h3','',item.title),el('p','','Original article text could not load.'));controls.status.textContent='Read original article';}
 }
 function navigate(d){
  if(!book||busy||(d>0&&controls.next.disabled)||(d<0&&controls.prev.disabled))return;
  if(!canAnimate()){page+=d*step();render(false);return;}
  busy=true;var cls=d>0?'gl-flip-forward':'gl-flip-back';controls.spread.classList.add(cls);
  flipTimer=setTimeout(function(){page+=d*step();render(false);flipTimer=setTimeout(cancelFlip,180);},180);
 }
 function queueLayout(){if(!reader.open||!book)return;cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(function(){cancelFlip();paginate(true);});}
 controls.prev.addEventListener('click',function(){navigate(-1);});controls.next.addEventListener('click',function(){navigate(1);});controls.close.addEventListener('click',function(){reader.close();});
 reader.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'&&!controls.next.disabled){e.preventDefault();navigate(1);}if(e.key==='ArrowLeft'&&!controls.prev.disabled){e.preventDefault();navigate(-1);}});
 reader.addEventListener('click',function(e){if(e.target===reader)reader.close();});
 reader.addEventListener('close',function(){request++;cancelFlip();cancelAnimationFrame(layoutFrame);if(lastCase)lastCase.focus({preventScroll:true});});
 var touchStart=null;
 controls.spread.addEventListener('touchstart',function(e){if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
 controls.spread.addEventListener('touchend',function(e){if(!touchStart)return;var t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)navigate(dx<0?1:-1);},{passive:true});
 controls.spread.addEventListener('touchcancel',function(){touchStart=null;},{passive:true});
 window.addEventListener('resize',queueLayout,{passive:true});mobile.addEventListener('change',queueLayout);
 if(window.ResizeObserver){var observer=new ResizeObserver(queueLayout);observer.observe(controls.spread);}
 source.classList.add('ab-hidden');rack.classList.add('dvd-ready');
})();

/* Credential wall: real same-origin certificate previews, no carousel or cabinet. */
(function initCredentialWall(){
 var wall=$('#certificateWardrobe'),viewer=$('#certificateViewer');if(!wall||!viewer)return;
 var certificates=[
 {title:'Google Analytics Certification',short:'Google Analytics',issuer:'Google',date:'Sep 2026',path:'certificates/google-analytics.pdf',type:'pdf'},
 {title:'Google Ads Measurement',short:'Ads Measurement',issuer:'Google',date:'Sep 2026',path:'certificates/google-ads.pdf',type:'pdf'},
 {title:'Getting Started with Artificial Intelligence',short:'Getting Started with AI',issuer:'IBM SkillsBuild',date:'Sep 2026',path:'certificates/ibm-ai.pdf',type:'pdf'},
 {title:'Cloud Computing Fundamentals',short:'Cloud Computing',issuer:'IBM SkillsBuild',date:'Aug 2026',path:'certificates/ibm-cloud.pdf',type:'pdf'},
 {title:'Generative AI Essentials: Using LLMs with Data',short:'Generative AI Essentials',issuer:'IBM SkillsBuild',date:'Sep 2026',path:'certificates/generative-ai.pdf',type:'pdf'},
 {title:'Data Science Essentials with Python',short:'Data Science & Python',issuer:'Cisco Networking Academy',date:'Sep 2026',path:'certificates/cisco-data-science.pdf',type:'pdf'},
 {title:'Data Visualization',short:'Data Visualization',issuer:'Kaggle',date:'2026',path:'certificates/kaggle-visualization.png',type:'image'},
 {title:'Python',short:'Python',issuer:'Kaggle',date:'Feb 2026',path:'certificates/kaggle-python.pdf',type:'pdf'},
 {title:'AI Tools and ChatGPT Workshop',short:'AI Tools & ChatGPT',issuer:'be10X',date:'Jan 2026',path:'certificates/be10x-ai.pdf',type:'pdf'},
 {title:'Generative AI Essentials Badge',short:'Generative AI Badge',issuer:'IBM SkillsBuild',date:'2026',path:'certificates/ibm-genai-badge.pdf',type:'pdf'}
];
 var title=$('#cwViewerTitle'),issuer=$('#cwViewerIssuer'),preview=$('#cwViewerPreview'),original=$('#cwOriginal'),count=$('#cwViewerCount');
 var prev=$('#cwPrevious'),next=$('#cwNext'),close=$('#cwClose'),index=0,last=null,token=0;
 var frames=all('.credential-frame',wall);
 function show(i){index=(i+certificates.length)%certificates.length;var c=certificates[index],current=++token;
  title.textContent=c.title;issuer.textContent=c.issuer+' · '+c.date;count.textContent=numbered(index+1,certificates.length);original.href=c.path;original.setAttribute('aria-label','Open original '+c.title);
  var image=doc.createElement('img');image.className='cw-certificate-full';image.alt=c.title+' — original certificate';image.decoding='async';image.src='certificates/previews/'+c.path.split('/').pop().replace(/\.(pdf|png)$/i,'.webp');
  image.onerror=function(){if(current!==token||!viewer.open)return;var a=doc.createElement('a');a.href=c.path;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open original certificate';preview.replaceChildren(a);};
  preview.replaceChildren(image);if(!viewer.open){viewer.showModal();close.focus();}
 }
 frames.forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();last=a;show(Number(a.dataset.certIndex));});});
 prev.addEventListener('click',function(){show(index-1);});next.addEventListener('click',function(){show(index+1);});close.addEventListener('click',function(){viewer.close();});
 viewer.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'){e.preventDefault();show(index+1);}if(e.key==='ArrowLeft'){e.preventDefault();show(index-1);}});
 viewer.addEventListener('click',function(e){if(e.target===viewer)viewer.close();});
 viewer.addEventListener('close',function(){token++;if(last)last.focus({preventScroll:true});});
})();
})();