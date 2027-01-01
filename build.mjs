// Builds docs/ (what GitHub Pages serves) from src/ and the policies in the app repo.
//
//   node build.mjs                 build
//   node build.mjs --check         only say whether docs/ is up to date
//   node build.mjs path/to/legal   read the policies from another folder
//
// Every check runs before anything is written, so a failed build changes nothing.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { Marked } from 'marked'
import config from './site.config.mjs'

const ROOT = import.meta.dirname
const OUT = join(ROOT, 'docs')
const args = process.argv.slice(2)
const checkOnly = args.includes('--check')
const LEGAL = args.find((a) => !a.startsWith('--')) ?? join(ROOT, '../medalarm/docs/legal')
const { base, origin } = config

// Only these files (and VERSIONS.md) are ever read from the app repo.
const POLICIES = [
  { id: 'privacy', file: 'PRIVACY_POLICY.md', path: 'privacy/', title: 'Privacy Policy', description: 'What Doscipline collects, why, how long we keep it, and your choices.' },
  { id: 'health-data', file: 'CONSUMER_HEALTH_DATA_POLICY.md', path: 'consumer-health-data/', title: 'Consumer Health Data Privacy Policy', description: 'How Doscipline handles consumer health data, and your rights over it.' },
  { id: 'terms', file: 'TERMS_OF_USE.md', path: 'terms/', title: 'Terms of Use', description: 'The agreement for using Doscipline.' },
]

