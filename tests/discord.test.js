const assert = require('node:assert');
const test = require('node:test');
const { buildMessage } = require('../src/discord');

const POST = {
  link: 'https://warthunder.com/en/news/1',
  banner: 'https://static.example/a.jpg',
  title: 'Spectre 35',
  description: 'New jets',
  date: '16 December 2026'
};

function cardFor(source, title) {
  return buildMessage(source, { ...POST, title }).components[0];
}

test('messages use components v2 and cannot ping anyone', () => {
  const message = buildMessage('events', POST);

  assert.strictEqual(message.flags, 32768);
  assert.deepStrictEqual(message.allowed_mentions, { parse: [] });
});

test('major updates get a banner and numbered updates get a small card', () => {
  assert.strictEqual(cardFor('changelogs', 'War Thunder "Spectre 35" - Changelog').components[0].type, 12);
  assert.strictEqual(cardFor('changelogs', 'Update 2.63.0.32').components[0].type, 9);
  assert.strictEqual(cardFor('changelogs', 'Console Update 2.61.0.69').components[0].type, 9);
});

test('dev blogs that mention an update keep the large card', () => {
  assert.strictEqual(cardFor('devblogs', 'Coming in Update 2.65').components[0].type, 12);
});
