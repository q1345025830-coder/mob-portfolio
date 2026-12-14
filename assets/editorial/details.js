(async () => {
  if(new URLSearchParams(location.search).get('lang')==='en') return;
  const main = document.querySelector('main');
  if (!main || (!location.pathname.endsWith('/review/index.html') && !main.querySelector('h1'))) return;
  if (location.pathname.endsWith('/review/index.html') && !location.hash.startsWith('#case/')) {
    await new Promise(resolve => {
      function onCase() {
        if (!location.hash.startsWith('#case/')) return;
        removeEventListener('hashchange', onCase);
        resolve();
      }
      addEventListener('hashchange', onCase);
    });
  }
  let manifest;
  try {
    const response = await fetch('/mob-portfolio/assets/editorial/details.json');
    if (!response.ok) return;
    manifest = await response.json();
  } catch {
    return;
  }
  const make = (tag, cls, value) => {
    const n=document.createElement(tag);
    if(cls) n.className=cls;
    if(value) n.textContent=value;
    return n;
  };
  const imageKey = url => {
    if(!url) return '';
    return decodeURIComponent(new URL(url, location.href).pathname.split('/').at(-1)).replace(/\.(?:jpe?g|webp|png)$/i,'').replace(/-\d{3,4}$/,'');
  };
  let viewer;
  let lastFocus;
  function openOriginal(images,index,focus) {
    lastFocus=focus;
    if(!viewer){
      viewer=make('dialog','mob-narrative-viewer');
      viewer.setAttribute('aria-label','项目图片查看器');
      document.body.append(viewer);
      viewer.addEventListener('close',()=>lastFocus?.focus({preventScroll:true}));
    }
    function display(){
      const img=images[index];
      const strip=make('div','mob-narrative-viewer-controls');
      const previous=make('button','','上一张');
      const next=make('button','','下一张');
      const close=make('button','','关闭');
      const count=make('span','',`${index+1} / ${images.length}`);
      previous.onclick=()=>step(-1);
      next.onclick=()=>step(1);
      close.onclick=()=>viewer.close();
      strip.append(previous,count,next,close);
      const photo=make('img');
      photo.src=img.href;
      photo.alt=img.cap;
      viewer.replaceChildren(strip,photo);
    }
    function step(offset){index=(index+offset+images.length)%images.length;display();}
    viewer.onkeydown=event=>{
      if(event.key==='ArrowLeft')step(-1);
      if(event.key==='ArrowRight')step(1);
    };
    display();
    if(!viewer.open)viewer.showModal();
  }

  function referenceFigure(ref) {
    const figure=make('figure','mob-photography');
    figure.setAttribute('aria-label','视觉参考');
    const image=make('img');
    image.src=ref.src;
    image.alt=ref.alt;
    image.width=ref.width;
    image.height=ref.height;
    image.loading='lazy';
    image.decoding='async';
    const caption=make('figcaption','');
    const credits=make('div','mob-photography-credit');
    const source=make('a','','照片出处');
    const permission=make('a','',ref.license);
    source.href=ref.source;
    permission.href=ref.licenseUrl;
    credits.append(document.createTextNode(ref.credit+' · '),source,document.createTextNode(' · '),permission);
    caption.append(make('h4','','视觉参考｜'+ref.title),credits);
    figure.append(image,caption);
    if(ref.pair) caption.querySelector('h4').after(make('p','mob-reference-pair',ref.pair));
    return figure;
  }

  function refresh() {
    const route=location.pathname+location.hash;
    const project=manifest[route]||manifest[location.pathname];
    if(!project||!main.querySelector('h1')||main.querySelector('[data-mob-narrative]')) return;
    if(project.hailarReference) {
      const ice=main.querySelector('.hailar-feature');
      if(!ice||main.querySelector('[data-ice-visual-reference]'))return;
      const ref=referenceFigure(project.hailarReference);
      ref.dataset.iceVisualReference='true';
      ice.after(ref);
      return;
    }
    const article=main.querySelector('article');
    const existing=main.querySelector('#gallery, .case-archive');
    const hero=article?.querySelector('.edit-story .opening, .edit-story .hero, .case-screen, .case-hero, figure') || main.querySelector('.opening-view');
    if(!hero) return;
    const host=existing?.parentElement || (article?.querySelector('.case-paper') || article || main);
    const currentArchive=existing?.querySelectorAll('img').length;
    const cover=hero.querySelector('img');
    if(cover) {
      const width = {'booth-collection':1280,'mclaren-60':1280,'volvo-service-skills':568,'em90-tasting':1280,'neta-europe':1050,'realistic-scenes':1280};
      const cap = width[document.documentElement.dataset.mobProject];
      if(cap) cover.closest('.case-hero')?.style.setProperty('--cover-size', cap+'px');
      const restoreCover=()=>{
        if(cover.dataset.mobCoverRestored)return;
        cover.dataset.mobCoverRestored='true';
        cover.removeAttribute('srcset');
        cover.parentElement.querySelectorAll('source').forEach(source=>source.remove());
        cover.src=project.hero.src;
      };
      cover.addEventListener('error',restoreCover,{once:true});
      if(cover.complete&&!cover.naturalWidth) restoreCover();
    }
    const observed=new Map();
    for(const img of main.querySelectorAll('img')){
      const link=img.closest('a[href],button');
      if(!link)continue;
      for(const key of [imageKey(img.getAttribute('src')),imageKey(link.getAttribute('href'))]){
        if(key&&(!observed.has(key)||existing?.contains(link))) observed.set(key,link);
      }
    }
    const ownGallery = project.archive.slice();
    for(const part of project.chapters) for(const image of part.pictures) {
      if(!ownGallery.some(original=>original.key===image.key)) ownGallery.push(image);
    }
    function picture(item, archive=false){
      const original=observed.get(item.key);
      const frame=make('figure','mob-narrative-image');
      const link=make('a','');
      link.href=item.href;
      link.setAttribute('aria-label','放大：'+item.cap);
      link.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        const hasNative=original && (original.matches('button.zoom-trigger,a.gallery-item,a.media-link,[data-viewer],[data-lightbox]') || existing?.contains(original));
        if(hasNative) {
          const nativeDialog=document.querySelector('dialog:not(.mob-narrative-viewer)');
          nativeDialog?.addEventListener('close',()=>link.focus({preventScroll:true}),{once:true});
          original.click();
        } else {
          const index=ownGallery.findIndex(image=>image.key===item.key);
          openOriginal(ownGallery,Math.max(0,index),link);
        }
      });
      const img=make('img');
      if(!archive) img.addEventListener('load',()=>{
        const max = img.naturalWidth;
        frame.style.setProperty('--work-size','min('+max+'px,'+(95*max/img.naturalHeight).toFixed(2)+'svh)');
        const group=frame.closest('.mob-narrative-chapter');
        if(!group || group.classList.contains('mob-narrative-paired') || frame.previousElementSibling) return;
        if(img.naturalHeight >= img.naturalWidth) group.classList.add('mob-tall');
        else if(max < 850) group.classList.add('mob-compact');
      },{once:true});
      img.src=item.src;
      img.alt=item.cap;
      img.loading='lazy';
      img.decoding='async';
      link.append(img);
      const originalCaption=item.cap.replace(/^.*?(?:三维渲染|效果图)\s*[—·]\s*/,'');
      frame.append(link,make('figcaption','',originalCaption));
      if(archive) frame.classList.add('mob-archive-item');
      return frame;
    }
    const section=make('section','mob-narrative');
    section.dataset.mobNarrative=project.number;
    section.setAttribute('aria-label','设计说明');
    const intro=make('div','mob-narrative-intro');
    intro.append(make('h2','','设计说明'));
    section.append(intro);
    for(const chapter of project.chapters){
      const block=make('section','mob-narrative-chapter mob-narrative-'+chapter.layout);
      const head=make('header','mob-narrative-heading');
      head.append(make('h3','',chapter.title));
      if(chapter.copy) head.append(make('p','',chapter.copy));
      const images=make('div','mob-narrative-images');
      chapter.pictures.forEach(item=>images.append(picture(item)));
      block.append(head,images);
      const ref=chapter.reference;
      if(ref){
        block.append(referenceFigure(ref));
      }
      section.append(block);
    }

    if(existing){
      existing.before(section);
      if(currentArchive) existing.dataset.mobNarrativeArchive=currentArchive;
    }else{
      const archive=make('section','mob-narrative-archive');
      archive.id='gallery';
      archive.dataset.mobNarrativeArchive=ownGallery.length;
      archive.append(make('h2','','完整图集'),make('p','',ownGallery.length+' 张作品'));
      const grid=make('div','mob-narrative-archive-grid');
      ownGallery.forEach(item=>grid.append(picture(item,true)));
      archive.append(grid);
      const end=host.querySelector(':scope > .project-details, :scope > .detail-end');
      if(end) end.before(section,archive); else host.append(section,archive);
    }
    // Keep existing gallery and media controls, and retire the superseded copy in each template.
    for(const lead of main.querySelectorAll('.lead-section, .case-entry-intro, .case-heading > .summary')){
      if(!lead.contains(section)&&!lead.contains(hero)&&!lead.contains(existing)) lead.hidden=true;
    }
    for(const heading of main.querySelectorAll('.design-section > .design-label')){
      if(!heading.closest('.mob-narrative')) heading.hidden=true;
    }
    for(const heading of main.querySelectorAll('h2')){
      if(heading.textContent.trim()==='设计灵感'&&heading.parentElement.querySelector('.case-lead')){
        heading.hidden=true;
        heading.parentElement.querySelector('.case-lead').hidden=true;
      }
    }
    // Keep originals in the document so their existing viewer events and navigation still work.
    if(hero.closest('.edit-story')){
      for(const item of main.querySelectorAll('.edit-story .inspiration, .edit-story .design-details')) item.classList.add('mob-old-story');
    }
    for(const item of main.querySelectorAll('.editorial-story, .chapter, .story-section, .story, .design-details, .image-section, .case-paper > section, .case-paper > .case-explainer')){
      if (!item.closest('.mob-narrative') && !item.contains(section) && !item.contains(hero) && item!==existing && !existing?.contains(item) && !item.contains(existing)) item.classList.add('mob-old-story');
    }
    document.documentElement.dataset.mobEditorial=project.number;
  }
  new MutationObserver(refresh).observe(main,{childList:true,subtree:true});
  addEventListener('hashchange',()=>requestAnimationFrame(refresh));
  refresh();
})();
