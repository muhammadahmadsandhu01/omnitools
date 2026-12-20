import React from 'react';
import Link from 'next/link';
import {
    Database,
    ShieldCheck,
    Layers,
    AlertTriangle,
    Terminal,
    HelpCircle,
    Sparkles,
    Cpu,
    Code2,
    HardDrive,
} from 'lucide-react';

export interface FaqItem {
    question: string;
    answer: string;
}

export const SQLITE_EXPLORER_FAQS: FaqItem[] = [
    {
        question: 'How do I open a .db or .sqlite file online without installing DB Browser for SQLite?',
        answer:
            'Just click Open File, or drop the file onto the box, and pick any .sqlite, .db or .sqlite3 file. Tables, schema, SQL console, ER diagram and exports are ready right away, with nothing to install and no account. That also makes it a quick online db viewer: you can open a db file online without uploading it anywhere.',
    },
    {
        question: 'What is the difference between .db, .sqlite, and .sqlite3 files (and why do some .db files fail)?',
        answer:
            'For SQLite 3 databases the three extensions are interchangeable. What counts is the start of the file: the first 16 bytes spell “SQLite format 3” followed by a zero byte. A .db file won’t open here if it’s really something else (Microsoft Access, Paradox, dBase/FoxPro .dbf), if it’s encrypted with SQLCipher or WhatsApp .crypt, or if it was copied while SQLite was still writing and the -wal file got left behind.',
    },
    {
        question: 'Can I edit a SQLite database online and save the modified binary .sqlite file?',
        answer:
            'Yes, within limits. Click a cell to edit it, add rows, create tables, or run INSERT, UPDATE, DELETE and a few ALTER and DROP statements. Inserts are checked against NOT NULL, UNIQUE, primary-key and foreign-key rules, and you’ll see a message when one fails. Everything happens in memory and your original file is never touched. The Binary .sqlite button in the Export & Diff tab then writes a new file from the tables, views and triggers on screen. Since it’s a rebuilt file, run PRAGMA integrity_check on it in desktop SQLite before it replaces anything important.',
    },
    {
        question: 'How do I export a SQLite database to Excel (.xlsx), CSV, or JSON without uploading to a server?',
        answer:
            'Everything is on the Export & Diff tab. The Excel (.xlsx) button gives you one sheet per table, with numbers saved as numbers. CSV and JSON export whichever table is selected. It’s all generated in your browser. Text starting with =, +, - or @ gets a leading apostrophe so Excel won’t run it as a formula (that’s the CWE-1236 spreadsheet-injection issue). If you want a PostgreSQL version of the schema and data, use the PostgreSQL SQL export, but read the script before running it, because it’s a best-effort translation.',
    },
    {
        question: 'How do I open an iMessage chat.db or Chrome History file and decode 1601/2001 timestamps?',
        answer:
            'Copy the file out of the app’s folder first (Chrome History, Firefox places.sqlite, an iMessage chat.db or sms.db) and open the copy. In the data grid, numbers that fall in the usual ranges for Chrome/WebKit microseconds since 1601, Apple CoreData time since 2001, or Unix time get a readable UTC date next to them. It’s a guess based on how big the number is, so a plain count that happens to look like a date can be labelled by mistake. Check against the column name.',
    },
    {
        question: 'How do I open a companion .sqlite-wal file or inspect deleted rows in freelist space?',
        answer:
            'Open the main .db or .sqlite file first, then press + Attach .db-wal in the Forensics & PII tab. The committed frames from the WAL are applied on top of the main file and your tables reload, so rows written since the last checkpoint show up, along with a count of the frames and transactions that were merged. Frames that were never committed are ignored. In our test, a database with five uncheckpointed inserts showed all six rows after attaching its WAL. The WAL has to belong to that exact database file. The same tab also scans freelist pages and unused gaps for readable text left behind by deleted rows. It’s a text-pattern scan, not a full record rebuild, so expect fragments. Anonymize PII & Wipe Residue and VACUUM are there for cleaning up before you share a file.',
    },
    {
        question: 'How do I generate an ER diagram or Drizzle / Prisma schema from a binary SQLite file?',
        answer:
            'Head to the ERD & ORM tab, which works as a simple sqlite erd viewer. The diagram draws the FOREIGN KEY constraints declared in the schema and also guesses relations from column names ending in _id, so double-check the guessed ones. You can download the diagram as .svg, or copy and download Drizzle (schema.ts), Prisma (schema.prisma), PostgreSQL, Mermaid or DBML output. Treat generated schemas as a starting point; they usually need a quick read-through.',
    },
    {
        question: 'Can DB Browser for SQLite generate an ERD?',
        answer:
            'As far as we can tell, the standard DB Browser for SQLite has no ER diagram feature. A request on its GitHub tracker says as much, and a maintainer replied that early ERD work was being added but wasn’t ready at that time. Versions change, so check the one you have. This page draws an ER diagram from the schema of the file you open, using the declared FOREIGN KEY constraints and, as a guess, columns whose names end in _id. Download it as .svg or copy Mermaid or DBML from the ERD & ORM tab. DB Browser is still the better pick for very large files, SQLCipher databases and full SQL.',
    },
    {
        question: 'How can I compare (diff) two SQLite databases online without uploading them?',
        answer:
            'Open Side-by-Side Database Diff in the Export & Diff tab and choose a second .sqlite, .db or .sql file. The comparison runs in your browser and lists tables that were added or removed, columns that were added, removed or changed type, and the difference in row counts. You also get an SQL script for the schema changes. It doesn’t compare row contents, so it can’t tell you which individual rows were edited.',
    },
    {
        question: 'Can I run DuckDB analytical queries like SUMMARIZE on SQLite tables—or open .parquet files here?',
        answer:
            'Yes for DuckDB-style statements, on the SQLite tables you’ve loaded: SUMMARIZE <table>, DESCRIBE, SELECT * EXCLUDE (...) and GROUP BY ALL. A .duckdb file opens only as a read-only import with size limits (see the next question). Parquet files don’t open here; for those, use our Parquet, Avro & Feather Viewer at /developer/parquet-viewer.',
    },
    {
        question: 'Can I view a .duckdb file online here?',
        answer:
            'Yes, as a read-only import. Drop a .duckdb file and the page loads a DuckDB engine (WebAssembly) from our own site, reads the tables once and converts them into ordinary SQLite-style tables in your tab. After that the grid, SQL console, ER diagram, linter and exports work as they do for a SQLite file. Limits: 100 MB per file and 250,000 rows in total; anything bigger is refused with a message rather than cut short. Views and sequences are listed but not imported, and numbers that don’t fit safely in JavaScript (HUGEINT, DECIMAL, very large BIGINT) are kept as exact text. Files from a newer DuckDB than the bundled v1.5.4 are rejected; save a copy with ATTACH \'copy.duckdb\' AS c (STORAGE_VERSION \'v1.4.0\') or export instead. For one table, COPY (SELECT * FROM my_table) TO \'my_table.csv\' (HEADER, DELIMITER \',\') gives a CSV that opens here, and COPY (SELECT * FROM my_table) TO \'my_table.parquet\' (FORMAT PARQUET) gives a file for our Parquet viewer at /developer/parquet-viewer. SQLite page-level tools don’t apply to a DuckDB file.',
    },
    {
        question: 'What is the maximum SQLite file size I can open in the browser, and when should I use desktop DB Browser?',
        answer:
            'There’s no fixed limit, because everything sits in your browser’s memory. An 11 MB test database with 3,000 rows parsed in well under a second on a development machine, but the real ceiling depends on your device and browser, and very large files can be slow or fail to load. For .duckdb files the limits are fixed at 100 MB and 250,000 rows in total. For multi-gigabyte databases, SQLCipher-encrypted files or heavy SQL such as subqueries, CTEs and window functions, use desktop DB Browser for SQLite.',
    },
    {
        question: 'Why does KivaroTools use a zero-CDN TypeScript B-tree parser instead of external WASM?',
        answer:
            'Plenty of browser viewers pull a .wasm file from a third-party CDN, and a strict Content-Security-Policy can block that. For SQLite files the parser here is plain TypeScript that reads the 100-byte header and the B-tree pages in your browser, so there’s no extra binary to fetch. The only WebAssembly involved is the DuckDB engine used for .duckdb files, and it’s loaded from our own site, only when you open one. Your database files are processed locally and aren’t uploaded to KivaroTools servers. The website itself may still load general analytics or other third-party resources.',
    },
    {
        question: 'How do I find and fix missing foreign-key indexes and orphaned rows?',
        answer:
            'The Linter & Stats tab runs twelve checks: missing primary key, unindexed foreign key, orphaned foreign-key rows, relations implied by _id column names, freelist fragmentation, unindexed filter columns with many distinct values, mixed data types in one column, unmasked PII or credentials, small page size or legacy journal mode, very large inline text or blobs, duplicate indexes and recoverable deleted text. 1-Click Auto-Optimize creates the missing foreign-key indexes and removes orphaned child rows, then recalculates the health score; on the SaaS Prod sample it goes from 76 to 100. Read the list before pressing the button, because deleting orphaned rows can’t be undone.',
    },
];

