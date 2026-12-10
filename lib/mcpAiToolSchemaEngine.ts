/**
 * KivaroTools Client-Side AI Tool & MCP JSON Schema Builder, Validator & Multi-Provider Compiler (v2.1)
 *
 * 100% browser-local Model Context Protocol (MCP 2025-06+), OpenAI Strict Structured Outputs,
 * Anthropic Claude Tool Use, Google Gemini Function Declarations, Vercel AI SDK,
 * Zod, Python Pydantic v2 (nested BaseModels), and FastMCP schema studio.
 *
 * Zero server uploads. Zero React dependencies. Strict TypeScript.
 */

// ============================================================================
// 1. TYPES, CONSTANTS & INTERFACES
// ============================================================================

export const MAX_SAFE_JSON_BYTES = 1_000_000; // 1 MB paste/validation safety cap
export const MAX_SHARE_TOKEN_CHARS = 200_000;

export type SchemaNodeType = 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';

export type StringFormat =
    | ''
    | 'email'
    | 'uri'
    | 'date-time'
    | 'date'
    | 'uuid'
    | 'ipv4';

export type AiExportTargetId =
    | 'mcp_json'
    | 'mcp_ts_sdk'
    | 'mcp_python_fastmcp'
    | 'openai_strict'
    | 'anthropic_claude'
    | 'google_gemini'
    | 'vercel_ai_sdk'
    | 'zod_ts'
    | 'pydantic_v2'
    | 'typescript_interface';

export type LinterSeverity = 'error' | 'warning' | 'info';
export type AiProviderId = 'mcp' | 'openai_strict' | 'anthropic' | 'gemini';

export interface SchemaPropertyNode {
    id: string;
    name: string;
    type: SchemaNodeType;
    description: string;
    required: boolean;
    nullable?: boolean;
    enumValues?: string[];
    defaultValue?: string;
    minLength?: number;
    maxLength?: number;
    minimum?: number;
    maximum?: number;
    pattern?: string;
    format?: StringFormat;
    itemType?: Exclude<SchemaNodeType, 'array'>;
    children?: SchemaPropertyNode[]; // For nested 'object' or 'array' of 'object'
}

export interface McpToolAnnotations {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
}

export interface AiToolDefinition {
    name: string;
    title?: string;
    description: string;
    strict: boolean;
    includeOutputSchema?: boolean;
    annotations: McpToolAnnotations;
    properties: SchemaPropertyNode[];
}

export interface SchemaLintFinding {
    id: string;
    ruleCode: string;
    provider: AiProviderId | 'all';
    severity: LinterSeverity;
    path: string;
    message: string;
    fixHint: string;
}

export interface ProviderCompatibilitySummary {
    provider: AiProviderId;
    label: string;
    compatible: boolean;
    errorCount: number;
    warningCount: number;
}

export interface SchemaAuditReport {
    score: number; // 0 - 100
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    findings: SchemaLintFinding[];
    providers: ProviderCompatibilitySummary[];
    estimatedTokens: number;
    parameterCount: number;
    maxDepth: number;
}

export interface PayloadValidationIssue {
    path: string;
    message: string;
}

export interface PayloadValidationResult {
    valid: boolean;
    issues: PayloadValidationIssue[];
    parsedPayload: Record<string, unknown> | null;
}

export interface ExportTransformationNote {
    path: string;
    kind: 'strict' | 'stripped' | 'transformed' | 'reordered';
    message: string;
}

export interface AiToolPreset {
    id: string;
    label: string;
    category: string;
    definition: AiToolDefinition;
}

const VALID_NODE_TYPES: readonly SchemaNodeType[] = [
    'string',
    'number',
    'integer',
    'boolean',
    'array',
    'object',
];

const VALID_STRING_FORMATS: readonly StringFormat[] = [
    '',
    'email',
    'uri',
    'date-time',
    'date',
    'uuid',
    'ipv4',
];

// ============================================================================
// 2. 8 REAL-WORLD ENTERPRISE AI TOOL PRESETS
// ============================================================================

export const AI_TOOL_PRESETS: readonly AiToolPreset[] = [
    {
        id: 'search_database',
        label: 'Search Database (RAG / SQL)',
        category: 'Data & RAG',
        definition: {
            name: 'search_database',
            title: 'Search Knowledge Base',
            description: 'Query indexed product and customer records using keyword filters, date bounds, and pagination.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
            properties: [
                { id: 'p1', name: 'query', type: 'string', description: 'Natural language or keyword search query.', required: true, minLength: 2, maxLength: 200 },
                { id: 'p2', name: 'category', type: 'string', description: 'Target collection to narrow results.', required: true, enumValues: ['orders', 'customers', 'products', 'invoices'] },
                { id: 'p3', name: 'limit', type: 'integer', description: 'Maximum records to return (1-50).', required: true, minimum: 1, maximum: 50, defaultValue: '10' },
                { id: 'p4', name: 'include_archived', type: 'boolean', description: 'Include soft-deleted archived records.', required: true, defaultValue: 'false' },
                {
                    id: 'p5',
                    name: 'filters',
                    type: 'object',
                    description: 'Optional structured filter criteria.',
                    required: true,
                    children: [
                        { id: 'p5_1', name: 'country_code', type: 'string', description: 'ISO 3166-1 alpha-2 country code.', required: true, nullable: true, pattern: '^[A-Z]{2}$' },
                        { id: 'p5_2', name: 'min_amount', type: 'number', description: 'Minimum transaction value in USD.', required: true, nullable: true, minimum: 0 },
                    ],
                },
            ],
        },
    },
    {
        id: 'create_stripe_refund',
        label: 'Stripe Refund (Destructive)',
        category: 'Payments',
        definition: {
            name: 'create_stripe_refund',
            title: 'Issue Stripe Refund',
            description: 'Refund a settled Stripe charge in full or partially with an audited reason code.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
            properties: [
                { id: 'r1', name: 'charge_id', type: 'string', description: 'Stripe Charge ID starting with ch_.', required: true, pattern: '^ch_[a-zA-Z0-9]{10,32}$', maxLength: 40 },
                { id: 'r2', name: 'amount_cents', type: 'integer', description: 'Refund amount in smallest currency unit (cents).', required: true, minimum: 50, maximum: 10000000 },
                { id: 'r3', name: 'reason', type: 'string', description: 'Audited Stripe refund reason.', required: true, enumValues: ['duplicate', 'fraudulent', 'requested_by_customer'] },
                { id: 'r4', name: 'idempotency_key', type: 'string', description: 'Unique UUID to prevent duplicate refunds.', required: true, format: 'uuid', maxLength: 64 },
            ],
        },
    },
    {
        id: 'send_email',
        label: 'Send Transactional Email',
        category: 'Communication',
        definition: {
            name: 'send_transactional_email',
            title: 'Send Email',
            description: 'Dispatch an outbound email to one or more recipients with subject and markdown body.',
            strict: true,
            includeOutputSchema: false,
            annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
            properties: [
                { id: 'e1', name: 'to', type: 'string', description: 'Primary recipient email address.', required: true, format: 'email', maxLength: 160 },
                { id: 'e2', name: 'subject', type: 'string', description: 'Concise email subject line.', required: true, minLength: 3, maxLength: 120 },
                { id: 'e3', name: 'body_markdown', type: 'string', description: 'Email content in Markdown format.', required: true, minLength: 10, maxLength: 8000 },
                { id: 'e4', name: 'cc', type: 'array', itemType: 'string', description: 'Optional CC email addresses.', required: true },
            ],
        },
    },
    {
        id: 'github_create_issue',
        label: 'GitHub Create Issue',
        category: 'DevOps',
        definition: {
            name: 'github_create_issue',
            title: 'Create GitHub Issue',
            description: 'Open a tracked bug report or feature request in a GitHub repository.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
            properties: [
                { id: 'g1', name: 'repo', type: 'string', description: 'Repository slug in owner/name format.', required: true, pattern: '^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$' },
                { id: 'g2', name: 'title', type: 'string', description: 'Short issue headline.', required: true, minLength: 5, maxLength: 140 },
                { id: 'g3', name: 'body', type: 'string', description: 'Detailed reproduction steps or specification.', required: true, maxLength: 10000 },
                { id: 'g4', name: 'labels', type: 'array', itemType: 'string', description: 'Repository label names to attach.', required: true },
                { id: 'g5', name: 'priority', type: 'string', description: 'Triage severity level.', required: true, enumValues: ['p0', 'p1', 'p2', 'p3'] },
            ],
        },
    },
    {
        id: 'fetch_weather',
        label: 'Weather Forecast API',
        category: 'Utilities',
        definition: {
            name: 'get_weather_forecast',
            title: 'Get Weather Forecast',
            description: 'Retrieve current conditions and multi-day weather forecast for a city or coordinates.',
            strict: true,
            includeOutputSchema: false,
            annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
            properties: [
                { id: 'w1', name: 'location', type: 'string', description: 'City and country name (e.g., Multan, Pakistan).', required: true, minLength: 2, maxLength: 100 },
                { id: 'w2', name: 'units', type: 'string', description: 'Temperature unit system.', required: true, enumValues: ['metric', 'imperial'] },
                { id: 'w3', name: 'days', type: 'integer', description: 'Number of forecast days (1-7).', required: true, minimum: 1, maximum: 7 },
            ],
        },
    },
    {
        id: 'calendar_book_meeting',
        label: 'Calendar Book Meeting',
        category: 'Productivity',
        definition: {
            name: 'book_calendar_meeting',
            title: 'Book Calendar Meeting',
            description: 'Schedule a calendar event with attendees, ISO start/end timestamps, and optional video link.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
            properties: [
                { id: 'c1', name: 'title', type: 'string', description: 'Meeting title shown on invites.', required: true, maxLength: 120 },
                { id: 'c2', name: 'start_time', type: 'string', description: 'ISO 8601 start timestamp with timezone.', required: true, format: 'date-time' },
                { id: 'c3', name: 'duration_minutes', type: 'integer', description: 'Meeting length in minutes.', required: true, minimum: 15, maximum: 240 },
                { id: 'c4', name: 'attendees', type: 'array', itemType: 'string', description: 'List of attendee email addresses.', required: true },
            ],
        },
    },
    {
        id: 'slack_post_message',
        label: 'Slack Post Message',
        category: 'Communication',
        definition: {
            name: 'slack_post_message',
            title: 'Post Slack Message',
            description: 'Post a formatted alert or thread reply to a Slack channel using its channel ID.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
            properties: [
                { id: 's1', name: 'channel_id', type: 'string', description: 'Slack channel ID starting with C or G.', required: true, pattern: '^[CG][A-Z0-9]{8,12}$', maxLength: 16 },
                { id: 's2', name: 'text', type: 'string', description: 'Plain or mrkdwn message body.', required: true, minLength: 1, maxLength: 4000 },
                { id: 's3', name: 'thread_ts', type: 'string', description: 'Optional parent thread timestamp.', required: true, nullable: true, maxLength: 32 },
                { id: 's4', name: 'notify_channel', type: 'boolean', description: 'Whether to prepend @here alert.', required: true, defaultValue: 'false' },
            ],
        },
    },
    {
        id: 'jira_create_ticket',
        label: 'Jira Create Ticket',
        category: 'DevOps',
        definition: {
            name: 'jira_create_ticket',
            title: 'Create Jira Ticket',
            description: 'Create a tracked engineering task, bug, or story in a Jira project board.',
            strict: true,
            includeOutputSchema: true,
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
            properties: [
                { id: 'j1', name: 'project_key', type: 'string', description: 'Uppercase Jira project key (e.g., ENG, SEC).', required: true, pattern: '^[A-Z]{2,10}$', maxLength: 10 },
                { id: 'j2', name: 'issue_type', type: 'string', description: 'Jira issue category.', required: true, enumValues: ['Bug', 'Task', 'Story', 'Epic'] },
                { id: 'j3', name: 'summary', type: 'string', description: 'Concise ticket summary line.', required: true, minLength: 5, maxLength: 180 },
                { id: 'j4', name: 'story_points', type: 'integer', description: 'Estimated effort in Fibonacci story points.', required: true, nullable: true, minimum: 1, maximum: 21 },
            ],
        },
    },
];

