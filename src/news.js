const { parse } = require('node-html-parser');

const SOURCES = {
  devblogs: 'https://warthunder.com/en/news/?tags=Development',
  events: 'https://warthunder.com/en/news/?tags=Event',
  changelogs: 'https://warthunder.com/en/game/changelog/'
};

const REQUEST_TIMEOUT_MS = 30_000;
const POSTS_TO_CHECK = 6;

function readText(item, selector) {
  const element = item.querySelector(selector);
  if (!element) throw new Error(`News page layout changed: ${selector} not found`);

  return element.text.replace(/\s+/g, ' ').trim();
}

function readUrl(item, selector, attribute, pageUrl) {
  const value = item.querySelector(selector)?.getAttribute(attribute);
  if (!value) throw new Error(`News page layout changed: ${selector} has no ${attribute}`);

  return new URL(value, pageUrl).href;
}

function parsePosts(html, pageUrl) {
  const items = parse(html).querySelectorAll('.showcase__item');
  if (items.length === 0) throw new Error(`No posts found on ${pageUrl}`);

  return items.map((item) => ({
    link: readUrl(item, '.widget__link', 'href', pageUrl),
    banner: readUrl(item, '.widget__poster img', 'data-src', pageUrl),
    title: readText(item, '.widget__title'),
    description: readText(item, '.widget__comment'),
    date: readText(item, '.widget-meta__item--right')
  }));
}

async function fetchPosts(source) {
  const url = SOURCES[source];
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);

  return parsePosts(await response.text(), url);
}

// The site pins posts above newer ones, so check several, and return the oldest first.
function findNewPosts(posts, seenLinks) {
  return posts
    .slice(0, POSTS_TO_CHECK)
    .filter((post) => !seenLinks.has(post.link))
    .reverse();
}

module.exports = { SOURCES, fetchPosts, findNewPosts, parsePosts };
