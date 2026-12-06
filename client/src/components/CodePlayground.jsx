import { useEffect, useState } from 'react';
import { Check, Copy, Play, RotateCcw, Terminal } from 'lucide-react';

const DEFAULT_JS = `// Write and run JavaScript right in your browser!
function greet(name) {
  return \`Welcome to Courseera, \${name}!\`;
}

console.log(greet("Developer"));
console.log("Sum 1..5 =", [1, 2, 3, 4, 5].reduce((a, b) => a + b, 0));`;

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
  <head>
    <style>
      body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; }
      .card { background: white; border-radius: 12px; padding: 16px; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
      h2 { color: #4f46e5; margin: 0 0 8px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>Courseera Live Preview</h2>
      <p>Edit the HTML/CSS and click <strong>Run Code</strong>!</p>
    </div>
  </body>
</html>`;

export default function CodePlayground({ initialCode = '', languageHint = '', expectedOutput = '' }) {
  const isHtmlDefault = /html|css/i.test(languageHint) || /<\s*(html|div|h1|p|style)/i.test(initialCode);
  const [mode, setMode] = useState(isHtmlDefault ? 'html' : 'js');
  const [code, setCode] = useState(initialCode || (isHtmlDefault ? DEFAULT_HTML : DEFAULT_JS));
  const [logs, setLogs] = useState([]);
  const [htmlDoc, setHtmlDoc] = useState('');
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const htmlMode = /html|css/i.test(languageHint) || /<\s*(html|div|h1|p|style)/i.test(initialCode);
    setMode(htmlMode ? 'html' : 'js');
    setCode(initialCode || (htmlMode ? DEFAULT_HTML : DEFAULT_JS));
    setLogs([]);
    setHtmlDoc('');
  }, [initialCode, languageHint]);

  const runJavaScript = () => {
    setRunning(true);
    setLogs([]);

    const workerSource = `
      const formatArg = (v) => {
        if (typeof v === 'string') return v;
        try { return JSON.stringify(v, null, 2); } catch { return String(v); }
      };
      const origConsole = {
        log: (...args) => self.postMessage({ type: 'log', text: args.map(formatArg).join(' ') }),
        warn: (...args) => self.postMessage({ type: 'warn', text: args.map(formatArg).join(' ') }),
        error: (...args) => self.postMessage({ type: 'error', text: args.map(formatArg).join(' ') }),
      };
      self.onmessage = (e) => {
        try {
          const fn = new Function('console', e.data);
          const result = fn(origConsole);
          if (result !== undefined) {
            origConsole.log('→ Return:', result);
          }
          self.postMessage({ type: 'done' });
        } catch (err) {
          self.postMessage({ type: 'error', text: err && err.stack ? err.message : String(err) });
          self.postMessage({ type: 'done' });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const collected = [];

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      setLogs([...collected, { type: 'error', text: 'Execution timed out after 2 seconds (possible infinite loop).' }]);
      setRunning(false);
    }, 2000);

    worker.onmessage = (e) => {
      if (e.data.type === 'done') {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        setLogs(collected.length ? collected : [{ type: 'log', text: '(No console output)' }]);
        setRunning(false);
        return;
      }
      collected.push({ type: e.data.type, text: e.data.text });
      setLogs([...collected]);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      setLogs([...collected, { type: 'error', text: err.message || 'Runtime error' }]);
      setRunning(false);
    };

    worker.postMessage(code);
  };

  const handleRun = () => {
    if (mode === 'html') {
      setHtmlDoc(code);
    } else {
      runJavaScript();
    }
  };

  const handleReset = () => {
    setCode(initialCode || (mode === 'html' ? DEFAULT_HTML : DEFAULT_JS));
    setLogs([]);
    setHtmlDoc('');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-indigo-500" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">Interactive Code Playground</span>
          <div className="ml-2 inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMode('js')}
              className={`rounded-md px-2.5 py-1 ${
                mode === 'js' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              JavaScript
            </button>
            <button
              type="button"
              onClick={() => setMode('html')}
              className={`rounded-md px-2.5 py-1 ${
                mode === 'html' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              HTML / CSS
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Play className="h-3 w-3 fill-current" /> {running ? 'Running...' : 'Run Code'}
          </button>
        </div>
      </div>

      <textarea
        rows={8}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300 outline-none focus:border-indigo-500"
      />

      {expectedOutput && (
        <div className="rounded-xl bg-white p-3 font-mono text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <strong>Expected Output:</strong> {expectedOutput}
        </div>
      )}

      {mode === 'js' && logs.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs">
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Console Output
          </div>
          <div className="space-y-1">
            {logs.map((entry, idx) => (
              <div
                key={idx}
                className={
                  entry.type === 'error'
                    ? 'text-rose-400'
                    : entry.type === 'warn'
                    ? 'text-amber-300'
                    : 'text-slate-100'
                }
              >
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'html' && htmlDoc && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700">
          <div className="border-b border-slate-200 bg-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Live HTML Preview
          </div>
          <iframe
            title="Live HTML Preview"
            sandbox="allow-scripts"
            srcDoc={htmlDoc}
            className="h-52 w-full border-0 bg-white"
          />
        </div>
      )}
    </div>
  );
}
