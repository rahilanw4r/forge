"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bot, Check, ChevronDown, ChevronRight,
  Code2, Command, Copy, File, FileCode2, Folder, FolderOpen, Github, Globe2,
  LoaderCircle, Menu, MessageSquare, MoreHorizontal, PanelLeftClose, Plus,
  Settings2, ShieldCheck, Sparkles, Sun, Moon, Terminal, X, Zap, Save, RefreshCw
} from "lucide-react";

type Provider = { id: string; name: string; base: string; models: string[]; hint: string; protocol?: "openai" | "gemini" | "anthropic" };
const PROVIDERS: Provider[] = [
  { id: "openai", name: "OpenAI / ChatGPT", base: "https://api.openai.com/v1", models: ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"], hint: "platform.openai.com/api-keys" },
  { id: "google", name: "Google Gemini", base: "https://generativelanguage.googleapis.com/v1beta", protocol: "gemini", models: ["gemini-3.8-flash", "gemini-3.5-flash-lite"], hint: "aistudio.google.com/app/apikey" },
  { id: "anthropic", name: "Anthropic Claude", base: "https://api.anthropic.com/v1", protocol: "anthropic", models: ["claude-sonnet-4-5", "claude-opus-4-1", "claude-haiku-4-5"], hint: "console.anthropic.com/settings/keys" },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", models: ["openai/gpt-6.2-astra", "google/gemini-3.8-flash", "anthropic/claude-sonnet-4-5", "deepseek/deepseek-chat"], hint: "openrouter.ai/keys" },
  { id: "xai", name: "xAI Grok", base: "https://api.x.ai/v1", models: ["grok-4", "grok-3", "grok-3-mini"], hint: "console.x.ai" },
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"], hint: "console.groq.com/keys" },
  { id: "deepseek", name: "DeepSeek", base: "https://api.deepseek.com/v1", models: ["deepseek-flash", "deepseek-v4-pro"], hint: "platform.deepseek.com/api_keys" },
  { id: "mistral", name: "Mistral", base: "https://api.mistral.ai/v1", models: ["mistral-small-4", "mistral-large-4"], hint: "console.mistral.ai/api-keys" },
  { id: "together", name: "Together AI", base: "https://api.together.xyz/v1", models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "deepseek-ai/DeepSeek-V3"], hint: "api.together.ai/settings/api-keys" },
  { id: "fireworks", name: "Fireworks AI", base: "https://api.fireworks.ai/inference/v1", models: ["accounts/fireworks/models/llama-v3p3-70b-instruct"], hint: "fireworks.ai/account/api-keys" },
  { id: "cerebras", name: "Cerebras", base: "https://api.cerebras.ai/v1", models: ["llama-3.3-70b", "gpt-oss-120b"], hint: "cloud.cerebras.ai" },
  { id: "custom", name: "Custom OpenAI-compatible", base: "", models: ["default"], hint: "Your OpenAI-compatible API endpoint" }
];
type ChatMessage = { role: "user" | "assistant"; content: string };
type GitRepo = { id:number; full_name:string; name:string; private:boolean; default_branch:string };
type GitFile = { path:string; sha:string; size:number };
type ProjectFile = { path: string; sha: string; size: number; content: string };
type PendingChange = { path: string; content: string; reason?: string };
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
  const [model, setModel] = useState("openai/gpt-6.2-sol");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogStatus, setCatalogStatus] = useState("");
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
  const [githubUser,setGithubUser]=useState<{login:string;avatar_url:string}|null>(null); const [repos,setRepos]=useState<GitRepo[]>([]); const [selectedRepo,setSelectedRepo]=useState<GitRepo|null>(null); const [repoTree,setRepoTree]=useState<GitFile[]>([]); const [fileDirty,setFileDirty]=useState(false); const [githubBusy,setGithubBusy]=useState(false); const [newRepoName,setNewRepoName]=useState(""); const [showNewRepo,setShowNewRepo]=useState(false);
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([]);
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);
  const [contextLoading, setContextLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const currentProvider = useMemo(() => PROVIDERS.find(p => p.id === providerId) ?? PROVIDERS[0], [providerId]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("forge.theme");
    if (savedTheme === "dark" || savedTheme === "light") { setTheme(savedTheme); document.documentElement.dataset.theme=savedTheme; document.body.style.background=savedTheme==="dark"?"#101114":"#ffffff"; }
  }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("forge.settings");
      if (raw) {
        const data = JSON.parse(raw);
        setProviderId(data.providerId || "openrouter");
        setModel(data.model === "google/gemini-2.0-flash-exp:free" || data.model === "openai/gpt-6-luna" || data.model === "deepseek-chat" || !data.model ? "openai/gpt-6.2-sol" : data.model);
        setApiKey(data.apiKey || "");
        setCustomBase(data.customBase || "");
      }
    } catch { /* Ignore invalid local settings. */ }
  }, []);
  useEffect(() => {
    if (!settingsOpen || !apiKey.trim()) return;
    const provider = PROVIDERS.find(item => item.id === providerId) ?? PROVIDERS[0];
    let cancelled = false;
    const controller = new AbortController();
    async function loadModels() {
      setCatalogLoading(true);
      setCatalogStatus("Checking models available to your API key…");
      try {
        const base = (providerId === "custom" ? customBase : provider.base).replace(/\/$/, "");
        let url = base + "/models";
        const headers: Record<string, string> = {};
        if (providerId === "google") {
          url += "?pageSize=100";
          headers["x-goog-api-key"] = apiKey.trim();
        } else if (providerId === "anthropic") {
          headers["x-api-key"] = apiKey.trim();
          headers["anthropic-version"] = "2023-06-01";
          headers["anthropic-dangerous-direct-browser-access"] = "true";
        } else {
          headers.Authorization = "Bearer " + apiKey.trim();
        }
        const response = await fetch(url, { headers, signal: controller.signal });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error?.error?.message || error?.message || "Model discovery failed (" + response.status + ").");
        }
        const data = await response.json();
        const items = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
        const ids: string[] = items.filter((item: { id?: string; name?: string; supportedGenerationMethods?: string[]; architecture?: { output_modalities?: string[] }; type?: string; object?: string; active?: boolean; deprecated?: boolean }) => {
          const id = item.id || item.name;
          if (typeof id !== "string" || item.active === false || item.deprecated === true) return false;
          if (providerId === "google") return (item.supportedGenerationMethods || []).includes("generateContent");
          if (providerId === "openrouter") return !item.architecture?.output_modalities || item.architecture.output_modalities.includes("text");
          if (item.type && /embedding|rerank|moderation|image|audio|speech|transcription/i.test(item.type)) return false;
          return true;
        }).map((item: { id?: string; name?: string }) => String(item.id || item.name).replace(/^models\//, ""));
        const unique = [...new Set(ids)].sort((a,b) => a.localeCompare(b));
        if (cancelled) return;
        setAvailableModels(unique);
        if (unique.length) {
          const preferred = provider.models.find(candidate => unique.includes(candidate));
          setModel(current => unique.includes(current) ? current : preferred || unique.find(id => /flash|mini|small|instant/i.test(id)) || unique[0]);
          setCatalogStatus(unique.length + " models returned by " + provider.name + ". Availability is key/account-specific.");
        } else {
          setCatalogStatus("The provider returned no chat models. Enter a model ID manually.");
        }
      } catch (error) {
        if (cancelled || (error instanceof Error && error.name === "AbortError")) return;
        setAvailableModels([]);
        setCatalogStatus(error instanceof Error ? error.message + " You can still enter a model ID manually." : "Could not discover models. Enter an exact model ID manually.");
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }
    void loadModels();
    return () => { cancelled = true; controller.abort(); };
  }, [providerId, settingsOpen, apiKey, customBase]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => { const p=new URLSearchParams(window.location.search); if(p.get("github")==="connected")setNotice("GitHub connected. Select a repository."); if(p.get("github")==="oauth_error")setNotice("GitHub OAuth failed. Check app configuration."); if(p.has("github"))window.history.replaceState({},"",window.location.pathname); void refreshGitHub(); }, []);

  async function refreshGitHub(){try{const me=await fetch("/api/github/me");if(!me.ok)return;setGithubUser(await me.json());const q=await fetch("/api/github/repos");if(!q.ok)throw new Error("Could not load repositories.");setRepos(await q.json());}catch(e){setNotice(e instanceof Error?e.message:"GitHub connection failed.");}}
  async function openRepository(repo:GitRepo){setGithubBusy(true);setContextLoading(true);setSelectedRepo(repo);setActiveFile("");setCode("");setFileDirty(false);setProjectFiles([]);setPendingChanges([]);setMessages([]);try{const q=await fetch(`/api/github/tree?repo=${encodeURIComponent(repo.full_name)}&branch=${encodeURIComponent(repo.default_branch)}`);const d=await q.json();if(!q.ok)throw new Error(d.error||"Could not load repository.");setRepoTree(d.tree||[]);const contextResponse=await fetch("/api/github/context",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({repo:repo.full_name,branch:repo.default_branch})});const context=await contextResponse.json();if(!contextResponse.ok)throw new Error(context.error||"Could not index repository files.");setProjectFiles(context.files||[]);setNotice("Project indexed: "+context.includedFiles+" of "+context.totalFiles+" text files loaded for AI context"+(context.truncated?" (context limited)":"")+".");}catch(e){setNotice(e instanceof Error?e.message:"Could not open repository.");}finally{setGithubBusy(false);setContextLoading(false);}}
  async function openFile(file:GitFile){if(!selectedRepo)return;const staged=pendingChanges.find(change=>change.path===file.path);if(staged){setActiveFile(file.path);setCode(staged.content);setFileDirty(true);return;}setGithubBusy(true);try{const q=await fetch(`/api/github/file?repo=${encodeURIComponent(selectedRepo.full_name)}&path=${encodeURIComponent(file.path)}&branch=${encodeURIComponent(selectedRepo.default_branch)}`);const d=await q.json();if(!q.ok)throw new Error(d.error||"Could not open file.");setActiveFile(file.path);setCode(d.content);setFileDirty(false);}catch(e){setNotice(e instanceof Error?e.message:"Could not open file.");}finally{setGithubBusy(false);}}
  async function saveActiveFile(){if(!selectedRepo||!activeFile||!fileDirty)return;setGithubBusy(true);try{const q=await fetch("/api/github/file",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({repo:selectedRepo.full_name,path:activeFile,branch:selectedRepo.default_branch,content:code})});const d=await q.json();if(!q.ok)throw new Error(d.error||"Save failed.");setFileDirty(false);setPendingChanges(current=>current.filter(change=>change.path!==activeFile));setProjectFiles(current=>current.map(file=>file.path===activeFile?{...file,content:code}:file));setNotice("Saved and committed to GitHub.");}catch(e){setNotice(e instanceof Error?e.message:"Save failed.");}finally{setGithubBusy(false);}}
  async function createRepository(){if(!newRepoName.trim())return;setGithubBusy(true);try{const q=await fetch("/api/github/repos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:newRepoName,private:true})});const d=await q.json();if(!q.ok)throw new Error(d.error||"Creation failed.");const repo:GitRepo=d;setRepos(x=>[repo,...x]);setShowNewRepo(false);setNewRepoName("");await openRepository(repo);}catch(e){setNotice(e instanceof Error?e.message:"Could not create repository.");}finally{setGithubBusy(false);}}
  function toggleTheme() {
    setTheme(current => { const next=current==="light"?"dark":"light"; localStorage.setItem("forge.theme",next); document.documentElement.dataset.theme=next; document.body.style.background=next==="dark"?"#101114":"#ffffff"; return next; });
  }
    function saveSettings() {
    localStorage.setItem("forge.settings", JSON.stringify({ providerId, model, apiKey, customBase }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }
  function chooseProvider(id: string) {
    const next = PROVIDERS.find(p => p.id === id)!;
    setProviderId(id);
    setAvailableModels([]);
    setCatalogStatus("Add your API key to discover models available to your account.");
    setModel(next.models[0] || "");
  }
  async function sendMessage(text = prompt) {
    const value = text.trim();
    if (!value || busy) return;
    if (!apiKey.trim()) { setSettingsOpen(true); setNotice("Add an API key to start chatting."); return; }
    if (selectedRepo && contextLoading) { setNotice("Wait for the project context to finish loading."); return; }
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: value }];
    setMessages(nextMessages); setPrompt(""); setBusy(true); setNotice("");
    try {
      const base = (providerId === "custom" ? customBase : currentProvider.base).replace(/\/$/, "");
      if (!base) throw new Error("Add your API endpoint in settings.");
      const filesForPrompt = projectFiles.map(file => { const staged = pendingChanges.find(change => change.path === file.path); return { path: file.path, content: staged?.content ?? (file.path === activeFile && fileDirty ? code : file.content) }; });
      for (const change of pendingChanges) if (!filesForPrompt.some(file => file.path === change.path)) filesForPrompt.push({ path: change.path, content: change.content });
      if (activeFile && !filesForPrompt.some(file => file.path === activeFile)) filesForPrompt.push({ path: activeFile, content: code });
      const terms = value.toLowerCase().match(/[a-z0-9_./-]{3,}/g) || [];
      const rankedFiles = filesForPrompt.map(file => {
        const path = file.path.toLowerCase();
        let score = file.path === activeFile ? 1000 : pendingChanges.some(change => change.path === file.path) ? 800 : /(^|\/)(readme\.md|package\.json|tsconfig\.json|agents\.md|next\.config\.[^/]+)$/.test(path) ? 80 : 0;
        for (const term of terms) { if (path.includes(term)) score += 30; if (file.content.toLowerCase().includes(term)) score += 2; }
        return { ...file, score };
      }).sort((a,b)=>b.score-a.score);
      const MAX_CONTEXT_CHARS = 7500;
      const selectedFiles: typeof rankedFiles = [];
      let usedChars = 0;
      for (const file of rankedFiles) {
        const allowance = MAX_CONTEXT_CHARS - usedChars;
        if (allowance < 700) break;
        const content = file.content.length > allowance - file.path.length - 40 ? file.content.slice(0, Math.max(0, allowance - file.path.length - 80)) + "\n/* file truncated: ask Forge to inspect this file directly */" : file.content;
        if (!content) continue;
        selectedFiles.push({ ...file, content });
        usedChars += file.path.length + content.length + 40;
      }
      const projectContext = selectedRepo ? selectedFiles.map(file => "\n--- FILE: " + file.path + " ---\n" + file.content + "\n--- END FILE ---").join("\n") : "(No GitHub repository is connected.)";
      const systemPrompt = [
        "You are Forge, a repository-aware AI software engineering agent in a browser IDE. Behave like a careful senior engineer: inspect supplied files, trace dependencies, preserve conventions, and explain trade-offs. Never invent files or claim tests/builds were executed.",
        "ACTIVE REPOSITORY: " + (selectedRepo?.full_name || "none"),
        "BRANCH: " + (selectedRepo?.default_branch || "none"),
        "ACTIVE EDITOR FILE: " + (activeFile || "none"),
        "PROJECT INDEX: " + projectFiles.length + " text files loaded. The index may be partial; never assume omitted files do not exist.",
        "REPOSITORY FILE TREE (first 100 paths):\n" + repoTree.slice(0,60).map(file => file.path).join("\n") + "\n\nSELECTED PROJECT FILE CONTENTS (" + selectedFiles.length + " files, " + usedChars + " characters; relevant files are selected by prompt and active editor):\n" + projectContext,
        "For questions and reviews, answer normally and reference exact file paths. For requested code changes, return one JSON object (optionally inside a json code fence) with schema: {\"summary\":\"short explanation\",\"changes\":[{\"path\":\"existing/repository/file.ext\",\"content\":\"COMPLETE replacement contents\",\"reason\":\"why this file changes\"}]}. Include every existing file needed for a coherent change. Do not return diffs or partial snippets. Existing paths must be in the supplied index. New files may be proposed when genuinely needed, but never overwrite secrets or generated/vendor directories. If an existing required file is missing, ask the user to load it. Do not use this schema for ordinary explanations. Forge stages changes for review; never claim they are saved. Prefer the smallest complete maintainable implementation and preserve unrelated code."
      ].join("\n\n");
      let endpoint = base + "/chat/completions";
      let headers: Record<string, string> = { "Content-Type": "application/json", Authorization: "Bearer " + apiKey.trim() };
      let body: Record<string, unknown>;
      if (currentProvider.protocol === "gemini") { endpoint = base + "/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey.trim()); headers = { "Content-Type": "application/json" }; body = { systemInstruction: { parts: [{ text: systemPrompt }] }, contents: nextMessages.slice(-4).map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content.slice(0, 1200) }] })), generationConfig: { maxOutputTokens: 3072 } }; }
      else if (currentProvider.protocol === "anthropic") { endpoint = base + "/messages"; headers = { "Content-Type": "application/json", "x-api-key": apiKey.trim(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }; body = { model, max_tokens: 3072, system: systemPrompt, messages: nextMessages.slice(-4).map(m => ({ role: m.role, content: m.content.slice(0, 1200) })) }; }
      else { body = { model, messages: [{ role: "system", content: systemPrompt }, ...nextMessages.slice(-4).map(message => ({ ...message, content: message.content.slice(0, 1200) }))], stream: false, max_tokens: 3072 }; }
      const response = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(body) }); const data = await response.json();
      if (!response.ok) { const providerError = String(data?.error?.message || data?.message || data?.error || "Request failed (" + response.status + ")"); if (response.status === 429 || /tokens per minute|tpm|rate.?limit|request too large/i.test(providerError)) throw new Error("Provider rate limit: " + providerError + " Forge now limits repository context and output size. Wait for the provider cooldown or select a model with higher limits."); throw new Error(providerError); }
      const answer = currentProvider.protocol === "gemini" ? data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") : currentProvider.protocol === "anthropic" ? data?.content?.filter((p: { type?: string }) => p.type === "text").map((p: { text?: string }) => p.text || "").join("") : data?.choices?.[0]?.message?.content;
      if (!answer) throw new Error("The provider returned an empty response. Check that the selected model supports text chat.");
      const answerText = typeof answer === "string" ? answer : JSON.stringify(answer);
      const fence = String.fromCharCode(96).repeat(3); const jsonMatch = answerText.match(new RegExp(fence + "json\\s*([\\s\\S]*?)" + fence, "i"));
      let parsed: { summary?: string; changes?: PendingChange[] } | null = null;
      if (jsonMatch) { try { parsed = JSON.parse(jsonMatch[1]); } catch { throw new Error("The model returned an invalid change plan. Ask it to regenerate the changes."); } }
      else if (answerText.trim().startsWith("{") && answerText.includes('"changes"')) { try { parsed = JSON.parse(answerText); } catch { /* Treat non-JSON prose as a normal answer. */ } }
      if (parsed && Array.isArray(parsed.changes) && parsed.changes.length) {
        const safeChanges = parsed.changes.filter(change => { if (!change || typeof change.path !== "string" || typeof change.content !== "string" || change.path.length > 500 || change.path.startsWith("/") || change.path.includes("\\") || change.path.split("/").some(part => !part || part === "." || part === "..") || /^\\.env($|\\.)/i.test(change.path)) return false; return !change.path.split("/").some(part => part === ".git" || part === "node_modules" || part === ".next"); });
        if (safeChanges.length !== parsed.changes.length) throw new Error("The plan included an unsafe or invalid file path. No changes were applied.");
        setPendingChanges(safeChanges); const first = safeChanges.find(change => change.path === activeFile) || safeChanges[0]; setActiveFile(first.path); setCode(first.content); setFileDirty(true);
        setMessages([...nextMessages, { role: "assistant", content: (parsed.summary || "I prepared a project change plan.") + "\n\nStaged " + safeChanges.length + " file change(s) for review. Nothing has been committed. Use Save all changes after reviewing." }]);
      } else { setMessages([...nextMessages, { role: "assistant", content: answerText }]); }
    } catch (error) { setMessages([...nextMessages, { role: "assistant", content: "I could not complete that request. " + (error instanceof Error ? error.message : "Unknown error") + "\n\nCheck your provider, model, API key and available quota in Settings." }]); }
    finally { setBusy(false); }
  }
  function discardChanges() { const original = projectFiles.find(file => file.path === activeFile); setPendingChanges([]); setFileDirty(false); if (original) setCode(original.content); else if (activeFile) { setActiveFile(""); setCode(""); } setNotice("Staged AI changes discarded."); }
  async function saveAllChanges() {
    if (!selectedRepo || pendingChanges.length === 0 || githubBusy) return;
    setGithubBusy(true);
    try { for (const change of pendingChanges) { const response = await fetch("/api/github/file", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ repo: selectedRepo.full_name, path: change.path, branch: selectedRepo.default_branch, content: change.content }) }); const result = await response.json(); if (!response.ok) throw new Error("Could not save " + change.path + ": " + (result.error || "GitHub rejected the update")); }
      setPendingChanges([]); setFileDirty(false); setNotice("All staged files were committed to GitHub."); const refreshed=await fetch("/api/github/context",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({repo:selectedRepo.full_name,branch:selectedRepo.default_branch})}); const refreshedData=await refreshed.json(); if(refreshed.ok)setProjectFiles(refreshedData.files||[]); const treeRefresh=await fetch(`/api/github/tree?repo=${encodeURIComponent(selectedRepo.full_name)}&branch=${encodeURIComponent(selectedRepo.default_branch)}`); const treeData=await treeRefresh.json(); if(treeRefresh.ok)setRepoTree(treeData.tree||[]);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Some files could not be saved. Check GitHub before retrying."); }
    finally { setGithubBusy(false); }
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
              <button className="icon-button" onClick={()=>{setView("workspace");if(!githubUser)window.location.href="/api/github/login";}} aria-label="Connect GitHub"><Github size={18}/></button>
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
            <div className="workspace-brand"><button className="brand compact" onClick={() => setView("home")}><span className="brand-mark"><Zap size={15} fill="currentColor"/></span><span>forge</span></button><span className="crumb">/</span><span className="project-name">{selectedRepo?.name||"No project selected"}</span><span className="local-badge">{selectedRepo?`${projectFiles.length} files in AI context`:"Connect a GitHub project"}</span></div>
            <div className="workspace-actions">
              <button className="top-link" onClick={toggleTheme} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>{theme === "dark" ? <Sun size={15}/> : <Moon size={15}/>} {theme === "dark" ? "Light" : "Dark"}</button>
              <button className="top-link" onClick={() => setShowTerminal(!showTerminal)}><Terminal size={15}/> Terminal</button>
              <button className="top-link" onClick={() => setSettingsOpen(true)}><Settings2 size={15}/> Models</button>
              {githubUser?<><span className="github-user">{githubUser.login}</span><select className="repo-select" value={selectedRepo?.full_name||""} onChange={e=>{const z=repos.find(x=>x.full_name===e.target.value);if(z)void openRepository(z);}}><option value="">Select repository…</option>{repos.map(z=><option key={z.id} value={z.full_name}>{z.full_name}</option>)}</select><button className="top-link" onClick={()=>setShowNewRepo(true)}><Plus size={15}/> New repo</button><button className="top-link" onClick={()=>void refreshGitHub()}><RefreshCw size={15}/></button></>:<button className="top-link" onClick={()=>window.location.href="/api/github/login"}><Github size={15}/> Connect GitHub</button>}
            </div>
          </header>
          <div className="workbench">
            {sidebarOpen && <aside className="explorer">
              <div className="pane-heading"><span>EXPLORER</span><MoreHorizontal size={16}/></div>
              <div className="project-tree"><div className="tree-root"><ChevronDown size={13}/><FolderOpen size={15}/> {selectedRepo?.name.toUpperCase()||"NO REPOSITORY"}</div>{!selectedRepo&&<p className="tree-empty">Connect GitHub and select a repository to load its files.</p>}{repoTree.map(file=><button key={file.path} className={activeFile===file.path?"tree-item selected":"tree-item"} onClick={()=>void openFile(file)} title={file.path}><FileCode2 size={14}/><span>{file.path}</span></button>)}{pendingChanges.filter(change=>!repoTree.some(file=>file.path===change.path)).map(change=><button key={change.path} className={activeFile===change.path?"tree-item selected":"tree-item"} onClick={()=>{setActiveFile(change.path);setCode(change.content);setFileDirty(true);}} title={change.path}><FileCode2 size={14}/><span>{change.path} · new</span></button>)}</div>
              <div className="explorer-bottom"><span className="tiny-dot"/> Ready to build</div>
            </aside>}
            <section className="editor-pane">
              <div className="editor-toolbar"><div className="tab"><FileCode2 size={14}/>{activeFile||"No file open"}{fileDirty?" •":""}</div><div className="editor-tools">{pendingChanges.length>0&&<button className="top-link" onClick={()=>void saveAllChanges()} disabled={githubBusy} title="Save all staged project changes">{githubBusy?"Saving…":`Save all ${pendingChanges.length} changes`}</button>}{pendingChanges.length>0&&<button className="top-link" onClick={discardChanges} disabled={githubBusy} title="Discard staged AI changes">Discard</button>}<button title="Save to GitHub" onClick={()=>void saveActiveFile()} disabled={!fileDirty||githubBusy}><Save size={15}/></button><button title="Copy code" onClick={copyCode}><Copy size={15}/></button><button title="Toggle terminal" onClick={() => setShowTerminal(!showTerminal)}><Terminal size={15}/></button></div></div>
              <div className="code-area"><div className="line-numbers">{code.split("\n").map((_, i) => <span key={i}>{i + 1}</span>)}</div><textarea aria-label="Code editor" spellCheck={false} value={code} placeholder={selectedRepo?"Select a file from Explorer.":"Connect GitHub and open a repository."} onChange={e=>{setCode(e.target.value);setFileDirty(true);setPendingChanges(current=>current.map(change=>change.path===activeFile?{...change,content:e.target.value}:change));}} /></div>
              {showTerminal && <div className="terminal-panel"><div className="terminal-head"><span><Terminal size={14}/> TERMINAL</span><button onClick={() => setShowTerminal(false)}><X size={14}/></button></div><p className="terminal-muted">Forge browser workspace</p><p>› Code editing is ready.</p><p className="terminal-muted">› Secure project execution is not enabled in this starter build.</p></div>}
              <div className="editor-status"><span>{selectedRepo?.default_branch||"No repository"}{fileDirty?" • Unsaved":""}</span><span>{githubBusy?"Working…":"UTF-8"}</span></div>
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
      {showNewRepo&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowNewRepo(false);}}><section className="settings-modal" role="dialog" aria-modal="true"><div className="modal-header"><h2>Create GitHub repository</h2><button className="icon-button" onClick={()=>setShowNewRepo(false)}><X size={18}/></button></div><p className="modal-description">Create a private repository in your connected account.</p><label className="field-label" htmlFor="new-repo-name">Repository name</label><input id="new-repo-name" className="field-input" value={newRepoName} onChange={e=>setNewRepoName(e.target.value)} placeholder="my-new-project"/><div className="modal-footer"><span></span><button className="primary-button" disabled={!newRepoName.trim()||githubBusy} onClick={()=>void createRepository()}>{githubBusy?"Creating…":"Create repository"}</button></div></section></div>}{notice && <div className="toast">{notice}</div>}
      {settingsOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSettingsOpen(false); }}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="modal-header"><div><span className="modal-kicker">PREFERENCES</span><h2 id="settings-title">Model settings</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close"><X size={18}/></button></div>
        <p className="modal-description">Connect a provider using your own API key. Forge never sends your key to its own server.</p>
        <label className="field-label" htmlFor="provider">AI provider</label><div className="select-wrap"><select id="provider" value={providerId} onChange={e => chooseProvider(e.target.value)}>{PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><ChevronDown size={15}/></div>
        <label className="field-label" htmlFor="model">Model</label><div className="select-wrap"><select id="model" value={model} onChange={e=>setModel(e.target.value)}>{(availableModels.length?availableModels:currentProvider.models).map(m=><option key={m} value={m}>{m}</option>)}</select><ChevronDown size={15}/></div><input className="field-input" value={model} onChange={e=>setModel(e.target.value)} placeholder="Or type exact model ID" aria-label="Custom model ID"/><p className="field-hint">{catalogLoading ? "Discovering live models…" : catalogStatus || (availableModels.length ? `${availableModels.length} models discovered for this API key` : "Add your API key and refresh to discover account-accessible models. You can always enter an exact model ID manually.")}</p><button type="button" className="top-link" onClick={()=>{setSettingsOpen(false);setTimeout(()=>setSettingsOpen(true),0);}} disabled={!apiKey.trim()||catalogLoading}>Refresh model list</button>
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
