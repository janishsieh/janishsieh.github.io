(() => {
  'use strict';
  const section = document.getElementById('signals');
  const status = document.getElementById('signals-status');
  const endpoint = section?.dataset.newsEndpoint;
  if (!endpoint || !status) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const dateLabel = value => new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date(value));
  function normalize(item) {
    if (!item || typeof item !== 'object') throw new Error('Invalid item');
    const title = text(item.title, 160);
    const summary = text(item.summary, 800);
    const url = new URL(item.sourceUrl);
    if (!title || !summary || !['https:', 'http:'].includes(url.protocol) ||
        url.username || url.password || typeof item.publishedAt !== 'string' ||
        !Number.isFinite(Date.parse(item.publishedAt))) throw new Error('Invalid item');
    return { title, summary, sourceUrl: url.href, publishedAt: item.publishedAt,
      topic: text(item.topic, 60) || 'SEARCH SIGNALS', action: text(item.action, 400) };
  }
  async function load() {
    try {
      const api = new URL(endpoint, location.href);
      if (api.origin !== location.origin || !['http:', 'https:'].includes(api.protocol)) {
        throw new Error('Same-origin endpoint required');
      }
      status.textContent = '正在讀取最新新聞…';
      const response = await fetch(api, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('News unavailable');
      const data = await response.json();
      if (!Array.isArray(data.items) || data.items.length > 3) throw new Error('Invalid response');
      const items = data.items.map(normalize);
      if (new Set(items.map(item => item.sourceUrl)).size !== items.length) throw new Error('Duplicate news');
      if (!items.length) {
        status.textContent = '目前沒有已核准公開的新聞，先提供官方資源選讀。';
        return;
      }
      const cards = [...section.querySelectorAll('.signal-grid > article')];
      const prepared = items.map(item => {
        const fragment = document.createDocumentFragment();
        const add = (tag, content, className) => {
          const el = document.createElement(tag);
          el.textContent = content;
          if (className) el.className = className;
          fragment.append(el);
          return el;
        };
        add('span', item.topic, 'tag');
        add('p', '發布日期：' + dateLabel(item.publishedAt), 'note');
        add('h3', item.title);
        add('p', item.summary);
        if (item.action) add('p', '實務建議：' + item.action);
        const link = add('a', '閱讀原文 ↗');
        link.href = item.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return fragment;
      });
      cards.forEach((card, i) => {
        card.hidden = i >= prepared.length;
        if (prepared[i]) card.replaceChildren(prepared[i]);
      });
      status.textContent = `最新 ${items.length} 則新聞｜AI 協助整理，內容以原始來源為準。`;
    } catch {
      status.textContent = '新聞暫時無法更新，目前顯示官方資源選讀。';
    } finally {
      clearTimeout(timeout);
    }
  }
  load();
})();
