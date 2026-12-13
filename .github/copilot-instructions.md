# Copilot instructions for chigbulaws.com

Read `DEPLOY.md` first. Summary:

- Static site, no build step. The repo root is the site, minus what `.assetsignore` lists.
- **Merging to `master` does not update chigbulaws.com yet.** Cloudflare's Git integration builds every push into the Worker `chigbulaws`, the Worker `bgchigbulaws` and the Pages project `chigbulaws1`, but the live domain serves a separate older copy that was uploaded directly from a Mac. See DEPLOY.md, "What actually happens today".
- The GitHub Actions deploy workflows fail for lack of `CLOUDFLARE_API_TOKEN`. That is expected and harmless, because Cloudflare's Git integration already builds every push. Don't try to "fix" CI by adding deploy steps or secrets.
- Never publish to the live domain on your own. It needs the account owner's go-ahead and the attorney's approval of the wording.
- Don't create new Pages projects or Workers. Don't add a catch-all (`/* /index.html 200`) to `_redirects`: it makes every missing file, including `forms.js`, return the homepage.
- Routing uses `html_handling = "auto-trailing-slash"`. `/page` serves `page.html`. `_redirects` targets clean URLs. Don't switch to `"none"`: it breaks the redirects and the homepage's clean paths.
- Missing pages get `404.html` (`not_found_handling = "404-page"`). Keep `404.html` at the root.
- Any new non-site file (docs, scripts, config) must be added to `.assetsignore`, or it will be published.
- Never commit tokens, API keys or client data.
- This is a law firm site (California Rules of Professional Conduct 7.1–7.5). Don't add "expert", "specialist", "best" or result guarantees. Testimonials keep their disclaimer. The attorney approves wording changes.
- Intake forms live in `forms.js`, and each page's `data-steps` JSON. Files must go through the multipart path (`submitWithFiles`), never the AJAX path.
