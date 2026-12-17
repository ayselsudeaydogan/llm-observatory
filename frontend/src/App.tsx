import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownToLine, BarChart3, Check, ChevronDown, CircleHelp, Clock3,
  Database, Download, GitCompare, LoaderCircle, Menu, MoreHorizontal,
  Play, Plus, RefreshCw, Search, Settings2, Sparkles, X,
} from 'lucide-react';
import { api, exports } from './api';
import type { Model, Overview, Pricing, Run } from './types';
import { compact, money, shortTime } from './utils';

const ChartPanels = lazy(() => import('./pages/ChartPanels'));

type Screen = 'overview' | 'playground' | 'runs' | 'compare' | 'rates';
const nav: { id: Screen; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'playground', label: 'Playground', icon: Play },
  { id: 'runs', label: 'Run history', icon: Activity },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'rates', label: 'Cost rates', icon: Settings2 },
];
const emptyOverview: Overview = { total_runs: 0, avg_latency_ms: 0, total_tokens: 0, estimated_cost: 0, daily: [], by_model: [], recent: [], simulated_runs: 0 };

function App() {
  const [screen, setScreen] = useState<Screen>('overview');
  const [models, setModels] = useState<Model[]>([]);
  const [overview, setOverview] = useState<Overview>(emptyOverview);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [detail, setDetail] = useState<Run | null>(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [nextModels, nextOverview] = await Promise.all([api.models(), api.overview()]);
      setModels(nextModels); setOverview(nextOverview); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not connect to the local API.'); }
    finally { setRefreshing(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const pageTitle = nav.find((item) => item.id === screen)?.label ?? 'Overview';
  const toggleCompare = (id: number) => setCompareIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length >= 4 ? [...current.slice(1), id] : [...current, id]);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <div className="brand-mark" aria-hidden="true"><span /></div>
        <div><strong>Observatory</strong><small>LLM workspace</small></div>
        <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={17} /></button>
      </div>
      <div className="workspace-select"><span className="workspace-avatar">L</span><span><b>Local workspace</b><small>Personal</small></span><ChevronDown size={14} /></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav aria-label="Main navigation">
        {nav.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${screen === id ? 'active' : ''}`} onClick={() => { setScreen(id); setMobileNav(false); }}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{id === 'runs' && <span className="nav-count">{overview.total_runs}</span>}
        </button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="local-note"><div className="local-note-icon"><Database size={15} /></div><div><b>Stored on this device</b><small>Nothing leaves your machine</small></div></div>
        <button className="nav-item quiet" onClick={() => setScreen('rates')}><CircleHelp size={16} /><span>Demo rates</span></button>
        <div className="profile"><div className="profile-avatar">AO</div><div><b>Offline mode</b><small>Local SQLite database</small></div><MoreHorizontal size={18} /></div>
      </div>
    </aside>
    {mobileNav && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <main className="main-column">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19} /></button>
        <div className="breadcrumb"><span>Workspace</span><span className="slash">/</span><b>{pageTitle}</b></div>
        <div className="top-actions">
          <span className="offline-status"><i />Offline demo</span>
          <button className={`icon-button refresh-button ${refreshing ? 'spinning' : ''}`} aria-label="Refresh data" title="Refresh data" onClick={() => void refresh()}><RefreshCw size={16} /></button>
        </div>
      </header>
      <div className="content-wrap">
        {error && <div className="error-banner" role="alert"><span><b>Local API unavailable.</b> {error}</span><button className="button button-small" onClick={() => void refresh()}>Retry</button></div>}
        {screen === 'overview' && <OverviewPage data={overview} loading={refreshing} onOpenRun={setDetail} onNavigate={setScreen} />}
        {screen === 'playground' && <PlaygroundPage models={models} onRun={async (payload) => { const run = await api.createRun(payload); await refresh(); setDetail(run); return run; }} />}
        {screen === 'runs' && <HistoryPage models={models} compareIds={compareIds} onToggleCompare={toggleCompare} onCompare={() => setScreen('compare')} onDetail={setDetail} />}
        {screen === 'compare' && <ComparePage ids={compareIds} onToggleCompare={toggleCompare} onBack={() => setScreen('runs')} />}
        {screen === 'rates' && <RatesPage />}
        <footer className="page-foot"><span>LLM Observatory <span className="foot-dot">·</span> local-first evaluation</span><span>v0.1.0 <span className="foot-dot">·</span> <a href="https://github.com/ayselsudeaydogan/llm-observatory" target="_blank" rel="noreferrer">Source code</a></span></footer>
      </div>
    </main>
    {detail && <RunDetail run={detail} onClose={() => setDetail(null)} onToggleCompare={toggleCompare} selected={compareIds.includes(detail.id)} />}
  </div>;
}

function PageHeading({ title, subtitle, right }: { title: string; subtitle: string; right?: React.ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{right && <div className="heading-actions">{right}</div>}</div>;
}
function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: typeof Activity }) {
  return <div className="metric"><div className="metric-top"><span>{label}</span><Icon size={15} strokeWidth={1.8} /></div><strong>{value}</strong><small>{note}</small></div>;
}
function SectionTitle({ title, aside }: { title: string; aside?: React.ReactNode }) { return <div className="section-title"><h2>{title}</h2>{aside}</div>; }
function RunTable({ runs, onDetail, compareIds, onToggleCompare, compactTable = false }: { runs: Run[]; onDetail: (run: Run) => void; compareIds?: number[]; onToggleCompare?: (id: number) => void; compactTable?: boolean }) {
  if (!runs.length) return <div className="empty-inline"><Activity size={20} /><b>No runs yet</b><span>Run a prompt in the Playground to start a local history.</span></div>;
  return <div className="table-scroll"><table className={compactTable ? 'run-table compact' : 'run-table'}>
    <thead><tr>{onToggleCompare && <th className="check-col"><span className="sr-only">Select for comparison</span></th>}<th>RUN / PROMPT</th><th>MODEL</th><th>LATENCY</th><th>TOKENS</th><th>EST. COST</th><th>SOURCE</th></tr></thead>
    <tbody>{runs.map((run) => <tr key={run.id}>
      {onToggleCompare && <td className="check-col"><input type="checkbox" aria-label={`Select run ${run.id} for comparison`} checked={compareIds?.includes(run.id) ?? false} onChange={() => onToggleCompare(run.id)} /></td>}
      <td><button className="run-link" onClick={() => onDetail(run)}><b>#{String(run.id).padStart(4, '0')}</b><span>{run.prompt}</span><small>{shortTime(run.created_at)}</small></button></td>
      <td><span className="model-cell"><i className={`model-dot ${run.model_id}`} />{run.model_name}</span></td>
      <td className="numeric">{run.latency_ms.toLocaleString()}<small> ms</small></td>
      <td className="numeric">{(run.input_tokens + run.output_tokens).toLocaleString()}<small> tok</small></td>
      <td className="numeric">{money(run.estimated_cost)}</td>
      <td><span className={`source-tag ${run.source}`}>{run.source === 'simulated' ? 'Seeded' : 'Offline'}</span></td>
    </tr>)}</tbody>
  </table></div>;
}
function OverviewPage({ data, loading, onOpenRun, onNavigate }: { data: Overview; loading: boolean; onOpenRun: (run: Run) => void; onNavigate: (screen: Screen) => void }) {
  return <>
    <PageHeading title="Overview" subtitle="Understand how your prompts perform over time." right={<button className="button button-primary" onClick={() => onNavigate('playground')}><Plus size={16} /> New run</button>} />
    <div className="demo-disclosure"><Sparkles size={14} /><span><b>Simulated dataset.</b> Seeded history and offline model responses are illustrative; no external model was called.</span><button onClick={() => onNavigate('rates')}>Edit demo rates <ArrowDownToLine size={13} /></button></div>
    <div className="metric-grid">
      <Metric label="Total runs" value={loading && !data.total_runs ? '—' : data.total_runs.toLocaleString()} note={`${data.simulated_runs} seeded examples`} icon={Activity} />
      <Metric label="Average latency" value={data.avg_latency_ms ? `${data.avg_latency_ms.toLocaleString()} ms` : '—'} note="Across saved runs" icon={Clock3} />
      <Metric label="Tokens processed" value={data.total_tokens ? compact(data.total_tokens) : '—'} note="Input + output estimates" icon={Database} />
      <Metric label="Estimated cost" value={money(data.estimated_cost)} note="Based on editable demo rates" icon={BarChart3} />
    </div>
    <Suspense fallback={<div className="chart-loading panel">Loading charts…</div>}><ChartPanels data={data} /></Suspense>
    <section className="lower-grid">
      <article className="panel model-panel"><SectionTitle title="Model performance" aside={<span className="legend">Mean latency by model</span>} />
        <div className="model-list">{data.by_model.map((model, i) => <div className="model-row" key={model.model_id}><div className="model-name"><span className={`model-index index-${i + 1}`}>0{i + 1}</span><div><b>{model.name}</b><small>{model.runs} runs <span>·</span> {compact(model.tokens)} tokens</small></div></div><div className="model-stats"><b>{model.avg_latency_ms.toLocaleString()}<small> ms</small></b><span>{money(model.estimated_cost)}</span></div><div className="model-meter" title={`${model.avg_latency_ms.toLocaleString()} ms average latency`}><i style={{ width: `${Math.max(10, model.avg_latency_ms / Math.max(1, ...data.by_model.map((item) => item.avg_latency_ms)) * 100)}%` }} /></div></div>)}{data.by_model.length === 0 && <div className="empty-inline">No model activity yet.</div>}</div>
      </article>
      <article className="panel recent-panel"><SectionTitle title="Recent runs" aside={<button className="text-button" onClick={() => onNavigate('runs')}>View all <span>→</span></button>} />
        <div className="recent-list">{data.recent.slice(0, 5).map((run) => <button className="recent-row" key={run.id} onClick={() => onOpenRun(run)}><span className={`recent-marker ${run.model_id}`} /><span className="recent-copy"><b>{run.prompt}</b><small>{run.model_name} <i>·</i> {shortTime(run.created_at)}</small></span><span className="recent-latency">{run.latency_ms} ms</span></button>)}{!data.recent.length && <div className="empty-inline">Your first run will appear here.</div>}</div>
      </article>
    </section>
  </>;
}
function PlaygroundPage({ models, onRun }: { models: Model[]; onRun: (data: { model_id: string; prompt: string; expected: string; required_terms: string[] }) => Promise<Run> }) {
  const [modelId, setModelId] = useState('sable-medium');
  const [prompt, setPrompt] = useState('Summarize this incident report and list the two most important follow-up actions.');
  const [expected, setExpected] = useState('');
  const [terms, setTerms] = useState('incident, follow-up');
  const [result, setResult] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selectedModel = models.find((model) => model.id === modelId);
  const run = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try { setResult(await onRun({ model_id: modelId, prompt, expected, required_terms: terms.split(',').map((x) => x.trim()).filter(Boolean) })); }
    catch (e) { setError(e instanceof Error ? e.message : 'The local run could not be saved.'); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeading title="Playground" subtitle="Run and evaluate a prompt without leaving your machine." right={<span className="inline-state"><i />Local simulation</span>} />
    <div className="playground-layout">
      <form className="panel prompt-panel" onSubmit={run}>
        <div className="form-head"><div><span className="eyebrow">NEW EXPERIMENT</span><h2>Prompt setup</h2></div><span className="source-tag offline">Offline</span></div>
        <label className="field-label" htmlFor="model-select">Model</label>
        <div className="select-wrap"><select id="model-select" value={modelId} onChange={(e) => setModelId(e.target.value)}>{models.map((model) => <option key={model.id} value={model.id}>{model.name} — {model.description}</option>)}</select><ChevronDown size={15} /></div>
        <div className="field-label-row"><label className="field-label" htmlFor="prompt">Prompt</label><span>{prompt.length.toLocaleString()} / 12,000</span></div>
        <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={12000} required rows={8} placeholder="Write a prompt to evaluate…" />
        <div className="field-label-row"><label className="field-label" htmlFor="expected">Expected response <span className="optional">optional</span></label></div>
        <textarea id="expected" value={expected} onChange={(e) => setExpected(e.target.value)} maxLength={12000} rows={3} placeholder="Add a reference to score exact match and text similarity." />
        <div className="field-label-row"><label className="field-label" htmlFor="terms">Required terms <span className="optional">optional</span></label><span>comma separated</span></div>
        <input id="terms" className="text-input" value={terms} onChange={(e) => setTerms(e.target.value)} maxLength={600} placeholder="term one, term two" />
        {error && <div className="field-error" role="alert">{error}</div>}
        <div className="form-footer"><span><Database size={14} /> Saved to local history</span><button className="button button-primary" type="submit" disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={16} className="spin" /> : <Play size={15} fill="currentColor" />}{busy ? 'Running…' : 'Run evaluation'}</button></div>
      </form>
      <div className="result-column">
        {result ? <ResultCard run={result} model={selectedModel?.name ?? result.model_name} /> : <div className="panel result-placeholder"><div className="placeholder-icon"><Activity size={22} /></div><h2>Your response will appear here</h2><p>Choose a model and run a prompt. The offline simulator saves the response and estimated usage to your local database.</p><div className="placeholder-rule" /><div className="placeholder-meta"><span><Check size={14} /> No API key needed</span><span><Check size={14} /> No external calls</span><span><Check size={14} /> Repeatable results</span></div></div>}
        <div className="note-block"><Sparkles size={14} /><p><b>About offline mode</b> Responses and timings are deterministic illustrations, not real model output or performance measurements.</p></div>
      </div>
    </div>
  </>;
}
function ResultCard({ run, model }: { run: Run; model: string }) {
  return <article className="panel result-card"><div className="result-heading"><div><span className="eyebrow">LATEST RESPONSE</span><h2>{model}</h2></div><span className="source-tag offline">Saved · #{String(run.id).padStart(4, '0')}</span></div>
    <div className="response-copy">{run.response}</div>
    <div className="response-prompt"><small>YOUR PROMPT</small><p>{run.prompt}</p></div>
    <div className="result-metrics"><div><span>Latency</span><b>{run.latency_ms} ms</b></div><div><span>Input</span><b>{run.input_tokens} tok</b></div><div><span>Output</span><b>{run.output_tokens} tok</b></div><div><span>Est. cost</span><b>{money(run.estimated_cost)}</b></div></div>
    {(run.exact_match !== null || run.term_coverage !== null || run.text_similarity !== null) && <div className="score-strip"><span className="score-title">TEXT CHECKS <small>not factuality scores</small></span>{run.exact_match !== null && <span>Exact match <b>{Math.round(run.exact_match * 100)}%</b></span>}{run.term_coverage !== null && <span>Term coverage <b>{Math.round(run.term_coverage * 100)}%</b></span>}{run.text_similarity !== null && <span>Text similarity <b>{Math.round(run.text_similarity * 100)}%</b></span>}</div>}
  </article>;
}

function HistoryPage({ models, compareIds, onToggleCompare, onCompare, onDetail }: { models: Model[]; compareIds: number[]; onToggleCompare: (id: number) => void; onCompare: () => void; onDetail: (run: Run) => void }) {
  const [query, setQuery] = useState(''); const [modelId, setModelId] = useState(''); const [runs, setRuns] = useState<Run[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { let active = true; setLoading(true); api.runs(query, modelId).then((data) => { if (active) { setRuns(data); setError(''); } }).catch((e) => active && setError(e instanceof Error ? e.message : 'Could not load runs.')).finally(() => active && setLoading(false)); return () => { active = false; }; }, [query, modelId]);
  return <>
    <PageHeading title="Run history" subtitle="Search, inspect, and compare saved experiments." right={<div className="export-actions"><a className="button button-secondary button-small" href={exports.csv}><Download size={14} /> CSV</a><a className="button button-secondary button-small" href={exports.json}><Download size={14} /> JSON</a></div>} />
    <div className="history-toolbar"><label className="search-field"><Search size={15} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search prompts and responses" aria-label="Search prompts and responses" />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}</label><div className="select-wrap filter-select"><select value={modelId} aria-label="Filter by model" onChange={(e) => setModelId(e.target.value)}><option value="">All models</option>{models.map((model) => <option value={model.id} key={model.id}>{model.name}</option>)}</select><ChevronDown size={14} /></div><span className="result-count">{runs.length} results</span></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    <section className="panel history-panel"><div className="history-panel-head"><span>EXPERIMENT LOG <small>Newest first</small></span>{compareIds.length > 0 && <button className="button button-primary button-small" disabled={compareIds.length < 2} onClick={onCompare}><GitCompare size={14} /> Compare {compareIds.length} selected</button>}</div>{loading ? <div className="loading-block"><LoaderCircle className="spin" size={18} />Loading saved runs…</div> : <RunTable runs={runs} onDetail={onDetail} compareIds={compareIds} onToggleCompare={onToggleCompare} />}</section>
  </>;
}

function ComparePage({ ids, onToggleCompare, onBack }: { ids: number[]; onToggleCompare: (id: number) => void; onBack: () => void }) {
  const [runs, setRuns] = useState<Run[]>([]); const [available, setAvailable] = useState<Run[]>([]); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  useEffect(() => { let active = true; api.runs('', '').then((items) => active && setAvailable(items)).catch((e) => active && setError(e instanceof Error ? e.message : 'Could not load saved runs.')); return () => { active = false; }; }, []);
  useEffect(() => { let active = true; if (ids.length >= 2) { setLoading(true); api.compare(ids).then((data) => active && setRuns(data)).catch((e) => active && setError(e instanceof Error ? e.message : 'Could not compare runs.')).finally(() => active && setLoading(false)); } else { setRuns([]); } return () => { active = false; }; }, [ids.join(',')]);
  const options = useMemo(() => [...ids.map((id) => available.find((run) => run.id === id)).filter((run): run is Run => Boolean(run)), ...available.filter((run) => !ids.includes(run.id))].slice(0, 12), [available, ids]);
  return <>
    <PageHeading title="Compare runs" subtitle="Review stored outputs and measurements side by side." right={<button className="button button-secondary" onClick={onBack}>Choose runs</button>} />
    <div className="compare-select-panel panel"><div><b>Select saved runs</b><small>Choose two to four runs from your recent local history.</small></div><div className="compare-picks">{options.slice(0, 8).map((run) => <label className={`compare-pick ${ids.includes(run.id) ? 'picked' : ''}`} key={run.id}><input type="checkbox" checked={ids.includes(run.id)} onChange={() => onToggleCompare(run.id)} /><span className={`model-dot ${run.model_id}`} /><span>#{String(run.id).padStart(4, '0')} · {run.model_name}</span><small>{run.latency_ms} ms</small></label>)}</div></div>
    {loading && <div className="loading-block"><LoaderCircle className="spin" size={18} />Loading comparison…</div>}
    {error && <div className="error-banner" role="alert">{error}</div>}
    {!loading && runs.length < 2 && <div className="empty-inline compare-empty"><GitCompare size={22} /><b>Choose at least two runs</b><span>Comparisons use saved responses and their recorded estimates.</span></div>}
    {runs.length >= 2 && <div className="compare-grid">{runs.map((run) => <article className="panel compare-card" key={run.id}><div className="compare-card-head"><span className={`model-dot ${run.model_id}`} /><div><h2>{run.model_name}</h2><small>Run #{String(run.id).padStart(4, '0')} · {shortTime(run.created_at)}</small></div><span className="source-tag offline">{run.source === 'simulated' ? 'Seeded' : 'Offline'}</span></div><div className="compare-prompt"><small>PROMPT</small><p>{run.prompt}</p></div><div className="compare-response"><small>RESPONSE</small><p>{run.response}</p></div><div className="compare-metrics"><span>Latency <b>{run.latency_ms} ms</b></span><span>Tokens <b>{run.input_tokens + run.output_tokens}</b></span><span>Estimate <b>{money(run.estimated_cost)}</b></span></div>{run.text_similarity !== null && <div className="compare-score">Text similarity <b>{Math.round((run.text_similarity ?? 0) * 100)}%</b></div>}</article>)}</div>}
  </>;
}

function RatesPage() {
  const [pricing, setPricing] = useState<Pricing[]>([]); const [draft, setDraft] = useState<Record<string, { input: string; output: string }>>({}); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(''); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const load = useCallback(() => { setLoading(true); api.pricing().then((rows) => { setPricing(rows); setDraft(Object.fromEntries(rows.map((row) => [row.model_id, { input: String(row.input_per_million), output: String(row.output_per_million) }]))); setError(''); }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load rates.')).finally(() => setLoading(false)); }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (model: Pricing) => { setSaving(model.model_id); setMessage(''); setError(''); try { await api.updatePricing({ model_id: model.model_id, input_per_million: Number(draft[model.model_id].input), output_per_million: Number(draft[model.model_id].output) }); setMessage(`Rates saved for ${model.model_name}. New runs will use them.`); load(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save rates.'); } finally { setSaving(''); } };
  return <>
    <PageHeading title="Cost rates" subtitle="Edit the local rates used for future cost estimates." />
    <div className="rate-disclosure"><div className="rate-icon"><Activity size={17} /></div><p><b>Estimates, not billing.</b> Rates below are illustrative demo values in USD per one million tokens. They do not match a real provider and seeded records keep their original estimates.</p></div>
    {message && <div className="success-banner" role="status"><Check size={15} />{message}<button aria-label="Dismiss" onClick={() => setMessage('')}><X size={14} /></button></div>}{error && <div className="error-banner" role="alert">{error}</div>}
    <div className="rates-list">{loading ? <div className="loading-block"><LoaderCircle className="spin" size={18} />Loading rates…</div> : pricing.map((row) => <div className="panel rate-row" key={row.model_id}><div className="rate-model"><span className={`model-dot ${row.model_id}`} /><div><b>{row.model_name}</b><small>{row.is_demo_rate ? 'Illustrative demo rate' : 'Custom local rate'}</small></div></div><label><span>Input / 1M tokens</span><div className="money-input"><span>$</span><input type="number" min="0" max="100000" step="0.01" value={draft[row.model_id]?.input ?? ''} onChange={(e) => setDraft({ ...draft, [row.model_id]: { ...draft[row.model_id], input: e.target.value } })} /></div></label><label><span>Output / 1M tokens</span><div className="money-input"><span>$</span><input type="number" min="0" max="100000" step="0.01" value={draft[row.model_id]?.output ?? ''} onChange={(e) => setDraft({ ...draft, [row.model_id]: { ...draft[row.model_id], output: e.target.value } })} /></div></label><button className="button button-secondary button-small" disabled={saving === row.model_id || !draft[row.model_id]} onClick={() => void save(row)}>{saving === row.model_id ? 'Saving…' : 'Save rates'}</button></div>)}</div>
    <section className="panel rate-method"><h2>How the estimate is calculated</h2><p><code>(input tokens × input rate + output tokens × output rate) ÷ 1,000,000</code></p><p>Offline token counts are rough character-based estimates. Set your own rate assumptions here before interpreting costs.</p></section>
  </>;
}

function RunDetail({ run, onClose, onToggleCompare, selected }: { run: Run; onClose: () => void; onToggleCompare: (id: number) => void; selected: boolean }) {
  return <><button className="drawer-scrim" aria-label="Close run details" onClick={onClose} /><aside className="detail-drawer" aria-label={`Details for run ${run.id}`}><div className="drawer-head"><div><span className="eyebrow">RUN DETAIL</span><h2>#{String(run.id).padStart(4, '0')}</h2></div><button className="icon-button" aria-label="Close run details" onClick={onClose}><X size={18} /></button></div><div className="drawer-model"><span className={`model-dot ${run.model_id}`} /><div><b>{run.model_name}</b><small>{shortTime(run.created_at)} · {run.source === 'simulated' ? 'Seeded example' : 'Offline simulation'}</small></div></div><div className="drawer-metrics"><div><span>Latency</span><b>{run.latency_ms} ms</b></div><div><span>Est. cost</span><b>{money(run.estimated_cost)}</b></div><div><span>Input tokens</span><b>{run.input_tokens}</b></div><div><span>Output tokens</span><b>{run.output_tokens}</b></div></div><div className="drawer-section"><small>PROMPT</small><p>{run.prompt}</p></div><div className="drawer-section"><small>RESPONSE</small><p>{run.response}</p></div>{run.expected && <div className="drawer-section"><small>EXPECTED OUTPUT</small><p>{run.expected}</p></div>}{(run.exact_match !== null || run.term_coverage !== null || run.text_similarity !== null) && <div className="drawer-section score-drawer"><small>TEXT CHECKS · NOT FACTUALITY</small>{run.exact_match !== null && <span>Exact match <b>{Math.round(run.exact_match * 100)}%</b></span>}{run.term_coverage !== null && <span>Term coverage <b>{Math.round(run.term_coverage * 100)}%</b></span>}{run.text_similarity !== null && <span>Text similarity <b>{Math.round(run.text_similarity * 100)}%</b></span>}</div>}<div className="drawer-footer"><button className={`button ${selected ? 'button-primary' : 'button-secondary'}`} onClick={() => onToggleCompare(run.id)}><GitCompare size={15} />{selected ? 'Remove from comparison' : 'Select to compare'}</button></div></aside></>;
}

export default App;
