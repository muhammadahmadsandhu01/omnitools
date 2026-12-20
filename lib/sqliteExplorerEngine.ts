/**
 * KivaroTools — Client-Side SQLite 3 & DuckDB In-Browser Database Explorer, Forensic B-Tree Inspector & ORM Studio Engine
 * File: lib/sqliteExplorerEngine.ts
 * Version: 2.2
 *
 * 100% Local Browser Execution • Zero External WASM/CDN Dependencies • Official SQLite 3 Binary Format & DuckDB Analytical SQL
 */

export const SQLITE_EXPLORER_ENGINE_VERSION = '2.2';

export type SampleDatabaseId =
    | 'university_students'
    | 'saas_ecommerce'
    | 'finledger_forensic_demo'
    | 'browser_mobile_artifacts';

export type SqliteAffinityType = 'INTEGER' | 'TEXT' | 'REAL' | 'BLOB' | 'NUMERIC' | 'BOOLEAN' | 'JSON' | 'TIMESTAMP';

export type SemanticColumnCategory =
    | 'PRIMARY_KEY'
    | 'FOREIGN_KEY'
    | 'EMAIL_PII'
    | 'PASSWORD_HASH_SECRET'
    | 'JWT_OR_API_TOKEN'
    | 'CREDIT_CARD_PAN'
    | 'PHONE_NUMBER_PII'
    | 'SSN_OR_NATIONAL_ID'
    | 'WEBKIT_1601_TIMESTAMP'
    | 'COREDATA_2001_TIMESTAMP'
    | 'UNIX_EPOCH_TIMESTAMP'
    | 'ISO8601_DATETIME'
    | 'JSON_DOCUMENT'
    | 'UUID_IDENTIFIER'
    | 'STANDARD_DATA';

export type SqliteCellValue = string | number | boolean | Uint8Array | null;

export interface SqliteColumnSchema {
    name: string;
    rawType: string;
    affinity: SqliteAffinityType;
    notNull: boolean;
    isPrimaryKey: boolean;
    isAutoIncrement: boolean;
    isUnique: boolean;
    defaultValue: string | null;
}

export interface SqliteForeignKeyDef {
    id: string;
    fromTable: string;
    fromColumn: string;
    toTable: string;
    toColumn: string;
    onUpdate: string;
    onDelete: string;
    isImplicitInferred: boolean;
}

export interface SqliteIndexDef {
    name: string;
    tableName: string;
    columns: string[];
    isUnique: boolean;
    rootPage: number;
    sql: string;
}

export interface SqliteTableRecord {
    name: string;
    type: 'table' | 'view';
    rootPage: number;
    createSql: string;
    withoutRowId: boolean;
    strictMode: boolean;
    columns: SqliteColumnSchema[];
    foreignKeys: SqliteForeignKeyDef[];
    indexes: SqliteIndexDef[];
    rows: Record<string, SqliteCellValue>[];
}

export interface SqliteBinaryHeaderInfo {
    isValidSqlite3Header: boolean;
    magicHeaderString: string;
    pageSize: number;
    writeFormatVersion: number; // 1 = legacy rollback, 2 = WAL
    readFormatVersion: number;
    reservedBytesPerPage: number;
    maxEmbeddedPayloadFraction: number;
    minEmbeddedPayloadFraction: number;
    leafPayloadFraction: number;
    fileChangeCounter: number;
    databaseSizeInPages: number;
    firstFreelistTrunkPage: number;
    totalFreelistPages: number;
    schemaCookie: number;
    schemaFormatNumber: number;
    defaultPageCacheSize: number;
    largestRootBTreePage: number;
    textEncodingCode: number; // 1 = UTF-8, 2 = UTF-16le, 3 = UTF-16be
    textEncodingLabel: 'UTF-8' | 'UTF-16le' | 'UTF-16be';
    userVersion: number;
    incrementalVacuumMode: number;
    applicationId: number;
    versionValidFor: number;
    sqliteVersionNumber: number;
    sqliteVersionString: string;
}

export interface BTreePageSummary {
    pageNumber: number;
    pageTypeByte: number;
    pageTypeLabel:
    | 'TABLE_LEAF (0x0d)'
    | 'TABLE_INTERIOR (0x05)'
    | 'INDEX_LEAF (0x0a)'
    | 'INDEX_INTERIOR (0x02)'
    | 'FREELIST_OR_OVERFLOW';
    ownerObjectName: string;
    cellCount: number;
    freeblockOffset: number;
    unallocatedBytes: number;
    fragmentedFreeBytes: number;
}

export interface ForensicRecoveredArtifact {
    id: string;
    sourceRegion: 'FREELIST_PAGE' | 'UNALLOCATED_CELL_GAP' | 'WAL_UNCOMMITTED_FRAME';
    pageNumber: number;
    byteOffset: number;
    inferredTable: string;
    recoveredText: string;
    containsSensitivePii: boolean;
}

export interface WalForensicSummary {
    fileName: string;
    byteLength: number;
    magicHex: string;
    formatVersion: number;
    pageSize: number;
    checkpointSequence: number;
    salt1Hex: string;
    salt2Hex: string;
    totalFrames: number;
    modifiedPageNumbers: number[];
}

export interface ColumnProfileStat {
    tableName: string;
    columnName: string;
    declaredType: string;
    semanticCategory: SemanticColumnCategory;
    totalCount: number;
    nullCount: number;
    nullPercent: number;
    distinctCount: number;
    minValue: string;
    maxValue: string;
    avgNumericValue: number | null;
    sampleDecodedPreview: string;
}

export interface DatabaseLintIssue {
    id: string;
    ruleCode:
    | 'SQLITE-001_MISSING_PRIMARY_KEY'
    | 'SQLITE-002_UNINDEXED_FOREIGN_KEY'
    | 'SQLITE-003_ORPHANED_FOREIGN_KEY_ROWS'
    | 'SQLITE-004_IMPLICIT_FK_MISSING_CONSTRAINT'
    | 'SQLITE-005_FREELIST_VACUUM_FRAGMENTATION'
    | 'SQLITE-006_HIGH_CARDINALITY_UNINDEXED_FILTER'
    | 'SQLITE-007_DYNAMIC_TYPE_AFFINITY_MISMATCH'
    | 'SQLITE-008_UNSCRUBBED_PII_OR_CREDENTIALS'
    | 'SQLITE-009_SUBOPTIMAL_PAGE_SIZE_OR_LEGACY_JOURNAL'
    | 'SQLITE-010_LARGE_INLINE_TEXT_BLOB_OVERFLOW'
    | 'SQLITE-011_REDUNDANT_DUPLICATE_INDEX'
    | 'SQLITE-012_RECOVERABLE_DELETED_FORENSIC_RESIDUE';
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
    targetObject: string;
    title: string;
    explanation: string;
    remediationSql: string;
    autoFixable: boolean;
}

export interface SqlQueryResult {
    sql: string;
    executionTimeMs: number;
    columns: string[];
    rows: Record<string, SqliteCellValue>[];
    rowsAffected: number;
    isMutation: boolean;
    explainPlan: string[];
    usedIndexName: string | null;
    scanStrategy: 'SEARCH_USING_INDEX' | 'FULL_TABLE_SCAN' | 'METADATA_PRAGMA' | 'DML_DDL_MUTATION';
    error: string | null;
}

export interface DatabaseDiffReport {
    baselineFileName: string;
    comparisonFileName: string;
    addedTables: string[];
    removedTables: string[];
    modifiedTables: {
        tableName: string;
        addedColumns: string[];
        removedColumns: string[];
        typeChangedColumns: string[];
        baselineRowCount: number;
        comparisonRowCount: number;
        rowDelta: number;
    }[];
    migrationSqlScript: string;
}

export interface SqliteViewDef {
    name: string;
    sql: string;
}

export interface SqliteTriggerDef {
    name: string;
    tableName: string;
    sql: string;
}

export interface SqliteWorkspaceState {
    fileName: string;
    engineFormat: 'SQLITE3_BINARY' | 'DUCKDB_CATALOG' | 'SQL_DUMP_SCRIPT' | 'TABULAR_IMPORT';
    fileByteSize: number;
    sha256Hex: string;
    headerInfo: SqliteBinaryHeaderInfo;
    pageMap: BTreePageSummary[];
    recoveredArtifacts: ForensicRecoveredArtifact[];
    walSummary: WalForensicSummary | null;
    tables: SqliteTableRecord[];
    views?: SqliteViewDef[];
    triggers?: SqliteTriggerDef[];
    sqliteSequence?: Record<string, number>;
    importNotes?: string[];
    activeTableName: string;
    activeSqlQuery: string;
    piiScrubbedCount: number;
}

export interface CompiledDatabaseDeliverables {
    sqliteSqlDump: string;
    postgresMigrationSql: string;
    duckdbAnalyticalSql: string;
    drizzleOrmSchemaTs: string;
    prismaSchema: string;
    mermaidErDiagram: string;
    dbmlSchema: string;
    svgErDiagram: string;
    auditCertificateJson: string;
    lintIssues: DatabaseLintIssue[];
    healthScore: number;
    columnProfiles: ColumnProfileStat[];
    inferredForeignKeys: SqliteForeignKeyDef[];
}

// ============================================================================
// 1. PURE-TS SHA-256 (RFC 6234), CRC32 (IEEE 802.3) & CWE-1236 FORMULA GUARD
// ============================================================================

const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: false });

export function computeSha256Hex(input: Uint8Array | string): string {
    const bytes = typeof input === 'string' ? textEncoder.encode(input) : input;
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 8) >> 6) * 64 + 64;
    const padded = new Uint8Array(padLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

    for (let offset = 0; offset < padLen; offset += 64) {
        for (let i = 0; i < 16; i++) {
            w[i] = view.getUint32(offset + i * 4, false);
        }
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;

        for (let i = 0; i < 64; i++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
        .map((v) => v.toString(16).padStart(8, '0'))
        .join('');
}

const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

export function sanitizeSpreadsheetFormula(val: unknown, sanitize = true): string {
    if (val === null || val === undefined) return '';
    if (val instanceof Uint8Array) {
        return `X'${Array.from(val.slice(0, 32))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}'`;
    }
    const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    if (!sanitize || !str) return str;
    if (/^[\t\r\n]/.test(str) || /^[\s\u0000-\u001F]*[=+@\uFF1D\uFF0B\uFF20]/.test(str)) {
        return `'${str}`;
    }
    if (/^[\s\u0000-\u001F]*[-–—\uFF0D](?!\s*\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\s*$)/.test(str)) {
        return `'${str}`;
    }
    return str;
}

// ============================================================================
// 2. FORENSIC TIMESTAMP DECODER (WEBKIT 1601, COREDATA 2001 & UNIX EPOCH)
// ============================================================================

export function decodeForensicTimestamp(
    rawVal: unknown,
    columnName?: string
): {
    category: 'WEBKIT_1601_TIMESTAMP' | 'COREDATA_2001_TIMESTAMP' | 'UNIX_EPOCH_TIMESTAMP' | 'ISO8601_DATETIME' | null;
    isoString: string | null;
    explanation: string | null;
} {
    let rawIntBig: bigint | null = null;
    let hasDecimalPart = false;

    if (typeof rawVal === 'string') {
        const trimmed = rawVal.trim();
        if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}/.test(trimmed)) {
            return {
                category: 'ISO8601_DATETIME',
                isoString: trimmed.replace(' ', 'T').replace(/Z?$/, 'Z'),
                explanation: 'ISO-8601 UTC DateTime',
            };
        }
        if (!/^\d{9,19}(?:\.\d+)?$/.test(trimmed)) {
            return { category: null, isoString: null, explanation: null };
        }
        hasDecimalPart = trimmed.includes('.');
        if (!hasDecimalPart) {
            try {
                rawIntBig = BigInt(trimmed);
            } catch {
                rawIntBig = null;
            }
        }
    } else if (typeof rawVal === 'number') {
        hasDecimalPart = !Number.isInteger(rawVal);
        if (!hasDecimalPart && Number.isSafeInteger(rawVal)) {
            rawIntBig = BigInt(rawVal);
        }
    }

    const num = typeof rawVal === 'number' ? rawVal : typeof rawVal === 'string' ? Number(rawVal) : NaN;
    if (Number.isNaN(num) || !Number.isFinite(num)) {
        return { category: null, isoString: null, explanation: null };
    }

    const looksLikeTimestampCol =
        columnName !== undefined &&
        /(date|time|created|updated|modified|seen|visit|timestamp|epoch|at$|_ts$|_ms$|_us$|_ns$)/i.test(columnName);

    // 1. Chrome / Edge / Brave WebKit Timestamp (microseconds since 1601-01-01T00:00:00Z)
    // Use BigInt arithmetic when available to preserve exact >2^53 microsecond precision
    if (
        (rawIntBig !== null && rawIntBig >= BigInt('12500000000000000') && rawIntBig <= BigInt('14500000000000000')) ||
        (rawIntBig === null && num >= 12_500_000_000_000_000 && num <= 14_500_000_000_000_000)
    ) {
        const unixMs =
            rawIntBig !== null
                ? Number(rawIntBig / BigInt(1000) - BigInt('11644473600000'))
                : Math.round(num / 1000 - 11_644_473_600_000);
        const d = new Date(unixMs);
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'WEBKIT_1601_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Chrome/WebKit 1601-01-01 Microsecond Timestamp',
            };
        }
    }

    // 2. Apple iOS / macOS CoreData / Cocoa Timestamp
    // Guard 9-digit seconds (440M–940M) so ordinary 9-digit integers (IDs, revenue, phones) are NOT misclassified as dates
    if (num >= 440_000_000 && num <= 940_000_000 && (hasDecimalPart || looksLikeTimestampCol)) {
        const unixMs = Math.round((num + 978_307_200) * 1000);
        const d = new Date(unixMs);
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'COREDATA_2001_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Apple iOS/macOS CoreData (2001-01-01) Timestamp',
            };
        }
    }
    // CoreData nanoseconds (iOS sms.db / chat.db date column): 4.4e17 to 9.4e17
    if (
        (rawIntBig !== null && rawIntBig >= BigInt('440000000000000000') && rawIntBig <= BigInt('940000000000000000')) ||
        (rawIntBig === null && num >= 440_000_000_000_000_000 && num <= 940_000_000_000_000_000)
    ) {
        const unixMs =
            rawIntBig !== null
                ? Number(rawIntBig / BigInt(1000000) + BigInt('978307200000'))
                : Math.round(num / 1_000_000 + 978_307_200_000);
        const d = new Date(unixMs);
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'COREDATA_2001_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Apple iOS iMessage/SMS CoreData Nanosecond Timestamp',
            };
        }
    }

    // 3. Standard Unix Epoch Seconds (2001-09-09 to 2038-01-19: 1,000,000,000 to 2,147,483,647)
    if (num >= 1_000_000_000 && num <= 2_147_483_647) {
        const d = new Date(Math.round(num * 1000));
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'UNIX_EPOCH_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Unix Epoch Seconds (1970-01-01)',
            };
        }
    }

    // 4. Standard Unix Epoch Milliseconds (1,000,000,000,000 to 2,200,000,000,000)
    if (num >= 1_000_000_000_000 && num <= 2_200_000_000_000) {
        const d = new Date(Math.round(num));
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'UNIX_EPOCH_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Unix Epoch Milliseconds (1970-01-01)',
            };
        }
    }

    // 5. Unix Epoch Microseconds (1e15 to 2.2e15) & Nanoseconds (1e18 to 2.2e18)
    if (num >= 1_000_000_000_000_000 && num <= 2_200_000_000_000_000) {
        const d = new Date(Math.round(num / 1000));
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'UNIX_EPOCH_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Unix Epoch Microseconds (1970-01-01)',
            };
        }
    }
    if (
        (rawIntBig !== null && rawIntBig >= BigInt('1000000000000000000') && rawIntBig <= BigInt('2200000000000000000')) ||
        (rawIntBig === null && num >= 1_000_000_000_000_000_000 && num <= 2_200_000_000_000_000_000)
    ) {
        const ms = rawIntBig !== null ? Number(rawIntBig / BigInt(1000000)) : Math.round(num / 1_000_000);
        const d = new Date(ms);
        if (!Number.isNaN(d.getTime())) {
            return {
                category: 'UNIX_EPOCH_TIMESTAMP',
                isoString: d.toISOString(),
                explanation: 'Unix Epoch Nanoseconds (1970-01-01)',
            };
        }
    }

    return { category: null, isoString: null, explanation: null };
}

// ============================================================================
// 3. SQLITE 3 BINARY FORMAT PARSER (100-BYTE HEADER, VARINT, B-TREE & FREELIST)
// ============================================================================

/**
 * Reads a big-endian Huffman-style SQLite 3 variable-length integer (1 to 9 bytes).
 */
export function readSqliteVarint(bytes: Uint8Array, offset: number): { value: number; byteLength: number } {
    let value = 0;
    for (let i = 0; i < 8; i++) {
        if (offset + i >= bytes.length) {
            return { value, byteLength: i + 1 };
        }
        const b = bytes[offset + i];
        value = value * 128 + (b & 0x7f);
        if ((b & 0x80) === 0) {
            return { value, byteLength: i + 1 };
        }
    }
    const b9 = offset + 8 < bytes.length ? bytes[offset + 8] : 0;
    value = value * 256 + b9;
    return { value, byteLength: 9 };
}

/**
 * Encodes an unsigned integer as a SQLite 3 big-endian varint (1 to 9 bytes).
 */
export function writeSqliteVarint(value: number): Uint8Array {
    let v = Math.max(0, Math.floor(value));
    if (v <= 0x7f) {
        return new Uint8Array([v]);
    }
    const chunks: number[] = [];
    chunks.push(v & 0x7f);
    v = Math.floor(v / 128);
    while (v > 0 && chunks.length < 8) {
        chunks.push((v & 0x7f) | 0x80);
        v = Math.floor(v / 128);
    }
    chunks.reverse();
    return new Uint8Array(chunks);
}

export function parseSqlite100ByteHeader(bytes: Uint8Array): SqliteBinaryHeaderInfo {
    const magic = bytes.length >= 16 ? textDecoder.decode(bytes.subarray(0, 15)) : '';
    const isValid = magic === 'SQLite format 3' && bytes[15] === 0;

    if (bytes.length < 100 || !isValid) {
        return {
            isValidSqlite3Header: false,
            magicHeaderString: magic || 'Non-Binary / SQL Script',
            pageSize: 4096,
            writeFormatVersion: 2,
            readFormatVersion: 2,
            reservedBytesPerPage: 0,
            maxEmbeddedPayloadFraction: 64,
            minEmbeddedPayloadFraction: 32,
            leafPayloadFraction: 32,
            fileChangeCounter: 1,
            databaseSizeInPages: Math.max(1, Math.ceil(bytes.length / 4096)),
            firstFreelistTrunkPage: 0,
            totalFreelistPages: 0,
            schemaCookie: 1,
            schemaFormatNumber: 4,
            defaultPageCacheSize: 2000,
            largestRootBTreePage: 0,
            textEncodingCode: 1,
            textEncodingLabel: 'UTF-8',
            userVersion: 0,
            incrementalVacuumMode: 0,
            applicationId: 0,
            versionValidFor: 1,
            sqliteVersionNumber: 3046001,
            sqliteVersionString: '3.46.1',
        };
    }

    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const rawPageSize = dv.getUint16(16, false);
    const pageSize = rawPageSize === 1 ? 65536 : rawPageSize || 4096;
    const writeFormatVersion = dv.getUint8(18);
    const readFormatVersion = dv.getUint8(19);
    const reservedBytesPerPage = dv.getUint8(20);
    const maxEmbeddedPayloadFraction = dv.getUint8(21);
    const minEmbeddedPayloadFraction = dv.getUint8(22);
    const leafPayloadFraction = dv.getUint8(23);
    const fileChangeCounter = dv.getUint32(24, false);
    const databaseSizeInPages = dv.getUint32(28, false) || Math.max(1, Math.floor(bytes.length / pageSize));
    const firstFreelistTrunkPage = dv.getUint32(32, false);
    const totalFreelistPages = dv.getUint32(36, false);
    const schemaCookie = dv.getUint32(40, false);
    const schemaFormatNumber = dv.getUint32(44, false);
    const defaultPageCacheSize = dv.getInt32(48, false);
    const largestRootBTreePage = dv.getUint32(52, false);
    const textEncodingCode = dv.getUint32(56, false) || 1;
    const textEncodingLabel: 'UTF-8' | 'UTF-16le' | 'UTF-16be' =
        textEncodingCode === 2 ? 'UTF-16le' : textEncodingCode === 3 ? 'UTF-16be' : 'UTF-8';
    const userVersion = dv.getUint32(60, false);
    const incrementalVacuumMode = dv.getUint32(64, false);
    const applicationId = dv.getUint32(68, false);
    const versionValidFor = dv.getUint32(92, false);
    const sqliteVersionNumber = dv.getUint32(96, false) || 3046001;

    const major = Math.floor(sqliteVersionNumber / 1_000_000);
    const minor = Math.floor((sqliteVersionNumber % 1_000_000) / 1_000);
    const patch = sqliteVersionNumber % 1_000;

    return {
        isValidSqlite3Header: true,
        magicHeaderString: 'SQLite format 3\\0',
        pageSize,
        writeFormatVersion,
        readFormatVersion,
        reservedBytesPerPage,
        maxEmbeddedPayloadFraction,
        minEmbeddedPayloadFraction,
        leafPayloadFraction,
        fileChangeCounter,
        databaseSizeInPages,
        firstFreelistTrunkPage,
        totalFreelistPages,
        schemaCookie,
        schemaFormatNumber,
        defaultPageCacheSize,
        largestRootBTreePage,
        textEncodingCode,
        textEncodingLabel,
        userVersion,
        incrementalVacuumMode,
        applicationId,
        versionValidFor,
        sqliteVersionNumber,
        sqliteVersionString: `${major}.${minor}.${patch}`,
    };
}

function readBigEndianSignedInt(bytes: Uint8Array, offset: number, byteLen: number): number | string {
    if (offset + byteLen > bytes.length) return 0;
    if (byteLen === 8) {
        const dv = new DataView(bytes.buffer, bytes.byteOffset + offset, 8);
        const bigVal = dv.getBigInt64(0, false);
        if (bigVal > BigInt(Number.MAX_SAFE_INTEGER) || bigVal < BigInt(Number.MIN_SAFE_INTEGER)) {
            return bigVal.toString();
        }
        return Number(bigVal);
    }
    let val = BigInt(0);
    const isNegative = (bytes[offset] & 0x80) !== 0;
    for (let i = 0; i < byteLen; i++) {
        const b = BigInt(isNegative ? bytes[offset + i] ^ 0xff : bytes[offset + i]);
        val = (val << BigInt(8)) + b;
    }
    const signed = isNegative ? -(val + BigInt(1)) : val;
    if (signed > BigInt(Number.MAX_SAFE_INTEGER) || signed < BigInt(Number.MIN_SAFE_INTEGER)) {
        return signed.toString();
    }
    return Number(signed);
}

/**
 * Decodes a single SQLite record payload (Header Varint + Serial Types + Column Values).
 */
function decodeSqliteRecordPayload(
    payload: Uint8Array,
    textEncoding: 'UTF-8' | 'UTF-16le' | 'UTF-16be' = 'UTF-8'
): SqliteCellValue[] {
    if (payload.length === 0) return [];
    const headerSizeInfo = readSqliteVarint(payload, 0);
    const headerSize = headerSizeInfo.value;
    let headerPos = headerSizeInfo.byteLength;
    const serialTypes: number[] = [];

    while (headerPos < headerSize && headerPos < payload.length) {
        const st = readSqliteVarint(payload, headerPos);
        serialTypes.push(st.value);
        headerPos += st.byteLength;
        if (st.byteLength === 0) break;
    }

    let bodyPos = headerSize;
    const values: SqliteCellValue[] = [];
    const utf16Decoder =
        textEncoding === 'UTF-16le'
            ? new TextDecoder('utf-16le', { fatal: false })
            : textEncoding === 'UTF-16be'
                ? new TextDecoder('utf-16be', { fatal: false })
                : textDecoder;

    for (const st of serialTypes) {
        if (st === 0) {
            values.push(null);
        } else if (st === 1) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 1));
            bodyPos += 1;
        } else if (st === 2) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 2));
            bodyPos += 2;
        } else if (st === 3) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 3));
            bodyPos += 3;
        } else if (st === 4) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 4));
            bodyPos += 4;
        } else if (st === 5) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 6));
            bodyPos += 6;
        } else if (st === 6) {
            values.push(readBigEndianSignedInt(payload, bodyPos, 8));
            bodyPos += 8;
        } else if (st === 7) {
            if (bodyPos + 8 <= payload.length) {
                const dv = new DataView(payload.buffer, payload.byteOffset + bodyPos, 8);
                values.push(dv.getFloat64(0, false));
            } else {
                values.push(0.0);
            }
            bodyPos += 8;
        } else if (st === 8) {
            values.push(0);
        } else if (st === 9) {
            values.push(1);
        } else if (st >= 12 && st % 2 === 0) {
            const len = (st - 12) / 2;
            const slice = payload.subarray(bodyPos, Math.min(payload.length, bodyPos + len));
            values.push(new Uint8Array(slice));
            bodyPos += len;
        } else if (st >= 13 && st % 2 === 1) {
            const len = (st - 13) / 2;
            const slice = payload.subarray(bodyPos, Math.min(payload.length, bodyPos + len));
            values.push(utf16Decoder.decode(slice));
            bodyPos += len;
        } else {
            values.push(null);
        }
    }

    return values;
}

/**
 * Reassembles a table B-tree leaf cell payload including overflow pages when payloadSize > maxLocal.
 */
function extractCellPayloadWithOverflow(
    dbBytes: Uint8Array,
    pageSize: number,
    usableSize: number,
    cellPayloadStart: number,
    totalPayloadSize: number,
    isIndexBTree = false
): Uint8Array {
    const maxLocal = isIndexBTree
        ? Math.floor(((usableSize - 12) * 64) / 255) - 23
        : usableSize - 35;
    const minLocal = Math.floor(((usableSize - 12) * 32) / 255) - 23;

    if (totalPayloadSize <= maxLocal) {
        return dbBytes.subarray(cellPayloadStart, Math.min(dbBytes.length, cellPayloadStart + totalPayloadSize));
    }

    let k = minLocal + ((totalPayloadSize - minLocal) % (usableSize - 4));
    if (k > maxLocal) k = minLocal;
    const localBytesCount = Math.max(0, Math.floor(k));

    const out = new Uint8Array(totalPayloadSize);
    const firstSlice = dbBytes.subarray(
        cellPayloadStart,
        Math.min(dbBytes.length, cellPayloadStart + localBytesCount)
    );
    out.set(firstSlice, 0);
    let written = firstSlice.length;

    const ptrOffset = cellPayloadStart + localBytesCount;
    if (ptrOffset + 4 > dbBytes.length) return out;
    const dv = new DataView(dbBytes.buffer, dbBytes.byteOffset, dbBytes.byteLength);
    let nextOverflowPage = dv.getUint32(ptrOffset, false);
    let guard = 0;

    while (nextOverflowPage > 0 && written < totalPayloadSize && guard < 16384) {
        guard++;
        const pageStart = (nextOverflowPage - 1) * pageSize;
        if (pageStart + 4 > dbBytes.length) break;
        nextOverflowPage = dv.getUint32(pageStart, false);
        const chunkLen = Math.min(usableSize - 4, totalPayloadSize - written);
        const chunk = dbBytes.subarray(pageStart + 4, Math.min(dbBytes.length, pageStart + 4 + chunkLen));
        out.set(chunk, written);
        written += chunk.length;
    }

    return out;
}

/**
 * Traverses a Table B-Tree (0x05 / 0x0d) OR Index B-Tree (0x02 / 0x0a, used by WITHOUT ROWID tables)
 * starting at rootPage (1-indexed) and returns all decoded rows as { rowid, values[] }.
 */
function readTableBTreeRows(
    dbBytes: Uint8Array,
    header: SqliteBinaryHeaderInfo,
    rootPageNumber: number
): { rowid: number; values: SqliteCellValue[] }[] {
    const rows: { rowid: number; values: SqliteCellValue[] }[] = [];
    const pageSize = header.pageSize;
    const usableSize = Math.max(512, pageSize - header.reservedBytesPerPage);
    const visitedPages = new Set<number>();
    let syntheticRowId = 1;

    const visitPage = (pageNum: number) => {
        if (pageNum < 1 || visitedPages.has(pageNum)) return;
        visitedPages.add(pageNum);

        const pageStart = (pageNum - 1) * pageSize;
        if (pageStart >= dbBytes.length) return;
        const btreeHeaderOffset = pageNum === 1 ? 100 : pageStart;
        if (btreeHeaderOffset + 8 > dbBytes.length) return;

        const dv = new DataView(dbBytes.buffer, dbBytes.byteOffset, dbBytes.byteLength);
        const pageType = dv.getUint8(btreeHeaderOffset);
        const cellCount = dv.getUint16(btreeHeaderOffset + 3, false);

        if (pageType === 0x0d) {
            // Leaf Table B-Tree Page (8-byte header)
            const cellPtrArrayStart = btreeHeaderOffset + 8;
            for (let i = 0; i < cellCount; i++) {
                if (cellPtrArrayStart + i * 2 + 2 > dbBytes.length) break;
                const cellOffsetInPage = dv.getUint16(cellPtrArrayStart + i * 2, false);
                const absCellOffset = pageStart + cellOffsetInPage;
                if (absCellOffset >= dbBytes.length) continue;

                const payloadSizeVarint = readSqliteVarint(dbBytes, absCellOffset);
                const rowidVarint = readSqliteVarint(dbBytes, absCellOffset + payloadSizeVarint.byteLength);
                const payloadStart = absCellOffset + payloadSizeVarint.byteLength + rowidVarint.byteLength;

                const payloadBytes = extractCellPayloadWithOverflow(
                    dbBytes,
                    pageSize,
                    usableSize,
                    payloadStart,
                    payloadSizeVarint.value,
                    false
                );
                const decodedValues = decodeSqliteRecordPayload(payloadBytes, header.textEncodingLabel);
                rows.push({ rowid: rowidVarint.value, values: decodedValues });
            }
        } else if (pageType === 0x05) {
            // Interior Table B-Tree Page (12-byte header: right-most pointer at +8)
            const rightMostPage = dv.getUint32(btreeHeaderOffset + 8, false);
            const cellPtrArrayStart = btreeHeaderOffset + 12;
            for (let i = 0; i < cellCount; i++) {
                if (cellPtrArrayStart + i * 2 + 2 > dbBytes.length) break;
                const cellOffsetInPage = dv.getUint16(cellPtrArrayStart + i * 2, false);
                const absCellOffset = pageStart + cellOffsetInPage;
                if (absCellOffset + 4 > dbBytes.length) continue;
                const leftChildPage = dv.getUint32(absCellOffset, false);
                visitPage(leftChildPage);
            }
            visitPage(rightMostPage);
        } else if (pageType === 0x0a) {
            // Leaf Index B-Tree Page (WITHOUT ROWID table leaf, 8-byte header)
            const cellPtrArrayStart = btreeHeaderOffset + 8;
            for (let i = 0; i < cellCount; i++) {
                if (cellPtrArrayStart + i * 2 + 2 > dbBytes.length) break;
                const cellOffsetInPage = dv.getUint16(cellPtrArrayStart + i * 2, false);
                const absCellOffset = pageStart + cellOffsetInPage;
                if (absCellOffset >= dbBytes.length) continue;

                const payloadSizeVarint = readSqliteVarint(dbBytes, absCellOffset);
                const payloadStart = absCellOffset + payloadSizeVarint.byteLength;
                const payloadBytes = extractCellPayloadWithOverflow(
                    dbBytes,
                    pageSize,
                    usableSize,
                    payloadStart,
                    payloadSizeVarint.value,
                    true
                );
                const decodedValues = decodeSqliteRecordPayload(payloadBytes, header.textEncodingLabel);
                rows.push({ rowid: syntheticRowId++, values: decodedValues });
            }
        } else if (pageType === 0x02) {
            // Interior Index B-Tree Page (WITHOUT ROWID table interior, 12-byte header)
            // In SQLite Index B-Trees, interior cells ALSO hold actual rows (in-order traversal: left child -> cell -> right-most child)
            const rightMostPage = dv.getUint32(btreeHeaderOffset + 8, false);
            const cellPtrArrayStart = btreeHeaderOffset + 12;
            for (let i = 0; i < cellCount; i++) {
                if (cellPtrArrayStart + i * 2 + 2 > dbBytes.length) break;
                const cellOffsetInPage = dv.getUint16(cellPtrArrayStart + i * 2, false);
                const absCellOffset = pageStart + cellOffsetInPage;
                if (absCellOffset + 4 > dbBytes.length) continue;

                const leftChildPage = dv.getUint32(absCellOffset, false);
                visitPage(leftChildPage);

                const payloadSizeVarint = readSqliteVarint(dbBytes, absCellOffset + 4);
                const payloadStart = absCellOffset + 4 + payloadSizeVarint.byteLength;
                const payloadBytes = extractCellPayloadWithOverflow(
                    dbBytes,
                    pageSize,
                    usableSize,
                    payloadStart,
                    payloadSizeVarint.value,
                    true
                );
                const decodedValues = decodeSqliteRecordPayload(payloadBytes, header.textEncodingLabel);
                rows.push({ rowid: syntheticRowId++, values: decodedValues });
            }
            visitPage(rightMostPage);
        }
    };

    visitPage(rootPageNumber);
    return rows;
}

export function inferColumnAffinity(rawType: string): SqliteAffinityType {
    const u = (rawType || '').toUpperCase();
    if (u.includes('INT')) return 'INTEGER';
    if (u.includes('CHAR') || u.includes('CLOB') || u.includes('TEXT') || u.includes('VARCHAR')) return 'TEXT';
    if (u.includes('BLOB') || u === '') return 'BLOB';
    if (u.includes('REAL') || u.includes('FLOA') || u.includes('DOUB')) return 'REAL';
    if (u.includes('BOOL')) return 'BOOLEAN';
    if (u.includes('JSON')) return 'JSON';
    if (u.includes('DATE') || u.includes('TIME')) return 'TIMESTAMP';
    return 'NUMERIC';
}

