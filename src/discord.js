const { SOURCES } = require('./news');

const IS_COMPONENTS_V2 = 1 << 15;
const LINK_BUTTON = 5;
const REQUEST_TIMEOUT_MS = 30_000;

const COMPONENT = {
  actionRow: 1,
  button: 2,
  section: 9,
  text: 10,
  thumbnail: 11,
  mediaGallery: 12,
  separator: 14,
  container: 17
};

const STYLES = {
  devblogs: { label: 'Dev blog', color: 0x3b82f6, readLabel: 'Read dev blog', allLabel: 'All dev blogs' },
  events: { label: 'Event', color: 0xf5a623, readLabel: 'View event', allLabel: 'All events' },
  changelogs: { label: 'Major update', color: 0xe10000, readLabel: 'Read changelog', allLabel: 'All changelogs' }
};

const MINOR_UPDATE_COLOR = 0x80848e;

function text(content) {
  return { type: COMPONENT.text, content };
}

function linkButtons(...buttons) {
  return {
    type: COMPONENT.actionRow,
    components: buttons.map(([label, url]) => ({ type: COMPONENT.button, style: LINK_BUTTON, label, url }))
  };
}

function isMinorUpdate(source, post) {
  return source === 'changelogs' && /\bUpdate \d/.test(post.title);
}

function buildMinorCard(post) {
  return {
    type: COMPONENT.container,
    accent_color: MINOR_UPDATE_COLOR,
    components: [
      {
        type: COMPONENT.section,
        components: [text(`-# Minor update\n### ${post.title}\n${post.description}`)],
        accessory: { type: COMPONENT.thumbnail, media: { url: post.banner } }
      },
      text(`-# ${post.date}`),
      linkButtons(['Read changelog', post.link])
    ]
  };
}

function buildLargeCard(source, post) {
  const { label, color, readLabel, allLabel } = STYLES[source];

  return {
    type: COMPONENT.container,
    accent_color: color,
    components: [
      { type: COMPONENT.mediaGallery, items: [{ media: { url: post.banner } }] },
      text(`-# ${label}\n## ${post.title}\n${post.description}`),
      { type: COMPONENT.separator },
      text(`-# ${post.date}`),
      linkButtons([readLabel, post.link], [allLabel, SOURCES[source]])
    ]
  };
}

function buildCard(source, post) {
  if (isMinorUpdate(source, post)) return buildMinorCard(post);

  return buildLargeCard(source, post);
}

function buildMessage(source, post) {
  return {
    flags: IS_COMPONENTS_V2,
    allowed_mentions: { parse: [] },
    components: [buildCard(source, post)]
  };
}

async function sendMessage(webhookURL, message) {
  const url = new URL(webhookURL);
  url.searchParams.set('with_components', 'true');
  url.searchParams.set('wait', 'true');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`Discord returned HTTP ${response.status}: ${await response.text()}`);
}

module.exports = { buildMessage, sendMessage };
