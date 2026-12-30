/**
 * KivaroTools — On-Demand Self-Hosted DuckDB-WASM Read-Only Import Bridge
 * File: lib/duckdbBridge.ts
 *
 * Lazily loads @duckdb/duckdb-wasm worker from /duckdb/ and WASM binary from R2 or pinned npm CDN (
 * zero top-level WASM/Worker imports, SSR-safe). Converts a binary .duckdb file once
 * into the existing SqliteWorkspaceState (engineFormat: 'DUCKDB_CATALOG'), then
 * immediately terminates the Worker and releases WASM memory.
 *
 * Exact DuckDB -> Workspace Type Mapping (Section 2.5):
 * | DuckDB type                                        | Workspace value                                                     | Declared type kept in schema |
 * |----------------------------------------------------|---------------------------------------------------------------------|------------------------------|
 * | BOOLEAN                                            | 0 / 1                                                               | BOOLEAN                      |
 * | TINYINT, SMALLINT, INTEGER, UTINYINT, USMALLINT,   | JS number                                                           | as is                        |
 * | UINTEGER                                           |                                                                     |                              |
 * | BIGINT, UBIGINT                                    | number if within safe range, otherwise decimal string               | as is                        |
 * | HUGEINT, UHUGEINT, DECIMAL(p,s)                    | exact decimal string, never float                                   | as is                        |
 * | FLOAT, DOUBLE                                      | number; NaN / Infinity / -Infinity become strings NaN/Infinity/-Inf | as is                        |
 * | VARCHAR                                            | string                                                              | TEXT                         |
 * | BLOB                                               | Uint8Array (same representation used for SQLite blobs)              | BLOB                         |
 * | DATE, TIME, TIMESTAMP(_S/_MS/_NS), TIMESTAMPTZ     | DuckDB's own VARCHAR cast (ISO-8601 text)                           | as is                        |
 * | INTERVAL, UUID, ENUM, BIT                          | VARCHAR cast                                                        | as is                        |
 * | LIST, ARRAY, STRUCT, MAP, UNION                    | JSON text (via DuckDB to_json)                                      | as is                        |
 * | NULL                                               | null                                                                | as is                        |
 */

import type {
    SqliteAffinityType,
    SqliteBinaryHeaderInfo,
    SqliteCellValue,
    SqliteColumnSchema,
    SqliteForeignKeyDef,
    SqliteIndexDef,
    SqliteTableRecord,
    SqliteWorkspaceState,
} from './sqliteExplorerEngine';
import { computeSha256Hex, inferColumnAffinity } from './sqliteExplorerEngine';

const DUCKDB_BUNDLED_VERSION = 'v1.5.4';
const DUCKDB_MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB (measured in Chromium WASM)
const DUCKDB_MAX_TOTAL_ROWS = 250_000; // 250,000 total rows across all tables
const DUCKDB_BATCH_SIZE = 2_000;

// >25 MiB DuckDB WASM binaries load on demand from R2 (NEXT_PUBLIC_DUCKDB_ASSET_BASE_URL)
// or the pinned free npm CDN fallback. Worker scripts stay same-origin under /duckdb/.
const DUCKDB_WASM_BASE = (
    process.env.NEXT_PUBLIC_DUCKDB_ASSET_BASE_URL ||
    'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.33.1-dev57.0/dist'
).replace(/\/+$/, '');

const LOCAL_DUCKDB_BUNDLES = {
    mvp: {
        mainModule: `${DUCKDB_WASM_BASE}/duckdb-mvp.wasm`,
        mainWorker: '/duckdb/duckdb-browser-mvp.worker.js',
    },
    eh: {
        mainModule: `${DUCKDB_WASM_BASE}/duckdb-eh.wasm`,
        mainWorker: '/duckdb/duckdb-browser-eh.worker.js',
    },
};

const SAFE_INT_MIN = BigInt('-9007199254740991');
const SAFE_INT_MAX = BigInt('9007199254740991');

/**
 * Checks whether raw bytes start with the DuckDB binary file magic ("DUCK" at offset 8..12).
 * Verified across DuckDB storage versions v0.10.2, v1.0.0, v1.2.0, v1.4.0, v1.5.0, and v2.0.0.
 */
