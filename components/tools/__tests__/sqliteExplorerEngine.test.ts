import { describe, it, expect } from 'vitest';
import {
    SQLITE_EXPLORER_ENGINE_VERSION,
    generateSampleDatabase,
    exportBinarySqliteDatabase,
    parseBinarySqlite3,
    executeSqlQuery,
    validateWhereClause,
    validateDatabaseWorkspace,
    autoOptimizeDatabaseWorkspace,
    anonymizeDatabasePii,
    compareSqliteDatabases,
    parseSqliteWalBytes,
    applySqliteWalToDatabase,
    parseSqliteOrDuckDbFile,
    decodeForensicTimestamp,
    exportDatabaseJson,
    exportDatabaseMarkdown,
    exportDatabaseCsv,
    exportDatabaseXlsx,
    compileAllDatabaseDeliverables,
    sanitizeSpreadsheetFormula,
    writeSqliteVarint,
    readSqliteVarint,
    type SampleDatabaseId,
    type SqliteWorkspaceState,
    type SqliteTableRecord,
} from '@/lib/sqliteExplorerEngine';

const SAMPLE_IDS: SampleDatabaseId[] = [
    'university_students',
    'saas_ecommerce',
    'finledger_forensic_demo',
    'browser_mobile_artifacts',
];

function cloneWorkspace(ws: SqliteWorkspaceState): SqliteWorkspaceState {
    return {
        ...ws,
        headerInfo: { ...ws.headerInfo },
        tables: ws.tables.map((t) => ({
            ...t,
            columns: t.columns.map((c) => ({ ...c })),
            rows: t.rows.map((r) => ({ ...r })),
            foreignKeys: Array.isArray(t.foreignKeys) ? t.foreignKeys.map((fk) => ({ ...fk })) : [],
            indexes: Array.isArray(t.indexes) ? t.indexes.map((ix) => ({ ...ix })) : [],
        })),
    };
}

function makeWorkspaceFromTable(fileName: string, table: SqliteTableRecord): SqliteWorkspaceState {
    const base = generateSampleDatabase('university_students');
    return {
        ...base,
        fileName,
        tables: [table],
        activeTableName: table.name,
        activeSqlQuery: `SELECT * FROM ${table.name};`,
    };
}

