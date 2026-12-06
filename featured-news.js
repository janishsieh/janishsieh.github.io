(() => {
  'use strict';
  const list = document.getElementById('fn-list');
  const status = document.getElementById('featured-status');
  if (!list || !status) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  async function load() {
    try {
      const response = await fetch(list.dataset.newsSource, {
        signal: controller.signal, headers: {Accept: 'application/json'}
      });
      if (!response.ok) throw new Error('unavailable');
      const items = await response.json();
      if (!Array.isArray(items)) throw new Error('format');
      const fragment = document.createDocumentFragment();
      items.slice(0, 3).forEach(n => {
        const url = new URL(n.url);
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
            typeof n.title !== 'string' || !n.title.trim()) throw new Error('invalid news');
        const card = document.createElement('article');
        card.className = 'fn-card';
        const meta = document.createElement('div');
        meta.className = 'fn-meta';
        const topic = document.createElement('span');
        topic.className = 'fn-tag';
        topic.textContent = String(n.topic ?? 'SEARCH SIGNALS');
        [n.source, n.publishedAt].forEach(value => {
          const span = document.createElement('span');
          span.textContent = String(value ?? '');
          meta.append(span);
        });
        const heading = document.createElement('h3');
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        heading.textContent = n.title;
        link.className = 'fn-link';
        link.textContent = '閱讀原文 ↗';
        const summary = document.createElement('p');
        summary.textContent = String(n.summaryZh ?? '');
        const action = document.createElement('div');
        action.className = 'fn-action';
        const actionLabel = document.createElement('strong');
        actionLabel.textContent = '行動建議 Action';
        const actionText = document.createElement('p');
        actionText.textContent = typeof n.action === 'string' && n.action.trim()
          ? n.action.trim() : '尚未提供行動建議。';
        action.append(actionLabel, actionText);
        card.append(topic, meta, heading, summary, action, link);
        fragment.append(card);
      });
      list.replaceChildren(fragment);
      status.textContent = items.length ? '精選新聞｜AI 協助整理，內容以原始來源為準。' : '目前沒有精選新聞。';
    } catch {
      status.textContent = '新聞載入失敗，請稍後再試。';
    } finally {
      clearTimeout(timeout);
      list.setAttribute('aria-busy', 'false');
    }
  }
  load();
})();
