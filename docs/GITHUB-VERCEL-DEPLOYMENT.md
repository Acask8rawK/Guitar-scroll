# Publish Aster One to GitHub and Vercel

This guide starts from the current local project: a clean Git repository on `master`, with no GitHub remote configured yet.

## Copy-paste project details

### Portfolio title

```text
Aster One — Inside the Guitar
```

### Short portfolio description

```text
A scroll-driven look inside an acoustic guitar. I built it with Next.js, Canvas, GSAP, and Lenis, using 240 frames to take the instrument from assembled to exploded.
```

### GitHub repository description

```text
A scroll-driven acoustic guitar teardown built with Next.js, Canvas, GSAP, ScrollTrigger, and Lenis.
```

### Suggested repository and Vercel project name

```text
aster-one-guitar-scroll
```

### Suggested GitHub topics

```text
nextjs, typescript, tailwindcss, gsap, scrolltrigger, lenis, canvas-animation, scroll-animation, creative-development
```

---

## Before publishing

Open Git Bash, PowerShell, or a terminal in the project root:

```text
C:\Users\acask8rawk\Documents\JSC STUFF\Coba-Animate\guitar-scroll
```

Confirm the project is ready:

```bash
git status
npm install
npm test
npm run lint
npm run typecheck
npm run build
```

Expected result:

- `git status` says the working tree is clean.
- 44 tests pass.
- Lint, TypeScript, and the production build complete successfully.

The app does not currently require environment variables.

> The provided frames contain a visible Veo watermark. Replace them with licensed, watermark-free assets before presenting this as finished commercial work. Keeping them temporarily for a personal development showcase is a decision you should make based on your rights to the source material.

---

# Part 1: Create the GitHub repository

## Step 1 — Create an empty repository on GitHub

