# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Static marketing site for KubeSkills (kubeskills.com). Plain HTML/CSS/vanilla JS. No package manager, build step, linter config, or tests.

## Commands

```bash
# Local preview. Use a server rather than file://: grow/index.html uses root-absolute asset paths
python3 -m http.server 8080
# then open http://localhost:8080/ and http://localhost:8080/grow/
```

Deploy by uploading the repo contents as-is to any static host. Relative and absolute asset paths both assume the repo root is the web root.

## Git workflow (overrides the global branch/PR conventions)

- Commit directly on `main` and push straight to `origin main`. Do **not** create `feature/*` branches or open or merge PRs for this repo.
- Still show the staged files and the proposed commit message, and get approval before each commit and push.
- `main` has branch protection that requires 1 review, but `enforce_admins` is off. A direct push from the repo admin goes through, and GitHub prints a "bypassed rule violations" notice. That notice is expected.

## Structure

- `index.html` is the homepage. Assets are referenced **relatively** (`./css/...`).
- `grow/index.html` is the GROW landing page (served at `/grow/`). Assets are referenced **root-absolute** (`/css/...`). Any new subdirectory page needs the root-absolute form.
- `css/styles.css` is the only hand-written stylesheet. It opens with the Hallmark stamp comments and a `:root` token block: every colour, font and spacing value goes through a token, with no literals below it. Dark mode is a second token block under `prefers-color-scheme: dark`; there is no toggle. The rest is split into commented sections (`/* Base */`, `/* Controls */`, `/* Navigation */`, `/* Homepage hero */`, `/* Cookie banner */`, `/* Grow page */` and others), and new page-specific styles go in a new section. `bootstrap.min.css` and `line-awesome.min.css` are vendored and must not be edited. The markup still uses Bootstrap's grid and utility classes, so `styles.css` remaps the ones in use (`.text-muted`, `.bg-white`, `.btn-primary`, `.badge` and so on) to the tokens, often with `!important`. A newly used Bootstrap colour utility needs a mapping there or it will ignore dark mode.
- Fonts are self-hosted from `fonts/`: Newsreader for headings, Geist for body, Geist Mono for `<code>` only.
- The nav logo is `images/kubeskills-logo-horizontal-small.svg`, an `<img>` inside `.nav-logo` with `alt="KubeSkills"`. Its height comes from `--logo-height`. That file is a 34 KB copy made for the web from `images/kubeskills-logo-horizontal.svg` (410 KB, the original export, not used by any page): the ring mark is stored once at 256px instead of twice at 1024px, and the white corners behind the navy plate are gone. If the logo changes, regenerate the small copy rather than pointing the nav at a new export.
- The two inline SVG diagrams (`.hero-gradient` on the homepage, `.grow-hero-backdrop` on GROW) take their colours from the tokens through the `.diagram` classes, and are hidden below 992px.
- `js/consent.js` is loaded first in `<head>` on every page, and it is the only place GTM (`GTM-N88FP9P`) is loaded. It exposes `window.kubeskillsConsent` (`get` / `accept` / `decline`) and injects GTM only after consent is `accepted`. **Never add an inline GTM snippet or the GTM `<noscript>` iframe to a page**, because either would load GTM before consent.
- `js/script.js` is shared by all pages. It wraps everything in one `DOMContentLoaded` handler, and each feature checks for its element before running, so the file is safe to load on pages without that markup.

## Cross-page shared markup (duplicated, not templated)

These blocks are copy-pasted into **every** page. A change to one must be repeated in all pages:

- `<script src="…/js/consent.js"></script>` as the first element in `<head>`
- An inline minified **affiliate tracking** script in `<head>`. It reads `?affiliate_code=`, stores it in a 60-day `affiliate_code` cookie, and appends it to every link pointing at `kubeskills.circle.so` or `community.kubeskills.com`.
- The `site-nav` header (Blog / KubeSkills courses / Community / Book a call)
- The footer, including the Linux Foundation trademark line
- The `#cookieBanner` markup (`#cookieAcceptButton`, `#cookieDeclineButton`)
- The Font Awesome 6.5.0 stylesheet from cdnjs, alongside the vendored Line Awesome icons

## Runtime behavior in `js/script.js`

