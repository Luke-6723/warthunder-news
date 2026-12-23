const { readFile, writeFile } = require('fs/promises');
const { SOURCES, fetchPosts, findNewPosts } = require('./src/news');
const { buildMessage, sendMessage } = require('./src/discord');
require('dotenv').config();

const NEWS_FILE = './warthunder.json';
const SEEN_FILE = './seen.json';
const STORED_POSTS = 3;

const isDryRun = process.argv.includes('--dry-run');

function log(message) {
  process.stdout.write(`${new Date().toISOString()} ${message}\n`);
}

async function loadSeenLinks() {
  try {
    return new Set(JSON.parse(await readFile(SEEN_FILE, 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function saveSeenLinks(seenLinks) {
  return writeFile(SEEN_FILE, JSON.stringify([...seenLinks], null, 2));
}

function saveNews(postsBySource) {
  const news = {};

  for (const [source, posts] of Object.entries(postsBySource)) {
    const stored = posts.slice(0, STORED_POSTS).map(({ date, ...post }) => post);
    news[source] = { ...stored };
  }

  return writeFile(NEWS_FILE, JSON.stringify(news, null, 2));
}

async function announce(source, post, webhookURL) {
  const message = buildMessage(source, post);

  if (isDryRun) {
    log(`Would post: ${post.title}\n${JSON.stringify(message, null, 2)}`);
    return;
  }

  await sendMessage(webhookURL, message);
  log(`Posted: ${post.title}`);
}

async function main() {
  const webhookURL = process.env.WEBHOOK_URL;
  if (!webhookURL && !isDryRun) throw new Error('Missing WEBHOOK_URL');

  const postsBySource = {};
  for (const source of Object.keys(SOURCES)) {
    postsBySource[source] = await fetchPosts(source);
  }

  if (!isDryRun) await saveNews(postsBySource);

  const allLinks = Object.values(postsBySource).flat().map((post) => post.link);
  const seenLinks = await loadSeenLinks();

  // Without a seen file everything looks new, so record it instead of posting it all.
  if (!seenLinks) {
    if (!isDryRun) await saveSeenLinks(new Set(allLinks));
    log(`No ${SEEN_FILE}: treating ${allLinks.length} current posts as already seen`);
    return;
  }

  for (const [source, posts] of Object.entries(postsBySource)) {
    for (const post of findNewPosts(posts, seenLinks)) {
      await announce(source, post, webhookURL);
      seenLinks.add(post.link);
      if (!isDryRun) await saveSeenLinks(seenLinks);
    }
  }

  if (!isDryRun) await saveSeenLinks(new Set([...seenLinks, ...allLinks]));
  log('Check complete');
}

main().catch((error) => {
  process.stderr.write(`${new Date().toISOString()} ${error.stack}\n`);
  process.exitCode = 1;
});