export function createDefaultAiToolDefinition(): AiToolDefinition {
    return JSON.parse(JSON.stringify(AI_TOOL_PRESETS[0].definition)) as AiToolDefinition;
}

export function estimateTokensForText(text: string): number {
    return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Heuristic ReDoS guard: flags common catastrophic nested-quantifier patterns
 * before running RegExp.test() on user-provided payload strings.
 */
export function isPotentiallyUnsafeRegex(pattern: string): boolean {
    if (pattern.length > 500) return true;
    if (/\([^)]*[+*][^)]*\)\s*[+*{]/.test(pattern)) return true;
    if (/\([^)]*\|[^)]*\)\s*[+*{]/.test(pattern) && pattern.length > 60) return true;
    return false;
}

// ============================================================================
// 3. RECURSIVE JSON SCHEMA BUILDER (PROVIDER-AWARE)
// ============================================================================

export function buildPropertySchemaObject(
    node: SchemaPropertyNode,
    mode: 'standard' | 'openai_strict' | 'gemini'
): Record<string, unknown> {
    const schema: Record<string, unknown> = {};
    // In OpenAI Strict mode, optional fields (!node.required) are emitted as required + nullable
    const effectiveNullable = Boolean(node.nullable) || (mode === 'openai_strict' && !node.required);
    const hasStringEnum = node.type === 'string' && Boolean(node.enumValues && node.enumValues.length > 0);

    // P0-01: OpenAI Strict nullable enums must use anyOf: [{ type: 'string', enum }, { type: 'null' }]
    if (mode === 'openai_strict' && effectiveNullable && hasStringEnum) {
        if (node.description.trim()) {
            schema.description = node.description.trim();
        }
        schema.anyOf = [
            { type: 'string', enum: node.enumValues },
            { type: 'null' },
        ];
        return schema;
    }

    if (mode === 'gemini') {
        schema.type = node.type.toUpperCase();
        if (effectiveNullable) schema.nullable = true;
    } else if (effectiveNullable) {
        schema.type = [node.type, 'null'];
    } else {
        schema.type = node.type;
    }

    if (node.description.trim()) {
        schema.description = node.description.trim();
    }

    if (hasStringEnum) {
        schema.enum = node.enumValues;
    }

    if (node.type === 'string') {
        if (mode !== 'gemini') {
            if (node.minLength !== undefined) schema.minLength = node.minLength;
            if (node.maxLength !== undefined) schema.maxLength = node.maxLength;
            if (node.pattern) schema.pattern = node.pattern;
            if (node.format) schema.format = node.format;
        } else if (node.format) {
            schema.format = node.format;
        }
    }

    if (node.type === 'number' || node.type === 'integer') {
        if (mode !== 'gemini') {
            if (node.minimum !== undefined) schema.minimum = node.minimum;
            if (node.maximum !== undefined) schema.maximum = node.maximum;
        }
    }

    if (node.type === 'array') {
        const itemType = node.itemType || 'string';
        if (itemType === 'object' && node.children && node.children.length > 0) {
            const childProps: Record<string, unknown> = {};
            const childReq: string[] = [];
            for (const ch of node.children) {
                if (!ch.name.trim()) continue;
                childProps[ch.name.trim()] = buildPropertySchemaObject(ch, mode);
                if (mode === 'openai_strict' || ch.required) childReq.push(ch.name.trim());
            }
            const itemObj: Record<string, unknown> = {
                type: mode === 'gemini' ? 'OBJECT' : 'object',
                properties: childProps,
                required: childReq,
            };
            if (mode === 'openai_strict') itemObj.additionalProperties = false;
            schema.items = itemObj;
        } else {
            schema.items = { type: mode === 'gemini' ? itemType.toUpperCase() : itemType };
        }
    }

    if (node.type === 'object') {
        const childProps: Record<string, unknown> = {};
        const childReq: string[] = [];
        for (const ch of node.children || []) {
            if (!ch.name.trim()) continue;
            childProps[ch.name.trim()] = buildPropertySchemaObject(ch, mode);
            if (mode === 'openai_strict' || ch.required) childReq.push(ch.name.trim());
        }
        schema.properties = childProps;
        if (childReq.length > 0 || mode === 'openai_strict') {
            schema.required = childReq;
        }
        if (mode === 'openai_strict') {
            schema.additionalProperties = false;
        }
    }

    return schema;
}

export function buildRootJsonSchema(
    def: AiToolDefinition,
    mode: 'standard' | 'openai_strict' | 'gemini' = 'standard'
): Record<string, unknown> {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const prop of def.properties) {
        const key = prop.name.trim();
        if (!key) continue;
        properties[key] = buildPropertySchemaObject(prop, mode);
        if (mode === 'openai_strict' || prop.required) {
            required.push(key);
        }
    }

    const root: Record<string, unknown> = {
        type: mode === 'gemini' ? 'OBJECT' : 'object',
        properties,
    };

    if (required.length > 0 || mode === 'openai_strict') {
        root.required = required;
    }
    if (mode === 'openai_strict') {
        root.additionalProperties = false;
    }
    return root;
}

export function buildMcpOutputSchema(): Record<string, unknown> {
    return {
        type: 'object',
        properties: {
            ok: { type: 'boolean', description: 'Whether the tool call succeeded.' },
            data: { type: 'object', description: 'Structured result payload returned by the tool.' },
            error: { type: ['string', 'null'], description: 'Error message if ok is false.' },
        },
        required: ['ok', 'error'],
        additionalProperties: false,
    };
}

// ============================================================================
// 4. 3-WAY REVERSE IMPORTER (SAMPLE JSON / OPENAI / CLAUDE / MCP / GEMINI)
// ============================================================================

let nodeIdSeq = 1;
function nextNodeId(): string {
    return `imp_${nodeIdSeq++}`;
}

function detectStringFormat(strVal: string): StringFormat {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(strVal)) return 'email';
    if (/^https?:\/\//.test(strVal)) return 'uri';
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(strVal)) return 'date-time';
    if (/^\d{4}-\d{2}-\d{2}$/.test(strVal)) return 'date';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(strVal)) return 'uuid';
    const ipv4Parts = strVal.split('.');
    if (
        ipv4Parts.length === 4 &&
        ipv4Parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255 && String(Number(p)) === p)
    ) {
        return 'ipv4';
    }
    return '';
}

function inferNodeFromValue(name: string, val: unknown, depth = 0): SchemaPropertyNode {
    if (val === null || val === undefined) {
        return { id: nextNodeId(), name, type: 'string', description: `${name} field.`, required: true, nullable: true };
    }
    if (typeof val === 'boolean') {
        return { id: nextNodeId(), name, type: 'boolean', description: `Boolean flag for ${name}.`, required: true };
    }
    if (typeof val === 'number') {
        return {
            id: nextNodeId(),
            name,
            type: Number.isInteger(val) ? 'integer' : 'number',
            description: `Numeric value for ${name}.`,
            required: true,
        };
    }
    if (Array.isArray(val)) {
        const sampleSlice = val.slice(0, 50).filter((el) => el !== null && el !== undefined);
        let itemType: Exclude<SchemaNodeType, 'array'> = 'string';
        let children: SchemaPropertyNode[] | undefined;

        if (sampleSlice.length > 0) {
            const allBool = sampleSlice.every((el) => typeof el === 'boolean');
            const allNum = sampleSlice.every((el) => typeof el === 'number');
            const allInt = allNum && sampleSlice.every((el) => Number.isInteger(el as number));
            const allObj = sampleSlice.every((el) => typeof el === 'object' && !Array.isArray(el));

            if (allBool) {
                itemType = 'boolean';
            } else if (allInt) {
                itemType = 'integer';
            } else if (allNum) {
                itemType = 'number';
            } else if (allObj && depth < 5) {
                itemType = 'object';
                const merged: Record<string, unknown> = {};
                const keyCounts: Record<string, number> = {};
                for (const el of sampleSlice as Array<Record<string, unknown>>) {
                    for (const [k, v] of Object.entries(el)) {
                        keyCounts[k] = (keyCounts[k] || 0) + 1;
                        if (!(k in merged) || merged[k] === null) {
                            merged[k] = v;
                        }
                    }
                }
                children = Object.entries(merged).map(([k, v]) => {
                    const childNode = inferNodeFromValue(k, v, depth + 1);
                    if (keyCounts[k] < sampleSlice.length) {
                        childNode.required = false;
                        childNode.nullable = true;
                    }
                    return childNode;
                });
            }
        }

        return {
            id: nextNodeId(),
            name,
            type: 'array',
            itemType,
            description: `List of ${name} items.`,
            required: true,
            children,
        };
    }
    if (typeof val === 'object') {
        const children =
            depth < 5
                ? Object.entries(val as Record<string, unknown>).map(([k, v]) =>
                    inferNodeFromValue(k, v, depth + 1)
                )
                : [];
        return {
            id: nextNodeId(),
            name,
            type: 'object',
            description: `Nested ${name} object.`,
            required: true,
            children,
        };
    }
    const strVal = String(val);
    const format = detectStringFormat(strVal);

    return {
        id: nextNodeId(),
        name,
        type: 'string',
        description: `String value for ${name}.`,
        required: true,
        format,
    };
}

