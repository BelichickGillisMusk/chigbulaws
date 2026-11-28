# Copilot instructions for chigbulaws.com

Read `DEPLOY.md` first. Summary:

- Static site, no build step. The repo root is the site, minus what `.assetsignore` lists.
- Production is the Cloudflare **Worker `chigbulaws`** (Workers Static Assets), configured in `wrangler.toml`. It deploys from `.github/workflows/deploy-worker.yml` on every push to `master`.
- Don't deploy to Cloudflare Pages, don't direct-upload, and don't add another Worker. The Pages workflows are manual-only fallbacks.
- Deploys need the GitHub Actions secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`. If a deploy fails with "CLOUDFLARE_API_TOKEN" errors, the secret is missing; that's a settings fix, not a code fix.
- Routing uses `html_handling = "auto-trailing-slash"`. `/page` serves `page.html`. `_redirects` targets clean URLs. Don't switch to `"none"`: it breaks the redirects and the homepage's clean paths.
- Missing pages get `404.html` (`not_found_handling = "404-page"`). Keep `404.html` at the root.
- Any new non-site file (docs, scripts, config) must be added to `.assetsignore`, or it will be published.
- Never commit tokens, API keys or client data.
- This is a law firm site (California Rules of Professional Conduct 7.1–7.5). Don't add "expert", "specialist", "best" or result guarantees. Testimonials keep their disclaimer. The attorney approves wording changes.
- Intake forms live in `forms.js`, and each page's `data-steps` JSON. Files must go through the multipart path (`submitWithFiles`), never the AJAX path.
