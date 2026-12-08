import React from 'react';
import Link from 'next/link';

export const MCP_AI_TOOL_SCHEMA_FAQS = [
    {
        question: 'What is the Model Context Protocol (MCP 2025-06) tool schema format?',
        answer:
            'Model Context Protocol (MCP) standardizes how AI agents and IDEs discover and invoke external tools. Each MCP tool defines a unique name, optional display title, a clear description, a JSON Schema inputSchema (with type: "object"), optional structured outputSchema, and behavioral annotations (readOnlyHint, destructiveHint, idempotentHint, openWorldHint).',
    },
    {
        question: 'Why does OpenAI strict: true reject standard optional JSON Schema parameters?',
        answer:
            'OpenAI Structured Outputs (strict: true) compiles your JSON Schema into a constrained decoding grammar that requires every object to set additionalProperties: false and list every property inside the required[] array. To model an optional parameter in strict mode, include it in required[] and use a nullable type union like ["string", "null"]—which our OpenAI Strict exporter handles automatically.',
    },
    {
        question: 'How does Google Gemini FunctionDeclaration differ from OpenAI and Claude schemas?',
        answer:
            'Google Gemini Function Declarations use UPPERCASE schema types (OBJECT, STRING, INTEGER, NUMBER, BOOLEAN, ARRAY), represent nullable fields with nullable: true instead of type arrays, and omit unsupported JSON Schema keywords like additionalProperties or pattern. Our Gemini compiler transforms your schema automatically.',
    },
    {
        question: 'Can I convert an existing OpenAI function schema into an MCP server or Claude tool?',
        answer:
            'Yes. Open the "3-Way Reverse Import" tab, paste any OpenAI function JSON, Anthropic Claude input_schema, MCP tool JSON, Google Gemini FunctionDeclaration, or a raw sample JSON payload, and KivaroTools loads it into the visual builder so you can export to all 10 targets in one click.',
    },
    {
        question: 'How does the Live Tool-Call Payload Validator work?',
        answer:
            'Paste the JSON arguments returned by an LLM (or click Generate Valid Mock JSON) in the Live Payload Validator tab. Our recursive browser-local validator checks required keys, nested objects, arrays, enums, string formats (email, uri, uuid, date, date-time, ipv4), min/max bounds, regex patterns, and additionalProperties: false in real time.',
    },
    {
        question: 'Why does the 16-rule linter warn about unconstrained strings on destructive tools?',
        answer:
            'When an MCP tool has destructiveHint: true (such as issuing a refund, deleting records, or sending emails), unconstrained string inputs increase prompt-injection blast radius. Adding maxLength, enum values, or a strict regex pattern (like ^ch_[a-zA-Z0-9]+$) constrains what the LLM can pass.',
    },
    {
        question: 'How does the prompt token overhead estimator help reduce AI API costs?',
        answer:
            'Every tool schema you attach to an LLM call is injected into the system prompt on every turn. Our live token counter estimates the token footprint of your serialized schema so you can keep descriptions crisp and avoid bloating per-request costs across large agent toolsets.',
    },
    {
        question: 'Can I export ready-to-run TypeScript (Zod / MCP SDK / Vercel AI SDK) and Python (FastMCP / Pydantic v2) code?',
        answer:
            'Yes. Alongside JSON schemas for MCP 2025-06 (with optional outputSchema), OpenAI Strict, Claude, and Gemini, KivaroTools compiles clean, hyphen-safe typed boilerplate for @modelcontextprotocol/sdk (TypeScript), FastMCP (Python with ToolAnnotations), Vercel AI SDK, standalone Zod schemas, nested Pydantic v2 BaseModels, and TypeScript interfaces.',
    },
    {
        question: 'Are my proprietary API schemas or tool definitions uploaded to a server?',
        answer:
            'No. All schema editing, 16-rule multi-provider linting, payload validation, reverse importing, and code generation run 100% client-side in your browser RAM with zero server requests or API keys.',
    },
    {
        question: 'How do shareable schema links work without a backend database?',
        answer:
            'Clicking "Share Schema Link" encodes your tool definition into a URL-safe Base64 fragment (#tool=...). Because URL hash fragments are never sent to web servers, your teammates can open the exact schema locally with zero cloud storage.',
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Design Once, Deploy Everywhere: MCP 2025-06, OpenAI Strict, Claude &amp; Gemini Tool Schemas
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Building production AI agents means maintaining identical tool contracts across incompatible JSON Schema
                    dialects. OpenAI&apos;s <code className="text-xs">strict: true</code> mode enforces{' '}
                    <code className="text-xs">additionalProperties: false</code> and requires every field in{' '}
                    <code className="text-xs">required[]</code>; Anthropic expects <code className="text-xs">input_schema</code>;
                    Google Gemini requires uppercase types (<code className="text-xs">OBJECT</code>,{' '}
                    <code className="text-xs">STRING</code>); and Model Context Protocol (MCP) adds behavioral{' '}
                    <code className="text-xs">annotations</code> and structured <code className="text-xs">outputSchema</code>.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools lets AI engineers visually design nested tool schemas (or reverse-import existing JSON), lint
                    with 16 multi-provider rules simultaneously, test simulated LLM tool-call arguments with real format
                    validation locally, and export production code for 10 TypeScript, Python, and JSON targets.
                </p>
            </div>

            {/* Multi-Provider Schema Dialect Comparison */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    AI Tool Schema Dialect Comparison (MCP vs. OpenAI vs. Claude vs. Gemini)
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Rule / Field</th>
                                <th className="py-3 px-3 font-semibold">MCP Spec</th>
                                <th className="py-3 px-3 font-semibold">OpenAI Strict</th>
                                <th className="py-3 px-3 font-semibold">Anthropic Claude</th>
                                <th className="py-3 pl-3 font-semibold">Google Gemini</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Schema Key</td>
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
                                <td className="py-3 px-3">required + [&quot;type&quot;,&quot;null&quot;]</td>
                                <td className="py-3 px-3">Omit from required</td>
                                <td className="py-3 pl-3">Omit or nullable: true</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FAQs */}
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

            {/* Internal Related Developer Tools */}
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