function unwrapNullableUnion(raw: Record<string, unknown>): {
    effective: Record<string, unknown>;
    nullableFromUnion: boolean;
} {
    const unionArr = Array.isArray(raw.anyOf)
        ? (raw.anyOf as unknown[])
        : Array.isArray(raw.oneOf)
            ? (raw.oneOf as unknown[])
            : null;
    if (!unionArr || unionArr.length === 0) {
        return { effective: raw, nullableFromUnion: false };
    }

    let hasNullBranch = false;
    let primaryBranch: Record<string, unknown> | null = null;
    for (const branch of unionArr) {
        if (!branch || typeof branch !== 'object') continue;
        const b = branch as Record<string, unknown>;
        if (String(b.type || '').toLowerCase() === 'null') {
            hasNullBranch = true;
        } else if (!primaryBranch) {
            primaryBranch = b;
        }
    }

    if (!primaryBranch) {
        return { effective: raw, nullableFromUnion: hasNullBranch };
    }
    return {
        effective: {
            ...primaryBranch,
            description:
                typeof raw.description === 'string' && raw.description.trim()
                    ? raw.description
                    : primaryBranch.description,
            default: raw.default !== undefined ? raw.default : primaryBranch.default,
        },
        nullableFromUnion: hasNullBranch,
    };
}

function parseJsonSchemaProperties(
    schemaObj: Record<string, unknown>,
    depth = 0
): SchemaPropertyNode[] {
    if (depth > 8) return [];
    const props = (schemaObj.properties || {}) as Record<string, Record<string, unknown>>;
    const reqSet = new Set<string>(
        Array.isArray(schemaObj.required) ? schemaObj.required.map(String) : []
    );

    const nodes: SchemaPropertyNode[] = [];
    for (const [key, rawOriginal] of Object.entries(props)) {
        if (!rawOriginal || typeof rawOriginal !== 'object') continue;
        const { effective: raw, nullableFromUnion } = unwrapNullableUnion(rawOriginal);

        let rawType = raw.type;
        let nullable = Boolean(raw.nullable) || Boolean(rawOriginal.nullable) || nullableFromUnion;
        if (Array.isArray(rawType)) {
            nullable = nullable || rawType.includes('null');
            rawType = rawType.find((t) => t !== 'null') || 'string';
        }
        const lowerType = String(rawType || (raw.properties ? 'object' : raw.items ? 'array' : 'string')).toLowerCase();
        const type: SchemaNodeType = VALID_NODE_TYPES.includes(lowerType as SchemaNodeType)
            ? (lowerType as SchemaNodeType)
            : 'string';

        let rawEnum: string[] | undefined;
        if (Array.isArray(raw.enum)) {
            const nonNull = raw.enum.filter((v) => v !== null);
            if (nonNull.length < raw.enum.length) nullable = true;
            if (nonNull.length > 0) rawEnum = nonNull.map(String);
        }

        const rawFmt = typeof raw.format === 'string' ? raw.format : '';
        const safeFormat: StringFormat | undefined = VALID_STRING_FORMATS.includes(rawFmt as StringFormat)
            ? (rawFmt as StringFormat)
            : undefined;

        const defaultVal =
            raw.default !== undefined && raw.default !== null && typeof raw.default !== 'object'
                ? String(raw.default)
                : undefined;

        const node: SchemaPropertyNode = {
            id: nextNodeId(),
            name: key,
            type,
            description: typeof raw.description === 'string' ? raw.description : '',
            required: reqSet.has(key),
            nullable,
            defaultValue: defaultVal,
            enumValues: type === 'string' ? rawEnum : undefined,
            minLength: type === 'string' && typeof raw.minLength === 'number' ? raw.minLength : undefined,
            maxLength: type === 'string' && typeof raw.maxLength === 'number' ? raw.maxLength : undefined,
            minimum: (type === 'number' || type === 'integer') && typeof raw.minimum === 'number' ? raw.minimum : undefined,
            maximum: (type === 'number' || type === 'integer') && typeof raw.maximum === 'number' ? raw.maximum : undefined,
            pattern: type === 'string' && typeof raw.pattern === 'string' ? raw.pattern : undefined,
            format: type === 'string' ? safeFormat : undefined,
        };

        if (type === 'object' && raw.properties) {
            node.children = parseJsonSchemaProperties(raw, depth + 1);
        } else if (type === 'array' && raw.items && typeof raw.items === 'object') {
            const itemsObj = unwrapNullableUnion(raw.items as Record<string, unknown>).effective;
            const itemLower = String(itemsObj.type || (itemsObj.properties ? 'object' : 'string')).toLowerCase();
            node.itemType =
                VALID_NODE_TYPES.includes(itemLower as SchemaNodeType) && itemLower !== 'array'
                    ? (itemLower as Exclude<SchemaNodeType, 'array'>)
                    : 'string';
            if (node.itemType === 'object' && itemsObj.properties) {
                node.children = parseJsonSchemaProperties(itemsObj, depth + 1);
            }
        }
        nodes.push(node);
    }
    return nodes;
}

export function reverseImportToAiTool(rawJson: string): AiToolDefinition {
    if (rawJson.length > MAX_SAFE_JSON_BYTES) {
        throw new Error(`Input exceeds the ${(MAX_SAFE_JSON_BYTES / 1_000_000).toFixed(0)} MB safety limit.`);
    }

    const parsed: unknown = JSON.parse(rawJson);
    let targetObj: Record<string, unknown>;

    // P0-07: Support top-level array of tools (e.g. OpenAI / Anthropic tools[])
    if (Array.isArray(parsed)) {
        const firstTool = parsed.find((item) => item && typeof item === 'object' && !Array.isArray(item));
        if (!firstTool) {
            throw new Error('JSON array must contain at least one tool definition or sample JSON object.');
        }
        targetObj = firstTool as Record<string, unknown>;
    } else if (parsed && typeof parsed === 'object') {
        const root = parsed as Record<string, unknown>;
        if (Array.isArray(root.tools) && root.tools.length > 0 && typeof root.tools[0] === 'object' && root.tools[0] !== null) {
            targetObj = root.tools[0] as Record<string, unknown>;
        } else {
            targetObj = root;
        }
    } else {
        throw new Error('Input must be a JSON object or tools array (tool schema or sample JSON payload).');
    }

    const base = createDefaultAiToolDefinition();

    // Support OpenAI Structured Outputs envelope: { type: 'json_schema', json_schema: { name, strict, schema } }
    if (
        targetObj.type === 'json_schema' &&
        targetObj.json_schema &&
        typeof targetObj.json_schema === 'object'
    ) {
        const js = targetObj.json_schema as Record<string, unknown>;
        const innerSchema = (js.schema || {}) as Record<string, unknown>;
        if (innerSchema.properties && typeof innerSchema.properties === 'object') {
            return {
                name: typeof js.name === 'string' ? js.name : 'imported_structured_output',
                title: typeof js.name === 'string' ? toPascalCase(js.name) : undefined,
                description:
                    typeof js.description === 'string'
                        ? js.description
                        : typeof innerSchema.description === 'string'
                            ? innerSchema.description
                            : 'Imported from OpenAI Structured Output json_schema.',
                strict: js.strict !== undefined ? Boolean(js.strict) : true,
                includeOutputSchema: false,
                annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
                properties: parseJsonSchemaProperties(innerSchema),
            };
        }
    }

    const fnObj =
        targetObj.type === 'function' && targetObj.function && typeof targetObj.function === 'object'
            ? (targetObj.function as Record<string, unknown>)
            : targetObj;

    const schemaContainer = (fnObj.inputSchema ||
        fnObj.input_schema ||
        fnObj.parameters) as Record<string, unknown> | undefined;

    if (schemaContainer && typeof schemaContainer === 'object' && schemaContainer.properties) {
        const ann = (fnObj.annotations || {}) as Record<string, unknown>;
        return {
            name: typeof fnObj.name === 'string' ? fnObj.name : 'imported_ai_tool',
            title: typeof fnObj.title === 'string' ? fnObj.title : undefined,
            description: typeof fnObj.description === 'string' ? fnObj.description : 'Imported AI tool schema.',
            strict: fnObj.strict !== undefined ? Boolean(fnObj.strict) : true,
            includeOutputSchema: Boolean(fnObj.outputSchema),
            annotations: {
                readOnlyHint: Boolean(ann.readOnlyHint),
                destructiveHint: Boolean(ann.destructiveHint),
                idempotentHint: Boolean(ann.idempotentHint),
                openWorldHint: ann.openWorldHint !== undefined ? Boolean(ann.openWorldHint) : true,
            },
            properties: parseJsonSchemaProperties(schemaContainer),
        };
    }

    if (targetObj.properties && typeof targetObj.properties === 'object') {
        return {
            ...base,
            name:
                typeof targetObj.title === 'string'
                    ? targetObj.title.toLowerCase().replace(/[^a-z0-9_]+/g, '_')
                    : 'imported_schema_tool',
            description: typeof targetObj.description === 'string' ? targetObj.description : 'Imported from JSON Schema.',
            properties: parseJsonSchemaProperties(targetObj),
        };
    }

    return {
        name: 'custom_inferred_tool',
        title: 'Custom Inferred Tool',
        description: 'Auto-inferred AI tool schema from sample JSON payload.',
        strict: true,
        includeOutputSchema: false,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
        properties: Object.entries(targetObj).map(([k, v]) => inferNodeFromValue(k, v)),
    };
}

// ============================================================================
// 5. 16-RULE MULTI-PROVIDER AI TOOL LINTER & 1-CLICK AUTO-FIXER
// ============================================================================

function countNodesAndDepth(nodes: SchemaPropertyNode[], depth = 1): { count: number; maxDepth: number } {
    let count = 0;
    let maxDepth = nodes.length > 0 ? depth : 0;
    for (const n of nodes) {
        count += 1;
        if (n.children && n.children.length > 0) {
            const sub = countNodesAndDepth(n.children, depth + 1);
            count += sub.count;
            maxDepth = Math.max(maxDepth, sub.maxDepth);
        }
    }
    return { count, maxDepth };
}

