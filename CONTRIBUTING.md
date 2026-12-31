# Contributing

1. Discuss substantial changes in an issue or community proposal first. Technical stack and full website scope require community agreement.
2. Branch from current main or fork. Use names such as `design/accessible-logo`, `fix/mobile-layout`, or `docs/setup-guide`.
3. Commit focused changes with tests and screenshots where useful. Preserve the approved visual identity and exact Tech Buddys spelling.
4. Verify mobile/desktop layouts, keyboard access, reduced motion, links and share metadata. Review the preview before requesting approval.
5. Open a pull request with an issue link, summary, test evidence, and rollback note. Maintainers review before merging into main; no direct or force pushes.
6. Do not commit secrets, personal information, unlicensed content, or paid service configuration. Report vulnerabilities privately to trusted maintainers.

The community charter, licensing, technical architecture and Weave Design System are pending collective decisions.

## First pull request

1. Claim one issue in a comment, get the scope confirmed, then pull the latest main and branch: `git switch main && git pull --ff-only && git switch -c fix/short-description` (or fork if you do not have write access).
2. Run `python3 -m http.server 8080` from the root. Reproduce and record the issue before editing.
3. Keep changes minimal; include browser/viewport, accessibility and performance evidence relevant to the issue. Run the checks in [README.md](README.md).
4. Push your branch; open a PR against main with the issue link, what changed, results and rollback note. Request an independent reviewer with write access. Do not self-approve or bypass protection.
5. Inspect the available Cloudflare preview. A preview is not a production release. Main deploys automatically only after a reviewed merge.

Use only the public teaser code and approved artwork. The collective has not selected a production stack, licence or Weave conventions. No new runtime dependency, paid feature, third-party tracking or publication of private materials without a community decision.