function stop(message) {
  console.error(`Stopped, nothing was written: ${message}`)
  process.exit(1)
}
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : stop(`can't find ${path}`))
const src = (name) => read(join(ROOT, 'src', name))
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const marked = new Marked({
  gfm: true,
  breaks: true, // the "Version / Who we are / Contact" lines each stay on their own line
  renderer: {
    html({ text }) {
      stop(`a policy contains raw HTML: ${text.trim()}`)
    },
    // Tables scroll sideways on a phone, and the first column labels each row.
    table({ header, rows }) {
      const cell = (tag, c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag.split(' ')[0]}>`
      const head = header.map((c) => cell('th scope="col"', c)).join('')
      const body = rows.map((r) => `<tr>${r.map((c, i) => cell(i === 0 ? 'th scope="row"' : 'td', c)).join('')}</tr>`).join('\n')
      const label = escape(header.map((c) => c.text).join(', '))
      return `<div class="table" role="region" aria-label="Table: ${label}" tabindex="0"><table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${body}\n</tbody></table></div>\n`
    },
  },
})

function readPolicy(policy, versions) {
  const text = read(join(LEGAL, policy.file))
  const leftover = text.match(/\[[^\]]*\](?!\()|\bDRAFT\b|Before publishing|⚠/)
  if (leftover) stop(`${policy.file} still contains "${leftover[0]}"`)
  const version = text.match(/^Version (\S+) · Last updated (.+)$/m)
  if (!version) stop(`${policy.file} has no "Version … · Last updated …" line`)
  const row = versions.split('\n').find((l) => l.startsWith(`| \`${policy.id}\` |`))?.split('|').map((c) => c.trim())
  if (!row) stop(`VERSIONS.md has no row for ${policy.id}`)
  if (row[3] !== version[1] || row[4] !== version[2])
    stop(`${policy.file} says ${version[1]}, ${version[2]}, but VERSIONS.md says ${row[3]}, ${row[4]}`)
  if (row[6] !== origin + base + policy.path) stop(`VERSIONS.md has the wrong URL for ${policy.id}: ${row[6]}`)
  return marked.parse(text)
}

const notice = (n, level) =>
  `<section class="note warn"><h${level}>${escape(n.title)}</h${level}>\n<p>${escape(n.date)}</p>\n${n.text.map((p) => `<p>${escape(p)}</p>`).join('\n')}</section>`

function page({ path, title, description, body }) {
  const nav = [...POLICIES, { path: 'support/', title: 'Support' }, { path: 'security/', title: 'Security notices' }]
  const links = nav
    .map((n) => `<li><a href="${base}${n.path}"${n.path === path ? ' aria-current="page"' : ''}>${n.title}</a></li>`)
    .join('\n')
  const notFound = path === '404.html'
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<title>${path === '' ? 'Doscipline: medication reminders for iPhone' : `${title} | Doscipline`}</title>
${notFound ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${escape(description)}">\n<link rel="canonical" href="${origin}${base}${path}">`}
<link rel="icon" type="image/svg+xml" href="${base}icon.svg">
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header><div class="wrap"><a class="brand" href="${base}">${src('icon.svg').trim()}Doscipline</a></div></header>
<main id="main" class="wrap" tabindex="-1">
${body.trim()}
</main>
<footer><div class="wrap">
<nav aria-label="Policies and help"><ul>
${links}
</ul></nav>
<p>Doscipline is a reminder tool, not medical advice. In an emergency, call 911.</p>
<p>This website has no cookies or analytics. GitHub, which hosts it, logs visitors’ IP addresses for security.</p>
</div></footer>
</body>
</html>
`
}

// ---- Build everything in memory ----
const versions = read(join(LEGAL, 'VERSIONS.md'))
const notices = config.securityNotices
const active = notices.filter((n) => n.active)
const fill = (name, values = {}) =>
  Object.entries({ base, ...values }).reduce((html, [key, value]) => html.replaceAll(`{{${key}}}`, value), src(name))

const pages = [
  {
    path: '', title: 'Doscipline', description: 'Doscipline is an iPhone app that reminds you to take your medications. Policies, support and security notices.',
    body: fill('home.html', {
      notices: active.map((n) => notice(n, 2)).join('\n'),
      availability: config.released ? '<p>Doscipline is available on the App Store in the United States.</p>' : '<p>Doscipline isn’t on the App Store yet. It will be offered in the United States.</p>',
    }),
  },
  ...POLICIES.map((p) => ({
    ...p,
    body: (config.released ? '' : `<p class="note">${p.id === 'terms' ? 'These terms are for' : 'This policy describes'} Doscipline 1.0, which hasn’t been released yet.</p>\n`) + readPolicy(p, versions),
  })),
  { path: 'support/', title: 'Support', description: 'Contact Doscipline, download your data or delete your account.', body: fill('support.html') },
  {
    path: 'security/', title: 'Security notices', description: 'Security incidents that affect Doscipline.',
    body: fill('security.html', {
      notices:
        (active.length ? '' : `<div class="note"><p><strong>No security incidents to report.</strong></p>\n<p>As of ${escape(config.securityAsOf)}.</p></div>\n`) +
        notices.map((n) => notice(n, 2)).join('\n'),
    }),
  },
  { path: '404.html', title: 'Page not found', body: fill('404.html') },
]

const files = new Map([
  ['.nojekyll', ''],
  ['style.css', src('style.css')],
  ['icon.svg', src('icon.svg')],
])
for (const p of pages) files.set(p.path === '' || p.path.endsWith('/') ? `${p.path}index.html` : p.path, page(p))

// ---- Check every page ----
for (const [name, html] of files) {
  if (!name.endsWith('.html')) continue
  if (/<script|<iframe|<form|\son\w+=|javascript:/i.test(html)) stop(`${name} contains a script, frame or form`)
  if (/\{\{/.test(html)) stop(`${name} has an unfilled {{placeholder}}`)
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1) stop(`${name} needs exactly one <h1>`)
  for (const [, tag, attr, url] of html.matchAll(/<(\w+)\b[^>]*?\s(href|src)="([^"]*)"/g)) {
    if (url.startsWith(base)) {
      const target = url.slice(base.length)
      if (!files.has(target === '' || target.endsWith('/') ? `${target}index.html` : target)) stop(`${name} links to a missing page: ${url}`)
    } else if (tag === 'a' ? !/^(mailto:|tel:|https:\/\/|#main$)/.test(url) : !url.startsWith(origin + base)) {
      stop(`${name} uses an outside or unexpected address: <${tag} ${attr}="${url}">`)
    }
  }
}
if (/url\(|@import/i.test(files.get('style.css'))) stop('style.css loads another resource')

// ---- Compare or write ----
const existing = existsSync(OUT) ? readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(OUT, join(e.parentPath, e.name))) : []
const changed = [...files].filter(([name, text]) => !existing.includes(name) || readFileSync(join(OUT, name), 'utf8') !== text).map(([name]) => name)
const stray = existing.filter((name) => !files.has(name) && !name.endsWith('.DS_Store'))

if (checkOnly) {
  if (changed.length + stray.length === 0) console.log('docs/ is up to date.')
  else {
    console.error(`docs/ is out of date. Run node build.mjs.\n  ${[...changed, ...stray].join('\n  ')}`)
    process.exit(1)
  }
} else {
  for (const name of stray) rmSync(join(OUT, name))
  for (const name of changed) {
    mkdirSync(dirname(join(OUT, name)), { recursive: true })
    writeFileSync(join(OUT, name), files.get(name))
  }
  console.log(changed.length + stray.length ? `Updated: ${[...changed, ...stray].join(', ')}` : 'Nothing changed.')
}
