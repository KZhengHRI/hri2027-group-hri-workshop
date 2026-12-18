// Builds the static site into dist/. No dependencies; run with: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, p), "utf8");
const json = (p) => JSON.parse(read(p));

const site = json("data/site.json");
// Content hash in the URL so browsers never keep a stale stylesheet or script.
const assetVersion = (p) => createHash("sha1").update(read(p)).digest("hex").slice(0, 8);
const dates = json("data/dates.json");
const program = json("data/program.json");

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmtDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
const dateText = (d) => d.dateText ?? fmtDate(d.date);
// 23:59 Anywhere on Earth is UTC-12.
const aoe = (d) => `${d.date}T23:59:00-12:00`;
const byId = (id) => dates.find((d) => d.id === id);

const PAGES = [
  { slug: "", nav: "Home", file: "home", heading: null },
  { slug: "call", nav: "Call for Contributions", file: "call", heading: "Call for contributions" },
  { slug: "program", nav: "Program", file: "program", heading: "Program" },
  { slug: "speakers", nav: "Speakers", file: "speakers", heading: "Invited speakers" },
  { slug: "organizers", nav: "Organizers", file: "organizers", heading: "Organizers" },
  { slug: "contact", nav: "Contact", file: "contact", heading: "Contact and Frequent Q&A" },
];

function dateRow(d, label) {
  const attr = d.deadline ? ` data-deadline="${aoe(d)}"` : "";
  return `<tr${attr}><th scope="row">${esc(label)}</th><td class="date">${esc(dateText(d))}</td></tr>`;
}

const keyDates = () => {
  const rows = dates
    .filter((d) => !d.homeHidden)
    .map((d) => dateRow(d, d.shortLabel ?? d.label))
    .join("\n");
  return `<table class="dates"><caption class="sr-only">Key dates</caption>\n<tbody>\n${rows}\n</tbody></table>`;
};

const allDates = () => {
  const rows = dates
    .map((d) => {
      const attr = d.deadline ? ` data-deadline="${aoe(d)}"` : "";
      return `<tr${attr}><td class="date">${esc(dateText(d))}</td><td>${esc(d.label)}</td></tr>`;
    })
    .join("\n");
  return `<table class="dates"><thead><tr><th scope="col">Date</th><th scope="col">What happens</th></tr></thead>\n<tbody>\n${rows}\n</tbody></table>`;
};

const callDates = () => {
  const cell = (id) => {
    const d = byId(id);
    const attr = d.deadline ? ` data-deadline="${aoe(d)}"` : "";
    return `<td class="date"${attr}>${esc(dateText(d))}</td>`;
  };
  return `<table class="dates"><thead><tr><th scope="col"><span class="sr-only">Milestone</span></th><th scope="col">Early round</th><th scope="col">Late round</th></tr></thead>
<tbody>
<tr><th scope="row">Submission deadline</th>${cell("early-submission")}${cell("late-submission")}</tr>
<tr><th scope="row">Notification</th>${cell("early-notification")}${cell("late-notification")}</tr>
</tbody></table>`;
};

const deadlineSummary = () =>
  `Early deadline: ${dateText(byId("early-submission"))}. Late deadline: ${dateText(byId("late-submission"))}. All deadlines are at 23:59 AoE.`;

const programTable = () => {
  const rows = program
    .map((r) => {
      let session = esc(r.session);
      if (r.speaker) {
        const s = speakers.find((x) => x.id === r.speaker);
        session = `${esc(r.session)}: <a href="../speakers/#${s.id}">${esc(s.name)}</a> (${esc(s.title.split(", ").pop())})`;
      }
      return `<tr><td data-label="Time">${esc(r.time)}</td><td data-label="Length">${esc(r.length)}</td><td data-label="Session">${session}</td></tr>`;
    })
    .join("\n");
  return `<table class="program"><thead><tr><th scope="col">Time</th><th scope="col">Length</th><th scope="col">Session</th></tr></thead>\n<tbody>\n${rows}\n</tbody></table>`;
};

