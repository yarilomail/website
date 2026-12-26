import { test } from 'node:test'
import assert from 'node:assert/strict'
import { linkRel, EXTERNAL_REL, OWN_REL } from './links.mts'

test('a link out of the domain is closed to indexing', () => {
  for (const href of [
    'https://github.com/yarilomail/yarilo',
    'http://example.org/',
    '//example.org/x',
    'mailto:security@yarilomail.org',
    'https://yarilomail.org.example.com/',
    'https://notyarilomail.org/',
  ]) assert.equal(linkRel(href), EXTERNAL_REL, href)
})

test('the site and its subdomains stay open', () => {
  for (const href of [
    'https://doc.yarilomail.org/latest/',
    'https://yarilomail.org/yarilo-support.html',
    'https://yarilomail.org',
    '//doc.yarilomail.org/latest/',
  ]) assert.equal(linkRel(href), OWN_REL, href)
})

test('a relative link carries no rel', () => {
  for (const href of ['/yarilo-support.html', '#advisories', 'news/x.html']) assert.equal(linkRel(href), undefined, href)
})
