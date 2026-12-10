# Group Human-Robot Interaction: In the Lab and Real-World

Website for the half-day workshop at the ACM/IEEE International Conference on Human Robot Interaction (HRI 2027), March 8, 2027, Santa Clara, CA.

Static site with no dependencies. `build.mjs` turns the files in `data/` and `content/` into plain HTML in `dist/`. GitHub Actions builds and deploys it to GitHub Pages on every push to `main`.

## Edit the site

| To change | Edit |
|---|---|
| Submission form link, mailing list link, or contact emails (`contacts`) | `data/site.json` (empty values show a "coming soon" sentence) |
| Any date (home, call page, dates list, strike-through, banner) | `data/dates.json` |
| Organizer and speaker bios and headshots | `people/organizers/<name>/` and `people/speakers/<name>/` (see `people/README.txt`) |
| Organizer and speaker names, titles, homepage links, talk titles | `data/organizers.json`, `data/speakers.json` |
| Home page concept figure | `static/images/hero.jpg` (also `.png`, `.webp`), and its alt text as `heroAlt` in `data/site.json` |
| Schedule rows | `data/program.json` |
| Page prose and FAQ | `content/*.html` |
| Look and feel | `static/style.css` |

Drop a headshot into a person's folder under `people/` and run `python3 tools/optimize_photos.py` (needs Pillow). People without a photo show initials.

## Build and preview

```
node build.mjs
python3 -m http.server -d dist 8000
```

Then open http://localhost:8000.

## Deploy

1. Push to GitHub.
2. In the repository, open Settings > Pages and set Source to "GitHub Actions".
3. The workflow in `.github/workflows/pages.yml` publishes the site. Later pushes to `main` redeploy it.

The HRI 2027 chairs need a stable URL, so decide the repository name (or custom domain) before sending the link.

## Pending items from the content pack

Contact email, submission form link, mailing list link, headshots, talk titles, Hadas Erel's website, and the homepage links for Kumar Akash, Hifza Javed, Shashank Mehrotra, and Zhaobo Zheng are still to be supplied. Open questions about the schedule, page limit, streaming, and posters are listed in the original content pack.