export function auditAiToolDefinition(def: AiToolDefinition): SchemaAuditReport {
    const findings: SchemaLintFinding[] = [];
    let score = 100;

    const push = (f: Omit<SchemaLintFinding, 'id'>, penalty: number) => {
        findings.push({ id: `${f.ruleCode}_${findings.length + 1}`, ...f });
        score -= penalty;
    };

    // Rule 1 (TOOL-001): Tool name format
    if (!def.name.trim() || !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(def.name.trim())) {
        push(
            {
                ruleCode: 'TOOL-001',
                provider: 'all',
                severity: 'error',
                path: 'name',
                message: `Invalid tool name "${def.name}". Must start with a letter and match ^[a-zA-Z][a-zA-Z0-9_-]{0,63}$.`,
                fixHint: 'Use snake_case like search_database (max 64 chars, no spaces or dots).',
            },
            20
        );
    }

    // Rule 2 & 3 (TOOL-002 / TOOL-003): Description length & token economy
    if (!def.description.trim() || def.description.trim().length < 15) {
        push(
            {
                ruleCode: 'TOOL-002',
                provider: 'all',
                severity: 'warning',
                path: 'description',
                message: 'Tool description is missing or too short (< 15 chars). LLMs rely heavily on descriptions to choose the right tool.',
                fixHint: 'Write a clear 1–2 sentence description stating what the tool does and when to call it.',
            },
            8
        );
    } else if (def.description.trim().length > 400) {
        push(
            {
                ruleCode: 'TOOL-003',
                provider: 'all',
                severity: 'info',
                path: 'description',
                message: `Verbose tool description (${def.description.length} chars) inflates system-prompt token cost on every request.`,
                fixHint: 'Keep tool descriptions concise (50–250 characters).',
            },
            2
        );
    }

    // Rules 4–14: Recursive parameter checks
    const walk = (nodes: SchemaPropertyNode[], prefix: string) => {
        const seen = new Set<string>();
        for (const node of nodes) {
            const pName = node.name.trim();
            const path = prefix ? `${prefix}.${pName || '(unnamed)'}` : pName || '(unnamed)';

            // Rule 4 (PROP-001): Empty parameter name
            if (!pName) {
                push(
                    {
                        ruleCode: 'PROP-001',
                        provider: 'all',
                        severity: 'error',
                        path,
                        message: 'Parameter name cannot be empty.',
                        fixHint: 'Provide a valid snake_case or camelCase identifier.',
                    },
                    15
                );
                continue;
            }

            // Rule 5 (PROP-004): Invalid identifier characters in parameter name
            if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(pName)) {
                push(
                    {
                        ruleCode: 'PROP-004',
                        provider: 'all',
                        severity: 'error',
                        path,
                        message: `Parameter "${pName}" contains characters invalid in Python/TypeScript/JSON identifiers.`,
                        fixHint: 'Use letters, digits, and underscores only (must not start with a digit).',
                    },
                    10
                );
            }

            // Rule 6 (PROP-002): Duplicate parameter names
            if (seen.has(pName)) {
                push(
                    {
                        ruleCode: 'PROP-002',
                        provider: 'all',
                        severity: 'error',
                        path,
                        message: `Duplicate parameter name "${pName}" at the same object level.`,
                        fixHint: 'Rename or remove the duplicate parameter.',
                    },
                    15
                );
            }
            seen.add(pName);

            // Rule 7 (PROP-003): Missing parameter description
            if (!node.description.trim()) {
                push(
                    {
                        ruleCode: 'PROP-003',
                        provider: 'all',
                        severity: 'warning',
                        path,
                        message: `Parameter "${pName}" is missing a description.`,
                        fixHint: 'Add a concise description so LLMs populate accurate arguments.',
                    },
                    5
                );
            }

            // Rule 8 (OAI-001): OpenAI Strict Mode requires every property in required[]
            if (def.strict && !node.required) {
                push(
                    {
                        ruleCode: 'OAI-001',
                        provider: 'openai_strict',
                        severity: 'error',
                        path,
                        message: `OpenAI strict:true requires "${pName}" to be in the required[] array (mark it required + nullable instead of optional).`,
                        fixHint: 'Click "1-Click Auto-Fix All Providers" to set required=true and nullable=true.',
                    },
                    10
                );
            }

            // Rule 9 (REGEX-001): Invalid regex syntax in pattern (string only — P0-02)
            if (node.type === 'string' && node.pattern) {
                try {
                    new RegExp(node.pattern);
                } catch {
                    push(
                        {
                            ruleCode: 'REGEX-001',
                            provider: 'all',
                            severity: 'error',
                            path,
                            message: `Invalid regular expression pattern "/${node.pattern}/" on "${pName}".`,
                            fixHint: 'Fix the regex syntax so runtime validators and Zod/Pydantic do not throw.',
                        },
                        12
                    );
                }
            }

            // Rule 10 (BOUNDS-001): minLength > maxLength (string only — P0-02)
            if (
                node.type === 'string' &&
                node.minLength !== undefined &&
                node.maxLength !== undefined &&
                node.minLength > node.maxLength
            ) {
                push(
                    {
                        ruleCode: 'BOUNDS-001',
                        provider: 'all',
                        severity: 'error',
                        path,
                        message: `Impossible string length bounds on "${pName}": minLength (${node.minLength}) > maxLength (${node.maxLength}).`,
                        fixHint: 'Ensure minLength is less than or equal to maxLength.',
                    },
                    10
                );
            }

            // Rule 11 (BOUNDS-002): minimum > maximum (number/integer only — P0-02)
            if (
                (node.type === 'number' || node.type === 'integer') &&
                node.minimum !== undefined &&
                node.maximum !== undefined &&
                node.minimum > node.maximum
            ) {
                push(
                    {
                        ruleCode: 'BOUNDS-002',
                        provider: 'all',
                        severity: 'error',
                        path,
                        message: `Impossible numeric bounds on "${pName}": minimum (${node.minimum}) > maximum (${node.maximum}).`,
                        fixHint: 'Ensure minimum is less than or equal to maximum.',
                    },
                    10
                );
            }

            // Rule 12 (GEM-001): Gemini unsupported string constraints info (string only — P0-02)
            if (
                node.type === 'string' &&
                (node.pattern || node.minLength !== undefined || node.maxLength !== undefined)
            ) {
                push(
                    {
                        ruleCode: 'GEM-001',
                        provider: 'gemini',
                        severity: 'info',
                        path,
                        message: `Gemini FunctionDeclaration ignores string constraints (pattern/minLength/maxLength) on "${pName}" — our Gemini exporter strips them automatically.`,
                        fixHint: 'State length/format constraints in the parameter description as well.',
                    },
                    0
                );
            }

            // Rule 13 (SEC-001): Safety guardrail for destructive tools
            if (
                def.annotations.destructiveHint &&
                node.type === 'string' &&
                !node.enumValues?.length &&
                !node.pattern &&
                node.maxLength === undefined
            ) {
                push(
                    {
                        ruleCode: 'SEC-001',
                        provider: 'mcp',
                        severity: 'warning',
                        path,
                        message: `Destructive tool parameter "${pName}" has no maxLength, pattern, or enum guardrail.`,
                        fixHint: 'Add maxLength, regex pattern, or enum values to constrain prompt-injected inputs.',
                    },
                    5
                );
            }

            // Rule 14 (OAI-002): Empty nested object warning
            if (node.type === 'object' && (!node.children || node.children.length === 0)) {
                push(
                    {
                        ruleCode: 'OAI-002',
                        provider: 'openai_strict',
                        severity: 'warning',
                        path,
                        message: `Nested object "${pName}" has no defined child properties.`,
                        fixHint: 'Add explicit child properties so OpenAI Strict and Gemini know the exact object shape.',
                    },
                    6
                );
            }

            if (node.children && node.children.length > 0) {
                walk(node.children, path);
            }
        }
    };

    walk(def.properties, '');

    // Rule 15 (MCP-001): Conflicting MCP annotations
    if (def.annotations.readOnlyHint && def.annotations.destructiveHint) {
        push(
            {
                ruleCode: 'MCP-001',
                provider: 'mcp',
                severity: 'error',
                path: 'annotations',
                message: 'Conflicting MCP annotations: a tool cannot be both readOnlyHint=true and destructiveHint=true.',
                fixHint: 'Disable either readOnlyHint or destructiveHint.',
            },
            12
        );
    }

    const stats = countNodesAndDepth(def.properties);

    // Rule 16 (OAI-003): OpenAI Strict hard nesting depth (<= 5) & parameter count (<= 100) limits
    if (stats.maxDepth > 5 || stats.count > 100) {
        push(
            {
                ruleCode: 'OAI-003',
                provider: 'openai_strict',
                severity: 'error',
                path: 'properties',
                message: `Schema exceeds OpenAI Strict Structured Outputs limits (depth=${stats.maxDepth}, max 5; params=${stats.count}, max 100).`,
                fixHint: 'Flatten deeply nested objects or split into smaller focused tools.',
            },
            15
        );
    }

    const mcpJsonStr = JSON.stringify({
        name: def.name,
        description: def.description,
        inputSchema: buildRootJsonSchema(def, 'standard'),
    });
    const estimatedTokens = estimateTokensForText(mcpJsonStr);

    const providerList: Array<{ id: AiProviderId; label: string }> = [
        { id: 'mcp', label: 'MCP Spec' },
        { id: 'openai_strict', label: 'OpenAI Strict' },
        { id: 'anthropic', label: 'Anthropic Claude' },
        { id: 'gemini', label: 'Google Gemini' },
    ];

    const providers: ProviderCompatibilitySummary[] = providerList.map(({ id, label }) => {
        const relevant = findings.filter((f) => f.provider === id || f.provider === 'all');
        const errorCount = relevant.filter((f) => f.severity === 'error').length;
        const warningCount = relevant.filter((f) => f.severity === 'warning').length;
        return {
            provider: id,
            label,
            compatible: errorCount === 0,
            errorCount,
            warningCount,
        };
    });

    score = Math.max(0, Math.min(100, score));
    let grade: SchemaAuditReport['grade'] = 'F';
    if (score >= 95 && findings.every((f) => f.severity !== 'error')) grade = 'A+';
    else if (score >= 88 && findings.every((f) => f.severity !== 'error')) grade = 'A';
    else if (score >= 75) grade = 'B';
    else if (score >= 60) grade = 'C';
    else if (score >= 40) grade = 'D';

    return {
        score,
        grade,
        findings,
        providers,
        estimatedTokens,
        parameterCount: stats.count,
        maxDepth: stats.maxDepth,
    };
}

