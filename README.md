# iomz.github.io

Personal static site built with Astro, TypeScript, Markdown, and plain CSS.

## Requirements

- Node.js 24 (Astro requires Node.js 22.12 or newer)
- npm

## Local development

```bash
npm install
npm run dev
```

Astro serves the site at `http://localhost:4321` by default.

## Production build

```bash
npm run build
npm run preview
```

Build writes static files to `dist/`.
Build command also runs Astro type/content checks and verifies expected routes plus internal links.

## Content

Posts live in `src/content/posts/` and authored pages live in `src/content/pages/`.
Both use Astro Content Layer API configured in `src/content.config.ts`.

Create post named `YYYY-MM-DD-slug.md` with this frontmatter:

```yaml
---
title: "Post title"
categories:
  - Category
tags:
  - Tag
locale: "en-US"
---
```

Post dates and route slugs come from filenames.
For example, `2026-08-19-example.md` builds as `/posts/example/`.

## Timeline

The home page timeline combines three sources:

- Posts, from `src/content/posts/`.
- Presentations, research and advising, read from the year sections in `src/content/pages/about.md`.
- Code, from the snapshot in `src/data/repos.json`.

Add a work below its `## YYYY` heading, with a label such as `[Talk]`, `[Paper]` or `[Lecture]`:

```markdown
[Lecture] **"Title"** at Venue

- [Slides](https://example.com/slides.pdf)
```

Channels and the labels they accept are defined in `src/config.ts`.
The build fails when a label belongs to no channel.
Amplitude reflects post length, number of linked materials, or number of commits.

## Deployment

Pushes to `main` run `.github/workflows/deploy.yml`.
Official Astro and GitHub Pages actions install dependencies, build static site, upload `dist/`, and deploy it to `https://iomz.github.io`.