export function isDuckDbFile(bytes: Uint8Array): boolean {
    if (!bytes || bytes.byteLength < 12) return false;
    return (
        bytes[8] === 0x44 && // 'D'
        bytes[9] === 0x55 && // 'U'
        bytes[10] === 0x43 && // 'C'
        bytes[11] === 0x4b // 'K'
    );
}

function quoteDuckIdent(ident: string): string {
    return `"${String(ident).replace(/"/g, '""')}"`;
}

function formatBytesHuman(bytes: number): string {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} bytes`;
}

function buildNeutralDuckDbHeaderInfo(): SqliteBinaryHeaderInfo {
    return {
        isValidSqlite3Header: false,
        magicHeaderString: 'DuckDB (Read-Only Import)',
        pageSize: 0,
        writeFormatVersion: 0,
        readFormatVersion: 0,
        reservedBytesPerPage: 0,
        maxEmbeddedPayloadFraction: 0,
        minEmbeddedPayloadFraction: 0,
        leafPayloadFraction: 0,
        fileChangeCounter: 0,
        databaseSizeInPages: 0,
        firstFreelistTrunkPage: 0,
        totalFreelistPages: 0,
        schemaCookie: 0,
        schemaFormatNumber: 0,
        defaultPageCacheSize: 0,
        largestRootBTreePage: 0,
        textEncodingCode: 1,
        textEncodingLabel: 'UTF-8',
        userVersion: 0,
        incrementalVacuumMode: 0,
        applicationId: 0,
        versionValidFor: 0,
        sqliteVersionNumber: 0,
        sqliteVersionString: `DuckDB-WASM ${DUCKDB_BUNDLED_VERSION} (not SQLite binary)`,
    };
}

function hexToUint8Array(hex: string): Uint8Array {
    const clean = hex.trim();
    if (clean.length === 0) return new Uint8Array(0);
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) {
        out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) & 0xff;
    }
    return out;
}

type DuckColKind =
    | 'BOOLEAN'
    | 'SAFE_INT'
    | 'BIGINT'
    | 'EXACT_DECIMAL_STR'
    | 'FLOAT'
    | 'VARCHAR'
    | 'BLOB'
    | 'ISO_VARCHAR'
    | 'MISC_VARCHAR'
    | 'NESTED_JSON';

function classifyDuckType(rawDataType: string): {
    kind: DuckColKind;
    declaredType: string;
    affinity: SqliteAffinityType;
    skippedNote?: string;
} {
    const dt = (rawDataType || 'VARCHAR').trim();
    const u = dt.toUpperCase();

    if (u === 'BOOLEAN' || u === 'BOOL') {
        return { kind: 'BOOLEAN', declaredType: 'BOOLEAN', affinity: 'BOOLEAN' };
    }
    if (
        u === 'TINYINT' ||
        u === 'SMALLINT' ||
        u === 'INTEGER' ||
        u === 'INT' ||
        u === 'INT4' ||
        u === 'UTINYINT' ||
        u === 'USMALLINT' ||
        u === 'UINTEGER'
    ) {
        return { kind: 'SAFE_INT', declaredType: dt, affinity: 'INTEGER' };
    }
    if (u === 'BIGINT' || u === 'INT8' || u === 'UBIGINT') {
        return { kind: 'BIGINT', declaredType: dt, affinity: 'INTEGER' };
    }
    if (u === 'HUGEINT' || u === 'UHUGEINT' || /^DECIMAL\b/.test(u) || /^NUMERIC\b/.test(u)) {
        return { kind: 'EXACT_DECIMAL_STR', declaredType: dt, affinity: 'TEXT' };
    }
    if (u === 'FLOAT' || u === 'FLOAT4' || u === 'REAL' || u === 'DOUBLE' || u === 'FLOAT8') {
        return { kind: 'FLOAT', declaredType: dt, affinity: 'REAL' };
    }
    if (u === 'VARCHAR' || u === 'TEXT' || u === 'STRING' || /^VARCHAR\s*\(/.test(u)) {
        return { kind: 'VARCHAR', declaredType: 'TEXT', affinity: 'TEXT' };
    }
    if (u === 'BLOB' || u === 'BYTEA' || u === 'BINARY' || u === 'VARBINARY') {
        return { kind: 'BLOB', declaredType: 'BLOB', affinity: 'BLOB' };
    }
    if (
        u === 'DATE' ||
        u === 'TIME' ||
        u === 'TIME WITH TIME ZONE' ||
        u === 'TIMETZ' ||
        /^TIMESTAMP/.test(u) ||
        u === 'TIMESTAMPTZ'
    ) {
        return { kind: 'ISO_VARCHAR', declaredType: dt, affinity: 'TIMESTAMP' };
    }
    if (u === 'INTERVAL' || u === 'UUID' || u === 'BIT' || /^ENUM\b/.test(u)) {
        return { kind: 'MISC_VARCHAR', declaredType: dt, affinity: 'TEXT' };
    }
    if (
        u.endsWith('[]') ||
        /\[\d+\]$/.test(u) ||
        /^LIST\b/.test(u) ||
        /^ARRAY\b/.test(u) ||
        /^STRUCT\b/.test(u) ||
        /^MAP\b/.test(u) ||
        /^UNION\b/.test(u)
    ) {
        return { kind: 'NESTED_JSON', declaredType: dt, affinity: 'JSON' };
    }
    return {
        kind: 'MISC_VARCHAR',
        declaredType: dt,
        affinity: inferColumnAffinity(dt),
        skippedNote: `Custom/extended DuckDB type "${dt}" imported as text`,
    };
}

function buildSelectExprForColumn(colName: string, kind: DuckColKind, aliasIdx: number): string {
    const q = quoteDuckIdent(colName);
    const outAlias = quoteDuckIdent(`__c${aliasIdx}`);
    switch (kind) {
        case 'BLOB':
            return `CASE WHEN ${q} IS NULL THEN NULL ELSE hex(${q}) END AS ${outAlias}`;
        case 'NESTED_JSON':
            return `CASE WHEN ${q} IS NULL THEN NULL ELSE CAST(to_json(${q}) AS VARCHAR) END AS ${outAlias}`;
        case 'BOOLEAN':
            return `CASE WHEN ${q} IS NULL THEN NULL WHEN ${q} THEN 1 ELSE 0 END AS ${outAlias}`;
        case 'SAFE_INT':
            return `${q} AS ${outAlias}`;
        case 'BIGINT':
        case 'EXACT_DECIMAL_STR':
        case 'FLOAT':
        case 'VARCHAR':
        case 'ISO_VARCHAR':
        case 'MISC_VARCHAR':
        default:
            return `CAST(${q} AS VARCHAR) AS ${outAlias}`;
    }
}

function convertCellFromDuck(rawVal: unknown, kind: DuckColKind): SqliteCellValue {
    if (rawVal === null || rawVal === undefined) return null;
    switch (kind) {
        case 'BOOLEAN':
            if (typeof rawVal === 'boolean') return rawVal ? 1 : 0;
            return Number(rawVal) ? 1 : 0;
        case 'SAFE_INT':
            return typeof rawVal === 'bigint' ? Number(rawVal) : Number(rawVal);
        case 'BIGINT': {
            const s = String(rawVal).trim();
            try {
                const bi = BigInt(s);
                if (bi >= SAFE_INT_MIN && bi <= SAFE_INT_MAX) {
                    return Number(bi);
                }
                return s;
            } catch {
                return s;
            }
        }
        case 'EXACT_DECIMAL_STR':
            return String(rawVal);
        case 'FLOAT': {
            const s = String(rawVal).trim();
            const lower = s.toLowerCase();
            if (lower === 'nan' || lower === '-nan') return 'NaN';
            if (lower === 'inf' || lower === 'infinity' || lower === '+inf' || lower === '+infinity') return 'Infinity';
            if (lower === '-inf' || lower === '-infinity') return '-Infinity';
            const n = Number(s);
            if (Number.isNaN(n)) return 'NaN';
            if (!Number.isFinite(n)) return n > 0 ? 'Infinity' : '-Infinity';
            return n;
        }
        case 'BLOB':
            return hexToUint8Array(String(rawVal));
        case 'VARCHAR':
        case 'ISO_VARCHAR':
        case 'MISC_VARCHAR':
        case 'NESTED_JSON':
        default:
            return String(rawVal);
    }
}

function classifyDuckDbError(err: unknown, fileName: string): Error {
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();

    if (
        /version number \d+|newer version of duckdb|incompatible.*version|storage version|serialization version/i.test(
            msg
        )
    ) {
        return new Error(
            `Cannot open "${fileName}": this file was written by a DuckDB version that the bundled DuckDB-WASM (${DUCKDB_BUNDLED_VERSION}) cannot read. Re-export it from DuckDB with ATTACH 'compat.duckdb' AS c (STORAGE_VERSION 'v1.4.0') or export tables to CSV/Parquet/SQLite. (${msg})`
        );
    }
    if (/encrypt|cipher|key.*required|password/i.test(lower)) {
        return new Error(
            `Cannot open "${fileName}": this DuckDB file appears to be encrypted. Decrypt or export an unencrypted copy in DuckDB CLI before opening it in the browser.`
        );
    }
    if (/out of memory|oom|cannot allocate|memory access out of bounds/i.test(lower)) {
        return new Error(
            `Out of memory while reading "${fileName}" in WebAssembly (limit: ${formatBytesHuman(DUCKDB_MAX_FILE_BYTES)}, ${DUCKDB_MAX_TOTAL_ROWS.toLocaleString()} total rows). Export a smaller subset in DuckDB CLI using: COPY (SELECT * FROM your_table LIMIT 50000) TO 'subset.csv' (HEADER, DELIMITER ','); or COPY your_table TO 'subset.parquet' (FORMAT PARQUET);`
        );
    }
    if (
        /corrupt|truncat|unexpected eof|not a valid duckdb|invalid.*header|checksum|magic|malformed|io error/i.test(
            lower
        )
    ) {
        return new Error(
            `Cannot open "${fileName}": the DuckDB file appears truncated or corrupt and could not be attached cleanly. (${msg})`
        );
    }
    return new Error(`Failed to open DuckDB file "${fileName}": ${msg}`);
}

function arrowTableToObjects(arrowTable: { toArray: () => Array<{ toJSON: () => Record<string, unknown> }> }): Array<Record<string, unknown>> {
    return arrowTable.toArray().map((row) => row.toJSON());
}

function parseJsonStringArray(val: unknown): string[] {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(String);
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch {
            return [];
        }
    }
    if (typeof (val as { toArray?: () => unknown[] }).toArray === 'function') {
        return Array.from((val as { toArray: () => unknown[] }).toArray()).map(String);
    }
    return [];
}

function buildSqlCreateForDuckTable(
    workspaceTableName: string,
    cols: SqliteColumnSchema[],
    pkCols: string[],
    fks: SqliteForeignKeyDef[]
): string {
    const parts: string[] = cols.map((c) => {
        const safeComment = c.rawType.replace(/\*\//g, '* /');
        const isSqliteNativeSimple =
            /^(?:INTEGER|INT|TINYINT|SMALLINT|BIGINT|UTINYINT|USMALLINT|UINTEGER|BOOLEAN|TEXT|BLOB|REAL|FLOAT|DOUBLE|DATE|TIME|TIMESTAMP|TIMESTAMPTZ)$/i.test(
                c.rawType.trim()
            );
        const exportType = isSqliteNativeSimple ? c.rawType.trim() : `TEXT /* ${safeComment} */`;
        let def = `"${c.name}" ${exportType}`;
        if (pkCols.length === 1 && c.isPrimaryKey) def += ' PRIMARY KEY';
        if (c.notNull) def += ' NOT NULL';
        if (c.isUnique) def += ' UNIQUE';
        if (c.defaultValue !== null && c.defaultValue !== '') {
            const dv = c.defaultValue.trim();
            if (/^(?:'(?:''|[^'])*'|-?\d+(?:\.\d+)?|NULL|TRUE|FALSE|CURRENT_TIMESTAMP|CURRENT_DATE|CURRENT_TIME)$/i.test(dv)) {
                def += ` DEFAULT ${dv}`;
            }
        }
        return def;
    });
    if (pkCols.length > 1) {
        parts.push(`PRIMARY KEY (${pkCols.map((c) => `"${c}"`).join(', ')})`);
    }
    for (const fk of fks) {
        parts.push(`FOREIGN KEY ("${fk.fromColumn}") REFERENCES "${fk.toTable}"("${fk.toColumn}")`);
    }
    return `CREATE TABLE "${workspaceTableName}" (${parts.join(', ')})`;
}

/**
 * Opens a binary .duckdb file locally using self-hosted DuckDB-WASM and converts its
 * catalog + base tables into a read-only SqliteWorkspaceState (engineFormat: 'DUCKDB_CATALOG').
 */
export async function openDuckDbFile(
    bytes: Uint8Array,
    fileName: string,
    onProgress?: (msg: string) => void
): Promise<SqliteWorkspaceState> {
    if (!isDuckDbFile(bytes)) {
        throw new Error(
            `"${fileName}" is not a valid DuckDB binary database file (missing "DUCK" signature at byte offset 8).`
        );
    }
    if (bytes.byteLength < 4096) {
        throw new Error(
            `Cannot open "${fileName}": the DuckDB file is truncated (${bytes.byteLength} bytes; minimum valid DuckDB header is 4,096 bytes).`
        );
    }
    if (bytes.byteLength > DUCKDB_MAX_FILE_BYTES) {
        throw new Error(
            `"${fileName}" is ${formatBytesHuman(bytes.byteLength)}, which exceeds the browser DuckDB-WASM limit of ${formatBytesHuman(DUCKDB_MAX_FILE_BYTES)}. Export a smaller subset in DuckDB CLI with: COPY (SELECT * FROM your_table LIMIT 50000) TO 'subset.csv' (HEADER, DELIMITER ','); or COPY your_table TO 'subset.parquet' (FORMAT PARQUET);`
        );
    }
    if (typeof WebAssembly === 'undefined') {
        throw new Error(
            'This browser does not support WebAssembly, which is required to open .duckdb files locally. Use a modern browser or export the database to SQLite/CSV.'
        );
    }

    onProgress?.('Loading local DuckDB-WASM engine...');
    let duckdbModule: typeof import('@duckdb/duckdb-wasm');
    try {
        duckdbModule = await import('@duckdb/duckdb-wasm');
    } catch (err) {
        throw new Error(
            `Failed to load local DuckDB-WASM module for "${fileName}". Verify DuckDB-WASM assets are reachable. (${err instanceof Error ? err.message : String(err)})`
        );
    }

    let worker: Worker | null = null;
    let db: InstanceType<typeof duckdbModule.AsyncDuckDB> | null = null;
    let conn: Awaited<ReturnType<InstanceType<typeof duckdbModule.AsyncDuckDB>['connect']>> | null = null;
    const alias = 'kivaro_duck_import';
    const virtualFileName = 'input.duckdb';

    try {
        const bundle = await duckdbModule.selectBundle(LOCAL_DUCKDB_BUNDLES);
        if (!bundle.mainModule || !bundle.mainWorker) {
            throw new Error('Local DuckDB-WASM bundle is incomplete (missing mainModule or mainWorker under /duckdb/).');
        }
        try {
            worker = new Worker(bundle.mainWorker);
        } catch (workerErr) {
            throw new Error(
                `Failed to start local DuckDB-WASM worker from ${bundle.mainWorker}. Check Content-Security-Policy worker-src/script-src directives. (${workerErr instanceof Error ? workerErr.message : String(workerErr)})`
            );
        }

        const logger = new duckdbModule.VoidLogger();
        db = new duckdbModule.AsyncDuckDB(logger, worker);
        try {
            await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
        } catch (instErr) {
            throw new Error(
                `Failed to initialize DuckDB-WASM binary from ${bundle.mainModule}. Check that /duckdb/ files are served and CSP allows 'wasm-unsafe-eval'. (${instErr instanceof Error ? instErr.message : String(instErr)})`
            );
        }

        onProgress?.(`Attaching "${fileName}" (read-only)...`);
        // Pass a copy so transferring/detaching the buffer never mutates caller's Uint8Array
        await db.registerFileBuffer(virtualFileName, new Uint8Array(bytes));
        conn = await db.connect();
        await conn.query(`ATTACH '${virtualFileName}' AS ${quoteDuckIdent(alias)} (READ_ONLY);`);

        onProgress?.('Reading DuckDB catalog metadata...');
        const schemasRows = arrowTableToObjects(
            await conn.query(`SELECT schema_name, internal FROM duckdb_schemas() WHERE database_name = '${alias}';`)
        );
        const tablesRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, table_name, internal, temporary, sql FROM duckdb_tables() WHERE database_name = '${alias}' AND NOT internal AND NOT temporary ORDER BY schema_name, table_name;`
            )
        );
        const colsRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, table_name, column_name, column_index, column_default, is_nullable, data_type FROM duckdb_columns() WHERE database_name = '${alias}' AND NOT internal ORDER BY schema_name, table_name, column_index;`
            )
        );
        const constraintsRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, table_name, constraint_type, constraint_text, CAST(to_json(constraint_column_names) AS VARCHAR) AS constraint_column_names_json, referenced_table, CAST(to_json(referenced_column_names) AS VARCHAR) AS referenced_column_names_json FROM duckdb_constraints() WHERE database_name = '${alias}';`
            )
        );
        const indexesRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, table_name, index_name, is_unique, is_primary, expressions, sql FROM duckdb_indexes() WHERE database_name = '${alias}';`
            )
        );
        const viewsRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, view_name FROM duckdb_views() WHERE database_name = '${alias}' AND NOT internal ORDER BY schema_name, view_name;`
            )
        );
        const seqRows = arrowTableToObjects(
            await conn.query(
                `SELECT schema_name, sequence_name FROM duckdb_sequences() WHERE database_name = '${alias}' ORDER BY schema_name, sequence_name;`
            )
        );

        const importNotes: string[] = [];
        const customSchemas = schemasRows
            .map((r) => String(r.schema_name || ''))
            .filter((s) => s && s !== 'main' && s !== 'information_schema' && s !== 'pg_catalog');
        if (customSchemas.length > 0) {
            importNotes.push(`Schemas: main, ${customSchemas.join(', ')}`);
        }
        if (viewsRows.length > 0) {
            const vNames = viewsRows.map((v) =>
                String(v.schema_name) === 'main' ? String(v.view_name) : `${v.schema_name}.${v.view_name}`
            );
            importNotes.push(`Views (not executed): ${vNames.join(', ')}`);
        }
        if (seqRows.length > 0) {
            const sNames = seqRows.map((s) =>
                String(s.schema_name) === 'main' ? String(s.sequence_name) : `${s.schema_name}.${s.sequence_name}`
            );
            importNotes.push(`Sequences (metadata only): ${sNames.join(', ')}`);
        }

        // Resolve table names and enforce collision check for <schema>__<table>
        const resolvedTables: Array<{ schemaName: string; tableName: string; workspaceName: string }> = [];
        const seenWorkspaceNames = new Map<string, string>();
        for (const tr of tablesRows) {
            const schemaName = String(tr.schema_name || 'main');
            const tableName = String(tr.table_name || '');
            if (!tableName || schemaName === 'information_schema' || schemaName === 'pg_catalog') continue;
            const workspaceName = schemaName === 'main' ? tableName : `${schemaName}__${tableName}`;
            const lowerKey = workspaceName.toLowerCase();
            if (seenWorkspaceNames.has(lowerKey)) {
                throw new Error(
                    `Table name collision while importing "${fileName}": "${schemaName}.${tableName}" maps to "${workspaceName}", which collides with "${seenWorkspaceNames.get(lowerKey)}". Rename one table before importing.`
                );
            }
            seenWorkspaceNames.set(lowerKey, `${schemaName}.${tableName}`);
            resolvedTables.push({ schemaName, tableName, workspaceName });
        }

        // Pre-count total rows across all tables BEFORE loading cell payloads (no silent truncation!)
        let totalRows = 0;
        const tableCounts = new Map<string, number>();
        for (const rt of resolvedTables) {
            const fq = `${quoteDuckIdent(alias)}.${quoteDuckIdent(rt.schemaName)}.${quoteDuckIdent(rt.tableName)}`;
            const cntRes = arrowTableToObjects(await conn.query(`SELECT COUNT(*)::BIGINT AS cnt FROM ${fq};`));
            const cnt = Number(cntRes[0]?.cnt ?? 0);
            tableCounts.set(rt.workspaceName, cnt);
            totalRows += cnt;
            if (totalRows > DUCKDB_MAX_TOTAL_ROWS) {
                throw new Error(
                    `"${fileName}" contains at least ${totalRows.toLocaleString()} rows, exceeding the browser import limit of ${DUCKDB_MAX_TOTAL_ROWS.toLocaleString()} total rows. Export a smaller slice in DuckDB CLI with: COPY (SELECT * FROM ${rt.schemaName}.${rt.tableName} LIMIT 50000) TO '${rt.tableName}.csv' (HEADER, DELIMITER ','); or COPY ${rt.schemaName}.${rt.tableName} TO '${rt.tableName}.parquet' (FORMAT PARQUET);`
                );
            }
        }

        const tables: SqliteTableRecord[] = [];
        const skippedSet = new Set<string>();

        for (let tIdx = 0; tIdx < resolvedTables.length; tIdx++) {
            const rt = resolvedTables[tIdx];
            const rowCount = tableCounts.get(rt.workspaceName) || 0;
            onProgress?.(
                `Importing table ${tIdx + 1}/${resolvedTables.length}: "${rt.workspaceName}" (${rowCount.toLocaleString()} rows)...`
            );

            const tColsRaw = colsRows.filter(
                (c) => String(c.schema_name) === rt.schemaName && String(c.table_name) === rt.tableName
            );
            const tConsRaw = constraintsRows.filter(
                (c) => String(c.schema_name) === rt.schemaName && String(c.table_name) === rt.tableName
            );
            const tIdxRaw = indexesRows.filter(
                (ix) => String(ix.schema_name) === rt.schemaName && String(ix.table_name) === rt.tableName
            );

            const pkColSet = new Set<string>();
            const uniqueSingleColSet = new Set<string>();
            const notNullColSet = new Set<string>();
            const fks: SqliteForeignKeyDef[] = [];

            for (const con of tConsRaw) {
                const cType = String(con.constraint_type || '').toUpperCase();
                const colNames: string[] = parseJsonStringArray(con.constraint_column_names_json);
                if (cType === 'PRIMARY KEY') {
                    colNames.forEach((cn) => pkColSet.add(cn));
                } else if (cType === 'UNIQUE') {
                    if (colNames.length === 1) uniqueSingleColSet.add(colNames[0]);
                } else if (cType === 'NOT NULL') {
                    colNames.forEach((cn) => notNullColSet.add(cn));
                } else if (cType === 'FOREIGN KEY') {
                    const refTableRaw = String(con.referenced_table || '');
                    const refCols: string[] = parseJsonStringArray(con.referenced_column_names_json);
                    // Resolve referenced table name within same schema if present
                    const refSameSchema = resolvedTables.find(
                        (cand) => cand.schemaName === rt.schemaName && cand.tableName.toLowerCase() === refTableRaw.toLowerCase()
                    );
                    const refAny =
                        refSameSchema ||
                        resolvedTables.find((cand) => cand.tableName.toLowerCase() === refTableRaw.toLowerCase());
                    const targetTblName = refAny ? refAny.workspaceName : refTableRaw;
                    colNames.forEach((fromCol, idx) => {
                        fks.push({
                            id: `fk_${rt.workspaceName}_${fromCol}_${targetTblName}`,
                            fromTable: rt.workspaceName,
                            fromColumn: fromCol,
                            toTable: targetTblName,
                            toColumn: refCols[idx] || refCols[0] || 'id',
                            onDelete: 'NO ACTION',
                            onUpdate: 'NO ACTION',
                            isImplicitInferred: false,
                        });
                    });
                } else if (cType === 'CHECK') {
                    skippedSet.add(`CHECK constraints on ${rt.workspaceName} (not enforced in SQLite workspace)`);
                }
            }

            const colMetas = tColsRaw.map((c) => {
                const colName = String(c.column_name || '');
                const classified = classifyDuckType(String(c.data_type || 'VARCHAR'));
                if (classified.skippedNote) skippedSet.add(classified.skippedNote);
                const isNotNull = c.is_nullable === false || notNullColSet.has(colName) || pkColSet.has(colName);
                const schema: SqliteColumnSchema = {
                    name: colName,
                    rawType: classified.declaredType,
                    affinity: classified.affinity,
                    notNull: isNotNull,
                    isPrimaryKey: pkColSet.has(colName),
                    isAutoIncrement: false,
                    isUnique: uniqueSingleColSet.has(colName),
                    defaultValue: c.column_default !== null && c.column_default !== undefined ? String(c.column_default) : null,
                };
                return { schema, kind: classified.kind };
            });

            const validColNamesLower = new Set(colMetas.map((m) => m.schema.name.toLowerCase()));
            const indexes: SqliteIndexDef[] = tIdxRaw
                .filter((ix) => !ix.is_primary)
                .map((ix) => {
                    const exprRaw = String(ix.expressions || '').replace(/^\[|\]$/g, '');
                    const cols = exprRaw
                        .split(',')
                        .map((s) => s.replace(/["`[\]]/g, '').trim())
                        .filter((c) => Boolean(c) && validColNamesLower.has(c.toLowerCase()));
                    const idxName = String(ix.index_name || '');
                    const isUniq = Boolean(ix.is_unique);
                    const sqliteIdxSql =
                        idxName && cols.length > 0
                            ? `CREATE ${isUniq ? 'UNIQUE ' : ''}INDEX "${idxName}" ON "${rt.workspaceName}" (${cols.map((c) => `"${c}"`).join(', ')})`
                            : '';
                    return {
                        name: idxName,
                        tableName: rt.workspaceName,
                        columns: cols,
                        isUnique: isUniq,
                        rootPage: 0,
                        sql: sqliteIdxSql,
                    };
                })
                .filter((ix) => ix.name && ix.columns.length > 0);

            // Read rows in batches with lossless SQL projections
            const fq = `${quoteDuckIdent(alias)}.${quoteDuckIdent(rt.schemaName)}.${quoteDuckIdent(rt.tableName)}`;
            const selectList = colMetas.map((m, idx) => buildSelectExprForColumn(m.schema.name, m.kind, idx)).join(', ');
            const rows: Record<string, SqliteCellValue>[] = [];

            if (colMetas.length > 0 && rowCount > 0) {
                for (let offset = 0; offset < rowCount; offset += DUCKDB_BATCH_SIZE) {
                    if (offset > 0) {
                        onProgress?.(
                            `Reading "${rt.workspaceName}": ${Math.min(offset, rowCount).toLocaleString()} / ${rowCount.toLocaleString()} rows...`
                        );
                    }
                    const batchRes = arrowTableToObjects(
                        await conn.query(`SELECT ${selectList} FROM ${fq} LIMIT ${DUCKDB_BATCH_SIZE} OFFSET ${offset};`)
                    );
                    for (const rawRow of batchRes) {
                        const rec: Record<string, SqliteCellValue> = {};
                        for (let ci = 0; ci < colMetas.length; ci++) {
                            rec[colMetas[ci].schema.name] = convertCellFromDuck(
                                rawRow[`__c${ci}`],
                                colMetas[ci].kind
                            );
                        }
                        rows.push(rec);
                    }
                }
            }

            const pkCols = colMetas.filter((m) => m.schema.isPrimaryKey).map((m) => m.schema.name);
            tables.push({
                name: rt.workspaceName,
                type: 'table',
                rootPage: 0,
                createSql: buildSqlCreateForDuckTable(
                    rt.workspaceName,
                    colMetas.map((m) => m.schema),
                    pkCols,
                    fks
                ),
                withoutRowId: false,
                strictMode: false,
                columns: colMetas.map((m) => m.schema),
                foreignKeys: fks,
                indexes,
                rows,
            });
        }

        if (skippedSet.size > 0) {
            importNotes.push(`Skipped/adapted: ${Array.from(skippedSet).join('; ')}`);
        }

        const firstTable = tables[0]?.name || '';
        const sha256Hex = computeSha256Hex(bytes);

        return {
            fileName,
            engineFormat: 'DUCKDB_CATALOG',
            fileByteSize: bytes.byteLength,
            sha256Hex,
            headerInfo: buildNeutralDuckDbHeaderInfo(),
            pageMap: [],
            recoveredArtifacts: [],
            walSummary: null,
            tables,
            views: [],
            triggers: [],
            ...(importNotes.length > 0 ? { importNotes } : {}),
            activeTableName: firstTable,
            activeSqlQuery: firstTable ? `SELECT * FROM "${firstTable}" LIMIT 50;` : 'SELECT 1;',
            piiScrubbedCount: 0,
        };
    } catch (err) {
        if (
            err instanceof Error &&
            (err.message.includes('not a valid DuckDB') ||
                err.message.includes('exceeds the browser DuckDB-WASM limit') ||
                err.message.includes('exceeding the browser import limit') ||
                err.message.includes('Table name collision') ||
                err.message.includes('Failed to load local DuckDB-WASM') ||
                err.message.includes('Failed to start local DuckDB-WASM') ||
                err.message.includes('Failed to initialize DuckDB-WASM') ||
                err.message.includes('is truncated'))
        ) {
            throw err;
        }
        throw classifyDuckDbError(err, fileName);
    } finally {
        if (conn) {
            try {
                await conn.query(`DETACH ${quoteDuckIdent(alias)};`);
            } catch {
                // ignore detach error on failed attach
            }
            try {
                await conn.close();
            } catch {
                // ignore close error
            }
        }
        if (db) {
            try {
                await db.terminate();
            } catch {
                // ignore terminate error
            }
        }
        if (worker) {
            try {
                worker.terminate();
            } catch {
                // ignore worker terminate error
            }
        }
    }
}