1. Go to [https://github.com/new](https://github.com/new).
2. Set **Repository name** to:

   ```text
   aster-one-guitar-scroll
   ```

3. Paste this into **Description**:

   ```text
   A scroll-driven acoustic guitar teardown built with Next.js, Canvas, GSAP, ScrollTrigger, and Lenis.
   ```

4. Choose **Public** so the repository can be used in your portfolio.
5. Leave these options unchecked because the local project already contains them:
   - Add a README file
   - Add `.gitignore`
   - Choose a license
6. Click **Create repository**.

GitHub will show a repository URL similar to:

```text
https://github.com/YOUR_USERNAME/aster-one-guitar-scroll.git
```

## Step 2 — Rename the local default branch to `main`

The local branch is currently named `master`. Rename it to the modern GitHub default:

```bash
git branch -M main
```

## Step 3 — Connect the local repository to GitHub

Replace `YOUR_USERNAME` with your GitHub username:

```bash
git remote add origin https://github.com/YOUR_USERNAME/aster-one-guitar-scroll.git
```

Confirm the remote:

```bash
git remote -v
```

You should see `origin` listed for fetch and push.

## Step 4 — Push the project

```bash
git push -u origin main
```

If GitHub requests authentication, sign in through the browser or use a Personal Access Token instead of a password.

After the push finishes, refresh the GitHub repository page. You should see the source, tests, documentation, and `public/frames/guitar` assets.

## Optional: create the repository with GitHub CLI

If the `gh` CLI is installed, the web steps can be replaced with:

```bash
git branch -M main
gh auth login
gh repo create aster-one-guitar-scroll --public --source=. --remote=origin --push
```

Do not run both approaches. Use either the GitHub website or GitHub CLI.

---

# Part 2: Improve the GitHub showcase page

## Add repository details

On the repository page:

1. Find the **About** panel on the right.
2. Click the gear icon.
3. Add the short repository description.
4. After Vercel is live, paste the production URL into **Website**.
5. Add the suggested topics from the top of this guide.

## Add a project screenshot later

A strong repository page should show the hero and one mid-scroll frame. Save screenshots in a folder such as:

```text
public/showcase/
```

Then add them to the project README. Avoid committing Playwright scratch folders or temporary browser captures.

---

# Part 3: Deploy with the Vercel dashboard

Git integration is the easiest option for a showcase project because every future push creates a new deployment automatically.

## Step 1 — Sign in to Vercel

1. Go to [https://vercel.com](https://vercel.com).
2. Click **Log In**.
3. Continue with GitHub.
4. Give Vercel permission to access the new repository.

## Step 2 — Import the GitHub repository

1. From the Vercel dashboard, click **Add New…**.
2. Choose **Project**.
3. Find `aster-one-guitar-scroll` in the repository list.
4. Click **Import**.

If the repository is missing, click **Adjust GitHub App Permissions** and allow access to it.

## Step 3 — Review project settings

Use these values:

| Setting | Value |
| --- | --- |
| Project Name | `aster-one-guitar-scroll` |
| Framework Preset | Next.js |
| Root Directory | `./` |
| Build Command | `npm run build` or leave as detected |
| Install Command | `npm install` or leave as detected |
| Output Directory | Leave as detected |
| Environment Variables | None required |

Leave the Node.js version at Vercel's current default. The project's `engines.node` range supports modern Node.js 20, 22, and 24 releases used by the installed tooling.

## Step 4 — Deploy

Click **Deploy**.

Vercel will:

1. Clone the GitHub repository.
2. Install dependencies.
3. Run the Next.js production build.
4. Publish the site to a stable `.vercel.app` URL.

The first build may take a little longer because the repository contains 240 image frames.

When the deployment finishes, click **Visit**.

Your URL will look similar to:

```text
https://aster-one-guitar-scroll.vercel.app
```

---

# Part 4: Verify the live deployment

Check the deployed site on both desktop and mobile.

## Basic checks

- The hero fits inside the opening viewport.
- The first guitar frame appears immediately.
- Scrolling pins the guitar section.
- The guitar progresses from frame 1 to frame 240.
- Story text changes independently from the centered guitar.
- The pinned section releases into the three feature cards.
- The CTA links work.
- No horizontal scrolling appears on mobile.

## Browser checks

Open the browser developer tools:

1. Open the **Console** tab and confirm there are no application errors.
2. Open the **Network** tab.
3. Filter by:

   ```text
   frame-
   ```

4. Scroll through the page and confirm the frame requests return `200`.
5. Test a mobile viewport such as `390 × 844`.
6. Enable reduced motion in your operating system or browser and confirm the sequence becomes a static final view instead of a pinned animation.

## Check the social preview image

Open:

```text
https://YOUR-PROJECT.vercel.app/opengraph-image
```

It should return a 1200 × 630 PNG image.

## Check deployment logs

From the project root, after installing the Vercel CLI:

```bash
vercel inspect https://YOUR-PROJECT.vercel.app
vercel logs https://YOUR-PROJECT.vercel.app
```

You can also view build and runtime logs from the Vercel dashboard under **Deployments**.

---

# Part 5: Set the production URL in metadata

The project intentionally does not invent a production URL. Once Vercel gives you a stable address, update `src/app/layout.tsx`.

Inside the existing `metadata` object, add your actual URL:

```ts
export const metadata: Metadata = {
  metadataBase: new URL("https://aster-one-guitar-scroll.vercel.app"),
  alternates: {
    canonical: "/",
  },
  // Keep the existing title, description, Open Graph, Twitter, and robots fields.
};
```

Replace the example URL if Vercel assigns a different name or if you add a custom domain.

Then publish the metadata update:

```bash
git add src/app/layout.tsx
git commit -m "chore: set production site URL"
git push
```

Vercel will automatically create and promote the new production deployment from `main`.

---

# Part 6: Optional deployment with Vercel CLI

The dashboard approach above is recommended for the first deployment. If you prefer the CLI, install it first:

```bash
npm install -g vercel
```

Sign in:

```bash
vercel login
```

From the project root, link or create the Vercel project:

```bash
vercel link
```

Create a preview deployment:

```bash
vercel
```

After checking the preview URL, explicitly deploy to production:

```bash
vercel --prod
```

`vercel --prod` updates the public production URL, so only run it when the preview is ready.

---

# Part 7: Publish future updates

After changing the project:

```bash
git status
git add .
git commit -m "describe the change here"
git push
```

Vercel's Git integration will automatically:

- Create preview deployments for non-production branches.
- Create a production deployment when `main` is updated.

For a safer feature workflow:

```bash
git switch -c feature/your-change
# Make and test the change.
git add .
git commit -m "feat: describe your change"
git push -u origin feature/your-change
```

Open a Pull Request on GitHub. Vercel will attach a preview URL to the Pull Request. Merge it into `main` after reviewing the preview.

---

# Part 8: Optional custom domain

1. Open the Vercel project.
2. Go to **Settings → Domains**.
3. Enter a domain you own.
4. Follow Vercel's DNS instructions.
5. After the domain works, update `metadataBase` and the canonical URL to use it.

---

# Final checklist

- [ ] Local tests, lint, typecheck, and build pass.
- [ ] GitHub repository is public.
- [ ] Local branch is renamed to `main`.
- [ ] `origin` points to the GitHub repository.
- [ ] Source is pushed to GitHub.
- [ ] Vercel project imports the correct repository.
- [ ] Framework is detected as Next.js.
- [ ] Production deployment is live.
- [ ] Desktop and mobile scroll experiences work.
- [ ] All frame requests succeed.
- [ ] `/opengraph-image` loads.
- [ ] Production URL is added to `metadataBase`.
- [ ] GitHub About section includes the live URL and topics.
- [ ] Watermarked frames are replaced before presenting the project as production-ready commercial work.
