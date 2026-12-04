(() => {
  const projectId = 'hailar-ice-drive';
  const english = new URLSearchParams(location.search).get('lang') === 'en';
  const lang = english ? 'en' : 'zh';
  const copy = (zh, en) => english ? en : zh;
  const project = window.portfolioProjects.find(item => item.id === projectId);
  const highlights = [
    [2, copy('冰体灯光', 'Lighting through ice'), copy('蓝红灯光穿过叠置冰块，高亮边缘在雪地中勾出立方体。', 'Blue and red light pass through stacked ice blocks, tracing the edge of a cube in the snow.')],
    [1, copy('镜面展车', 'Mirrored vehicle display'), copy('竖立的镜面板反射雪地、树线和车身，让展车与周围景色叠在一起。', 'Upright mirrors reflect the snowfield, tree line and vehicle, layering the display with the landscape.')],
    [6, copy('暖棚折面', 'Facets of the warming pavilion'), copy('三角折面从顶棚延伸到侧壁，暖光与斜线把视线引向屏幕。', 'Triangular facets continue from ceiling to wall. Warm light and diagonal lines draw the eye toward the screen.')]
  ];
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  function compose(main) {
    const head = main.querySelector('.detail-head');
    const story = main.querySelector('.case-story');
    const hero = story?.querySelector('.opening-view');
    const views = new Map([...story.querySelectorAll('figure[data-image]')].map(figure => [Number(figure.dataset.image), figure]));
    if (!head || !hero || highlights.some(([index]) => !views.has(index))) return;

    const back = head.querySelector('.back');
    head.className = 'hailar-intro';
    const meta = node('p', 'hailar-meta', copy('CADILLAC　/　试驾活动', 'CADILLAC  /  TEST DRIVE EVENT'));
    const title = node('h1', '', english ? project.titleEn : project.title);
    const summary = node('p', 'hailar-summary', copy('从雪地的冰体与镜面，到暖棚里的折面顶棚。', 'From ice and mirrors in the snow to the faceted ceiling of the warming pavilion.'));
    head.replaceChildren(meta, title, summary);

    // Preserve the existing hero and original image buttons so the site viewer binds normally.
    const selected = node('section', 'hailar-highlights');
    selected.setAttribute('aria-labelledby', 'hailar-highlights');
    const heading = node('h2', '', copy('设计亮点', 'Design highlights'));
    heading.id = 'hailar-highlights';
    selected.append(heading);
    for (const [index, name, description] of highlights) {
      const figure = views.get(index);
      const caption = figure.querySelector('figcaption');
      figure.classList.add('hailar-feature');
      if (index === 6) figure.classList.add('hailar-feature--warm');
      caption.replaceChildren(node('h3', '', name), node('p', '', description));
      selected.append(figure);
    }
    hero.querySelector('figcaption').classList.add('hailar-visually-hidden');
    story.replaceChildren(hero, head, selected);

    const archive = node('section', 'case-archive hailar-archive');
    archive.setAttribute('aria-labelledby', 'hailar-archive-title');
    const archiveHead = node('div', 'archive-heading');
    const archiveTitle = node('h2', '', copy('完整图集', 'Full gallery'));
    archiveTitle.id = 'hailar-archive-title';
    archiveHead.append(archiveTitle, node('span', '', copy(`${project.images.length} 张作品`, `${project.images.length} images`)));
    const grid = node('div', 'archive-grid');
    for (const [index, entry] of project.images.entries()) {
      const button = node('button', 'archive-item zoom-trigger');
      button.type = 'button';
      button.dataset.index = index;
      button.setAttribute('aria-label', copy('放大：', 'Enlarge: ') + entry.caption[lang]);
      const frame = node('span', 'archive-image');
      const img = node('img', '');
      img.src = entry.src.replace('-1600.jpg', '-768.jpg');
      img.width = entry.width;
      img.height = entry.height;
      img.alt = entry.alt[lang];
      img.loading = 'lazy';
      img.decoding = 'async';
      frame.append(img);
      const caption = node('span', 'archive-caption');
      const arrow = node('span', '', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      caption.append(node('span', '', String(index + 1).padStart(2, '0')), node('span', '', entry.caption[lang]), arrow);
      button.append(frame, caption);
      grid.append(button);
    }
    archive.append(archiveHead, grid);
    story.after(archive);
    back.classList.add('hailar-back');
    archiveHead.append(back);
  }

  if (english) {
    const original = window.renderProject;
    window.renderProject = options => {
      const markup = original(options);
      if (options.project.id !== projectId) return markup;
      const template = document.createElement('template');
      template.innerHTML = markup;
      compose(template.content);
      return template.innerHTML;
    };
  } else {
    compose(document.querySelector('#main'));
  }
})();
