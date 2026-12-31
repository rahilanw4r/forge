<h1 align="center"><img src=".github/assets/header.svg" width="100%" alt="Forge: An AI coding workspace in the browser" /></h1>

Forge is a browser-based AI coding workspace designed around a central code editor, repository explorer, and assistant panel.

## Start here

**Use it**

Run it locally or deploy your own copy.

**Get the code**

```bash
git clone https://github.com/rahilanw4r/forge.git
cd forge
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Needs Node.js 20.9 or newer.

## Current implementation

- BYOK chat for supported AI providers.
- Light/dark theme preference.
- GitHub OAuth foundation with server-side, HTTP-only signed session cookies.
- List accessible GitHub repositories, create a private repository, browse its repository file tree, open text files, edit the active file, and commit changes back to the selected branch.
- AI requests include the active repository/file context. When the assistant returns a complete fenced replacement file, Forge applies it to the central editor as an unsaved change; use **Save** to commit it to GitHub.

## Configure GitHub connection

1. Create a GitHub OAuth App at [GitHub Developer Settings](https://github.com/settings/developers).
2. Set the homepage URL to your deployed Forge domain.
3. Set the authorization callback URL to `https://YOUR-DOMAIN/api/github/callback`.
4. Add these environment variables in Netlify (Site configuration → Environment variables):

   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
   - `GITHUB_SESSION_SECRET` — use a cryptographically random value of at least 32 characters (for example, `openssl rand -base64 48`).

5. Redeploy the site. Then select **Connect GitHub** inside Forge and authorize the requested `repo` and `read:user` scopes.

For the current Netlify deployment, the callback URL should be `https://openforgeide.netlify.app/api/github/callback`. Do not commit real credentials to the repository.

## Run locally

Requirements: Node.js 20.9+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## AI provider keys

Provider API keys are still stored in browser localStorage and sent directly from the browser to the selected provider. This is convenient BYOK handling, not hardened secret storage. Do not use shared browser profiles. Provider CORS policies, model availability, quotas and pricing are controlled by each provider and can change.

## Explicit limitations

Forge is not yet equivalent to VS Code or Antigravity. The current editor is a basic text editor, not Monaco; repository files are shown as a flat path list rather than a fully expandable tree; the terminal does not execute commands; there is no isolated runtime, live preview, multi-file agent patching, diff approval workflow, streaming, branch switching, pull-request workflow or conflict resolution. These require additional implementation and, for code execution, a separately secured sandbox runtime. The UI must not represent those capabilities as available until they are implemented and tested.

## Deploy

Netlify should use the Next.js runtime with `npm run build`. Do not set the publish directory to the source directory.

## License

MIT

<p align="center"><img src=".github/assets/footer.svg" width="100%" alt="Made by Rahil Anwar" /></p>
