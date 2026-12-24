import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { shortMs } from '../clicks.js'

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const html = read('index.html')
const scripts = readdirSync(new URL('..', import.meta.url)).filter((name) => name.endsWith('.js'))

test('the page allows only its own files and no connections', () => {
  assert.ok(html.includes(`content="default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"`))
  assert.doesNotMatch(html, /\sstyle=|<style|\son[a-z]+=|https?:|(?:src|href)="\//)
})

test('the page states the same threshold as the code and warns about fast clicking', () => {
  assert.ok(html.includes(`${shortMs} ms`))
  assert.match(html, /fast double click/i)
})

test('nothing is stored, sent or written as markup', () => {
  assert.ok(scripts.includes('app.js'))
  for (const name of scripts) assert.doesNotMatch(read(name), /localStorage|sessionStorage|indexedDB|cookie|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|console\.|innerHTML|outerHTML|insertAdjacentHTML|eval\(/, name)
})

test('every id the script asks for is in the page', () => {
  const asked = [...read('app.js').matchAll(/byId\('([\w-]+)'\)|write\('([\w-]+)'/g)].map((found) => found[1] ?? found[2])
  assert.ok(asked.length > 6)
  for (const id of asked) assert.ok(html.includes(`id="${id}"`), id)
})

test('dark scheme, visible focus and reduced motion are styled, without gradients', () => {
  const css = read('style.css')
  assert.match(css, /prefers-color-scheme: dark/)
  assert.match(css, /:focus-visible/)
  assert.match(css, /prefers-reduced-motion: reduce/)
  assert.doesNotMatch(css, /gradient|https?:|@import/)
})