export function autoFixAiToolDefinition(def: AiToolDefinition): AiToolDefinition {
    const cleanName =
        def.name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '_')
            .replace(/^[^a-z]+/, 'tool_')
            .slice(0, 64) || 'custom_ai_tool';

    const effectiveDestructive = def.annotations.readOnlyHint ? false : def.annotations.destructiveHint;

    const fixNodes = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] => {
        const seen = new Set<string>();
        return nodes.map((n, idx) => {
            const rawTrimmed = n.name.trim();
            let basePropName = rawTrimmed
                ? rawTrimmed.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^(\d)/, '_$1')
                : `param_${idx + 1}`;
            if (!basePropName) basePropName = `param_${idx + 1}`;

            let safePropName = basePropName;
            let suffix = 2;
            while (seen.has(safePropName)) {
                safePropName = `${basePropName}_${suffix++}`;
            }
            seen.add(safePropName);

            const isString = n.type === 'string';
            const isNumeric = n.type === 'number' || n.type === 'integer';

            const minLen = isString ? n.minLength : undefined;
            const maxLen = isString
                ? n.maxLength !== undefined && minLen !== undefined && minLen > n.maxLength
                    ? minLen
                    : effectiveDestructive && !n.enumValues?.length && !n.pattern && n.maxLength === undefined
                        ? 500
                        : n.maxLength
                : undefined;

            const minVal = isNumeric ? n.minimum : undefined;
            const maxVal = isNumeric
                ? n.maximum !== undefined && minVal !== undefined && minVal > n.maximum
                    ? minVal
                    : n.maximum
                : undefined;

            let safePattern = isString ? n.pattern : undefined;
            if (safePattern) {
                try {
                    new RegExp(safePattern);
                } catch {
                    safePattern = undefined;
                }
            }

            let fixedChildren: SchemaPropertyNode[] | undefined;
            if (n.type === 'object') {
                if (n.children && n.children.length > 0) {
                    fixedChildren = fixNodes(n.children);
                } else {
                    fixedChildren = [
                        {
                            id: `${n.id}_value`,
                            name: 'value',
                            type: 'string',
                            description: `Primary value for ${safePropName}.`,
                            required: true,
                        },
                    ];
                }
            } else if (n.type === 'array' && n.itemType === 'object' && n.children) {
                fixedChildren = fixNodes(n.children);
            }

            return {
                ...n,
                name: safePropName,
                description: n.description.trim() || `Parameter ${safePropName} (${n.type}).`,
                required: true,
                nullable: !n.required ? true : Boolean(n.nullable),
                enumValues: isString ? n.enumValues : undefined,
                format: isString ? n.format : undefined,
                minLength: minLen,
                maxLength: maxLen,
                minimum: minVal,
                maximum: maxVal,
                pattern: safePattern,
                itemType: n.type === 'array' ? n.itemType || 'string' : undefined,
                children: fixedChildren,
            };
        });
    };

    return {
        ...def,
        name: cleanName,
        description:
            def.description.trim().length >= 15
                ? def.description.trim()
                : `Execute the ${cleanName} operation with structured, validated input parameters.`,
        strict: true,
        annotations: {
            ...def.annotations,
            destructiveHint: effectiveDestructive,
        },
        properties: fixNodes(def.properties),
    };
}

// ============================================================================
// 6. LIVE TOOL-CALL PAYLOAD VALIDATOR (WITH REAL FORMAT & REDOS GUARDS) & MOCKS
// ============================================================================

function validateStringFormat(val: string, format: StringFormat): string | null {
    if (!format) return null;
    if (format === 'email') {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) ? null : `Invalid email address "${val}".`;
    }
    if (format === 'uri') {
        return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val) ? null : `Invalid URI "${val}" (expected http:// or https://).`;
    }
    if (format === 'uuid') {
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)
            ? null
            : `Invalid UUID "${val}".`;
    }
    if (format === 'date') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return `Invalid ISO date "${val}" (expected YYYY-MM-DD).`;
        const [y, m, d] = val.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        const ok = dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
        return ok ? null : `Invalid calendar date "${val}".`;
    }
    if (format === 'date-time') {
        const re = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/i;
        const m = re.exec(val);
        if (!m || Number.isNaN(Date.parse(val))) {
            return `Invalid ISO 8601 date-time "${val}" (expected e.g. 2026-06-15T14:30:00Z).`;
        }
        const y = Number(m[1]);
        const mo = Number(m[2]);
        const d = Number(m[3]);
        const hh = Number(m[4]);
        const mm = Number(m[5]);
        const ss = m[6] !== undefined ? Number(m[6]) : 0;
        const dt = new Date(Date.UTC(y, mo - 1, d));
        const validCal =
            dt.getUTCFullYear() === y &&
            dt.getUTCMonth() === mo - 1 &&
            dt.getUTCDate() === d &&
            hh >= 0 && hh <= 23 &&
            mm >= 0 && mm <= 59 &&
            ss >= 0 && ss <= 59;
        if (!validCal) {
            return `Invalid calendar date-time "${val}" (date or time component out of range).`;
        }
        return null;
    }
    if (format === 'ipv4') {
        const parts = val.split('.');
        const ok =
            parts.length === 4 &&
            parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255 && String(Number(p)) === p);
        return ok ? null : `Invalid IPv4 address "${val}".`;
    }
    return null;
}

function validateValueAgainstNode(
    val: unknown,
    node: SchemaPropertyNode,
    disallowAdditional: boolean,
    path: string,
    issues: PayloadValidationIssue[]
): void {
    if (val === null) {
        if (!node.nullable) {
            issues.push({ path, message: `Expected ${node.type}, received null (nullable is false).` });
        }
        return;
    }

    if (node.type === 'string') {
        if (typeof val !== 'string') {
            issues.push({ path, message: `Expected string, received ${typeof val}.` });
            return;
        }
        if (node.enumValues && node.enumValues.length > 0 && !node.enumValues.includes(val)) {
            issues.push({ path, message: `Value "${val}" is not in allowed enum [${node.enumValues.join(', ')}].` });
        }
        if (node.minLength !== undefined && val.length < node.minLength) {
            issues.push({ path, message: `String length ${val.length} is less than minLength (${node.minLength}).` });
        }
        if (node.maxLength !== undefined && val.length > node.maxLength) {
            issues.push({ path, message: `String length ${val.length} exceeds maxLength (${node.maxLength}).` });
        }
        if (node.format) {
            const fmtErr = validateStringFormat(val, node.format);
            if (fmtErr) issues.push({ path, message: fmtErr });
        }
        if (node.pattern) {
            if (isPotentiallyUnsafeRegex(node.pattern)) {
                issues.push({
                    path,
                    message: `Skipped regex check for /${node.pattern}/ (potential catastrophic backtracking / ReDoS pattern).`,
                });
            } else {
                try {
                    if (!new RegExp(node.pattern).test(val)) {
                        issues.push({ path, message: `String "${val}" does not match pattern /${node.pattern}/.` });
                    }
                } catch {
                    issues.push({ path, message: `Invalid regex pattern /${node.pattern}/ in schema.` });
                }
            }
        }
        return;
    }

    if (node.type === 'integer' || node.type === 'number') {
        if (typeof val !== 'number' || !Number.isFinite(val)) {
            issues.push({ path, message: `Expected ${node.type}, received ${typeof val}.` });
            return;
        }
        if (node.type === 'integer' && !Number.isInteger(val)) {
            issues.push({ path, message: `Expected integer, received float ${val}.` });
        }
        if (node.minimum !== undefined && val < node.minimum) {
            issues.push({ path, message: `Value ${val} is below minimum (${node.minimum}).` });
        }
        if (node.maximum !== undefined && val > node.maximum) {
            issues.push({ path, message: `Value ${val} exceeds maximum (${node.maximum}).` });
        }
        return;
    }

    if (node.type === 'boolean') {
        if (typeof val !== 'boolean') {
            issues.push({ path, message: `Expected boolean, received ${typeof val}.` });
        }
        return;
    }

    if (node.type === 'array') {
        if (!Array.isArray(val)) {
            issues.push({ path, message: `Expected array, received ${typeof val}.` });
            return;
        }
        const itemType = node.itemType || 'string';
        val.forEach((item, idx) => {
            const itemPath = `${path}[${idx}]`;
            if (itemType === 'object') {
                if (item === null || typeof item !== 'object' || Array.isArray(item)) {
                    issues.push({
                        path: itemPath,
                        message: `Expected object item, received ${item === null ? 'null' : Array.isArray(item) ? 'array' : typeof item}.`,
                    });
                } else if (node.children && node.children.length > 0) {
                    validateObjectAgainstNodes(item, node.children, disallowAdditional, itemPath, issues);
                }
            } else if (itemType === 'integer') {
                if (typeof item !== 'number' || !Number.isInteger(item)) {
                    issues.push({
                        path: itemPath,
                        message: `Expected integer item, received ${item === null ? 'null' : typeof item}.`,
                    });
                }
            } else if (itemType === 'number') {
                if (typeof item !== 'number' || !Number.isFinite(item)) {
                    issues.push({
                        path: itemPath,
                        message: `Expected number item, received ${item === null ? 'null' : typeof item}.`,
                    });
                }
            } else if (typeof item !== itemType) {
                issues.push({
                    path: itemPath,
                    message: `Expected ${itemType} item, received ${item === null ? 'null' : typeof item}.`,
                });
            }
        });
        return;
    }

    if (node.type === 'object') {
        validateObjectAgainstNodes(val, node.children || [], disallowAdditional, path, issues);
    }
}

function validateObjectAgainstNodes(
    raw: unknown,
    nodes: SchemaPropertyNode[],
    disallowAdditional: boolean,
    prefix: string,
    issues: PayloadValidationIssue[]
): void {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        issues.push({ path: prefix || '$', message: 'Expected JSON object.' });
        return;
    }
    const obj = raw as Record<string, unknown>;
    const allowedKeys = new Set(nodes.map((n) => n.name.trim()));

    for (const node of nodes) {
        const key = node.name.trim();
        if (!key) continue;
        const p = prefix ? `${prefix}.${key}` : key;
        if (!(key in obj)) {
            if (node.required) {
                issues.push({ path: p, message: `Missing required parameter "${key}".` });
            }
            continue;
        }
        validateValueAgainstNode(obj[key], node, disallowAdditional, p, issues);
    }

    if (disallowAdditional) {
        for (const k of Object.keys(obj)) {
            if (!allowedKeys.has(k)) {
                const p = prefix ? `${prefix}.${k}` : k;
                issues.push({ path: p, message: `Unexpected additional property "${k}" (blocked by additionalProperties: false).` });
            }
        }
    }
}