const initials = (name) =>
  name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

const PHOTO_EXTS = ["jpg", "jpeg", "png", "webp"];
const HERO_EXTS = ["jpg", "jpeg", "png", "webp"];
const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Each person has a folder people/<kind>/<slug>/ holding bio.txt and photo.<ext>.
const assets = [];
function loadPeople(kind) {
  return json(`data/${kind}.json`).map((p) => {
    const id = slugify(p.name);
    const dir = `people/${kind}/${id}`;
    const bioPath = join(here, dir, "bio.txt");
    const bio = existsSync(bioPath) ? read(`${dir}/bio.txt`).split("\n").map((l) => l.trim()).filter(Boolean) : [];
    const ext = PHOTO_EXTS.find((e) => existsSync(join(here, dir, `photo.${e}`)));
    let photo = "";
    if (ext) {
      photo = `images/${kind}-${id}.${ext}`;
      assets.push({ from: join(here, dir, `photo.${ext}`), to: photo });
    }
    return { ...p, id, bio, photo };
  });
}

const organizers = loadPeople("organizers");
const speakers = loadPeople("speakers");

const bioHtml = (p) => p.bio.map((para) => `<p>${esc(para)}</p>`).join("\n");

function portrait(p, root) {
  if (p.photo) {
    return `<img class="portrait" src="${root}${p.photo}" alt="Headshot of ${esc(p.name)}" width="160" height="160" loading="lazy">`;
  }
  return `<div class="portrait placeholder" aria-hidden="true">${esc(initials(p.name))}</div>`;
}

const organizersHtml = (root) =>
  `<ul class="cards">\n` +
  organizers
    .map((o) => {
      const name = o.url ? `<a href="${esc(o.url)}">${esc(o.name)}</a>` : esc(o.name);
      return `<li class="card">${portrait(o, root)}<h3>${name}</h3><p class="affil">${esc(o.title)}</p>${bioHtml(o)}</li>`;
    })
    .join("\n") +
  `\n</ul>`;

const speakersHtml = (root) =>
  speakers
    .map((s) => {
      const site_ = s.url ? `<p>Website: <a href="${esc(s.url)}">${esc(s.url)}</a></p>` : "";
      return `<article class="speaker" id="${s.id}">
${portrait(s, root)}
<div>
<h2>${esc(s.name)}</h2>
<p class="affil">${esc(s.title)}</p>
<p><strong>Talk title:</strong> ${esc(s.talkTitle)}</p>
${bioHtml(s)}
${site_}
</div>
</article>`;
    })
    .join("\n");

const speakerHighlights = (root) =>
  `<ul class="speaker-row">\n` +
  speakers
    .map(
      (s) =>
        `<li><a class="speaker-tile" href="${root}speakers/#${s.id}">${portrait(s, root).replace(/alt="[^"]*"/, 'alt=""')}<span><span class="speaker-name">${esc(s.name)}</span><span class="affil">${esc(s.title)}</span></span></a></li>`
    )
    .join("\n") +
  `\n</ul>`;

// Logos live in logos/<slug>.(png|jpg|jpeg|svg|webp); institutions without a file are skipped.
const LOGO_EXTS = ["png", "jpg", "jpeg", "svg", "webp"];
const logoList = () =>
  json("data/logos.json").flatMap((l) => {
    const id = slugify(l.name);
    const ext = LOGO_EXTS.find((e) => existsSync(join(here, "logos", `${id}.${e}`)));
    if (!ext) return [];
    assets.push({ from: join(here, "logos", `${id}.${ext}`), to: `images/logo-${id}.${ext}` });
    return [{ name: l.name, file: `images/logo-${id}.${ext}` }];
  });
const logos = logoList();
const logoRow = (root) =>
  logos.length
    ? `<ul class="logo-row">\n${logos.map((l) => `<li><img src="${root}${l.file}" alt="${esc(l.name)}"></li>`).join("\n")}\n</ul>`
    : "";

