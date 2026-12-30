# Tech Buddys — website

The public landing page for Tech Buddys, an independent, community-owned technology collective. [techbuddys.org](https://techbuddys.org/).

## Current scope

The public repo serves the temporary animated mosaic coming-soon page, not the unreleased full-site prototype. It uses plain HTML, CSS, JavaScript, locally hosted fonts and artwork, and no production framework, runtime dependencies, tracking or backend. The community will agree the full scope, architecture, licensing and Weave Design System together.

## Get started

Choose an unassigned [website starter issue](https://github.com/TechBuddysCommunity/website/issues), comment with what you can take on, and coordinate with a maintainer so nobody duplicates work.

| Workstream | Starter task |
| --- | --- |
| Mobile performance and QA | [Website #4](https://github.com/TechBuddysCommunity/website/issues/4) |
| Accessibility | [Website #5](https://github.com/TechBuddysCommunity/website/issues/5) |
| Sharing metadata and HTTPS | [Website #6](https://github.com/TechBuddysCommunity/website/issues/6) |

For proposals about the full website, offline architecture, Weave and governance, see the [community repository issues](https://github.com/TechBuddysCommunity/community/issues).

## Run locally

```sh
git clone https://github.com/TechBuddysCommunity/website.git
cd website
python3 -m http.server 8080
```

Open http://localhost:8080. The teaser runs without a build step. For code checks:

```sh
node --check teaser.js
node check-teaser.mjs
```

For the optional browser tests, install Playwright locally as a development-only tool: `npm install --no-save --ignore-scripts playwright@1.58.2` and `npx playwright install chromium`. With the local server running, execute `BROWSER=chromium node teaser-browser.cjs`. See the [QA workflow](.github/workflows/mosaic-teaser-qa.yml) for Firefox, WebKit and Edge.

## Deployment

Cloudflare Pages: Framework None, no build command, repository root output; production branch `main`, preview branches enabled. The live site updates automatically only on a reviewed merge to main. Use branches and pull requests; never bypass branch protection or deploy manually.

Preserve the logo, approved artwork, mobile portrait framing and accessible device-motion preferences. Do not commit secrets, private prototype material, paid services or an unapproved framework.

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [community repository](https://github.com/TechBuddysCommunity/community).

