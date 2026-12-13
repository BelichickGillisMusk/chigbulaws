# How chigbulaws.com gets deployed

Keep this file current whenever the deploy setup changes.

## What actually happens today (checked 2026-11-28)

There are **two separate paths**, and only one of them reaches chigbulaws.com.

### Path A: GitHub to Cloudflare (works, but does NOT reach the live domain)

Cloudflare's own Git integration builds every push to every branch of `BelichickGillisMusk/chigbulaws` into three targets. All three built `master` successfully on 2026-11-26:

| Target | Kind | What it serves |
|---|---|---|
| `chigbulaws` | Worker (Workers Builds, `wrangler.toml`) | Current `master` at its workers.dev address |
| `bgchigbulaws` | Worker (Workers Builds) | Same as above; purpose unknown, likely a duplicate |
| `chigbulaws1` | Pages project (Git-connected) | Branch previews work; its production address still serves an old copy, so its production branch is not `master` or production deploys are paused |

Pull requests also get preview links from all three (posted as bot comments on the PR).

The GitHub Actions workflows (`deploy-worker.yml`, `deploy-cloudflare.yml`, `deploy.yml`) fail because the repo has no `CLOUDFLARE_API_TOKEN`. They are redundant with the Git integration above, so those failures don't block anything. The two Pages workflows are now manual-only.

### Path B: what chigbulaws.com is actually serving

chigbulaws.com is **not** serving any build from this repo. On 2026-11-28 it had `llms.txt`, `robots.txt` (plain, no AI-bot rules), `sitemap.xml`, `style.css`, `forms.css`, `main.js` and an August-2026 homepage, but `/forms.js`, `/favicon.svg`, `/404.html`, `/estate-planning.html` and any made-up path all returned the homepage with status 200. Every branch in this repo has `forms.js`, so the live copy was uploaded from somewhere else.

Best evidence for how: the last update (Nov 19 to 26, 2026) was prepared with Claude as a kit run on Bryan's Mac, which deploys a local site folder with `npx wrangler pages deploy` (a direct upload to a Pages project), or `git push` if that folder is a git repo. That local folder appears to have a catch-all line in `_redirects` (`/* /index.html 200`), which is why every missing file shows the homepage. This repo's `_redirects` has no catch-all.

Not yet confirmed: which Pages project holds the custom domain, and whether its current production deployment says "Direct upload" or names a branch. Check in Cloudflare: Workers & Pages > each Pages project > Custom domains, then its Deployments tab.

## Publishing the same way as last time (direct upload from a Mac)

Use this only after Clifford has approved the wording. From a Mac signed in to the Cloudflare account that owns chigbulaws.com:

1. Get a clean copy of the approved branch: `git clone https://github.com/BelichickGillisMusk/chigbulaws.git`, then `git checkout <approved branch>`.
2. Make sure there is no catch-all line in `_redirects` (this repo has none).
3. `npx wrangler login` (opens the browser; the account owner signs in).
4. `npx wrangler pages project list` shows which project lists `chigbulaws.com` under its domains. Then `node scripts/build-site.mjs` (copies only the public files into `dist/`) and `npx wrangler pages deploy dist --project-name=<that project> --branch=<its production branch>`. Never upload the repo root: it would publish internal docs and the Squarespace export.
   This branch was rebuilt on Dec 13, 2026 from the copy that went live on Dec 12 (clean URLs, new navigation, privacy and terms pages, the Dec 12 wills and trusts page, all 13 posts). Every page and post is now in GitHub, so the upload rolls nothing back.
   Someone else may publish from another copy again. Before each upload, compare `https://chigbulaws.com/sitemap.xml` with `sitemap.xml` here; if the live one has pages or newer dates that this repo lacks, stop and bring them in first.
   - If wrangler says the project is Git-connected and can't take direct uploads, stop: the domain's project builds from GitHub, and the fix is to set its production branch to `master` instead.
5. Check live: `/forms.js` is JavaScript, `/estate-planning`, `/gifts-to-children` and `/thank-you` load, and a made-up path shows the 404 page, not the homepage.

Rollback: the project's Deployments tab keeps the previous deployment; "Rollback to this deployment" restores it.

## Recommended long-term fix (one setting, no upload)

Pick one place for the domain so GitHub merges go live by themselves:
- Move `chigbulaws.com` and `www` to the Worker `chigbulaws` (Settings > Domains & Routes), or
- set the Pages project's production branch to `master`.

Then remove the domain from the other project and delete whichever of `bgchigbulaws` / `chigbulaws1` is unused. Check DNS for leftover Squarespace records.

## Config notes

- No build step. The repo root is the site, minus what `.assetsignore` lists.
- Worker routing uses `html_handling = "auto-trailing-slash"`: `/about` serves `about.html`. `_redirects` targets clean URLs and relies on this. Don't switch to `"none"`.
- Missing pages: `not_found_handling = "404-page"` serves `404.html` with a real 404 status.
- R2 is not enabled on the account, so `src/index.ts` (an R2-serving Worker) and `scripts/sync-r2.mjs` are dead code. `scripts/deploy-production.sh` names a Worker (`silverback-google`) that no longer exists.

## Rules

- Until the domain is moved, merging to `master` does not change the live site. Publish only with the account owner's go-ahead, by the steps above. No new Pages projects, no new Workers.
- Never commit tokens or secrets. The account ID in `wrangler.toml` is not a secret.
- New repo files that are not part of the site go in `.assetsignore`, or they become public.
- Link to pages with `.html` or clean paths. Both work; clean paths are canonical.

## Intake forms

- Code: `forms.js` (engine) + `forms.css`; each practice page has a `.intake-form` block with its steps in `data-steps`.
- Delivery: FormSubmit to the address in each block's `data-email`.
  - No files: AJAX endpoint `formsubmit.co/ajax/<email>`.
  - With files: a real multipart form post to `formsubmit.co/<email>`, which then sends the visitor to `/thank-you.html`.
- The first submission to a new address sends an activation email to that inbox, and it must be clicked before mail is delivered.
- Uploads are capped at 10 MB total in the browser.
