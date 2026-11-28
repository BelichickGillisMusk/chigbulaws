# How chigbulaws.com gets deployed

Checked on 2026-11-28. Keep this file current whenever the deploy setup changes.

## The one production path

| Piece | Value |
|---|---|
| Repo and branch | `BelichickGillisMusk/chigbulaws`, branch `master` |
| Build step | None. It's a plain static site; the repo root is the site. |
| What gets uploaded | Everything in the repo root except what `.assetsignore` lists |
| Cloudflare target | Worker **`chigbulaws`** (Workers Static Assets), config in `wrangler.toml` |
| What triggers a deploy | A push or merge to `master` runs `.github/workflows/deploy-worker.yml`, which runs `npx wrangler deploy` |
| Manual deploy | GitHub > Actions > "Deploy chigbulaws to Cloudflare Workers" > Run workflow |
| Routing | `html_handling = "auto-trailing-slash"`: `/about` serves `about.html`, `/about.html` redirects to `/about`, `/blog/` serves `blog/index.html` |
| Missing pages | `not_found_handling = "404-page"` serves `404.html` with a real 404 status |
| Old Squarespace links | `_redirects` (clean-URL targets) |

The two Cloudflare **Pages** workflows (`deploy.yml`, `deploy-cloudflare.yml`) are manual-only fallbacks. Don't use them for production.

## Why merged changes weren't reaching the live site (found 2026-11-28)

1. **Every GitHub deploy failed.** All three deploy workflows failed on the Nov 26 push of PR #36 (and on earlier pushes), because the repo has no `CLOUDFLARE_API_TOKEN` secret and no `CLOUDFLARE_ACCOUNT_ID` variable or secret. `deploy.yml` also points at `cloudflare/pages-action`, which GitHub can no longer find. So nothing merged on GitHub was ever deployed by GitHub.
2. **The live site is an older upload made outside GitHub.** In late November chigbulaws.com was missing `forms.js`, `404.html` and `estate-planning.html`, and it served the homepage for any unknown path. That matches neither `master` nor this Worker config. A Cloudflare **Pages** project serves the homepage for unknown paths when it has no `404.html`, so the live site is most likely an earlier direct upload (wrangler or the dashboard) to a Pages project, left over from the move off Squarespace.
3. **Path setting.** `wrangler.toml` had `html_handling = "none"`, which serves exact file paths only. `_redirects` sends old Squarespace URLs to clean paths like `/about`, so with `none` those redirects would land on the 404 page. Changed to the default `auto-trailing-slash` (2026-11-28).

## One-time fix (account owner, in the dashboards)

1. **Cloudflare:** My Profile > API Tokens > Create Token > "Edit Cloudflare Workers" template, limited to the account that owns chigbulaws.com.
2. **GitHub:** repo Settings > Secrets and variables > Actions:
   - Secret `CLOUDFLARE_API_TOKEN` = that token
   - Variable `CLOUDFLARE_ACCOUNT_ID` = the account ID already in `wrangler.toml`
3. **Cloudflare:** Workers & Pages. Find which project currently holds the custom domain `chigbulaws.com` (and `www`). Move the domain to the Worker `chigbulaws` (Settings > Domains & Routes), and remove it from any old Pages project. Also check what the Worker `bgchigbulaws` is for.
4. **Cloudflare DNS:** confirm no records still point at Squarespace.
5. **GitHub:** Actions > "Deploy chigbulaws to Cloudflare Workers" > Run workflow.
6. **Check live:** `/forms.js` returns JavaScript, `/estate-planning` loads, `/thank-you` loads, and a made-up path shows the 404 page.

## Rules

- Deploy only by merging to `master`. No direct uploads, no new Pages projects, no second Worker.
- Never commit tokens or secrets. The account ID in `wrangler.toml` is not a secret.
- New repo files that are not part of the site go in `.assetsignore`, or they become public.
- Link to pages with `.html` or clean paths. Both work; clean paths are canonical.
- `src/index.ts` (an R2-serving Worker) is **not** used. `wrangler.toml` has no `main`, so production is assets-only.

## Intake forms

- Code: `forms.js` (engine) + `forms.css`; each practice page has a `.intake-form` block with its steps in `data-steps`.
- Delivery: FormSubmit to the address in each block's `data-email`.
  - No files: AJAX endpoint `formsubmit.co/ajax/<email>`.
  - With files: a real multipart form post to `formsubmit.co/<email>`, which then sends the visitor to `/thank-you.html`.
- The first submission to a new address sends an activation email to that inbox, and it must be clicked before mail is delivered.
- Uploads are capped at 10 MB total in the browser.
