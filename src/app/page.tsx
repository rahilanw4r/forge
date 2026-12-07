"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bot, Check, ChevronDown, ChevronRight,
  Code2, Command, Copy, File, FileCode2, Folder, FolderOpen, Github, Globe2,
  LoaderCircle, Menu, MessageSquare, MoreHorizontal, PanelLeftClose, Plus,
  Settings2, ShieldCheck, Sparkles, Sun, Moon, Terminal, X, Zap
} from "lucide-react";

type Provider = { id: string; name: string; base: string; models: string[]; hint: string; protocol?: "openai" | "gemini" | "anthropic" };
const PROVIDERS: Provider[] = [
  { id: "openai", name: "OpenAI / ChatGPT", base: "https://api.openai.com/v1", models: ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-6-luna", "gpt-5.6-sol", "gpt-5.5", "gpt-5.4-mini"], hint: "platform.openai.com/api-keys" },
  { id: "google", name: "Google Gemini", base: "https://generativelanguage.googleapis.com/v1beta", protocol: "gemini", models: ["gemini-3.1-pro-preview", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-2.5-pro", "gemini-2.5-flash"], hint: "aistudio.google.com/app/apikey" },
  { id: "anthropic", name: "Anthropic Claude", base: "https://api.anthropic.com/v1", protocol: "anthropic", models: ["claude-sonnet-4-5", "claude-opus-4-1", "claude-haiku-4-5"], hint: "console.anthropic.com/settings/keys" },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", models: ["openai/gpt-6.2-astra", "google/gemini-3.8-flash", "anthropic/claude-sonnet-4-5", "deepseek/deepseek-chat"], hint: "openrouter.ai/keys" },
  { id: "xai", name: "xAI Grok", base: "https://api.x.ai/v1", models: ["grok-4", "grok-3", "grok-3-mini"], hint: "console.x.ai" },
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", models: ["openai/gpt-oss-120b"], hint: "console.groq.com/keys" },
  { id: "deepseek", name: "DeepSeek", base: "https://api.deepseek.com/v1", models: ["deepseek-chat", "deepseek-reasoner"], hint: "platform.deepseek.com/api_keys" },
  { id: "mistral", name: "Mistral", base: "https://api.mistral.ai/v1", models: ["mistral-small-latest", "mistral-large-latest", "codestral-latest"], hint: "console.mistral.ai/api-keys" },
  { id: "together", name: "Together AI", base: "https://api.together.xyz/v1", models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "deepseek-ai/DeepSeek-V3"], hint: "api.together.ai/settings/api-keys" },
  { id: "fireworks", name: "Fireworks AI", base: "https://api.fireworks.ai/inference/v1", models: ["accounts/fireworks/models/llama-v3p3-70b-instruct"], hint: "fireworks.ai/account/api-keys" },
  { id: "cerebras", name: "Cerebras", base: "https://api.cerebras.ai/v1", models: ["llama-3.3-70b", "gpt-oss-120b"], hint: "cloud.cerebras.ai" },
  { id: "custom", name: "Custom OpenAI-compatible", base: "", models: ["default"], hint: "Your OpenAI-compatible API endpoint" }
];
type ChatMessage = { role: "user" | "assistant"; content: string };
const starterFiles = [
  { name: "src", type: "folder" }, { name: "app.tsx", type: "file" },
  { name: "package.json", type: "file" }, { name: "README.md", type: "file" }
];
const starterCode = `// Welcome to Forge
// Your workspace is ready.

export default function App() {
  return (
    <main>
      <h1>Hello, world.</h1>
      <p>Start building something great.</p>
    </main>
  );
}`;

export default function Home() {
  const [view, setView] = useState<"home" | "workspace">("home");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [providerId, setProviderId] = useState("openrouter");
  const [model, setModel] = useState("openai/gpt-6-luna");
  const [openRouterModels, setOpenRouterModels] = useState<string[]>([]);
  const [groqModels, setGroqModels] = useState<string[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [customBase, setCustomBase] = useState("");
  const [saved, setSaved] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState(starterCode);
  const [activeFile, setActiveFile] = useState("app.tsx");
  const [showTerminal, setShowTerminal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notice, setNotice] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const currentProvider = useMemo(() => PROVIDERS.find(p => p.id === providerId) ?? PROVIDERS[0], [providerId]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("forge.theme");
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
  }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("forge.settings");
      if (raw) {
        const data = JSON.parse(raw);
        setProviderId(data.providerId || "openrouter");
        setModel(data.model === "google/gemini-2.0-flash-exp:free" || !data.model ? "openai/gpt-6-luna" : data.model);
        setApiKey(data.apiKey || "");
        setCustomBase(data.customBase || "");
      }
    } catch { /* Ignore invalid local settings. */ }
  }, []);
  useEffect(() => {
    if (providerId === "groq" && settingsOpen && apiKey.trim()) {
      let cancelled = false;
      setCatalogLoading(true);
      fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${apiKey.trim()}` } })
        .then(async response => {
          if (!response.ok) throw new Error(`Groq model catalogue unavailable (${response.status})`);
          return response.json();
        })
        .then(data => {
          if (cancelled) return;
          const ids = (data?.data ?? []).filter((item: { id?: string; active?: boolean }) => typeof item.id === "string" && item.active !== false).map((item: { id: string }) => item.id);
          setGroqModels(ids);
          if (ids.length && !ids.includes(model)) setModel(ids.includes("openai/gpt-oss-120b") ? "openai/gpt-oss-120b" : ids[0]);
        })
        .catch(() => { if (!cancelled) setNotice("Could not load Groq models. Check the API key, or enter an exact model ID manually."); })
        .finally(() => { if (!cancelled) setCatalogLoading(false); });
      return () => { cancelled = true; };
    }
    if (providerId !== "openrouter" || !settingsOpen) return;
    let cancelled = false;
    setCatalogLoading(true);
    fetch("https://openrouter.ai/api/v1/models")
      .then(async response => {
        if (!response.ok) throw new Error(`Model catalogue unavailable (${response.status})`);
        return response.json();
      })
      .then(data => {
        if (cancelled) return;
        const ids = (data?.data ?? [])
          .filter((item: { id?: string; architecture?: { output_modalities?: string[] } }) =>
            typeof item.id === "string" && (!item.architecture?.output_modalities || item.architecture.output_modalities.includes("text")))
          .map((item: { id: string }) => item.id);
        setOpenRouterModels(ids);
        if (ids.length && !ids.includes(model)) {
          setModel(ids.includes("openai/gpt-6-luna") ? "openai/gpt-6-luna" : ids[0]);
        }
      })
      .catch(() => { if (!cancelled) setNotice("Could not refresh OpenRouter models. You can still enter a model ID manually."); })
      .finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, [providerId, settingsOpen, apiKey]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  function toggleTheme() {
    setTheme(current => {
      const next = current === "light" ? "dark" : "light";
      localStorage.setItem("forge.theme", next);
      return next;
    });
  }
  function saveSettings() {
    localStorage.setItem("forge.settings", JSON.stringify({ providerId, model, apiKey, customBase }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }
  function chooseProvider(id: string) {
    const next = PROVIDERS.find(p => p.id === id)!;
    setProviderId(id);
    setModel(next.models[0]);
  }
  async function sendMessage(text = prompt) {
    const value = text.trim();
    if (!value || busy) return;
    if (!apiKey.trim()) { setSettingsOpen(true); setNotice("Add an API key to start chatting."); return; }
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: value }];
    setMessages(nextMessages);
    setPrompt("");
    setBusy(true);
    setNotice("");
    try {
      const base = (providerId === "custom" ? customBase : currentProvider.base).replace(/\/$/, "");
      if (!base) throw new Error("Add your API endpoint in settings.");
      const systemPrompt = "You are Forge, a precise software engineering assistant. Help users design, write, debug and explain code. Return complete usable code when asked. Be concise and practical.";
      let endpoint = `${base}/chat/completions`;
      let headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${apiKey.trim()}` };
      let body: Record<string, unknown>;
      if (currentProvider.protocol === "gemini") {
        endpoint = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
        headers = { "Content-Type": "application/json" };
        body = { systemInstruction: { parts: [{ text: systemPrompt }] }, contents: nextMessages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })) };
      } else if (currentProvider.protocol === "anthropic") {
        endpoint = `${base}/messages`;
        headers = { "Content-Type": "application/json", "x-api-key": apiKey.trim(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
        body = { model, max_tokens: 4096, system: systemPrompt, messages: nextMessages.map(m => ({ role: m.role, content: m.content })) };
      } else {
        body = { model, messages: [{ role: "system", content: systemPrompt }, ...nextMessages], stream: false };
      }
      const response = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || data?.message || data?.error || `Request failed (${response.status})`);
      const answer = currentProvider.protocol === "gemini"
        ? data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("")
        : currentProvider.protocol === "anthropic"
          ? data?.content?.filter((p: { type?: string }) => p.type === "text").map((p: { text?: string }) => p.text || "").join("")
          : data?.choices?.[0]?.message?.content;
      if (!answer) throw new Error("The provider returned an empty response. Check that the selected model supports text chat.");
      setMessages([...nextMessages, { role: "assistant", content: typeof answer === "string" ? answer : JSON.stringify(answer) }]);
    } catch (error) {
      setMessages([...nextMessages, { role: "assistant", content: `I couldn't complete that request. ${error instanceof Error ? error.message : "Unknown error"}\n\nCheck your provider, model, API key and available quota in Settings.` }]);
    } finally { setBusy(false); }
  }
  function startWorkspace() { setView("workspace"); }
  function copyCode() { navigator.clipboard?.writeText(code); setNotice("Code copied."); window.setTimeout(() => setNotice(""), 1600); }

  return (
    <main className="app-shell" data-theme={theme}>
      {view === "home" ? (
        <div className="home-layout">
          <header className="topbar">
            <button className="brand" onClick={() => setView("home")} aria-label="Forge home"><span className="brand-mark"><Zap size={17} fill="currentColor" /></span><span>forge</span></button>
            <div className="top-actions">
              <button className="top-link" onClick={startWorkspace}><Code2 size={16}/> Workspace</button>
              <button className="icon-button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}</button>
              <button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Settings"><Settings2 size={18}/></button>
              <a className="icon-button" href="https://github.com/rahilanw4r/forge" target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={18}/></a>
            </div>
          </header>
          <section className="hero">
            <div className="hero-eyebrow"><span className="status-dot"/> YOUR AI DEVELOPMENT SPACE</div>
            <h1>What are we<br/><span>building today?</span></h1>
            <p className="hero-subtitle">One workspace. Your models. Your code.</p>
            <div className="composer home-composer">
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} placeholder="Ask Forge to build, explain or debug something..." rows={3}/>
              <div className="composer-bottom">
                <button className="composer-tool" onClick={() => setSettingsOpen(true)}><span className="provider-dot"/> {currentProvider.name} <ChevronDown size={13}/></button>
                <div className="composer-right"><span className="hint">Shift + Enter for new line</span><button className="send-button" onClick={() => void sendMessage()} disabled={!prompt.trim() || busy} aria-label="Send message">{busy ? <LoaderCircle className="spin" size={17}/> : <ArrowUp size={18}/>}</button></div>
              </div>
            </div>
            <div className="suggestions">
              {["Build a responsive landing page","Explain a piece of code","Debug an error in my project"].map((s, i) => <button key={s} onClick={() => { setPrompt(s); }}><span>{["✳","⌘","↗"][i]}</span>{s}<ArrowRight size={14}/></button>)}
            </div>
            {messages.length > 0 && <div className="home-response"><ChatMessages messages={messages} busy={busy} endRef={endRef}/></div>}
            <div className="home-foot"><ShieldCheck size={14}/> Bring your own API key. Your key stays in this browser.</div>
          </section>
          <footer className="site-footer"><span>Forge · Open-source AI workspace</span><span>Built for people who build.</span></footer>
        </div>
      ) : (
        <div className="workspace-layout">
          <header className="workspace-topbar">
            <div className="workspace-brand"><button className="brand compact" onClick={() => setView("home")}><span className="brand-mark"><Zap size={15} fill="currentColor"/></span><span>forge</span></button><span className="crumb">/</span><span className="project-name">my-project</span><span className="local-badge">Local workspace</span></div>
            <div className="workspace-actions">
              <button className="top-link" onClick={toggleTheme} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>{theme === "dark" ? <Sun size={15}/> : <Moon size={15}/>} {theme === "dark" ? "Light" : "Dark"}</button>
              <button className="top-link" onClick={() => setShowTerminal(!showTerminal)}><Terminal size={15}/> Terminal</button>
              <button className="top-link" onClick={() => setSettingsOpen(true)}><Settings2 size={15}/> Models</button>
              <button className="top-link" onClick={() => setNotice("GitHub connection is coming in the next build.")}><Github size={15}/> Connect GitHub</button>
            </div>
          </header>
          <div className="workbench">
            {sidebarOpen && <aside className="explorer">
              <div className="pane-heading"><span>EXPLORER</span><MoreHorizontal size={16}/></div>
              <div className="project-tree"><div className="tree-root"><ChevronDown size={13}/><FolderOpen size={15}/> MY-PROJECT</div>
                {starterFiles.map(file => <button key={file.name} className={activeFile === file.name ? "tree-item selected" : "tree-item"} onClick={() => file.type === "file" && setActiveFile(file.name)}>{file.type === "folder" ? <Folder size={14}/> : <FileCode2 size={14}/>} {file.name}</button>)}
              </div>
              <div className="explorer-bottom"><span className="tiny-dot"/> Ready to build</div>
            </aside>}
            <section className="editor-pane">
              <div className="editor-toolbar"><div className="tab"><FileCode2 size={14}/>{activeFile}<X size={13}/></div><div className="editor-tools"><button title="Copy code" onClick={copyCode}><Copy size={15}/></button><button title="Toggle terminal" onClick={() => setShowTerminal(!showTerminal)}><Terminal size={15}/></button></div></div>
              <div className="code-area"><div className="line-numbers">{code.split("\n").map((_, i) => <span key={i}>{i + 1}</span>)}</div><textarea aria-label="Code editor" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} /></div>
              {showTerminal && <div className="terminal-panel"><div className="terminal-head"><span><Terminal size={14}/> TERMINAL</span><button onClick={() => setShowTerminal(false)}><X size={14}/></button></div><p className="terminal-muted">Forge browser workspace</p><p>› Code editing is ready.</p><p className="terminal-muted">› Secure project execution is not enabled in this starter build.</p></div>}
              <div className="editor-status"><span>main*</span><span>UTF-8&nbsp;&nbsp; TypeScript JSX</span></div>
            </section>
            <aside className="assistant-pane">
              <div className="assistant-head"><div><span className="assistant-icon"><Sparkles size={15}/></span><strong>Assistant</strong><span className="online-dot"/></div><button onClick={() => setSettingsOpen(true)} title="Model settings"><Settings2 size={16}/></button></div>
              <div className="assistant-context"><span>{currentProvider.name}</span><span className="context-sep">·</span><span>{model}</span></div>
              <div className="assistant-messages"><ChatMessages messages={messages} busy={busy} endRef={endRef}/>{messages.length === 0 && <div className="assistant-empty"><Sparkles size={20}/><strong>Build with Forge</strong><p>Ask questions, generate code, or get help with your project.</p><button onClick={() => setPrompt("Review this code and suggest improvements.")}>Review my code <ArrowRight size={13}/></button></div>}</div>
              <div className="composer workspace-composer"><textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} placeholder="Message Forge..." rows={2}/><div className="composer-bottom"><button className="composer-tool" onClick={() => setSettingsOpen(true)}>{currentProvider.name}<ChevronDown size={12}/></button><button className="send-button" onClick={() => void sendMessage()} disabled={!prompt.trim() || busy} aria-label="Send">{busy ? <LoaderCircle className="spin" size={16}/> : <ArrowUp size={17}/>}</button></div></div>
            </aside>
          </div>
        </div>
      )}
      {notice && <div className="toast">{notice}</div>}
      {settingsOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSettingsOpen(false); }}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="modal-header"><div><span className="modal-kicker">PREFERENCES</span><h2 id="settings-title">Model settings</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close"><X size={18}/></button></div>
        <p className="modal-description">Connect a provider using your own API key. Forge never sends your key to its own server.</p>
        <label className="field-label" htmlFor="provider">AI provider</label><div className="select-wrap"><select id="provider" value={providerId} onChange={e => chooseProvider(e.target.value)}>{PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><ChevronDown size={15}/></div>
        <label className="field-label" htmlFor="model">Model</label><input id="model" className="field-input" list="forge-model-options" value={model} onChange={e => setModel(e.target.value)} placeholder="Choose or type an exact model ID"/><datalist id="forge-model-options">{(providerId === "openrouter" && openRouterModels.length ? openRouterModels : providerId === "groq" && groqModels.length ? groqModels : currentProvider.models).map(m => <option key={m} value={m}/>)}</datalist>{(providerId === "openrouter" || providerId === "groq") && <p className="field-hint">{catalogLoading ? `Refreshing live ${currentProvider.name} model catalogue…` : providerId === "groq" ? groqModels.length ? `${groqModels.length} models available · Live Groq account catalogue` : apiKey.trim() ? "Could not load live models · Suggested fallback: openai/gpt-oss-120b" : "Add your Groq API key to load the models available to your account" : openRouterModels.length ? `${openRouterModels.length} text models available · Live catalogue` : "Suggested models · You can enter any exact OpenRouter model ID"}</p>}
        {providerId === "custom" && <><label className="field-label" htmlFor="endpoint">API base URL</label><input id="endpoint" className="field-input" value={customBase} onChange={e => setCustomBase(e.target.value)} placeholder="https://your-provider.com/v1"/></>}
        <label className="field-label" htmlFor="api-key">API key</label><input id="api-key" className="field-input" type="password" autoComplete="off" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="Paste your API key"/>
        <div className="key-note"><ShieldCheck size={16}/><span>Stored locally in this browser only. Anyone with access to this browser profile may be able to use it. Avoid shared devices.</span></div>
        <div className="modal-footer"><a href={providerId === "custom" ? "#" : `https://${currentProvider.hint}`} target="_blank" rel="noreferrer">Get an API key <ArrowRight size={13}/></a><button className="primary-button" onClick={() => { saveSettings(); setSettingsOpen(false); }}>{saved ? <><Check size={15}/> Saved</> : "Save settings"}</button></div>
      </section></div>}
    </main>
  );
}

function ChatMessages({ messages, busy, endRef }: { messages: ChatMessage[]; busy: boolean; endRef: RefObject<HTMLDivElement | null> }) {
  if (messages.length === 0 && !busy) return null;
  return <div className="message-list">{messages.map((m, i) => <article key={i} className={m.role === "user" ? "message user-message" : "message assistant-message"}><div className="message-avatar">{m.role === "user" ? "Y" : <Sparkles size={14}/>}</div><div className="message-content"><div className="message-role">{m.role === "user" ? "You" : "Forge"}</div><div className="message-text">{m.content.split("```").map((part, index) => index % 2 === 1 ? <pre key={index}><code>{part.replace(/^\w+\n/, "")}</code></pre> : <span key={index}>{part}</span>)}</div></div></article>)}{busy && <div className="thinking"><span className="thinking-dot"/> Forge is thinking…</div>}<div ref={endRef}/></div>;
}