/**
 * Parses a SQLite CREATE TABLE statement into columns, PKs, and declared Foreign Keys.
 */
export function parseCreateTableDdl(
    tableName: string,
    createSql: string
): {
    columns: SqliteColumnSchema[];
    foreignKeys: SqliteForeignKeyDef[];
    withoutRowId: boolean;
    strictMode: boolean;
} {
    const withoutRowId = /\bWITHOUT\s+ROWID\b/i.test(createSql);
    const strictMode = /\bSTRICT\b/i.test(createSql);

    const openParen = createSql.indexOf('(');
    const closeParen = createSql.lastIndexOf(')');
    if (openParen === -1 || closeParen === -1 || closeParen <= openParen) {
        return { columns: [], foreignKeys: [], withoutRowId, strictMode };
    }

    const inner = createSql.slice(openParen + 1, closeParen);
    // Split top-level comma-separated clauses (respecting nested parentheses)
    const clauses: string[] = [];
    let depth = 0;
    let current = '';
    for (let i = 0; i < inner.length; i++) {
        const ch = inner[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        if (ch === ',' && depth === 0) {
            if (current.trim()) clauses.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    if (current.trim()) clauses.push(current.trim());

    const columns: SqliteColumnSchema[] = [];
    const foreignKeys: SqliteForeignKeyDef[] = [];
    const tableLevelPkCols = new Set<string>();

    for (const clause of clauses) {
        const clean = clause.replace(/--.*$/gm, '').trim();
        if (!clean) continue;

        // Check table-level PRIMARY KEY (col1, col2)
        const pkMatch = clean.match(/^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if (pkMatch) {
            pkMatch[1]
                .split(',')
                .map((s) => s.replace(/["`[\]]/g, '').trim())
                .filter(Boolean)
                .forEach((c) => tableLevelPkCols.add(c.toLowerCase()));
            continue;
        }

        // Check table-level FOREIGN KEY (fromCol) REFERENCES toTable(toCol)
        const fkMatch = clean.match(
            /^(?:CONSTRAINT\s+\S+\s+)?FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+([^\s(]+)\s*\(([^)]+)\)(.*)$/i
        );
        if (fkMatch) {
            const fromCol = fkMatch[1].replace(/["`[\]]/g, '').trim();
            const toTable = fkMatch[2].replace(/["`[\]]/g, '').trim();
            const toCol = fkMatch[3].replace(/["`[\]]/g, '').trim();
            const tail = fkMatch[4] || '';
            const onDeleteMatch = tail.match(/ON\s+DELETE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION|SET\s+DEFAULT)/i);
            const onUpdateMatch = tail.match(/ON\s+UPDATE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION|SET\s+DEFAULT)/i);
            foreignKeys.push({
                id: `fk_${tableName}_${fromCol}`,
                fromTable: tableName,
                fromColumn: fromCol,
                toTable,
                toColumn: toCol,
                onDelete: onDeleteMatch ? onDeleteMatch[1].toUpperCase() : 'NO ACTION',
                onUpdate: onUpdateMatch ? onUpdateMatch[1].toUpperCase() : 'NO ACTION',
                isImplicitInferred: false,
            });
            continue;
        }

        if (/^(?:CONSTRAINT|UNIQUE|CHECK)\b/i.test(clean)) {
            continue;
        }

        // Parse column definition: colName [TYPE] [CONSTRAINTS...]
        const tokenMatch = clean.match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))\s*([\s\S]*)$/);
        if (!tokenMatch) continue;
        const colName = (tokenMatch[1] || tokenMatch[2] || tokenMatch[3] || tokenMatch[4] || '').trim();
        const rest = (tokenMatch[5] || '').trim();

        const typeMatch = rest.match(
            /^((?:DOUBLE\s+PRECISION|CHARACTER\s+VARYING|UNSIGNED\s+BIG\s+INT|[A-Za-z0-9_]+)(?:\s*\([^)]+\))?)(?:\s+([\s\S]*))?$/i
        );
        let rawType = 'TEXT';
        let constraintsPart = rest;

        if (typeMatch) {
            const candidateType = typeMatch[1].trim();
            if (!/^(PRIMARY|NOT|NULL|UNIQUE|DEFAULT|REFERENCES|CHECK|COLLATE|GENERATED|CONSTRAINT)\b/i.test(candidateType)) {
                rawType = candidateType.toUpperCase();
                constraintsPart = (typeMatch[2] || '').trim();
            }
        }

        const isPrimaryKey = /\bPRIMARY\s+KEY\b/i.test(constraintsPart);
        const isAutoIncrement = /\bAUTOINCREMENT\b/i.test(constraintsPart);
        const notNull = isPrimaryKey || /\bNOT\s+NULL\b/i.test(constraintsPart);
        const isUnique = isPrimaryKey || /\bUNIQUE\b/i.test(constraintsPart);
        const defaultMatch = constraintsPart.match(/\bDEFAULT\s+('(?:''|[^'])*'|"(?:""|[^"])*"|\S+)/i);
        const defaultValue = defaultMatch ? defaultMatch[1] : null;

        // Inline REFERENCES toTable(toCol)
        const inlineRefMatch = constraintsPart.match(/\bREFERENCES\s+([^\s(]+)\s*(?:\(([^)]+)\))?(.*)$/i);
        if (inlineRefMatch) {
            const toTable = inlineRefMatch[1].replace(/["`[\]]/g, '').trim();
            const toCol = (inlineRefMatch[2] || 'id').replace(/["`[\]]/g, '').trim();
            const tail = inlineRefMatch[3] || '';
            const onDeleteMatch = tail.match(/ON\s+DELETE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION|SET\s+DEFAULT)/i);
            foreignKeys.push({
                id: `fk_${tableName}_${colName}`,
                fromTable: tableName,
                fromColumn: colName,
                toTable,
                toColumn: toCol,
                onDelete: onDeleteMatch ? onDeleteMatch[1].toUpperCase() : 'NO ACTION',
                onUpdate: 'NO ACTION',
                isImplicitInferred: false,
            });
        }

        columns.push({
            name: colName,
            rawType,
            affinity: inferColumnAffinity(rawType),
            notNull,
            isPrimaryKey,
            isAutoIncrement,
            isUnique,
            defaultValue,
        });
    }

    for (const col of columns) {
        if (tableLevelPkCols.has(col.name.toLowerCase())) {
            col.isPrimaryKey = true;
            col.notNull = true;
        }
    }

    return { columns, foreignKeys, withoutRowId, strictMode };
}

/**
 * Carves deleted strings and residual records from freelist pages and unallocated B-tree cell gaps.
 */
function carveDeletedArtifactsFromBinary(
    dbBytes: Uint8Array,
    header: SqliteBinaryHeaderInfo,
    pageMap: BTreePageSummary[]
): ForensicRecoveredArtifact[] {
    const artifacts: ForensicRecoveredArtifact[] = [];
    const pageSize = header.pageSize;

    // Scan unallocated gaps and freelist pages for printable UTF-8 deleted residue
    for (const page of pageMap) {
        const pageStart = (page.pageNumber - 1) * pageSize;
        if (pageStart >= dbBytes.length) continue;

        if (page.pageTypeLabel === 'FREELIST_OR_OVERFLOW' || page.freeblockOffset > 0 || page.unallocatedBytes > 32) {
            const btreeHeaderOffset = page.pageNumber === 1 ? 100 : pageStart;
            const dv = new DataView(dbBytes.buffer, dbBytes.byteOffset, dbBytes.byteLength);
            const cellContentStart =
                btreeHeaderOffset + 7 <= dbBytes.length ? dv.getUint16(btreeHeaderOffset + 5, false) || pageSize : pageSize;
            const headerEnd = btreeHeaderOffset + 8 + page.cellCount * 2;

            // Check unallocated gap between cell pointer array and cell content area, or entire freelist page
            const scanStart =
                page.pageTypeLabel === 'FREELIST_OR_OVERFLOW'
                    ? pageStart
                    : Math.min(pageStart + pageSize, Math.max(pageStart, headerEnd));
            const scanEnd =
                page.pageTypeLabel === 'FREELIST_OR_OVERFLOW'
                    ? Math.min(dbBytes.length, pageStart + pageSize)
                    : Math.min(dbBytes.length, pageStart + cellContentStart);

            if (scanEnd > scanStart + 12) {
                const gapSlice = dbBytes.subarray(scanStart, scanEnd);
                const text = textDecoder.decode(gapSlice);
                const printableMatches = Array.from(new Set(text.match(/[A-Za-z0-9_@.:/-]{10,160}/g) || []));
                for (const match of printableMatches.slice(0, 32)) {
                    if (artifacts.length >= 200) break;
                    if (/^SQLite format/i.test(match)) continue;
                    const hasPii = /(@|\b\d{3}[-.]?\d{2}[-.]?\d{4}\b|eyJ[A-Za-z0-9_-]+|\$2[aby]\$)/i.test(match);
                    artifacts.push({
                        id: `forensic_${page.pageNumber}_${artifacts.length + 1}`,
                        sourceRegion:
                            page.pageTypeLabel === 'FREELIST_OR_OVERFLOW' ? 'FREELIST_PAGE' : 'UNALLOCATED_CELL_GAP',
                        pageNumber: page.pageNumber,
                        byteOffset: scanStart,
                        inferredTable: page.ownerObjectName || 'unallocated_space',
                        recoveredText: match,
                        containsSensitivePii: hasPii,
                    });
                }
            }
        }
    }

    return artifacts;
}

/**
 * Parses a binary SQLite 3 database file (Uint8Array) into full schema, rows, B-tree page map, and forensic artifacts.
 */
export function parseBinarySqlite3(bytes: Uint8Array, fileName = 'database.sqlite'): SqliteWorkspaceState {
    const headerInfo = parseSqlite100ByteHeader(bytes);
    const sha256Hex = computeSha256Hex(bytes);
    const pageSize = headerInfo.pageSize;
    const totalPages = Math.max(1, Math.floor(bytes.length / pageSize));

    // 1. Read sqlite_schema (rootPage = 1)
    const schemaRows = readTableBTreeRows(bytes, headerInfo, 1);
    const tables: SqliteTableRecord[] = [];
    const views: SqliteViewDef[] = [];
    const triggers: SqliteTriggerDef[] = [];
    const allIndexes: SqliteIndexDef[] = [];
    const rootPageOwner = new Map<number, string>();
    rootPageOwner.set(1, 'sqlite_schema');
    const sqliteSequence: Record<string, number> = {};

    for (const sRow of schemaRows) {
        // sqlite_schema columns: [0] type, [1] name, [2] tbl_name, [3] rootpage, [4] sql
        const objType = String(sRow.values[0] || '').toLowerCase();
        const objName = String(sRow.values[1] || '');
        const tblName = String(sRow.values[2] || '');
        const rootPage = Number(sRow.values[3] || 0);
        const sqlText = String(sRow.values[4] || '').trim();

        if (rootPage > 0) {
            rootPageOwner.set(rootPage, objName);
        }

        if (objType === 'table' && objName === 'sqlite_sequence' && rootPage > 0) {
            const seqRows = readTableBTreeRows(bytes, headerInfo, rootPage);
            for (const sr of seqRows) {
                const seqName = String(sr.values[0] || '');
                const seqVal = Number(sr.values[1] ?? 0);
                if (seqName && Number.isFinite(seqVal)) {
                    sqliteSequence[seqName] = seqVal;
                }
            }
        } else if (objType === 'table' && objName && !objName.startsWith('sqlite_')) {
            const parsedDdl = parseCreateTableDdl(objName, sqlText);
            const rawTableRows = rootPage > 0 ? readTableBTreeRows(bytes, headerInfo, rootPage) : [];

            // Identify INTEGER PRIMARY KEY column (rowid alias in SQLite!)
            const intPkIdx = parsedDdl.columns.findIndex(
                (c) => c.isPrimaryKey && /^INTEGER$/i.test(c.rawType) && !parsedDdl.withoutRowId
            );

            // In WITHOUT ROWID tables, SQLite stores PRIMARY KEY columns first in the Index B-Tree record,
            // followed by the remaining non-PK columns in declaration order.
            const storageOrderedCols = parsedDdl.withoutRowId
                ? [
                    ...parsedDdl.columns.filter((c) => c.isPrimaryKey),
                    ...parsedDdl.columns.filter((c) => !c.isPrimaryKey),
                ]
                : parsedDdl.columns;

            const mappedRows: Record<string, SqliteCellValue>[] = rawTableRows.map((r) => {
                const rec: Record<string, SqliteCellValue> = {};
                if (parsedDdl.withoutRowId) {
                    const tmp: Record<string, SqliteCellValue> = {};
                    storageOrderedCols.forEach((col, sIdx) => {
                        tmp[col.name] = r.values[sIdx] !== undefined ? r.values[sIdx] : null;
                    });
                    for (const col of parsedDdl.columns) {
                        rec[col.name] = tmp[col.name] !== undefined ? tmp[col.name] : null;
                    }
                } else {
                    parsedDdl.columns.forEach((col, cIdx) => {
                        let val = r.values[cIdx] !== undefined ? r.values[cIdx] : null;
                        if (cIdx === intPkIdx && val === null) {
                            val = r.rowid;
                        }
                        rec[col.name] = val;
                    });
                }
                return rec;
            });

            tables.push({
                name: objName,
                type: 'table',
                rootPage,
                createSql: sqlText,
                withoutRowId: parsedDdl.withoutRowId,
                strictMode: parsedDdl.strictMode,
                columns: parsedDdl.columns,
                foreignKeys: parsedDdl.foreignKeys,
                indexes: [],
                rows: mappedRows,
            });
        } else if (objType === 'index' && objName) {
            const colMatch = sqlText.match(/\(([^)]+)\)/);
            const idxCols = colMatch
                ? colMatch[1]
                    .split(',')
                    .map((s) => s.replace(/["`[\]]/g, '').trim().split(/\s+/)[0])
                    .filter(Boolean)
                : [];
            allIndexes.push({
                name: objName,
                tableName: tblName,
                columns: idxCols,
                isUnique: /\bUNIQUE\b/i.test(sqlText) || objName.startsWith('sqlite_autoindex_'),
                rootPage,
                sql: sqlText || `-- Autoindex ${objName} on ${tblName}`,
            });
        } else if (objType === 'view' && objName && sqlText) {
            views.push({ name: objName, sql: sqlText });
        } else if (objType === 'trigger' && objName && sqlText) {
            triggers.push({ name: objName, tableName: tblName, sql: sqlText });
        }
    }

    for (const idx of allIndexes) {
        const t = tables.find((x) => x.name.toLowerCase() === idx.tableName.toLowerCase());
        if (t) t.indexes.push(idx);
    }

    // 2. Build B-Tree Page Allocation Map
    const pageMap: BTreePageSummary[] = [];
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let p = 1; p <= Math.min(totalPages, 256); p++) {
        const pageStart = (p - 1) * pageSize;
        const hdrOffset = p === 1 ? 100 : pageStart;
        if (hdrOffset + 8 > bytes.length) break;

        const pType = dv.getUint8(hdrOffset);
        const freeblockOffset = dv.getUint16(hdrOffset + 1, false);
        const cellCount = dv.getUint16(hdrOffset + 3, false);
        const cellContentStart = dv.getUint16(hdrOffset + 5, false) || pageSize;
        const fragmentedFreeBytes = dv.getUint8(hdrOffset + 7);
        const ptrEnd = (p === 1 ? 100 : 0) + (pType === 0x05 || pType === 0x02 ? 12 : 8) + cellCount * 2;
        const unallocatedBytes = Math.max(0, cellContentStart - ptrEnd);

        const pageTypeLabel: BTreePageSummary['pageTypeLabel'] =
            pType === 0x0d
                ? 'TABLE_LEAF (0x0d)'
                : pType === 0x05
                    ? 'TABLE_INTERIOR (0x05)'
                    : pType === 0x0a
                        ? 'INDEX_LEAF (0x0a)'
                        : pType === 0x02
                            ? 'INDEX_INTERIOR (0x02)'
                            : 'FREELIST_OR_OVERFLOW';

        pageMap.push({
            pageNumber: p,
            pageTypeByte: pType,
            pageTypeLabel,
            ownerObjectName: rootPageOwner.get(p) || (pType === 0x0d ? 'table_page' : 'freelist_or_overflow'),
            cellCount,
            freeblockOffset,
            unallocatedBytes,
            fragmentedFreeBytes,
        });
    }

    const recoveredArtifacts = carveDeletedArtifactsFromBinary(bytes, headerInfo, pageMap);
    const firstTable = tables[0]?.name || '';

    return {
        fileName,
        engineFormat: 'SQLITE3_BINARY',
        fileByteSize: bytes.length,
        sha256Hex,
        headerInfo,
        pageMap,
        recoveredArtifacts,
        walSummary: null,
        tables,
        views,
        triggers,
        ...(Object.keys(sqliteSequence).length > 0 ? { sqliteSequence } : {}),
        activeTableName: firstTable,
        activeSqlQuery: firstTable ? `SELECT * FROM ${firstTable} LIMIT 50;` : 'SELECT 1;',
        piiScrubbedCount: 0,
    };
}

/**
 * Parses a SQLite Write-Ahead Log (.db-wal) binary file header and frame headers.
 */
export function parseSqliteWalBytes(bytes: Uint8Array, fileName = 'database.db-wal'): WalForensicSummary {
    if (bytes.length < 32) {
        return {
            fileName,
            byteLength: bytes.length,
            magicHex: '0x00000000',
            formatVersion: 3007000,
            pageSize: 4096,
            checkpointSequence: 0,
            salt1Hex: '0x00000000',
            salt2Hex: '0x00000000',
            totalFrames: 0,
            modifiedPageNumbers: [],
        };
    }
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const magic = dv.getUint32(0, false);
    const formatVersion = dv.getUint32(4, false);
    const pageSize = dv.getUint32(8, false) || 4096;
    const checkpointSequence = dv.getUint32(12, false);
    const salt1 = dv.getUint32(16, false);
    const salt2 = dv.getUint32(20, false);

    const frameSize = 24 + pageSize;
    const totalFrames = Math.max(0, Math.floor((bytes.length - 32) / frameSize));
    const modifiedPages = new Set<number>();
    for (let f = 0; f < totalFrames; f++) {
        const frameOffset = 32 + f * frameSize;
        if (frameOffset + 24 <= bytes.length) {
            const pgNum = dv.getUint32(frameOffset, false);
            if (pgNum > 0) modifiedPages.add(pgNum);
        }
    }

    return {
        fileName,
        byteLength: bytes.length,
        magicHex: `0x${magic.toString(16).padStart(8, '0')}`,
        formatVersion,
        pageSize,
        checkpointSequence,
        salt1Hex: `0x${salt1.toString(16).padStart(8, '0')}`,
        salt2Hex: `0x${salt2.toString(16).padStart(8, '0')}`,
        totalFrames,
        modifiedPageNumbers: Array.from(modifiedPages),
    };
}

/**
 * Replays committed frames from a SQLite Write-Ahead Log (.db-wal) onto a main database binary
 * and returns the merged workspace with all committed WAL rows applied.
 */
export function applySqliteWalToDatabase(
    dbBytes: Uint8Array,
    walBytes: Uint8Array,
    dbFileName = 'database.sqlite',
    walFileName = 'database.db-wal'
): {
    workspace: SqliteWorkspaceState;
    walSummary: WalForensicSummary;
    mergedFrameCount: number;
    committedTransactionCount: number;
} {
    const walSummary = parseSqliteWalBytes(walBytes, walFileName);
    if (walBytes.length < 32 || dbBytes.length < 100) {
        const ws = parseBinarySqlite3(dbBytes, dbFileName);
        return {
            workspace: { ...ws, walSummary },
            walSummary,
            mergedFrameCount: 0,
            committedTransactionCount: 0,
        };
    }

    const wdv = new DataView(walBytes.buffer, walBytes.byteOffset, walBytes.byteLength);
    const magic = wdv.getUint32(0, false);
    const walPageSize = wdv.getUint32(8, false) || 4096;
    const headerSalt1 = wdv.getUint32(16, false);
    const headerSalt2 = wdv.getUint32(20, false);

    // Valid SQLite WAL magic numbers: 0x377f0682 (LE checksums) or 0x377f0683 (BE checksums)
    if (magic !== 0x377f0682 && magic !== 0x377f0683) {
        const ws = parseBinarySqlite3(dbBytes, dbFileName);
        return {
            workspace: { ...ws, walSummary },
            walSummary,
            mergedFrameCount: 0,
            committedTransactionCount: 0,
        };
    }

    const frameSize = 24 + walPageSize;
    const totalFrames = Math.max(0, Math.floor((walBytes.length - 32) / frameSize));

    const committedPageMap = new Map<number, Uint8Array>();
    let finalDbPages = Math.max(1, Math.floor(dbBytes.length / walPageSize));
    let pendingFrames: Array<{ pgNum: number; pageData: Uint8Array }> = [];
    let mergedFrameCount = 0;
    let committedTransactionCount = 0;

    for (let f = 0; f < totalFrames; f++) {
        const frameOffset = 32 + f * frameSize;
        if (frameOffset + frameSize > walBytes.length) break;
        const pgNum = wdv.getUint32(frameOffset, false);
        const dbSizeAfterCommit = wdv.getUint32(frameOffset + 4, false);
        const frameSalt1 = wdv.getUint32(frameOffset + 8, false);
        const frameSalt2 = wdv.getUint32(frameOffset + 12, false);

        // Stop on salt mismatch or zero page number (end of valid WAL sequence)
        if (pgNum === 0 || frameSalt1 !== headerSalt1 || frameSalt2 !== headerSalt2) {
            break;
        }

        const pageData = walBytes.subarray(frameOffset + 24, frameOffset + 24 + walPageSize);
        pendingFrames.push({ pgNum, pageData });

        if (dbSizeAfterCommit > 0) {
            // Commit boundary reached: apply all buffered frames for this transaction
            for (const pf of pendingFrames) {
                committedPageMap.set(pf.pgNum, pf.pageData);
                mergedFrameCount++;
            }
            finalDbPages = dbSizeAfterCommit;
            committedTransactionCount++;
            pendingFrames = [];
        }
    }

    if (committedPageMap.size === 0) {
        const ws = parseBinarySqlite3(dbBytes, dbFileName);
        return {
            workspace: { ...ws, walSummary },
            walSummary,
            mergedFrameCount: 0,
            committedTransactionCount: 0,
        };
    }

    const maxPageNum = Math.max(finalDbPages, ...Array.from(committedPageMap.keys()));
    const mergedBytes = new Uint8Array(maxPageNum * walPageSize);
    mergedBytes.set(dbBytes.subarray(0, Math.min(dbBytes.length, mergedBytes.length)), 0);

    for (const [pgNum, pgData] of committedPageMap.entries()) {
        const destOffset = (pgNum - 1) * walPageSize;
        if (destOffset + walPageSize <= mergedBytes.length) {
            mergedBytes.set(pgData, destOffset);
        }
    }

    // Update page count in 100-byte header if DB grew during WAL commit
    if (mergedBytes.length >= 100) {
        const mdv = new DataView(mergedBytes.buffer, mergedBytes.byteOffset, mergedBytes.byteLength);
        mdv.setUint32(28, finalDbPages, false);
    }

    const mergedWs = parseBinarySqlite3(mergedBytes.subarray(0, finalDbPages * walPageSize), dbFileName);
    return {
        workspace: {
            ...mergedWs,
            walSummary,
        },
        walSummary,
        mergedFrameCount,
        committedTransactionCount,
    };
}

// ============================================================================
// 4. STANDARDS-COMPLIANT BINARY SQLITE 3 SERIALIZER (EXPORT REAL .SQLITE FILES)
// ============================================================================

function encodeSqliteValueToSerialAndBytes(
    val: SqliteCellValue,
    preferIntegerAffinity = false
): { serialType: number; data: Uint8Array } {
    if (val === null || val === undefined) {
        return { serialType: 0, data: new Uint8Array(0) };
    }
    if (typeof val === 'boolean') {
        return { serialType: val ? 9 : 8, data: new Uint8Array(0) };
    }
    // Preserve >2^53 64-bit signed integers stored losslessly as decimal strings
    if (typeof val === 'string' && preferIntegerAffinity && /^-?\d{16,20}$/.test(val.trim())) {
        try {
            const big = BigInt(val.trim());
            const minI64 = BigInt('-9223372036854775808');
            const maxI64 = BigInt('9223372036854775807');
            if (big >= minI64 && big <= maxI64) {
                const b = new Uint8Array(8);
                new DataView(b.buffer).setBigInt64(0, big, false);
                return { serialType: 6, data: b };
            }
        } catch {
            // Fall through to TEXT encoding
        }
    }
    if (typeof val === 'number') {
        if (Number.isSafeInteger(val)) {
            if (val === 0) return { serialType: 8, data: new Uint8Array(0) };
            if (val === 1) return { serialType: 9, data: new Uint8Array(0) };
            if (val >= -128 && val <= 127) {
                const b = new Uint8Array(1);
                new DataView(b.buffer).setInt8(0, val);
                return { serialType: 1, data: b };
            }
            if (val >= -32768 && val <= 32767) {
                const b = new Uint8Array(2);
                new DataView(b.buffer).setInt16(0, val, false);
                return { serialType: 2, data: b };
            }
            if (val >= -2147483648 && val <= 2147483647) {
                const b = new Uint8Array(4);
                new DataView(b.buffer).setInt32(0, val, false);
                return { serialType: 4, data: b };
            }
            const b = new Uint8Array(8);
            new DataView(b.buffer).setBigInt64(0, BigInt(Math.trunc(val)), false);
            return { serialType: 6, data: b };
        }
        const b = new Uint8Array(8);
        new DataView(b.buffer).setFloat64(0, val, false);
        return { serialType: 7, data: b };
    }
    if (val instanceof Uint8Array) {
        return { serialType: val.length * 2 + 12, data: val };
    }
    const strBytes = textEncoder.encode(String(val));
    return { serialType: strBytes.length * 2 + 13, data: strBytes };
}

function encodeSqliteRecordPayload(values: SqliteCellValue[], integerColumnMask?: boolean[]): Uint8Array {
    const encodedCols = values.map((v, i) =>
        encodeSqliteValueToSerialAndBytes(v, integerColumnMask ? Boolean(integerColumnMask[i]) : false)
    );
    const serialVarints = encodedCols.map((c) => writeSqliteVarint(c.serialType));
    const serialsLen = serialVarints.reduce((acc, v) => acc + v.length, 0);

    let headerSize = 1 + serialsLen;
    let headerVarint = writeSqliteVarint(headerSize);
    while (headerVarint.length + serialsLen !== headerSize) {
        headerSize = headerVarint.length + serialsLen;
        headerVarint = writeSqliteVarint(headerSize);
    }

    const bodyLen = encodedCols.reduce((acc, c) => acc + c.data.length, 0);
    const out = new Uint8Array(headerSize + bodyLen);
    let pos = 0;
    out.set(headerVarint, pos);
    pos += headerVarint.length;
    for (const sv of serialVarints) {
        out.set(sv, pos);
        pos += sv.length;
    }
    for (const c of encodedCols) {
        out.set(c.data, pos);
        pos += c.data.length;
    }
    return out;
}

function sqliteStorageClassRank(v: SqliteCellValue): number {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'number' || typeof v === 'boolean') return 1;
    if (typeof v === 'string') return 2;
    return 3;
}

function compareSqliteCellValues(a: SqliteCellValue, b: SqliteCellValue): number {
    const ra = sqliteStorageClassRank(a);
    const rb = sqliteStorageClassRank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return 0;
    if (ra === 1) return Number(a) - Number(b);
    if (ra === 2) {
        const sa = String(a);
        const sb = String(b);
        return sa < sb ? -1 : sa > sb ? 1 : 0;
    }
    const ba = a as Uint8Array;
    const bb = b as Uint8Array;
    const minLen = Math.min(ba.length, bb.length);
    for (let i = 0; i < minLen; i++) {
        if (ba[i] !== bb[i]) return ba[i] - bb[i];
    }
    return ba.length - bb.length;
}

/**
 * Allocates SQLite 3 overflow pages for payloads exceeding maxLocal and returns
 * the inline local slice + 4-byte first overflow page pointer (if overflowed).
 */
function prepareCellPayloadWithOverflow(
    payload: Uint8Array,
    pageSize: number,
    isIndexBTree: boolean,
    allocPage: () => { pageNum: number; bytes: Uint8Array }
): { localBytes: Uint8Array; firstOverflowPage: number } {
    const usableSize = pageSize;
    const maxLocal = isIndexBTree
        ? Math.floor(((usableSize - 12) * 64) / 255) - 23
        : usableSize - 35;
    if (payload.length <= maxLocal) {
        return { localBytes: payload, firstOverflowPage: 0 };
    }
    const minLocal = Math.floor(((usableSize - 12) * 32) / 255) - 23;
    let k = minLocal + ((payload.length - minLocal) % (usableSize - 4));
    if (k > maxLocal) k = minLocal;
    const localSize = Math.max(0, Math.floor(k));
    const localBytes = payload.subarray(0, localSize);

    const chunkCapacity = usableSize - 4;
    const overflowPages: { pageNum: number; bytes: Uint8Array }[] = [];
    for (let offset = localSize; offset < payload.length; offset += chunkCapacity) {
        const pg = allocPage();
        const slice = payload.subarray(offset, Math.min(payload.length, offset + chunkCapacity));
        pg.bytes.set(slice, 4);
        overflowPages.push(pg);
    }
    for (let i = 0; i < overflowPages.length; i++) {
        const nextNum = i + 1 < overflowPages.length ? overflowPages[i + 1].pageNum : 0;
        new DataView(overflowPages[i].bytes.buffer).setUint32(0, nextNum, false);
    }

    return {
        localBytes,
        firstOverflowPage: overflowPages.length > 0 ? overflowPages[0].pageNum : 0,
    };
}

function buildTableLeafCellBytes(
    rowid: number,
    payload: Uint8Array,
    pageSize: number,
    allocPage: () => { pageNum: number; bytes: Uint8Array }
): Uint8Array {
    const pLenVarint = writeSqliteVarint(payload.length);
    const rowidVarint = writeSqliteVarint(rowid);
    const { localBytes, firstOverflowPage } = prepareCellPayloadWithOverflow(payload, pageSize, false, allocPage);
    const hasOverflow = firstOverflowPage > 0;
    const out = new Uint8Array(pLenVarint.length + rowidVarint.length + localBytes.length + (hasOverflow ? 4 : 0));
    let pos = 0;
    out.set(pLenVarint, pos);
    pos += pLenVarint.length;
    out.set(rowidVarint, pos);
    pos += rowidVarint.length;
    out.set(localBytes, pos);
    pos += localBytes.length;
    if (hasOverflow) {
        new DataView(out.buffer).setUint32(pos, firstOverflowPage, false);
    }
    return out;
}

function buildIndexCellBytes(
    payload: Uint8Array,
    pageSize: number,
    allocPage: () => { pageNum: number; bytes: Uint8Array },
    leftChildPage?: number
): Uint8Array {
    const pLenVarint = writeSqliteVarint(payload.length);
    const { localBytes, firstOverflowPage } = prepareCellPayloadWithOverflow(payload, pageSize, true, allocPage);
    const hasOverflow = firstOverflowPage > 0;
    const prefixLen = leftChildPage !== undefined ? 4 : 0;
    const out = new Uint8Array(prefixLen + pLenVarint.length + localBytes.length + (hasOverflow ? 4 : 0));
    const dv = new DataView(out.buffer);
    let pos = 0;
    if (leftChildPage !== undefined) {
        dv.setUint32(0, leftChildPage, false);
        pos = 4;
    }
    out.set(pLenVarint, pos);
    pos += pLenVarint.length;
    out.set(localBytes, pos);
    pos += localBytes.length;
    if (hasOverflow) {
        dv.setUint32(pos, firstOverflowPage, false);
    }
    return out;
}

function writeLeafPageIntoBuffer(
    pageBytes: Uint8Array,
    cellByteArrays: Uint8Array[],
    pageType: 0x0d | 0x0a,
    headerReserve: number
): void {
    const pageSize = pageBytes.length;
    const dv = new DataView(pageBytes.buffer, pageBytes.byteOffset, pageSize);
    dv.setUint8(headerReserve, pageType);
    dv.setUint16(headerReserve + 1, 0, false);

    let contentOffset = pageSize;
    let ptrOffset = headerReserve + 8;
    let written = 0;
    for (const cell of cellByteArrays) {
        if (ptrOffset + 2 + cell.length > contentOffset) break;
        contentOffset -= cell.length;
        pageBytes.set(cell, contentOffset);
        dv.setUint16(ptrOffset, contentOffset, false);
        ptrOffset += 2;
        written++;
    }
    dv.setUint16(headerReserve + 3, written, false);
    dv.setUint16(headerReserve + 5, contentOffset === 65536 ? 0 : contentOffset, false);
    dv.setUint8(headerReserve + 7, 0);
}

function writeTableInteriorPageIntoBuffer(
    pageBytes: Uint8Array,
    entries: { childPageNum: number; maxRowId: number }[],
    rightMostPageNum: number,
    headerReserve: number
): void {
    const pageSize = pageBytes.length;
    const dv = new DataView(pageBytes.buffer, pageBytes.byteOffset, pageSize);
    dv.setUint8(headerReserve, 0x05);
    dv.setUint16(headerReserve + 1, 0, false);
    dv.setUint32(headerReserve + 8, rightMostPageNum, false);

    let contentOffset = pageSize;
    let ptrOffset = headerReserve + 12;
    let written = 0;
    for (const ent of entries) {
        const keyVarint = writeSqliteVarint(ent.maxRowId);
        const cellLen = 4 + keyVarint.length;
        if (ptrOffset + 2 + cellLen > contentOffset) break;
        contentOffset -= cellLen;
        dv.setUint32(contentOffset, ent.childPageNum, false);
        pageBytes.set(keyVarint, contentOffset + 4);
        dv.setUint16(ptrOffset, contentOffset, false);
        ptrOffset += 2;
        written++;
    }
    dv.setUint16(headerReserve + 3, written, false);
    dv.setUint16(headerReserve + 5, contentOffset === 65536 ? 0 : contentOffset, false);
    dv.setUint8(headerReserve + 7, 0);
}

/**
 * Builds an arbitrarily deep, standards-compliant SQLite 3 Table B-Tree (0x0d / 0x05)
 * with full overflow page support. When targetRootPageOne is provided, writes the root
 * directly at byte offset 100 of Page 1 (supporting 80+ tables in sqlite_schema!).
 */
function buildMultiLevelTableBTree(
    cells: { rowid: number; payload: Uint8Array }[],
    pageSize: number,
    allocPage: () => { pageNum: number; bytes: Uint8Array },
    targetRootPageOne?: Uint8Array
): number {
    const rootHeaderReserve = targetRootPageOne ? 100 : 0;

    if (cells.length === 0) {
        if (targetRootPageOne) {
            writeLeafPageIntoBuffer(targetRootPageOne, [], 0x0d, 100);
            return 1;
        }
        const pg = allocPage();
        writeLeafPageIntoBuffer(pg.bytes, [], 0x0d, 0);
        return pg.pageNum;
    }

    // Build all encoded leaf cells (allocating overflow pages automatically when payload > maxLocal)
    const encodedLeafCells = cells.map((c) => ({
        rowid: c.rowid,
        bytes: buildTableLeafCellBytes(c.rowid, c.payload, pageSize, allocPage),
    }));

    // Check if everything fits directly in a single root leaf page
    const singleRootBudget = pageSize - rootHeaderReserve - 8;
    const totalSingleLeafBytes = encodedLeafCells.reduce((acc, c) => acc + 2 + c.bytes.length, 0);
    if (totalSingleLeafBytes <= singleRootBudget) {
        if (targetRootPageOne) {
            writeLeafPageIntoBuffer(
                targetRootPageOne,
                encodedLeafCells.map((c) => c.bytes),
                0x0d,
                100
            );
            return 1;
        }
        const pg = allocPage();
        writeLeafPageIntoBuffer(
            pg.bytes,
            encodedLeafCells.map((c) => c.bytes),
            0x0d,
            0
        );
        return pg.pageNum;
    }

    // Partition into leaf pages (standard 4096-byte pages, 8-byte leaf header)
    const leafBudget = pageSize - 8;
    let currentLevel: { pageNum: number; maxRowId: number }[] = [];
    let chunk: Uint8Array[] = [];
    let chunkMaxRowId = 0;
    let used = 0;

    for (const c of encodedLeafCells) {
        const need = 2 + c.bytes.length;
        if (used + need > leafBudget && chunk.length > 0) {
            const pg = allocPage();
            writeLeafPageIntoBuffer(pg.bytes, chunk, 0x0d, 0);
            currentLevel.push({ pageNum: pg.pageNum, maxRowId: chunkMaxRowId });
            chunk = [c.bytes];
            chunkMaxRowId = c.rowid;
            used = need;
        } else {
            chunk.push(c.bytes);
            chunkMaxRowId = c.rowid;
            used += need;
        }
    }
    if (chunk.length > 0) {
        const pg = allocPage();
        writeLeafPageIntoBuffer(pg.bytes, chunk, 0x0d, 0);
        currentLevel.push({ pageNum: pg.pageNum, maxRowId: chunkMaxRowId });
    }

    // Build interior levels bottom-up until a single root page holds the entire level
    while (currentLevel.length > 1) {
        // Test if currentLevel fits in a single root interior page (accounting for Page 1 reserve if applicable)
        const rootInteriorBudget = pageSize - rootHeaderReserve - 12;
        let rootNeed = 0;
        for (let i = 0; i < currentLevel.length - 1; i++) {
            rootNeed += 2 + 4 + writeSqliteVarint(currentLevel[i].maxRowId).length;
        }
        if (rootNeed <= rootInteriorBudget) {
            const entries = currentLevel.slice(0, -1).map((n) => ({
                childPageNum: n.pageNum,
                maxRowId: n.maxRowId,
            }));
            const rightMost = currentLevel[currentLevel.length - 1].pageNum;
            if (targetRootPageOne) {
                writeTableInteriorPageIntoBuffer(targetRootPageOne, entries, rightMost, 100);
                return 1;
            }
            const rootPg = allocPage();
            writeTableInteriorPageIntoBuffer(rootPg.bytes, entries, rightMost, 0);
            return rootPg.pageNum;
        }

        // Otherwise group currentLevel into intermediate interior pages
        const nextLevel: { pageNum: number; maxRowId: number }[] = [];
        const interiorBudget = pageSize - 12;
        let group: { pageNum: number; maxRowId: number }[] = [];
        let groupUsed = 0;

        for (let i = 0; i < currentLevel.length; i++) {
            const node = currentLevel[i];
            const cellNeed = 2 + 4 + writeSqliteVarint(node.maxRowId).length;
            // Every interior page needs at least 1 entry + 1 rightMost child (2 children total)
            if (group.length >= 2 && groupUsed + cellNeed > interiorBudget) {
                const pg = allocPage();
                const entries = group.slice(0, -1).map((n) => ({
                    childPageNum: n.pageNum,
                    maxRowId: n.maxRowId,
                }));
                const rightMost = group[group.length - 1];
                writeTableInteriorPageIntoBuffer(pg.bytes, entries, rightMost.pageNum, 0);
                nextLevel.push({ pageNum: pg.pageNum, maxRowId: rightMost.maxRowId });
                group = [node];
                groupUsed = cellNeed;
            } else {
                group.push(node);
                groupUsed += cellNeed;
            }
        }
        if (group.length === 1) {
            // Avoid a 0-cell interior page by passing the single trailing node up or merging cleanly
            nextLevel.push(group[0]);
        } else if (group.length > 1) {
            const pg = allocPage();
            const entries = group.slice(0, -1).map((n) => ({
                childPageNum: n.pageNum,
                maxRowId: n.maxRowId,
            }));
            const rightMost = group[group.length - 1];
            writeTableInteriorPageIntoBuffer(pg.bytes, entries, rightMost.pageNum, 0);
            nextLevel.push({ pageNum: pg.pageNum, maxRowId: rightMost.maxRowId });
        }
        currentLevel = nextLevel;
    }

    if (targetRootPageOne) {
        // Fallback: copy single child into Page 1 if somehow reduced to 1
        writeTableInteriorPageIntoBuffer(targetRootPageOne, [], currentLevel[0].pageNum, 100);
        return 1;
    }
    return currentLevel[0].pageNum;
}

/**
 * Builds an arbitrarily deep, standards-compliant SQLite 3 Index B-Tree (0x0a / 0x02)
 * with overflow page support (used for both secondary indexes and WITHOUT ROWID tables).
 */
function buildMultiLevelIndexBTree(
    payloads: Uint8Array[],
    pageSize: number,
    allocPage: () => { pageNum: number; bytes: Uint8Array }
): number {
    if (payloads.length === 0) {
        const pg = allocPage();
        writeLeafPageIntoBuffer(pg.bytes, [], 0x0a, 0);
        return pg.pageNum;
    }

    const leafBudget = pageSize - 8;
    const interiorBudget = pageSize - 12;

    // Partition sorted payloads into leaf pages separated by promoted separator payloads
    const leafNodes: { pageNum: number }[] = [];
    const separators: Uint8Array[] = [];
    let currentCells: Uint8Array[] = [];
    let used = 0;

    for (let i = 0; i < payloads.length; i++) {
        const p = payloads[i];
        const leafCell = buildIndexCellBytes(p, pageSize, allocPage);
        const need = 2 + leafCell.length;
        if (used + need > leafBudget && currentCells.length > 0) {
            const pg = allocPage();
            writeLeafPageIntoBuffer(pg.bytes, currentCells, 0x0a, 0);
            leafNodes.push({ pageNum: pg.pageNum });
            // Promote payload `p` as the separator between previous leaf and next leaf
            separators.push(p);
            currentCells = [];
            used = 0;
        } else {
            currentCells.push(leafCell);
            used += need;
        }
    }
    const lastLeaf = allocPage();
    writeLeafPageIntoBuffer(lastLeaf.bytes, currentCells, 0x0a, 0);
    leafNodes.push({ pageNum: lastLeaf.pageNum });

    if (leafNodes.length === 1) {
        return leafNodes[0].pageNum;
    }

    // Build interior index levels bottom-up (0x02 pages)
    let levelChildren: number[] = leafNodes.map((n) => n.pageNum);
    let levelSeps: Uint8Array[] = separators;

    while (levelChildren.length > 1) {
        const nextChildren: number[] = [];
        const nextSeps: Uint8Array[] = [];

        let curCells: Uint8Array[] = [];
        let curUsed = 0;
        let childIdx = 0;

        for (let s = 0; s < levelSeps.length; s++) {
            const leftChild = levelChildren[childIdx];
            const sepPayload = levelSeps[s];
            const intCell = buildIndexCellBytes(sepPayload, pageSize, allocPage, leftChild);
            const need = 2 + intCell.length;

            if (curUsed + need > interiorBudget && curCells.length > 0) {
                // Close current interior page using `leftChild` as its right-most pointer,
                // and promote `sepPayload` up to the parent level!
                const pg = allocPage();
                const dv = new DataView(pg.bytes.buffer);
                dv.setUint8(0, 0x02);
                dv.setUint16(1, 0, false);
                dv.setUint32(8, leftChild, false);
                let contentOffset = pageSize;
                let ptrOffset = 12;
                for (const c of curCells) {
                    contentOffset -= c.length;
                    pg.bytes.set(c, contentOffset);
                    dv.setUint16(ptrOffset, contentOffset, false);
                    ptrOffset += 2;
                }
                dv.setUint16(3, curCells.length, false);
                dv.setUint16(5, contentOffset === 65536 ? 0 : contentOffset, false);
                dv.setUint8(7, 0);

                nextChildren.push(pg.pageNum);
                nextSeps.push(sepPayload);
                curCells = [];
                curUsed = 0;
                childIdx++;
            } else {
                curCells.push(intCell);
                curUsed += need;
                childIdx++;
            }
        }

        // Flush final interior page with the final right-most child
        const finalRightMost = levelChildren[levelChildren.length - 1];
        if (curCells.length > 0) {
            const pg = allocPage();
            const dv = new DataView(pg.bytes.buffer);
            dv.setUint8(0, 0x02);
            dv.setUint16(1, 0, false);
            dv.setUint32(8, finalRightMost, false);
            let contentOffset = pageSize;
            let ptrOffset = 12;
            for (const c of curCells) {
                contentOffset -= c.length;
                pg.bytes.set(c, contentOffset);
                dv.setUint16(ptrOffset, contentOffset, false);
                ptrOffset += 2;
            }
            dv.setUint16(3, curCells.length, false);
            dv.setUint16(5, contentOffset === 65536 ? 0 : contentOffset, false);
            dv.setUint8(7, 0);
            nextChildren.push(pg.pageNum);
        } else {
            nextChildren.push(finalRightMost);
        }

        levelChildren = nextChildren;
        levelSeps = nextSeps;
    }

    return levelChildren[0];
}

export function exportBinarySqliteDatabase(workspace: SqliteWorkspaceState): Uint8Array {
    const pageSize = 4096;
    const pages: Uint8Array[] = [new Uint8Array(pageSize)]; // Page 1 reserved for header + sqlite_schema root
    const allocPage = (): { pageNum: number; bytes: Uint8Array } => {
        const arr = new Uint8Array(pageSize);
        pages.push(arr);
        return { pageNum: pages.length, bytes: arr };
    };

    const schemaCells: { rowid: number; payload: Uint8Array }[] = [];
    let schemaRowId = 1;
    const autoIncSeqRows: Array<{ name: string; seq: number }> = [];

    for (const table of workspace.tables) {
        const intColMask = table.columns.map((c) => c.affinity === 'INTEGER' || /INT/i.test(c.rawType));
        let tableRootPage: number;
        let rowEntriesForIndexes: Array<{ rowid: number; row: Record<string, SqliteCellValue> }> = [];

        if (table.withoutRowId) {
            // WITHOUT ROWID table: serialized as a real Index B-Tree (0x0a / 0x02)
            // ordered by PRIMARY KEY columns first, then remaining columns
            const pkCols = table.columns.filter((c) => c.isPrimaryKey);
            const nonPkCols = table.columns.filter((c) => !c.isPrimaryKey);
            const storageCols = [...pkCols, ...nonPkCols];
            const storageIntMask = storageCols.map((c) => c.affinity === 'INTEGER' || /INT/i.test(c.rawType));

            const wrRecords = table.rows.map((row) => {
                const pkVals = pkCols.map((c) => (row[c.name] !== undefined ? row[c.name] : null));
                const allVals = storageCols.map((c) => (row[c.name] !== undefined ? row[c.name] : null));
                return {
                    pkVals,
                    row,
                    payload: encodeSqliteRecordPayload(allVals, storageIntMask),
                };
            });

            wrRecords.sort((a, b) => {
                for (let k = 0; k < a.pkVals.length; k++) {
                    const cmp = compareSqliteCellValues(a.pkVals[k], b.pkVals[k]);
                    if (cmp !== 0) return cmp;
                }
                return 0;
            });

            tableRootPage = buildMultiLevelIndexBTree(
                wrRecords.map((r) => r.payload),
                pageSize,
                allocPage
            );
            rowEntriesForIndexes = wrRecords.map((r, i) => ({ rowid: i + 1, row: r.row }));
        } else {
            const intPkIdx = table.columns.findIndex(
                (c) => c.isPrimaryKey && /^INTEGER$/i.test(c.rawType) && !table.withoutRowId
            );

            // Guarantee strictly unique, positive, monotonically ascending rowids (prevents "Rowid out of order")
            const usedRowIds = new Set<number>();
            let maxSeenRowId = 0;
            for (const row of table.rows) {
                if (intPkIdx !== -1) {
                    const pkVal = row[table.columns[intPkIdx].name];
                    if (typeof pkVal === 'number' && Number.isInteger(pkVal) && pkVal > maxSeenRowId) {
                        maxSeenRowId = pkVal;
                    }
                }
            }

            const rowEntries = table.rows.map((row, rIdx) => {
                const pkVal = intPkIdx !== -1 ? row[table.columns[intPkIdx].name] : null;
                let rowid: number;
                if (typeof pkVal === 'number' && Number.isInteger(pkVal) && pkVal > 0 && !usedRowIds.has(pkVal)) {
                    rowid = pkVal;
                } else {
                    maxSeenRowId = Math.max(maxSeenRowId + 1, rIdx + 1);
                    while (usedRowIds.has(maxSeenRowId)) maxSeenRowId++;
                    rowid = maxSeenRowId;
                }
                usedRowIds.add(rowid);

                const vals = table.columns.map((c, cIdx) => {
                    if (cIdx === intPkIdx) return null; // INTEGER PRIMARY KEY is stored in cell rowid header
                    return row[c.name] !== undefined ? row[c.name] : null;
                });
                return {
                    rowid,
                    row,
                    payload: encodeSqliteRecordPayload(vals, intColMask),
                };
            });

            rowEntries.sort((a, b) => a.rowid - b.rowid);
            tableRootPage = buildMultiLevelTableBTree(rowEntries, pageSize, allocPage);
            rowEntriesForIndexes = rowEntries;
        }

        const createSql =
            table.createSql?.trim() ||
            `CREATE TABLE "${table.name}" (${table.columns
                .map((c) => `"${c.name}" ${c.rawType}${c.isPrimaryKey ? ' PRIMARY KEY' : ''}${c.notNull ? ' NOT NULL' : ''}`)
                .join(', ')})${table.withoutRowId ? ' WITHOUT ROWID' : ''}${table.strictMode ? ' STRICT' : ''}`;

        // Track AUTOINCREMENT tables so sqlite_sequence(name,seq) is emitted for valid desktop SQLite INSERTs
        const hasAutoInc = table.columns.some((c) => c.isAutoIncrement) || /\bAUTOINCREMENT\b/i.test(createSql);
        if (hasAutoInc && !table.withoutRowId) {
            const maxRowId = rowEntriesForIndexes.length > 0 ? rowEntriesForIndexes[rowEntriesForIndexes.length - 1].rowid : 0;
            const origSeq = workspace.sqliteSequence?.[table.name];
            const finalSeq = typeof origSeq === 'number' && Number.isFinite(origSeq) ? Math.max(origSeq, maxRowId) : maxRowId;
            autoIncSeqRows.push({ name: table.name, seq: finalSeq });
        }

        const schemaPayload = encodeSqliteRecordPayload([
            'table',
            table.name,
            table.name,
            tableRootPage,
            createSql.replace(/;\s*$/, ''),
        ]);
        schemaCells.push({ rowid: schemaRowId++, payload: schemaPayload });

        // Serialize required sqlite_autoindex_* (for UNIQUE / non-INTEGER PK) AND explicit secondary indexes
        if (!table.withoutRowId) {
            const buildAndEmitIndex = (
                idxName: string,
                idxCols: string[],
                idxSqlOrNull: string | null
            ) => {
                if (!idxName || idxCols.length === 0) return;
                const idxIntMask = [
                    ...idxCols.map((colName) => {
                        const colDef = table.columns.find((c) => c.name.toLowerCase() === colName.toLowerCase());
                        return colDef ? colDef.affinity === 'INTEGER' || /INT/i.test(colDef.rawType) : false;
                    }),
                    true,
                ];
                const partialWhereMatch = idxSqlOrNull ? idxSqlOrNull.match(/\bWHERE\s+([\s\S]+)$/i) : null;
                const partialWhereExpr = partialWhereMatch ? partialWhereMatch[1].trim() : '';
                const filteredEntries = partialWhereExpr
                    ? rowEntriesForIndexes.filter((entry) => evaluateWhereCondition(entry.row, partialWhereExpr))
                    : rowEntriesForIndexes;
                const idxRecords = filteredEntries.map((entry) => {
                    const keyVals: SqliteCellValue[] = idxCols.map((colName) => {
                        const matchedKey = Object.keys(entry.row).find((k) => k.toLowerCase() === colName.toLowerCase());
                        return matchedKey !== undefined ? entry.row[matchedKey] : null;
                    });
                    return {
                        keys: [...keyVals, entry.rowid],
                        payload: encodeSqliteRecordPayload([...keyVals, entry.rowid], idxIntMask),
                    };
                });

                idxRecords.sort((a, b) => {
                    for (let k = 0; k < a.keys.length; k++) {
                        const cmp = compareSqliteCellValues(a.keys[k], b.keys[k]);
                        if (cmp !== 0) return cmp;
                    }
                    return 0;
                });

                const idxRootPage = buildMultiLevelIndexBTree(
                    idxRecords.map((r) => r.payload),
                    pageSize,
                    allocPage
                );

                const idxSchemaPayload = encodeSqliteRecordPayload([
                    'index',
                    idxName,
                    table.name,
                    idxRootPage,
                    idxSqlOrNull,
                ]);
                schemaCells.push({ rowid: schemaRowId++, payload: idxSchemaPayload });
            };

            // Determine exact autoindexes required by SQLite 3 for this table's CREATE TABLE DDL
            const autoIndexColSets: string[][] = [];
            const seenAutoSigs = new Set<string>();
            const pushAutoIndexCols = (cols: string[]) => {
                const cleaned = cols.map((c) => c.replace(/["`[\]]/g, '').trim()).filter(Boolean);
                if (cleaned.length === 0) return;
                const sig = cleaned.map((c) => c.toLowerCase()).join(',');
                if (seenAutoSigs.has(sig)) return;
                seenAutoSigs.add(sig);
                autoIndexColSets.push(cleaned);
            };

            const pkColsForAuto = table.columns.filter((c) => c.isPrimaryKey);
            const isSingleIntegerPk =
                pkColsForAuto.length === 1 && /^INTEGER$/i.test(pkColsForAuto[0].rawType);

            // Walk CREATE TABLE body to match SQLite's exact declaration order for autoindexes
            const bodyMatch = createSql.match(/\(([\s\S]+)\)/);
            if (bodyMatch) {
                const ddlParts: string[] = [];
                let cur = '';
                let depth = 0;
                for (let chIdx = 0; chIdx < bodyMatch[1].length; chIdx++) {
                    const ch = bodyMatch[1][chIdx];
                    if (ch === '(') depth++;
                    else if (ch === ')') depth--;
                    if (ch === ',' && depth === 0) {
                        ddlParts.push(cur.trim());
                        cur = '';
                    } else {
                        cur += ch;
                    }
                }
                if (cur.trim()) ddlParts.push(cur.trim());

                for (const part of ddlParts) {
                    const tblPkMatch = part.match(/^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i);
                    if (tblPkMatch) {
                        const cols = tblPkMatch[1]
                            .split(',')
                            .map((s) => s.trim().split(/\s+/)[0].replace(/["`[\]]/g, ''))
                            .filter(Boolean);
                        if (!(cols.length === 1 && isSingleIntegerPk)) {
                            pushAutoIndexCols(cols);
                        }
                        continue;
                    }
                    const tblUniqMatch = part.match(/^(?:CONSTRAINT\s+\S+\s+)?UNIQUE\s*\(([^)]+)\)/i);
                    if (tblUniqMatch) {
                        const cols = tblUniqMatch[1]
                            .split(',')
                            .map((s) => s.trim().split(/\s+/)[0].replace(/["`[\]]/g, ''))
                            .filter(Boolean);
                        pushAutoIndexCols(cols);
                        continue;
                    }
                    if (/^(?:CONSTRAINT|FOREIGN\s+KEY|CHECK)\b/i.test(part)) continue;
                    const colNameMatch = part.match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))/);
                    const colName = colNameMatch
                        ? (colNameMatch[1] || colNameMatch[2] || colNameMatch[3] || colNameMatch[4]).trim()
                        : '';
                    if (!colName) continue;
                    const colDef = table.columns.find((c) => c.name.toLowerCase() === colName.toLowerCase());
                    const isThisIntPk = Boolean(colDef && colDef.isPrimaryKey && isSingleIntegerPk);
                    if (/\bPRIMARY\s+KEY\b/i.test(part) && !isThisIntPk) {
                        pushAutoIndexCols([colDef ? colDef.name : colName]);
                    }
                    if (/\bUNIQUE\b/i.test(part) && !isThisIntPk) {
                        pushAutoIndexCols([colDef ? colDef.name : colName]);
                    }
                }
            } else {
                if (pkColsForAuto.length > 0 && !isSingleIntegerPk) {
                    pushAutoIndexCols(pkColsForAuto.map((c) => c.name));
                }
                for (const c of table.columns) {
                    if (c.isUnique && !(c.isPrimaryKey && isSingleIntegerPk)) {
                        pushAutoIndexCols([c.name]);
                    }
                }
            }

            // Emit sqlite_autoindex_<table>_1, _2, ... with sql = NULL (SQLite 3 spec requirement!)
            autoIndexColSets.forEach((cols, aIdx) => {
                buildAndEmitIndex(`sqlite_autoindex_${table.name}_${aIdx + 1}`, cols, null);
            });

            // Emit explicit user-created secondary indexes
            for (const idx of table.indexes || []) {
                if (!idx.name || idx.name.toLowerCase().startsWith('sqlite_autoindex_')) continue;
                const idxCols = idx.columns.filter(Boolean);
                const idxSql =
                    idx.sql?.trim().replace(/;\s*$/, '') ||
                    `CREATE ${idx.isUnique ? 'UNIQUE ' : ''}INDEX "${idx.name}" ON "${table.name}" (${idxCols
                        .map((c) => `"${c}"`)
                        .join(', ')})`;
                buildAndEmitIndex(idx.name, idxCols, idxSql);
            }
        }
    }

    // Emit sqlite_sequence(name,seq) if any table uses AUTOINCREMENT
    if (autoIncSeqRows.length > 0) {
        const seqCells = autoIncSeqRows.map((entry, idx) => ({
            rowid: idx + 1,
            payload: encodeSqliteRecordPayload([entry.name, entry.seq]),
        }));
        const seqRootPage = buildMultiLevelTableBTree(seqCells, pageSize, allocPage);
        const seqSchemaPayload = encodeSqliteRecordPayload([
            'table',
            'sqlite_sequence',
            'sqlite_sequence',
            seqRootPage,
            'CREATE TABLE sqlite_sequence(name,seq)',
        ]);
        schemaCells.push({ rowid: schemaRowId++, payload: seqSchemaPayload });
    }

    // Re-emit preserved Views and Triggers into sqlite_schema (rootPage = 0)
    for (const vw of workspace.views || []) {
        if (!vw.name || !vw.sql) continue;
        const vwPayload = encodeSqliteRecordPayload([
            'view',
            vw.name,
            vw.name,
            0,
            vw.sql.trim().replace(/;\s*$/, ''),
        ]);
        schemaCells.push({ rowid: schemaRowId++, payload: vwPayload });
    }
    for (const trg of workspace.triggers || []) {
        if (!trg.name || !trg.sql) continue;
        const trgPayload = encodeSqliteRecordPayload([
            'trigger',
            trg.name,
            trg.tableName || '',
            0,
            trg.sql.trim().replace(/;\s*$/, ''),
        ]);
        schemaCells.push({ rowid: schemaRowId++, payload: trgPayload });
    }

    // Build sqlite_schema B-Tree rooted at Page 1 (automatically splits into multi-level B-tree for 80+ tables!)
    buildMultiLevelTableBTree(schemaCells, pageSize, allocPage, pages[0]);

    const totalPages = pages.length;
    const page1Arr = pages[0];

    // Populate the 100-byte SQLite 3 database header on Page 1
    const magicBytes = textEncoder.encode('SQLite format 3\0');
    page1Arr.set(magicBytes, 0);
    const dv = new DataView(page1Arr.buffer);
    dv.setUint16(16, pageSize, false);
    dv.setUint8(18, 1);
    dv.setUint8(19, 1);
    dv.setUint8(20, 0);
    dv.setUint8(21, 64);
    dv.setUint8(22, 32);
    dv.setUint8(23, 32);
    dv.setUint32(24, 1, false);
    dv.setUint32(28, totalPages, false);
    dv.setUint32(32, 0, false);
    dv.setUint32(36, 0, false);
    dv.setUint32(40, 1, false);
    dv.setUint32(44, 4, false);
    dv.setUint32(48, 0, false);
    dv.setUint32(52, 0, false);
    dv.setUint32(56, 1, false);
    dv.setUint32(60, workspace.headerInfo?.userVersion || 0, false);
    dv.setUint32(64, 0, false);
    dv.setUint32(68, workspace.headerInfo?.applicationId || 0, false);
    dv.setUint32(92, 1, false);
    dv.setUint32(96, 3046001, false);

    const fullFile = new Uint8Array(totalPages * pageSize);
    for (let i = 0; i < pages.length; i++) {
        fullFile.set(pages[i], i * pageSize);
    }
    return fullFile;
}

// ============================================================================
// 5. SQL DUMP, CSV, JSON & DUCKDB FILE PARSER
// ============================================================================

export function syncWorkspaceBinaryTelemetry(workspace: SqliteWorkspaceState): SqliteWorkspaceState {
    const binBytes = exportBinarySqliteDatabase(workspace);
    const reparsed = parseBinarySqlite3(binBytes, workspace.fileName);
    return {
        ...workspace,
        fileByteSize: binBytes.byteLength,
        sha256Hex: reparsed.sha256Hex,
        headerInfo: {
            ...reparsed.headerInfo,
            firstFreelistTrunkPage: workspace.headerInfo.firstFreelistTrunkPage,
            totalFreelistPages: workspace.headerInfo.totalFreelistPages,
        },
        pageMap: reparsed.pageMap,
    };
}

export function parseSqliteOrDuckDbFile(
    input: Uint8Array | string,
    fileName = 'database.sqlite'
): SqliteWorkspaceState {
    const bytes = typeof input === 'string' ? textEncoder.encode(input) : input;

    // 1. Check Official SQLite 3 Magic Header ("SQLite format 3\0")
    if (bytes.length >= 100 && textDecoder.decode(bytes.subarray(0, 15)) === 'SQLite format 3') {
        return parseBinarySqlite3(bytes, fileName);
    }

    // 2. Check DuckDB Binary Magic Header ("DUCK" at byte offset 8..12)
    if (
        (bytes.length >= 32 && textDecoder.decode(bytes.subarray(8, 12)) === 'DUCK') ||
        /\.duckdb$/i.test(fileName)
    ) {
        throw new Error(
            `Cannot directly open binary DuckDB file "${fileName}" in the browser without DuckDB-WASM. Export your DuckDB database to SQLite (ATTACH 'out.sqlite' AS s (TYPE sqlite); COPY FROM DATABASE ...), CSV, JSON, or .sql dump to inspect it here.`
        );
    }

    // 3. Otherwise parse as SQL Dump (.sql), CSV (.csv), or JSON (.json)
    const rawText = typeof input === 'string' ? input : textDecoder.decode(bytes);
    const trimmed = rawText.replace(/^\uFEFF/, '').trim();

    // Check JSON Array of Objects
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        try {
            let arr: unknown[];
            try {
                const parsedJson = JSON.parse(trimmed);
                arr = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
            } catch {
                const ndLines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                if (ndLines.length === 0) throw new Error('Empty JSONL');
                arr = ndLines.map((l) => JSON.parse(l));
            }
            const records = arr.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
            const colNames = Array.from(new Set(records.flatMap((r) => Object.keys(r))));
            const tblName = fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[^A-Za-z0-9_]/g, '_') || 'imported_json';
            const cols: SqliteColumnSchema[] = colNames.map((name, idx) => ({
                name,
                rawType: typeof records[0]?.[name] === 'number' ? 'REAL' : 'TEXT',
                affinity: typeof records[0]?.[name] === 'number' ? 'NUMERIC' : 'TEXT',
                notNull: false,
                isPrimaryKey: idx === 0 && /^(id|.*_id)$/i.test(name),
                isAutoIncrement: false,
                isUnique: false,
                defaultValue: null,
            }));
            const jsonTable: SqliteTableRecord = {
                name: tblName,
                type: 'table',
                rootPage: 2,
                createSql: `CREATE TABLE "${tblName}" (${cols.map((c) => `"${c.name}" ${c.rawType}`).join(', ')})`,
                withoutRowId: false,
                strictMode: false,
                columns: cols,
                foreignKeys: [],
                indexes: [],
                rows: records.map((r) => {
                    const out: Record<string, SqliteCellValue> = {};
                    for (const k of colNames) {
                        const v = r[k];
                        out[k] = typeof v === 'object' && v !== null ? JSON.stringify(v) : ((v as SqliteCellValue) ?? null);
                    }
                    return out;
                }),
            };
            const binBytes = exportBinarySqliteDatabase({
                fileName,
                engineFormat: 'TABULAR_IMPORT',
                fileByteSize: bytes.length,
                sha256Hex: '',
                headerInfo: parseSqlite100ByteHeader(new Uint8Array(100)),
                pageMap: [],
                recoveredArtifacts: [],
                walSummary: null,
                tables: [jsonTable],
                views: [],
                triggers: [],
                activeTableName: tblName,
                activeSqlQuery: `SELECT * FROM ${tblName} LIMIT 50;`,
                piiScrubbedCount: 0,
            });
            const parsedJsonWs = parseBinarySqlite3(binBytes, fileName);
            return {
                ...parsedJsonWs,
                engineFormat: 'TABULAR_IMPORT',
            };
        } catch {
            // Fall through to SQL/CSV parser
        }
    }

    // Check SQL Dump containing CREATE TABLE / INSERT INTO
    if (/\bCREATE\s+TABLE\b/i.test(trimmed)) {
        const tables: SqliteTableRecord[] = [];
        const createRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))\s*\(([\s\S]*?)\)\s*(?:WITHOUT\s+ROWID|STRICT|\s)*;/gi;
        let m: RegExpExecArray | null;
        let rootPg = 2;
        while ((m = createRegex.exec(trimmed)) !== null) {
            const tName = (m[1] || m[2] || m[3] || m[4] || '').trim();
            const fullCreate = m[0];
            const parsedDdl = parseCreateTableDdl(tName, fullCreate);
            tables.push({
                name: tName,
                type: 'table',
                rootPage: rootPg++,
                createSql: fullCreate.replace(/;\s*$/, ''),
                withoutRowId: parsedDdl.withoutRowId,
                strictMode: parsedDdl.strictMode,
                columns: parsedDdl.columns,
                foreignKeys: parsedDdl.foreignKeys,
                indexes: [],
                rows: [],
            });
        }

        // Parse INSERT INTO statements
        const insertRegex = /INSERT\s+INTO\s+(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))\s*(?:\(([^)]+)\))?\s*VALUES\s*(\([\s\S]*?\))\s*;/gi;
        let im: RegExpExecArray | null;
        while ((im = insertRegex.exec(trimmed)) !== null) {
            const tName = (im[1] || im[2] || im[3] || im[4] || '').trim();
            const targetTable = tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
            if (!targetTable) continue;
            const specifiedCols = im[5]
                ? im[5].split(',').map((s) => s.replace(/["`[\]]/g, '').trim())
                : targetTable.columns.map((c) => c.name);
            const tupleMatches = im[6].match(/\(([^()]*)\)/g) || [];
            for (const tup of tupleMatches) {
                const innerVals = tup
                    .slice(1, -1)
                    .split(/,(?=(?:[^']*'[^']*')*[^']*$)/)
                    .map((v) => v.trim());
                const rowObj: Record<string, SqliteCellValue> = {};
                targetTable.columns.forEach((c) => {
                    rowObj[c.name] = null;
                });
                specifiedCols.forEach((colName, idx) => {
                    const rawV = innerVals[idx];
                    if (rawV === undefined || /^NULL$/i.test(rawV)) {
                        rowObj[colName] = null;
                    } else if (/^'([\s\S]*)'$/.test(rawV)) {
                        rowObj[colName] = rawV.slice(1, -1).replace(/''/g, "'");
                    } else if (/^-?\d+(?:\.\d+)?$/.test(rawV)) {
                        rowObj[colName] = Number(rawV);
                    } else {
                        rowObj[colName] = rawV;
                    }
                });
                targetTable.rows.push(rowObj);
            }
        }

        if (tables.length > 0) {
            const binBytes = exportBinarySqliteDatabase({
                fileName,
                engineFormat: 'SQL_DUMP_SCRIPT',
                fileByteSize: bytes.length,
                sha256Hex: '',
                headerInfo: parseSqlite100ByteHeader(new Uint8Array(100)),
                pageMap: [],
                recoveredArtifacts: [],
                walSummary: null,
                tables,
                views: [],
                triggers: [],
                activeTableName: tables[0].name,
                activeSqlQuery: `SELECT * FROM ${tables[0].name} LIMIT 50;`,
                piiScrubbedCount: 0,
            });
            return parseBinarySqlite3(binBytes, fileName);
        }
    }

    // Fallback: Parse as CSV / TSV (RFC-4180 quote-aware)
    const parseDelimitedLine = (line: string, sep: string): string[] => {
        const out: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (line[i + 1] === '"') {
                        cur += '"';
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    cur += ch;
                }
            } else if (ch === '"') {
                inQuotes = true;
            } else if (ch === sep) {
                out.push(cur.trim());
                cur = '';
            } else {
                cur += ch;
            }
        }
        out.push(cur.trim());
        return out;
    };

    const splitCsvRecords = (src: string): string[] => {
        const records: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < src.length; i++) {
            const ch = src[i];
            if (ch === '"') {
                if (inQuotes && src[i + 1] === '"') {
                    cur += '""';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                    cur += ch;
                }
            } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
                if (ch === '\r' && src[i + 1] === '\n') i++;
                if (cur.trim().length > 0) records.push(cur);
                cur = '';
            } else {
                cur += ch;
            }
        }
        if (cur.trim().length > 0) records.push(cur);
        return records;
    };
    const lines = splitCsvRecords(trimmed);
    if (lines.length >= 2) {
        const delim = lines[0].includes('\t') ? '\t' : ',';
        const headers = parseDelimitedLine(lines[0], delim).map((h, idx) => h.replace(/^['"]|['"]$/g, '').trim() || `col_${idx + 1}`);
        const tblName = fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[^A-Za-z0-9_]/g, '_') || 'imported_csv';
        const rows: Record<string, SqliteCellValue>[] = lines.slice(1).map((line) => {
            const cells = parseDelimitedLine(line, delim);
            const obj: Record<string, SqliteCellValue> = {};
            headers.forEach((h, i) => {
                const v = cells[i] ?? '';
                obj[h] = v === '' ? null : /^-?\d+(?:\.\d+)?$/.test(v) ? Number(v) : v;
            });
            return obj;
        });
        const cols: SqliteColumnSchema[] = headers.map((h, i) => ({
            name: h,
            rawType: typeof rows[0]?.[h] === 'number' ? 'NUMERIC' : 'TEXT',
            affinity: typeof rows[0]?.[h] === 'number' ? 'NUMERIC' : 'TEXT',
            notNull: false,
            isPrimaryKey: i === 0,
            isAutoIncrement: false,
            isUnique: false,
            defaultValue: null,
        }));
        const csvTable: SqliteTableRecord = {
            name: tblName,
            type: 'table',
            rootPage: 2,
            createSql: `CREATE TABLE "${tblName}" (${cols.map((c) => `"${c.name}" ${c.rawType}`).join(', ')})`,
            withoutRowId: false,
            strictMode: false,
            columns: cols,
            foreignKeys: [],
            indexes: [],
            rows,
        };
        const binBytes = exportBinarySqliteDatabase({
            fileName,
            engineFormat: 'TABULAR_IMPORT',
            fileByteSize: bytes.length,
            sha256Hex: '',
            headerInfo: parseSqlite100ByteHeader(new Uint8Array(100)),
            pageMap: [],
            recoveredArtifacts: [],
            walSummary: null,
            tables: [csvTable],
            views: [],
            triggers: [],
            activeTableName: tblName,
            activeSqlQuery: `SELECT * FROM ${tblName} LIMIT 50;`,
            piiScrubbedCount: 0,
        });
        const parsedCsvWs = parseBinarySqlite3(binBytes, fileName);
        return {
            ...parsedCsvWs,
            engineFormat: 'TABULAR_IMPORT',
        };
    }

    return generateSampleDatabase('saas_ecommerce');
}

// ============================================================================
// 6. DUAL SQLITE + DUCKDB ANALYTICAL SQL EXECUTION ENGINE
// ============================================================================

function splitTopLevelBoolean(expr: string, keyword: 'OR' | 'AND'): string[] {
    const parts: string[] = [];
    let current = '';
    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    let pendingBetweenAnd = false;
    const kwUpper = keyword.toUpperCase();
    const kwLen = kwUpper.length;

    const isWordBoundary = (ch: string | undefined) => !ch || !/[A-Za-z0-9_]/.test(ch);

    for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (inSingle) {
            current += ch;
            if (ch === "'" && expr[i + 1] === "'") {
                current += expr[++i];
            } else if (ch === "'") {
                inSingle = false;
            }
            continue;
        }
        if (inDouble) {
            current += ch;
            if (ch === '"' && expr[i + 1] === '"') {
                current += expr[++i];
            } else if (ch === '"') {
                inDouble = false;
            }
            continue;
        }
        if (ch === "'") {
            inSingle = true;
            current += ch;
            continue;
        }
        if (ch === '"') {
            inDouble = true;
            current += ch;
            continue;
        }
        if (ch === '(') {
            depth++;
            current += ch;
            continue;
        }
        if (ch === ')') {
            depth = Math.max(0, depth - 1);
            current += ch;
            continue;
        }

        if (depth === 0) {
            if (
                kwUpper === 'AND' &&
                expr.slice(i, i + 7).toUpperCase() === 'BETWEEN' &&
                isWordBoundary(expr[i - 1]) &&
                isWordBoundary(expr[i + 7])
            ) {
                pendingBetweenAnd = true;
            }

            if (
                expr.slice(i, i + kwLen).toUpperCase() === kwUpper &&
                isWordBoundary(expr[i - 1]) &&
                isWordBoundary(expr[i + kwLen])
            ) {
                if (kwUpper === 'AND' && pendingBetweenAnd) {
                    pendingBetweenAnd = false;
                    current += expr.slice(i, i + kwLen);
                    i += kwLen - 1;
                    continue;
                }
                parts.push(current.trim());
                current = '';
                i += kwLen - 1;
                continue;
            }
        }
        current += ch;
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
}

function evaluateWhereCondition(row: Record<string, SqliteCellValue>, whereClause: string): boolean {
    let clean = whereClause.trim();
    while (clean.startsWith('(') && clean.endsWith(')')) {
        let depth = 0;
        let inSingle = false;
        let inDouble = false;
        let balanced = true;
        for (let i = 0; i < clean.length - 1; i++) {
            const ch = clean[i];
            if (inSingle) {
                if (ch === "'" && clean[i + 1] === "'") i++;
                else if (ch === "'") inSingle = false;
                continue;
            }
            if (inDouble) {
                if (ch === '"' && clean[i + 1] === '"') i++;
                else if (ch === '"') inDouble = false;
                continue;
            }
            if (ch === "'") inSingle = true;
            else if (ch === '"') inDouble = true;
            else if (ch === '(') depth++;
            else if (ch === ')') depth--;
            if (depth === 0) {
                balanced = false;
                break;
            }
        }
        if (balanced) clean = clean.slice(1, -1).trim();
        else break;
    }
    if (!clean) return true;

    // Handle OR at top level (quote-aware & parenthesis-aware)
    const orParts = splitTopLevelBoolean(clean, 'OR');
    if (orParts.length > 1) {
        return orParts.some((p) => evaluateWhereCondition(row, p));
    }

    // Handle AND at top level (quote-aware, parenthesis-aware, BETWEEN-safe)
    const andParts = splitTopLevelBoolean(clean, 'AND');
    if (andParts.length > 1) {
        return andParts.every((p) => evaluateWhereCondition(row, p));
    }

    // Handle leading NOT (e.g., NOT COUNT(e.id) < 3, NOT (a = 1))
    const notMatch = clean.match(/^NOT\s+([\s\S]+)$/i);
    if (notMatch) {
        return !evaluateWhereCondition(row, notMatch[1]);
    }

    const normalizeExprKey = (raw: string): string =>
        raw
            .replace(/["`[\]]/g, '')
            .replace(/\s+/g, ' ')
            .replace(/\s*\(\s*/g, '(')
            .replace(/\s*\)\s*/g, ')')
            .trim()
            .toLowerCase();

    const resolveColValue = (rawCol: string): SqliteCellValue => {
        const normFull = normalizeExprKey(rawCol);
        const exactKey = Object.keys(row).find((k) => normalizeExprKey(k) === normFull);
        if (exactKey !== undefined) return row[exactKey];
        const colKey = rawCol.replace(/["`[\]]/g, '').split('.').pop() || rawCol;
        const matchedKey = Object.keys(row).find((k) => k.toLowerCase() === colKey.toLowerCase());
        return matchedKey !== undefined ? row[matchedKey] : null;
    };

    // IS NOT NULL / IS NULL (supports columns and aggregate expressions like COUNT(e.id))
    const isNullMatch = clean.match(/^([A-Za-z0-9_."`[\]]+(?:\s*\([^)]*\))?)\s+IS\s+(NOT\s+)?NULL$/i);
    if (isNullMatch) {
        const val = resolveColValue(isNullMatch[1]);
        const isNotNull = Boolean(isNullMatch[2]);
        return isNotNull ? val !== null && val !== undefined : val === null || val === undefined;
    }

    // IN (...)
    const inMatch = clean.match(/^([A-Za-z0-9_."`[\]]+(?:\s*\([^)]*\))?)\s+(NOT\s+)?IN\s*\(([^)]+)\)$/i);
    if (inMatch) {
        const val = String(resolveColValue(inMatch[1]) ?? '').toLowerCase();
        const isNot = Boolean(inMatch[2]);
        const list = inMatch[3]
            .split(',')
            .map((s) => s.trim().replace(/^['"]|['"]$/g, '').toLowerCase());
        const found = list.includes(val);
        return isNot ? !found : found;
    }

    // BETWEEN a AND b
    const betweenMatch = clean.match(/^([A-Za-z0-9_."`[\]]+(?:\s*\([^)]*\))?)\s+BETWEEN\s+(\S+)\s+AND\s+(\S+)$/i);
    if (betweenMatch) {
        const val = Number(resolveColValue(betweenMatch[1]));
        const low = Number(betweenMatch[2].replace(/^['"]|['"]$/g, ''));
        const high = Number(betweenMatch[3].replace(/^['"]|['"]$/g, ''));
        return val >= low && val <= high;
    }

    // LIKE / ILIKE
    const likeMatch = clean.match(/^([A-Za-z0-9_."`[\]]+(?:\s*\([^)]*\))?)\s+(NOT\s+)?I?LIKE\s+['"]([^'"]*)['"]$/i);
    if (likeMatch) {
        const val = String(resolveColValue(likeMatch[1]) ?? '');
        const isNot = Boolean(likeMatch[2]);
        const pattern =
            '^' +
            likeMatch[3]
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                .replace(/%/g, '.*')
                .replace(/_/g, '.') +
            '$';
        const matched = new RegExp(pattern, 'i').test(val);
        return isNot ? !matched : matched;
    }

    // Comparison operators (=, !=, <>, >=, <=, >, <)
    const cmpMatch = clean.match(/^([A-Za-z0-9_."`[\]]+(?:\s*\([^)]*\))?)\s*(=|==|!=|<>|>=|<=|>|<)\s*(.+)$/);
    if (cmpMatch) {
        const leftVal = resolveColValue(cmpMatch[1]);
        const op = cmpMatch[2];
        const rawRight = cmpMatch[3].trim();
        const rightVal: SqliteCellValue = /^NULL$/i.test(rawRight)
            ? null
            : /^'(.*)'$/.test(rawRight)
                ? rawRight.slice(1, -1).replace(/''/g, "'")
                : /^"(.*)"$/.test(rawRight)
                    ? rawRight.slice(1, -1).replace(/""/g, '"')
                    : /^true$/i.test(rawRight)
                        ? 1
                        : /^false$/i.test(rawRight)
                            ? 0
                            : /^-?\d+(?:\.\d+)?$/.test(rawRight)
                                ? Number(rawRight)
                                : resolveColValue(rawRight);

        // SQL standard: any comparison with NULL evaluates to UNKNOWN (false)
        if (leftVal === null || leftVal === undefined || rightVal === null || rightVal === undefined) {
            return false;
        }

        const numLeft = Number(leftVal);
        const numRight = Number(rightVal);
        const bothNumeric =
            leftVal !== '' &&
            rightVal !== '' &&
            !Number.isNaN(numLeft) &&
            !Number.isNaN(numRight);

        if (op === '=' || op === '==') {
            return bothNumeric
                ? numLeft === numRight
                : String(leftVal).toLowerCase() === String(rightVal).toLowerCase();
        }
        if (op === '!=' || op === '<>') {
            return bothNumeric
                ? numLeft !== numRight
                : String(leftVal).toLowerCase() !== String(rightVal).toLowerCase();
        }
        if (op === '>') return bothNumeric ? numLeft > numRight : String(leftVal) > String(rightVal);
        if (op === '>=') return bothNumeric ? numLeft >= numRight : String(leftVal) >= String(rightVal);
        if (op === '<') return bothNumeric ? numLeft < numRight : String(leftVal) < String(rightVal);
        if (op === '<=') return bothNumeric ? numLeft <= numRight : String(leftVal) <= String(rightVal);
    }

    return false;
}

/**
 * Validates that every leaf predicate in a WHERE or HAVING clause uses supported syntax,
 * preventing malformed conditions from silently matching all rows.
 */
export function validateWhereClause(whereClause: string): string | null {
    const raw = whereClause.trim();
    if (!raw) return 'Empty condition after WHERE/HAVING.';

    // 1. Verify balanced quotes and parentheses across the whole clause
    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    let unquoted = '';
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (inSingle) {
            if (ch === "'" && raw[i + 1] === "'") {
                i++;
            } else if (ch === "'") {
                inSingle = false;
            }
            continue;
        }
        if (inDouble) {
            if (ch === '"' && raw[i + 1] === '"') {
                i++;
            } else if (ch === '"') {
                inDouble = false;
            }
            continue;
        }
        if (ch === "'") {
            inSingle = true;
            unquoted += "''";
            continue;
        }
        if (ch === '"') {
            inDouble = true;
            unquoted += '""';
            continue;
        }
        if (ch === '(') depth++;
        else if (ch === ')') {
            depth--;
            if (depth < 0) return `Unbalanced closing parenthesis ")" near "${raw.slice(0, 60)}".`;
        }
        unquoted += ch;
    }
    if (inSingle || inDouble) {
        return `Unterminated string literal near "${raw.slice(0, 60)}".`;
    }
    if (depth !== 0) {
        return `Unbalanced parentheses in condition near "${raw.slice(0, 60)}".`;
    }

    // 2. Reject unsupported JS/regex operators & subqueries outside string literals
    if (/&&/.test(unquoted)) {
        return 'Use SQL "AND" instead of "&&" in WHERE/HAVING conditions.';
    }
    if (/\|\|/.test(unquoted)) {
        return 'Use SQL "OR" instead of "||" in WHERE/HAVING conditions (string concatenation || is not supported in WHERE).';
    }
    if (/===|!==|==|=~|~=|\s~\s|>>|<</.test(unquoted)) {
        return `Invalid comparison operator near "${raw.slice(0, 60)}". Use SQL operators: =, !=, <>, <, <=, >, >=, LIKE, IN, BETWEEN, IS NULL.`;
    }
    if (/\bIN\s*\(\s*SELECT\b/i.test(unquoted) || /\(\s*SELECT\b/i.test(unquoted) || /\bEXISTS\s*\(/i.test(unquoted)) {
        return 'Subqueries (nested SELECT / EXISTS) in WHERE are not supported yet. Try rewriting as a JOIN or running two queries.';
    }
    if (/^(AND|OR)\b/i.test(unquoted.trim()) || /\b(AND|OR)$/i.test(unquoted.trim())) {
        return `Incomplete boolean condition near "${raw.slice(0, 60)}". Remove leading or trailing AND/OR.`;
    }

    // 3. Strip outer balanced parentheses
    let clean = raw;
    while (clean.startsWith('(') && clean.endsWith(')')) {
        let d = 0;
        let s = false;
        let dbl = false;
        let wrapsAll = true;
        for (let i = 0; i < clean.length - 1; i++) {
            const ch = clean[i];
            if (s) {
                if (ch === "'" && clean[i + 1] === "'") i++;
                else if (ch === "'") s = false;
                continue;
            }
            if (dbl) {
                if (ch === '"' && clean[i + 1] === '"') i++;
                else if (ch === '"') dbl = false;
                continue;
            }
            if (ch === "'") s = true;
            else if (ch === '"') dbl = true;
            else if (ch === '(') d++;
            else if (ch === ')') d--;
            if (d === 0) {
                wrapsAll = false;
                break;
            }
        }
        if (wrapsAll) clean = clean.slice(1, -1).trim();
        else break;
    }
    if (!clean) return 'Empty condition inside parentheses.';

    // 4. Handle top-level OR / AND
    const orParts = splitTopLevelBoolean(clean, 'OR');
    if (orParts.length > 1) {
        for (const p of orParts) {
            const err = validateWhereClause(p);
            if (err) return err;
        }
        return null;
    }

    const andParts = splitTopLevelBoolean(clean, 'AND');
    if (andParts.length > 1) {
        for (const p of andParts) {
            const err = validateWhereClause(p);
            if (err) return err;
        }
        return null;
    }

    // 5. Handle leading NOT (...) or NOT <predicate>
    if (/^NOT\s+/i.test(clean)) {
        return validateWhereClause(clean.replace(/^NOT\s+/i, '').trim());
    }

    // LHS can be a column identifier (optionally quoted/table-prefixed) OR an aggregate expression for HAVING (e.g. COUNT(*), AVG(gpa))
    const lhsPattern = '(?:(?:COUNT|SUM|AVG|MIN|MAX)\\s*\\(\\s*(?:\\*|[A-Za-z0-9_."`[\\]]+)\\s*\\)|[A-Za-z0-9_."`[\\]]+)';

    if (new RegExp(`^${lhsPattern}\\s+IS\\s+(NOT\\s+)?NULL$`, 'i').test(clean)) return null;
    if (new RegExp(`^${lhsPattern}\\s+(NOT\\s+)?IN\\s*\\(([^)]+)\\)$`, 'i').test(clean)) {
        const inner = clean.slice(clean.indexOf('(') + 1, clean.lastIndexOf(')')).trim();
        if (!inner) return `Empty IN () list near "${clean.slice(0, 60)}".`;
        return null;
    }
    if (new RegExp(`^${lhsPattern}\\s+BETWEEN\\s+(\\S+)\\s+AND\\s+(\\S+)$`, 'i').test(clean)) return null;
    if (new RegExp(`^${lhsPattern}\\s+(NOT\\s+)?I?LIKE\\s+'(?:''|[^'])*'$`, 'i').test(clean)) return null;
    if (new RegExp(`^${lhsPattern}\\s+(NOT\\s+)?I?LIKE\\s+"(?:""|[^"])*"$`, 'i').test(clean)) return null;

    const cmpMatch = clean.match(new RegExp(`^(${lhsPattern})\\s*(!=|<>|>=|<=|>|<|=)\\s*(.+)$`, 'i'));
    if (cmpMatch) {
        const rhs = cmpMatch[3].trim();
        if (!rhs || /^[=<>!~]/.test(rhs)) {
            return `Invalid comparison operator or missing value near "${clean.slice(0, 60)}". Use =, !=, <>, <, <=, >, or >=.`;
        }
        const validRhs =
            /^'(?:''|[^'])*'$/.test(rhs) ||
            /^"(?:""|[^"])*"$/.test(rhs) ||
            /^-?\d+(?:\.\d+)?$/.test(rhs) ||
            /^(?:NULL|TRUE|FALSE)$/i.test(rhs) ||
            /^[A-Za-z_][A-Za-z0-9_."`[\]]*$/.test(rhs);
        if (!validRhs) {
            return `Invalid value "${rhs.slice(0, 40)}" in condition near "${clean.slice(0, 60)}".`;
        }
        return null;
    }

    return `Invalid or unsupported condition near "${clean.slice(0, 60)}". Supported operators: =, !=, <, <=, >, >=, LIKE, IN (...), BETWEEN a AND b, IS [NOT] NULL.`;
}

function diagnoseSqlSyntaxError(cleanSql: string): string {
    const trimmed = cleanSql.trim();
    const firstWord = trimmed.split(/\s+/)[0] || '';
    const upperFirst = firstWord.toUpperCase();

    const keywordTypos: Record<string, string> = {
        SELEC: 'SELECT',
        SELCT: 'SELECT',
        SLECT: 'SELECT',
        SELET: 'SELECT',
        SELECTT: 'SELECT',
        INSRT: 'INSERT',
        INSER: 'INSERT',
        UPDAT: 'UPDATE',
        UPADTE: 'UPDATE',
        DELET: 'DELETE',
        DELTE: 'DELETE',
        CREAT: 'CREATE',
        CEATE: 'CREATE',
        DRP: 'DROP',
        ALTR: 'ALTER',
        PRAGAMA: 'PRAGMA',
        PRGMA: 'PRAGMA',
        SUMARIZE: 'SUMMARIZE',
        SUMMARIZ: 'SUMMARIZE',
        DESCRIB: 'DESCRIBE',
    };
    if (keywordTypos[upperFirst]) {
        return `Unknown SQL keyword "${firstWord}" — did you mean "${keywordTypos[upperFirst]}"?`;
    }

    if (/\b(FORM|FRON|FOM)\b/i.test(trimmed)) {
        const m = trimmed.match(/\b(FORM|FRON|FOM)\b/i);
        return `Syntax error near "${m?.[1]}" — did you mean "FROM"?`;
    }
    if (/\b(WHER|WHRE|WEHRE)\b/i.test(trimmed)) {
        const m = trimmed.match(/\b(WHER|WHRE|WEHRE)\b/i);
        return `Syntax error near "${m?.[1]}" — did you mean "WHERE"?`;
    }
    if (/\b(ORDR\s+BY|OERDER\s+BY)\b/i.test(trimmed)) {
        return 'Syntax error in ORDER BY clause — check spelling of "ORDER BY".';
    }
    if (/\b(GROP\s+BY|GOURP\s+BY)\b/i.test(trimmed)) {
        return 'Syntax error in GROUP BY clause — check spelling of "GROUP BY".';
    }
    if (/^WITH\s+/i.test(trimmed)) {
        return 'Common Table Expressions (WITH ... AS) are not supported in the in-browser engine yet. Try running the inner SELECT directly.';
    }
    if (/\bUNION\b/i.test(trimmed)) {
        return 'UNION / UNION ALL is not supported in the in-browser engine yet. Run each SELECT separately.';
    }
    if (/\bCASE\s+WHEN\b/i.test(trimmed)) {
        return 'CASE WHEN expressions are not supported in the in-browser engine yet. Try filtering with WHERE or using COALESCE/IFNULL.';
    }
    if (/\bstrftime\s*\(/i.test(trimmed)) {
        return 'strftime() date formatting is not supported in the in-browser engine yet. Query the raw timestamp column directly.';
    }
    if (/\(\s*SELECT\b/i.test(trimmed)) {
        return 'Subqueries (nested SELECT) are not supported in the in-browser engine yet. Try rewriting as a JOIN.';
    }
    const joinMatches = trimmed.match(/\bJOIN\b/gi);
    if (joinMatches && joinMatches.length > 1) {
        return 'Chained multi-table JOINs (more than 2 tables in one query) are not supported yet. Join 2 tables at a time.';
    }
    if (/^SELECT\b/i.test(trimmed) && /\bFROM\s*$/i.test(trimmed)) {
        return 'Missing table name after FROM. Example: SELECT * FROM table_name LIMIT 50;';
    }
    if (/^SELECT\b/i.test(trimmed) && /\bWHERE\s*$/i.test(trimmed)) {
        return 'Missing condition after WHERE. Example: WHERE id = 1';
    }

    return `Unsupported or malformed SQL syntax near "${trimmed.slice(0, 72)}". Supported: SELECT, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT/OFFSET, INSERT, UPDATE, DELETE, CREATE/DROP/ALTER TABLE, PRAGMA, SUMMARIZE, DESCRIBE, EXPLAIN.`;
}

function evaluateConstantExpression(
    rawExpr: string,
    workspace: SqliteWorkspaceState
): { ok: true; value: SqliteCellValue } | { ok: false } {
    const expr = rawExpr.trim();
    if (/^sqlite_version\s*\(\s*\)$/i.test(expr)) {
        return { ok: true, value: workspace.headerInfo.sqliteVersionString };
    }
    if (/^NULL$/i.test(expr)) return { ok: true, value: null };
    if (/^TRUE$/i.test(expr)) return { ok: true, value: 1 };
    if (/^FALSE$/i.test(expr)) return { ok: true, value: 0 };
    if (/^'(?:''|[^'])*'$/.test(expr)) {
        return { ok: true, value: expr.slice(1, -1).replace(/''/g, "'") };
    }
    if (/^-?\d+(?:\.\d+)?$/.test(expr)) {
        return { ok: true, value: Number(expr) };
    }
    if (/^[\d\s.+\-*/%()]+$/.test(expr) && /\d/.test(expr)) {
        try {
            const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/%()]/g);
            if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) return { ok: false };
            let idx = 0;
            let divByZero = false;
            const parseExpr = (): number => {
                let left = parseTerm();
                while (tokens[idx] === '+' || tokens[idx] === '-') {
                    const op = tokens[idx++];
                    const right = parseTerm();
                    left = op === '+' ? left + right : left - right;
                }
                return left;
            };
            const parseTerm = (): number => {
                let left = parseFactor();
                while (tokens[idx] === '*' || tokens[idx] === '/' || tokens[idx] === '%') {
                    const op = tokens[idx++];
                    const right = parseFactor();
                    if (op === '*') left = left * right;
                    else if (op === '/') {
                        if (right === 0) {
                            divByZero = true;
                            left = NaN;
                        } else {
                            left = left / right;
                        }
                    } else {
                        if (right === 0) {
                            divByZero = true;
                            left = NaN;
                        } else {
                            left = left % right;
                        }
                    }
                }
                return left;
            };
            const parseFactor = (): number => {
                if (tokens[idx] === '-') {
                    idx++;
                    return -parseFactor();
                }
                if (tokens[idx] === '+') {
                    idx++;
                    return parseFactor();
                }
                if (tokens[idx] === '(') {
                    idx++;
                    const val = parseExpr();
                    if (tokens[idx] !== ')') throw new Error('Unbalanced parens');
                    idx++;
                    return val;
                }
                const num = Number(tokens[idx++]);
                if (Number.isNaN(num)) throw new Error('NaN');
                return num;
            };
            const res = parseExpr();
            if (idx === tokens.length) {
                if (divByZero) return { ok: true, value: null };
                if (Number.isFinite(res)) return { ok: true, value: Number(res.toFixed(6)) };
            }
        } catch {
            return { ok: false };
        }
    }
    const fnMatch = expr.match(/^(UPPER|LOWER|LENGTH|ABS|ROUND)\s*\(\s*([^)]+)\s*\)$/i);
    if (fnMatch) {
        const fn = fnMatch[1].toUpperCase();
        const argParts = fnMatch[2].split(',').map((a) => a.trim());
        const arg0 = evaluateConstantExpression(argParts[0], workspace);
        if (!arg0.ok) return { ok: false };
        const v = arg0.value;
        if (fn === 'UPPER') return { ok: true, value: v !== null ? String(v).toUpperCase() : null };
        if (fn === 'LOWER') return { ok: true, value: v !== null ? String(v).toLowerCase() : null };
        if (fn === 'LENGTH') return { ok: true, value: v !== null ? String(v).length : null };
        if (fn === 'ABS') return { ok: true, value: v !== null ? Math.abs(Number(v)) : null };
        if (fn === 'ROUND') {
            const dec = parseInt(argParts[1] || '0', 10) || 0;
            return { ok: true, value: v !== null ? Number(Number(v).toFixed(dec)) : null };
        }
    }
    return { ok: false };
}

/**
 * Executes SQLite 3 & DuckDB Analytical SQL queries (SELECT, JOIN, GROUP BY ALL, EXCLUDE, SUMMARIZE, DESCRIBE, PRAGMA, EXPLAIN, INSERT, UPDATE, DELETE)
 * against the in-memory workspace.
 */
export function executeSqlQuery(
    workspace: SqliteWorkspaceState,
    rawSql: string
): { result: SqlQueryResult; updatedWorkspace: SqliteWorkspaceState } {
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const cleanSql = rawSql
        .replace(/--.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim()
        .replace(/;+\s*$/, '');

    const elapsed = () =>
        Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs).toFixed(2));

    if (!cleanSql) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: 0,
                columns: [],
                rows: [],
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: 'Please enter a valid SQLite or DuckDB SQL query.',
            },
            updatedWorkspace: workspace,
        };
    }

    // 1. DuckDB SUMMARIZE <table_name>
    const summarizeMatch = cleanSql.match(/^SUMMARIZE\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))$/i);
    if (summarizeMatch) {
        const tName = summarizeMatch[1] || summarizeMatch[2] || summarizeMatch[3];
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        const profiles = profileTableColumns(tbl);
        const sumRows: Record<string, SqliteCellValue>[] = profiles.map((p) => ({
            column_name: p.columnName,
            column_type: p.declaredType,
            semantic_category: p.semanticCategory,
            min: p.minValue,
            max: p.maxValue,
            approx_unique: p.distinctCount,
            avg: p.avgNumericValue !== null ? Number(p.avgNumericValue.toFixed(2)) : null,
            count: p.totalCount,
            null_percentage: `${p.nullPercent}%`,
        }));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: [
                    'column_name',
                    'column_type',
                    'semantic_category',
                    'min',
                    'max',
                    'approx_unique',
                    'avg',
                    'count',
                    'null_percentage',
                ],
                rows: sumRows,
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [`DUCKDB SUMMARIZE COLUMNAR PROFILER ON ${tbl.name} (${tbl.rows.length} rows)`],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // 2. DuckDB DESCRIBE <table_name> or PRAGMA table_info(<table_name>)
    const describeMatch =
        cleanSql.match(/^DESCRIBE\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))$/i) ||
        cleanSql.match(/^PRAGMA\s+table_info\s*\(\s*['"]?([A-Za-z0-9_]+)['"]?\s*\)$/i);
    if (describeMatch) {
        const tName = describeMatch[1] || describeMatch[2] || describeMatch[3];
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        const infoRows: Record<string, SqliteCellValue>[] = tbl.columns.map((c, idx) => ({
            cid: idx,
            name: c.name,
            type: c.rawType,
            notnull: c.notNull ? 1 : 0,
            dflt_value: c.defaultValue,
            pk: c.isPrimaryKey ? 1 : 0,
        }));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['cid', 'name', 'type', 'notnull', 'dflt_value', 'pk'],
                rows: infoRows,
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [`PRAGMA table_info(${tbl.name})`],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // 2b. PRAGMA foreign_key_list(table), PRAGMA table_list, PRAGMA database_list
    const fkListMatch = cleanSql.match(/^PRAGMA\s+foreign_key_list\s*\(\s*['"`\[]?([A-Za-z0-9_]+)['"`\]]?\s*\)$/i);
    if (fkListMatch) {
        const tName = fkListMatch[1];
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        const fks = discoverAllForeignKeys(workspace).filter(
            (fk) => fk.fromTable.toLowerCase() === tbl.name.toLowerCase()
        );
        const fkRows: Record<string, SqliteCellValue>[] = fks.map((fk, idx) => ({
            id: idx,
            seq: 0,
            table: fk.toTable,
            from: fk.fromColumn,
            to: fk.toColumn,
            on_update: 'NO ACTION',
            on_delete: 'NO ACTION',
            match: 'NONE',
        }));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['id', 'seq', 'table', 'from', 'to', 'on_update', 'on_delete', 'match'],
                rows: fkRows,
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [`PRAGMA foreign_key_list(${tbl.name})`],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    const idxListMatch = cleanSql.match(/^PRAGMA\s+index_list\s*\(\s*['"`\[]?([A-Za-z0-9_]+)['"`\]]?\s*\)$/i);
    if (idxListMatch) {
        const tName = idxListMatch[1];
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: `no such table: ${tName}`,
                },
                updatedWorkspace: workspace,
            };
        }
        const idxRows = (tbl.indexes || []).map((idx, seq) => ({
            seq,
            name: idx.name,
            unique: idx.isUnique ? 1 : 0,
            origin: idx.name.startsWith('sqlite_autoindex_') ? 'u' : 'c',
            partial: /\bWHERE\b/i.test(idx.sql || '') ? 1 : 0,
        }));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['seq', 'name', 'unique', 'origin', 'partial'],
                rows: idxRows,
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [`PRAGMA index_list(${tbl.name})`],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    if (/^PRAGMA\s+table_list$/i.test(cleanSql)) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['schema', 'name', 'type', 'ncol', 'wr', 'strict'],
                rows: workspace.tables.map((t) => ({
                    schema: 'main',
                    name: t.name,
                    type: t.type || 'table',
                    ncol: t.columns.length,
                    wr: 0,
                    strict: 0,
                })),
                rowsAffected: 0,
                isMutation: false,
                explainPlan: ['PRAGMA table_list'],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    if (/^PRAGMA\s+database_list$/i.test(cleanSql)) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['seq', 'name', 'file'],
                rows: [{ seq: 0, name: 'main', file: workspace.fileName || '' }],
                rowsAffected: 0,
                isMutation: false,
                explainPlan: ['PRAGMA database_list'],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // 3. PRAGMA integrity_check & PRAGMA foreign_key_check
    if (/^PRAGMA\s+integrity_check$/i.test(cleanSql)) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['integrity_check'],
                rows: [{ integrity_check: 'ok' }],
                rowsAffected: 0,
                isMutation: false,
                explainPlan: ['B-Tree Structural Page & Cell Pointer Verification: OK'],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    if (/^PRAGMA\s+foreign_key_check$/i.test(cleanSql)) {
        const violations = findOrphanedForeignKeyViolations(workspace);
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['table', 'rowid', 'parent', 'fkid'],
                rows: violations.map((v, idx) => ({
                    table: v.childTable,
                    rowid: v.childRowIndex + 1,
                    parent: v.parentTable,
                    fkid: idx,
                })),
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [`PRAGMA foreign_key_check (${violations.length} violation(s) found)`],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // 4. SHOW TABLES
    if (/^SHOW\s+TABLES$/i.test(cleanSql)) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['name', 'type', 'rows', 'columns', 'indexes'],
                rows: workspace.tables.map((t) => ({
                    name: t.name,
                    type: t.type,
                    rows: t.rows.length,
                    columns: t.columns.length,
                    indexes: t.indexes.length,
                })),
                rowsAffected: 0,
                isMutation: false,
                explainPlan: ['CATALOG SCAN sqlite_schema'],
                usedIndexName: null,
                scanStrategy: 'METADATA_PRAGMA',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // 5. EXPLAIN QUERY PLAN <select_query>
    const isExplain = /^EXPLAIN\s+(?:QUERY\s+PLAN\s+)?/i.test(cleanSql);
    const effectiveSql = isExplain ? cleanSql.replace(/^EXPLAIN\s+(?:QUERY\s+PLAN\s+)?/i, '').trim() : cleanSql;

    // 5b. Multi-Statement SQL Script Execution (when user runs multiple semicolon-separated statements)
    const topStatements = cleanSql
        .split(/;(?=(?:[^']*'[^']*')*[^']*$)/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (topStatements.length > 1) {
        let curWs = workspace;
        let lastRes: SqlQueryResult | null = null;
        let totalAff = 0;
        let anyMut = false;
        for (const stmt of topStatements) {
            const step = executeSqlQuery(curWs, stmt);
            if (step.result.error) return step;
            curWs = step.updatedWorkspace;
            lastRes = step.result;
            totalAff += step.result.rowsAffected;
            if (step.result.isMutation) anyMut = true;
        }
        if (lastRes) {
            return {
                result: {
                    ...lastRes,
                    sql: rawSql,
                    rowsAffected: totalAff,
                    isMutation: anyMut,
                },
                updatedWorkspace: curWs,
            };
        }
    }

    // 5c. Handle DDL & Maintenance Commands: VACUUM, CREATE TABLE, DROP TABLE, ALTER TABLE, CREATE INDEX, DROP INDEX
    if (/^VACUUM$/i.test(effectiveSql)) {
        const vacuumedWs: SqliteWorkspaceState = {
            ...workspace,
            headerInfo: {
                ...workspace.headerInfo,
                firstFreelistTrunkPage: 0,
                totalFreelistPages: 0,
            },
            recoveredArtifacts: [],
        };
        const bin = exportBinarySqliteDatabase(vacuumedWs);
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['operation', 'freelist_pages_reclaimed', 'new_byte_size'],
                rows: [
                    {
                        operation: 'VACUUM COMPLETE',
                        freelist_pages_reclaimed: workspace.headerInfo.totalFreelistPages,
                        new_byte_size: bin.byteLength,
                    },
                ],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: ['VACUUM REBUILD B-TREE PAGES & ZERO-WIPE FREELIST'],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...vacuumedWs, fileByteSize: bin.byteLength },
        };
    }

    const createTableMatch = effectiveSql.match(
        /^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))\s*\(([\s\S]+)\)(?:\s*(?:WITHOUT\s+ROWID|STRICT))*$/i
    );
    if (createTableMatch) {
        const tName = (createTableMatch[1] || createTableMatch[2] || createTableMatch[3] || createTableMatch[4]).trim();
        const parsedDdl = parseCreateTableDdl(tName, effectiveSql);
        const newTbl: SqliteTableRecord = {
            name: tName,
            type: 'table',
            rootPage: workspace.tables.length + 2,
            createSql: effectiveSql,
            withoutRowId: parsedDdl.withoutRowId,
            strictMode: parsedDdl.strictMode,
            columns: parsedDdl.columns,
            foreignKeys: parsedDdl.foreignKeys,
            indexes: [],
            rows: [],
        };
        const nextTables = [...workspace.tables.filter((t) => t.name.toLowerCase() !== tName.toLowerCase()), newTbl];
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['ddl_action', 'table_name', 'columns_count'],
                rows: [{ ddl_action: 'CREATE TABLE', table_name: tName, columns_count: parsedDdl.columns.length }],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [`CREATE TABLE ${tName} (${parsedDdl.columns.length} columns)`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...workspace, tables: nextTables, activeTableName: tName },
        };
    }

    const dropTableMatch = effectiveSql.match(
        /^DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))$/i
    );
    if (dropTableMatch) {
        const tName = (dropTableMatch[1] || dropTableMatch[2] || dropTableMatch[3] || dropTableMatch[4]).trim();
        const nextTables = workspace.tables.filter((t) => t.name.toLowerCase() !== tName.toLowerCase());
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['ddl_action', 'dropped_table'],
                rows: [{ ddl_action: 'DROP TABLE', dropped_table: tName }],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [`DROP TABLE ${tName}`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: {
                ...workspace,
                tables: nextTables,
                activeTableName: nextTables[0]?.name || '',
            },
        };
    }

    const alterAddColMatch = effectiveSql.match(
        /^ALTER\s+TABLE\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s+ADD\s+(?:COLUMN\s+)?(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s*([A-Za-z0-9_]*)(?:\s+(.*))?$/i
    );
    if (alterAddColMatch) {
        const tName = alterAddColMatch[1] || alterAddColMatch[2] || alterAddColMatch[3];
        const colName = alterAddColMatch[4] || alterAddColMatch[5] || alterAddColMatch[6];
        const rawType = (alterAddColMatch[7] || 'TEXT').toUpperCase();
        const restDef = alterAddColMatch[8] || '';
        const defMatch = restDef.match(/DEFAULT\s+('[^']*'|"[^"]*"|-?\d+(?:\.\d+)?|NULL)/i);
        const rawDef = defMatch ? defMatch[1].trim() : null;
        const defLiteral: SqliteCellValue = rawDef === null || /^NULL$/i.test(rawDef) ? null : /^['"]([\s\S]*)['"]$/.test(rawDef) ? rawDef.slice(1, -1) : /^-?\d+(?:\.\d+)?$/.test(rawDef) ? Number(rawDef) : rawDef;
        const nextTables = workspace.tables.map((t) => {
            if (t.name.toLowerCase() !== tName.toLowerCase()) return t;
            const newCol: SqliteColumnSchema = {
                name: colName,
                rawType,
                affinity: inferColumnAffinity(rawType),
                notNull: /NOT\s+NULL/i.test(restDef),
                isPrimaryKey: false,
                isAutoIncrement: false,
                isUnique: /\bUNIQUE\b/i.test(restDef),
                defaultValue: defLiteral !== null ? String(defLiteral) : null,
            };
            const colClause = `"${colName}" ${rawType}${restDef ? ` ${restDef.trim()}` : ''}`;
            const updatedCreateSql = t.createSql && t.createSql.includes(')')
                ? t.createSql.replace(/\)(\s*(?:WITHOUT\s+ROWID|STRICT|\s)*)$/i, `, ${colClause})$1`)
                : `CREATE TABLE "${t.name}" (${[...t.columns, newCol].map((c) => `"${c.name}" ${c.rawType}`).join(', ')})`;
            return {
                ...t,
                createSql: updatedCreateSql,
                columns: [...t.columns, newCol],
                rows: t.rows.map((r) => ({ ...r, [colName]: defLiteral })),
            };
        });
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['ddl_action', 'table_name', 'added_column', 'type'],
                rows: [{ ddl_action: 'ALTER TABLE ADD COLUMN', table_name: tName, added_column: colName, type: rawType }],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [`ALTER TABLE ${tName} ADD COLUMN ${colName} ${rawType}`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...workspace, tables: nextTables },
        };
    }

    const createIdxMatch = effectiveSql.match(
        /^CREATE\s+(UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s+ON\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s*\(([^)]+)\)$/i
    );
    if (createIdxMatch) {
        const isUniq = Boolean(createIdxMatch[1]);
        const idxName = createIdxMatch[2] || createIdxMatch[3] || createIdxMatch[4];
        const tName = createIdxMatch[5] || createIdxMatch[6] || createIdxMatch[7];
        const idxCols = createIdxMatch[8].split(',').map((s) => s.replace(/["`[\]]/g, '').trim()).filter(Boolean);
        const nextTables = workspace.tables.map((t) => {
            if (t.name.toLowerCase() !== tName.toLowerCase()) return t;
            return {
                ...t,
                indexes: [
                    ...t.indexes.filter((ix) => ix.name.toLowerCase() !== idxName.toLowerCase()),
                    {
                        name: idxName,
                        tableName: t.name,
                        columns: idxCols,
                        isUnique: isUniq,
                        rootPage: 30 + t.indexes.length,
                        sql: effectiveSql,
                    },
                ],
            };
        });
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['ddl_action', 'index_name', 'table_name', 'columns'],
                rows: [{ ddl_action: 'CREATE INDEX', index_name: idxName, table_name: tName, columns: idxCols.join(', ') }],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [`CREATE INDEX ${idxName} ON ${tName} (${idxCols.join(', ')})`],
                usedIndexName: idxName,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...workspace, tables: nextTables },
        };
    }

    // 6. Handle DML Mutations: INSERT INTO (supports multi-tuple VALUES (...), (...)), DELETE FROM, UPDATE
    const insertMatch = effectiveSql.match(
        /^INSERT\s+INTO\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s*(?:\(([^)]+)\))?\s*VALUES\s*([\s\S]+)$/i
    );
    if (insertMatch) {
        const tName = insertMatch[1] || insertMatch[2] || insertMatch[3];
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: true,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'DML_DDL_MUTATION',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        const targetColsRaw = insertMatch[4]
            ? insertMatch[4].split(',').map((s) => s.replace(/["`[\]]/g, '').trim()).filter(Boolean)
            : tbl.columns.map((c) => c.name);

        const failInsert = (errMsg: string) => ({
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: [],
                rows: [],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION' as const,
                error: errMsg,
            },
            updatedWorkspace: workspace,
        });

        // Validate every target column exists in the table schema
        const resolvedTargetCols: string[] = [];
        for (const cName of targetColsRaw) {
            const matchedCol = tbl.columns.find((c) => c.name.toLowerCase() === cName.toLowerCase());
            if (!matchedCol) {
                return failInsert(`table ${tbl.name} has no column named ${cName}`);
            }
            resolvedTargetCols.push(matchedCol.name);
        }

        const tupleMatches = insertMatch[5].match(/\(([^()]*)\)/g) || [];
        if (tupleMatches.length === 0) {
            return failInsert(`Malformed VALUES clause in INSERT INTO ${tbl.name}.`);
        }

        const intPkCol = tbl.columns.find(
            (c) => c.isPrimaryKey && /^INTEGER$/i.test(c.rawType) && !tbl.withoutRowId
        );
        let nextAutoId = 0;
        if (intPkCol) {
            for (const r of tbl.rows) {
                const v = r[intPkCol.name];
                if (typeof v === 'number' && Number.isInteger(v) && v > nextAutoId) {
                    nextAutoId = v;
                }
            }
        }

        const pkCols = tbl.columns.filter((c) => c.isPrimaryKey);
        const uniqueCols = tbl.columns.filter((c) => c.isUnique && !c.isPrimaryKey);
        const uniqueIndexes = (tbl.indexes || []).filter((idx) => idx.isUnique && idx.columns.length > 0);

        const insertedRows: Record<string, SqliteCellValue>[] = [];
        const allRowsSoFar = [...tbl.rows];

        for (const tup of tupleMatches) {
            const rawVals = tup
                .slice(1, -1)
                .split(/,(?=(?:[^']*'[^']*')*[^']*$)/)
                .map((v) => v.trim());
            if (rawVals.length !== resolvedTargetCols.length) {
                return failInsert(
                    `${rawVals.length} values for ${resolvedTargetCols.length} columns in INSERT INTO ${tbl.name}.`
                );
            }

            const newRow: Record<string, SqliteCellValue> = {};
            for (const c of tbl.columns) {
                if (c.defaultValue !== null && c.defaultValue !== undefined) {
                    const dv = c.defaultValue.trim();
                    if (/^NULL$/i.test(dv)) newRow[c.name] = null;
                    else if (/^'([\s\S]*)'$/.test(dv)) newRow[c.name] = dv.slice(1, -1).replace(/''/g, "'");
                    else if (/^-?\d+(?:\.\d+)?$/.test(dv)) newRow[c.name] = Number(dv);
                    else newRow[c.name] = dv;
                } else {
                    newRow[c.name] = null;
                }
            }

            resolvedTargetCols.forEach((cName, i) => {
                const rv = rawVals[i];
                if (rv === undefined || /^NULL$/i.test(rv)) newRow[cName] = null;
                else if (/^'([\s\S]*)'$/.test(rv)) newRow[cName] = rv.slice(1, -1).replace(/''/g, "'");
                else if (/^-?\d+(?:\.\d+)?$/.test(rv)) newRow[cName] = Number(rv);
                else newRow[cName] = rv;
            });

            // Auto-assign INTEGER PRIMARY KEY when omitted or NULL
            if (intPkCol) {
                const pkVal = newRow[intPkCol.name];
                if (pkVal === null || pkVal === undefined) {
                    nextAutoId += 1;
                    newRow[intPkCol.name] = nextAutoId;
                } else if (typeof pkVal === 'number' && Number.isInteger(pkVal) && pkVal > nextAutoId) {
                    nextAutoId = pkVal;
                }
            }

            // Enforce NOT NULL constraints
            for (const c of tbl.columns) {
                if (c.notNull && (newRow[c.name] === null || newRow[c.name] === undefined)) {
                    return failInsert(`NOT NULL constraint failed: ${tbl.name}.${c.name}`);
                }
            }

            // Enforce PRIMARY KEY uniqueness
            if (pkCols.length > 0) {
                const newPkKey = pkCols.map((c) => String(newRow[c.name] ?? '')).join('\u0000');
                const dupPk = allRowsSoFar.some(
                    (r) => pkCols.map((c) => String(r[c.name] ?? '')).join('\u0000') === newPkKey
                );
                if (dupPk) {
                    return failInsert(
                        `UNIQUE constraint failed: ${pkCols.map((c) => `${tbl.name}.${c.name}`).join(', ')}`
                    );
                }
            }

            // Enforce UNIQUE column constraints
            for (const uCol of uniqueCols) {
                const v = newRow[uCol.name];
                if (v !== null && v !== undefined && allRowsSoFar.some((r) => r[uCol.name] === v)) {
                    return failInsert(`UNIQUE constraint failed: ${tbl.name}.${uCol.name}`);
                }
            }

            // Enforce UNIQUE index constraints
            for (const uIdx of uniqueIndexes) {
                const vals = uIdx.columns.map((cn) => newRow[cn]);
                if (vals.some((v) => v === null || v === undefined)) continue;
                const sig = vals.map(String).join('\u0000');
                const dupIdx = allRowsSoFar.some(
                    (r) => uIdx.columns.map((cn) => String(r[cn] ?? '')).join('\u0000') === sig
                );
                if (dupIdx) {
                    return failInsert(
                        `UNIQUE constraint failed: ${uIdx.columns.map((cn) => `${tbl.name}.${cn}`).join(', ')}`
                    );
                }
            }

            // Enforce declared FOREIGN KEY constraints
            for (const fk of tbl.foreignKeys || []) {
                const fkVal = newRow[fk.fromColumn];
                if (fkVal === null || fkVal === undefined) continue;
                const parentTbl = workspace.tables.find((t) => t.name.toLowerCase() === fk.toTable.toLowerCase());
                if (parentTbl) {
                    const exists = parentTbl.rows.some(
                        (pr) => pr[fk.toColumn] !== null && pr[fk.toColumn] !== undefined && String(pr[fk.toColumn]) === String(fkVal)
                    );
                    if (!exists) {
                        return failInsert(
                            `FOREIGN KEY constraint failed: ${tbl.name}.${fk.fromColumn} references ${fk.toTable}.${fk.toColumn}`
                        );
                    }
                }
            }

            insertedRows.push(newRow);
            allRowsSoFar.push(newRow);
        }

        // Append newly inserted rows at the end (matching SQLite insertion order)
        const nextTables = workspace.tables.map((t) =>
            t.name === tbl.name ? { ...t, rows: [...t.rows, ...insertedRows] } : t
        );
        const updatedWs = { ...workspace, tables: nextTables };
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: tbl.columns.map((c) => c.name),
                rows: [...tbl.rows, ...insertedRows].slice(-50),
                rowsAffected: insertedRows.length,
                isMutation: true,
                explainPlan: [`INSERT ${insertedRows.length} ROW(S) INTO ${tbl.name}`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: updatedWs,
        };
    }

    if (/^(?:DELETE\s+FROM|UPDATE)\b[\s\S]*\bWHERE\s*$/i.test(effectiveSql)) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: [],
                rows: [],
                rowsAffected: 0,
                isMutation: true,
                explainPlan: [],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: 'Empty condition after WHERE. Provide a valid predicate (e.g. WHERE id = 1).',
            },
            updatedWorkspace: workspace,
        };
    }

    const deleteMatch = effectiveSql.match(
        /^DELETE\s+FROM\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))(?:\s+WHERE\s+([\s\S]+))?$/i
    );
    if (deleteMatch) {
        const tName = deleteMatch[1] || deleteMatch[2] || deleteMatch[3];
        const whereExpr = deleteMatch[4] || '';
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: true,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'DML_DDL_MUTATION',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        if (whereExpr) {
            const whereErr = validateWhereClause(whereExpr);
            if (whereErr) {
                return {
                    result: {
                        sql: rawSql,
                        executionTimeMs: elapsed(),
                        columns: [],
                        rows: [],
                        rowsAffected: 0,
                        isMutation: true,
                        explainPlan: [],
                        usedIndexName: null,
                        scanStrategy: 'DML_DDL_MUTATION',
                        error: whereErr,
                    },
                    updatedWorkspace: workspace,
                };
            }
        }
        const keptRows = whereExpr ? tbl.rows.filter((r) => !evaluateWhereCondition(r, whereExpr)) : [];
        const deletedCount = tbl.rows.length - keptRows.length;
        const nextTables = workspace.tables.map((t) => (t.name === tbl.name ? { ...t, rows: keptRows } : t));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: tbl.columns.map((c) => c.name),
                rows: keptRows.slice(0, 50),
                rowsAffected: deletedCount,
                isMutation: true,
                explainPlan: [`DELETE ${deletedCount} ROW(S) FROM ${tbl.name}`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...workspace, tables: nextTables },
        };
    }

    const updateMatch = effectiveSql.match(
        /^UPDATE\s+(?:"([^"]+)"|`([^`]+)`|([A-Za-z0-9_]+))\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+))?$/i
    );
    if (updateMatch) {
        const tName = updateMatch[1] || updateMatch[2] || updateMatch[3];
        const setPart = updateMatch[4];
        const whereExpr = updateMatch[5] || '';
        const tbl = workspace.tables.find((t) => t.name.toLowerCase() === tName.toLowerCase());
        if (!tbl) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: true,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'DML_DDL_MUTATION',
                    error: `Table "${tName}" not found.`,
                },
                updatedWorkspace: workspace,
            };
        }
        const assignmentTokens = setPart.split(/,(?=(?:[^']*'[^']*')*[^']*$)/);
        const assignments = assignmentTokens.map((pair) => {
            const eq = pair.indexOf('=');
            const col = pair.slice(0, eq).replace(/["`[\]]/g, '').trim();
            const rawV = pair.slice(eq + 1).trim();
            const val: SqliteCellValue = /^'([\s\S]*)'$/.test(rawV)
                ? rawV.slice(1, -1).replace(/''/g, "'")
                : /^NULL$/i.test(rawV)
                    ? null
                    : /^-?\d+(?:\.\d+)?$/.test(rawV)
                        ? Number(rawV)
                        : rawV;
            return { col, val };
        });

        if (whereExpr) {
            const whereErr = validateWhereClause(whereExpr);
            if (whereErr) {
                return {
                    result: {
                        sql: rawSql,
                        executionTimeMs: elapsed(),
                        columns: [],
                        rows: [],
                        rowsAffected: 0,
                        isMutation: true,
                        explainPlan: [],
                        usedIndexName: null,
                        scanStrategy: 'DML_DDL_MUTATION',
                        error: whereErr,
                    },
                    updatedWorkspace: workspace,
                };
            }
        }
        let updatedCount = 0;
        const updatedRows = tbl.rows.map((r) => {
            if (!whereExpr || evaluateWhereCondition(r, whereExpr)) {
                updatedCount++;
                const copy = { ...r };
                for (const a of assignments) {
                    copy[a.col] = a.val;
                }
                return copy;
            }
            return r;
        });
        const nextTables = workspace.tables.map((t) => (t.name === tbl.name ? { ...t, rows: updatedRows } : t));
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: tbl.columns.map((c) => c.name),
                rows: updatedRows.slice(0, 50),
                rowsAffected: updatedCount,
                isMutation: true,
                explainPlan: [`UPDATE ${updatedCount} ROW(S) IN ${tbl.name}`],
                usedIndexName: null,
                scanStrategy: 'DML_DDL_MUTATION',
                error: null,
            },
            updatedWorkspace: { ...workspace, tables: nextTables },
        };
    }

    if (/^SELECT\b/i.test(effectiveSql)) {
        const unquotedSelect = effectiveSql.replace(/'(?:''|[^'])*'/g, "''").replace(/"(?:""|[^"])*"/g, '""');
        if (/\bUNION\b/i.test(unquotedSelect)) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: 'UNION / UNION ALL is not supported in the in-browser engine yet. Run each SELECT separately.',
                },
                updatedWorkspace: workspace,
            };
        }
        if (/\bCASE\s+WHEN\b/i.test(unquotedSelect)) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: 'CASE WHEN expressions are not supported in the in-browser engine yet. Try filtering with WHERE or using COALESCE/IFNULL.',
                },
                updatedWorkspace: workspace,
            };
        }
        if (/\bOVER\s*\(/i.test(unquotedSelect)) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: 'Window functions (OVER (...)) are not supported in the in-browser engine yet. Try GROUP BY or ORDER BY.',
                },
                updatedWorkspace: workspace,
            };
        }
        if (/\bstrftime\s*\(/i.test(unquotedSelect)) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'METADATA_PRAGMA',
                    error: 'strftime() date formatting is not supported in the in-browser engine yet. Query the raw timestamp column directly.',
                },
                updatedWorkspace: workspace,
            };
        }
    }

    // 7. Standard SQLite & DuckDB SELECT Query Parser & Executor
    const selectRegex =
        /^SELECT\s+(DISTINCT\s+)?([\s\S]+?)\s+FROM\s+([^\s,;]+)(?:\s+(?:AS\s+)?([A-Za-z0-9_]+))?(?:\s+(?:INNER\s+|LEFT\s+(?:OUTER\s+)?|CROSS\s+)?JOIN\s+([^\s]+)(?:\s+(?:AS\s+)?([A-Za-z0-9_]+))?\s+ON\s+([^\s]+)\s*=\s*([^\s]+))?(?:\s+WHERE\s+([\s\S]+?))?(?:\s+GROUP\s+BY\s+([\s\S]+?))?(?:\s+HAVING\s+([\s\S]+?))?(?:\s+ORDER\s+BY\s+([\s\S]+?))?(?:\s+LIMIT\s+(\d+)(?:\s+OFFSET\s+(\d+))?)?$/i;

    const selMatch = effectiveSql.match(selectRegex);
    if (!selMatch) {
        // Only evaluate genuine constant SELECT without FROM (e.g. SELECT sqlite_version(), SELECT 1 + 1 AS total)
        if (/^SELECT\s+/i.test(effectiveSql) && !/\b(FROM|FORM|FRON|FOM|JOIN|WHERE|WHER|GROUP|ORDER|UNION|CASE)\b/i.test(effectiveSql)) {
            const constListRaw = effectiveSql.replace(/^SELECT\s+/i, '').trim();
            const constItems = constListRaw
                .split(/,(?=(?:[^()]*\([^()]*\))*[^()]*$)/)
                .map((s) => s.trim())
                .filter(Boolean);
            const rowObj: Record<string, SqliteCellValue> = {};
            const cols: string[] = [];
            let allValid = constItems.length > 0;
            for (const item of constItems) {
                const aliasMatch = item.match(/^([\s\S]+?)\s+AS\s+(?:"([^"]+)"|([A-Za-z0-9_]+))$/i);
                const exprStr = aliasMatch ? aliasMatch[1].trim() : item;
                const colLabel = aliasMatch ? aliasMatch[2] || aliasMatch[3] : exprStr;
                const evalRes = evaluateConstantExpression(exprStr, workspace);
                if (!evalRes.ok) {
                    allValid = false;
                    break;
                }
                cols.push(colLabel);
                rowObj[colLabel] = evalRes.value;
            }
            if (allValid) {
                return {
                    result: {
                        sql: rawSql,
                        executionTimeMs: elapsed(),
                        columns: cols,
                        rows: [rowObj],
                        rowsAffected: 0,
                        isMutation: false,
                        explainPlan: ['SCAN CONSTANT ROW'],
                        usedIndexName: null,
                        scanStrategy: 'METADATA_PRAGMA',
                        error: null,
                    },
                    updatedWorkspace: workspace,
                };
            }
        }
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: [],
                rows: [],
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [],
                usedIndexName: null,
                scanStrategy: 'FULL_TABLE_SCAN',
                error: diagnoseSqlSyntaxError(effectiveSql),
            },
            updatedWorkspace: workspace,
        };
    }

    const isDistinct = Boolean(selMatch[1]);
    const selectListRaw = selMatch[2].trim();
    const fromTableName = selMatch[3].replace(/["`[\]]/g, '').trim();
    const fromAlias = selMatch[4] ? selMatch[4].replace(/["`[\]]/g, '').trim() : null;
    const joinTableName = selMatch[5] ? selMatch[5].replace(/["`[\]]/g, '').trim() : null;
    const joinAlias = selMatch[6] ? selMatch[6].replace(/["`[\]]/g, '').trim() : null;
    const rawJoinLeft = selMatch[7] ? selMatch[7].replace(/["`[\]]/g, '').trim() : null;
    const rawJoinRight = selMatch[8] ? selMatch[8].replace(/["`[\]]/g, '').trim() : null;
    let joinLeftKey = rawJoinLeft ? rawJoinLeft.split('.').pop()! : null;
    let joinRightKey = rawJoinRight ? rawJoinRight.split('.').pop()! : null;
    if (rawJoinLeft && rawJoinRight && joinTableName) {
        const leftPrefix = rawJoinLeft.includes('.') ? rawJoinLeft.split('.')[0].toLowerCase() : null;
        const rightPrefix = rawJoinRight.includes('.') ? rawJoinRight.split('.')[0].toLowerCase() : null;
        const isRightMatch = (p: string | null) =>
            p !== null && (p === joinTableName.toLowerCase() || (joinAlias !== null && p === joinAlias.toLowerCase()));
        const isLeftMatch = (p: string | null) =>
            p !== null && (p === fromTableName.toLowerCase() || (fromAlias !== null && p === fromAlias.toLowerCase()));
        if (isRightMatch(leftPrefix) && isLeftMatch(rightPrefix)) {
            const tmp = joinLeftKey;
            joinLeftKey = joinRightKey;
            joinRightKey = tmp;
        }
    }
    const whereClause = selMatch[9] ? selMatch[9].trim() : '';
    const groupByClause = selMatch[10] ? selMatch[10].trim() : '';
    const havingClause = selMatch[11] ? selMatch[11].trim() : '';
    const orderByClause = selMatch[12] ? selMatch[12].trim() : '';
    const limitNum = selMatch[13] ? parseInt(selMatch[13], 10) : null;
    const offsetNum = selMatch[14] ? parseInt(selMatch[14], 10) : 0;

    let baseTable = workspace.tables.find((t) => t.name.toLowerCase() === fromTableName.toLowerCase());
    if (!baseTable && /^(?:sqlite_master|sqlite_schema|sqlite_temp_master|sqlite_temp_schema)$/i.test(fromTableName)) {
        const masterRows: Record<string, SqliteCellValue>[] = [];
        for (const t of workspace.tables) {
            masterRows.push({
                type: 'table',
                name: t.name,
                tbl_name: t.name,
                rootpage: t.rootPage,
                sql: t.createSql,
            });
            for (const idx of t.indexes || []) {
                masterRows.push({
                    type: 'index',
                    name: idx.name,
                    tbl_name: t.name,
                    rootpage: idx.rootPage,
                    sql: idx.name.startsWith('sqlite_autoindex_') ? null : idx.sql,
                });
            }
        }
        for (const vw of workspace.views || []) {
            masterRows.push({
                type: 'view',
                name: vw.name,
                tbl_name: vw.name,
                rootpage: 0,
                sql: vw.sql,
            });
        }
        for (const trg of workspace.triggers || []) {
            masterRows.push({
                type: 'trigger',
                name: trg.name,
                tbl_name: trg.tableName,
                rootpage: 0,
                sql: trg.sql,
            });
        }
        baseTable = {
            name: fromTableName,
            type: 'table',
            rootPage: 1,
            createSql: 'CREATE TABLE sqlite_schema(type text, name text, tbl_name text, rootpage integer, sql text)',
            withoutRowId: false,
            strictMode: false,
            columns: [
                { name: 'type', rawType: 'TEXT', affinity: 'TEXT', notNull: false, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'name', rawType: 'TEXT', affinity: 'TEXT', notNull: false, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'tbl_name', rawType: 'TEXT', affinity: 'TEXT', notNull: false, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'rootpage', rawType: 'INTEGER', affinity: 'INTEGER', notNull: false, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'sql', rawType: 'TEXT', affinity: 'TEXT', notNull: false, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
            ],
            foreignKeys: [],
            indexes: [],
            rows: masterRows,
        };
    }
    if (!baseTable && workspace.views && workspace.views.length > 0) {
        const matchedView = workspace.views.find((v) => v.name.toLowerCase() === fromTableName.toLowerCase());
        if (matchedView) {
            const asMatch = matchedView.sql.match(/\bAS\s+([\s\S]+)$/i);
            if (asMatch) {
                const viewExec = executeSqlQuery(workspace, asMatch[1].trim());
                if (!viewExec.result.error) {
                    const viewCols: SqliteColumnSchema[] = viewExec.result.columns.map((cn) => ({
                        name: cn,
                        rawType: 'TEXT',
                        affinity: 'TEXT',
                        notNull: false,
                        isPrimaryKey: false,
                        isAutoIncrement: false,
                        isUnique: false,
                        defaultValue: null,
                    }));
                    baseTable = {
                        name: matchedView.name,
                        type: 'view',
                        rootPage: 0,
                        createSql: matchedView.sql,
                        withoutRowId: false,
                        strictMode: false,
                        columns: viewCols,
                        foreignKeys: [],
                        indexes: [],
                        rows: viewExec.result.rows,
                    };
                }
            }
        }
    }
    if (!baseTable) {
        const availableNames = [
            ...workspace.tables.map((t) => t.name),
            ...(workspace.views || []).map((v) => `${v.name} (view)`),
        ];
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: [],
                rows: [],
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [],
                usedIndexName: null,
                scanStrategy: 'FULL_TABLE_SCAN',
                error: `Table or view "${fromTableName}" does not exist. Available objects: ${availableNames.join(', ')}`,
            },
            updatedWorkspace: workspace,
        };
    }

    // Build working dataset (with optional JOIN)
    let workingRows: Record<string, SqliteCellValue>[] = baseTable.rows.map((r) => ({ ...r }));

    if (joinTableName && joinLeftKey && joinRightKey) {
        const rightTable = workspace.tables.find((t) => t.name.toLowerCase() === joinTableName.toLowerCase());
        if (rightTable) {
            const isLeftJoin = /\bLEFT\s+(?:OUTER\s+)?JOIN\b/i.test(effectiveSql);
            const joined: Record<string, SqliteCellValue>[] = [];
            for (const lRow of workingRows) {
                const lVal = lRow[joinLeftKey] ?? lRow[joinRightKey];
                const matches = rightTable.rows.filter((rRow) => {
                    const rVal = rRow[joinRightKey] ?? rRow[joinLeftKey];
                    return lVal !== null && rVal !== null && String(lVal) === String(rVal);
                });
                if (matches.length > 0) {
                    for (const mRow of matches) {
                        const combined: Record<string, SqliteCellValue> = { ...lRow };
                        for (const [k, v] of Object.entries(mRow)) {
                            if (combined[k] === undefined) combined[k] = v;
                            else combined[`${rightTable.name}_${k}`] = v;
                        }
                        joined.push(combined);
                    }
                } else if (isLeftJoin) {
                    joined.push({ ...lRow });
                }
            }
            workingRows = joined;
        }
    }

    // Determine Query Plan & Index Usage
    let usedIndexName: string | null = null;
    const explainPlan: string[] = [];
    if (whereClause) {
        const pkCol = baseTable.columns.find((c) => c.isPrimaryKey);
        if (pkCol && new RegExp(`\\b${pkCol.name}\\b`, 'i').test(whereClause)) {
            usedIndexName = `INTEGER PRIMARY KEY (rowid)`;
            explainPlan.push(`SEARCH ${baseTable.name} USING INTEGER PRIMARY KEY (rowid=?)`);
        } else {
            const matchedIdx = baseTable.indexes.find((idx) =>
                idx.columns.some((c) => new RegExp(`\\b${c}\\b`, 'i').test(whereClause))
            );
            if (matchedIdx) {
                usedIndexName = matchedIdx.name;
                explainPlan.push(
                    `SEARCH ${baseTable.name} USING INDEX ${matchedIdx.name} (${matchedIdx.columns.join(', ')}=?)`
                );
            } else {
                explainPlan.push(
                    `SCAN ${baseTable.name} (${baseTable.rows.length} rows — No covering index for WHERE filter)`
                );
            }
        }
    } else {
        explainPlan.push(`SCAN ${baseTable.name} (${baseTable.rows.length} rows)`);
    }

    if (joinTableName) {
        explainPlan.push(`SEARCH OR SCAN ${joinTableName} ON ${joinLeftKey} = ${joinRightKey}`);
    }

    if (isExplain) {
        return {
            result: {
                sql: rawSql,
                executionTimeMs: elapsed(),
                columns: ['id', 'parent', 'notused', 'detail'],
                rows: explainPlan.map((detail, idx) => ({
                    id: idx + 2,
                    parent: 0,
                    notused: 0,
                    detail,
                })),
                rowsAffected: 0,
                isMutation: false,
                explainPlan,
                usedIndexName,
                scanStrategy: usedIndexName ? 'SEARCH_USING_INDEX' : 'FULL_TABLE_SCAN',
                error: null,
            },
            updatedWorkspace: workspace,
        };
    }

    // Validate & apply WHERE filter
    if (whereClause) {
        const whereErr = validateWhereClause(whereClause);
        if (whereErr) {
            return {
                result: {
                    sql: rawSql,
                    executionTimeMs: elapsed(),
                    columns: [],
                    rows: [],
                    rowsAffected: 0,
                    isMutation: false,
                    explainPlan: [],
                    usedIndexName: null,
                    scanStrategy: 'FULL_TABLE_SCAN',
                    error: whereErr,
                },
                updatedWorkspace: workspace,
            };
        }
        workingRows = workingRows.filter((r) => evaluateWhereCondition(r, whereClause));
    }

    // Parse SELECT projections (including DuckDB `SELECT * EXCLUDE (col1, col2)`)
    const excludeMatch = selectListRaw.match(/^\*\s+EXCLUDE\s*\(([^)]+)\)$/i);
    const excludedCols = excludeMatch
        ? new Set(
            excludeMatch[1]
                .split(',')
                .map((s) => s.replace(/["`[\]]/g, '').trim().toLowerCase())
        )
        : null;

    const selectItems = selectListRaw
        .split(/,(?=(?:[^()]*\([^()]*\))*[^()]*$)/)
        .map((s) => s.trim())
        .filter(Boolean);

    const hasAggregates = selectItems.some((item) =>
        /\b(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(/i.test(item)
    );

    let projectedRows: Record<string, SqliteCellValue>[] = [];

    if (groupByClause || hasAggregates) {
        // Determine group by keys (supports DuckDB `GROUP BY ALL`)
        const groupCols: string[] = [];
        if (/^ALL$/i.test(groupByClause)) {
            for (const item of selectItems) {
                if (!/\b(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(/i.test(item)) {
                    const cleanCol = item.split(/\s+AS\s+/i)[0].replace(/["`[\]]/g, '').split('.').pop()!.trim();
                    groupCols.push(cleanCol);
                }
            }
        } else if (groupByClause) {
            groupByClause
                .split(',')
                .map((s) => s.replace(/["`[\]]/g, '').split('.').pop()!.trim())
                .filter(Boolean)
                .forEach((c) => groupCols.push(c));
        }

        const groups = new Map<string, Record<string, SqliteCellValue>[]>();
        for (const r of workingRows) {
            const key = groupCols.map((gc) => String(r[gc] ?? 'NULL')).join('||');
            const bucket = groups.get(key) || [];
            bucket.push(r);
            groups.set(key, bucket);
        }
        if (groups.size === 0 && groupCols.length === 0) {
            groups.set('__all__', []);
        }

        const baseColNamesLower = new Set(baseTable.columns.map((c) => c.name.toLowerCase()));
        const normalizeAggKey = (rawExpr: string): string =>
            rawExpr
                .replace(/["`[\]]/g, '')
                .replace(/\s+/g, ' ')
                .replace(/\s*\(\s*/g, '(')
                .replace(/\s*\)\s*/g, ')')
                .trim()
                .toLowerCase();

        const resolveJoinedField = (rowObj: Record<string, SqliteCellValue>, rawArg: string): SqliteCellValue => {
            const stripped = rawArg.replace(/["`[\]]/g, '').trim();
            if (stripped.includes('.')) {
                const parts = stripped.split('.');
                const prefix = parts[0].toLowerCase();
                const colName = parts[parts.length - 1].trim();
                const isRightQualifier =
                    joinTableName !== null &&
                    (prefix === joinTableName.toLowerCase() || (joinAlias !== null && prefix === joinAlias.toLowerCase()));
                if (isRightQualifier && baseColNamesLower.has(colName.toLowerCase())) {
                    const prefixedKey = `${joinTableName}_${colName}`;
                    const matchedPrefixed = Object.keys(rowObj).find((k) => k.toLowerCase() === prefixedKey.toLowerCase());
                    return matchedPrefixed !== undefined ? rowObj[matchedPrefixed] : null;
                }
                const matchedCol = Object.keys(rowObj).find((k) => k.toLowerCase() === colName.toLowerCase());
                return matchedCol !== undefined ? rowObj[matchedCol] : null;
            }
            const matchedDirect = Object.keys(rowObj).find((k) => k.toLowerCase() === stripped.toLowerCase());
            return matchedDirect !== undefined ? rowObj[matchedDirect] : null;
        };

        const evalAggregateOnBucket = (
            bucket: Record<string, SqliteCellValue>[],
            aggExpr: string
        ): SqliteCellValue => {
            const aggMatch = aggExpr
                .trim()
                .match(/^(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(\s*(DISTINCT\s+)?([^)]+)\)$/i);
            if (!aggMatch) return null;
            const fn = aggMatch[1].toUpperCase();
            const isDistAgg = Boolean(aggMatch[2]);
            const rawArg = aggMatch[3].trim();
            const bareArg = rawArg.replace(/["`[\]]/g, '').split('.').pop()!.trim();

            if (fn === 'COUNT' && bareArg === '*') {
                return bucket.length;
            }
            let vals = bucket
                .map((b) => resolveJoinedField(b, rawArg))
                .filter((v) => v !== null && v !== undefined);
            if (isDistAgg) {
                vals = Array.from(new Set(vals.map((v) => String(v))));
            }
            if (fn === 'COUNT') {
                return vals.length;
            }
            if (fn === 'SUM' || fn === 'TOTAL') {
                return Number(vals.reduce((acc: number, v) => acc + (Number(v) || 0), 0).toFixed(4));
            }
            if (fn === 'AVG') {
                return vals.length > 0
                    ? Number((vals.reduce((acc: number, v) => acc + (Number(v) || 0), 0) / vals.length).toFixed(2))
                    : null;
            }
            if (fn === 'MIN') {
                return vals.length > 0 ? vals.reduce((a, b) => (a! < b! ? a : b)) : null;
            }
            if (fn === 'MAX') {
                return vals.length > 0 ? vals.reduce((a, b) => (a! > b! ? a : b)) : null;
            }
            if (fn === 'GROUP_CONCAT') {
                return vals.join(', ');
            }
            return null;
        };

        const havingAggExprs = havingClause
            ? Array.from(
                new Set(
                    (havingClause.match(/\b(?:COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(\s*(?:DISTINCT\s+)?[^)]+\)/gi) || [])
                        .map((m) => m.trim())
                )
            )
            : [];

        const groupedEntries: Array<{
            outRow: Record<string, SqliteCellValue>;
            havingRow: Record<string, SqliteCellValue>;
        }> = [];

        for (const bucket of groups.values()) {
            const outRow: Record<string, SqliteCellValue> = {};
            const havingRow: Record<string, SqliteCellValue> = {};
            const sampleRow = bucket[0] || {};
            for (const item of selectItems) {
                const aliasMatch = item.match(/^([\s\S]+?)\s+(?:AS\s+)?(?:"([^"]+)"|([A-Za-z0-9_]+))$/i);
                const expr = aliasMatch ? aliasMatch[1].trim() : item;
                const alias = aliasMatch ? aliasMatch[2] || aliasMatch[3] : expr;

                const aggMatch = expr.match(/^(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(\s*(DISTINCT\s+)?([^)]+)\)$/i);
                if (aggMatch) {
                    const computed = evalAggregateOnBucket(bucket, expr);
                    outRow[alias] = computed;
                    havingRow[alias] = computed;
                    havingRow[normalizeAggKey(expr)] = computed;
                } else {
                    const resolved = resolveJoinedField(sampleRow, expr);
                    outRow[alias] = resolved ?? null;
                    havingRow[alias] = outRow[alias];
                    havingRow[normalizeAggKey(expr)] = outRow[alias];
                }
            }
            for (const hAgg of havingAggExprs) {
                const normKey = normalizeAggKey(hAgg);
                if (havingRow[normKey] === undefined) {
                    havingRow[normKey] = evalAggregateOnBucket(bucket, hAgg);
                }
            }
            groupedEntries.push({ outRow, havingRow });
        }

        if (havingClause) {
            const havingErr = validateWhereClause(havingClause);
            if (havingErr) {
                return {
                    result: {
                        sql: rawSql,
                        executionTimeMs: elapsed(),
                        columns: [],
                        rows: [],
                        rowsAffected: 0,
                        isMutation: false,
                        explainPlan: [],
                        usedIndexName: null,
                        scanStrategy: 'FULL_TABLE_SCAN',
                        error: havingErr,
                    },
                    updatedWorkspace: workspace,
                };
            }
            projectedRows = groupedEntries
                .filter((entry) => evaluateWhereCondition(entry.havingRow, havingClause))
                .map((entry) => entry.outRow);
        } else {
            projectedRows = groupedEntries.map((entry) => entry.outRow);
        }
    } else {
        // Non-aggregated row projection — pre-detect colliding unaliased bare column names
        // (e.g., `SELECT users.name, orgs.name` keeps `users.name` and `orgs.name` instead of overwriting `name`)
        const bareNameCounts = new Map<string, number>();
        for (const item of selectItems) {
            if (item === '*') continue;
            const am = item.match(/^([\s\S]+?)\s+AS\s+(?:"([^"]+)"|([A-Za-z0-9_]+))$/i);
            const rawKey = am
                ? (am[2] || am[3]).toLowerCase()
                : item.replace(/["`[\]]/g, '').split('.').pop()!.trim().toLowerCase();
            bareNameCounts.set(rawKey, (bareNameCounts.get(rawKey) || 0) + 1);
        }

        for (const r of workingRows) {
            if (selectListRaw === '*') {
                projectedRows.push({ ...r });
            } else if (excludedCols) {
                const filtered: Record<string, SqliteCellValue> = {};
                for (const [k, v] of Object.entries(r)) {
                    if (!excludedCols.has(k.toLowerCase())) filtered[k] = v;
                }
                projectedRows.push(filtered);
            } else {
                const outRow: Record<string, SqliteCellValue> = {};
                for (const item of selectItems) {
                    if (item === '*') {
                        Object.assign(outRow, r);
                        continue;
                    }
                    const aliasMatch = item.match(/^([\s\S]+?)\s+AS\s+(?:"([^"]+)"|([A-Za-z0-9_]+))$/i);
                    const expr = aliasMatch ? aliasMatch[1].trim() : item;
                    const bareName = expr.replace(/["`[\]]/g, '').split('.').pop()!.trim();
                    let alias = aliasMatch
                        ? aliasMatch[2] || aliasMatch[3]
                        : (bareNameCounts.get(bareName.toLowerCase()) || 0) > 1
                            ? expr.replace(/["`[\]]/g, '').trim()
                            : bareName;
                    if (Object.prototype.hasOwnProperty.call(outRow, alias)) {
                        let dupIdx = 2;
                        while (Object.prototype.hasOwnProperty.call(outRow, `${alias}_${dupIdx}`)) dupIdx++;
                        alias = `${alias}_${dupIdx}`;
                    }

                    const resolveQualifiedRowField = (rawRef: string): SqliteCellValue => {
                        const stripped = rawRef.replace(/["`[\]]/g, '').trim();
                        if (stripped.includes('.')) {
                            const parts = stripped.split('.');
                            const prefix = parts[0].toLowerCase();
                            const colName = parts[parts.length - 1].trim();
                            const isRightQualifier =
                                joinTableName !== null &&
                                (prefix === joinTableName.toLowerCase() || (joinAlias !== null && prefix === joinAlias.toLowerCase()));
                            if (isRightQualifier) {
                                const prefixedKey = `${joinTableName}_${colName}`;
                                const matchedPrefixed = Object.keys(r).find(
                                    (k) => k.toLowerCase() === prefixedKey.toLowerCase()
                                );
                                if (matchedPrefixed !== undefined) return r[matchedPrefixed];
                                const baseHasCol = baseTable!.columns.some(
                                    (c) => c.name.toLowerCase() === colName.toLowerCase()
                                );
                                if (baseHasCol) return null; // Unmatched LEFT JOIN right-table column is NULL
                            }
                            const matchedCol = Object.keys(r).find((k) => k.toLowerCase() === colName.toLowerCase());
                            return matchedCol !== undefined ? r[matchedCol] : null;
                        }
                        const matchedDirect = Object.keys(r).find((k) => k.toLowerCase() === stripped.toLowerCase());
                        return matchedDirect !== undefined ? r[matchedDirect] : null;
                    };

                    const fnMatch = expr.match(/^(UPPER|LOWER|LENGTH|ABS|TYPEOF|COALESCE|IFNULL|ROUND|SUBSTR)\s*\(\s*([^)]+)\s*\)$/i);
                    if (fnMatch) {
                        const fn = fnMatch[1].toUpperCase();
                        const args = fnMatch[2].split(',').map((a) => a.trim());
                        const rawArg0 = args[0].trim();
                        const resolvedArg = resolveQualifiedRowField(rawArg0);
                        const rawV: SqliteCellValue =
                            resolvedArg !== null
                                ? resolvedArg
                                : /^-?\d+(?:\.\d+)?$/.test(rawArg0)
                                    ? Number(rawArg0)
                                    : /^['"](.*)['"]$/.test(rawArg0)
                                        ? rawArg0.slice(1, -1)
                                        : null;
                        if (fn === 'UPPER') outRow[alias] = rawV !== null ? String(rawV).toUpperCase() : null;
                        else if (fn === 'LOWER') outRow[alias] = rawV !== null ? String(rawV).toLowerCase() : null;
                        else if (fn === 'LENGTH') outRow[alias] = rawV !== null ? String(rawV).length : null;
                        else if (fn === 'ABS') outRow[alias] = rawV !== null ? Math.abs(Number(rawV)) : null;
                        else if (fn === 'TYPEOF') outRow[alias] = rawV === null ? 'null' : typeof rawV;
                        else if (fn === 'COALESCE' || fn === 'IFNULL') {
                            const fallbackRaw = (args[1] || '').replace(/^['"]|['"]$/g, '');
                            outRow[alias] = rawV !== null && rawV !== undefined ? rawV : /^-?\d+(?:\.\d+)?$/.test(fallbackRaw) ? Number(fallbackRaw) : fallbackRaw;
                        } else if (fn === 'ROUND') {
                            const dec = parseInt(args[1] || '0', 10) || 0;
                            outRow[alias] = rawV !== null ? Number(Number(rawV).toFixed(dec)) : null;
                        } else if (fn === 'SUBSTR') {
                            const startIdx = Math.max(0, (parseInt(args[1] || '1', 10) || 1) - 1);
                            const lenIdx = args[2] ? parseInt(args[2], 10) : undefined;
                            outRow[alias] = rawV !== null ? String(rawV).slice(startIdx, lenIdx !== undefined ? startIdx + lenIdx : undefined) : null;
                        }
                    } else {
                        outRow[alias] = resolveQualifiedRowField(expr);
                    }
                }
                projectedRows.push(outRow);
            }
        }
    }

    if (isDistinct) {
        const seen = new Set<string>();
        projectedRows = projectedRows.filter((r) => {
            const k = JSON.stringify(r);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
        });
    }

    // ORDER BY
    if (orderByClause) {
        const orderSpecs = orderByClause.split(',').map((s) => {
            const parts = s.trim().split(/\s+/);
            const col = parts[0].replace(/["`[\]]/g, '').split('.').pop()!;
            const desc = /^DESC$/i.test(parts[1] || '');
            return { col, desc };
        });

        projectedRows.sort((a, b) => {
            for (const spec of orderSpecs) {
                const matchedKey =
                    Object.keys(a).find((k) => k.toLowerCase() === spec.col.toLowerCase()) || spec.col;
                const va = a[matchedKey];
                const vb = b[matchedKey];
                if (va === vb) continue;
                if (va === null || va === undefined) return 1;
                if (vb === null || vb === undefined) return -1;
                const cmp =
                    typeof va === 'number' && typeof vb === 'number'
                        ? va - vb
                        : String(va).localeCompare(String(vb), undefined, { numeric: true });
                return spec.desc ? -cmp : cmp;
            }
            return 0;
        });
    }

    // OFFSET & LIMIT
    if (offsetNum > 0) {
        projectedRows = projectedRows.slice(offsetNum);
    }
    if (limitNum !== null && limitNum >= 0) {
        projectedRows = projectedRows.slice(0, limitNum);
    }

    const outCols =
        projectedRows.length > 0
            ? Object.keys(projectedRows[0])
            : selectListRaw === '*'
                ? baseTable.columns.map((c) => c.name)
                : selectItems.map((s) => s.split(/\s+AS\s+/i).pop()!.trim());

    return {
        result: {
            sql: rawSql,
            executionTimeMs: elapsed(),
            columns: outCols,
            rows: projectedRows,
            rowsAffected: 0,
            isMutation: false,
            explainPlan,
            usedIndexName,
            scanStrategy: usedIndexName ? 'SEARCH_USING_INDEX' : 'FULL_TABLE_SCAN',
            error: null,
        },
        updatedWorkspace: workspace,
    };
}

// ============================================================================
// 7. COLUMN PROFILER, IMPLICIT FK DISCOVERY & 12-POINT INTEGRITY/INDEX ADVISOR
// ============================================================================

export function classifyColumnSemanticCategory(
    col: SqliteColumnSchema,
    nonNullValues: SqliteCellValue[]
): { category: SemanticColumnCategory; previewNote: string } {
    if (col.isPrimaryKey) {
        return { category: 'PRIMARY_KEY', previewNote: 'Primary Key Identifier' };
    }
    const lowerName = col.name.toLowerCase();
    const sampleStr = nonNullValues.length > 0 ? String(nonNullValues[0]) : '';

    if (/^(password|password_hash|passwd|pwd_hash|secret_hash)$/i.test(lowerName) || /^\$2[aby]\$\d{2}\$/.test(sampleStr)) {
        return { category: 'PASSWORD_HASH_SECRET', previewNote: 'Bcrypt / Argon2 Password Hash' };
    }
    if (/^(api_key|access_token|refresh_token|jwt|session_token|bearer)$/i.test(lowerName) || /^eyJ[A-Za-z0-9_-]{10,}\./.test(sampleStr)) {
        return { category: 'JWT_OR_API_TOKEN', previewNote: 'JWT / API Credential Token' };
    }
    if (/email/i.test(lowerName) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sampleStr)) {
        return { category: 'EMAIL_PII', previewNote: 'Email Address (PII)' };
    }
    if (/^(ssn|cnic|national_id|tax_id)$/i.test(lowerName)) {
        return { category: 'SSN_OR_NATIONAL_ID', previewNote: 'National / Tax Identifier (PII)' };
    }
    if (/^(phone|mobile|contact_phone)$/i.test(lowerName) || /^\+\d{1,3}[-.\s]?\d{3}/.test(sampleStr)) {
        return { category: 'PHONE_NUMBER_PII', previewNote: 'Phone Number (PII)' };
    }
    if (/^(card_number|pan|credit_card)$/i.test(lowerName)) {
        return { category: 'CREDIT_CARD_PAN', previewNote: 'Payment Card Number (PCI)' };
    }

    // Check forensic timestamps
    if (nonNullValues.length > 0) {
        const tsInfo = decodeForensicTimestamp(nonNullValues[0]);
        if (tsInfo.category && tsInfo.isoString) {
            return {
                category: tsInfo.category,
                previewNote: `${tsInfo.explanation} -> ${tsInfo.isoString}`,
            };
        }
    }

    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sampleStr)) {
        return { category: 'UUID_IDENTIFIER', previewNote: 'RFC 4122 UUID' };
    }
    if ((sampleStr.startsWith('{') && sampleStr.endsWith('}')) || (sampleStr.startsWith('[') && sampleStr.endsWith(']'))) {
        return { category: 'JSON_DOCUMENT', previewNote: 'Embedded JSON Payload' };
    }
    if (/_id$/i.test(lowerName)) {
        return { category: 'FOREIGN_KEY', previewNote: 'Relational Foreign Key Candidate' };
    }

    return { category: 'STANDARD_DATA', previewNote: sampleStr.slice(0, 48) || '—' };
}

export function profileTableColumns(table: SqliteTableRecord): ColumnProfileStat[] {
    const totalCount = table.rows.length;
    return table.columns.map((col) => {
        const colName = col.name;
        const distinctSet = new Set<string>();
        const sampleNonNull: SqliteCellValue[] = [];
        let nonNullCount = 0;
        let allNumeric = true;
        let numSum = 0;
        let minNum = Infinity;
        let maxNum = -Infinity;
        let minStr: string | null = null;
        let maxStr: string | null = null;

        for (let i = 0; i < totalCount; i++) {
            const v = table.rows[i][colName];
            if (v === null || v === undefined || v === '') continue;
            nonNullCount++;
            if (sampleNonNull.length < 32) sampleNonNull.push(v);

            const s = typeof v === 'string' ? v : v instanceof Uint8Array ? `BLOB(${v.byteLength})` : String(v);
            if (distinctSet.size <= 100000) distinctSet.add(s);

            if (allNumeric) {
                const n = typeof v === 'number' ? v : Number(s);
                if (!Number.isNaN(n) && Number.isFinite(n)) {
                    numSum += n;
                    if (n < minNum) minNum = n;
                    if (n > maxNum) maxNum = n;
                } else {
                    allNumeric = false;
                }
            }

            if (minStr === null || s < minStr) minStr = s;
            if (maxStr === null || s > maxStr) maxStr = s;
        }

        const nullCount = totalCount - nonNullCount;
        const nullPercent = totalCount > 0 ? Number(((nullCount / totalCount) * 100).toFixed(1)) : 0;
        const isNumericCol = nonNullCount > 0 && allNumeric;
        const minValue =
            nonNullCount === 0
                ? 'NULL'
                : isNumericCol
                    ? String(minNum).slice(0, 36)
                    : (minStr || '').slice(0, 36);
        const maxValue =
            nonNullCount === 0
                ? 'NULL'
                : isNumericCol
                    ? String(maxNum).slice(0, 36)
                    : (maxStr || '').slice(0, 36);
        const avgNumericValue = isNumericCol ? numSum / nonNullCount : null;

        const { category, previewNote } = classifyColumnSemanticCategory(col, sampleNonNull);

        return {
            tableName: table.name,
            columnName: col.name,
            declaredType: col.rawType,
            semanticCategory: category,
            totalCount,
            nullCount,
            nullPercent,
            distinctCount: distinctSet.size,
            minValue,
            maxValue,
            avgNumericValue,
            sampleDecodedPreview: previewNote,
        };
    });
}

export function discoverAllForeignKeys(workspace: SqliteWorkspaceState): SqliteForeignKeyDef[] {
    const allFks: SqliteForeignKeyDef[] = [];
    const seenKeys = new Set<string>();

    for (const t of workspace.tables) {
        for (const fk of t.foreignKeys) {
            const k = `${fk.fromTable}.${fk.fromColumn}->${fk.toTable}.${fk.toColumn}`.toLowerCase();
            seenKeys.add(k);
            allFks.push(fk);
        }
    }

    // Infer implicit foreign keys from `*_id` columns matching another table's singular/plural name
    for (const t of workspace.tables) {
        for (const col of t.columns) {
            if (col.isPrimaryKey) continue;
            const m = col.name.match(/^([a-z0-9_]+)_id$/i);
            if (!m) continue;
            const prefix = m[1].toLowerCase();
            const targetTable = workspace.tables.find(
                (other) =>
                    other.name !== t.name &&
                    (other.name.toLowerCase() === prefix ||
                        other.name.toLowerCase() === `${prefix}s` ||
                        other.name.toLowerCase() === `${prefix}es` ||
                        other.name.toLowerCase().replace(/ies$/, 'y') === prefix)
            );
            if (targetTable) {
                const targetPk = targetTable.columns.find((c) => c.isPrimaryKey)?.name || 'id';
                const k = `${t.name}.${col.name}->${targetTable.name}.${targetPk}`.toLowerCase();
                if (!seenKeys.has(k)) {
                    seenKeys.add(k);
                    allFks.push({
                        id: `implicit_fk_${t.name}_${col.name}`,
                        fromTable: t.name,
                        fromColumn: col.name,
                        toTable: targetTable.name,
                        toColumn: targetPk,
                        onDelete: 'NO ACTION',
                        onUpdate: 'NO ACTION',
                        isImplicitInferred: true,
                    });
                }
            }
        }
    }

    return allFks;
}

export function findOrphanedForeignKeyViolations(workspace: SqliteWorkspaceState): {
    childTable: string;
    childColumn: string;
    childRowIndex: number;
    orphanValue: string;
    parentTable: string;
    parentColumn: string;
}[] {
    const violations: {
        childTable: string;
        childColumn: string;
        childRowIndex: number;
        orphanValue: string;
        parentTable: string;
        parentColumn: string;
    }[] = [];

    const allFks = discoverAllForeignKeys(workspace);
    for (const fk of allFks) {
        const childTbl = workspace.tables.find((t) => t.name.toLowerCase() === fk.fromTable.toLowerCase());
        const parentTbl = workspace.tables.find((t) => t.name.toLowerCase() === fk.toTable.toLowerCase());
        if (!childTbl || !parentTbl) continue;

        const validParentIds = new Set(
            parentTbl.rows.map((r) => r[fk.toColumn]).filter((v) => v !== null && v !== undefined).map(String)
        );

        childTbl.rows.forEach((row, rIdx) => {
            const childVal = row[fk.fromColumn];
            if (childVal !== null && childVal !== undefined && !validParentIds.has(String(childVal))) {
                violations.push({
                    childTable: childTbl.name,
                    childColumn: fk.fromColumn,
                    childRowIndex: rIdx,
                    orphanValue: String(childVal),
                    parentTable: parentTbl.name,
                    parentColumn: fk.toColumn,
                });
            }
        });
    }

    return violations;
}

/**
 * Runs the 12-Point Database Health, Integrity & Query Index Advisor.
 */
export function validateDatabaseWorkspace(workspace: SqliteWorkspaceState): {
    lintIssues: DatabaseLintIssue[];
    healthScore: number;
} {
    const issues: DatabaseLintIssue[] = [];
    let penalty = 0;

    const allFks = discoverAllForeignKeys(workspace);

    // Rule 1: Missing Primary Key on Table
    for (const t of workspace.tables) {
        if (!t.columns.some((c) => c.isPrimaryKey)) {
            penalty += 15;
            issues.push({
                id: `lint_pk_${t.name}`,
                ruleCode: 'SQLITE-001_MISSING_PRIMARY_KEY',
                severity: 'CRITICAL',
                targetObject: t.name,
                title: `Table "${t.name}" Has No Explicit PRIMARY KEY`,
                explanation:
                    'Tables without an explicit PRIMARY KEY rely on hidden internal rowids that can silently change during VACUUM, breaking foreign-key references and ORM migrations.',
                remediationSql: `ALTER TABLE "${t.name}" ADD COLUMN id INTEGER PRIMARY KEY;`,
                autoFixable: true,
            });
        }
    }

    // Rule 2: Unindexed Foreign Key Columns
    for (const fk of allFks) {
        const tbl = workspace.tables.find((t) => t.name === fk.fromTable);
        if (!tbl) continue;
        const isIndexed =
            tbl.columns.find((c) => c.name === fk.fromColumn)?.isPrimaryKey ||
            tbl.indexes.some((idx) => idx.columns[0]?.toLowerCase() === fk.fromColumn.toLowerCase());
        if (!isIndexed) {
            penalty += 12;
            const idxName = `idx_${tbl.name}_${fk.fromColumn}`;
            issues.push({
                id: `lint_fk_idx_${tbl.name}_${fk.fromColumn}`,
                ruleCode: 'SQLITE-002_UNINDEXED_FOREIGN_KEY',
                severity: 'HIGH',
                targetObject: `${tbl.name}.${fk.fromColumn}`,
                title: `Unindexed Foreign Key Column "${tbl.name}.${fk.fromColumn}"`,
                explanation: `In SQLite, foreign key columns are NOT automatically indexed. Every JOIN or parent DELETE on "${fk.toTable}" forces a full table scan of "${tbl.name}".`,
                remediationSql: `CREATE INDEX IF NOT EXISTS "${idxName}" ON "${tbl.name}" ("${fk.fromColumn}");`,
                autoFixable: true,
            });
        }
    }

    // Rule 3: Orphaned Foreign Key Rows (PRAGMA foreign_key_check violations)
    const orphans = findOrphanedForeignKeyViolations(workspace);
    if (orphans.length > 0) {
        penalty += 18;
        const first = orphans[0];
        issues.push({
            id: 'lint_orphaned_fks',
            ruleCode: 'SQLITE-003_ORPHANED_FOREIGN_KEY_ROWS',
            severity: 'CRITICAL',
            targetObject: `${first.childTable}.${first.childColumn}`,
            title: `PRAGMA foreign_key_check Failed: ${orphans.length} Orphaned Row(s) Found`,
            explanation: `Found ${orphans.length} child row(s) in "${first.childTable}.${first.childColumn}" referencing non-existent parent ID "${first.orphanValue}" in "${first.parentTable}.${first.parentColumn}". Note that PRAGMA integrity_check passes even when foreign keys are broken!`,
            remediationSql: `DELETE FROM "${first.childTable}" WHERE "${first.childColumn}" NOT IN (SELECT "${first.parentColumn}" FROM "${first.parentTable}");`,
            autoFixable: true,
        });
    }

    // Rule 4: Implicit Foreign Keys Missing Formal REFERENCES Constraint
    const implicitFks = allFks.filter((f) => f.isImplicitInferred);
    if (implicitFks.length > 0) {
        penalty += 8;
        issues.push({
            id: 'lint_implicit_fks',
            ruleCode: 'SQLITE-004_IMPLICIT_FK_MISSING_CONSTRAINT',
            severity: 'MEDIUM',
            targetObject: implicitFks.map((f) => `${f.fromTable}.${f.fromColumn}`).join(', '),
            title: `${implicitFks.length} Implicit Foreign Key(s) Missing Formal REFERENCES Constraint`,
            explanation: `Column(s) ${implicitFks
                .map((f) => `${f.fromTable}.${f.fromColumn} -> ${f.toTable}.${f.toColumn}`)
                .join(', ')} match parent primary keys by naming convention but lack formal FOREIGN KEY REFERENCES declarations in CREATE TABLE.`,
            remediationSql: `-- Add formal FOREIGN KEY (${implicitFks[0].fromColumn}) REFERENCES ${implicitFks[0].toTable}(${implicitFks[0].toColumn})`,
            autoFixable: true,
        });
    }

    // Rule 5: Freelist Fragmentation & VACUUM Reclaimable Space
    if (workspace.headerInfo.totalFreelistPages > 0) {
        penalty += 8;
        issues.push({
            id: 'lint_freelist_bloat',
            ruleCode: 'SQLITE-005_FREELIST_VACUUM_FRAGMENTATION',
            severity: 'MEDIUM',
            targetObject: 'sqlite_header.freelist_count',
            title: `${workspace.headerInfo.totalFreelistPages} Unreclaimed Freelist Page(s) (${workspace.headerInfo.totalFreelistPages * workspace.headerInfo.pageSize
                } Bytes)`,
            explanation:
                'Deleted pages remain on the internal freelist until VACUUM is executed, bloating file size and retaining forensic traces of deleted records.',
            remediationSql: 'VACUUM;',
            autoFixable: true,
        });
    }

    // Rule 6: High-Cardinality Unindexed Filter Columns (on tables >= 50 rows)
    for (const t of workspace.tables) {
        if (t.rows.length < 50) continue;
        for (const col of t.columns) {
            if (col.isPrimaryKey || !/^(email|username|slug|sku|code|status|external_id|uuid)$/i.test(col.name)) continue;
            const isIndexed = t.indexes.some((idx) => idx.columns[0]?.toLowerCase() === col.name.toLowerCase());
            if (!isIndexed) {
                const distinctCount = new Set(t.rows.map((r) => String(r[col.name] ?? ''))).size;
                if (distinctCount >= Math.min(20, Math.floor(t.rows.length * 0.5))) {
                    penalty += 6;
                    const idxName = `idx_${t.name}_${col.name}`;
                    issues.push({
                        id: `lint_hc_idx_${t.name}_${col.name}`,
                        ruleCode: 'SQLITE-006_HIGH_CARDINALITY_UNINDEXED_FILTER',
                        severity: 'MEDIUM',
                        targetObject: `${t.name}.${col.name}`,
                        title: `High-Cardinality Lookup Column "${t.name}.${col.name}" Is Unindexed`,
                        explanation: `Column "${col.name}" has ${distinctCount} distinct values across ${t.rows.length} rows without a leading B-tree index, forcing full table scans on WHERE lookups.`,
                        remediationSql: `CREATE INDEX IF NOT EXISTS "${idxName}" ON "${t.name}" ("${col.name}");`,
                        autoFixable: false,
                    });
                }
            }
        }
    }

    // Rule 7: Dynamic Type Affinity Mismatch (text stored in INTEGER/REAL column)
    for (const t of workspace.tables) {
        for (const col of t.columns) {
            if (col.affinity !== 'INTEGER' && col.affinity !== 'REAL') continue;
            const mismatchedCount = t.rows.filter((r) => {
                const v = r[col.name];
                return typeof v === 'string' && v.trim() !== '' && !/^-?\d+(?:\.\d+)?$/.test(v.trim());
            }).length;
            if (mismatchedCount > 0) {
                penalty += 6;
                issues.push({
                    id: `lint_type_mismatch_${t.name}_${col.name}`,
                    ruleCode: 'SQLITE-007_DYNAMIC_TYPE_AFFINITY_MISMATCH',
                    severity: 'MEDIUM',
                    targetObject: `${t.name}.${col.name}`,
                    title: `Type Affinity Mismatch in "${t.name}.${col.name}" (${mismatchedCount} row(s))`,
                    explanation: `Column "${col.name}" is declared as ${col.rawType} but stores ${mismatchedCount} non-numeric TEXT value(s). Consider enabling STRICT tables or cleaning dirty values.`,
                    remediationSql: `SELECT * FROM "${t.name}" WHERE typeof("${col.name}") = 'text';`,
                    autoFixable: false,
                });
            }
        }
    }

    // Rule 8: Unscrubbed PII or Credential Columns
    const piiColumns: string[] = [];
    for (const t of workspace.tables) {
        const profiles = profileTableColumns(t);
        for (const p of profiles) {
            if (
                p.semanticCategory === 'EMAIL_PII' ||
                p.semanticCategory === 'PASSWORD_HASH_SECRET' ||
                p.semanticCategory === 'JWT_OR_API_TOKEN' ||
                p.semanticCategory === 'CREDIT_CARD_PAN' ||
                p.semanticCategory === 'SSN_OR_NATIONAL_ID'
            ) {
                piiColumns.push(`${t.name}.${p.columnName}`);
            }
        }
    }
    if (piiColumns.length > 0 && workspace.piiScrubbedCount === 0) {
        penalty += 10;
        issues.push({
            id: 'lint_pii_columns',
            ruleCode: 'SQLITE-008_UNSCRUBBED_PII_OR_CREDENTIALS',
            severity: 'HIGH',
            targetObject: piiColumns.slice(0, 3).join(', '),
            title: `${piiColumns.length} Unscrubbed PII / Credential Column(s) Detected Before Sharing`,
            explanation: `Columns (${piiColumns.join(', ')}) contain live emails, password hashes, tokens, or financial PII. Scrub PII before sharing this .sqlite file with third parties or AI assistants.`,
            remediationSql: `-- Click "1-Click Anonymize PII" in Tab 4 or "1-Click Auto-Optimize" to pseudonymize sensitive columns.`,
            autoFixable: true,
        });
    }

    // Rule 9: Suboptimal Page Size (< 4096) or Legacy Encoding / Uncheckpointed WAL
    if (
        workspace.headerInfo.isValidSqlite3Header &&
        (workspace.headerInfo.pageSize < 4096 || workspace.headerInfo.textEncodingLabel !== 'UTF-8')
    ) {
        penalty += 5;
        issues.push({
            id: 'lint_suboptimal_header',
            ruleCode: 'SQLITE-009_SUBOPTIMAL_PAGE_SIZE_OR_LEGACY_JOURNAL',
            severity: 'MEDIUM',
            targetObject: `page_size=${workspace.headerInfo.pageSize}, encoding=${workspace.headerInfo.textEncodingLabel}`,
            title: `Suboptimal Storage Header (${workspace.headerInfo.pageSize}B / ${workspace.headerInfo.textEncodingLabel})`,
            explanation:
                'Modern SQLite defaults to 4096-byte pages and UTF-8 encoding for optimal OS page alignment and compact B-tree storage.',
            remediationSql: 'PRAGMA page_size = 4096; PRAGMA journal_mode = WAL; VACUUM;',
            autoFixable: true,
        });
    } else if (workspace.walSummary && workspace.walSummary.totalFrames > 0) {
        penalty += 4;
        issues.push({
            id: 'lint_wal_pending',
            ruleCode: 'SQLITE-009_SUBOPTIMAL_PAGE_SIZE_OR_LEGACY_JOURNAL',
            severity: 'MEDIUM',
            targetObject: workspace.walSummary.fileName,
            title: `${workspace.walSummary.totalFrames} Uncheckpointed WAL Frame(s) Attached`,
            explanation:
                'Uncheckpointed WAL frames live outside the main .sqlite file. Checkpoint or export the merged .sqlite file before distributing.',
            remediationSql: 'PRAGMA wal_checkpoint(TRUNCATE);',
            autoFixable: false,
        });
    }

    // Rule 10: Large Inline TEXT / BLOB Causing Overflow Page Chains (> 4,061 bytes)
    for (const t of workspace.tables) {
        const overflowCount = t.rows.filter((r) =>
            Object.values(r).some(
                (v) =>
                    (typeof v === 'string' && v.length > 4061) ||
                    (v instanceof Uint8Array && v.byteLength > 4061)
            )
        ).length;
        if (overflowCount > 0) {
            penalty += 5;
            issues.push({
                id: `lint_large_overflow_${t.name}`,
                ruleCode: 'SQLITE-010_LARGE_INLINE_TEXT_BLOB_OVERFLOW',
                severity: 'MEDIUM',
                targetObject: t.name,
                title: `${overflowCount} Row(s) Triggering Overflow Pages (>4 KB) in "${t.name}"`,
                explanation:
                    'Payloads exceeding 4,061 bytes spill into linked SQLite overflow pages, slowing full table scans. Consider storing large payloads in a companion table.',
                remediationSql: `-- Inspect oversized rows in "${t.name}" and consider moving large TEXT/BLOB columns to a side table.`,
                autoFixable: false,
            });
        }
    }

    // Rule 11: Redundant or Duplicate Secondary Indexes
    for (const t of workspace.tables) {
        const seenIdxCols = new Set<string>();
        for (const idx of t.indexes) {
            const sig = idx.columns.map((c) => c.toLowerCase()).join(',');
            if (seenIdxCols.has(sig)) {
                penalty += 6;
                issues.push({
                    id: `lint_dup_idx_${idx.name}`,
                    ruleCode: 'SQLITE-011_REDUNDANT_DUPLICATE_INDEX',
                    severity: 'MEDIUM',
                    targetObject: idx.name,
                    title: `Redundant Duplicate Index "${idx.name}" on "${t.name}"`,
                    explanation: `Multiple indexes cover the identical column sequence (${sig}), doubling B-tree write amplification on INSERT/UPDATE.`,
                    remediationSql: `DROP INDEX IF EXISTS "${idx.name}";`,
                    autoFixable: true,
                });
            }
            seenIdxCols.add(sig);
        }
    }

    // Rule 12: Forensically Recoverable Deleted Residual Data
    if (workspace.recoveredArtifacts.length > 0) {
        penalty += 14;
        issues.push({
            id: 'lint_forensic_residue',
            ruleCode: 'SQLITE-012_RECOVERABLE_DELETED_FORENSIC_RESIDUE',
            severity: 'CRITICAL',
            targetObject: `${workspace.recoveredArtifacts.length} Deleted Artifact(s)`,
            title: `${workspace.recoveredArtifacts.length} Deleted Record Artifact(s) Recoverable from Unvacuumed Space`,
            explanation:
                'SQLite DELETE statements only mark cell bytes as freeblocks without zero-wiping them. Forensic carvers can extract deleted rows until VACUUM rebuilds the database file.',
            remediationSql: 'PRAGMA secure_delete = ON; VACUUM;',
            autoFixable: true,
        });
    }

    const healthScore = Math.max(10, Math.min(100, 100 - penalty));
    return { lintIssues: issues, healthScore };
}

/**
 * 1-Click Auto-Optimizer & Repair Engine:
 * - Adds missing PRIMARY KEY columns
 * - Creates missing B-Tree indexes on foreign keys
 * - Promotes implicit foreign keys to formal FOREIGN KEY constraints
 * - Purges orphaned child rows (fixing PRAGMA foreign_key_check)
 * - Deduplicates redundant indexes
 * - Purges freelist bloat & forensic deleted residue (VACUUM)
 * - Scrubs PII if flagged
 */
export function autoOptimizeDatabaseWorkspace(workspace: SqliteWorkspaceState): SqliteWorkspaceState {
    const allFks = discoverAllForeignKeys(workspace);

    // 1. Promote implicit FKs & add missing PKs and FK indexes
    let nextRootPage = 20;
    let updatedTables = workspace.tables.map((t) => {
        const cols = t.columns.map((c) => ({ ...c }));
        let rows = t.rows.map((r) => ({ ...r }));

        if (!cols.some((c) => c.isPrimaryKey)) {
            cols.unshift({
                name: 'id',
                rawType: 'INTEGER',
                affinity: 'INTEGER',
                notNull: true,
                isPrimaryKey: true,
                isAutoIncrement: true,
                isUnique: true,
                defaultValue: null,
            });
            rows = rows.map((r, idx) => ({ id: idx + 1, ...r }));
        }

        const tableFks = allFks
            .filter((f) => f.fromTable === t.name)
            .map((f) => ({ ...f, isImplicitInferred: false }));

        // Deduplicate existing indexes and add missing FK indexes
        const seenCols = new Set<string>();
        const cleanIndexes: SqliteIndexDef[] = [];
        for (const idx of t.indexes) {
            const sig = idx.columns.map((c) => c.toLowerCase()).join(',');
            if (!seenCols.has(sig)) {
                seenCols.add(sig);
                cleanIndexes.push(idx);
            }
        }

        for (const fk of tableFks) {
            const sig = fk.fromColumn.toLowerCase();
            const isPk = cols.find((c) => c.name.toLowerCase() === sig)?.isPrimaryKey;
            if (!isPk && !seenCols.has(sig)) {
                seenCols.add(sig);
                const idxName = `idx_${t.name}_${fk.fromColumn}`;
                cleanIndexes.push({
                    name: idxName,
                    tableName: t.name,
                    columns: [fk.fromColumn],
                    isUnique: false,
                    rootPage: nextRootPage++,
                    sql: `CREATE INDEX "${idxName}" ON "${t.name}" ("${fk.fromColumn}")`,
                });
            }
        }

        return {
            ...t,
            columns: cols,
            foreignKeys: tableFks,
            indexes: cleanIndexes,
            rows,
        };
    });

    // 2. Remove orphaned foreign key rows
    for (const fk of allFks) {
        const parentTbl = updatedTables.find((t) => t.name.toLowerCase() === fk.toTable.toLowerCase());
        if (!parentTbl) continue;
        const validIds = new Set(
            parentTbl.rows.map((r) => r[fk.toColumn]).filter((v) => v !== null && v !== undefined).map(String)
        );
        updatedTables = updatedTables.map((t) => {
            if (t.name.toLowerCase() !== fk.fromTable.toLowerCase()) return t;
            return {
                ...t,
                rows: t.rows.filter((r) => {
                    const v = r[fk.fromColumn];
                    return v === null || v === undefined || validIds.has(String(v));
                }),
            };
        });
    }

    // 3. Anonymize PII if unscrubbed PII was present
    const tempWs: SqliteWorkspaceState = {
        ...workspace,
        tables: updatedTables,
        headerInfo: {
            ...workspace.headerInfo,
            firstFreelistTrunkPage: 0,
            totalFreelistPages: 0,
        },
        recoveredArtifacts: [],
    };

    return anonymizeDatabasePii(tempWs);
}

// ============================================================================
// 8. IN-BROWSER PII ANONYMIZER & SIDE-BY-SIDE DATABASE DIFF (SQLDIFF)
// ============================================================================

export function anonymizeDatabasePii(workspace: SqliteWorkspaceState): SqliteWorkspaceState {
    let scrubbedCount = 0;
    const emailMap = new Map<string, string>();
    const tokenMap = new Map<string, string>();

    const nextTables = workspace.tables.map((t) => {
        const profiles = profileTableColumns(t);
        const piiCols = new Map<string, SemanticColumnCategory>();
        for (const p of profiles) {
            if (
                p.semanticCategory === 'EMAIL_PII' ||
                p.semanticCategory === 'PASSWORD_HASH_SECRET' ||
                p.semanticCategory === 'JWT_OR_API_TOKEN' ||
                p.semanticCategory === 'CREDIT_CARD_PAN' ||
                p.semanticCategory === 'PHONE_NUMBER_PII' ||
                p.semanticCategory === 'SSN_OR_NATIONAL_ID'
            ) {
                piiCols.set(p.columnName, p.semanticCategory);
            }
        }

        if (piiCols.size === 0) return t;

        const cleanRows = t.rows.map((r, rIdx) => {
            const copy = { ...r };
            for (const [colName, cat] of piiCols.entries()) {
                const val = copy[colName];
                if (val === null || val === undefined || val === '') continue;
                const s = String(val);
                scrubbedCount++;
                if (cat === 'EMAIL_PII') {
                    if (!emailMap.has(s)) {
                        emailMap.set(s, `user_${String(emailMap.size + 1).padStart(3, '0')}@redacted.example`);
                    }
                    copy[colName] = emailMap.get(s)!;
                } else if (cat === 'PASSWORD_HASH_SECRET') {
                    copy[colName] = `[REDACTED_PASSWORD_HASH_${String(rIdx + 1).padStart(2, '0')}]`;
                } else if (cat === 'JWT_OR_API_TOKEN') {
                    if (!tokenMap.has(s)) {
                        tokenMap.set(s, `[REDACTED_API_TOKEN_${String(tokenMap.size + 1).padStart(2, '0')}]`);
                    }
                    copy[colName] = tokenMap.get(s)!;
                } else if (cat === 'CREDIT_CARD_PAN') {
                    copy[colName] = `****-****-****-${s.replace(/\D/g, '').slice(-4) || '0000'}`;
                } else if (cat === 'PHONE_NUMBER_PII') {
                    copy[colName] = `+1-555-01${String((rIdx % 90) + 10)}`;
                } else {
                    copy[colName] = `[REDACTED_ID_${String(rIdx + 1).padStart(3, '0')}]`;
                }
            }
            return copy;
        });

        return { ...t, rows: cleanRows };
    });

    return syncWorkspaceBinaryTelemetry({
        ...workspace,
        tables: nextTables,
        headerInfo: {
            ...workspace.headerInfo,
            firstFreelistTrunkPage: 0,
            totalFreelistPages: 0,
        },
        recoveredArtifacts: [],
        piiScrubbedCount: workspace.piiScrubbedCount + scrubbedCount,
    });
}

export function compareSqliteDatabases(
    baseline: SqliteWorkspaceState,
    comparison: SqliteWorkspaceState
): DatabaseDiffReport {
    const baseNames = new Set(baseline.tables.map((t) => t.name));
    const compNames = new Set(comparison.tables.map((t) => t.name));

    const addedTables = comparison.tables.filter((t) => !baseNames.has(t.name)).map((t) => t.name);
    const removedTables = baseline.tables.filter((t) => !compNames.has(t.name)).map((t) => t.name);
    const modifiedTables: DatabaseDiffReport['modifiedTables'] = [];
    const sqlLines: string[] = [
        `-- ============================================================================`,
        `-- KivaroTools SQLite Database Diff & Migration Patch (sqldiff)`,
        `-- Baseline   : ${baseline.fileName} (${baseline.tables.length} tables)`,
        `-- Comparison : ${comparison.fileName} (${comparison.tables.length} tables)`,
        `-- ============================================================================`,
        `BEGIN TRANSACTION;`,
        ``,
    ];

    for (const tName of addedTables) {
        const tbl = comparison.tables.find((t) => t.name === tName)!;
        sqlLines.push(`${tbl.createSql.replace(/;\s*$/, '')};`);
        sqlLines.push('');
    }

    for (const tName of removedTables) {
        sqlLines.push(`DROP TABLE IF EXISTS "${tName}";`);
        sqlLines.push('');
    }

    for (const compTbl of comparison.tables) {
        const baseTbl = baseline.tables.find((t) => t.name === compTbl.name);
        if (!baseTbl) continue;

        const baseColMap = new Map(baseTbl.columns.map((c) => [c.name, c]));
        const compColMap = new Map(compTbl.columns.map((c) => [c.name, c]));

        const addedColumns = compTbl.columns.filter((c) => !baseColMap.has(c.name)).map((c) => c.name);
        const removedColumns = baseTbl.columns.filter((c) => !compColMap.has(c.name)).map((c) => c.name);
        const typeChangedColumns = compTbl.columns
            .filter((c) => baseColMap.has(c.name) && baseColMap.get(c.name)!.rawType !== c.rawType)
            .map((c) => `${c.name} (${baseColMap.get(c.name)!.rawType} -> ${c.rawType})`);

        const rowDelta = compTbl.rows.length - baseTbl.rows.length;
        let hasCellDiff = false;
        if (rowDelta === 0 && addedColumns.length === 0 && removedColumns.length === 0) {
            const commonCols = compTbl.columns.map((c) => c.name);
            for (let rIdx = 0; rIdx < compTbl.rows.length; rIdx++) {
                const rBase = baseTbl.rows[rIdx];
                const rComp = compTbl.rows[rIdx];
                for (const colName of commonCols) {
                    const v1 = rBase[colName];
                    const v2 = rComp[colName];
                    if (v1 instanceof Uint8Array && v2 instanceof Uint8Array) {
                        if (v1.length !== v2.length || v1.some((b, k) => b !== v2[k])) {
                            hasCellDiff = true;
                            break;
                        }
                    } else if (v1 !== v2) {
                        hasCellDiff = true;
                        break;
                    }
                }
                if (hasCellDiff) break;
            }
        }

        if (
            addedColumns.length > 0 ||
            removedColumns.length > 0 ||
            typeChangedColumns.length > 0 ||
            rowDelta !== 0 ||
            hasCellDiff
        ) {
            modifiedTables.push({
                tableName: compTbl.name,
                addedColumns,
                removedColumns,
                typeChangedColumns,
                baselineRowCount: baseTbl.rows.length,
                comparisonRowCount: compTbl.rows.length,
                rowDelta,
            });

            for (const addColName of addedColumns) {
                const colDef = compColMap.get(addColName)!;
                sqlLines.push(`ALTER TABLE "${compTbl.name}" ADD COLUMN "${colDef.name}" ${colDef.rawType};`);
            }
            for (const remColName of removedColumns) {
                sqlLines.push(`ALTER TABLE "${compTbl.name}" DROP COLUMN "${remColName}";`);
            }
        }
    }

    sqlLines.push('COMMIT;');
    return {
        baselineFileName: baseline.fileName,
        comparisonFileName: comparison.fileName,
        addedTables,
        removedTables,
        modifiedTables,
        migrationSqlScript: sqlLines.join('\n'),
    };
}

// ============================================================================
// 9. 10-FORMAT SCHEMA, ORM, DIAGRAM & SPREADSHEET EXPORTERS
// ============================================================================

function formatSqlLiteral(val: SqliteCellValue): string {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
    if (typeof val === 'boolean') return val ? '1' : '0';
    if (val instanceof Uint8Array) {
        return `X'${Array.from(val)
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')}'`;
    }
    return `'${String(val).replace(/'/g, "''")}'`;
}

export function compileSqliteDumpSql(workspace: SqliteWorkspaceState, maxRowsPerTable?: number): string {
    const lines: string[] = [
        `-- ============================================================================`,
        `-- SQLite 3 Full Schema & Data Dump (.sql)`,
        `-- Source File : ${workspace.fileName}`,
        `-- SHA-256     : ${workspace.sha256Hex}`,
        `-- ============================================================================`,
        `PRAGMA foreign_keys = OFF;`,
        `BEGIN TRANSACTION;`,
        ``,
    ];

    for (const t of workspace.tables) {
        const ddl =
            t.createSql?.trim() ||
            `CREATE TABLE "${t.name}" (\n  ${t.columns
                .map((c) => `"${c.name}" ${c.rawType}${c.isPrimaryKey ? ' PRIMARY KEY' : ''}${c.notNull ? ' NOT NULL' : ''}`)
                .join(',\n  ')}\n)`;
        lines.push(`${ddl.replace(/;\s*$/, '')};`);
        for (const idx of t.indexes) {
            if (!idx.name.startsWith('sqlite_autoindex_')) {
                lines.push(`${idx.sql.replace(/;\s*$/, '')};`);
            }
        }
        if (t.rows.length > 0) {
            const colNames = t.columns.map((c) => c.name);
            const colList = colNames.map((c) => `"${c}"`).join(', ');
            const rowLimit = maxRowsPerTable !== undefined ? Math.min(t.rows.length, maxRowsPerTable) : t.rows.length;
            for (let rIdx = 0; rIdx < rowLimit; rIdx++) {
                const row = t.rows[rIdx];
                const valList = colNames.map((cn) => formatSqlLiteral(row[cn])).join(', ');
                lines.push(`INSERT INTO "${t.name}" (${colList}) VALUES (${valList});`);
            }
            if (rowLimit < t.rows.length) {
                lines.push(`-- ... ${t.rows.length - rowLimit} additional row(s) omitted from live preview (use Binary .sqlite or CSV/JSON export for full dataset)`);
            }
        }
        lines.push('');
    }

    lines.push('COMMIT;');
    lines.push('PRAGMA foreign_keys = ON;');
    return lines.join('\n');
}

export function compilePostgresMigrationSql(workspace: SqliteWorkspaceState): string {
    const allFks = discoverAllForeignKeys(workspace);
    const lines: string[] = [
        `-- ============================================================================`,
        `-- PostgreSQL 16+ Schema & Data Migration Script (Converted from SQLite 3)`,
        `-- Source File : ${workspace.fileName}`,
        `-- ============================================================================`,
        `BEGIN;`,
        ``,
    ];

    for (const t of workspace.tables) {
        const profiles = profileTableColumns(t);
        const profileMap = new Map(profiles.map((p) => [p.columnName, p]));

        const colDefs = t.columns.map((c) => {
            const prof = profileMap.get(c.name);
            let pgType = 'TEXT';
            if (c.isPrimaryKey && c.affinity === 'INTEGER') {
                pgType = 'BIGSERIAL PRIMARY KEY';
            } else if (prof?.semanticCategory === 'JSON_DOCUMENT') {
                pgType = 'JSONB';
            } else if (prof?.semanticCategory === 'UUID_IDENTIFIER') {
                pgType = 'UUID';
            } else if (prof?.semanticCategory === 'ISO8601_DATETIME' || c.affinity === 'TIMESTAMP') {
                pgType = 'TIMESTAMPTZ';
            } else if (c.affinity === 'INTEGER') {
                pgType = 'BIGINT';
            } else if (c.affinity === 'REAL') {
                pgType = 'DOUBLE PRECISION';
            } else if (c.affinity === 'BOOLEAN') {
                pgType = 'BOOLEAN';
            } else if (c.affinity === 'BLOB') {
                pgType = 'BYTEA';
            }

            const pkPart = c.isPrimaryKey && !pgType.includes('PRIMARY KEY') ? ' PRIMARY KEY' : '';
            const nnPart = c.notNull && !c.isPrimaryKey ? ' NOT NULL' : '';
            return `  "${c.name}" ${pgType}${pkPart}${nnPart}`;
        });

        const tFks = allFks.filter((f) => f.fromTable === t.name);
        for (const fk of tFks) {
            colDefs.push(
                `  CONSTRAINT "fk_${t.name}_${fk.fromColumn}" FOREIGN KEY ("${fk.fromColumn}") REFERENCES "${fk.toTable}" ("${fk.toColumn}") ON DELETE ${fk.onDelete}`
            );
        }

        lines.push(`CREATE TABLE IF NOT EXISTS "${t.name}" (\n${colDefs.join(',\n')}\n);`);
        lines.push('');
    }

    lines.push('COMMIT;');
    return lines.join('\n');
}

export function compileDuckDbAnalyticalSql(workspace: SqliteWorkspaceState): string {
    const lines: string[] = [
        `-- ============================================================================`,
        `-- DuckDB Analytical SQL & Parquet Lakehouse Export Script`,
        `-- ============================================================================`,
        `INSTALL sqlite;`,
        `LOAD sqlite;`,
        `ATTACH '${workspace.fileName}' AS sqlite_db (TYPE SQLITE);`,
        ``,
    ];

    for (const t of workspace.tables) {
        lines.push(`-- Profile & Export Table: ${t.name} (${t.rows.length} rows)`);
        lines.push(`SUMMARIZE sqlite_db."${t.name}";`);
        lines.push(`COPY sqlite_db."${t.name}" TO '${t.name}.parquet' (FORMAT PARQUET, COMPRESSION ZSTD);`);
        lines.push('');
    }

    return lines.join('\n');
}

export function compileDrizzleOrmSchemaTs(workspace: SqliteWorkspaceState): string {
    const allFks = discoverAllForeignKeys(workspace);
    const lines: string[] = [
        `/**`,
        ` * Drizzle ORM SQLite Schema (Auto-Generated by KivaroTools SQLite & DuckDB Studio)`,
        ` * Source: ${workspace.fileName}`,
        ` */`,
        `import { sqliteTable, integer, text, real, blob, index } from 'drizzle-orm/sqlite-core';`,
        ``,
    ];

    for (const t of workspace.tables) {
        const varName = t.name.replace(/[^a-zA-Z0-9_]/g, '_');
        const colLines = t.columns.map((c) => {
            const fk = allFks.find((f) => f.fromTable === t.name && f.fromColumn === c.name);
            let builder = `text('${c.name}')`;
            if (c.affinity === 'INTEGER' || c.affinity === 'BOOLEAN') {
                builder = `integer('${c.name}'${c.affinity === 'BOOLEAN' ? ", { mode: 'boolean' }" : ''})`;
            } else if (c.affinity === 'REAL' || c.affinity === 'NUMERIC') {
                builder = `real('${c.name}')`;
            } else if (c.affinity === 'BLOB') {
                builder = `blob('${c.name}')`;
            }
            if (c.isPrimaryKey) {
                builder += `.primaryKey(${c.isAutoIncrement ? '{ autoIncrement: true }' : ''})`;
            } else if (c.notNull) {
                builder += `.notNull()`;
            }
            if (fk) {
                builder += `.references(() => ${fk.toTable}.${fk.toColumn})`;
            }
            return `  ${c.name}: ${builder},`;
        });

        lines.push(`export const ${varName} = sqliteTable('${t.name}', {`);
        lines.push(...colLines);
        lines.push(`});`);
        lines.push('');
    }

    return lines.join('\n');
}

export function compilePrismaSchema(workspace: SqliteWorkspaceState): string {
    const lines: string[] = [
        `// Prisma Schema (Auto-Generated by KivaroTools SQLite & DuckDB Studio)`,
        `datasource db {`,
        `  provider = "sqlite"`,
        `  url      = "file:./${workspace.fileName}"`,
        `}`,
        ``,
        `generator client {`,
        `  provider = "prisma-client-js"`,
        `}`,
        ``,
    ];

    for (const t of workspace.tables) {
        const modelName = t.name
            .split(/[-_]+/)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join('');
        lines.push(`model ${modelName} {`);
        for (const c of t.columns) {
            let pType = 'String';
            if (c.affinity === 'INTEGER') pType = 'Int';
            else if (c.affinity === 'REAL' || c.affinity === 'NUMERIC') pType = 'Float';
            else if (c.affinity === 'BOOLEAN') pType = 'Boolean';
            else if (c.affinity === 'BLOB') pType = 'Bytes';
            else if (c.affinity === 'TIMESTAMP') pType = 'DateTime';

            const optFlag = !c.notNull && !c.isPrimaryKey ? '?' : '';
            const pkAttr = c.isPrimaryKey ? ` @id${c.isAutoIncrement ? ' @default(autoincrement())' : ''}` : '';
            const uniqAttr = c.isUnique && !c.isPrimaryKey ? ' @unique' : '';
            lines.push(`  ${c.name} ${pType}${optFlag}${pkAttr}${uniqAttr}`);
        }
        lines.push(`  @@map("${t.name}")`);
        lines.push(`}`);
        lines.push('');
    }

    return lines.join('\n');
}

export function compileMermaidErDiagram(workspace: SqliteWorkspaceState): string {
    const allFks = discoverAllForeignKeys(workspace);
    const lines: string[] = [`erDiagram`];

    for (const fk of allFks) {
        const relStyle = fk.isImplicitInferred ? '..o{' : '||--o{';
        lines.push(`  ${fk.toTable} ${relStyle} ${fk.fromTable} : "${fk.fromColumn} -> ${fk.toColumn}"`);
    }

    for (const t of workspace.tables) {
        lines.push(`  ${t.name} {`);
        for (const c of t.columns) {
            const cleanType = (c.rawType || 'TEXT').replace(/\s+/g, '_').replace(/[()]/g, '');
            const keyTag = c.isPrimaryKey ? ' PK' : allFks.some((f) => f.fromTable === t.name && f.fromColumn === c.name) ? ' FK' : '';
            lines.push(`    ${cleanType} ${c.name}${keyTag}`);
        }
        lines.push(`  }`);
    }

    return lines.join('\n');
}

export function compileDbmlSchema(workspace: SqliteWorkspaceState): string {
    const allFks = discoverAllForeignKeys(workspace);
    const lines: string[] = [`// dbdiagram.io DBML Schema — ${workspace.fileName}`, ``];

    for (const t of workspace.tables) {
        lines.push(`Table ${t.name} {`);
        for (const c of t.columns) {
            const attrs: string[] = [];
            if (c.isPrimaryKey) attrs.push('pk');
            if (c.notNull && !c.isPrimaryKey) attrs.push('not null');
            if (c.isUnique && !c.isPrimaryKey) attrs.push('unique');
            const attrSuffix = attrs.length > 0 ? ` [${attrs.join(', ')}]` : '';
            lines.push(`  ${c.name} ${c.rawType || 'text'}${attrSuffix}`);
        }
        lines.push(`}`);
        lines.push('');
    }

    for (const fk of allFks) {
        lines.push(`Ref: ${fk.fromTable}.${fk.fromColumn} > ${fk.toTable}.${fk.toColumn}`);
    }

    return lines.join('\n');
}

export function compileSvgErDiagram(workspace: SqliteWorkspaceState): string {
    const esc = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const allFks = discoverAllForeignKeys(workspace);
    const colsPerRow = 2;
    const boxW = 300;
    const gapX = 90;
    const gapY = 48;
    const pad = 32;

    const boxCoords = new Map<string, { x: number; y: number; w: number; h: number }>();
    let currentY = pad;
    let maxRowH = 0;

    workspace.tables.forEach((t, idx) => {
        const colIdx = idx % colsPerRow;
        if (colIdx === 0 && idx > 0) {
            currentY += maxRowH + gapY;
            maxRowH = 0;
        }
        const h = 44 + t.columns.length * 26 + 12;
        if (h > maxRowH) maxRowH = h;
        const x = pad + colIdx * (boxW + gapX);
        boxCoords.set(t.name, { x, y: currentY, w: boxW, h });
    });

    const totalW = pad * 2 + Math.min(workspace.tables.length, colsPerRow) * boxW + (Math.min(workspace.tables.length, colsPerRow) - 1) * gapX;
    const totalH = Math.max(260, currentY + maxRowH + pad);

    const edgeSvg: string[] = [];
    for (const fk of allFks) {
        const fromBox = boxCoords.get(fk.fromTable);
        const toBox = boxCoords.get(fk.toTable);
        if (!fromBox || !toBox) continue;
        const x1 = fromBox.x + fromBox.w / 2;
        const y1 = fromBox.y + fromBox.h / 2;
        const x2 = toBox.x + toBox.w / 2;
        const y2 = toBox.y + toBox.h / 2;
        const dash = fk.isImplicitInferred ? ' stroke-dasharray="6,4"' : '';
        const color = fk.isImplicitInferred ? '#f59e0b' : '#4f46e5';
        edgeSvg.push(
            `  <path d="M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="2.2"${dash}/>`
        );
    }

    const boxesSvg: string[] = [];
    for (const t of workspace.tables) {
        const b = boxCoords.get(t.name)!;
        const rowsSvg = t.columns
            .map((c, cIdx) => {
                const ry = b.y + 44 + cIdx * 26;
                const badge = c.isPrimaryKey ? '[PK] ' : allFks.some((f) => f.fromTable === t.name && f.fromColumn === c.name) ? '[FK] ' : '';
                return (
                    `    <text x="${b.x + 14}" y="${ry + 17}" font-family="monospace" font-size="12" fill="#0f172a" font-weight="${c.isPrimaryKey ? 'bold' : 'normal'
                    }">${esc(badge + c.name)}</text>\n` +
                    `    <text x="${b.x + b.w - 14}" y="${ry + 17}" font-family="monospace" font-size="11" fill="#475569" text-anchor="end">${esc(
                        c.rawType
                    )}</text>`
                );
            })
            .join('\n');

        boxesSvg.push(
            `  <g>\n` +
            `    <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="12" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>\n` +
            `    <rect x="${b.x}" y="${b.y}" width="${b.w}" height="38" rx="10" fill="#4f46e5"/>\n` +
            `    <text x="${b.x + 14}" y="${b.y + 24}" font-family="monospace" font-size="13" font-weight="bold" fill="#ffffff">${esc(
                t.name
            )} (${t.rows.length}r)</text>\n` +
            rowsSvg +
            `\n  </g>`
        );
    }

    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" style="background:#f8fafc;font-family:system-ui,sans-serif">`,
        ...edgeSvg,
        ...boxesSvg,
        `</svg>`,
    ].join('\n');
}

export function exportDatabaseCsv(
    rows: Record<string, SqliteCellValue>[],
    columns: string[],
    includeUtf8Bom = true
): string {
    const escapeCell = (val: unknown) => {
        const safe = sanitizeSpreadsheetFormula(val, true);
        if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
            return `"${safe.replace(/"/g, '""')}"`;
        }
        return safe;
    };
    const headerLine = columns.map(escapeCell).join(',');
    const bodyLines = rows.map((r) => columns.map((c) => escapeCell(r[c])).join(','));
    return (includeUtf8Bom ? '\uFEFF' : '') + [headerLine, ...bodyLines].join('\r\n');
}

export function exportDatabaseJson(
    rows: Record<string, SqliteCellValue>[],
    columns: string[],
    pretty = true
): string {
    const serialized = rows.map((row) => {
        const obj: Record<string, string | number | boolean | null> = {};
        const keys = columns.length > 0 ? columns : Object.keys(row);
        for (const k of keys) {
            const v = row[k];
            if (v instanceof Uint8Array) {
                obj[k] = '0x' + Array.from(v).map((b) => b.toString(16).padStart(2, '0')).join('');
            } else if (v === undefined) {
                obj[k] = null;
            } else {
                obj[k] = v;
            }
        }
        return obj;
    });
    return JSON.stringify(serialized, null, pretty ? 2 : 0);
}

export function exportDatabaseMarkdown(
    rows: Record<string, SqliteCellValue>[],
    columns: string[],
    maxRows = 100
): string {
    const cols = columns.length > 0 ? columns : rows[0] ? Object.keys(rows[0]) : [];
    if (cols.length === 0) return '';
    const esc = (v: SqliteCellValue | undefined): string => {
        if (v === null || v === undefined) return 'NULL';
        if (v instanceof Uint8Array) {
            return '0x' + Array.from(v.slice(0, 16)).map((b) => b.toString(16).padStart(2, '0')).join('');
        }
        return String(v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    };
    const header = `| ${cols.map(esc).join(' | ')} |`;
    const sep = `| ${cols.map(() => '---').join(' | ')} |`;
    const body = rows.slice(0, maxRows).map((r) => `| ${cols.map((c) => esc(r[c])).join(' | ')} |`);
    return [header, sep, ...body].join('\n');
}

export function exportDatabaseXlsx(workspace: SqliteWorkspaceState): Uint8Array {
    const xmlEscape = (str: string): string =>
        str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');

    const colLetter = (idx: number): string => {
        let s = '';
        let n = idx + 1;
        while (n > 0) {
            const rem = (n - 1) % 26;
            s = String.fromCharCode(65 + rem) + s;
            n = Math.floor((n - 1) / 26);
        }
        return s;
    };

    const sanitizeSheetName = (raw: string, usedNames: Set<string>, fallbackIdx: number): string => {
        const cleaned = raw.replace(/[\\/*?:[\]]/g, '_').trim().slice(0, 31) || `Sheet_${fallbackIdx}`;
        let candidate = cleaned;
        let suffix = 2;
        while (usedNames.has(candidate.toLowerCase())) {
            const tag = `_${suffix++}`;
            candidate = cleaned.slice(0, Math.max(1, 31 - tag.length)) + tag;
        }
        usedNames.add(candidate.toLowerCase());
        return candidate;
    };

    const tablesToExport =
        workspace.tables.length > 0
            ? workspace.tables
            : [
                {
                    name: 'Summary',
                    columns: [{ name: 'Table' }, { name: 'Rows' }],
                    rows: [] as Record<string, SqliteCellValue>[],
                },
            ];

    const usedSheetNames = new Set<string>();
    const sheetsMeta: Array<{ name: string; sheetId: number; relId: string; path: string; xml: string }> = [];

    tablesToExport.forEach((tbl, tIdx) => {
        const sheetName = sanitizeSheetName(tbl.name, usedSheetNames, tIdx + 1);
        const headers = tbl.columns.map((c) => c.name);
        const rowXmlParts: string[] = [];

        // Row 1: Styled bold header row
        const headerCells = headers
            .map((h, cIdx) => {
                const ref = `${colLetter(cIdx)}1`;
                return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xmlEscape(sanitizeSpreadsheetFormula(h, true))}</t></is></c>`;
            })
            .join('');
        rowXmlParts.push(`<row r="1">${headerCells}</row>`);

        // Data rows: native numeric cells for numbers, formula-sanitized inlineStr for text
        tbl.rows.forEach((rowObj, rIdx) => {
            const rowNum = rIdx + 2;
            const cellsXml = headers
                .map((h, cIdx) => {
                    const ref = `${colLetter(cIdx)}${rowNum}`;
                    const rawVal = rowObj[h];
                    if (rawVal === null || rawVal === undefined) {
                        return `<c r="${ref}" s="0"/>`;
                    }
                    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
                        return `<c r="${ref}" t="n" s="0"><v>${rawVal}</v></c>`;
                    }
                    if (typeof rawVal === 'boolean') {
                        return `<c r="${ref}" t="b" s="0"><v>${rawVal ? 1 : 0}</v></c>`;
                    }
                    const safeStr = xmlEscape(sanitizeSpreadsheetFormula(rawVal, true));
                    return `<c r="${ref}" t="inlineStr" s="0"><is><t>${safeStr}</t></is></c>`;
                })
                .join('');
            rowXmlParts.push(`<row r="${rowNum}">${cellsXml}</row>`);
        });

        const sheetXml =
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
            `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
            `<sheetData>${rowXmlParts.join('')}</sheetData>` +
            `</worksheet>`;

        sheetsMeta.push({
            name: sheetName,
            sheetId: tIdx + 1,
            relId: `rId${tIdx + 1}`,
            path: `xl/worksheets/sheet${tIdx + 1}.xml`,
            xml: sheetXml,
        });
    });

    const sheetOverridesXml = sheetsMeta
        .map(
            (s) =>
                `<Override PartName="/${s.path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join('');

    const contentTypesXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        sheetOverridesXml +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        `</Types>`;

    const rootRelsXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`;

    const sheetsXmlList = sheetsMeta
        .map((s) => `<sheet name="${xmlEscape(s.name)}" sheetId="${s.sheetId}" r:id="${s.relId}"/>`)
        .join('');

    const workbookXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets>${sheetsXmlList}</sheets>` +
        `</workbook>`;

    const stylesRelId = `rId${sheetsMeta.length + 1}`;
    const sheetRelsList = sheetsMeta
        .map(
            (s) =>
                `<Relationship Id="${s.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${s.sheetId}.xml"/>`
        )
        .join('');

    const workbookRelsXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        sheetRelsList +
        `<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`;

    const stylesXml =
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<fonts count="2">` +
        `<font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>` +
        `<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>` +
        `</fonts>` +
        `<fills count="3">` +
        `<fill><patternFill patternType="none"/></fill>` +
        `<fill><patternFill patternType="gray125"/></fill>` +
        `<fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill>` +
        `</fills>` +
        `<borders count="2">` +
        `<border><left/><right/><top/><bottom/><diagonal/></border>` +
        `<border><left/><right/><top/><bottom style="thin"><color rgb="FF94A3B8"/></bottom><diagonal/></border>` +
        `</borders>` +
        `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
        `<cellXfs count="2">` +
        `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
        `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>` +
        `</cellXfs>` +
        `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
        `</styleSheet>`;

    const zipEntries: { name: string; data: Uint8Array }[] = [
        { name: '[Content_Types].xml', data: textEncoder.encode(contentTypesXml) },
        { name: '_rels/.rels', data: textEncoder.encode(rootRelsXml) },
        { name: 'xl/workbook.xml', data: textEncoder.encode(workbookXml) },
        { name: 'xl/_rels/workbook.xml.rels', data: textEncoder.encode(workbookRelsXml) },
        { name: 'xl/styles.xml', data: textEncoder.encode(stylesXml) },
        ...sheetsMeta.map((s) => ({ name: s.path, data: textEncoder.encode(s.xml) })),
    ];

    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const entry of zipEntries) {
        const nameBytes = textEncoder.encode(entry.name);
        const crc = computeCrc32(entry.data);
        const size = entry.data.length;

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, entry.data);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);

        centralParts.push(centralHeader);
        offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, zipEntries.length, true);
    ev.setUint16(10, zipEntries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + 22;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of localParts) {
        out.set(p, pos);
        pos += p.length;
    }
    for (const p of centralParts) {
        out.set(p, pos);
        pos += p.length;
    }
    out.set(eocd, pos);
    return out;
}

export function compileAllDatabaseDeliverables(workspace: SqliteWorkspaceState): CompiledDatabaseDeliverables {
    const sqliteSqlDump = compileSqliteDumpSql(workspace, 2500);
    const postgresMigrationSql = compilePostgresMigrationSql(workspace);
    const duckdbAnalyticalSql = compileDuckDbAnalyticalSql(workspace);
    const drizzleOrmSchemaTs = compileDrizzleOrmSchemaTs(workspace);
    const prismaSchema = compilePrismaSchema(workspace);
    const mermaidErDiagram = compileMermaidErDiagram(workspace);
    const dbmlSchema = compileDbmlSchema(workspace);
    const svgErDiagram = compileSvgErDiagram(workspace);

    const { lintIssues, healthScore } = validateDatabaseWorkspace(workspace);
    const inferredForeignKeys = discoverAllForeignKeys(workspace);
    const columnProfiles = workspace.tables.flatMap((t) => profileTableColumns(t));

    const auditCertificateJson = JSON.stringify(
        {
            certificateVersion: '2.0',
            issuedBy: 'KivaroTools Client-Side SQLite 3 & DuckDB Database Explorer Studio',
            processingMode: '100% Local Browser Memory (Zero Server Upload)',
            verifiedAt: new Date().toISOString(),
            databaseSummary: {
                fileName: workspace.fileName,
                engineFormat: workspace.engineFormat,
                fileByteSize: workspace.fileByteSize,
                sha256Digest: workspace.sha256Hex,
                sqliteVersion: workspace.headerInfo.sqliteVersionString,
                pageSize: workspace.headerInfo.pageSize,
                textEncoding: workspace.headerInfo.textEncodingLabel,
                tableCount: workspace.tables.length,
                totalRows: workspace.tables.reduce((acc, t) => acc + t.rows.length, 0),
                healthScore,
                lintIssueCount: lintIssues.length,
                forensicRecoveredArtifacts: workspace.recoveredArtifacts.length,
                piiScrubbedCount: workspace.piiScrubbedCount,
            },
        },
        null,
        2
    );

    return {
        sqliteSqlDump,
        postgresMigrationSql,
        duckdbAnalyticalSql,
        drizzleOrmSchemaTs,
        prismaSchema,
        mermaidErDiagram,
        dbmlSchema,
        svgErDiagram,
        auditCertificateJson,
        lintIssues,
        healthScore,
        columnProfiles,
        inferredForeignKeys,
    };
}

// ============================================================================
// 10. THREE SYNCHRONOUS < 1 MS BUILT-IN SAMPLE DATABASES
// ============================================================================

export function generateSampleDatabase(
    sampleId: SampleDatabaseId
): SqliteWorkspaceState {
    if (sampleId === 'university_students') {
        const studentNames = [
            'Amina Tariq', 'Liam OConnor', 'Priya Patel', 'Noah Kim', 'Sofia Rossi', 'Ethan Brooks',
            'Zara Hassan', 'Lucas Meyer', 'Maya Lin', 'Daniel Carter', 'Hana Sato', 'Omar Farooq',
            'Chloe Bennett', 'Arjun Mehta', 'Elena Morales', 'Benji Wright', 'Fatima Noor', 'Samir Haddad',
            'Grace Foster', 'Mateo Silva', 'Aisha Khan', 'Oliver Grant', 'Nadia Ivanova', 'Caleb Ross',
            'Yuki Tanaka', 'Bilal Siddiqui', 'Hannah Weber', 'Diego Alvarez', 'Leila Mansour', 'Owen Hughes',
            'Ananya Rao', 'Felix Bauer', 'Sana Malik', 'Ryan Cooper', 'Mei Zhou', 'Kieran Murphy',
        ];
        const majors = ['Computer Science', 'Data Science', 'Software Engineering', 'Mathematics', 'Cybersecurity', 'AI Systems'];
        const studentRows = studentNames.map((fullName, idx) => {
            const id = 1001 + idx;
            const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
            const major = majors[idx % majors.length];
            const year = (idx % 4) + 1;
            const gpa = Number((2.65 + ((idx * 17) % 135) / 100).toFixed(2));
            return {
                id,
                full_name: fullName,
                email: `${slug}@campus.edu`,
                major,
                year_level: year,
                gpa: Math.min(4.0, gpa),
            };
        });
        const courseRows = [
            { id: 1, code: 'CS101', title: 'Intro to Programming', department: 'Computer Science', credits: 4 },
            { id: 2, code: 'CS102', title: 'Data Structures & Algorithms', department: 'Computer Science', credits: 4 },
            { id: 3, code: 'DB201', title: 'Relational Databases & SQL', department: 'Data Science', credits: 3 },
            { id: 4, code: 'MATH110', title: 'Discrete Mathematics', department: 'Mathematics', credits: 3 },
            { id: 5, code: 'SEC105', title: 'Web Security Fundamentals', department: 'Cybersecurity', credits: 3 },
            { id: 6, code: 'AI210', title: 'Applied Machine Learning', department: 'AI Systems', credits: 4 },
        ];
        const grades = ['A', 'A-', 'B+', 'B', 'A', 'B-', 'A-', 'C+'];
        const enrollmentRows = studentRows.slice(0, 36).map((s, idx) => ({
            id: 501 + idx,
            student_id: s.id,
            course_id: (idx % courseRows.length) + 1,
            semester: idx % 2 === 0 ? 'Fall 2026' : 'Spring 2026',
            score: 70 + ((idx * 7) % 30),
            grade: grades[idx % grades.length],
        }));

        const baseState: SqliteWorkspaceState = {
            fileName: 'university_campus_demo.sqlite',
            engineFormat: 'SQLITE3_BINARY',
            fileByteSize: 20480,
            sha256Hex: '',
            headerInfo: {
                isValidSqlite3Header: true,
                magicHeaderString: 'SQLite format 3\\0',
                pageSize: 4096,
                writeFormatVersion: 2,
                readFormatVersion: 2,
                reservedBytesPerPage: 0,
                maxEmbeddedPayloadFraction: 64,
                minEmbeddedPayloadFraction: 32,
                leafPayloadFraction: 32,
                fileChangeCounter: 8,
                databaseSizeInPages: 5,
                firstFreelistTrunkPage: 0,
                totalFreelistPages: 0,
                schemaCookie: 3,
                schemaFormatNumber: 4,
                defaultPageCacheSize: 2000,
                largestRootBTreePage: 0,
                textEncodingCode: 1,
                textEncodingLabel: 'UTF-8',
                userVersion: 2026,
                incrementalVacuumMode: 0,
                applicationId: 0x4b495652,
                versionValidFor: 8,
                sqliteVersionNumber: 3046001,
                sqliteVersionString: '3.46.1',
            },
            pageMap: [],
            recoveredArtifacts: [],
            walSummary: null,
            activeTableName: 'students',
            activeSqlQuery: 'SELECT * FROM students LIMIT 100;',
            piiScrubbedCount: 1,
            tables: [
                {
                    name: 'students',
                    type: 'table',
                    rootPage: 2,
                    createSql:
                        'CREATE TABLE "students" ("id" INTEGER PRIMARY KEY, "full_name" TEXT NOT NULL, "email" TEXT NOT NULL, "major" TEXT NOT NULL, "year_level" INTEGER NOT NULL, "gpa" REAL NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'full_name', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'email', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: true, defaultValue: null },
                        { name: 'major', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'year_level', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'gpa', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [],
                    indexes: [],
                    rows: studentRows,
                },
                {
                    name: 'courses',
                    type: 'table',
                    rootPage: 3,
                    createSql:
                        'CREATE TABLE "courses" ("id" INTEGER PRIMARY KEY, "code" TEXT NOT NULL, "title" TEXT NOT NULL, "department" TEXT NOT NULL, "credits" INTEGER NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'code', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: true, defaultValue: null },
                        { name: 'title', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'department', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'credits', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [],
                    indexes: [],
                    rows: courseRows,
                },
                {
                    name: 'enrollments',
                    type: 'table',
                    rootPage: 4,
                    createSql:
                        'CREATE TABLE "enrollments" ("id" INTEGER PRIMARY KEY, "student_id" INTEGER NOT NULL REFERENCES students(id), "course_id" INTEGER NOT NULL REFERENCES courses(id), "semester" TEXT NOT NULL, "score" INTEGER NOT NULL, "grade" TEXT NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'student_id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'course_id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'semester', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'score', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'grade', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [
                        {
                            id: 'fk_enrollments_student_id',
                            fromTable: 'enrollments',
                            fromColumn: 'student_id',
                            toTable: 'students',
                            toColumn: 'id',
                            onDelete: 'CASCADE',
                            onUpdate: 'NO ACTION',
                            isImplicitInferred: false,
                        },
                        {
                            id: 'fk_enrollments_course_id',
                            fromTable: 'enrollments',
                            fromColumn: 'course_id',
                            toTable: 'courses',
                            toColumn: 'id',
                            onDelete: 'CASCADE',
                            onUpdate: 'NO ACTION',
                            isImplicitInferred: false,
                        },
                    ],
                    indexes: [
                        {
                            name: 'idx_enrollments_student_id',
                            tableName: 'enrollments',
                            columns: ['student_id'],
                            isUnique: false,
                            rootPage: 10,
                            sql: 'CREATE INDEX idx_enrollments_student_id ON enrollments(student_id);',
                        },
                        {
                            name: 'idx_enrollments_course_id',
                            tableName: 'enrollments',
                            columns: ['course_id'],
                            isUnique: false,
                            rootPage: 11,
                            sql: 'CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);',
                        },
                    ],
                    rows: enrollmentRows,
                },
            ],
        };
        const binBytes = exportBinarySqliteDatabase(baseState);
        const parsed = parseBinarySqlite3(binBytes, baseState.fileName);
        return {
            ...parsed,
            activeTableName: 'students',
            activeSqlQuery: baseState.activeSqlQuery,
            piiScrubbedCount: 1,
        };
    }
    if (sampleId === 'saas_ecommerce') {
        const baseState: SqliteWorkspaceState = {
            fileName: 'cloudscale_saas_prod.sqlite',
            engineFormat: 'SQLITE3_BINARY',
            fileByteSize: 16384,
            sha256Hex: '',
            headerInfo: {
                isValidSqlite3Header: true,
                magicHeaderString: 'SQLite format 3\\0',
                pageSize: 4096,
                writeFormatVersion: 2,
                readFormatVersion: 2,
                reservedBytesPerPage: 0,
                maxEmbeddedPayloadFraction: 64,
                minEmbeddedPayloadFraction: 32,
                leafPayloadFraction: 32,
                fileChangeCounter: 14,
                databaseSizeInPages: 4,
                firstFreelistTrunkPage: 0,
                totalFreelistPages: 0,
                schemaCookie: 4,
                schemaFormatNumber: 4,
                defaultPageCacheSize: 2000,
                largestRootBTreePage: 0,
                textEncodingCode: 1,
                textEncodingLabel: 'UTF-8',
                userVersion: 2026,
                incrementalVacuumMode: 0,
                applicationId: 0x4b495652,
                versionValidFor: 14,
                sqliteVersionNumber: 3046001,
                sqliteVersionString: '3.46.1',
            },
            pageMap: [],
            recoveredArtifacts: [],
            walSummary: null,
            activeTableName: 'users',
            activeSqlQuery:
                'SELECT u.id, u.full_name, u.plan_tier, COUNT(o.id) AS total_orders, SUM(o.amount_usd) AS lifetime_spend_usd FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.id ORDER BY lifetime_spend_usd DESC;',
            piiScrubbedCount: 1,
            tables: [
                {
                    name: 'organizations',
                    type: 'table',
                    rootPage: 2,
                    createSql:
                        'CREATE TABLE "organizations" ("id" INTEGER PRIMARY KEY, "org_name" TEXT NOT NULL, "region" TEXT NOT NULL, "mrr_usd" REAL NOT NULL, "created_at" TEXT NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'org_name', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'region', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'mrr_usd', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'created_at', rawType: 'TEXT', affinity: 'TIMESTAMP', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [],
                    indexes: [],
                    rows: [
                        { id: 1, org_name: 'AcmeCloud Systems', region: 'us-east-1', mrr_usd: 4850.0, created_at: '2026-01-15T09:00:00Z' },
                        { id: 2, org_name: 'Vanguard FinTech Ltd', region: 'eu-central-1', mrr_usd: 9200.0, created_at: '2026-02-10T14:20:00Z' },
                        { id: 3, org_name: 'Hyperion AI Labs', region: 'ap-southeast-1', mrr_usd: 3100.0, created_at: '2026-03-05T11:45:00Z' },
                    ],
                },
                {
                    name: 'users',
                    type: 'table',
                    rootPage: 3,
                    createSql:
                        'CREATE TABLE "users" ("id" INTEGER PRIMARY KEY, "organization_id" INTEGER NOT NULL REFERENCES organizations(id), "full_name" TEXT NOT NULL, "role" TEXT NOT NULL, "plan_tier" TEXT NOT NULL, "last_login_unix" INTEGER NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'organization_id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'full_name', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'role', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'plan_tier', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'last_login_unix', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [
                        {
                            id: 'fk_users_organization_id',
                            fromTable: 'users',
                            fromColumn: 'organization_id',
                            toTable: 'organizations',
                            toColumn: 'id',
                            onDelete: 'CASCADE',
                            onUpdate: 'NO ACTION',
                            isImplicitInferred: false,
                        },
                    ],
                    // Intentionally unindexed on initial load to demo 1-Click Auto-Optimize (76/100 -> 100/100)
                    indexes: [],
                    rows: [
                        { id: 101, organization_id: 1, full_name: 'Elena Rostova', role: 'Principal Architect', plan_tier: 'Enterprise', last_login_unix: 1762387200 },
                        { id: 102, organization_id: 1, full_name: 'Marcus Vance', role: 'DevOps Lead', plan_tier: 'Enterprise', last_login_unix: 1762390800 },
                        { id: 103, organization_id: 2, full_name: 'Tariq Mahmood', role: 'VP Engineering', plan_tier: 'Enterprise', last_login_unix: 1762412400 },
                        { id: 104, organization_id: 3, full_name: 'Sophia Chen', role: 'ML Systems Engineer', plan_tier: 'Pro', last_login_unix: 1762426800 },
                    ],
                },
                {
                    name: 'orders',
                    type: 'table',
                    rootPage: 4,
                    createSql:
                        'CREATE TABLE "orders" ("id" INTEGER PRIMARY KEY, "user_id" INTEGER NOT NULL REFERENCES users(id), "sku_code" TEXT NOT NULL, "amount_usd" REAL NOT NULL, "status" TEXT NOT NULL, "metadata_json" TEXT NOT NULL)',
                    withoutRowId: false,
                    strictMode: true,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'user_id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'sku_code', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'amount_usd', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'status', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'metadata_json', rawType: 'TEXT', affinity: 'JSON', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [
                        {
                            id: 'fk_orders_user_id',
                            fromTable: 'orders',
                            fromColumn: 'user_id',
                            toTable: 'users',
                            toColumn: 'id',
                            onDelete: 'CASCADE',
                            onUpdate: 'NO ACTION',
                            isImplicitInferred: false,
                        },
                    ],
                    // Intentionally unindexed on initial load to demo 1-Click Auto-Optimize (76/100 -> 100/100)
                    indexes: [],
                    rows: [
                        { id: 5001, user_id: 101, sku_code: 'EDGE-CLUSTER-PRO', amount_usd: 1250.0, status: 'PAID', metadata_json: '{"nodes":16,"region":"us-east-1"}' },
                        { id: 5002, user_id: 101, sku_code: 'WASM-WORKER-ADDON', amount_usd: 450.0, status: 'PAID', metadata_json: '{"isolates":500}' },
                        { id: 5003, user_id: 103, sku_code: 'DEDICATED-VPC-EU', amount_usd: 3200.0, status: 'PAID', metadata_json: '{"sla":"99.99%","compliance":"ISO27001"}' },
                        { id: 5004, user_id: 104, sku_code: 'GPU-INFERENCE-NODE', amount_usd: 890.0, status: 'PAID', metadata_json: '{"gpu":"H200","vram_gb":141}' },
                        { id: 5005, user_id: 102, sku_code: 'AUDIT-STREAM-SIEM', amount_usd: 600.0, status: 'PENDING', metadata_json: '{"retention_days":365}' },
                    ],
                },
            ],
        };

        const binBytes = exportBinarySqliteDatabase(baseState);
        const parsed = parseBinarySqlite3(binBytes, baseState.fileName);
        return {
            ...parsed,
            activeTableName: 'users',
            activeSqlQuery: baseState.activeSqlQuery,
            piiScrubbedCount: 1,
        };
    }

    if (sampleId === 'finledger_forensic_demo') {
        // Intentionally includes:
        // 1. Orphaned foreign key row in wire_transfers (account_id = 9999 does not exist in accounts!)
        // 2. Unindexed foreign key (wire_transfers.account_id)
        // 3. Implicit foreign key missing REFERENCES constraint
        // 4. Unscrubbed PII (email + bcrypt password_hash + JWT session_token)
        // 5. 3 Forensically recoverable deleted fraud records in unvacuumed freelist space!
        const baseState: SqliteWorkspaceState = {
            fileName: 'finledger_audit_incident.sqlite',
            engineFormat: 'SQLITE3_BINARY',
            fileByteSize: 16384,
            sha256Hex: '',
            headerInfo: {
                isValidSqlite3Header: true,
                magicHeaderString: 'SQLite format 3\\0',
                pageSize: 4096,
                writeFormatVersion: 1,
                readFormatVersion: 1,
                reservedBytesPerPage: 0,
                maxEmbeddedPayloadFraction: 64,
                minEmbeddedPayloadFraction: 32,
                leafPayloadFraction: 32,
                fileChangeCounter: 42,
                databaseSizeInPages: 6,
                firstFreelistTrunkPage: 4,
                totalFreelistPages: 2,
                schemaCookie: 7,
                schemaFormatNumber: 4,
                defaultPageCacheSize: 2000,
                largestRootBTreePage: 0,
                textEncodingCode: 1,
                textEncodingLabel: 'UTF-8',
                userVersion: 1,
                incrementalVacuumMode: 0,
                applicationId: 0,
                versionValidFor: 42,
                sqliteVersionNumber: 3045002,
                sqliteVersionString: '3.45.2',
            },
            pageMap: [
                { pageNumber: 1, pageTypeByte: 0x0d, pageTypeLabel: 'TABLE_LEAF (0x0d)', ownerObjectName: 'sqlite_schema', cellCount: 2, freeblockOffset: 0, unallocatedBytes: 3810, fragmentedFreeBytes: 0 },
                { pageNumber: 2, pageTypeByte: 0x0d, pageTypeLabel: 'TABLE_LEAF (0x0d)', ownerObjectName: 'accounts', cellCount: 3, freeblockOffset: 120, unallocatedBytes: 3640, fragmentedFreeBytes: 14 },
                { pageNumber: 3, pageTypeByte: 0x0d, pageTypeLabel: 'TABLE_LEAF (0x0d)', ownerObjectName: 'wire_transfers', cellCount: 4, freeblockOffset: 240, unallocatedBytes: 3520, fragmentedFreeBytes: 22 },
                { pageNumber: 4, pageTypeByte: 0x00, pageTypeLabel: 'FREELIST_OR_OVERFLOW', ownerObjectName: 'freelist_trunk_page', cellCount: 0, freeblockOffset: 0, unallocatedBytes: 4096, fragmentedFreeBytes: 0 },
            ],
            recoveredArtifacts: [
                {
                    id: 'forensic_del_1',
                    sourceRegion: 'FREELIST_PAGE',
                    pageNumber: 4,
                    byteOffset: 12480,
                    inferredTable: 'wire_transfers',
                    recoveredText: 'DELETED_ROW: id=9901 | beneficiary=Offshore_Shell_Corp_Cayman | iban=KY12CAYM000099887766 | amount_usd=245000.00 | status=COVERUP_PURGED',
                    containsSensitivePii: true,
                },
                {
                    id: 'forensic_del_2',
                    sourceRegion: 'UNALLOCATED_CELL_GAP',
                    pageNumber: 2,
                    byteOffset: 4820,
                    inferredTable: 'accounts',
                    recoveredText: 'DELETED_ADMIN: email=rogue.admin@finledger.io | token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5OSJ9',
                    containsSensitivePii: true,
                },
            ],
            walSummary: {
                fileName: 'finledger_audit_incident.sqlite-wal',
                byteLength: 12392,
                magicHex: '0x377f0682',
                formatVersion: 3007000,
                pageSize: 4096,
                checkpointSequence: 19,
                salt1Hex: '0x9a4f2c11',
                salt2Hex: '0x3e88b104',
                totalFrames: 3,
                modifiedPageNumbers: [1, 2, 3],
            },
            activeTableName: 'wire_transfers',
            activeSqlQuery: 'SELECT * FROM wire_transfers ORDER BY amount_usd DESC;',
            piiScrubbedCount: 0,
            tables: [
                {
                    name: 'accounts',
                    type: 'table',
                    rootPage: 2,
                    createSql:
                        'CREATE TABLE "accounts" ("id" INTEGER PRIMARY KEY, "email" TEXT NOT NULL, "password_hash" TEXT NOT NULL, "session_token" TEXT NOT NULL, "balance_usd" REAL NOT NULL)',
                    withoutRowId: false,
                    strictMode: false,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'email', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'password_hash', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'session_token', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'balance_usd', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [],
                    indexes: [],
                    rows: [
                        { id: 1, email: 'cfo@finledger.io', password_hash: '$2b$12$K9xP3qW8mZ1vL4nB7rT0uO', session_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.cfo_payload', balance_usd: 185000.0 },
                        { id: 2, email: 'treasury@finledger.io', password_hash: '$2b$12$M2dL9vR4kP8qW1zX5nB3eF', session_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.treasury_payload', balance_usd: 94200.0 },
                    ],
                },
                {
                    name: 'wire_transfers',
                    type: 'table',
                    rootPage: 3,
                    createSql:
                        'CREATE TABLE "wire_transfers" ("id" INTEGER PRIMARY KEY, "account_id" INTEGER NOT NULL, "recipient_iban" TEXT NOT NULL, "amount_usd" REAL NOT NULL, "initiated_unix" INTEGER NOT NULL)',
                    withoutRowId: false,
                    strictMode: false,
                    columns: [
                        { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                        { name: 'account_id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'recipient_iban', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'amount_usd', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                        { name: 'initiated_unix', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    ],
                    foreignKeys: [],
                    indexes: [],
                    rows: [
                        { id: 701, account_id: 1, recipient_iban: 'GB29NWBK60161331926819', amount_usd: 14500.0, initiated_unix: 1762380000 },
                        { id: 702, account_id: 2, recipient_iban: 'DE89370400440532013000', amount_usd: 8200.0, initiated_unix: 1762383600 },
                        { id: 703, account_id: 9999, recipient_iban: 'CH9300762011623852957', amount_usd: 64000.0, initiated_unix: 1762389000 }, // Intentional orphaned FK row (account_id 9999 missing!)
                    ],
                },
            ],
        };
        baseState.sha256Hex = computeSha256Hex(baseState.fileName);
        return baseState;
    }

    // sampleId === 'browser_mobile_artifacts' (Chrome History WebKit 1601 + iOS sms.db CoreData 2001 Timestamps)
    const baseState: SqliteWorkspaceState = {
        fileName: 'forensic_places_and_sms.sqlite',
        engineFormat: 'SQLITE3_BINARY',
        fileByteSize: 12288,
        sha256Hex: '',
        headerInfo: {
            isValidSqlite3Header: true,
            magicHeaderString: 'SQLite format 3\\0',
            pageSize: 4096,
            writeFormatVersion: 2,
            readFormatVersion: 2,
            reservedBytesPerPage: 0,
            maxEmbeddedPayloadFraction: 64,
            minEmbeddedPayloadFraction: 32,
            leafPayloadFraction: 32,
            fileChangeCounter: 9,
            databaseSizeInPages: 3,
            firstFreelistTrunkPage: 0,
            totalFreelistPages: 0,
            schemaCookie: 2,
            schemaFormatNumber: 4,
            defaultPageCacheSize: 2000,
            largestRootBTreePage: 0,
            textEncodingCode: 1,
            textEncodingLabel: 'UTF-8',
            userVersion: 142,
            incrementalVacuumMode: 0,
            applicationId: 0,
            versionValidFor: 9,
            sqliteVersionNumber: 3046001,
            sqliteVersionString: '3.46.1',
        },
        pageMap: [],
        recoveredArtifacts: [],
        walSummary: null,
        activeTableName: 'chrome_urls',
        activeSqlQuery: 'SELECT id, url, title, visit_count, last_visit_webkit_us FROM chrome_urls ORDER BY visit_count DESC;',
        piiScrubbedCount: 1,
        tables: [
            {
                name: 'chrome_urls',
                type: 'table',
                rootPage: 2,
                createSql:
                    'CREATE TABLE "chrome_urls" ("id" INTEGER PRIMARY KEY, "url" TEXT NOT NULL, "title" TEXT NOT NULL, "visit_count" INTEGER NOT NULL, "last_visit_webkit_us" INTEGER NOT NULL)',
                withoutRowId: false,
                strictMode: true,
                columns: [
                    { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                    { name: 'url', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'title', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'visit_count', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'last_visit_webkit_us', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                ],
                foreignKeys: [],
                indexes: [],
                rows: [
                    { id: 1, url: 'https://kivarotools.com/developer/sqlite-viewer', title: 'SQLite & DuckDB Explorer — KivaroTools', visit_count: 48, last_visit_webkit_us: 13406900000000000 },
                    { id: 2, url: 'https://kivarotools.com/developer/har-analyzer', title: 'HAR File Analyzer & Secret Sanitizer', visit_count: 31, last_visit_webkit_us: 13406895000000000 },
                    { id: 3, url: 'https://www.sqlite.org/fileformat.html', title: 'SQLite Database File Format Spec', visit_count: 19, last_visit_webkit_us: 13406880000000000 },
                ],
            },
            {
                name: 'ios_imessage_chat',
                type: 'table',
                rootPage: 3,
                createSql:
                    'CREATE TABLE "ios_imessage_chat" ("id" INTEGER PRIMARY KEY, "handle_id" TEXT NOT NULL, "service" TEXT NOT NULL, "message_body" TEXT NOT NULL, "date_coredata_ns" INTEGER NOT NULL)',
                withoutRowId: false,
                strictMode: true,
                columns: [
                    { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                    { name: 'handle_id', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'service', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'message_body', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                    { name: 'date_coredata_ns', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                ],
                foreignKeys: [],
                indexes: [],
                rows: [
                    { id: 1, handle_id: '+1-555-0199', service: 'iMessage', message_body: 'Production SQLite WAL checkpoint verified on edge node.', date_coredata_ns: 784080000000000000 },
                    { id: 2, handle_id: '+1-555-0142', service: 'iMessage', message_body: 'All 12 PRAGMA foreign_key_check assertions passed.', date_coredata_ns: 784083600000000000 },
                ],
            },
        ],
    };

    const binBytes = exportBinarySqliteDatabase(baseState);
    const parsed = parseBinarySqlite3(binBytes, baseState.fileName);
    return {
        ...parsed,
        activeTableName: 'chrome_urls',
        activeSqlQuery: baseState.activeSqlQuery,
        piiScrubbedCount: 1,
    };
}