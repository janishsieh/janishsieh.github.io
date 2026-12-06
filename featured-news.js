(() => {
  'use strict';
  const list = document.getElementById('fn-list');
  if (!list) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  async function load() {
    try {
      const response = await fetch('https://script.google.com/macros/s/AKfycbziFl6qhESmgs-fKy7QfS_8PkV33O_yEluGLHBX500n4AE2v41oQkRmstJiBKucAz6WaQ/exec', {
        signal: controller.signal, headers: {Accept: 'application/json'}
      });
      if (!response.ok) throw new Error('unavailable');
      const items = await response.json();
      if (!Array.isArray(items) || items.length > 3) throw new Error('format');
      const fragment = document.createDocumentFragment();
      items.forEach(n => {
        const url = new URL(n.url);
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
            typeof n.title !== 'string' || !n.title.trim()) throw new Error('invalid news');
        const card = document.createElement('article');
        card.className = 'fn-card';
        const meta = document.createElement('div');
        meta.className = 'fn-meta';
        [n.topic, n.source, n.publishedAt].forEach((value, i) => {
          const span = document.createElement('span');
          if (i === 0) span.className = 'fn-tag';
          span.textContent = String(value ?? '');
          meta.append(span);
        });
        const heading = document.createElement('h3');
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = n.title;
        heading.append(link);
        const summary = document.createElement('p');
        summary.textContent = String(n.summaryZh ?? '');
        card.append(meta, heading, summary);
        fragment.append(card);
      });
      if (items.length) list.replaceChildren(fragment);
      else list.textContent = '目前沒有精選新聞。';
    } catch {
      list.textContent = '新聞載入失敗，請稍後再試。';
    } finally {
      clearTimeout(timeout);
      list.setAttribute('aria-busy', 'false');
    }
  }
  load();
})();