const submitButton = () =>
  site.submissionUrl
    ? `<a class="button" href="${esc(site.submissionUrl)}">Submit a contribution</a>`
    : `<a class="button" href="#how">Submit a contribution</a>`;

const submitBlock = () =>
  site.submissionUrl
    ? `<p>Submit your extended abstract and video through the <a href="${esc(site.submissionUrl)}">submission form</a>.</p>`
    : `<p>The submission form will be linked here before the first deadline.</p>`;

const contactLink = (c) => `${esc(c.name)} (<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>)`;

const questionsBlock = () =>
  site.contacts.length
    ? `<p>Questions about submissions can be sent to the organizers: ${site.contacts.map(contactLink).join(" or ")}.</p>`
    : `<p>Questions about submissions can be sent to the organizers. The contact address will be published here soon.</p>`;

const contactBlock = () =>
  site.contacts.length
    ? `<p>For questions about the workshop or about submissions, please write to the organizers:</p>\n<ul>\n${site.contacts.map((c) => `<li>${contactLink(c)}</li>`).join("\n")}\n</ul>`
    : `<p>For questions about the workshop or about submissions, please write to the organizers. The contact address will be published here soon.</p>`;

const mailingBlock = () =>
  site.mailingListUrl
    ? `<p>To hear about deadlines, the final program, and the case collection after the workshop, <a href="${esc(site.mailingListUrl)}">join our mailing list</a>.</p>`
    : `<p>To hear about deadlines, the final program, and the case collection after the workshop, join our mailing list. The sign-up link will be available soon.</p>`;

const eventJsonLd = () =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Event",
    name: site.title,
    description: site.description,
    startDate: byId("workshop").date,
    endDate: byId("workshop").date,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: "HRI 2027, Santa Clara, California, USA",
      address: { "@type": "PostalAddress", addressLocality: "Santa Clara", addressRegion: "CA", addressCountry: "US" },
    },
    url: site.siteUrl,
    superEvent: { "@type": "Event", name: "ACM/IEEE International Conference on Human-Robot Interaction (HRI 2027)", url: site.conferenceUrl },
    organizer: organizers.map((o) => ({ "@type": "Person", name: o.name })),
  }).replace(/</g, "\\u003c");