export function validateToolCallPayload(
    def: AiToolDefinition,
    rawPayloadJson: string
): PayloadValidationResult {
    if (rawPayloadJson.length > MAX_SAFE_JSON_BYTES) {
        return {
            valid: false,
            issues: [
                {
                    path: '$',
                    message: `Payload exceeds ${(MAX_SAFE_JSON_BYTES / 1_000_000).toFixed(0)} MB safety limit.`,
                },
            ],
            parsedPayload: null,
        };
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(rawPayloadJson);
    } catch (err) {
        return {
            valid: false,
            issues: [{ path: '$', message: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON syntax.' }],
            parsedPayload: null,
        };
    }

    const issues: PayloadValidationIssue[] = [];
    validateObjectAgainstNodes(parsed, def.properties, def.strict, '', issues);
    return {
        valid: issues.length === 0,
        issues,
        parsedPayload: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null,
    };
}

function synthesizeStringFromPattern(pattern: string): string | null {
    if (isPotentiallyUnsafeRegex(pattern)) return null;
    let compiled: RegExp;
    try {
        compiled = new RegExp(pattern);
    } catch {
        return null;
    }

    // Exact preset shortcuts (always verified against compiled regex before returning)
    const exactShortcuts: Record<string, string> = {
        '^[A-Z]{2}$': 'US',
        '^[A-Z]{2,10}$': 'ENG',
        '^[CG][A-Z0-9]{8,12}$': 'C0123456789',
        '^ch_[a-zA-Z0-9]{10,32}$': 'ch_3Q9xK2LkdIwHu7ix',
        '^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$': 'kivarotools/core',
    };
    if (pattern in exactShortcuts && compiled.test(exactShortcuts[pattern])) {
        return exactShortcuts[pattern];
    }

    const body = pattern.replace(/^\^/, '').replace(/\$$/, '');
    const tokenRe = /(\\[dDwWs]|\\[^dDwWs]|\[[^\]]+\]|\.|[^\\[\]{}()|+*?.])(?:\{(\d+)(?:,(\d*))?\}|([+*?]))?/g;
    let out = '';
    let match: RegExpExecArray | null;
    let consumed = 0;

    while ((match = tokenRe.exec(body)) !== null) {
        if (match.index !== consumed) break;
        consumed = tokenRe.lastIndex;
        const unit = match[1];
        const minRepeat = match[2] ? Number(match[2]) : match[4] === '?' ? 0 : match[4] === '*' ? 1 : match[4] === '+' ? 3 : 1;
        const count = Math.min(24, Math.max(0, minRepeat));

        let char = '';
        if (unit === '\\d') char = '7';
        else if (unit === '\\w') char = 'a';
        else if (unit === '\\s') char = ' ';
        else if (unit === '.') char = 'a';
        else if (unit.startsWith('\\') && unit.length === 2) char = unit[1];
        else if (unit.startsWith('[') && unit.endsWith(']')) {
            const inner = unit.slice(1, -1);
            if (inner.includes('A-Z')) char = 'A';
            else if (inner.includes('a-z')) char = 'a';
            else if (inner.includes('0-9')) char = '5';
            else char = inner.replace(/\\./g, '').charAt(0) || 'a';
        } else {
            char = unit;
        }
        out += char.repeat(count);
    }

    if (out && compiled.test(out)) return out;
    return null;
}

function generateMockValue(node: SchemaPropertyNode): unknown {
    if (node.type === 'string') {
        if (node.enumValues && node.enumValues.length > 0) return node.enumValues[0];
        if (node.format === 'email') return 'alex@example.com';
        if (node.format === 'uri') return 'https://example.com/resource';
        if (node.format === 'date-time') return '2026-06-15T14:30:00Z';
        if (node.format === 'date') return '2026-06-15';
        if (node.format === 'uuid') return '550e8400-e29b-41d4-a716-446655440000';
        if (node.format === 'ipv4') return '192.0.2.1';
        if (node.pattern) {
            const synthesized = synthesizeStringFromPattern(node.pattern);
            if (synthesized !== null) {
                let candidate = synthesized;
                if (node.minLength !== undefined && candidate.length < node.minLength) {
                    candidate = candidate.padEnd(node.minLength, candidate.slice(-1) || 'a');
                }
                if (node.maxLength !== undefined && node.maxLength >= 0 && candidate.length > node.maxLength) {
                    candidate = candidate.slice(0, node.maxLength);
                }
                return candidate;
            }
        }
        let base = node.defaultValue || `sample_${node.name}`;
        if (node.minLength !== undefined && base.length < node.minLength) {
            base = base.padEnd(node.minLength, '_');
        }
        if (node.maxLength !== undefined && node.maxLength >= 0 && base.length > node.maxLength) {
            base = base.slice(0, node.maxLength);
        }
        return base;
    }
    if (node.type === 'integer') {
        let v = node.defaultValue && Number.isInteger(Number(node.defaultValue)) ? Number(node.defaultValue) : 10;
        if (node.minimum !== undefined && v < node.minimum) v = Math.ceil(node.minimum);
        if (node.maximum !== undefined && v > node.maximum) v = Math.floor(node.maximum);
        return v;
    }
    if (node.type === 'number') {
        let v = node.defaultValue && Number.isFinite(Number(node.defaultValue)) ? Number(node.defaultValue) : 49.99;
        if (node.minimum !== undefined && v < node.minimum) v = node.minimum;
        if (node.maximum !== undefined && v > node.maximum) v = node.maximum;
        return v;
    }
    if (node.type === 'boolean') {
        return node.defaultValue === 'true';
    }
    if (node.type === 'array') {
        if (node.itemType === 'integer') return [1, 2];
        if (node.itemType === 'number') return [10.5];
        if (node.itemType === 'boolean') return [true];
        if (node.itemType === 'object' && node.children) {
            const obj: Record<string, unknown> = {};
            for (const ch of node.children) obj[ch.name] = generateMockValue(ch);
            return [obj];
        }
        return ['example_item'];
    }
    if (node.type === 'object') {
        const obj: Record<string, unknown> = {};
        for (const ch of node.children || []) {
            obj[ch.name] = generateMockValue(ch);
        }
        return obj;
    }
    return null;
}

export function generateMockToolCallPayload(def: AiToolDefinition): string {
    const payload: Record<string, unknown> = {};
    for (const prop of def.properties) {
        if (!prop.name.trim()) continue;
        payload[prop.name.trim()] = generateMockValue(prop);
    }
    return JSON.stringify(payload, null, 2);
}

export function generateBrokenMockToolCallPayload(def: AiToolDefinition): string {
    const payload: Record<string, unknown> = {};
    def.properties.forEach((prop, idx) => {
        const key = prop.name.trim();
        if (!key) return;
        if (idx === 0) {
            if (prop.type === 'string') payload[key] = 12345;
            else if (prop.type === 'integer') payload[key] = 'not_an_integer';
            else if (prop.type === 'number') payload[key] = 'not_a_number';
            else if (prop.type === 'boolean') payload[key] = 'yes';
            else if (prop.type === 'array') payload[key] = 'not_an_array';
            else payload[key] = 'not_an_object';
        } else if (idx === 1 && prop.required) {
            return;
        } else {
            payload[key] = generateMockValue(prop);
        }
    });
    if (def.strict) {
        payload.unexpected_extra_param = 'hallucinated_by_llm';
    }
    return JSON.stringify(payload, null, 2);
}

// ============================================================================
// 7. 10-TARGET MULTI-PROVIDER CODE & SCHEMA EXPORTERS + TRANSFORMATION NOTES
// ============================================================================

function escapePyDoc(s: string): string {
    return s.replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"').replace(/"$/, '\\"');
}

function escapeJsDoc(s: string): string {
    return s.replace(/\*\//g, '*\\/');
}

function toSafeIdentifier(raw: string): string {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+/, '');
    if (!cleaned) return 'ai_tool';
    return /^[0-9]/.test(cleaned) ? `tool_${cleaned}` : cleaned;
}

function toPascalCase(snake: string): string {
    return (
        snake
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean)
            .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
            .join('') || 'AiToolInput'
    );
}

function buildZodExpr(node: SchemaPropertyNode, indent = '  '): string {
    let expr = 'z.string()';
    if (node.type === 'string') {
        if (node.enumValues && node.enumValues.length > 0) {
            expr = `z.enum([${node.enumValues.map((e) => JSON.stringify(e)).join(', ')}])`;
        } else {
            expr = 'z.string()';
            if (node.format === 'email') expr += '.email()';
            else if (node.format === 'uri') expr += '.url()';
            else if (node.format === 'uuid') expr += '.uuid()';
            else if (node.format === 'date-time') expr += '.datetime()';
            else if (node.format === 'date') expr += '.date()';
            else if (node.format === 'ipv4') expr += '.ip({ version: "v4" })';
            if (node.minLength !== undefined) expr += `.min(${node.minLength})`;
            if (node.maxLength !== undefined) expr += `.max(${node.maxLength})`;
            if (node.pattern) expr += `.regex(new RegExp(${JSON.stringify(node.pattern)}))`;
        }
    } else if (node.type === 'integer') {
        expr = 'z.number().int()';
        if (node.minimum !== undefined) expr += `.min(${node.minimum})`;
        if (node.maximum !== undefined) expr += `.max(${node.maximum})`;
    } else if (node.type === 'number') {
        expr = 'z.number()';
        if (node.minimum !== undefined) expr += `.min(${node.minimum})`;
        if (node.maximum !== undefined) expr += `.max(${node.maximum})`;
    } else if (node.type === 'boolean') {
        expr = 'z.boolean()';
    } else if (node.type === 'array') {
        const it = node.itemType || 'string';
        if (it === 'object' && node.children && node.children.length > 0) {
            const inner = node.children
                .map((c) => `${indent}  ${toSafeIdentifier(c.name)}: ${buildZodExpr(c, indent + '  ')},`)
                .join('\n');
            expr = `z.array(z.object({\n${inner}\n${indent}}))`;
        } else {
            const map: Record<string, string> = {
                string: 'z.string()',
                number: 'z.number()',
                integer: 'z.number().int()',
                boolean: 'z.boolean()',
                object: 'z.record(z.unknown())',
            };
            expr = `z.array(${map[it] || 'z.string()'})`;
        }
    } else if (node.type === 'object') {
        const inner = (node.children || [])
            .map((c) => `${indent}  ${toSafeIdentifier(c.name)}: ${buildZodExpr(c, indent + '  ')},`)
            .join('\n');
        expr = `z.object({\n${inner}\n${indent}})`;
    }

    if (node.nullable) expr += '.nullable()';
    if (!node.required) expr += '.optional()';
    if (node.description.trim()) {
        expr += `.describe(${JSON.stringify(node.description.trim())})`;
    }
    return expr;
}

function buildTsTypeExpr(node: SchemaPropertyNode, indent = '  '): string {
    let expr = 'string';
    if (node.type === 'string') {
        expr =
            node.enumValues && node.enumValues.length > 0
                ? node.enumValues.map((e) => JSON.stringify(e)).join(' | ')
                : 'string';
    } else if (node.type === 'number' || node.type === 'integer') {
        expr = 'number';
    } else if (node.type === 'boolean') {
        expr = 'boolean';
    } else if (node.type === 'array') {
        const it = node.itemType || 'string';
        if (it === 'object' && node.children && node.children.length > 0) {
            const inner = node.children
                .map((c) => `${indent}  ${toSafeIdentifier(c.name)}${c.required ? '' : '?'}: ${buildTsTypeExpr(c, indent + '  ')};`)
                .join('\n');
            expr = `Array<{\n${inner}\n${indent}}>`;
        } else {
            const t = it === 'integer' || it === 'number' ? 'number' : it === 'boolean' ? 'boolean' : it === 'object' ? 'Record<string, unknown>' : 'string';
            expr = `${t}[]`;
        }
    } else if (node.type === 'object') {
        const inner = (node.children || [])
            .map((c) => `${indent}  ${toSafeIdentifier(c.name)}${c.required ? '' : '?'}: ${buildTsTypeExpr(c, indent + '  ')};`)
            .join('\n');
        expr = `{\n${inner}\n${indent}}`;
    }
    if (node.nullable) expr += ' | null';
    return expr;
}

