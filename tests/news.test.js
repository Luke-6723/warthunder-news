const assert = require('node:assert');
const test = require('node:test');
const { findNewPosts, parsePosts } = require('../src/news');

const PAGE_URL = 'https://warthunder.com/en/news/?tags=Event';

const ITEM = `
  <div class="showcase__item widget">
    <a class="widget__link" href="/en/news/1-event-en"></a>
    <div class="widget__poster"><img data-src="//static.example/a.jpg" alt=""></div>
    <div class="widget__title">
      Tanks &amp; planes
    </div>
    <div class="widget__comment">Two
      lines</div>
    <li class="widget-meta__item widget-meta__item--right"> 16 December 2026 </li>
  </div>`;

function postsFrom(...links) {
  return links.map((link) => ({ link }));
}

test('parses a post with absolute urls and clean text', () => {
  assert.deepStrictEqual(parsePosts(ITEM, PAGE_URL), [{
    link: 'https://warthunder.com/en/news/1-event-en',
    banner: 'https://static.example/a.jpg',
    title: 'Tanks & planes',
    description: 'Two lines',
    date: '16 December 2026'
  }]);
});

test('fails loudly when the page has no posts', () => {
  assert.throws(() => parsePosts('<html></html>', PAGE_URL), /No posts found/);
});

test('fails loudly when a post loses a field', () => {
  assert.throws(() => parsePosts(ITEM.replace('widget__title', 'renamed'), PAGE_URL), /layout changed/);
});

test('finds new posts below a pinned one, oldest first', () => {
  const posts = postsFrom('pinned', 'newest', 'newer', 'old');
  const seenLinks = new Set(['pinned', 'old']);

  assert.deepStrictEqual(findNewPosts(posts, seenLinks), postsFrom('newer', 'newest'));
});
