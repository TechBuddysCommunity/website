# Tech Buddys — website

The public landing page for Tech Buddys, an independent, community-owned technology collective. [techbuddys.org](https://techbuddys.org/).

## Scope

This repository contains the approved temporary coming-soon page only: plain HTML and CSS, a PNG brand mark, favicon and social preview. No production framework, package dependencies, tracking or backend. The community will agree full scope, architecture, licensing and Weave Design System before building the full site.

## Local development

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. Test at narrow and wide widths and with reduced motion.

## Deployment

Cloudflare Pages: framework preset None; no build command; repository root output; production branch `main`; preview branches enabled. Use feature branches and reviewed pull requests before merging. Never commit secrets or private community information.

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [community repository](https://github.com/TechBuddysCommunity/community).

## Pull-request preview checklist

- Open the Cloudflare Pages preview attached to the pull request and confirm it uses the proposed branch, not `main`.
- Check the logo and favicon, title and social metadata, narrow and wide layouts, and reduced-motion behavior.
- Review the Chrome, Firefox, WebKit and Edge smoke checks in GitHub Actions. Device testing on Safari/iPhone is still recommended.
- Confirm the production site is unchanged until a reviewed pull request merges.
