# Resume Studio (private)

A private page on the portfolio at `/#/studio` for producing role-specific, ATS-friendly LaTeX resumes.

- **Roles:** AI Engineer, ML Engineer, Data Scientist, Software Engineer, Backend Engineer, DevOps Engineer. Templates are in `data.ts`.
- **Edits** are saved in your browser (localStorage), separately for each role. Use "Reset role" to go back to the template.
- **Export:** Compile PDF (pdfLaTeX on texlive.net, opens in a new tab), Open in Overleaf, Download .tex, Copy LaTeX.
- **Job description match:** paste a job post to see which of its skill keywords the resume covers or misses.

## Access

The studio is only built into the site when `VITE_STUDIO_KEY_HASH` is set. Without it, the production build leaves the studio out completely; in `npm run dev` it opens without a passphrase.

1. `npm run studio:hash -- "a long passphrase only you know"`
2. Put the printed `VITE_STUDIO_KEY_HASH=...` line in `.env.local` (gitignored) for local builds, and add it as an environment variable on your host (Vercel: Project Settings > Environment Variables). Then redeploy.
3. Open `https://<your-site>/#/studio` and enter the passphrase.

The passphrase keeps visitors out of the tool. It does not encrypt the resume text, which is the same information the public portfolio already shows.

## Changing content

Edit `data.ts` for permanent changes (new project, new job, new skill). Keep every claim true: templates reorder and reword real experience; they never invent it.
