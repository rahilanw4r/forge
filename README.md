# Forge

A focused, browser-based AI development workspace. Bring your own model API key, chat with an AI coding assistant, and work in a clean editor-inspired environment.

## Current status

Forge is an early, deployable foundation:
- Minimal ChatGPT-inspired interface.
- BYOK settings for OpenAI-compatible providers (OpenAI, OpenRouter, Groq, DeepSeek, Mistral and custom endpoints).
- Browser-side chat requests.
- Starter code workspace with editable code, file navigation and a terminal-status panel.
- Responsive layout and Vercel/Netlify-compatible Next.js setup.

## Run locally

Requirements: Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

### Vercel
Import this repository into Vercel. Framework preset: Next.js. Build command: `npm run build`. No environment variables are required for the current BYOK prototype.

### Netlify
Import the repository into Netlify and use the Next.js runtime/plugin. Build command: `npm run build`. Publish directory is managed by the Next.js adapter; do not set it to the source directory.

## API key handling

The current prototype stores a user's provider key in that browser's localStorage and sends requests directly from the browser to the selected provider. The key is not sent to a Forge backend because there is no Forge backend in this release. This is BYOK convenience, not hardened secret storage: browser extensions, scripts running in the same origin, or anyone with access to the browser profile may be able to access it. Do not use shared devices. Clear the key from Settings when finished.

Provider availability, CORS support, model names, quotas and pricing are controlled by each provider and may change. Custom endpoints must support the OpenAI Chat Completions API shape and browser CORS.

## Important limitations

This is not yet a full cloud IDE. The editor is a local in-browser starter editor; files are not persisted as a real project, terminal commands are not executed, and GitHub OAuth, repository cloning, sandboxed execution, live preview, agentic file operations and streaming responses are not implemented yet. The interface labels these boundaries rather than pretending those capabilities exist.

## Roadmap

1. Persistent project filesystem and real editor integration.
2. Provider adapters, streaming responses and robust error handling.
3. Agent tool loop with explicit approval and visible file diffs.
4. Isolated execution containers and live preview.
5. GitHub App/OAuth, repository import and Git workflows.
6. Checkpoints, project history and collaboration.

## License

MIT
