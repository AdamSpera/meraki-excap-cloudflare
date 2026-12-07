const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { parseConfig, checkConfig, buildPage, render, textOn, build } = require('./build.js')

const root = path.join(__dirname, '..', '..')
const page = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8')
const valid = {
  name: 'Smith & Sons',
  title: 'Guest Wi-Fi',
  color: '#1d4ed8',
  terms: 'public/terms.html',
  privacy: 'https://example.com/privacy',
}

function tempProject(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'excap-'))
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), text)
  }
  return dir
}

test('parses values, quotes, comments, and empty settings', () => {
  const config = parseConfig(['# comment', '', 'name: Acme Co   # trailing', 'color: "#1d4ed8"', 'logo:            # optional'].join('\n'))
  assert.deepEqual(config, { name: 'Acme Co', color: '#1d4ed8', logo: '' })
})

test('keeps quotes that do not wrap the whole value', () => {
  assert.deepEqual(parseConfig(`title: "Guest" Wi-Fi\nname: 'Joe's Cafe'   # comment`), { title: '"Guest" Wi-Fi', name: "Joe's Cafe" })
})

test('rejects unknown settings and malformed lines', () => {
  assert.throws(() => parseConfig('template: plain'), /unknown setting "template"/)
  assert.throws(() => parseConfig('just text'), /line 1/)
})

test('explains a color written without quotes', () => {
  const config = { ...valid, ...parseConfig('color: #1d4ed8') }
  assert.throws(() => checkConfig(config, root), /Put the color in quotes/)
})

test('rejects a bad color or path', () => {
  assert.throws(() => checkConfig({ ...valid, color: 'blue' }, root), /hex color/)
  assert.throws(() => checkConfig({ ...valid, logo: 'logo.png' }, root), /inside public/)
  assert.throws(() => checkConfig({ ...valid, logo: 'public/../config.yaml' }, root), /inside public/)
  assert.throws(() => checkConfig({ ...valid, logo: 'public/missing.png' }, root), /does not exist/)
  assert.throws(() => checkConfig({ ...valid, background: 'https://x.com/a b.jpg' }, root), /spaces/)
})

test('turns project paths into page addresses and keeps URLs', () => {
  const config = checkConfig(valid, root)
  assert.equal(config.terms, '/terms.html')
  assert.equal(config.privacy, 'https://example.com/privacy')
  assert.equal(config.logo, '')
})

test('picks readable text for a color', () => {
  assert.equal(textOn('#000000'), '#ffffff')
  assert.equal(textOn('#ffffff'), '#111827')
  assert.equal(textOn('#fb923c'), '#111827')
  assert.equal(textOn('#1d4ed8'), '#ffffff')
})

test('renders shown and hidden blocks', () => {
  const template = '{{#logo}}<img src="{{logo}}">{{/logo}}{{^logo}}icon{{/logo}}'
  assert.equal(render(template, { logo: '/a.png' }), '<img src="/a.png">')
  assert.equal(render(template, { logo: '' }), 'icon')
  assert.throws(() => render('{{nope}}', {}), /unknown placeholder/)
})

test('builds the page with escaped text and a background', () => {
  const html = buildPage(checkConfig({ ...valid, background: 'https://example.com/bg.jpg' }, root), page)
  assert.match(html, /Smith &amp; Sons/)
  assert.doesNotMatch(html, /\{\{|\}\}/)
  assert.match(html, /class="has-bg"/)
  assert.match(html, /--background:url\("https:\/\/example.com\/bg.jpg"\)/)
  assert.doesNotMatch(html, /uses config.yaml/)
})

test('builds dist from config.yaml while the page has its marker line', () => {
  const dir = tempProject({
    'config.yaml': 'name: Acme\ntitle: Wi-Fi\ncolor: "#000000"\nterms: public/t.html\nprivacy: public/t.html\n',
    'public/t.html': 'terms',
    'src/index.html': page,
    'src/meraki.js': '// script',
  })
  assert.equal(build(dir), 'Built dist/ from config.yaml')
  assert.match(fs.readFileSync(path.join(dir, 'dist/index.html'), 'utf8'), /<h1>Wi-Fi<\/h1>/)
  assert.ok(fs.existsSync(path.join(dir, 'dist/meraki.js')))
  assert.ok(fs.existsSync(path.join(dir, 'dist/t.html')))
})

test('copies a page without the marker line as is and ignores config.yaml', () => {
  const dir = tempProject({ 'config.yaml': 'not valid', 'src/index.html': '<p>{{custom}}</p>', 'src/meraki.js': '// script' })
  assert.equal(build(dir), 'Built dist/ from src/index.html as is')
  assert.equal(fs.readFileSync(path.join(dir, 'dist/index.html'), 'utf8'), '<p>{{custom}}</p>')
  assert.ok(fs.existsSync(path.join(dir, 'dist/meraki.js')))
})