function render(page) {
  const depth = page.slug ? 1 : 0;
  const root = depth ? "../" : "./";
  const rootLinks = depth ? "../" : "";
  const tokens = {
    root: rootLinks,
    key_dates: keyDates(),
    all_dates: allDates(),
    call_dates: callDates(),
    deadline_summary: deadlineSummary(),
    program_table: programTable(),
    speakers: speakersHtml(rootLinks),
    speaker_highlights: speakerHighlights(rootLinks),
    logo_row: logoRow(rootLinks),
    organizers: organizersHtml(rootLinks),
    submit_button: submitButton(),
    submit_block: submitBlock(),
    questions_block: questionsBlock(),
    contact_block: contactBlock(),
    mailing_block: mailingBlock(),
    conference_url: site.conferenceUrl,
    template_url: site.templateUrl,
  };
  let body = read(`content/${page.file}.html`).replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in tokens)) throw new Error(`Unknown token {{${k}}} in content/${page.file}.html`);
    return tokens[k];
  });

  const isHome = page.slug === "";
  const pageUrl = site.siteUrl + (page.slug ? `${page.slug}/` : "");
  const pageTitle = isHome ? site.title : `${page.heading} | ${site.title}`;
  const description = isHome ? site.description : `${page.heading}. ${site.oneLine}`;
  const nav = PAGES.map((p) => {
    const href = p.slug ? `${rootLinks}${p.slug}/` : rootLinks || "./";
    return `<li><a href="${href}"${p === page ? ' aria-current="page"' : ""}>${esc(p.nav)}</a></li>`;
  }).join("\n");

  const next = dates
    .filter((d) => d.deadline)
    .map((d) => ({ text: `${d.banner} ${dateText(d)} at 23:59 AoE`, at: aoe(d) }));
  const banner = isHome
    ? `<div id="deadline-banner" class="banner" role="status" hidden data-deadlines='${esc(JSON.stringify(next))}'></div>`
    : "";

  const hero = HERO_EXTS.map((e) => `images/hero.${e}`).find((f) => existsSync(join(here, "static", f)));
  const ogImage = hero ? `\n<meta property="og:image" content="${esc(site.siteUrl + hero)}">\n<meta name="twitter:card" content="summary_large_image">` : "";
  const heroImage = hero
    ? `<img class="hero-art" src="${rootLinks}${hero}" alt="${esc(site.heroAlt)}" width="1569" height="828">`
    : "";

  const intro = isHome
    ? `<section class="hero-banner${hero ? " has-art" : ""}">
<div class="hero-text"><div class="wrap">
<h1>${esc(site.title)}</h1>
<p class="lead">${esc(site.tagline)}<br>${esc(site.dateLine)}</p>
<p class="actions"><a class="button" href="${rootLinks}call/">Submit a contribution</a> <a class="button secondary" href="${rootLinks}program/">See the program</a></p>
</div></div>
${heroImage}
</section>`
    : "";
  const heading = isHome ? "" : `<h1>${esc(page.heading)}</h1>\n`;
  const eventLine = isHome
    ? ""
    : `<p class="event-line"><span>${esc(site.title)}</span><br>${esc(site.eventLine)}. <a href="${esc(site.conferenceUrl)}">HRI 2027 conference site</a></p>\n`;
  const navExtra = isHome ? `\n<li class="nav-extra"><a href="${esc(site.conferenceUrl)}">HRI 2027 conference site</a></li>` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(description)}">
<link rel="canonical" href="${esc(pageUrl)}">${site.googleSiteVerification ? `\n<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">` : ""}${site.bingSiteVerification ? `\n<meta name="msvalidate.01" content="${esc(site.bingSiteVerification)}">` : ""}
<meta property="og:url" content="${esc(pageUrl)}">${ogImage}${isHome ? `\n<script type="application/ld+json">${eventJsonLd()}</script>` : ""}
<link rel="stylesheet" href="${rootLinks}style.css?v=${assetVersion("static/style.css")}">
<script src="${rootLinks}site.js?v=${assetVersion("static/site.js")}" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="site-header">
<div class="wrap">
${eventLine}<nav aria-label="Main">
<ul>
${nav}${navExtra}
</ul>
</nav>
</div>
</header>
${banner}
<main id="main">
${intro}
<div class="wrap">
${heading}${body}
</div>
</main>
<footer class="site-footer">
<div class="wrap">
<p>${esc(site.title)}. ${esc(site.eventLine)}.</p>
<p><a href="${rootLinks}call/">Call for contributions</a></p>
<p><a href="${esc(site.conferenceUrl)}">HRI 2027 conference site</a></p>
${site.imageCredit ? `<p class="fineprint">${esc(site.imageCredit)}</p>` : ""}
</body>
</html>
`;
}

const out = join(here, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const page of PAGES) {
  const dir = page.slug ? join(out, page.slug) : out;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), render(page));
}
cpSync(join(here, "static"), out, { recursive: true });
for (const a of assets) {
  mkdirSync(dirname(join(out, a.to)), { recursive: true });
  cpSync(a.from, join(out, a.to));
}
writeFileSync(join(out, ".nojekyll"), "");
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.siteUrl}sitemap.xml\n`);
const lastmod = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    PAGES.map((p) => `  <url><loc>${site.siteUrl}${p.slug ? p.slug + "/" : ""}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n") +
    `\n</urlset>\n`
);
console.log(`Built ${PAGES.length} pages into dist/`);
