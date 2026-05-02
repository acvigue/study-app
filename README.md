# CS381 Final Exam Prep

A study app with flashcards, AI-generated practice problems, and AI-graded word problems for algorithms exam prep. Built with Vite + React, deployed via Vercel serverless functions for Anthropic API proxying.

## Features

- **11 flashcard decks** with LaTeX-rendered content (sums, recurrences, classification, reductions, graph theory T/F, amortized analysis, randomization, matchings, SAT variants, flow/cuts, algorithms)
- **Practice mode** with AI-generated short-answer problems and AI grading
- **Word problem mode** with AI grading on a 0-10 scale
- **5-hint progressive system** for both practice and word problems
- **Per-topic accuracy tracking** persisted in browser localStorage
- **MathJax** for proper math rendering throughout

## Local development

Requires Node 18+ and [pnpm](https://pnpm.io).

```bash
# Install pnpm if you don't have it
npm install -g pnpm

# Install dependencies
pnpm install

# Set up your API key
cp .env.example .env.local
# Edit .env.local with your real Anthropic API key

# Run the dev server
pnpm dev
```

Then open http://localhost:5173.

**Note:** The Vercel serverless function in `api/claude.js` will only work in production (or when running `vercel dev` locally). For pure `pnpm dev`, the AI features (problem generation, grading, hints) won't work — only the flashcards will function. To test the full app locally, use `vercel dev` instead (see below).

### Running the full stack locally with Vercel CLI

```bash
# Install Vercel CLI if you don't have it
npm install -g vercel

# Run the full stack (Vite frontend + serverless functions)
vercel dev
```

This serves both the frontend and `/api/claude` correctly on a single port.

## Deploying to Vercel

### Option 1: Connect GitHub repo (recommended)

1. Push this project to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) and click "Add New Project".
3. Import the repo. Vercel auto-detects Vite.
4. Before deploying, go to **Settings → Environment Variables** and add:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** your API key from [console.anthropic.com](https://console.anthropic.com)
   - **Environment:** Production, Preview, Development (check all)
5. Deploy.

### Option 2: Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy (first run will prompt for project setup)
vercel

# Set the environment variable
vercel env add ANTHROPIC_API_KEY

# Deploy to production
vercel --prod
```

## Architecture notes

- **Frontend:** Vite + React + Tailwind CSS, single-page app in `src/StudyApp.jsx`.
- **API proxy:** `api/claude.js` is a Vercel serverless function that holds the Anthropic API key and forwards requests. The browser never sees the key.
- **State persistence:** scores are stored in browser `localStorage` under the key `study_scores`. To reset, run `localStorage.removeItem("study_scores")` in the browser console.
- **Math rendering:** MathJax 3 is loaded from a CDN at runtime; the `RichText` component triggers re-typesetting whenever content changes.

## Cost considerations

The Anthropic API is pay-as-you-go. Each problem generation or grading call uses ~500-1500 tokens. With Claude Sonnet 4.5 at $3/$15 per million input/output tokens, expect roughly **$0.001-$0.005 per practice problem** and **~$0.01 per word problem grading**. A full study session of 100 practice problems should cost well under $1.

If you want to control spend, you can:

- Set a billing limit in the Anthropic console.
- Modify `api/claude.js` to enforce per-IP rate limits (Vercel KV or similar).
- Switch to a cheaper model like `claude-haiku-4-5` by editing the `model` field in the proxy function.

## Customization

- **Add flashcard decks:** edit `FLASHCARD_DECKS` near the top of `src/StudyApp.jsx`.
- **Add practice problem types:** edit `PROBLEM_TEMPLATES` and add a corresponding prompt in `buildGenerationPrompt`.
- **Tweak grading rubrics:** edit the prompts inside the `submitAnswer` functions in `PracticeView` and `WordProblemsView`.
- **Restyle:** the design uses Tailwind utility classes; modify directly in JSX or extend `tailwind.config.js`.

## License

For personal use. Don't commit your API key.