function pyBaseTypeForNode(node: SchemaPropertyNode, nestedModelName?: string): string {
    if (node.type === 'string') {
        if (node.enumValues && node.enumValues.length > 0) {
            return `Literal[${node.enumValues.map((e) => JSON.stringify(e)).join(', ')}]`;
        }
        return 'str';
    }
    if (node.type === 'integer') return 'int';
    if (node.type === 'number') return 'float';
    if (node.type === 'boolean') return 'bool';
    if (node.type === 'array') {
        if (node.itemType === 'object' && nestedModelName) return `list[${nestedModelName}]`;
        const map: Record<string, string> = { string: 'str', integer: 'int', number: 'float', boolean: 'bool', object: 'dict[str, Any]' };
        return `list[${map[node.itemType || 'string'] || 'str'}]`;
    }
    if (node.type === 'object') {
        return nestedModelName || 'dict[str, Any]';
    }
    return 'str';
}

function buildPydanticClassTree(
    nodes: SchemaPropertyNode[],
    prefixName: string,
    strict: boolean
): { nestedClasses: string[]; topLevelNestedNames: Map<string, string> } {
    const nestedClasses: string[] = [];
    const topLevelNestedNames = new Map<string, string>();

    const emitModel = (className: string, childNodes: SchemaPropertyNode[], doc: string): string => {
        const lines: string[] = [];
        for (const p of childNodes) {
            if (!p.name.trim()) continue;
            const safeField = toSafeIdentifier(p.name);
            let nestedName: string | undefined;
            if ((p.type === 'object' || (p.type === 'array' && p.itemType === 'object')) && p.children && p.children.length > 0) {
                nestedName = `${className}${toPascalCase(safeField)}`;
                nestedClasses.push(emitModel(nestedName, p.children, p.description.trim() || `Nested ${safeField} model.`));
            }
            const base = pyBaseTypeForNode(p, nestedName);
            const pyType = p.nullable || !p.required ? `Optional[${base}]` : base;

            const fieldArgs: string[] = [];
            if (!p.required) fieldArgs.push('default=None');
            else fieldArgs.push('...');
            if (p.description.trim()) fieldArgs.push(`description=${JSON.stringify(p.description.trim())}`);

            if (p.type === 'string' && !(p.enumValues && p.enumValues.length > 0)) {
                if (p.minLength !== undefined) fieldArgs.push(`min_length=${p.minLength}`);
                if (p.maxLength !== undefined) fieldArgs.push(`max_length=${p.maxLength}`);
                if (p.pattern) fieldArgs.push(`pattern=${JSON.stringify(p.pattern)}`);
            }
            if (p.type === 'number' || p.type === 'integer') {
                if (p.minimum !== undefined) fieldArgs.push(`ge=${p.minimum}`);
                if (p.maximum !== undefined) fieldArgs.push(`le=${p.maximum}`);
            }

            lines.push(`    ${safeField}: ${pyType} = Field(${fieldArgs.join(', ')})`);
        }
        return `class ${className}(BaseModel):\n    """${escapePyDoc(doc)}"""\n    model_config = ConfigDict(extra=${strict ? "'forbid'" : "'ignore'"})\n\n${lines.join('\n') || '    pass'}`;
    };

    for (const p of nodes) {
        if (!p.name.trim()) continue;
        if ((p.type === 'object' || (p.type === 'array' && p.itemType === 'object')) && p.children && p.children.length > 0) {
            const safeField = toSafeIdentifier(p.name);
            const nestedName = `${prefixName}${toPascalCase(safeField)}`;
            topLevelNestedNames.set(p.id, nestedName);
            nestedClasses.push(emitModel(nestedName, p.children, p.description.trim() || `Nested ${safeField} model.`));
        }
    }

    return { nestedClasses, topLevelNestedNames };
}

function buildPydanticModels(def: AiToolDefinition, rootClassName: string): string {
    const { nestedClasses, topLevelNestedNames } = buildPydanticClassTree(def.properties, rootClassName, def.strict);

    const lines: string[] = [];
    for (const p of def.properties) {
        if (!p.name.trim()) continue;
        const safeField = toSafeIdentifier(p.name);
        const nestedName = topLevelNestedNames.get(p.id);
        const base = pyBaseTypeForNode(p, nestedName);
        const pyType = p.nullable || !p.required ? `Optional[${base}]` : base;

        const fieldArgs: string[] = [];
        if (!p.required) fieldArgs.push('default=None');
        else fieldArgs.push('...');
        if (p.description.trim()) fieldArgs.push(`description=${JSON.stringify(p.description.trim())}`);

        if (p.type === 'string' && !(p.enumValues && p.enumValues.length > 0)) {
            if (p.minLength !== undefined) fieldArgs.push(`min_length=${p.minLength}`);
            if (p.maxLength !== undefined) fieldArgs.push(`max_length=${p.maxLength}`);
            if (p.pattern) fieldArgs.push(`pattern=${JSON.stringify(p.pattern)}`);
        }
        if (p.type === 'number' || p.type === 'integer') {
            if (p.minimum !== undefined) fieldArgs.push(`ge=${p.minimum}`);
            if (p.maximum !== undefined) fieldArgs.push(`le=${p.maximum}`);
        }

        lines.push(`    ${safeField}: ${pyType} = Field(${fieldArgs.join(', ')})`);
    }
    const rootModel = `class ${rootClassName}(BaseModel):\n    """${escapePyDoc(def.description)}"""\n    model_config = ConfigDict(extra=${def.strict ? "'forbid'" : "'ignore'"})\n\n${lines.join('\n') || '    pass'}`;
    return [...nestedClasses, rootModel].join('\n\n\n');
}

export function getExportTransformationNotes(
    def: AiToolDefinition,
    target: AiExportTargetId
): ExportTransformationNote[] {
    const notes: ExportTransformationNote[] = [];

    const walk = (nodes: SchemaPropertyNode[], prefix: string) => {
        for (const n of nodes) {
            const pName = n.name.trim();
            if (!pName) continue;
            const path = prefix ? `${prefix}.${pName}` : pName;

            if (target === 'openai_strict') {
                if (!n.required) {
                    const isEnum = n.type === 'string' && Boolean(n.enumValues?.length);
                    notes.push({
                        path,
                        kind: 'strict',
                        message: isEnum
                            ? 'Optional enum promoted to required[] and wrapped in anyOf: [string+enum, null] for OpenAI Strict mode.'
                            : `Optional field promoted to required[] and widened to ["${n.type}", "null"] for OpenAI Strict mode.`,
                    });
                } else if (n.nullable && n.type === 'string' && n.enumValues?.length) {
                    notes.push({
                        path,
                        kind: 'strict',
                        message: 'Nullable enum wrapped in anyOf: [{ type: "string", enum }, { type: "null" }] so OpenAI Strict accepts null.',
                    });
                }
            }

            if (target === 'google_gemini') {
                if (n.type === 'string' && (n.pattern || n.minLength !== undefined || n.maxLength !== undefined)) {
                    notes.push({
                        path,
                        kind: 'stripped',
                        message: 'Stripped pattern / minLength / maxLength (unsupported by Gemini FunctionDeclaration).',
                    });
                }
                if ((n.type === 'number' || n.type === 'integer') && (n.minimum !== undefined || n.maximum !== undefined)) {
                    notes.push({
                        path,
                        kind: 'stripped',
                        message: 'Stripped minimum / maximum numeric bounds (unsupported by Gemini FunctionDeclaration).',
                    });
                }
                if (n.nullable) {
                    notes.push({
                        path,
                        kind: 'transformed',
                        message: 'Nullable type converted to Gemini nullable: true with UPPERCASE type.',
                    });
                }
            }

            if (n.children && n.children.length > 0) {
                walk(n.children, path);
            }
        }
    };

    if (target === 'openai_strict') {
        notes.push({
            path: '$',
            kind: 'strict',
            message: 'Set strict: true and additionalProperties: false on root and all nested objects.',
        });
    } else if (target === 'google_gemini') {
        notes.push({
            path: '$',
            kind: 'transformed',
            message: 'Converted all JSON Schema types to UPPERCASE (OBJECT, STRING, INTEGER, NUMBER, BOOLEAN, ARRAY).',
        });
    } else if (target === 'mcp_python_fastmcp') {
        const validProps = def.properties.filter((p) => p.name.trim());
        const hasNested = validProps.some(
            (p) => (p.type === 'object' || (p.type === 'array' && p.itemType === 'object')) && p.children && p.children.length > 0
        );
        if (hasNested) {
            notes.push({
                path: '$',
                kind: 'transformed',
                message: 'Generated typed Pydantic v2 BaseModel classes for nested object parameters.',
            });
        }
        const firstOptIdx = validProps.findIndex((p) => !p.required);
        const hasReqAfterOpt =
            firstOptIdx !== -1 && validProps.slice(firstOptIdx + 1).some((p) => p.required);
        if (hasReqAfterOpt) {
            notes.push({
                path: '$',
                kind: 'reordered',
                message: 'Reordered required parameters before optional (= None) parameters to satisfy Python syntax.',
            });
        }
    }

    walk(def.properties, '');
    return notes;
}

