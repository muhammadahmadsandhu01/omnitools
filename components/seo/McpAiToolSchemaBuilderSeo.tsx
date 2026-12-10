import React from 'react';
import Link from 'next/link';

export const MCP_AI_TOOL_SCHEMA_FAQS = [
    {
        question: 'What is the Model Context Protocol (MCP 2025-06) tool schema format?',
        answer:
            'Model Context Protocol (MCP) standardizes how AI agents and IDEs discover and call external tools. Each MCP tool defines a unique name, an optional display title, a clear description, a JSON Schema inputSchema with type: "object", an optional structured outputSchema, and behavioral annotations (readOnlyHint, destructiveHint, idempotentHint, and openWorldHint).',
    },
    {
        question: 'Why does OpenAI strict: true reject optional JSON Schema parameters and nullable enums?',
        answer:
            'OpenAI Structured Outputs (strict: true) compiles a tool schema into a constrained decoding grammar that requires additionalProperties: false on every object and requires every property name to appear in required[]. To model an optional field in strict mode, include it in required[] with a nullable type union such as ["string", "null"]. For nullable string enums, OpenAI Strict requires anyOf: [{ type: "string", enum: [...] }, { type: "null" }], which the OpenAI Strict exporter generates automatically.',
    },
    {
        question: 'How does Google Gemini FunctionDeclaration differ from OpenAI and Claude schemas?',
        answer:
            'Google Gemini Function Declarations use UPPERCASE type names (OBJECT, STRING, INTEGER, NUMBER, BOOLEAN, ARRAY), represent nullable fields with nullable: true instead of type arrays, and omit unsupported JSON Schema keywords such as pattern, minLength, maxLength, minimum, maximum, and additionalProperties. The Gemini exporter applies these conversions and lists every change in Dialect Transformation Notes.',
    },
    {
        question: 'Can I import an existing OpenAI, Claude, MCP, or Gemini schema or a sample JSON payload?',
        answer:
            'Yes. Open the 3-Way Reverse Import tab to paste JSON, drag and drop a .json file (up to 1 MB), or load one of three built-in samples (Sample Payload, OpenAI Strict, or Claude Tool). The importer unwraps tool arrays, { tools: [...] } wrappers, OpenAI json_schema envelopes, and anyOf/oneOf nullable unions, and scans up to 50 array elements when inferring from sample payloads.',
    },
    {
        question: 'How does the Live Payload Validator test LLM tool-call arguments?',
        answer:
            'Open the Live Payload Validator tab and paste tool-call JSON arguments, click Generate Valid Mock JSON, or click Test Invalid Payload to verify error reporting. The recursive browser-local validator checks required keys, nested objects, arrays of objects and numbers, enums, min/max numeric and length bounds, string formats (email, uri, uuid, date, calendar-validated date-time, and ipv4), regex patterns (with a ReDoS guard), and additionalProperties: false.',
    },
    {
        question: 'Why does the 16-Rule Linter warn about unconstrained strings on destructive tools?',
        answer:
            'When a tool sets destructiveHint: true (for actions such as issuing refunds, deleting records, or sending external messages), unconstrained string arguments widen the impact of prompt injection. Rule SEC-001 flags string parameters that lack maxLength, enum values, or a regex pattern so you can tighten input guardrails before deployment.',
    },
    {
        question: 'How does FastMCP Python export handle nested objects and required nullable parameters?',
        answer:
            'The FastMCP Python exporter generates typed Pydantic v2 BaseModel classes above @mcp.tool for nested objects and arrays of objects instead of falling back to untyped dict[str, Any]. Parameters marked both required and nullable keep Optional[T] without a default = None value, while truly optional parameters are ordered after required parameters with = None to satisfy Python syntax.',
    },
    {
        question: 'How does the Prompt Token Budget estimator help control LLM API costs?',
        answer:
            'Every tool definition attached to a chat or agent request is sent in the prompt context on every turn. The Prompt Token Budget bar estimates tokens using a ~4 characters per token heuristic, compares your selected export target against the core MCP schema, and highlights when a single tool approaches a 1,000-token soft budget.',
    },
    {
        question: 'Are my proprietary API schemas or JSON payloads uploaded to a server?',
        answer:
            'No. Schema editing, 16-rule multi-provider linting, payload validation, reverse importing, and code compilation across all 10 targets run 100% locally in your browser with zero server uploads, zero API keys, and zero account sign-up.',
    },
    {
        question: 'How do shareable schema links work without cloud storage?',
        answer:
            'Clicking Share Schema Link encodes the tool definition as a URL-safe Base64 fragment (#tool=...). Because URL hash fragments are never transmitted to web servers by browsers, teammates can open and inspect the exact schema locally. Incoming share tokens are capped at 200,000 characters and recursively sanitized to a maximum depth of 8.',
    },
];

export default function McpAiToolSchemaBuilderSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: MCP_AI_TOOL_SCHEMA_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <section className="w-full max-w-5xl mx-auto mt-12 space-y-10 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            {/* 1. Intro */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Design Once, Compile to 10 AI Tool &amp; SDK Targets
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Build, lint, validate, and compile Model Context Protocol (MCP 2025-06), OpenAI Strict
                    Structured Outputs, Anthropic Claude, and Google Gemini tool schemas from a single visual
                    definition—100% locally in your browser. Instead of hand-maintaining diverging JSON files
                    for each model vendor, you define your input parameters once and export ready-to-use JSON,
                    TypeScript, Zod, Vercel AI SDK, FastMCP, and Pydantic v2 code.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    Cross-provider schema mismatches are a common cause of{' '}
                    <code className="text-xs">HTTP 400: Invalid schema for function</code> rejections when
                    connecting MCP servers to OpenAI <code className="text-xs">strict: true</code> or switching
                    between Claude and Gemini. KivaroTools catches incompatible keywords, missing{' '}
                    <code className="text-xs">required[]</code> entries, invalid regexes, and conflicting MCP
                    annotations before your agent hits production.
                </p>
            </div>

            {/* 2. Step-by-Step How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Build, Lint, and Validate an AI Tool Schema
                </h2>
                <ol className="list-decimal pl-5 space-y-3 text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">Start from a preset or reverse-import JSON:</strong>{' '}
                        Choose one of the <strong>8 Enterprise AI Tool Presets</strong> (such as Search Database,
                        Stripe Refund, or GitHub Create Issue), or open <strong>3-Way Reverse Import</strong> to
                        paste JSON, drag and drop a <code className="text-xs">.json</code> file (up to 1 MB), or
                        load the <strong>Sample Payload</strong>, <strong>OpenAI Strict</strong>, or{' '}
                        <strong>Claude Tool</strong> sample.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Edit parameters and constraints visually:</strong>{' '}
                        In <strong>Visual Schema Builder</strong>, configure the tool name, description,{' '}
                        <code className="text-xs">strict: true</code> toggle, optional{' '}
                        <code className="text-xs">outputSchema</code>, and collapsible{' '}
                        <strong>MCP Annotations</strong>. Under <strong>Input Parameters</strong>, add nested
                        objects or arrays, reorder or duplicate fields safely, and open{' '}
                        <strong>Constraints</strong> on any parameter to set <code className="text-xs">format</code>,{' '}
                        <code className="text-xs">pattern</code>, numeric/length bounds,{' '}
                        <code className="text-xs">enum</code> values, or a <strong>default (for mock)</strong>{' '}
                        value. Use <strong>Undo</strong> / <strong>Redo</strong> (<code className="text-xs">Ctrl/Cmd+Z</code>)
                        at any time.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Audit with the 16-Rule Linter:</strong>{' '}
                        Switch to <strong>16-Rule Linter</strong> to inspect provider-specific errors and warnings
                        for MCP, OpenAI Strict, Claude, and Gemini. Click any finding to jump directly to that
                        parameter card, or click <strong>1-Click Auto-Fix All Providers</strong> (reversible via
                        the visible Undo banner) to remediate naming, strictness, bounds, and empty nested objects.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Test simulated LLM payloads:</strong>{' '}
                        Open <strong>Live Payload Validator</strong> and click{' '}
                        <strong>Generate Valid Mock JSON</strong> to test a passing payload—including synthesized
                        strings for custom regexes—or click <strong>Test Invalid Payload</strong> to verify how
                        type mismatches, missing required fields, and extra strict keys are flagged.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Inspect transforms and export code:</strong>{' '}
                        In <strong>10-Target AI Tool &amp; SDK Exporter</strong>, select any target, review the{' '}
                        <strong>Prompt Token Budget</strong> bar and collapsible{' '}
                        <strong>Dialect Transformation Notes</strong>, then click <strong>Copy Code</strong>{' '}
                        (<code className="text-xs">Ctrl/Cmd+Shift+C</code>), <strong>Download</strong>, or{' '}
                        <strong>Share Schema Link</strong>.
                    </li>
                </ol>
            </div>

            {/* 3. Core Capabilities & Multi-Provider Dialect Reference */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Core Capabilities &amp; Multi-Provider Dialect Reference
                </h2>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        AI Tool Schema Dialect Comparison (MCP vs. OpenAI Strict vs. Claude vs. Gemini)
                    </h3>
                    <p className="text-sm leading-relaxed">
                        Each LLM provider enforces a different subset of JSON Schema. When you switch targets in
                        the exporter, <strong>Dialect Transformation Notes</strong> lists the exact JSON path of
                        every automatic conversion so nothing changes silently.
                    </p>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                    <th className="py-3 pr-4 font-semibold">Rule / Field</th>
                                    <th className="py-3 px-3 font-semibold">MCP 2025-06</th>
                                    <th className="py-3 px-3 font-semibold">OpenAI Strict</th>
                                    <th className="py-3 px-3 font-semibold">Anthropic Claude</th>
                                    <th className="py-3 pl-3 font-semibold">Google Gemini</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Schema Container</td>
                                    <td className="py-3 px-3 font-mono">inputSchema / outputSchema</td>
                                    <td className="py-3 px-3 font-mono">function.parameters</td>
                                    <td className="py-3 px-3 font-mono">input_schema</td>
                                    <td className="py-3 pl-3 font-mono">parameters</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Type Casing</td>
                                    <td className="py-3 px-3">lowercase</td>
                                    <td className="py-3 px-3">lowercase</td>
                                    <td className="py-3 px-3">lowercase</td>
                                    <td className="py-3 pl-3 font-semibold">UPPERCASE</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">additionalProperties</td>
                                    <td className="py-3 px-3">Optional</td>
                                    <td className="py-3 px-3 font-semibold">Mandatory false</td>
                                    <td className="py-3 px-3">Optional</td>
                                    <td className="py-3 pl-3">Omitted</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Optional Params</td>
                                    <td className="py-3 px-3">Omit from required</td>
                                    <td className="py-3 px-3">required[] + [&quot;type&quot;,&quot;null&quot;]</td>
                                    <td className="py-3 px-3">Omit from required</td>
                                    <td className="py-3 pl-3">Omit or nullable: true</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Nullable String Enum</td>
                                    <td className="py-3 px-3 font-mono">[&quot;string&quot;,&quot;null&quot;] + enum</td>
                                    <td className="py-3 px-3 font-mono">anyOf: [enum, null]</td>
                                    <td className="py-3 px-3 font-mono">[&quot;string&quot;,&quot;null&quot;] + enum</td>
                                    <td className="py-3 pl-3 font-mono">STRING + nullable: true</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Regex &amp; Bounds</td>
                                    <td className="py-3 px-3">Preserved</td>
                                    <td className="py-3 px-3">Preserved</td>
                                    <td className="py-3 px-3">Preserved</td>
                                    <td className="py-3 pl-3">Stripped automatically</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        10-Target JSON, TypeScript &amp; Python Code Generation
                    </h3>
                    <p className="text-sm leading-relaxed">
                        Alongside the four provider JSON schemas (MCP JSON, OpenAI Strict JSON, Anthropic Claude
                        JSON, and Google Gemini JSON), the compiler outputs six typed SDK and validation targets:
                        <strong> MCP TypeScript SDK</strong> (<code className="text-xs">@modelcontextprotocol/sdk</code>),{' '}
                        <strong>MCP Python FastMCP</strong> (with <code className="text-xs">ToolAnnotations</code>{' '}
                        and generated nested Pydantic v2 <code className="text-xs">BaseModel</code> classes),{' '}
                        <strong>Vercel AI SDK</strong>, standalone <strong>Zod Schema</strong> (emitting safe{' '}
                        <code className="text-xs">.regex(new RegExp(...))</code> expressions),{' '}
                        <strong>Pydantic v2 Models</strong> (keeping required-nullable fields as{' '}
                        <code className="text-xs">Field(..., ...)</code>), and{' '}
                        <strong>TypeScript Interface</strong>.
                    </p>
                </div>
            </div>

            {/* 4. Worked Example (Fictional Sample Data) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Example: Compiling a Fictional Support Ticket Tool Across Dialects
                </h2>
                <p className="text-sm leading-relaxed">
                    Consider a fictional sample tool <code className="text-xs">create_support_ticket</code> with
                    a required-nullable enum <code className="text-xs">priority</code> (
                    <code className="text-xs">[&quot;low&quot;, &quot;high&quot;]</code>) and a required{' '}
                    <code className="text-xs">sla_due_at</code> (<code className="text-xs">date-time</code>)
                    field. Below is how the same visual definition compiles for OpenAI Strict versus Google Gemini
                    (sample data only):
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            OpenAI Strict Output (Sample)
                        </h3>
                        <pre className="overflow-x-auto text-[11px] font-mono leading-relaxed text-slate-800 dark:text-slate-200">
                            {`{
  "type": "function",
  "function": {
    "name": "create_support_ticket",
    "strict": true,
    "parameters": {
      "type": "object",
      "properties": {
        "priority": {
          "description": "Ticket triage level.",
          "anyOf": [
            { "type": "string", "enum": ["low", "high"] },
            { "type": "null" }
          ]
        },
        "sla_due_at": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["priority", "sla_due_at"],
      "additionalProperties": false
    }
  }
}`}
                        </pre>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            Google Gemini Output (Sample)
                        </h3>
                        <pre className="overflow-x-auto text-[11px] font-mono leading-relaxed text-slate-800 dark:text-slate-200">
                            {`{
  "name": "create_support_ticket",
  "parameters": {
    "type": "OBJECT",
    "properties": {
      "priority": {
        "type": "STRING",
        "nullable": true,
        "description": "Ticket triage level.",
        "enum": ["low", "high"]
      },
      "sla_due_at": {
        "type": "STRING",
        "format": "date-time"
      }
    },
    "required": ["priority", "sla_due_at"]
  }
}`}
                        </pre>
                    </div>
                </div>
            </div>

            {/* 5. Privacy, Architecture & Honest Code Limitations */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Browser-Local Privacy, Performance &amp; Honest Limitations
                </h2>
                <p className="text-sm leading-relaxed">
                    Every calculation—visual tree editing, 16-rule linting, payload validation, reverse import,
                    and code compilation—executes locally in your browser with no backend API calls, no server
                    storage, and no analytics on your schema contents. Shareable links store the serialized tool
                    inside the URL hash (<code className="text-xs">#tool=...</code>), which browsers do not
                    transmit in HTTP requests. For payloads larger than 50 KB, live validation automatically
                    debounces by 180 ms to keep typing responsive (real-world speed depends on device CPU and
                    browser engine).
                </p>
                <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Built-In Limits &amp; Scope Caveats
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
                        <li>
                            <strong>Input &amp; file caps:</strong> Pasted JSON, uploaded{' '}
                            <code className="text-xs">.json</code> files, and validation payloads are capped at{' '}
                            <strong>1 MB</strong> (<code className="text-xs">1,000,000</code> bytes). Shareable
                            URL tokens are capped at <strong>200,000 characters</strong> and recursively
                            sanitized up to depth 8.
                        </li>
                        <li>
                            <strong>Nesting &amp; parameter limits:</strong> OpenAI Strict rule{' '}
                            <code className="text-xs">OAI-003</code> flags schemas deeper than 5 levels or above
                            100 total parameters. Sample JSON array inference scans up to 50 elements per array.
                        </li>
                        <li>
                            <strong>ReDoS protection:</strong> Patterns with nested quantifiers (such as{' '}
                            <code className="text-xs">(a+)+$</code>) or length above 500 characters are flagged
                            and skipped by the live payload validator rather than freezing the browser tab.
                        </li>
                        <li>
                            <strong>Mock defaults &amp; token counts:</strong> Editable{' '}
                            <code className="text-xs">default (for mock)</code> values populate generated mock
                            payloads without emitting <code className="text-xs">default</code> into JSON Schema
                            (preserving OpenAI Strict compatibility). Token counts use a ~4 characters/token
                            estimate rather than a model-specific BPE tokenizer.
                        </li>
                    </ul>
                </div>
            </div>

            {/* 6. Common Mistakes & Production Tips */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Common AI Tool Schema Mistakes &amp; Production Tips
                </h2>
                <ul className="list-disc pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">Leaving empty nested objects in OpenAI Strict mode:</strong>{' '}
                        An <code className="text-xs">object</code> with no child properties triggers rule{' '}
                        <code className="text-xs">OAI-002</code> and fails strict structured decoding. Define
                        explicit child keys or run <strong>1-Click Auto-Fix All Providers</strong>.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Confusing required-nullable with optional in Python SDKs:</strong>{' '}
                        A parameter that must be passed by the LLM—even when its value can be{' '}
                        <code className="text-xs">null</code>—should stay required (<code className="text-xs">Field(..., ...)</code>{' '}
                        in Pydantic v2 and <code className="text-xs">Optional[T]</code> without{' '}
                        <code className="text-xs">= None</code> in FastMCP).
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Skipping bounds on destructive actions:</strong>{' '}
                        Whenever <code className="text-xs">destructiveHint: true</code> is enabled, constrain
                        string IDs and amounts with <code className="text-xs">pattern</code>,{' '}
                        <code className="text-xs">enum</code>, <code className="text-xs">maxLength</code>, and
                        numeric <code className="text-xs">minimum</code> / <code className="text-xs">maximum</code>.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Bloating system prompts with verbose descriptions:</strong>{' '}
                        Keep descriptions concise (under 250 characters per tool) and watch the{' '}
                        <strong>Prompt Token Budget</strong> bar—especially when registering 10+ tools on an agent.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Relying on regex alone for calendar timestamps:</strong>{' '}
                        Invalid calendar dates like <code className="text-xs">2026-02-31T10:00:00Z</code> pass
                        naive regex checks. Use <code className="text-xs">format: &quot;date-time&quot;</code>{' '}
                        and verify edge cases in <strong>Live Payload Validator</strong>, which checks UTC
                        calendar rollover.
                    </li>
                </ul>
            </div>

            {/* 7. Neutral Comparison Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Other Browser Schema Tools
                </h2>
                <p className="text-sm leading-relaxed">
                    Different browser tools focus on different parts of the JSON Schema and MCP workflow. The
                    comparison below summarizes verifiable, publicly documented capabilities across four
                    browser-based tools:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Capability</th>
                                <th className="py-3 px-3 font-semibold">KivaroTools</th>
                                <th className="py-3 px-3 font-semibold">HiAPI Schema Generator</th>
                                <th className="py-3 px-3 font-semibold">jsoneditor.io</th>
                                <th className="py-3 pl-3 font-semibold">Spoold MCP Inspector</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Cost &amp; Sign-Up</td>
                                <td className="py-3 px-3">Free; no sign-up</td>
                                <td className="py-3 px-3">Free tool; account for API calls</td>
                                <td className="py-3 px-3">Free; no sign-up</td>
                                <td className="py-3 pl-3">Free; no sign-up</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Processing</td>
                                <td className="py-3 px-3">100% browser-local</td>
                                <td className="py-3 px-3">Browser-local generation</td>
                                <td className="py-3 px-3">Browser-local (opt-in AI assistant)</td>
                                <td className="py-3 pl-3">Browser-local parsing</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Primary Workflow</td>
                                <td className="py-3 px-3">Visual builder, 16-rule lint, import &amp; validator</td>
                                <td className="py-3 px-3">Sample JSON to structured output schema</td>
                                <td className="py-3 px-3">Sample JSON to Draft 2020-12 schema</td>
                                <td className="py-3 pl-3">Read-only mcp.json &amp; tools/list viewer</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Export Targets</td>
                                <td className="py-3 px-3">10 (MCP, OpenAI, Claude, Gemini, Zod, FastMCP, Pydantic, TS)</td>
                                <td className="py-3 px-3">JSON Schema + cURL, Python, Node.js</td>
                                <td className="py-3 px-3">JSON Schema (separate tools for TS/Zod/Go)</td>
                                <td className="py-3 pl-3">Inspect &amp; copy raw schema</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Payload Validator</td>
                                <td className="py-3 px-3">Built-in + valid/invalid mocks</td>
                                <td className="py-3 px-3">Not included on page</td>
                                <td className="py-3 px-3">Separate JSON Validator tool</td>
                                <td className="py-3 pl-3">Not included on page</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 8. FAQs */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {MCP_AI_TOOL_SCHEMA_FAQS.map((faq, idx) => (
                        <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                {faq.question}
                            </h3>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* 9. Related Developer Tools (5 Verified Published Internal Links) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Browser-Local AI &amp; API Developer Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/developer/openapi-to-typescript"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        OpenAPI to TypeScript &amp; Zod Generator →
                    </Link>
                    <Link
                        href="/developer/json-formatter"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        JSON Formatter &amp; Validator →
                    </Link>
                    <Link
                        href="/developer/regex-tester"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Regex Tester &amp; ReDoS Debugger →
                    </Link>
                    <Link
                        href="/seo/llms-txt-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        llms.txt AI Discovery Generator →
                    </Link>
                    <Link
                        href="/developer/jwt-debugger"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        JWT, PASETO &amp; SAML Security Debugger →
                    </Link>
                </div>
            </div>
        </section>
    );
}