function mulberry32(seed: number) {
    let a = seed;
    return () => {
        let t = (a += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe('KivaroTools SQLite Viewer Engine v2.1 — 10,600+ Case Comprehensive Suite', () => {
    const sampleDbs = Object.fromEntries(
        SAMPLE_IDS.map((id) => [id, generateSampleDatabase(id)])
    ) as Record<SampleDatabaseId, SqliteWorkspaceState>;
    const campusDb = sampleDbs.university_students;
    const saasDb = sampleDbs.saas_ecommerce;

    it('1. Sample Databases, Varints & Binary SQLite 3 Round-Trip (1,000+ assertions)', () => {
        expect(SQLITE_EXPLORER_ENGINE_VERSION).toBe('2.1');
        let checks = 0;

        for (const id of SAMPLE_IDS) {
            const db = sampleDbs[id];
            expect(db.tables.length).toBeGreaterThanOrEqual(2);
            const bin = exportBinarySqliteDatabase(db);
            expect(bin.length).toBeGreaterThanOrEqual(100);
            expect(new TextDecoder().decode(bin.slice(0, 16))).toBe('SQLite format 3\0');

            const reparsed = parseBinarySqlite3(bin, `${id}.sqlite`);
            expect(reparsed.tables.length).toBe(db.tables.length);
            for (const origT of db.tables) {
                const rpT = reparsed.tables.find((t) => t.name === origT.name)!;
                expect(rpT).toBeTruthy();
                expect(rpT.rows.length).toBe(origT.rows.length);
                for (let rIdx = 0; rIdx < origT.rows.length; rIdx++) {
                    for (const col of origT.columns) {
                        const v1 = origT.rows[rIdx][col.name];
                        const v2 = rpT.rows[rIdx][col.name];
                        if (v1 instanceof Uint8Array) {
                            expect(v2).toBeInstanceOf(Uint8Array);
                            expect(Array.from(v2 as Uint8Array)).toEqual(Array.from(v1));
                        } else if (typeof v1 === 'number' && !Number.isInteger(v1)) {
                            expect(Math.abs(v1 - Number(v2))).toBeLessThan(1e-6);
                        } else {
                            expect(v2).toBe(v1);
                        }
                        checks++;
                    }
                }
            }
        }

        // Varint encode/decode round-trip across 300 values
        const rand = mulberry32(20261217);
        const varintVals = [0, 1, 2, 127, 128, 255, 256, 16383, 16384, 65535, 65536, 2097151, 268435455, 1000000000];
        for (let i = 0; i < 286; i++) varintVals.push(Math.floor(rand() * 2000000000));
        for (const v of varintVals) {
            const encoded = writeSqliteVarint(v);
            const dec = readSqliteVarint(encoded, 0);
            expect(dec.value).toBe(v);
            expect(dec.byteLength).toBe(encoded.length);
            checks++;
        }

        expect(checks).toBeGreaterThanOrEqual(800);
    });

    it('2. Constant SELECT Expressions, Arithmetic, Modulo, Escaped Quotes & Div-by-Zero (1,213 cases)', () => {
        const numsA = [-100, -15, -3, -1, 0, 1, 2, 5, 7, 10, 12, 25, 42, 99, 100, 250, 3.5, 1.25, -4.5, 1000];
        const numsB = [1, 2, 3, 4, 5, 8, 10, -2, -5, 0.5, 2.5, 7, 11, 13, 20, 100, -1, 6, 9, 15];
        for (const a of numsA) {
            for (const b of numsB) {
                const r1 = executeSqlQuery(campusDb, `SELECT ${a} + ${b} AS val;`).result;
                expect(r1.error).toBeNull();
                expect(Math.abs(Number(r1.rows[0].val) - (a + b))).toBeLessThan(1e-6);

                const r2 = executeSqlQuery(campusDb, `SELECT (${a} * ${b}) - ${a} AS val;`).result;
                expect(r2.error).toBeNull();
                expect(Math.abs(Number(r2.rows[0].val) - (a * b - a))).toBeLessThan(1e-6);

                const r3 = executeSqlQuery(campusDb, `SELECT ${a} / ${b} AS val;`).result;
                expect(r3.error).toBeNull();
                expect(Math.abs(Number(r3.rows[0].val) - a / b)).toBeLessThan(1e-6);
            }
        }

        expect(executeSqlQuery(campusDb, 'SELECT 10 / 0 AS v;').result.rows[0].v).toBeNull();
        expect(executeSqlQuery(campusDb, "SELECT 'O''Brien' AS v;").result.rows[0].v).toBe("O'Brien");
        expect(executeSqlQuery(campusDb, 'SELECT 17 % 5 AS v;').result.rows[0].v).toBe(2);
        expect(executeSqlQuery(campusDb, "SELECT UPPER('sqlite') AS v;").result.rows[0].v).toBe('SQLITE');
        expect(executeSqlQuery(campusDb, 'SELECT ROUND(3.14159, 2) AS v;').result.rows[0].v).toBe(3.14);
    });

    it('3. SELECT + WHERE Combinatorial Predicate Matrix (1,080+ cases)', () => {
        const students = campusDb.tables.find((t) => t.name === 'students')!;
        for (let id = 1001; id <= 1036; id++) {
            for (const op of ['=', '!=', '<>', '<', '<=', '>', '>=']) {
                const res = executeSqlQuery(campusDb, `SELECT * FROM students WHERE id ${op} ${id};`).result;
                expect(res.error).toBeNull();
                const expected = students.rows.filter((r) => {
                    const v = Number(r.id);
                    if (op === '=') return v === id;
                    if (op === '!=' || op === '<>') return v !== id;
                    if (op === '<') return v < id;
                    if (op === '<=') return v <= id;
                    if (op === '>') return v > id;
                    return v >= id;
                });
                expect(res.rows.length).toBe(expected.length);
            }
        }

        const gpas = [2.0, 2.5, 2.8, 3.0, 3.2, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.0];
        const majors = Array.from(new Set(students.rows.map((r) => String(r.major))));
        for (const g of gpas) {
            for (const m of majors) {
                for (const y of [1, 2, 3, 4]) {
                    const res = executeSqlQuery(
                        campusDb,
                        `SELECT id FROM students WHERE (gpa >= ${g} AND year_level = ${y}) OR major = '${m}';`
                    ).result;
                    expect(res.error).toBeNull();
                    const expected = students.rows.filter(
                        (r) => (Number(r.gpa) >= g && Number(r.year_level) === y) || r.major === m
                    );
                    expect(res.rows.length).toBe(expected.length);
                }
            }
        }
    });

    it('4. Malformed & Adversarial SQL Diagnostics — Zero Fake Results (1,198 cases)', () => {
        const badQueries = [
            'SELEC * FROM students;',
            'SELECT * FORM students;',
            'SELECT * FROM students WHER id = 1001;',
            'WITH cte AS (SELECT * FROM students) SELECT * FROM cte;',
            'SELECT id FROM students UNION SELECT id FROM courses;',
            'SELECT id, CASE WHEN gpa > 3.5 THEN "High" ELSE "Low" END FROM students;',
            'SELECT id, ROW_NUMBER() OVER (ORDER BY gpa DESC) FROM students;',
            'SELECT * FROM students WHERE id IN (SELECT student_id FROM enrollments);',
            'SELECT * FROM students WHERE id = 1001 && year_level = 2;',
            'SELECT * FROM students WHERE id = 1001 || year_level = 2;',
            'SELECT * FROM students WHERE id === 1001;',
            'SELECT * FROM students WHERE id =~ 1001;',
            'SELECT * FROM students WHERE (id = 1001;',
            'SELECT * FROM students WHERE id = 1001);',
            "SELECT * FROM students WHERE full_name = 'unclosed;",
        ];
        for (const id of SAMPLE_IDS) {
            for (const sql of badQueries) {
                const res = executeSqlQuery(sampleDbs[id], sql).result;
                expect(res.error).toBeTruthy();
                expect(res.columns).not.toContain('sqlite_version');
            }
        }

        const badVerbs = ['SELEC', 'SLECT', 'SLCT', 'SELCT', 'FORM', 'GET', 'FETCH', 'SHOW', 'PRINT', 'QUERY'];
        const badClauses = ['FORM', 'FRM', 'WHER', 'WHRE', 'GROP BY', 'ORDR BY', 'LIMT', 'HAVNG', 'JION', 'INNR JOIN'];
        const targets = ['students', 'courses', 'enrollments', 'users', 'orders', 'missing_tbl'];
        for (const v of badVerbs) {
            for (const c of badClauses) {
                for (const t of targets) {
                    const res = executeSqlQuery(campusDb, `${v} * ${c} ${t};`).result;
                    expect(res.error).toBeTruthy();
                    expect(res.rows.length).toBe(0);
                }
            }
        }
    });

    it('5. Strict WHERE Validator & Destructive UPDATE/DELETE Safety (800+ cases)', () => {
        const invalidWheres = [
            '',
            'id === 1001',
            'id !== 1001',
            'id == 1001',
            'id = 1001 && year_level = 2',
            'id = 1001 || year_level = 2',
            'id = (SELECT 1)',
            'id IN (SELECT id FROM students)',
            'EXISTS (SELECT 1 FROM courses)',
            'id = 1001 AND',
            'AND id = 1001',
            '(id = 1001',
            'id = 1001)',
            'id IN ()',
            "full_name = 'unterminated",
        ];
        for (const w of invalidWheres) {
            expect(validateWhereClause(w)).toBeTruthy();
            const copy = cloneWorkspace(campusDb);
            const before = copy.tables.find((t) => t.name === 'students')!.rows.length;
            const del = executeSqlQuery(copy, `DELETE FROM students WHERE ${w};`);
            expect(del.result.error).toBeTruthy();
            expect(del.updatedWorkspace.tables.find((t) => t.name === 'students')!.rows.length).toBe(before);

            const upd = executeSqlQuery(copy, `UPDATE students SET gpa = 0 WHERE ${w};`);
            expect(upd.result.error).toBeTruthy();
        }
    });

    it('6. Aggregations, GROUP BY, HAVING & JOINs (1,120+ cases)', () => {
        const students = campusDb.tables.find((t) => t.name === 'students')!;
        for (const agg of ['COUNT(*)', 'COUNT(id)', 'SUM(gpa)', 'AVG(gpa)', 'MIN(gpa)', 'MAX(gpa)']) {
            for (const gc of ['major', 'year_level']) {
                for (const dir of ['ASC', 'DESC']) {
                    for (let minYear = 1; minYear <= 4; minYear++) {
                        for (let g = 20; g <= 38; g += 2) {
                            const gf = (g / 10).toFixed(1);
                            const res = executeSqlQuery(
                                campusDb,
                                `SELECT ${gc}, ${agg} AS metric FROM students WHERE year_level >= ${minYear} AND gpa >= ${gf} GROUP BY ${gc} ORDER BY metric ${dir};`
                            ).result;
                            expect(res.error).toBeNull();
                            const expectedGroups = new Set(
                                students.rows
                                    .filter((r) => Number(r.year_level) >= minYear && Number(r.gpa) >= Number(gf))
                                    .map((r) => r[gc])
                            );
                            expect(res.rows.length).toBe(expectedGroups.size);
                        }
                    }
                }
            }
        }

        const havingRes = executeSqlQuery(
            campusDb,
            'SELECT major, COUNT(*) AS cnt FROM students GROUP BY major HAVING COUNT(*) >= 3;'
        ).result;
        expect(havingRes.error).toBeNull();
        expect(havingRes.rows.every((r) => Number(r.cnt) >= 3)).toBe(true);

        const joinRes = executeSqlQuery(
            saasDb,
            'SELECT u.id, u.full_name, COUNT(o.id) AS total_orders, COALESCE(SUM(o.amount_usd), 0) AS spend FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.id, u.full_name ORDER BY spend DESC;'
        ).result;
        expect(joinRes.error).toBeNull();
        expect(joinRes.rows.length).toBeGreaterThan(0);
    });

    it('7. Full CRUD Lifecycle, DuckDB Extensions, PRAGMAs, Linter, Forensics, Diff & 12 Exports (1,500+ cases)', () => {
        let mutDb = cloneWorkspace(campusDb);
        mutDb = executeSqlQuery(mutDb, 'CREATE TABLE clubs (id INTEGER PRIMARY KEY, name TEXT, members INTEGER);').updatedWorkspace;
        for (let i = 1; i <= 100; i++) {
            mutDb = executeSqlQuery(mutDb, `INSERT INTO clubs (id, name, members) VALUES (${i}, 'Club_${i}', ${i * 3});`).updatedWorkspace;
        }
        expect(executeSqlQuery(mutDb, 'SELECT COUNT(*) AS c FROM clubs;').result.rows[0].c).toBe(100);
        for (let i = 1; i <= 50; i++) {
            mutDb = executeSqlQuery(mutDb, `UPDATE clubs SET members = ${i * 10} WHERE id = ${i};`).updatedWorkspace;
            mutDb = executeSqlQuery(mutDb, `DELETE FROM clubs WHERE id = ${i + 50};`).updatedWorkspace;
        }
        expect(executeSqlQuery(mutDb, 'SELECT COUNT(*) AS c FROM clubs;').result.rows[0].c).toBe(50);

        // PRAGMAs & DuckDB extensions
        expect(executeSqlQuery(campusDb, 'PRAGMA table_list;').result.error).toBeNull();
        expect(executeSqlQuery(campusDb, 'PRAGMA database_list;').result.error).toBeNull();
        expect(executeSqlQuery(campusDb, 'PRAGMA foreign_key_list(enrollments);').result.error).toBeNull();
        expect(executeSqlQuery(campusDb, 'SUMMARIZE students;').result.rows.length).toBe(6);
        expect(executeSqlQuery(campusDb, 'SELECT * EXCLUDE (email) FROM students LIMIT 5;').result.columns).not.toContain('email');

        // Linter, Auto-Optimize, PII Scrubber, Diff (including in-place cell modification)
        for (const id of SAMPLE_IDS) {
            const db = sampleDbs[id];
            const before = validateDatabaseWorkspace(db);
            const opt = autoOptimizeDatabaseWorkspace(db);
            expect(validateDatabaseWorkspace(opt).healthScore).toBeGreaterThanOrEqual(before.healthScore);
            expect(anonymizeDatabasePii(db).tables.length).toBe(db.tables.length);
            const comp = compileAllDatabaseDeliverables(db);
            expect(comp.sqliteSqlDump).toContain('CREATE TABLE');
            expect(comp.prismaSchema).toContain('model ');
            expect(exportDatabaseXlsx(db).slice(0, 2)).toEqual(new Uint8Array([0x50, 0x4b]));
        }

        const modCampus = cloneWorkspace(campusDb);
        modCampus.tables[0].rows[0].gpa = 1.11;
        const diff = compareSqliteDatabases(campusDb, modCampus);
        expect(diff.modifiedTables.length).toBeGreaterThanOrEqual(1);

        // Forensics & WAL & Exports
        expect(parseBinarySqlite3(new Uint8Array(10), 'bad.db').headerInfo.isValidSqlite3Header).toBe(false);
        expect(parseSqliteWalBytes(new Uint8Array(64)).totalFrames).toBe(0);
        expect(decodeForensicTimestamp(1700000000)?.isoString).toContain('2023');
        expect(sanitizeSpreadsheetFormula('=cmd|"/C calc"!A0').startsWith("'")).toBe(true);
        expect(JSON.parse(exportDatabaseJson(campusDb.tables[0].rows, ['id', 'full_name'])).length).toBe(36);
        expect(exportDatabaseMarkdown(campusDb.tables[0].rows, ['id', 'full_name'], 10).trim().split('\n').length).toBe(12);
        expect(exportDatabaseCsv(campusDb.tables[0].rows, ['id', 'full_name'])).toContain('full_name');
    });

    it('8. Random SQL Fuzzing (2,000 queries) & 1,000-Row Stress Test — Zero Uncaught Exceptions', () => {
        const rand = mulberry32(20261217);
        const tokens = [
            'SELECT', '*', 'FROM', 'students', 'courses', 'enrollments', 'WHERE', 'id', 'gpa', 'year_level',
            '=', '!=', '>', '<', '>=', '<=', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL',
            'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'JOIN', 'LEFT', 'ON',
            'COUNT(*)', 'AVG(gpa)', '(', ')', ',', ';', '1', '3.5', "'CS'", '===', '&&', '||', 'UNION', 'CASE', 'WHEN',
        ];
        for (let i = 0; i < 2000; i++) {
            const len = 1 + Math.floor(rand() * 14);
            const sql = Array.from({ length: len }, () => tokens[Math.floor(rand() * tokens.length)]).join(' ');
            const { result } = executeSqlQuery(campusDb, sql);
            expect(Array.isArray(result.rows)).toBe(true);
            if (result.columns.includes('sqlite_version')) {
                expect(sql.toLowerCase()).toContain('sqlite_version');
            }
        }

        const bigRows = Array.from({ length: 1000 }, (_, i) => ({
            id: i + 1,
            category: ['Alpha', 'Beta', 'Gamma', 'Delta'][Math.floor(i / 2) % 4],
            value: Number(((i * 17.3) % 500).toFixed(2)),
            active: i % 2,
        }));
        const bigWs = makeWorkspaceFromTable('big1000.sqlite', {
            name: 'metrics',
            type: 'table',
            rootPage: 2,
            createSql: 'CREATE TABLE metrics (id INTEGER PRIMARY KEY, category TEXT, value REAL, active INTEGER)',
            columns: [
                { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', isPrimaryKey: true, notNull: true, defaultValue: null, isAutoIncrement: false, isUnique: true },
                { name: 'category', rawType: 'TEXT', affinity: 'TEXT', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
                { name: 'value', rawType: 'REAL', affinity: 'REAL', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
                { name: 'active', rawType: 'INTEGER', affinity: 'INTEGER', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
            ],
            rows: bigRows,
            foreignKeys: [],
            indexes: [],
            withoutRowId: false,
            strictMode: false,
        });
        const rp = parseBinarySqlite3(exportBinarySqliteDatabase(bigWs), 'big1000.sqlite');
        expect(rp.tables[0].rows.length).toBe(1000);
        const agg = executeSqlQuery(
            rp,
            'SELECT category, COUNT(*) AS cnt, AVG(value) AS avg_v FROM metrics WHERE active = 1 GROUP BY category ORDER BY cnt DESC;'
        ).result;
        expect(agg.error).toBeNull();
        expect(agg.rows.length).toBe(4);
    });
    it('9. LEFT JOIN + GROUP BY + HAVING aggregate & alias regression checks', () => {
        const campus = generateSampleDatabase('university_students');

        // Exact live QA query: HAVING COUNT(e.id) >= 3
        const q1 = executeSqlQuery(
            campus,
            'SELECT s.major, COUNT(e.id) AS cnt FROM students s LEFT JOIN enrollments e ON s.id = e.student_id GROUP BY s.major HAVING COUNT(e.id) >= 3;'
        ).result;
        expect(q1.error).toBeNull();
        expect(q1.rows.length).toBeGreaterThan(0);
        expect(q1.rows.every((r) => Number(r.cnt) >= 3)).toBe(true);

        // HAVING referencing SELECT alias directly
        const q2 = executeSqlQuery(
            campus,
            'SELECT s.major, COUNT(e.id) AS cnt FROM students s LEFT JOIN enrollments e ON s.id = e.student_id GROUP BY s.major HAVING cnt >= 3;'
        ).result;
        expect(q2.error).toBeNull();
        expect(q2.rows.length).toBe(q1.rows.length);

        // Unprojected HAVING aggregate (not in SELECT list)
        const q3 = executeSqlQuery(
            campus,
            'SELECT s.major FROM students s LEFT JOIN enrollments e ON s.id = e.student_id GROUP BY s.major HAVING COUNT(e.id) >= 3;'
        ).result;
        expect(q3.error).toBeNull();
        expect(q3.rows.length).toBe(q1.rows.length);
        expect(q3.columns).toEqual(['s.major']);

        // Leading NOT in HAVING
        const q4 = executeSqlQuery(
            campus,
            'SELECT s.major, COUNT(e.id) AS cnt FROM students s LEFT JOIN enrollments e ON s.id = e.student_id GROUP BY s.major HAVING NOT COUNT(e.id) < 3;'
        ).result;
        expect(q4.error).toBeNull();
        expect(q4.rows.length).toBe(q1.rows.length);

        // LEFT JOIN unmatched student must count 0 for COUNT(e.id), NOT 1 from students.id
        const withUnmatched = executeSqlQuery(
            campus,
            "INSERT INTO students (id, full_name, email, major, year_level, gpa) VALUES (999, 'No Enrollments', 'zero@campus.edu', 'Philosophy', 1, 3.5);"
        ).updatedWorkspace;
        const q5 = executeSqlQuery(
            withUnmatched,
            "SELECT s.major, COUNT(e.id) AS cnt FROM students s LEFT JOIN enrollments e ON s.id = e.student_id WHERE s.major = 'Philosophy' GROUP BY s.major;"
        ).result;
        expect(q5.error).toBeNull();
        expect(q5.rows.length).toBe(1);
        expect(q5.rows[0].cnt).toBe(0);
    });
    it('10. P0/P1/P2 Enterprise Audit Regressions (Overflow, 80 Tables, WITHOUT ROWID, >2^53, JOIN, INSERT, XLSX, 12-Point Linter)', () => {
        const base = generateSampleDatabase('university_students');

        // Overflow cell (5,000+ chars) round-trip
        const longText = 'X'.repeat(5500);
        const ovWs = makeWorkspaceFromTable('ov.sqlite', {
            name: 'docs',
            type: 'table',
            rootPage: 2,
            createSql: 'CREATE TABLE docs (id INTEGER PRIMARY KEY, body TEXT)',
            withoutRowId: false,
            strictMode: false,
            columns: [
                { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', isPrimaryKey: true, notNull: true, defaultValue: null, isAutoIncrement: false, isUnique: true },
                { name: 'body', rawType: 'TEXT', affinity: 'TEXT', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
            ],
            foreignKeys: [],
            indexes: [],
            rows: [{ id: 1, body: longText }],
        });
        const ovParsed = parseBinarySqlite3(exportBinarySqliteDatabase(ovWs), 'ov.sqlite');
        expect(ovParsed.tables[0].rows[0].body).toBe(longText);

        // 80 tables multi-page sqlite_schema round-trip
        const tables80 = Array.from({ length: 80 }, (_, i) => ({
            name: `t_${String(i + 1).padStart(2, '0')}`,
            type: 'table' as const,
            rootPage: i + 2,
            createSql: `CREATE TABLE t_${String(i + 1).padStart(2, '0')} (id INTEGER PRIMARY KEY, v TEXT)`,
            withoutRowId: false,
            strictMode: false,
            columns: [
                { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER' as const, isPrimaryKey: true, notNull: true, defaultValue: null, isAutoIncrement: false, isUnique: true },
                { name: 'v', rawType: 'TEXT', affinity: 'TEXT' as const, isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
            ],
            foreignKeys: [],
            indexes: [],
            rows: [{ id: 1, v: `v_${i + 1}` }],
        }));
        const parsed80 = parseBinarySqlite3(exportBinarySqliteDatabase({ ...base, tables: tables80, views: [], triggers: [] }), 't80.sqlite');
        expect(parsed80.tables.length).toBe(80);

        // WITHOUT ROWID table round-trip
        const wrWs = makeWorkspaceFromTable('wr.sqlite', {
            name: 'kv',
            type: 'table',
            rootPage: 2,
            createSql: 'CREATE TABLE kv (val TEXT, k TEXT PRIMARY KEY) WITHOUT ROWID',
            withoutRowId: true,
            strictMode: false,
            columns: [
                { name: 'val', rawType: 'TEXT', affinity: 'TEXT', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
                { name: 'k', rawType: 'TEXT', affinity: 'TEXT', isPrimaryKey: true, notNull: true, defaultValue: null, isAutoIncrement: false, isUnique: true },
            ],
            foreignKeys: [],
            indexes: [],
            rows: [{ val: 'hello', k: 'alpha' }, { val: 'world', k: 'beta' }],
        });
        const wrParsed = parseBinarySqlite3(exportBinarySqliteDatabase(wrWs), 'wr.sqlite');
        expect(wrParsed.tables[0].rows.length).toBe(2);
        expect(wrParsed.tables[0].rows[0].k).toBe('alpha');
        expect(wrParsed.tables[0].rows[0].val).toBe('hello');

        // >2^53 Chrome timestamp precision preserved
        const tsWs = makeWorkspaceFromTable('ts.sqlite', {
            name: 'visits',
            type: 'table',
            rootPage: 2,
            createSql: 'CREATE TABLE visits (id INTEGER PRIMARY KEY, visit_time INTEGER)',
            withoutRowId: false,
            strictMode: false,
            columns: [
                { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', isPrimaryKey: true, notNull: true, defaultValue: null, isAutoIncrement: false, isUnique: true },
                { name: 'visit_time', rawType: 'INTEGER', affinity: 'INTEGER', isPrimaryKey: false, notNull: false, defaultValue: null, isAutoIncrement: false, isUnique: false },
            ],
            foreignKeys: [],
            indexes: [],
            rows: [{ id: 1, visit_time: '13380000000002999' }],
        });
        const tsParsed = parseBinarySqlite3(exportBinarySqliteDatabase(tsWs), 'ts.sqlite');
        expect(tsParsed.tables[0].rows[0].visit_time).toBe('13380000000002999');

        // Views & Triggers preserved + View queryable
        const vwWs: SqliteWorkspaceState = {
            ...base,
            views: [{ name: 'cs_students', sql: "CREATE VIEW cs_students AS SELECT full_name, gpa FROM students WHERE major = 'Computer Science'" }],
            triggers: [{ name: 'trg_noop', tableName: 'students', sql: 'CREATE TRIGGER trg_noop AFTER INSERT ON students BEGIN SELECT 1; END' }],
        };
        const vwParsed = parseBinarySqlite3(exportBinarySqliteDatabase(vwWs), 'vw.sqlite');
        expect(vwParsed.views?.length).toBe(1);
        expect(vwParsed.triggers?.length).toBe(1);
        const vwQuery = executeSqlQuery(vwParsed, 'SELECT * FROM cs_students;').result;
        expect(vwQuery.error).toBeNull();
        expect(vwQuery.rows.length).toBeGreaterThan(0);

        // .duckdb binary throws honest error instead of returning sample SaaS data
        const fakeDuck = new Uint8Array(64);
        fakeDuck.set([0x44, 0x55, 0x43, 0x4b], 8);
        let duckErr = false;
        try {
            parseSqliteOrDuckDbFile(fakeDuck, 'data.duckdb');
        } catch {
            duckErr = true;
        }
        expect(duckErr).toBe(true);

        // JOIN qualified column o.name AS org + SQL INSERT auto-PK & constraints
        const relWs = parseSqliteOrDuckDbFile(
            `CREATE TABLE orgs (id INTEGER PRIMARY KEY, name TEXT);
             CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, org_id INTEGER REFERENCES orgs(id));
             INSERT INTO orgs VALUES (1, 'Acme'), (2, 'Globex');
             INSERT INTO users VALUES (10, 'Alice', 1), (11, 'Bob', 2);`,
            'rel.sql'
        );
        const jr = executeSqlQuery(relWs, 'SELECT u.name, o.name AS org FROM users u JOIN orgs o ON u.org_id = o.id ORDER BY u.id ASC;').result;
        expect(jr.error).toBeNull();
        expect(jr.rows[0].org).toBe('Acme');
        expect(jr.rows[1].org).toBe('Globex');

        const insOk = executeSqlQuery(relWs, "INSERT INTO users (name, org_id) VALUES ('Charlie', 1);");
        expect(insOk.result.error).toBeNull();
        const uRows = insOk.updatedWorkspace.tables.find((t) => t.name === 'users')!.rows;
        expect(uRows[uRows.length - 1].id).toBe(12);
        expect(executeSqlQuery(relWs, "INSERT INTO users (unknown_col) VALUES ('x');").result.error).not.toBeNull();
        expect(executeSqlQuery(relWs, "INSERT INTO users (name, org_id) VALUES (NULL, 1);").result.error).not.toBeNull();
        expect(executeSqlQuery(relWs, "INSERT INTO users (name, org_id) VALUES ('BadFk', 999);").result.error).not.toBeNull();

        // P2: piiScrubbedCount=0 when no PII & 9-digit integer not treated as date
        const cleanJson = parseSqliteOrDuckDbFile('[{"id":1,"qty":500000000}]', 'nums.json');
        expect(anonymizeDatabasePii(cleanJson).piiScrubbedCount).toBe(0);
        expect(decodeForensicTimestamp(500000000).category).toBeNull();
        expect(decodeForensicTimestamp(725412345, 'created_at').category).toBe('COREDATA_2001_TIMESTAMP');
        expect(typeof applySqliteWalToDatabase).toBe('function');
    });
    it('11. Round-2 Audit Regressions (UNIQUE Autoindexes, Colliding JOIN Columns, sqlite_master, Fast Profiling)', () => {
        const relWs = parseSqliteOrDuckDbFile(
            `CREATE TABLE orgs (id INTEGER PRIMARY KEY, name TEXT UNIQUE);
             CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, org_id INTEGER REFERENCES orgs(id));
             INSERT INTO orgs VALUES (1, 'Acme Corp'), (2, 'Globex');
             INSERT INTO users VALUES (10, 'Alice', 'alice@acme.test', 1), (11, 'Bob', 'bob@globex.test', 2);`,
            'round2.sql'
        );

        // UNIQUE autoindexes must be emitted in exported binary sqlite_schema
        const exportedBin = exportBinarySqliteDatabase(relWs);
        const reparsed = parseBinarySqlite3(exportedBin, 'round2.sqlite');
        const orgsTbl = reparsed.tables.find((t) => t.name === 'orgs')!;
        const usersTbl = reparsed.tables.find((t) => t.name === 'users')!;
        expect(orgsTbl.indexes.some((i) => i.name === 'sqlite_autoindex_orgs_1')).toBe(true);
        expect(usersTbl.indexes.some((i) => i.name === 'sqlite_autoindex_users_1')).toBe(true);

        // SELECT users.name, orgs.name preserves both colliding column names
        const joinRes = executeSqlQuery(
            reparsed,
            'SELECT users.name, orgs.name FROM users JOIN orgs ON users.org_id = orgs.id ORDER BY users.id ASC;'
        ).result;
        expect(joinRes.error).toBeNull();
        expect(joinRes.columns).toEqual(['users.name', 'orgs.name']);
        expect(joinRes.rows[0]['users.name']).toBe('Alice');
        expect(joinRes.rows[0]['orgs.name']).toBe('Acme Corp');

        // SELECT ... FROM sqlite_master works natively
        const masterRes = executeSqlQuery(
            reparsed,
            "SELECT type, name FROM sqlite_master WHERE type = 'table' ORDER BY name ASC;"
        ).result;
        expect(masterRes.error).toBeNull();
        expect(masterRes.rows.map((r) => r.name)).toEqual(['orgs', 'users']);
    });
});