export function exportAiToolSchema(
    def: AiToolDefinition,
    target: AiExportTargetId
): { fileName: string; language: string; code: string } {
    const safeSlug = def.name.trim() || 'ai_tool';
    const safeIdent = toSafeIdentifier(safeSlug);
    const pascal = toPascalCase(safeSlug);

    switch (target) {
        case 'mcp_json': {
            const obj: Record<string, unknown> = {
                name: safeSlug,
                ...(def.title?.trim() ? { title: def.title.trim() } : {}),
                description: def.description,
                inputSchema: buildRootJsonSchema(def, 'standard'),
                ...(def.includeOutputSchema ? { outputSchema: buildMcpOutputSchema() } : {}),
                annotations: def.annotations,
            };
            return { fileName: `${safeSlug}.mcp.json`, language: 'json', code: JSON.stringify(obj, null, 2) };
        }

        case 'mcp_ts_sdk': {
            const zodFields = def.properties
                .filter((p) => p.name.trim())
                .map((p) => `    ${toSafeIdentifier(p.name)}: ${buildZodExpr(p, '    ')},`)
                .join('\n');
            const outputBlock = def.includeOutputSchema
                ? `\n    outputSchema: {\n      ok: z.boolean().describe("Whether the tool call succeeded."),\n      data: z.record(z.unknown()).describe("Structured result payload."),\n      error: z.string().nullable().describe("Error message if ok is false."),\n    },`
                : '';
            const code = `// Model Context Protocol (@modelcontextprotocol/sdk) — Generated by KivaroTools
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const server = new McpServer({ name: 'my-mcp-server', version: '1.0.0' });

server.registerTool(
  ${JSON.stringify(safeSlug)},
  {
    title: ${JSON.stringify(def.title?.trim() || pascal)},
    description: ${JSON.stringify(def.description)},
    inputSchema: {
${zodFields}
    },${outputBlock}
    annotations: ${JSON.stringify(def.annotations)},
  },
  async (args) => {
    const payload = { ok: true, data: args, error: null };
    return {
      content: [{ type: 'text', text: JSON.stringify(payload) }],${def.includeOutputSchema ? '\n      structuredContent: payload,' : ''}
    };
  }
);`;
            return { fileName: `${safeSlug}.mcp.ts`, language: 'typescript', code };
        }

        case 'mcp_python_fastmcp': {
            const validProps = def.properties.filter((p) => p.name.trim());
            const { nestedClasses, topLevelNestedNames } = buildPydanticClassTree(validProps, pascal, def.strict);

            const reqProps = validProps.filter((p) => p.required);
            const optProps = validProps.filter((p) => !p.required);
            const ordered = [...reqProps, ...optProps];
            const pyParams = ordered
                .map((p) => {
                    const isOptionalArg = !p.required;
                    const isNullableType = isOptionalArg || Boolean(p.nullable);
                    const base = pyBaseTypeForNode(p, topLevelNestedNames.get(p.id));
                    const pyType = isNullableType ? `Optional[${base}]` : base;
                    const suffix = isOptionalArg ? ' = None' : '';
                    return `    ${toSafeIdentifier(p.name)}: ${pyType}${suffix},`;
                })
                .join('\n');

            const pydanticImport =
                nestedClasses.length > 0 ? '\nfrom pydantic import BaseModel, ConfigDict, Field' : '';
            const nestedBlock =
                nestedClasses.length > 0 ? `\n\n${nestedClasses.join('\n\n\n')}\n` : '\n';

            const code = `# FastMCP Python Server Tool — Generated by KivaroTools
from typing import Any, Literal, Optional
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations${pydanticImport}${nestedBlock}
mcp = FastMCP("my-mcp-server")

@mcp.tool(
    name=${JSON.stringify(safeSlug)},
    title=${JSON.stringify(def.title?.trim() || pascal)},
    description=${JSON.stringify(def.description)},
    annotations=ToolAnnotations(
        readOnlyHint=${def.annotations.readOnlyHint ? 'True' : 'False'},
        destructiveHint=${def.annotations.destructiveHint ? 'True' : 'False'},
        idempotentHint=${def.annotations.idempotentHint ? 'True' : 'False'},
        openWorldHint=${def.annotations.openWorldHint ? 'True' : 'False'},
    ),
)
async def ${safeIdent}(
${pyParams}
) -> dict[str, Any]:
    """${escapePyDoc(def.description)}"""
    return {"ok": True}`;
            return { fileName: `${safeIdent}_fastmcp.py`, language: 'python', code };
        }

        case 'openai_strict': {
            const obj = {
                type: 'function',
                function: {
                    name: safeSlug,
                    description: def.description,
                    strict: true,
                    parameters: buildRootJsonSchema(def, 'openai_strict'),
                },
            };
            return { fileName: `${safeSlug}.openai.json`, language: 'json', code: JSON.stringify(obj, null, 2) };
        }

        case 'anthropic_claude': {
            const obj = {
                name: safeSlug,
                description: def.description,
                input_schema: buildRootJsonSchema(def, 'standard'),
            };
            return { fileName: `${safeSlug}.anthropic.json`, language: 'json', code: JSON.stringify(obj, null, 2) };
        }

        case 'google_gemini': {
            const obj = {
                name: safeSlug,
                description: def.description,
                parameters: buildRootJsonSchema(def, 'gemini'),
            };
            return { fileName: `${safeSlug}.gemini.json`, language: 'json', code: JSON.stringify(obj, null, 2) };
        }

        case 'vercel_ai_sdk': {
            const zodFields = def.properties
                .filter((p) => p.name.trim())
                .map((p) => `    ${toSafeIdentifier(p.name)}: ${buildZodExpr(p, '    ')},`)
                .join('\n');
            const code = `// Vercel AI SDK Tool — Generated by KivaroTools
import { tool } from 'ai';
import { z } from 'zod';

export const ${safeIdent}Tool = tool({
  description: ${JSON.stringify(def.description)},
  inputSchema: z.object({
${zodFields}
  }),
  execute: async (args) => {
    return { status: 'ok', args };
  },
});`;
            return { fileName: `${safeSlug}.ai-sdk.ts`, language: 'typescript', code };
        }

        case 'zod_ts': {
            const zodFields = def.properties
                .filter((p) => p.name.trim())
                .map((p) => `  ${toSafeIdentifier(p.name)}: ${buildZodExpr(p, '  ')},`)
                .join('\n');
            const code = `import { z } from 'zod';\n\nexport const ${pascal}Schema = z.object({\n${zodFields}\n})${def.strict ? '.strict()' : ''};\n\nexport type ${pascal}Input = z.infer<typeof ${pascal}Schema>;`;
            return { fileName: `${safeSlug}.zod.ts`, language: 'typescript', code };
        }

        case 'pydantic_v2': {
            const modelsCode = buildPydanticModels(def, `${pascal}Input`);
            const code = `from typing import Any, Literal, Optional\nfrom pydantic import BaseModel, ConfigDict, Field\n\n${modelsCode}`;
            return { fileName: `${safeIdent}_pydantic.py`, language: 'python', code };
        }

        case 'typescript_interface': {
            const tsFields = def.properties
                .filter((p) => p.name.trim())
                .map((p) => {
                    const doc = p.description.trim() ? `  /** ${escapeJsDoc(p.description.trim())} */\n` : '';
                    return `${doc}  ${toSafeIdentifier(p.name)}${p.required ? '' : '?'}: ${buildTsTypeExpr(p, '  ')};`;
                })
                .join('\n');
            const code = `/**\n * ${escapeJsDoc(def.description)}\n */\nexport interface ${pascal}Input {\n${tsFields}\n}`;
            return { fileName: `${safeSlug}.types.ts`, language: 'typescript', code };
        }
    }
}

// ============================================================================
// 8. ZERO-BACKEND SHAREABLE URL CODEC (WITH DEFENSIVE SANITIZATION)
// ============================================================================

function sanitizeDecodedNode(raw: unknown, idx: number, depth: number): SchemaPropertyNode | null {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || depth > 8) return null;
    const obj = raw as Record<string, unknown>;
    const rawType = typeof obj.type === 'string' ? obj.type : 'string';
    const type: SchemaNodeType = VALID_NODE_TYPES.includes(rawType as SchemaNodeType)
        ? (rawType as SchemaNodeType)
        : 'string';

    const rawFmt = typeof obj.format === 'string' ? obj.format : '';
    const format: StringFormat | undefined = VALID_STRING_FORMATS.includes(rawFmt as StringFormat)
        ? (rawFmt as StringFormat)
        : undefined;

    const rawItemType = typeof obj.itemType === 'string' ? obj.itemType : 'string';
    const itemType: Exclude<SchemaNodeType, 'array'> | undefined =
        type === 'array'
            ? VALID_NODE_TYPES.includes(rawItemType as SchemaNodeType) && rawItemType !== 'array'
                ? (rawItemType as Exclude<SchemaNodeType, 'array'>)
                : 'string'
            : undefined;

    let children: SchemaPropertyNode[] | undefined;
    if (Array.isArray(obj.children) && (type === 'object' || (type === 'array' && itemType === 'object'))) {
        children = obj.children
            .map((c, ci) => sanitizeDecodedNode(c, ci, depth + 1))
            .filter((c): c is SchemaPropertyNode => c !== null);
    }

    return {
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `dec_${depth}_${idx}_${nextNodeId()}`,
        name: typeof obj.name === 'string' ? obj.name : `param_${idx + 1}`,
        type,
        description: typeof obj.description === 'string' ? obj.description : '',
        required: obj.required !== undefined ? Boolean(obj.required) : true,
        nullable: Boolean(obj.nullable),
        defaultValue: typeof obj.defaultValue === 'string' ? obj.defaultValue : undefined,
        enumValues:
            type === 'string' && Array.isArray(obj.enumValues)
                ? obj.enumValues.map(String).filter(Boolean)
                : undefined,
        minLength: type === 'string' && typeof obj.minLength === 'number' && Number.isFinite(obj.minLength) ? obj.minLength : undefined,
        maxLength: type === 'string' && typeof obj.maxLength === 'number' && Number.isFinite(obj.maxLength) ? obj.maxLength : undefined,
        minimum: (type === 'number' || type === 'integer') && typeof obj.minimum === 'number' && Number.isFinite(obj.minimum) ? obj.minimum : undefined,
        maximum: (type === 'number' || type === 'integer') && typeof obj.maximum === 'number' && Number.isFinite(obj.maximum) ? obj.maximum : undefined,
        pattern: type === 'string' && typeof obj.pattern === 'string' ? obj.pattern : undefined,
        format: type === 'string' ? format : undefined,
        itemType,
        children,
    };
}

export function encodeAiToolToShareToken(def: AiToolDefinition): string {
    const bytes = new TextEncoder().encode(JSON.stringify(def));
    let b64 = '';
    if (typeof Buffer !== 'undefined') {
        b64 = Buffer.from(bytes).toString('base64');
    } else {
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        b64 = btoa(bin);
    }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeAiToolFromShareToken(token: string): AiToolDefinition | null {
    try {
        if (!token || token.length > MAX_SHARE_TOKEN_CHARS) return null;
        const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
        const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
        let json = '';
        if (typeof Buffer !== 'undefined') {
            json = Buffer.from(b64 + pad, 'base64').toString('utf-8');
        } else {
            const bin = atob(b64 + pad);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            json = new TextDecoder().decode(bytes);
        }
        const parsed = JSON.parse(json) as Partial<AiToolDefinition>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.properties)) return null;
        const base = createDefaultAiToolDefinition();
        const sanitizedProps = parsed.properties
            .map((p, idx) => sanitizeDecodedNode(p, idx, 0))
            .filter((p): p is SchemaPropertyNode => p !== null);

        return {
            name: typeof parsed.name === 'string' ? parsed.name : base.name,
            title: typeof parsed.title === 'string' ? parsed.title : undefined,
            description: typeof parsed.description === 'string' ? parsed.description : base.description,
            strict: parsed.strict !== undefined ? Boolean(parsed.strict) : base.strict,
            includeOutputSchema: Boolean(parsed.includeOutputSchema),
            annotations: {
                readOnlyHint: Boolean(parsed.annotations?.readOnlyHint),
                destructiveHint: Boolean(parsed.annotations?.destructiveHint),
                idempotentHint: Boolean(parsed.annotations?.idempotentHint),
                openWorldHint:
                    parsed.annotations?.openWorldHint !== undefined
                        ? Boolean(parsed.annotations.openWorldHint)
                        : base.annotations.openWorldHint,
            },
            properties: sanitizedProps,
        };
    } catch {
        return null;
    }
}