export default function SqliteExplorerSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: SQLITE_EXPLORER_FAQS.map((faq) => ({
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
        name: 'How to Open, Query, Edit, and Export a SQLite (.db / .sqlite3) File Online',
        description:
            'Open a .sqlite, .db or .sql file in your browser, run SQL, edit rows, draw an ER diagram, generate Drizzle or Prisma schemas, check the schema with the linter, and export to Excel, CSV, JSON or a rebuilt .sqlite file.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Open a Local .sqlite / .db File or Load a Sample Database',
                text: 'Click Open File (or drop a file on the box) to load a .sqlite, .db, .sqlite3 or .sql file, or a .duckdb file as a read-only import. If the database uses WAL mode, attach its .db-wal afterwards in Forensics & PII. CSV, TSV and JSON files open as a single table. If you just want to look around, pick one of the four built-in samples: Campus DB, SaaS Prod, Forensic DB or Chrome / iOS.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Run SQL Queries or Edit Rows Inline',
                text: 'In the Data & SQL tab, run SELECT, JOIN, PRAGMA or SUMMARIZE statements, click a cell to edit it, add rows, or create a new table. Changes stay in memory until you export.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Generate SVG ER Diagrams, ORM Schemas & Run the Schema Linter',
                text: 'ERD & ORM gives you the diagram and Drizzle, Prisma and PostgreSQL output. Linter & Stats runs twelve schema checks and can add missing foreign-key indexes. Forensics & PII shows the 100-byte header, leftover text in freelist pages and a PII scrubber.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Export to .sqlite, Excel (.xlsx), CSV or JSON, or Diff Two Databases',
                text: 'In Export & Diff, save the database as .sqlite, download all tables as .xlsx or the selected table as .csv or .json, copy SQL and schema formats, or compare two databases with the schema diff.',
            },
        ],
    };

    return (
        <article className="not-prose mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* ============================================================================
                SECTION 1: EXECUTIVE OVERVIEW & PRIVACY DISCLOSURE
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-viewer-overview"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <h2
                        id="sqlite-viewer-overview"
                        className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                    >
                        SQLite Viewer Online, .db File Viewer &amp; In-Browser SQLite Editor
                    </h2>
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 shrink-0">
                        <Sparkles className="h-3.5 w-3.5" />
                        Read + Write · Zero-CDN B-Tree
                    </span>
                </div>

                <p className="mt-3 w-full text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    Use this free browser-based <strong>sqlite viewer online</strong>, <strong>db file viewer</strong>, <strong>database viewer</strong> and{' '}
                    <strong>sqlite editor online</strong> to <strong>open sqlite file online</strong> (
                    <code>.sqlite</code>, <code>.db</code>, <code>.sqlite3</code> and <code>.sql</code>) without installing
                    anything. It works as a light <strong>sqlite browser online</strong> and{' '}
                    <strong>db browser for sqlite online</strong> alternative: browse tables, run SQL (including
                    DuckDB-style <code>SUMMARIZE</code> and <code>SELECT * EXCLUDE</code>), open <code>.duckdb</code> files as a
                    read-only import for a basic <strong>duckdb online</strong> view, edit
                    cells, save a rebuilt <code>.sqlite</code> file, and export <strong>sqlite to excel</strong>{' '}
                    (<code>.xlsx</code>) or <strong>sqlite to csv</strong> for free, with no signup.
                </p>

                <blockquote className="p-4 my-6 bg-indigo-50/80 border-l-4 border-indigo-600 rounded-r-xl dark:bg-slate-800/80 not-italic">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Local Browser Processing &amp; Scope Disclosure:</strong> Your database files are
                        processed locally in your browser and are not uploaded to KivaroTools servers. The website may
                        still load general analytics or other third-party website resources. Everything is held in browser
                        memory, so very large files can be slow or fail to open. Encrypted SQLCipher / WhatsApp{' '}
                        <code>.crypt</code> databases are not supported, <code>.duckdb</code> files open as a read-only import (100 MB, 250,000 rows), and{' '}
                        <code>.parquet</code> files are handled by our{' '}
                        <Link
                            href="/developer/parquet-viewer"
                            className="font-semibold text-indigo-700 dark:text-indigo-400 hover:underline"
                        >
                            Parquet, Avro &amp; Feather Viewer
                        </Link>
                        .
                    </p>
                </blockquote>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400">
                            <Database className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            Read/Write SQLite + DuckDB Analytical SQL
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Edit cells inline, create tables, and run <code>JOIN</code>, <code>GROUP BY</code>,{' '}
                            <code>SUMMARIZE</code> and <code>EXPLAIN QUERY PLAN</code>, and you can query views and <code>sqlite_master</code>. Subqueries, CTEs and UNION
                            are not supported yet. Save the result as a new <code>.sqlite</code> file.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                            <Layers className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            SVG ER Diagrams + Drizzle &amp; Prisma ORM
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Generate an interactive <strong>sqlite er diagram</strong> (Vector <code>.svg</code>,
                            Mermaid, DBML) plus <strong>sqlite to drizzle schema</strong>,{' '}
                            <strong>sqlite to prisma schema</strong>, and PostgreSQL migrations.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                            <HardDrive className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            100-Byte Header, Freelist Carver &amp; PII Scrubber
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Read the Page 1 header fields, attach a <code>.db-wal</code> to merge recent writes,
                            see Chrome 1601 / Apple 2001 timestamps as dates, spot text left in freelist pages, and mask
                            emails, tokens and card numbers in one click.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 2: HOW TO USE IN 4 STEPS
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-how-to"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
            >
                <div>
                    <h2
                        id="sqlite-how-to"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        How to Browse, Query, Edit &amp; Export SQLite (.db / .sqlite3) Files in 4 Steps
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                        Go from a raw database file to a spreadsheet, an ORM schema or a schema migration script:
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        {
                            step: 'Step 1: Open a Local File or Click a Sample Pill',
                            body: 'Click Open File to load a .sqlite, .db, .sqlite3 or .sql file, or start with one of the four samples (Campus DB, SaaS Prod, Forensic DB, Chrome / iOS).',
                        },
                        {
                            step: 'Step 2: Run SQL / DuckDB Queries & Edit Inline',
                            body: 'In Data & SQL, run SELECT, JOIN, PRAGMA or SUMMARIZE, sort and filter the grid, click a cell to edit it, or use Add Row and New Table.',
                        },
                        {
                            step: 'Step 3: Inspect ERDs, Auto-Fix Indexes & Scrub Forensics',
                            body: 'Download the ER diagram (.svg) or Drizzle/Prisma code in ERD & ORM, add missing foreign-key indexes in Linter & Stats, or check the header and wipe leftover text in Forensics & PII.',
                        },
                        {
                            step: 'Step 4: Export to Excel, CSV or .sqlite, or Run a Side-by-Side DB Diff',
                            body: 'Open Export & Diff to save a .sqlite, export sqlite to excel online (.xlsx) or sqlite to csv online for the selected table, or diff two SQLite databases locally.',
                        },
                    ].map((s) => (
                        <div
                            key={s.step}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0"
                        >
                            <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{s.step}</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.body}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ============================================================================
                SECTION 3: WORKED EXAMPLES & 100-BYTE HEADER REFERENCE
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-examples-and-header"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Terminal className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        <h2
                            id="sqlite-examples-and-header"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            Worked Examples: DuckDB Analytical SQL, Drizzle ORM &amp; 100-Byte Header Decoding
                        </h2>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Both examples were run on the built-in <code>cloudscale_saas_prod.sqlite</code> sample:
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                        <div className="text-indigo-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                            Example 1: DuckDB SUMMARIZE &amp; EXCLUDE on SQLite Tables
                        </div>
                        <pre className="leading-relaxed overflow-x-auto max-w-full">{`-- Column-by-column profile in one command:
SUMMARIZE orders;

-- Omit bulky JSON column via DuckDB EXCLUDE:
SELECT * EXCLUDE (metadata_json)
FROM orders
WHERE status = 'PAID'
ORDER BY amount_usd DESC;`}</pre>
                    </div>

                    <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                        <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                            Example 2: Generated Drizzle ORM Schema (schema.ts, shortened)
                        </div>
                        <pre className="leading-relaxed overflow-x-auto max-w-full">{`import { sqliteTable, integer, text, real, blob, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey(),
  organization_id: integer('organization_id').notNull().references(() => organizations.id),
  full_name: text('full_name').notNull(),
  plan_tier: text('plan_tier').notNull(),
});`}</pre>
                    </div>
                </div>

                <div className="pt-2 space-y-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Cpu className="h-4 w-4 text-indigo-600" />
                        <span>100-Byte SQLite 3 Binary Header Specification (Page 1, Bytes 0–99)</span>
                    </h3>
                    <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="min-w-[680px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                                <tr>
                                    <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Offset (Size)</th>
                                    <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Header Field</th>
                                    <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Values</th>
                                    <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Forensic &amp; Performance Meaning</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                <tr>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">0..15 (16 B)</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Magic String</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">&quot;SQLite format 3\0&quot;</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">Marks a valid SQLite 3 file whatever the extension is (<code>.db</code>, <code>.sqlite3</code>).</td>
                                </tr>
                                <tr>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">16..17 (2 B)</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Page Size</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">512–65536 B</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">Modern SQLite defaults to <code>4096</code> bytes per B-tree page.</td>
                                </tr>
                                <tr>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">18..19 (2 B)</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Write/Read Version</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">1=Rollback, 2=WAL</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700"><code>2</code> indicates Write-Ahead Logging (<code>.db-wal</code>) mode.</td>
                                </tr>
                                <tr>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">32..39 (8 B)</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Freelist</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">Trunk page no. + page count</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">Non-zero means deleted pages have not been vacuumed, so they may still hold readable text (see Forensics & PII).</td>
                                </tr>
                                <tr>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">56..59 (4 B)</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Text Encoding</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">1=UTF-8, 2/3=UTF-16</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">Controls how TEXT record payloads are decoded.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 4: HONEST COMPETITOR COMPARISON TABLE (UPDATED FOR REAL RIVALS)
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-competitor-matrix"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
            >
                <div>
                    <h2
                        id="sqlite-competitor-matrix"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Browser SQLite Viewer vs. Desktop DB Browser &amp; Online Incumbents (Honest Comparison)
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                        Desktop DB Browser for SQLite is the better choice for heavy work. Other online viewers differ from one another, so check what they offer today:
                    </p>
                </div>

                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[640px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Capability</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold text-indigo-600 dark:text-indigo-400">KivaroTools Studio</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Desktop DB Browser (DB4S)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    Install and privacy
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Nothing to install; files are read inside your browser tab</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Installed app; files stay on your machine</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    SQL support
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Basic SELECT, JOIN, GROUP BY, simple DML; no subqueries, CTEs, UNION or window functions yet</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Full SQLite engine, so every statement SQLite supports</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    Saving changes
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Writes a rebuilt <code>.sqlite</code> from the in-memory tables, views and triggers; check it with integrity_check</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Writes to the original database through SQLite itself</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    Excel (<code>.xlsx</code>) &amp; CSV export
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">All tables to <code>.xlsx</code> (one sheet each), selected table to CSV or JSON, plus SQL dumps</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">CSV, JSON and SQL</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    ER diagram &amp; Drizzle/Prisma output
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">SVG, Mermaid and DBML diagram plus Drizzle and Prisma schemas</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">No built-in ER diagram or ORM export that we know of</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    WAL, encryption &amp; very large files
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Merges committed WAL frames when you attach the -wal; no SQLCipher; limited by browser memory</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Reads WAL through SQLite, supports SQLCipher builds, handles large files</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ============================================================================
                SECTION 5: 3 PRACTICAL WORKFLOWS (REPLACES 32-PHRASE KEYWORD DUMP) & TROUBLESHOOTING
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-workflows-and-troubleshooting"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div>
                    <h2
                        id="sqlite-workflows-and-troubleshooting"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Practical Database Workflows &amp; Common SQLite Pitfalls
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                        Everyday jobs you can do in the browser, and a few mistakes worth knowing about:
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                            1. Browse, Edit &amp; Export .db / .sqlite3
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Use as a <strong>db file viewer online</strong>, <strong>sqlite database viewer online</strong>,
                            and <strong>sqlite3 viewer online</strong> to inspect tables and convert the selected table to{' '}
                            <strong>sqlite to excel</strong>, <strong>sqlite to csv</strong> or{' '}
                            <strong>sqlite to json online</strong> without leaving the page.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                            2. ERD, ORM &amp; Migration Diffs
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Generate an interactive <strong>sqlite er diagram online</strong>, create{' '}
                            <strong>sqlite to postgresql online</strong> SQL, Drizzle or Prisma schemas, and run{' '}
                            <strong>sqlite diff</strong> to get a schema script such as <code>ALTER TABLE ... ADD COLUMN</code>.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                            3. Forensics, DuckDB &amp; PII Scrubbing
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Run <code>SUMMARIZE</code> column stats on your tables, open a <code>.duckdb</code> file as a read-only{' '}
                            <strong>duckdb viewer online</strong> import, use it as a{' '}
                            <strong>sqlite wal viewer online</strong> by attaching the -wal to merge recent rows, find text left in freelist pages,
                            and mask PII before sharing <code>.sqlite</code> files.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {[
                        {
                            title: 'Missing Recent Rows from Uncheckpointed .db-wal',
                            body: 'In WAL mode, recent writes live in database.db-wal until checkpointed. Open the .db first, then use + Attach .db-wal in Forensics & PII so the committed rows are merged. You can also run PRAGMA wal_checkpoint(TRUNCATE); in SQLite before copying the file.',
                        },
                        {
                            title: 'Slow JOINs on Unindexed Foreign Keys',
                            body: 'SQLite auto-indexes PRIMARY KEYs but NOT FOREIGN KEY columns. Open Linter & Stats and use 1-Click Auto-Optimize to add an index for each one.',
                        },
                        {
                            title: 'Deleted Rows Still Recoverable in Shared Files',
                            body: 'DELETE FROM often leaves deleted text inside freelist pages until VACUUM runs. Use Anonymize PII & Wipe Residue in Forensics & PII, or run VACUUM, before exporting. The anonymizer masks emails, phone numbers, tokens, password hashes, card numbers and ID numbers; names and addresses are left alone.',
                        },
                        {
                            title: '17-Digit Timestamps in Chrome & iOS Databases',
                            body: 'Chrome History (WebKit 1601 microseconds) and iOS sms.db (CoreData 2001 nanoseconds) are shown as readable UTC dates in the Data & SQL grid. The match is based on the size of the value, so double-check odd columns.',
                        },
                    ].map((item) => (
                        <div
                            key={item.title}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0"
                        >
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>{item.title}</span>
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.body}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ============================================================================
                SECTION 6: FREQUENTLY ASKED QUESTIONS (12 INTERACTIVE ACCORDIONS)
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-faq"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <h2
                        id="sqlite-faq"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Frequently Asked Questions
                    </h2>
                </div>

                <div className="space-y-3">
                    {SQLITE_EXPLORER_FAQS.map((faq, index) => (
                        <details
                            key={index}
                            className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
                        >
                            <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                                <span>{faq.question}</span>
                                <span className="ml-2 text-slate-400 group-open:rotate-180 transition-transform shrink-0">
                                    &#9662;
                                </span>
                            </summary>
                            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 break-words">
                                {faq.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            {/* ============================================================================
                SECTION 7: RELATED DEVELOPER & DATA ENGINEERING TOOLS
                ============================================================================ */}
            <section
                aria-labelledby="sqlite-related-tools"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-2">
                    <Code2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <h2
                        id="sqlite-related-tools"
                        className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Related Developer &amp; Data Engineering Utilities
                    </h2>
                </div>
                <p className="w-full text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
                    Continue your database, columnar file, and API engineering workflow:
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        {
                            href: '/developer/parquet-viewer',
                            title: 'Parquet, Avro & Feather Viewer + CSV/XLSX →',
                            desc: 'Inspect .parquet, .avro, and .feather files locally with 64-bit BigInt safety and 10 SQL DDLs.',
                        },
                        {
                            href: '/developer/sql-formatter',
                            title: 'SQL Formatter, Beautifier & Linter →',
                            desc: 'Format complex SQLite, PostgreSQL, DuckDB, MySQL, and Snowflake queries.',
                        },
                        {
                            href: '/developer/json-converter',
                            title: 'JSON to CSV, Excel (.xlsx), YAML & XML →',
                            desc: 'Flatten nested JSON exports into spreadsheets locally.',
                        },
                        {
                            href: '/developer/openapi-to-typescript',
                            title: 'OpenAPI to TypeScript, Zod & Mock Generator →',
                            desc: 'Compile OpenAPI 3.1/3.0 & Swagger 2.0 specs into TS types, Zod schemas & MSW v2.',
                        },
                        {
                            href: '/developer/har-analyzer',
                            title: 'HAR File Analyzer & Sanitizer →',
                            desc: 'Inspect HTTP waterfalls, scrub secrets, and export k6/Playwright scripts.',
                        },
                        {
                            href: '/developer/jwt-debugger',
                            title: 'JWT, PASETO & SAML 2.0 Debugger →',
                            desc: 'Decode and verify auth tokens and SSO assertions locally.',
                        },
                    ].map((tool) => (
                        <Link
                            key={tool.href}
                            href={tool.href}
                            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                        >
                            <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                                {tool.title}
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{tool.desc}</p>
                        </Link>
                    ))}
                </div>
            </section>
        </article>
    );
}