- **Mobile nav:** `.nav-toggle` toggles `.nav-links.is-open` and keeps `aria-expanded` in sync.
- **Scroll reveal:** each `.page-wrapper section > .container` that starts below the first screen gets `.reveal`, then `.is-in` when it enters the viewport. The script adds `.js` to `<html>`, and the hidden state is scoped under it, so nothing is hidden if the script fails. It is skipped under `prefers-reduced-motion: reduce`.
- **Cookie banner:** the visitor's choice is saved to `localStorage["kubeskills-cookie-consent"]` (`accepted` / `declined`). The banner buttons call `kubeskillsConsent.accept()` / `.decline()`. Accepting loads GTM right away, with Consent Mode v2 `default: granted` pushed before `gtm.js`. Declining or ignoring the banner means no request to googletagmanager.com is made.
- **Latest blog card:** on `#latestBlogCard`, the script fetches `/blog-rss.xml` and reads the newest `<item>` from the `blog.kubeskills.com` RSS feed. That path only exists on Netlify, where `_redirects` proxies it to `https://blog.kubeskills.com/rss.xml` (the feed sends no CORS headers, and Hashnode's GraphQL API has required a paid plan since May 2026). It fills the `data-blog-*` attribute hooks (`-loading`, `-date`, `-title`, `-excerpt`, `-cover`, `-link`). If the request fails, which it always does under `python3 -m http.server`, the card adds `.is-fallback`, hides the cover, date and post button, and links the blog root. Keep those `data-blog-*` attributes when editing the card markup.

## Positioning and Linux Foundation rules

The homepage sells team training to engineering managers, platform and SRE leads, and training managers. The community stays as a secondary "For engineers" path. The primary action on every page is "Book a call", which links to `https://cal.com/kubeskills/quick-chat`.

KubeSkills is a Linux Foundation Authorized Training Partner (ATP). When editing copy:

- Refer to the company as "KubeSkills, an Authorized Training Partner of The Linux Foundation". Never "accredited", "approved", "exclusive", "authorized by", "vetted by", "official Linux Foundation training", "partnered with" or "backed by", or any similar wording.
- The Linux Foundation and CNCF issue the CKA, CKAD and CKS certifications. KubeSkills prepares teams for them and never issues them.
- Always name a Linux Foundation course by its code, ideally followed by the full name: "LFS458: Kubernetes Administration". The name alone is not allowed. List only the courses the instructor is approved to teach (LFD459, LFS458, LFS460 and LFWS313 as of November 2026), and never imply the whole Linux Foundation catalog. Chad M. Crowell is the only authorized instructor, and is written as "Chad M. Crowell, Linux Foundation Authorized Instructor for LFD459, LFS458, LFS460, and LFWS313".
- Make it clear which courses come from the Linux Foundation catalog, and never present them as proprietary or exclusive to KubeSkills.
- KubeSkills' own courses must be labelled as KubeSkills courses, not Linux Foundation courses, and carry no Linux Foundation logo.
- The ATP badge is `images/LF_AuthorizedTrainingPartner_Web.png`, shown in the homepage's `#training-partner` section on a plate (`--color-badge-plate`) that stays light in dark mode, because the artwork is dark on transparent. Use only that official file, unmodified: no redrawing, recolouring, cropping or restyling. KubeSkills branding stays more prominent than any Linux Foundation mark.
- The ATP agreement defers to linuxfoundation.org/brand-guidelines and linuxfoundation.org/legal/trademark-usage. The footer trademark notice follows the example there; "The Linux Foundation" is the full form for a first reference.
- The agreement lists `kubeskills.com` as the only domain for marketing Linux Foundation courses. A new domain, or a link to another site that markets or sells courses, needs written approval from The Linux Foundation first. The Linux Foundation has confirmed that linking to `community.kubeskills.com/courses` is fine (November 2026).
- Testimonials about KubeSkills' own courses stay in the community section, labelled as not about Linux Foundation courses.
- The agreement PDF and the testimonial source images in the repo root are git-ignored. The repo root is the web root, so never commit them.
- Do not publish prices, partner costs, or any number, logo or testimonial that has not been supplied. Mark a gap as `[NEEDS DATA: ...]`.
- No hype words ("#1", "unlock", "level up", "supercharge", "revolutionary") and no em dashes in copy.

## External integrations

- Newsletter signup is a ConvertKit embed (`ck.page` script, `data-uid="024ce68ad3"`) in the homepage hero.
- The community and courses run on Circle (`community.kubeskills.com`), and the blog runs on Hashnode (`blog.kubeskills.com`). The privacy policy is linked at `https://kubeskills.com/privacy`, but no such page exists in this repo.
