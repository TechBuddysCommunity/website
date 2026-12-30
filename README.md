# Tech Buddys — website

[techbuddys.org](https://techbuddys.org/) is the community's public website, built with HTML, CSS and vanilla JavaScript. No framework, backend or paid dependency is required.

## Run locally
```sh
python3 -m http.server 8080
```
Open http://localhost:8080/. The nine pages are Home, About, Spaces, Events, Projects, Resources, Journal, Community and Contact. The service worker saves reading pages and assets; public GitHub issue drafts are local until the visitor explicitly chooses to review. Please do not put private information in public forms.

## Checks
```sh
python3 full-site-check.py
node --test full-drafts.test.mjs full-mosaic.test.cjs full-sw.test.cjs
```
For browser tests install the test-only Playwright dependency and run `BROWSER=chromium node full-site-browser.cjs` (the local HTTP server must be running).

## Contribute
See [CONTRIBUTING.md](CONTRIBUTING.md), [starter tasks](https://github.com/TechBuddysCommunity/website/issues) and the [community repository](https://github.com/TechBuddysCommunity/community). Keep work on separate branches and submit pull requests. A maintainer reviews before merging. Our community is still deciding its charter, code/artwork licence and long-term technical architecture.

[WEAVE.md](WEAVE.md) records the existing GGDS-inspired semantic patterns with their original licence notices. This is an independent community site, not a Government of Ghana service. Poppins is licensed under OFL and the adapted GGDS patterns retain Apache 2.0 notices. Do not assume the community has adopted a broader licence.

Run the dependency-free checks before opening a pull request:

```sh
node check-teaser.mjs
node check-site.mjs
```

## Deployment
Cloudflare Pages deploys from main; previews from pull request branches. Build output is the repository root. Keep all costs at zero. Do not commit credentials, private data or unapproved dependencies.
