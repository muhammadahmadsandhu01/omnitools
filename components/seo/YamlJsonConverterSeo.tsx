import React from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  CheckCircle2,
  Code2,
  FileCode2,
  HelpCircle,
  Layers,
  ShieldCheck,
  Terminal,
  AlertTriangle,
  Gauge,
} from 'lucide-react';

export interface SeoMetaConfig {
  title: string;
  description: string;
  slug: string;
  category: string;
  canonicalUrl: string;
  keywords: string[];
}

export const YAML_JSON_SEO_META: SeoMetaConfig = {
  title: 'YAML to JSON & JSON to YAML Converter Online | KivaroTools',
  description:
    'Convert YAML to JSON and JSON/JSONC to YAML locally in your browser. Supports YAML 1.2/1.1, multi-doc streams, 64-bit BigInt, Tree view, and DevOps linting.',
  slug: 'yaml-json-converter',
  category: 'developer',
  canonicalUrl: 'https://kivarotools.com/developer/yaml-json-converter',
  keywords: [
    'yaml to json converter',
    'json to yaml converter',
    'yaml 1.2 vs 1.1 norway problem',
    'multi-document yaml to json array',
    'yaml to ndjson converter',
    'jsonc to yaml converter',
    'kubernetes yaml validator',
    'client-side yaml json converter',
  ],
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const YAML_JSON_FAQS: FaqItem[] = [
  {
    question:
      'Are my YAML manifests, .env configs, or JSON payloads uploaded to a server?',
    answer:
      'No. All parsing, multi-document splitting, anchor expansion, DevOps schema linting, and CSV/Excel audit generation run locally inside your browser using lib/yamlJsonConverterEngine.ts. Files up to 15 MB are read directly in browser memory and never sent over the network.',
  },
  {
    question:
      'What is the difference between YAML 1.2 Core and YAML 1.1 Legacy ("the Norway problem")?',
    answer:
      'In YAML 1.1, unquoted values such as NO, yes, on, and off are parsed as booleans, leading-zero numbers like 0755 are parsed as octal (493), and colon values like 22:22 are parsed as base-60 integers (1342). YAML 1.2 Core limits bare booleans to true/false and keeps NO, on, and 22:22 as strings. This tool defaults to YAML 1.2 Core, lets you switch to YAML 1.1 Legacy in the Options drawer, flags every cross-version scalar in the Norway & BigInt tab, and offers one-click Auto-Quote All.',
  },
  {
    question:
      'How does this converter handle multi-document YAML files separated by ---?',
    answer:
      'When a YAML file contains multiple documents separated by --- (common in Kubernetes manifests), you can output all documents as a JSON Array ([doc1, doc2]), as NDJSON / JSON Lines (1 doc/line), or choose First Document Only. You can also open the Multi-Doc tab to filter resources by kind, name, or content and copy or download individual documents.',
  },
  {
    question:
      'What happens to YAML anchors (&), aliases (*), and merge keys (<<) when converting to JSON?',
    answer:
      'JSON does not support references or merge keys, so when Resolve << Merge Keys is ON (default), anchored blocks are cloned and merged into each target object without overwriting keys already defined on the child mapping. Converting that JSON back to YAML produces expanded YAML without the original anchor definitions. To prevent recursive alias bombs, expansion is capped at 1,000 alias resolutions and 10,000 expanded nodes.',
  },
  {
    question:
      'How are 64-bit integers like Snowflake IDs protected from JavaScript rounding?',
    answer:
      'Standard JavaScript JSON.parse() converts numbers to IEEE-754 64-bit floats, which lose precision above Number.MAX_SAFE_INTEGER (9007199254740991). Under Options → 64-Bit BigInt Guard, this converter defaults to Exact Unquoted Number (No Rounding) using native BigInt inspection, or you can switch to Convert BigInt to String ("9007...") or Standard JS IEEE-754 Float.',
  },
  {
    question:
      'Can I preserve comments when converting between YAML and JSON (JSONC)?',
    answer:
      'Strict RFC 8259 JSON does not allow comments, so # comments are omitted in standard JSON output and listed separately in the Comments tab. If you turn on Preserve # ↔ // Comments (JSONC) in the Options drawer, YAML # comments are emitted as // comments in JSONC output, and // or /* */ comments in JSONC input are carried over as # comments when converting to YAML.',
  },
  {
    question:
      'Why does my YAML fail to convert, and what does the Linter tab check?',
    answer:
      'Common syntax errors include leading tab characters (forbidden for YAML indentation), uneven block indentation, missing colons, and duplicate keys in the same mapping. The Linter tab reports syntax errors and duplicate keys with line numbers, and—when DevOps Schema Linter is enabled—checks structural rules for Kubernetes (apiVersion, kind, metadata.name, :latest tags, privileged containers, resource limits), Docker Compose (obsolete version key, missing image/build), GitHub Actions (on: coerced to boolean, missing runs-on), and OpenAPI 3.x (info, paths).',
  },
  {
    question: 'What file size and processing limits apply in the browser?',
    answer:
      'Uploaded files are capped at 15 MB (MAX_SAFE_YAML_JSON_BYTES) for browser stability, and accepted file extensions are .yaml, .yml, .json, .jsonc, .ndjson, and .txt. Anchor expansion is capped at 1,000 alias resolutions (10,000 expanded nodes). Because all work runs on your device, responsiveness on multi-megabyte files depends on your browser and available RAM.',
  },
];

const HOW_TO_STEPS = [
  {
    name: 'Paste, upload, or load a sample file',
    text: 'Paste YAML, JSON, or JSONC into the source editor, drop a local file up to 15 MB (.yaml, .yml, .json, .jsonc, .ndjson, or .txt), or click one of the 4 preset buttons in the Samples strip.',
  },
  {
    name: 'Select direction and spec options',
    text: 'Use Auto, YAML → JSON, or JSON → YAML in the top toolbar. Open Options to configure YAML 1.2 Core vs. YAML 1.1 Legacy, Multi-Doc mode (JSON Array, NDJSON, or First Document Only), 64-Bit BigInt Guard, DevOps Schema Linter, Indentation, YAML Quote Style, and toggle switches.',
  },
  {
    name: 'Inspect output, Tree view, Linter, and Norway traps',
    text: 'Switch between Code and Tree in the output tab to search keys and copy JSONPath expressions, review syntax and DevOps checks in Linter, inspect scalar risks in Norway & BigInt (with one-click Auto-Quote All), or filter streams in Multi-Doc.',
  },
  {
    name: 'Copy, download, grab CLI snippets, or export audits',
    text: 'Click Copy (or press Ctrl/Cmd+Alt+C), download .JSON, .NDJSON, or .YAML, open CLI for equivalent yq CLI, Node.js, and Python commands, or export Audit .CSV and Audit .XLSX reports.',
  },
];

export default function YamlJsonSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: YAML_JSON_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Convert YAML and JSON in the Browser',
    description:
      'Convert YAML 1.2/1.1 to JSON or JSON/JSONC to YAML locally, inspect multi-document streams and Norway traps, and export validated output.',
    step: HOW_TO_STEPS.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };

  return (
    <article className="mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
      {/* Structured Data (FAQPage & HowTo — synced 1-to-1 with visible content) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      {/* Intro: Direct Answer to Main Intent */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm">
        <p className="text-base leading-relaxed text-slate-700 dark:text-slate-200">
          Convert YAML to JSON and JSON or JSONC back to YAML directly in your browser without
          uploading files or installing command-line packages. Built on a local TypeScript engine
          supporting files up to 15 MB, this converter handles YAML 1.2 Core and YAML 1.1 Legacy
          rules, multi-document (<code>---</code>) Kubernetes streams, anchor and{' '}
          <code>&lt;&lt;</code> merge-key expansion, 64-bit integer precision, and structural
          DevOps linting in one workspace.
        </p>
      </section>

      {/* Section 1: How to Use (Matches Exact Upgraded UI Labels) */}
      <section aria-labelledby="how-to-convert-yaml-json" className="space-y-5">
        <div className="flex items-center gap-2.5">
          <ArrowLeftRight className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2
            id="how-to-convert-yaml-json"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            How to Convert YAML and JSON in This Tool
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HOW_TO_STEPS.map((step, index) => (
            <div
              key={step.name}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5"
            >
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                {index + 1}. {step.name}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Key Features & Inspection Modes */}
      <section aria-labelledby="key-features-modes" className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <h2
            id="key-features-modes"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Key Features &amp; Inspection Modes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              YAML 1.2 Core vs. YAML 1.1 Legacy &amp; Auto-Quote Fix
            </h3>
            <p className="text-sm leading-relaxed">
              The <strong>Options</strong> drawer defaults to{' '}
              <strong>YAML 1.2 Core (Safe — NO stays &quot;NO&quot;)</strong> and lets you toggle{' '}
              <strong>YAML 1.1 Legacy (NO → false, 0755 → 493)</strong> when targeting older
              parsers. The <strong>Norway &amp; BigInt</strong> tab lists every ambiguous bare
              boolean, leading-zero octal, base-60 colon value, and integer exceeding{' '}
              <code>Number.MAX_SAFE_INTEGER</code>, with a one-click{' '}
              <strong>Auto-Quote All</strong> button to safely quote risky scalars.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Multi-Document (<code>---</code>) Streams, Anchors &amp; <code>&lt;&lt;</code> Merge
              Keys
            </h3>
            <p className="text-sm leading-relaxed">
              Multi-document YAML files can be serialized as a{' '}
              <strong>JSON Array ([doc1, doc2])</strong>,{' '}
              <strong>NDJSON / JSON Lines (1 doc/line)</strong>, or{' '}
              <strong>First Document Only</strong>. When multiple documents are detected, the{' '}
              <strong>Multi-Doc</strong> tab lets you filter by kind, name, or content and copy or
              download any single document. Anchors (<code>&amp;</code>), aliases (<code>*</code>),
              and <code>&lt;&lt;</code> merge keys expand automatically when{' '}
              <strong>Resolve &lt;&lt; Merge Keys</strong> is ON.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Interactive Tree Viewer, JSONPath Copy &amp; CLI Snippets
            </h3>
            <p className="text-sm leading-relaxed">
              Inside <strong>JSON Output</strong> or <strong>YAML Output</strong>, toggle between{' '}
              <strong>Code</strong> and <strong>Tree</strong> to filter keys or values,{' '}
              <strong>Expand All</strong> or <strong>Collapse</strong> nodes, and copy exact
              JSONPath expressions or subtrees. Need to automate the same step in CI? Click{' '}
              <strong>CLI</strong> in the toolbar to copy matching <strong>yq CLI</strong>,{' '}
              <strong>Node.js</strong>, or <strong>Python</strong> snippets reflecting your active
              direction and indentation.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Built-In DevOps Linting &amp; CWE-1236 Safe Audit Exports
            </h3>
            <p className="text-sm leading-relaxed">
              The <strong>Linter</strong> tab pairs syntax and duplicate-key diagnostics with
              auto-detected checks for <strong>Kubernetes</strong>,{' '}
              <strong>Docker Compose</strong>, <strong>GitHub Actions</strong>, and{' '}
              <strong>OpenAPI 3.x</strong>. Export findings via <strong>Audit .CSV</strong> or{' '}
              <strong>Audit .XLSX</strong> (3-sheet workbook: <em>Audit Summary</em>,{' '}
              <em>Syntax and DevOps Lint</em>, and <em>Norway Traps and BigInt</em>), with leading
              formula characters (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>)
              escaped to mitigate spreadsheet formula injection (CWE-1236).
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Worked Examples (Clearly Labeled Fictional Samples) */}
      <section aria-labelledby="worked-examples" className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <h2
            id="worked-examples"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Worked Examples (Fictional Sample Configurations)
          </h2>
        </div>

        {/* Sample 1 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Fictional Sample 1: YAML 1.2 Core vs. YAML 1.1 Traps &amp; 64-Bit Integer Preservation
          </h3>
          <p className="text-sm leading-relaxed">
            This fictional shipping config includes a country code (<code>NO</code>), a Unix file
            mode (<code>0755</code>), and a 64-bit deployment ID above{' '}
            <code>Number.MAX_SAFE_INTEGER</code>. Under <strong>YAML 1.2 Core</strong> with{' '}
            <strong>Exact Unquoted Number (No Rounding)</strong>, the values convert cleanly
            without boolean coercion or float truncation:
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                YAML Input (Fictional Sample)
              </p>
              <pre className="rounded-lg bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {`# Fictional sample config
service: example-shipping-api
region_country: NO
script_mode: 0755
release_id: 9007199254740993`}
              </pre>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                JSON Output (YAML 1.2 Core + Exact BigInt)
              </p>
              <pre className="rounded-lg bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {`{
  "service": "example-shipping-api",
  "region_country": "NO",
  "script_mode": 755,
  "release_id": 9007199254740993
}`}
              </pre>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Note: In <strong>YAML 1.1 Legacy</strong> mode, unquoted <code>NO</code> parses as{' '}
            <code>false</code> and <code>0755</code> parses as octal <code>493</code>. Clicking{' '}
            <strong>Auto-Quote All</strong> in the <strong>Norway &amp; BigInt</strong> tab quotes
            ambiguous tokens so both YAML 1.1 and 1.2 parsers read them identically.
          </p>
        </div>

        {/* Sample 2 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Fictional Sample 2: Expanding Anchors (<code>&amp;</code>) and Merge Keys (
            <code>&lt;&lt;</code>) to JSON
          </h3>
          <p className="text-sm leading-relaxed">
            In this fictional Compose-style snippet, <code>web</code> inherits defaults from{' '}
            <code>&amp;base_runtime</code> via <code>&lt;&lt;: *base_runtime</code> while
            overriding <code>retries</code>:
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                YAML Input (Fictional Sample)
              </p>
              <pre className="rounded-lg bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {`x-defaults: &base_runtime
  restart: unless-stopped
  retries: 2
services:
  web:
    <<: *base_runtime
    image: example/web:1.4.2
    retries: 5`}
              </pre>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                JSON Output (Resolve &lt;&lt; Merge Keys: ON)
              </p>
              <pre className="rounded-lg bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {`{
  "x-defaults": {
    "restart": "unless-stopped",
    "retries": 2
  },
  "services": {
    "web": {
      "restart": "unless-stopped",
      "retries": 5,
      "image": "example/web:1.4.2"
    }
  }
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Privacy & How Client-Side Conversion Works */}
      <section aria-labelledby="privacy-client-side" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <h2
            id="privacy-client-side"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Privacy &amp; How Client-Side Conversion Works
          </h2>
        </div>
        <p className="text-sm leading-relaxed">
          Every conversion step—format auto-detection, YAML stream parsing, JSON/JSONC comment
          extraction, anchor expansion, DevOps schema linting, and CSV/Excel report generation—runs
          entirely in your browser tab via <code>lib/yamlJsonConverterEngine.ts</code>. No pasted
          text or uploaded file is transmitted to a remote API, and there is no server-side
          &quot;Save Online&quot; link storage.
        </p>
        <p className="text-sm leading-relaxed">
          To keep editing smooth while typing, the interface defers heavy re-parses and tree search
          filtering with React <code>useDeferredValue</code>, maintains an in-memory{' '}
          <strong>Undo</strong> history for destructive actions (like <strong>Swap</strong>,{' '}
          <strong>Auto-Quote All</strong>, and <strong>Clear</strong>), and supports keyboard
          shortcuts: <code>Ctrl/⌘ + Shift + S</code> (Swap), <code>Ctrl/⌘ + Alt + C</code> (Copy
          Output), <code>Ctrl/⌘ + Z</code> (Undo outside the editor), <code>← / →</code> (Switch
          inspector tabs), and <code>Esc</code> (Close popovers).
        </p>
      </section>

      {/* Section 5: Performance, Limits & Honest Caveats */}
      <section aria-labelledby="performance-and-limits" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Gauge className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <h2
            id="performance-and-limits"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Performance, Limits &amp; Honest Caveats
          </h2>
        </div>
        {/* [VERIFY]: Performance is described qualitatively; add measured benchmarks if supplied. */}
        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
          <li>
            <strong>15 MB file cap:</strong> Uploaded files larger than 15 MB (
            <code>MAX_SAFE_YAML_JSON_BYTES</code>) are rejected to protect browser memory. Accepted
            extensions are <code>.yaml</code>, <code>.yml</code>, <code>.json</code>,{' '}
            <code>.jsonc</code>, <code>.ndjson</code>, and <code>.txt</code>.
          </li>
          <li>
            <strong>Alias-bomb protection ceiling:</strong> Anchor expansion stops at 1,000 alias
            resolutions or 10,000 expanded nodes (<code>MAX_ALIAS_EXPANSIONS</code>) and reports a{' '}
            <code>YAML_ALIAS_EXPANSION_LIMIT</code> diagnostic so deeply nested recursive aliases
            cannot freeze the tab.
          </li>
          <li>
            <strong>Device-dependent speed:</strong> Typical configuration files convert
            interactively as you type, while multi-megabyte inputs depend on your device CPU,
            browser engine, and available RAM.
          </li>
          <li>
            <strong>Inherent JSON format boundaries:</strong> Strict RFC 8259 JSON has no syntax
            for comments, anchors, aliases, or multiple root documents. Enabling{' '}
            <strong>Preserve # ↔ // Comments (JSONC)</strong> produces JSONC rather than strict
            JSON, and round-tripping YAML → JSON → YAML expands anchors permanently.
          </li>
          <li>
            <strong>Static DevOps linter scope:</strong> The built-in Kubernetes, Docker Compose,
            GitHub Actions, and OpenAPI 3.x checks inspect common structural and safety rules—they
            do not replace full OpenAPI/Kubernetes CRD schema validation or cluster dry-runs.
          </li>
        </ul>
      </section>

      {/* Section 6: Common YAML & JSON Conversion Mistakes */}
      <section aria-labelledby="common-mistakes" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <h2
            id="common-mistakes"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Common YAML &amp; JSON Conversion Mistakes
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Tab characters in YAML indentation
            </h3>
            <p>
              YAML forbids leading <code>\t</code> tabs for block indentation. If pasted YAML uses
              tabs, the <strong>Linter</strong> tab flags <code>YAML_TAB_INDENTATION</code> with
              the exact line so you can replace tabs with 2 or 4 spaces.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Silent duplicate keys in mappings
            </h3>
            <p>
              Repeating a key (such as two <code>env:</code> or <code>ports:</code> blocks) causes
              standard parsers to quietly overwrite the earlier block. Keep{' '}
              <strong>Flag Duplicate Keys: ON</strong> to catch <code>YAML_DUPLICATE_KEY</code> and{' '}
              <code>JSON_DUPLICATE_KEY</code> warnings before deploying.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Unquoted ports, versions, and country codes
            </h3>
            <p>
              Values like <code>NO</code>, <code>on</code>, <code>0755</code>, <code>22:22</code>,
              or <code>1.10</code> can change type across YAML 1.1 and 1.2 parsers. Quote them as
              strings—or use <strong>Auto-Quote All</strong>—whenever string fidelity matters.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Multiline block scalar chomping (<code>|-</code>, <code>|</code>, <code>|+</code>)
            </h3>
            <p>
              Literal (<code>|</code>) preserves line breaks while folded (<code>&gt;</code>) joins
              single newlines into spaces. Use strip (<code>|-</code>) to remove trailing newlines,
              clip (<code>|</code>) for one trailing newline, or keep (<code>|+</code>) to retain
              trailing blank lines.
            </p>
          </div>
        </div>
      </section>

      {/* Section 7: Neutral Comparison Table (Verified 2026-12-09) */}
      <section aria-labelledby="converter-comparison" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <FileCode2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2
            id="converter-comparison"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Comparing Online YAML ↔ JSON Converters
          </h2>
        </div>
        <p className="text-sm leading-relaxed">
          Below is a factual feature comparison of publicly stated capabilities across popular
          browser-based YAML/JSON converters (pricing, sign-up, direction, processing location, and
          spec options as listed on each tool&apos;s page):
        </p>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                <th className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">
                  Tool
                </th>
                <th className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">
                  Pricing &amp; Sign-Up
                </th>
                <th className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">
                  Processing
                </th>
                <th className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">
                  Direction &amp; Multi-Doc
                </th>
                <th className="p-3 font-bold border-b border-slate-200 dark:border-slate-700">
                  Notable Options Stated
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/40">
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">KivaroTools</td>
                <td className="p-3">Free, no sign-up</td>
                <td className="p-3">Client-side in browser (15 MB file cap)</td>
                <td className="p-3">Bidirectional; JSON Array, NDJSON, First Doc</td>
                <td className="p-3">
                  YAML 1.2 &amp; 1.1, Auto-Quote, 64-bit BigInt, Tree view, K8s/Docker/GHA/OpenAPI
                  linter, CLI snippets, CSV/XLSX audit
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">CtrlOps</td>
                <td className="p-3">Free, no sign-up</td>
                <td className="p-3">Client-side in browser; works offline</td>
                <td className="p-3">YAML → JSON (separate reverse page); Array &amp; JSON Lines</td>
                <td className="p-3">
                  YAML 1.2 &amp; 1.1 (Ansible) warnings, exact large numbers, CloudFormation short
                  tags, key sort
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">Xerobit</td>
                <td className="p-3">Free, no sign-up</td>
                <td className="p-3">Client-side in browser</td>
                <td className="p-3">Bidirectional (YAML ↔ JSON); multi-doc not stated</td>
                <td className="p-3">YAML 1.2 Core (js-yaml v4), 2/4-space indent, Swap, Sample</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">ReqBin</td>
                <td className="p-3">Free (optional account for cloud projects)</td>
                <td className="p-3">Client-side in browser</td>
                <td className="p-3">YAML → JSON (separate reverse page); JSON Array</td>
                <td className="p-3">
                  Tree view, Minify, built-in YAML linter, anchor &amp; merge-key expansion
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">
                  Online YAML Tools
                </td>
                <td className="p-3">Free, no account</td>
                <td className="p-3">Client-side in browser</td>
                <td className="p-3">YAML → JSON (separate reverse page); multi-doc not stated</td>
                <td className="p-3">
                  Spaces/tabs/minify indent, tool chaining, URL <code>?input=</code> parameter
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-900 dark:text-white">
                  JSON Formatter
                </td>
                <td className="p-3">Free (optional login for private saved links)</td>
                <td className="p-3">Optional Save Online stores links on server</td>
                <td className="p-3">YAML → JSON (separate reverse tool); multi-doc not stated</td>
                <td className="p-3">Load URL, Upload file, Plain JSON, shareable links</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 8: Frequently Asked Questions (8 Real FAQs, 1-to-1 with JSON-LD) */}
      <section aria-labelledby="yaml-json-faq" className="space-y-5">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2
            id="yaml-json-faq"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {YAML_JSON_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 sm:p-5"
            >
              <summary className="cursor-pointer list-none font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <span className="text-slate-400 group-open:rotate-45 transition-transform text-lg leading-none">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Section 9: Related Developer Tools (5 Verified Internal Links from config/toolsData.ts) */}
      <section aria-labelledby="related-developer-tools" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <h2
            id="related-developer-tools"
            className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Related Developer Tools
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/developer/json-formatter"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>JSON Formatter, Validator &amp; Tree Viewer</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Beautify, minify, validate, and inspect large JSON documents locally in your browser.
            </p>
          </Link>

          <Link
            href="/developer/json-converter"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>JSON to CSV, Excel (.xlsx), XML &amp; JSONL Converter</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Flatten nested JSON arrays into spreadsheets and structured data formats client-side.
            </p>
          </Link>

          <Link
            href="/developer/openapi-to-typescript"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>OpenAPI (Swagger) to TypeScript &amp; Zod Generator</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Turn validated OpenAPI YAML or JSON specs into TypeScript types, Zod schemas, and
              mocks.
            </p>
          </Link>

          <Link
            href="/developer/sql-formatter"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>SQL Query Formatter &amp; AST Linter</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Format, lint, and inspect SQL queries across 19 database dialects without uploads.
            </p>
          </Link>

          <Link
            href="/developer/base64-encoder"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Base64 Encoder &amp; Decoder</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Encode or decode Base64 and Base64URL strings for Kubernetes Secrets and config
              payloads.
            </p>
          </Link>
        </div>
      </section>
    </article>
  );
}
// END OF FILE: YamlJsonConverterSeo.tsx