// Builds dist/: src/index.html filled in from config.yaml, src/meraki.js, and the files in public/.

const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..', '..')
const required = ['name', 'title', 'color', 'terms', 'privacy']
const optional = ['logo', 'background']

// shortcut: reads flat "key: value" lines only; switch to a YAML library if the config ever needs nesting
function parseConfig(text) {
  const config = {}
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith('#')) return
    const match = line.match(/^([a-z]+):(.*)$/)
    if (!match) throw new Error(`line ${i + 1} is not "setting: value"`)
    const [, key, rest] = match
    if (!required.includes(key) && !optional.includes(key)) throw new Error(`unknown setting "${key}" on line ${i + 1}`)
    const value = rest.trim()
    // A value is quoted only when the quotes wrap all of it, before any comment.
    const quoted = value.match(/^(["'])(.*)\1\s*(#.*)?$/)
    config[key] = quoted ? quoted[2] : value.replace(/(^|\s+)#.*$/, '').trim()
  })
  return config
}

function checkConfig(config, projectRoot = root) {
  for (const key of required) {
    if (config[key]) continue
    if (key === 'color') throw new Error('color is missing. Put the color in quotes, like "#1d4ed8"')
    throw new Error(`${key} is missing`)
  }
  if (!/^#[0-9a-f]{6}$/i.test(config.color)) throw new Error('color must be a six-digit hex color in quotes, like "#1d4ed8"')
  const links = {}
  for (const key of ['logo', 'background', 'terms', 'privacy']) links[key] = resolveLink(key, config[key] || '', projectRoot)
  return { ...config, ...links }
}

// Turns a URL or a project path like public/logo.png into the address the page uses.
function resolveLink(key, value, projectRoot) {
  if (!value) return ''
  if (/[\s"'<>\\()]/.test(value)) throw new Error(`${key} can't contain spaces, quotes, brackets, or backslashes`)
  if (/^https?:\/\//.test(value)) return value
  const file = value.replace(/^\/+/, '')
  if (!file.startsWith('public/') || file.split('/').includes('..')) {
    throw new Error(`${key} must be a URL or a path inside public/, like public/${key === 'logo' ? 'logo.png' : 'file'}`)
  }
  if (!fs.existsSync(path.join(projectRoot, file))) throw new Error(`${key}: ${file} does not exist`)
  return '/' + file.slice('public/'.length)
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const dark = '#111827'
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)
const textOn = (hex) => (contrast(hex, '#ffffff') >= contrast(hex, dark) ? '#ffffff' : dark)

const escape = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Fills {{key}} values and {{#key}}shown if set{{/key}} / {{^key}}shown if empty{{/key}} blocks.
function render(template, values) {
  return template
    .replace(/\{\{([#^])(\w+)\}\}([\s\S]*?)\{\{\/\2\}\}/g, (_, kind, key, inner) => (Boolean(values[key]) === (kind === '#') ? inner : ''))
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!(key in values)) throw new Error(`src/index.html uses unknown placeholder {{${key}}}`)
      return values[key]
    })
}

function buildPage(config, page) {
  const vars = [
    `--color:${config.color}`,
    `--on-color:${textOn(config.color)}`,
    // Links sit on white, so a light color falls back to dark text.
    `--link:${contrast(config.color, '#ffffff') >= 4.5 ? config.color : dark}`,
  ]
  if (config.background) vars.push(`--background:url("${config.background}")`)

  const values = {
    vars: `:root{${vars.join(';')}}`,
    body_class: config.background ? 'has-bg' : '',
  }
  for (const key of ['name', 'title', 'logo', 'terms', 'privacy']) values[key] = escape(config[key])

  return render(page.replace(marker, ''), values)
}

// src/index.html is filled in from config.yaml only while it has a line starting "<!-- uses config.yaml".
// A page without that line is copied as is.
const marker = /^[ \t]*<!-- uses config\.yaml\b.*-->[ \t]*\r?\n?/m

function build(projectRoot = root) {
  const src = path.join(projectRoot, 'src')
  const dist = path.join(projectRoot, 'dist')
  const publicDir = path.join(projectRoot, 'public')
  const page = fs.readFileSync(path.join(src, 'index.html'), 'utf8')
  const templated = marker.test(page)
  const html = templated ? buildPage(checkConfig(parseConfig(fs.readFileSync(path.join(projectRoot, 'config.yaml'), 'utf8')), projectRoot), page) : page

  fs.rmSync(dist, { recursive: true, force: true })
  fs.mkdirSync(dist)
  if (fs.existsSync(publicDir)) fs.cpSync(publicDir, dist, { recursive: true })
  fs.copyFileSync(path.join(src, 'meraki.js'), path.join(dist, 'meraki.js'))
  fs.writeFileSync(path.join(dist, 'index.html'), html)
  return templated ? 'Built dist/ from config.yaml' : 'Built dist/ from src/index.html as is'
}

if (require.main === module) {
  try {
    console.log(build())
  } catch (error) {
    console.error(`Build failed: ${error.message}`)
    process.exit(1)
  }
}

module.exports = { parseConfig, checkConfig, buildPage, render, textOn, build }
