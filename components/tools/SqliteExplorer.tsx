"use client";

import React, { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
    Database,
    ShieldAlert,
    Upload,
    Download,
    Search,
    AlertTriangle,
    CheckCircle2,
    Code2,
    FileSpreadsheet,
    FileCode,
    Layers,
    Terminal,
    Cpu,
    Play,
    Copy,
    Check,
    Plus,
    Trash2,
    Info,
    Wrench,
    KeyRound,
    HardDrive,
    GitCompare,
    Lock,
    Table as TableIcon,
    Sparkles,
    X,
    ChevronLeft,
    ChevronRight,
    Clock,
    Maximize2,
    FileJson,
    Columns3,
} from 'lucide-react';

import {
    SQLITE_EXPLORER_ENGINE_VERSION,
    decodeForensicTimestamp,
    parseSqliteOrDuckDbFile,
    parseSqliteWalBytes,
    applySqliteWalToDatabase,
    exportBinarySqliteDatabase,
    syncWorkspaceBinaryTelemetry,
    executeSqlQuery,
    autoOptimizeDatabaseWorkspace,
    anonymizeDatabasePii,
    compareSqliteDatabases,
    compileAllDatabaseDeliverables,
    exportDatabaseCsv,
    exportDatabaseJson,
    exportDatabaseMarkdown,
    exportDatabaseXlsx,
    generateSampleDatabase,
    type SampleDatabaseId,
    type SqliteCellValue,
    type SqliteTableRecord,
    type SqliteWorkspaceState,
    type DatabaseDiffReport,
} from '@/lib/sqliteExplorerEngine';

type SqliteWorkbenchTab =
    | 'sql_runner'
    | 'erd_schema'
    | 'linter_profiler'
    | 'binary_forensics'
    | 'export_diff';

const SAMPLE_DATABASES: {
    id: SampleDatabaseId;
    shortTitle: string;
    badge: string;
    subtitle: string;
}[] = [
        {
            id: 'university_students',
            shortTitle: 'Campus DB',
            badge: 'Beginner',
            subtitle: '36 students, 6 courses & 36 enrollments — clean schema for learning SQL, JOINs & pagination.',
        },
        {
            id: 'saas_ecommerce',
            shortTitle: 'SaaS Prod',
            badge: 'Relational',
            subtitle: '3 relational tables (organizations, users, orders), 12 rows, 2 unindexed FKs (76/100 → 100/100 via Auto-Optimize).',
        },
        {
            id: 'finledger_forensic_demo',
            shortTitle: 'Forensic DB',
            badge: 'Forensics',
            subtitle: 'Contains 2 deleted offshore wire rows in freelist space, orphaned FK row & live PII to test 1-Click Fix.',
        },
        {
            id: 'browser_mobile_artifacts',
            shortTitle: 'Chrome / iOS',
            badge: 'Timestamps',
            subtitle: 'WebKit 1601 microsecond timestamps & Apple CoreData 2001 nanosecond timestamps.',
        },
    ];

function isSimpleEditableSelectQuery(sql: string, activeTableName: string | undefined): boolean {
    if (!activeTableName) return false;
    const clean = sql
        .replace(/--.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim()
        .replace(/;+\s*$/, '')
        .trim();
    const m = clean.match(
        /^SELECT\s+\*\s+FROM\s+(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z0-9_]+))(?:\s+ORDER\s+BY\s+[\s\S]+?)?(?:\s+LIMIT\s+\d+(?:\s+OFFSET\s+\d+)?)?$/i
    );
    if (!m) return false;
    const tbl = (m[1] || m[2] || m[3] || m[4] || '').trim();
    return tbl.toLowerCase() === activeTableName.toLowerCase();
}

export default function SqliteExplorer() {
    const [activeSampleId, setActiveSampleId] = useState<SampleDatabaseId | null>(null);

    const [workspace, setWorkspace] = useState<SqliteWorkspaceState | null>(null);
    const [isDragging, setIsDragging] = useState<boolean>(false);

    const [activeTab, setActiveTab] = useState<SqliteWorkbenchTab>('sql_runner');
    const [showSqlEditor, setShowSqlEditor] = useState<boolean>(false);
    const [showSpecs, setShowSpecs] = useState<boolean>(false);
    const [showAddRowDrawer, setShowAddRowDrawer] = useState<boolean>(false);
    const [showNewTableDrawer, setShowNewTableDrawer] = useState<boolean>(false);
    const [statusBanner, setStatusBanner] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Tab 1: Grid, SQL draft, History, Pagination & Cell Inspector state
    const [sqlDraft, setSqlDraft] = useState<string>('');
    const [queryHistory, setQueryHistory] = useState<string[]>([]);
    const [showHistoryMenu, setShowHistoryMenu] = useState<boolean>(false);
    const [rowSearchFilter, setRowSearchFilter] = useState<string>('');
    const [gridSortColumn, setGridSortColumn] = useState<string | null>(null);
    const [gridSortDirection, setGridSortDirection] = useState<'asc' | 'desc'>('asc');
    const [pageSize, setPageSize] = useState<number>(25);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [copiedMarkdown, setCopiedMarkdown] = useState<boolean>(false);
    const [inspectedCell, setInspectedCell] = useState<{
        column: string;
        rowIndex: number;
        value: SqliteCellValue;
    } | null>(null);
    const [copiedInspectedCell, setCopiedInspectedCell] = useState<boolean>(false);
    const [newRowInputs, setNewRowInputs] = useState<Record<string, string>>({});
    const [recentlyAddedRowIndex, setRecentlyAddedRowIndex] = useState<number | null>(null);
    const [rowActionNotice, setRowActionNotice] = useState<string | null>(null);
    const [newTableNameInput, setNewTableNameInput] = useState<string>('');
    const [tableActionNotice, setTableActionNotice] = useState<string | null>(null);

    // Tab 2: Schema & ORM
    const [schemaCodeFormat, setSchemaCodeFormat] = useState<
        'drizzle_ts' | 'prisma' | 'postgres_sql' | 'sqlite_sql' | 'mermaid_erd' | 'dbml'
    >('drizzle_ts');
    const [copiedTab2Schema, setCopiedTab2Schema] = useState<boolean>(false);

    // Tab 3: Linter & Profiler
    const [linterActionNotice, setLinterActionNotice] = useState<string | null>(null);
    const [profilerTableFilter, setProfilerTableFilter] = useState<string>('ALL');

    // Tab 4: Forensics & PII
    const [forensicActionNotice, setForensicActionNotice] = useState<string | null>(null);

    // Tab 5: Export & Diff
    const [exportFormat, setExportFormat] = useState<
        | 'table_json'
        | 'sqlite_sql'
        | 'postgres_sql'
        | 'duckdb_sql'
        | 'drizzle_ts'
        | 'prisma'
        | 'mermaid_erd'
        | 'dbml'
        | 'certificate_json'
    >('drizzle_ts');
    const [copiedExport, setCopiedExport] = useState<boolean>(false);
    const [diffReport, setDiffReport] = useState<DatabaseDiffReport | null>(null);
    const [diffNotice, setDiffNotice] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const rawDbBytesRef = useRef<Uint8Array | null>(null);
    const walInputRef = useRef<HTMLInputElement | null>(null);
    const diffInputRef = useRef<HTMLInputElement | null>(null);

    const compiled = useMemo(
        () => (workspace ? compileAllDatabaseDeliverables(workspace) : null),
        [workspace]
    );

    const [manualQueryResult, setManualQueryResult] = useState<ReturnType<typeof executeSqlQuery>['result'] | null>(
        null
    );

    const liveQueryExecution = useMemo(() => {
        if (!workspace) {
            return {
                columns: [] as string[],
                rows: [] as Record<string, SqliteCellValue>[],
                executionTimeMs: 0,
                rowsAffected: 0,
                isMutation: false,
                explainPlan: [] as string[],
                scanStrategy: 'IDLE',
                error: null as string | null,
            };
        }
        if (manualQueryResult) return manualQueryResult;
        return executeSqlQuery(workspace, workspace.activeSqlQuery).result;
    }, [workspace, manualQueryResult]);

    const activeTableObj = useMemo(
        () =>
            workspace
                ? workspace.tables.find((t) => t.name === workspace.activeTableName) ||
                workspace.tables[0] ||
                null
                : null,
        [workspace]
    );

    const gridColumns = useMemo(() => {
        if (!liveQueryExecution.error && liveQueryExecution.columns.length > 0) {
            return liveQueryExecution.columns;
        }
        return activeTableObj ? activeTableObj.columns.map((c) => c.name) : [];
    }, [liveQueryExecution, activeTableObj]);

    const filteredDisplayRows = useMemo(() => {
        const sourceRows = liveQueryExecution.error ? activeTableObj?.rows || [] : liveQueryExecution.rows;
        let rows = sourceRows;
        if (rowSearchFilter.trim()) {
            const q = rowSearchFilter.toLowerCase();
            rows = rows.filter((r) =>
                Object.values(r).some((v) => v !== null && String(v).toLowerCase().includes(q))
            );
        }
        if (gridSortColumn) {
            rows = [...rows].sort((a, b) => {
                const va = a[gridSortColumn];
                const vb = b[gridSortColumn];
                if (va === vb) return 0;
                if (va === null || va === undefined) return 1;
                if (vb === null || vb === undefined) return -1;
                if (typeof va === 'number' && typeof vb === 'number') {
                    return gridSortDirection === 'asc' ? va - vb : vb - va;
                }
                return gridSortDirection === 'asc'
                    ? String(va).localeCompare(String(vb))
                    : String(vb).localeCompare(String(va));
            });
        }
        return rows;
    }, [liveQueryExecution, activeTableObj, rowSearchFilter, gridSortColumn, gridSortDirection]);

    const totalRowCount = useMemo(
        () => (workspace ? workspace.tables.reduce((acc, t) => acc + t.rows.length, 0) : 0),
        [workspace]
    );

    const executedSql = manualQueryResult ? manualQueryResult.sql : workspace?.activeSqlQuery || '';

    const isEditableTableView = useMemo(() => {
        if (!workspace || !activeTableObj || liveQueryExecution.error) return false;
        if (manualQueryResult && !manualQueryResult.isMutation) {
            return isSimpleEditableSelectQuery(manualQueryResult.sql, activeTableObj.name);
        }
        return isSimpleEditableSelectQuery(executedSql, activeTableObj.name);
    }, [workspace, activeTableObj, liveQueryExecution.error, manualQueryResult, executedSql]);

    const totalPages = Math.max(1, Math.ceil(filteredDisplayRows.length / pageSize));
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const pageStartIndex = (safeCurrentPage - 1) * pageSize;
    const paginatedRows = useMemo(
        () => filteredDisplayRows.slice(pageStartIndex, pageStartIndex + pageSize),
        [filteredDisplayRows, pageStartIndex, pageSize]
    );

    const dynamicPresetQueries = useMemo(() => {
        if (!workspace) return [];
        const tbl = activeTableObj || workspace.tables[0];
        if (!tbl) return [];
        const presets: { label: string; sql: string; description: string }[] = [
            {
                label: 'Top 25',
                sql: `SELECT * FROM ${tbl.name} LIMIT 25;`,
                description: `View first 25 rows of ${tbl.name}`,
            },
            {
                label: 'Count',
                sql: `SELECT COUNT(*) AS total_rows FROM ${tbl.name};`,
                description: `Count total rows in ${tbl.name}`,
            },
        ];

        // Context-aware JOIN preset from actual schema FKs
        if (activeSampleId === 'saas_ecommerce') {
            presets.push({
                label: 'JOIN & Spend',
                sql: 'SELECT u.id, u.full_name, u.plan_tier, COUNT(o.id) AS total_orders, SUM(o.amount_usd) AS lifetime_spend_usd FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.id ORDER BY lifetime_spend_usd DESC;',
                description: 'Joins users and orders with GROUP BY aggregation',
            });
        } else if (compiled && compiled.inferredForeignKeys.length > 0) {
            const fk =
                compiled.inferredForeignKeys.find(
                    (f) => f.fromTable === tbl.name || f.toTable === tbl.name
                ) || compiled.inferredForeignKeys[0];
            presets.push({
                label: `JOIN ${fk.fromTable}`,
                sql: `SELECT * FROM ${fk.fromTable} a LEFT JOIN ${fk.toTable} b ON a.${fk.fromColumn} = b.${fk.toColumn} LIMIT 25;`,
                description: `Join ${fk.fromTable}.${fk.fromColumn} with ${fk.toTable}.${fk.toColumn}`,
            });
        }

        presets.push({
            label: 'SUMMARIZE',
            sql: `SUMMARIZE ${tbl.name};`,
            description: `Run DuckDB columnar statistical summary on ${tbl.name}`,
        });

        const firstCol = tbl.columns[0]?.name || 'id';
        const sampleVal = tbl.rows[0]?.[firstCol];
        const formattedSample =
            typeof sampleVal === 'number'
                ? String(sampleVal)
                : sampleVal !== null && sampleVal !== undefined
                    ? `'${String(sampleVal).replace(/'/g, "''")}'`
                    : '1';
        presets.push({
            label: 'EXPLAIN PLAN',
            sql: `EXPLAIN QUERY PLAN SELECT * FROM ${tbl.name} WHERE ${firstCol} = ${formattedSample};`,
            description: `Inspect index vs. table scan strategy on ${tbl.name}`,
        });

        presets.push(
            {
                label: 'Table Info',
                sql: `PRAGMA table_info(${tbl.name});`,
                description: `Inspect column types, NOT NULL, and PK flags on ${tbl.name}`,
            },
            {
                label: 'FK Check',
                sql: 'PRAGMA foreign_key_check;',
                description: 'Audit all child rows for orphaned foreign-key references',
            }
        );

        return presets;
    }, [workspace, activeTableObj, activeSampleId, compiled]);

    const handleSelectSample = (sampleId: SampleDatabaseId) => {
        setErrorMessage(null);
        setManualQueryResult(null);
        setRowActionNotice(null);
        setLinterActionNotice(null);
        setForensicActionNotice(null);
        setInspectedCell(null);
        setCurrentPage(1);
        setRowSearchFilter('');
        const nextWs = generateSampleDatabase(sampleId);
        setActiveSampleId(sampleId);
        setWorkspace(nextWs);
        setSqlDraft(nextWs.activeSqlQuery);
        setQueryHistory([nextWs.activeSqlQuery]);
        setStatusBanner(null);
    };

    const processUploadedFile = async (file: File) => {
        setErrorMessage(null);
        setManualQueryResult(null);
        try {
            const buf = await file.arrayBuffer();
            const bytes = new Uint8Array(buf);
            const lowerName = file.name.toLowerCase();

            if (lowerName.endsWith('-wal') || lowerName.endsWith('.wal')) {
                if (!workspace) {
                    setErrorMessage('Please open the main .sqlite or .db file first before attaching a companion .db-wal file.');
                    return;
                }
                const baseBinary = rawDbBytesRef.current || exportBinarySqliteDatabase(workspace);
                const merged = applySqliteWalToDatabase(baseBinary, bytes, workspace.fileName, file.name);
                setWorkspace(merged.workspace);
                setSqlDraft(merged.workspace.activeSqlQuery);
                setManualQueryResult(null);
                setActiveTab('sql_runner');
                setStatusBanner(
                    merged.mergedFrameCount > 0
                        ? `Merged WAL "${file.name}": applied ${merged.mergedFrameCount} committed frame(s) across ${merged.committedTransactionCount} transaction(s).`
                        : `Loaded WAL "${file.name}" (${merged.walSummary.totalFrames} frame(s), 0 new committed transactions).`
                );
                setForensicActionNotice(
                    `Loaded WAL "${file.name}" (${merged.walSummary.totalFrames} frame(s), ${merged.mergedFrameCount} merged, checkpoint #${merged.walSummary.checkpointSequence}).`
                );
            } else {
                const hasDuckMagic = bytes.byteLength >= 12 && bytes[8] === 0x44 && bytes[9] === 0x55 && bytes[10] === 0x43 && bytes[11] === 0x4b;
                const isDuck = hasDuckMagic || /\.duckdb$/i.test(file.name);
                const parsedWs = isDuck
                    ? await (await import('@/lib/duckdbBridge')).openDuckDbFile(bytes, file.name, (msg) => setStatusBanner(msg))
                    : parseSqliteOrDuckDbFile(bytes, file.name);
                rawDbBytesRef.current =
                    parsedWs.engineFormat === 'SQLITE3_BINARY' ? bytes : exportBinarySqliteDatabase(parsedWs);
                setActiveSampleId(null);
                setWorkspace(parsedWs);
                setSqlDraft(parsedWs.activeSqlQuery);
                setQueryHistory([parsedWs.activeSqlQuery]);
                setCurrentPage(1);
                setRowSearchFilter('');
                setInspectedCell(null);
                setActiveTab('sql_runner');
                const viewSuffix = parsedWs.views && parsedWs.views.length > 0 ? `, ${parsedWs.views.length} views` : '';
                const notesSuffix = parsedWs.importNotes && parsedWs.importNotes.length > 0 ? ` — ${parsedWs.importNotes.join(' | ')}` : '';
                setStatusBanner(`Opened "${file.name}" (${parsedWs.tables.length} tables${viewSuffix})${notesSuffix}.`);
            }
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : 'Unable to parse uploaded database file.');
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        await processUploadedFile(file);
        e.target.value = '';
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            await processUploadedFile(file);
        }
    };

    const handleRunSql = (customSql?: string) => {
        if (!workspace) return;
        setErrorMessage(null);
        setInspectedCell(null);
        setCurrentPage(1);
        const sqlToRun = (customSql ?? sqlDraft).trim();
        if (!sqlToRun) return;
        if (customSql) {
            setSqlDraft(customSql);
        }
        setQueryHistory((prev) => [sqlToRun, ...prev.filter((q) => q !== sqlToRun)].slice(0, 10));
        const { result, updatedWorkspace } = executeSqlQuery(workspace, sqlToRun);
        if (result.isMutation && !result.error) {
            setWorkspace(
                syncWorkspaceBinaryTelemetry({
                    ...updatedWorkspace,
                    activeSqlQuery: sqlToRun,
                })
            );
            setManualQueryResult(result);
            setRowActionNotice(`Executed SQL (${result.rowsAffected} row(s) affected) in ${result.executionTimeMs} ms.`);
        } else {
            setWorkspace((prev) => (prev ? { ...prev, activeSqlQuery: sqlToRun } : prev));
            setManualQueryResult(result);
        }
    };

    const handleAddRowToActiveTable = () => {
        if (!workspace || !activeTableObj) return;
        setErrorMessage(null);
        const newRow: Record<string, SqliteCellValue> = {};

        activeTableObj.columns.forEach((col, cIdx) => {
            const rawInput = (newRowInputs[col.name] ?? '').trim();
            if (rawInput !== '') {
                if (/^NULL$/i.test(rawInput)) {
                    newRow[col.name] = null;
                } else if (
                    (col.affinity === 'INTEGER' || col.affinity === 'REAL' || col.affinity === 'NUMERIC') &&
                    /^-?\d+(?:\.\d+)?$/.test(rawInput)
                ) {
                    newRow[col.name] = Number(rawInput);
                } else {
                    newRow[col.name] = rawInput;
                }
            } else {
                if (col.isPrimaryKey && col.affinity === 'INTEGER') {
                    const maxId = activeTableObj.rows.reduce(
                        (max, r) => Math.max(max, Number(r[col.name]) || 0),
                        0
                    );
                    newRow[col.name] = maxId + 1;
                } else if (col.affinity === 'INTEGER') {
                    newRow[col.name] = cIdx === 1 ? 1 : 100;
                } else if (col.affinity === 'REAL' || col.affinity === 'NUMERIC') {
                    newRow[col.name] = 250.0;
                } else if (/created|date|time/i.test(col.name)) {
                    newRow[col.name] = new Date().toISOString();
                } else if (/json/i.test(col.name)) {
                    newRow[col.name] = '{"source":"manual_insert"}';
                } else {
                    newRow[col.name] = `New_${col.name}_${activeTableObj.rows.length + 1}`;
                }
            }
        });

        const nextTables = workspace.tables.map((t) =>
            t.name === activeTableObj.name ? { ...t, rows: [newRow, ...t.rows] } : t
        );
        const nextSelectSql = `SELECT * FROM ${activeTableObj.name} LIMIT 50;`;
        setWorkspace((prev) =>
            prev
                ? syncWorkspaceBinaryTelemetry({
                    ...prev,
                    tables: nextTables,
                    activeSqlQuery: nextSelectSql,
                })
                : prev
        );
        setSqlDraft(nextSelectSql);
        setManualQueryResult(null);
        setNewRowInputs({});
        setRecentlyAddedRowIndex(0);
        setShowAddRowDrawer(false);

        const pkCol = activeTableObj.columns.find((c) => c.isPrimaryKey)?.name || activeTableObj.columns[0]?.name;
        setRowActionNotice(`Inserted row (${pkCol}=${newRow[pkCol]}) into "${activeTableObj.name}".`);
    };

    const handleCreateQuickTable = () => {
        if (!workspace) return;
        const cleanName =
            newTableNameInput
                .trim()
                .replace(/[^A-Za-z0-9_]/g, '_')
                .replace(/^(\d)/, 't_$1') || `custom_table_${workspace.tables.length + 1}`;

        if (workspace.tables.some((t) => t.name.toLowerCase() === cleanName.toLowerCase())) {
            setTableActionNotice(`Table "${cleanName}" already exists.`);
            return;
        }

        const newTbl: SqliteTableRecord = {
            name: cleanName,
            type: 'table',
            rootPage: workspace.tables.length + 2,
            createSql: `CREATE TABLE "${cleanName}" ("id" INTEGER PRIMARY KEY, "name" TEXT NOT NULL, "value" REAL NOT NULL, "created_at" TEXT NOT NULL)`,
            withoutRowId: false,
            strictMode: true,
            columns: [
                { name: 'id', rawType: 'INTEGER', affinity: 'INTEGER', notNull: true, isPrimaryKey: true, isAutoIncrement: true, isUnique: true, defaultValue: null },
                { name: 'name', rawType: 'TEXT', affinity: 'TEXT', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'value', rawType: 'REAL', affinity: 'REAL', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
                { name: 'created_at', rawType: 'TEXT', affinity: 'TIMESTAMP', notNull: true, isPrimaryKey: false, isAutoIncrement: false, isUnique: false, defaultValue: null },
            ],
            foreignKeys: [],
            indexes: [],
            rows: [
                { id: 1, name: `${cleanName}_item_1`, value: 100.0, created_at: new Date().toISOString() },
            ],
        };

        const nextSql = `SELECT * FROM ${cleanName} LIMIT 50;`;
        setWorkspace((prev) =>
            prev
                ? syncWorkspaceBinaryTelemetry({
                    ...prev,
                    tables: [...prev.tables, newTbl],
                    activeTableName: cleanName,
                    activeSqlQuery: nextSql,
                })
                : prev
        );
        setSqlDraft(nextSql);
        setManualQueryResult(null);
        setNewTableNameInput('');
        setShowNewTableDrawer(false);
        setTableActionNotice(`Created "${cleanName}".`);
    };

    const triggerDownload = (content: Uint8Array | string, fileName: string, mimeType: string) => {
        const blob =
            typeof content === 'string'
                ? new Blob([content], { type: mimeType })
                : new Blob([content as unknown as BlobPart], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const activeSchemaCodeText = useMemo(() => {
        if (!compiled) return '';
        if (schemaCodeFormat === 'drizzle_ts') return compiled.drizzleOrmSchemaTs;
        if (schemaCodeFormat === 'prisma') return compiled.prismaSchema;
        if (schemaCodeFormat === 'postgres_sql') return compiled.postgresMigrationSql;
        if (schemaCodeFormat === 'mermaid_erd') return compiled.mermaidErDiagram;
        if (schemaCodeFormat === 'dbml') return compiled.dbmlSchema;
        return compiled.sqliteSqlDump;
    }, [schemaCodeFormat, compiled]);

    const activeExportText = useMemo(() => {
        if (!compiled || !workspace) return '';
        if (exportFormat === 'table_json') {
            const tbl = activeTableObj || workspace.tables[0];
            return exportDatabaseJson(tbl ? tbl.rows : [], tbl ? tbl.columns.map((c) => c.name) : [], true);
        }
        if (exportFormat === 'sqlite_sql') return compiled.sqliteSqlDump;
        if (exportFormat === 'postgres_sql') return compiled.postgresMigrationSql;
        if (exportFormat === 'duckdb_sql') return compiled.duckdbAnalyticalSql;
        if (exportFormat === 'drizzle_ts') return compiled.drizzleOrmSchemaTs;
        if (exportFormat === 'prisma') return compiled.prismaSchema;
        if (exportFormat === 'mermaid_erd') return compiled.mermaidErDiagram;
        if (exportFormat === 'dbml') return compiled.dbmlSchema;
        return compiled.auditCertificateJson;
    }, [exportFormat, compiled, workspace, activeTableObj]);

    return (
        <div className="w-full min-w-0 max-w-full overflow-x-hidden text-slate-900 dark:text-slate-100">
            <input
                ref={fileInputRef}
                type="file"
                accept=".sqlite,.db,.sqlite3,.db3,.duckdb,.db-wal,.wal,.sql,.csv,.tsv,.json,.jsonl"
                onChange={handleFileUpload}
                className="hidden"
            />

            {/* ============================================================================
                STATE 1: CLEAN IMPORT WORKSPACE + OPTIONAL SAMPLE FILES SECTION (NO AUTO-LOAD)
                ============================================================================ */}
            {(!workspace || !compiled) ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                            void handleDrop(e);
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        role="button"
                        tabIndex={0}
                        aria-label="Open a SQLite, DB, DuckDB, SQL, or CSV file"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                fileInputRef.current?.click();
                            }
                        }}
                        className={`p-8 sm:p-12 text-center cursor-pointer transition-colors ${isDragging
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                            }`}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
                            <Database className="w-6 h-6" />
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            Drop your SQLite or DuckDB file here — or click to browse
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-lg mx-auto">
                            Supports <span className="font-mono">.sqlite</span>, <span className="font-mono">.db</span>,{' '}
                            <span className="font-mono">.sqlite3</span>, <span className="font-mono">.duckdb</span>, <span className="font-mono">.db-wal</span>,{' '}
                            <span className="font-mono">.sql</span>, and <span className="font-mono">.csv</span>. Processed locally in your browser with zero server upload. <span className="font-mono">.duckdb</span> files are read-only imports converted to SQLite-style tables.
                        </p>
                        <div className="mt-5">
                            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-xs transition">
                                <Upload className="w-4 h-4" />
                                <span>Import Your File</span>
                            </span>
                        </div>
                    </div>

                    {errorMessage && (
                        <div role="alert" className="mx-6 mb-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-rose-800 dark:text-rose-200 text-xs">
                            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />{errorMessage}</span>
                            <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage(null)}><X className="w-3.5 h-3.5" /></button>
                        </div>
                    )}

                    {/* Clearly Labeled Optional Sample Files Section */}
                    <div className="px-6 py-5 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                <span>Sample Files (Optional — For Testing Only)</span>
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Click any sample below to try the tool, or import your own file above
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            {SAMPLE_DATABASES.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => handleSelectSample(s.id)}
                                    className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 transition cursor-pointer space-y-1"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-900 dark:text-white">{s.shortTitle}</span>
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-semibold">
                                            {s.badge}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                                        {s.subtitle}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                /* ============================================================================
                   STATE 2: MINIMAL TABLEPLUS / FLUENTDB-STYLE UNIFIED WORKSPACE
                   ============================================================================ */
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    {/* 1. Clean Top Header Bar */}
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <div className="inline-flex items-center gap-2 min-w-0">
                                <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate max-w-[220px]" title={workspace.fileName}>
                                    {workspace.fileName}
                                </span>
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                {workspace.tables.length} tables · {totalRowCount} rows · {(workspace.fileByteSize / 1024).toFixed(1)} KB
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {/* Clearly Labeled Sample Files Switcher */}
                            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 pl-2 text-[11px]">
                                <span className="text-[10px] font-semibold text-slate-400 mr-0.5">Sample Files:</span>
                                {SAMPLE_DATABASES.map((s) => {
                                    const active = activeSampleId === s.id;
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            title={s.subtitle}
                                            onClick={() => handleSelectSample(s.id)}
                                            className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${active
                                                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                                }`}
                                        >
                                            {s.shortTitle}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                            >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Open File</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    const bin = exportBinarySqliteDatabase(workspace);
                                    triggerDownload(bin, workspace.fileName.replace(/\.[a-z0-9]+$/i, '') + '.sqlite', 'application/x-sqlite3');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                            >
                                <Download className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Save .sqlite</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowSpecs((v) => !v)}
                                aria-expanded={showSpecs}
                                aria-label="Supported formats, memory limits and privacy"
                                title="Supported formats, memory limits & privacy"
                                className={`p-1.5 rounded-xl border transition cursor-pointer ${showSpecs
                                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                    }`}
                            >
                                <Info className="w-4 h-4" />
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setWorkspace(null);
                                    setActiveSampleId(null);
                                    setManualQueryResult(null);
                                    setStatusBanner(null);
                                    setErrorMessage(null);
                                    setDiffReport(null);
                                }}
                                title="Close file and return to import screen"
                                aria-label="Close active database"
                                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:border-rose-400 hover:text-rose-600 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Collapsible Info Drawer */}
                    {showSpecs && (
                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                            <p>
                                <strong>Supported (v{SQLITE_EXPLORER_ENGINE_VERSION}):</strong> <code>.sqlite</code>, <code>.db</code>, <code>.sqlite3</code>, <code>.duckdb</code> (read-only import converted to SQLite-style tables), <code>.db-wal</code>, <code>.sql</code>, <code>.csv</code>, and <code>.json</code>. For <code>.parquet</code>, <code>.avro</code>, or <code>.feather</code>, use our{' '}
                                <Link href="/developer/parquet-viewer" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                                    Parquet Viewer →
                                </Link>
                            </p>
                            <p>
                                <strong>Local Privacy &amp; Limits:</strong> Processed locally in browser RAM via zero-CDN TypeScript B-tree parsing (smooth up to ~100–250 MB; site analytics may still load). SQLCipher encrypted files are not supported.
                            </p>
                        </div>
                    )}

                    {errorMessage && (
                        <div role="alert" className="mx-4 mt-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 flex items-center justify-between gap-2 text-rose-800 dark:text-rose-200 text-xs">
                            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />{errorMessage}</span>
                            <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage(null)}><X className="w-3.5 h-3.5" /></button>
                        </div>
                    )}

                    {statusBanner && (
                        <div role="status" className="mx-4 mt-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 flex items-center justify-between gap-2 text-emerald-800 dark:text-emerald-200 text-xs">
                            <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />{statusBanner}</span>
                            <button type="button" aria-label="Dismiss status message" onClick={() => setStatusBanner(null)}><X className="w-3.5 h-3.5" /></button>
                        </div>
                    )}

                    {/* 2. Clean 5-Tab Navigation Bar */}
                    <div
                        role="tablist"
                        aria-label="SQLite workspace tabs"
                        className="px-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-900"
                    >
                        <div className="flex flex-wrap items-center gap-1">
                            {[
                                { id: 'sql_runner' as const, label: 'Data & SQL', icon: TableIcon },
                                { id: 'erd_schema' as const, label: 'ERD & ORM', icon: Layers },
                                { id: 'linter_profiler' as const, label: 'Linter & Stats', icon: ShieldAlert },
                                { id: 'binary_forensics' as const, label: 'Forensics & PII', icon: HardDrive },
                                { id: 'export_diff' as const, label: 'Export & Diff', icon: Code2 },
                            ].map((tab) => {
                                const Icon = tab.icon;
                                const active = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition cursor-pointer -mb-px ${active
                                            ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                                            : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                            }`}
                                    >
                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => setActiveTab('linter_profiler')}
                            className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md cursor-pointer ${compiled.healthScore >= 85
                                ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60'
                                : 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60'
                                }`}
                        >
                            Health {compiled.healthScore}/100
                        </button>
                    </div>

                    {/* ============================================================================
                    TAB 1: DATA & SQL (CLEAN TABLE VIEW FIRST; SQL EDITOR ON 1-CLICK TOGGLE)
                    ============================================================================ */}
                    {activeTab === 'sql_runner' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
                            {/* Minimal Left Table Sidebar */}
                            <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 bg-slate-50/40 dark:bg-slate-950/30">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Tables ({workspace.tables.length})
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewTableDrawer((v) => !v)}
                                        title="Create new table"
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                    >
                                        <Plus className="w-3 h-3" />
                                        New
                                    </button>
                                </div>

                                {showNewTableDrawer && (
                                    <div className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
                                        <input
                                            type="text"
                                            value={newTableNameInput}
                                            onChange={(e) => setNewTableNameInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleCreateQuickTable();
                                                }
                                            }}
                                            aria-label="New table name"
                                            placeholder="Table name (e.g. api_keys)"
                                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleCreateQuickTable}
                                            className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer"
                                        >
                                            Create Table
                                        </button>
                                    </div>
                                )}

                                {tableActionNotice && (
                                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">✓ {tableActionNotice}</p>
                                )}

                                <div className="space-y-1">
                                    {workspace.tables.map((tbl) => {
                                        const active = workspace.activeTableName === tbl.name;
                                        return (
                                            <button
                                                key={tbl.name}
                                                type="button"
                                                onClick={() => {
                                                    const sql = `SELECT * FROM ${tbl.name} LIMIT 100;`;
                                                    setWorkspace((p) => (p ? {
                                                        ...p,
                                                        activeTableName: tbl.name,
                                                        activeSqlQuery: sql,
                                                    } : p));
                                                    setSqlDraft(sql);
                                                    setManualQueryResult(null);
                                                    setCurrentPage(1);
                                                    setInspectedCell(null);
                                                }}
                                                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition cursor-pointer ${active
                                                    ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                                                    }`}
                                            >
                                                <span className="font-mono truncate">{tbl.name}</span>
                                                <span className={`font-mono text-[10px] shrink-0 ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                                                    {tbl.rows.length}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {workspace.views && workspace.views.length > 0 && (
                                    <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Views ({workspace.views.length})
                                        </span>
                                        {workspace.views.map((vw) => (
                                            <button
                                                key={vw.name}
                                                type="button"
                                                onClick={() => {
                                                    const sql = `SELECT * FROM ${vw.name} LIMIT 100;`;
                                                    setSqlDraft(sql);
                                                    handleRunSql(sql);
                                                }}
                                                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-left text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
                                            >
                                                <span className="font-mono truncate">{vw.name}</span>
                                                <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 shrink-0">
                                                    VIEW
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Daily-Driver Column Quick-Peek (click column to insert into SQL editor) */}
                                {activeTableObj && (
                                    <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                <Columns3 className="w-3 h-3" />
                                                Columns ({activeTableObj.columns.length})
                                            </span>
                                            <span className="text-[10px] text-slate-400">Click to insert</span>
                                        </div>
                                        <div className="space-y-0.5 max-h-[220px] overflow-y-auto pr-0.5">
                                            {activeTableObj.columns.map((col) => {
                                                const isFk = compiled.inferredForeignKeys.some(
                                                    (f) => f.fromTable === activeTableObj.name && f.fromColumn === col.name
                                                );
                                                return (
                                                    <button
                                                        key={col.name}
                                                        type="button"
                                                        title={`Insert "${col.name}" into SQL query editor`}
                                                        onClick={() => {
                                                            setShowSqlEditor(true);
                                                            setSqlDraft((prev) =>
                                                                prev.trim()
                                                                    ? `${prev.replace(/;+\s*$/, '')} ${col.name}`
                                                                    : `SELECT ${col.name} FROM ${activeTableObj.name} LIMIT 25;`
                                                            );
                                                        }}
                                                        className="w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-left text-[11px] hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
                                                    >
                                                        <span className="font-mono text-slate-700 dark:text-slate-200 truncate flex items-center gap-1">
                                                            {col.isPrimaryKey && (
                                                                <span className="px-1 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                                                                    PK
                                                                </span>
                                                            )}
                                                            {isFk && (
                                                                <span className="px-1 rounded text-[9px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                                                    FK
                                                                </span>
                                                            )}
                                                            <span className="truncate">{col.name}</span>
                                                        </span>
                                                        <span className="font-mono text-[10px] text-slate-400 shrink-0">{col.rawType}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </aside>

                            {/* Main Clean Data Grid Area */}
                            <div className="min-w-0 lg:col-span-9 p-4 space-y-3.5">
                                {/* Single Clean Action Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="relative flex-1 min-w-[180px] max-w-xs">
                                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            aria-label="Filter displayed rows"
                                            value={rowSearchFilter}
                                            onChange={(e) => {
                                                setRowSearchFilter(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                            placeholder="Filter rows..."
                                            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setShowSqlEditor((v) => !v)}
                                            aria-expanded={showSqlEditor}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${showSqlEditor
                                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                                                }`}
                                        >
                                            <Terminal className="w-3.5 h-3.5" />
                                            <span>SQL Query</span>
                                        </button>

                                        {activeTableObj && (
                                            <button
                                                type="button"
                                                onClick={() => setShowAddRowDrawer((v) => !v)}
                                                aria-expanded={showAddRowDrawer}
                                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${showAddRowDrawer
                                                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                                                    }`}
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Add Row</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                const csv = exportDatabaseCsv(filteredDisplayRows, gridColumns, true);
                                                triggerDownload(csv, `${workspace.activeTableName || 'query'}_export.csv`, 'text/csv;charset=utf-8');
                                            }}
                                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 cursor-pointer"
                                        >
                                            Export CSV
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                const json = exportDatabaseJson(filteredDisplayRows, gridColumns, true);
                                                triggerDownload(json, `${workspace.activeTableName || 'query'}_export.json`, 'application/json;charset=utf-8');
                                            }}
                                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 cursor-pointer"
                                        >
                                            Export JSON
                                        </button>

                                        <button
                                            type="button"
                                            title="Copy current results as a Markdown table (GitHub / Slack / Docs)"
                                            onClick={() => {
                                                const md = exportDatabaseMarkdown(filteredDisplayRows, gridColumns, 100);
                                                void navigator.clipboard?.writeText(md);
                                                setCopiedMarkdown(true);
                                                setTimeout(() => setCopiedMarkdown(false), 2000);
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 cursor-pointer"
                                        >
                                            {copiedMarkdown ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                            <span>{copiedMarkdown ? 'Copied MD' : 'Copy MD'}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Collapsible SQL & DuckDB Query Console */}
                                {showSqlEditor && (
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                                        <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-1">
                                                {dynamicPresetQueries.map((pq) => (
                                                    <button
                                                        key={pq.label}
                                                        type="button"
                                                        title={pq.description}
                                                        onClick={() => handleRunSql(pq.sql)}
                                                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-500 cursor-pointer"
                                                    >
                                                        {pq.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {queryHistory.length > 0 && (
                                                    <button
                                                        type="button"
                                                        aria-expanded={showHistoryMenu}
                                                        onClick={() => setShowHistoryMenu((v) => !v)}
                                                        title="Recent SQL queries"
                                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${showHistoryMenu
                                                            ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                                                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                                                            }`}
                                                    >
                                                        <Clock className="w-3 h-3" />
                                                        <span>History ({queryHistory.length})</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const baseQ = sqlDraft.replace(/^EXPLAIN\s+(?:QUERY\s+PLAN\s+)?/i, '');
                                                        handleRunSql(`EXPLAIN QUERY PLAN ${baseQ}`);
                                                    }}
                                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                                                >
                                                    Explain
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRunSql()}
                                                    title="Run SQL query (Ctrl+Enter or Cmd+Enter)"
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                                                >
                                                    <Play className="w-3.5 h-3.5" />
                                                    <span>Run</span>
                                                    <kbd className="hidden sm:inline-block px-1 py-0.2 rounded bg-indigo-500/80 text-[10px] font-mono font-medium">
                                                        Ctrl+↵
                                                    </kbd>
                                                </button>
                                            </div>
                                        </div>

                                        {showHistoryMenu && queryHistory.length > 0 && (
                                            <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-1 max-h-[150px] overflow-y-auto">
                                                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                    <span>Recent Queries (Click to Run)</span>
                                                    <button
                                                        type="button"
                                                        aria-label="Close query history"
                                                        onClick={() => setShowHistoryMenu(false)}
                                                        className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </div>
                                                {queryHistory.map((hq, hIdx) => (
                                                    <button
                                                        key={hIdx}
                                                        type="button"
                                                        onClick={() => {
                                                            setShowHistoryMenu(false);
                                                            handleRunSql(hq);
                                                        }}
                                                        className="w-full text-left px-2 py-1 rounded-lg font-mono text-[11px] text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 truncate cursor-pointer"
                                                    >
                                                        {hq}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        <textarea
                                            aria-label="SQLite and DuckDB SQL query editor"
                                            rows={3}
                                            value={sqlDraft}
                                            onChange={(e) => setSqlDraft(e.target.value)}
                                            onKeyDown={(e) => {
                                                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleRunSql();
                                                }
                                            }}
                                            placeholder={`SELECT * FROM ${activeTableObj?.name || 'table_name'} LIMIT 25; (Press Ctrl+Enter to run)`}
                                            className="w-full p-3 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none"
                                        />
                                        {liveQueryExecution.error ? (
                                            <div role="alert" className="px-3 py-2 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-mono flex items-center justify-between gap-2">
                                                <span>SQL Error: {liveQueryExecution.error}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const resetSql = `SELECT * FROM ${activeTableObj?.name || workspace.tables[0]?.name || 'users'} LIMIT 100;`;
                                                        setSqlDraft(resetSql);
                                                        setWorkspace((p) => (p ? { ...p, activeSqlQuery: resetSql } : p));
                                                        setManualQueryResult(null);
                                                        setCurrentPage(1);
                                                    }}
                                                    className="underline font-sans font-semibold shrink-0 cursor-pointer"
                                                >
                                                    Reset
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                                                <span className="truncate">{liveQueryExecution.explainPlan.join(' → ') || liveQueryExecution.scanStrategy}</span>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {!isEditableTableView && (
                                                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-sans font-semibold">
                                                            Read-only query view
                                                        </span>
                                                    )}
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{liveQueryExecution.executionTimeMs} ms</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Collapsible Add Row Drawer */}
                                {showAddRowDrawer && activeTableObj && (
                                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                Add row to <code className="font-mono text-indigo-600">{activeTableObj.name}</code>
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleAddRowToActiveTable}
                                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                            >
                                                Insert Row
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                            {activeTableObj.columns.map((col) => (
                                                <input
                                                    key={col.name}
                                                    type="text"
                                                    value={newRowInputs[col.name] ?? ''}
                                                    onChange={(e) => setNewRowInputs((prev) => ({ ...prev, [col.name]: e.target.value }))}
                                                    aria-label={`${col.name} (${col.rawType})`}
                                                    placeholder={`${col.name} (${col.rawType})`}
                                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {rowActionNotice && (
                                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                                        <span>✓ {rowActionNotice}</span>
                                        <button type="button" aria-label="Dismiss row notice" onClick={() => setRowActionNotice(null)}><X className="w-3.5 h-3.5" /></button>
                                    </div>
                                )}

                                {/* JSON / Long-Cell Inspector Panel */}
                                {inspectedCell && (
                                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-slate-950 text-slate-100 p-3 space-y-2 text-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono font-bold text-indigo-300">
                                                Row #{inspectedCell.rowIndex + 1} · {inspectedCell.column}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const rawText =
                                                            inspectedCell.value instanceof Uint8Array
                                                                ? '0x' + Array.from(inspectedCell.value).map((b) => b.toString(16).padStart(2, '0')).join('')
                                                                : inspectedCell.value === null
                                                                    ? 'NULL'
                                                                    : String(inspectedCell.value);
                                                        void navigator.clipboard?.writeText(rawText);
                                                        setCopiedInspectedCell(true);
                                                        setTimeout(() => setCopiedInspectedCell(false), 1800);
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
                                                >
                                                    {copiedInspectedCell ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                                    <span>{copiedInspectedCell ? 'Copied' : 'Copy'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Close cell inspector"
                                                    onClick={() => setInspectedCell(null)}
                                                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        <pre className="font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-[180px] whitespace-pre-wrap break-all">
                                            {(() => {
                                                const v = inspectedCell.value;
                                                if (v === null || v === undefined) return 'NULL';
                                                if (v instanceof Uint8Array) {
                                                    return 'BLOB (' + v.byteLength + ' bytes): 0x' + Array.from(v).map((b) => b.toString(16).padStart(2, '0')).join('');
                                                }
                                                const s = String(v);
                                                if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
                                                    try {
                                                        return JSON.stringify(JSON.parse(s), null, 2);
                                                    } catch {
                                                        return s;
                                                    }
                                                }
                                                return s;
                                            })()}
                                        </pre>
                                    </div>
                                )}

                                {/* Clean Editable / Read-Only Table Grid */}
                                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 max-h-[440px]">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead className="bg-slate-50 dark:bg-slate-800/90 text-[11px] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                                            <tr>
                                                <th scope="col" className="py-2.5 px-3 font-mono w-10 text-slate-400">#</th>
                                                {gridColumns.map((col) => {
                                                    const isSorted = gridSortColumn === col;
                                                    return (
                                                        <th
                                                            key={col}
                                                            scope="col"
                                                            aria-sort={isSorted ? (gridSortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                                                            className="py-2 px-3 font-mono font-bold select-none"
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (gridSortColumn === col) {
                                                                        setGridSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
                                                                    } else {
                                                                        setGridSortColumn(col);
                                                                        setGridSortDirection('asc');
                                                                    }
                                                                }}
                                                                className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                                                            >
                                                                <span>{col}</span>
                                                                <span className="text-[10px] text-indigo-500" aria-hidden="true">
                                                                    {isSorted ? (gridSortDirection === 'asc' ? '↑' : '↓') : '↕'}
                                                                </span>
                                                            </button>
                                                        </th>
                                                    );
                                                })}
                                                {isEditableTableView && <th scope="col" className="py-2.5 px-3 text-right w-10"><span className="sr-only">Actions</span></th>}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {paginatedRows.length === 0 ? (
                                                <tr>
                                                    <td colSpan={gridColumns.length + (isEditableTableView ? 2 : 1)} className="py-8 text-center text-xs text-slate-500">
                                                        No rows match the current query or filter.
                                                    </td>
                                                </tr>
                                            ) : paginatedRows.map((row, localIdx) => {
                                                const rIdx = pageStartIndex + localIdx;
                                                const isNewRow = recentlyAddedRowIndex === rIdx;
                                                const pkColName =
                                                    activeTableObj?.columns.find((c) => c.isPrimaryKey)?.name ||
                                                    activeTableObj?.columns[0]?.name;
                                                const matchesTargetRow = (origRow: Record<string, SqliteCellValue>, origIdx: number) => {
                                                    if (origRow === row) return true;
                                                    if (pkColName && origRow[pkColName] !== undefined && row[pkColName] !== undefined) {
                                                        return origRow[pkColName] === row[pkColName];
                                                    }
                                                    return origIdx === rIdx;
                                                };

                                                return (
                                                    <tr
                                                        key={rIdx}
                                                        className={
                                                            isNewRow
                                                                ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                                                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                                                        }
                                                    >
                                                        <td className="py-2 px-3 font-mono text-[11px] text-slate-400">{rIdx + 1}</td>
                                                        {gridColumns.map((col) => {
                                                            const val = row[col];
                                                            const strVal =
                                                                val instanceof Uint8Array
                                                                    ? `BLOB(${val.byteLength}B)`
                                                                    : val === null || val === undefined
                                                                        ? 'NULL'
                                                                        : String(val);
                                                            const isPriorityInspectable =
                                                                val instanceof Uint8Array ||
                                                                strVal.length > 26 ||
                                                                (strVal.startsWith('{') && strVal.endsWith('}')) ||
                                                                (strVal.startsWith('[') && strVal.endsWith(']'));
                                                            const isNumericish = typeof val === 'number' || /^(id|.*_id|count|year|credits|score)$/i.test(col);
                                                            const isWideTextCol = /(email|url|uri|link|address|description|title|message|payload|json|token|hash)/i.test(col);
                                                            const colWidthClass = isNumericish
                                                                ? 'min-w-[72px]'
                                                                : isWideTextCol
                                                                    ? 'min-w-[215px]'
                                                                    : 'min-w-[155px]';
                                                            const tsDecoded = decodeForensicTimestamp(val, col);
                                                            return (
                                                                <td key={col} className="py-2 px-3 font-mono text-[11px] align-top group/cell">
                                                                    <div className="flex items-start gap-1">
                                                                        {!isEditableTableView ? (
                                                                            <button
                                                                                type="button"
                                                                                title="Click to inspect full cell value"
                                                                                onClick={() => setInspectedCell({ column: col, rowIndex: rIdx, value: val })}
                                                                                className={`block text-left ${colWidthClass} text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 break-words cursor-pointer`}
                                                                            >
                                                                                {strVal}
                                                                            </button>
                                                                        ) : (
                                                                            <input
                                                                                type="text"
                                                                                spellCheck={false}
                                                                                aria-label={`Edit row ${rIdx + 1} ${col}`}
                                                                                value={strVal}
                                                                                onChange={(e) => {
                                                                                    if (!activeTableObj) return;
                                                                                    const raw = e.target.value;
                                                                                    const parsedVal: SqliteCellValue =
                                                                                        raw === 'NULL'
                                                                                            ? null
                                                                                            : /^-?\d+(?:\.\d+)?$/.test(raw)
                                                                                                ? Number(raw)
                                                                                                : raw;
                                                                                    setWorkspace((prev) =>
                                                                                        prev ? {
                                                                                            ...prev,
                                                                                            tables: prev.tables.map((t) =>
                                                                                                t.name === activeTableObj.name
                                                                                                    ? {
                                                                                                        ...t,
                                                                                                        rows: t.rows.map((origRow, idx) =>
                                                                                                            matchesTargetRow(origRow, idx)
                                                                                                                ? { ...origRow, [col]: parsedVal }
                                                                                                                : origRow
                                                                                                        ),
                                                                                                    }
                                                                                                    : t
                                                                                            ),
                                                                                        } : prev
                                                                                    );
                                                                                    setManualQueryResult(null);
                                                                                }}
                                                                                onBlur={() => {
                                                                                    setWorkspace((prev) => (prev ? syncWorkspaceBinaryTelemetry(prev) : prev));
                                                                                }}
                                                                                className={`w-full ${colWidthClass} bg-transparent border-b border-transparent focus:border-indigo-500 outline-none text-slate-900 dark:text-slate-100`}
                                                                            />
                                                                        )}
                                                                        <button
                                                                            type="button"
                                                                            title="Inspect full value / pretty-print JSON"
                                                                            aria-label={`Inspect row ${rIdx + 1} ${col}`}
                                                                            onClick={() => setInspectedCell({ column: col, rowIndex: rIdx, value: val })}
                                                                            className={`p-0.5 rounded text-slate-400 hover:text-indigo-500 shrink-0 cursor-pointer transition-opacity ${
                                                                                isPriorityInspectable
                                                                                    ? 'opacity-100'
                                                                                    : 'opacity-0 group-hover/cell:opacity-100 focus:opacity-100'
                                                                            }`}
                                                                        >
                                                                            <Maximize2 className="w-3 h-3" />
                                                                        </button>
                                                                    </div>
                                                                    {tsDecoded.isoString && tsDecoded.category !== 'ISO8601_DATETIME' && (
                                                                        <span
                                                                            title={tsDecoded.explanation || ''}
                                                                            className="mt-0.5 inline-block px-1.5 py-0.5 rounded text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-sans"
                                                                        >
                                                                            {tsDecoded.isoString.slice(0, 19).replace('T', ' ')} UTC
                                                                        </span>
                                                                    )}
                                                                </td>
                                                            );
                                                        })}
                                                        {isEditableTableView && (
                                                            <td className="py-2 px-3 text-right">
                                                                <button
                                                                    type="button"
                                                                    title="Delete row"
                                                                    aria-label={`Delete row ${rIdx + 1}`}
                                                                    onClick={() => {
                                                                        if (!activeTableObj) return;
                                                                        setWorkspace((prev) =>
                                                                            prev ? syncWorkspaceBinaryTelemetry({
                                                                                ...prev,
                                                                                tables: prev.tables.map((t) =>
                                                                                    t.name === activeTableObj.name
                                                                                        ? {
                                                                                            ...t,
                                                                                            rows: t.rows.filter((origRow, idx) => !matchesTargetRow(origRow, idx)),
                                                                                        }
                                                                                        : t
                                                                                ),
                                                                            }) : prev
                                                                        );
                                                                        setManualQueryResult(null);
                                                                        setRowActionNotice(`Deleted row from "${activeTableObj.name}".`);
                                                                    }}
                                                                    className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-500 cursor-pointer"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </td>
                                                        )}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Compact Pagination & Row Count Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="font-mono text-[11px]">
                                        {filteredDisplayRows.length === 0
                                            ? '0 rows'
                                            : `Showing ${pageStartIndex + 1}–${Math.min(pageStartIndex + pageSize, filteredDisplayRows.length)} of ${filteredDisplayRows.length} rows`}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <label className="inline-flex items-center gap-1.5 text-[11px]">
                                            <span>Rows/page:</span>
                                            <select
                                                aria-label="Rows per page"
                                                value={pageSize}
                                                onChange={(e) => {
                                                    setPageSize(Number(e.target.value));
                                                    setCurrentPage(1);
                                                }}
                                                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px]"
                                            >
                                                <option value={25}>25</option>
                                                <option value={50}>50</option>
                                                <option value={100}>100</option>
                                            </select>
                                        </label>
                                        {totalPages > 1 && (
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    aria-label="Previous page"
                                                    disabled={safeCurrentPage <= 1}
                                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:border-indigo-400 cursor-pointer disabled:cursor-not-allowed"
                                                >
                                                    <ChevronLeft className="w-3.5 h-3.5" />
                                                </button>
                                                <span className="font-mono text-[11px] px-1">
                                                    {safeCurrentPage} / {totalPages}
                                                </span>
                                                <button
                                                    type="button"
                                                    aria-label="Next page"
                                                    disabled={safeCurrentPage >= totalPages}
                                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:border-indigo-400 cursor-pointer disabled:cursor-not-allowed"
                                                >
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============================================================================
                    TAB 2: VISUAL ER DIAGRAM & ORM CODE
                    ============================================================================ */}
                    {activeTab === 'erd_schema' && (
                        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
                            <div className="min-w-0 lg:col-span-6 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                            Visual ER Diagram ({compiled.inferredForeignKeys.length} Relations)
                                        </h3>
                                        <p className="text-xs text-slate-500">Declared FOREIGN KEYs &amp; implicit <code>*_id</code> edges.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            triggerDownload(
                                                compiled.svgErDiagram,
                                                `${workspace.fileName.replace(/\.[a-z0-9]+$/i, '')}_erd.svg`,
                                                'image/svg+xml;charset=utf-8'
                                            )
                                        }
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Download .svg</span>
                                    </button>
                                </div>

                                {compiled.svgErDiagram && (
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 overflow-x-auto">
                                        <div
                                            className="[&_svg]:max-w-full [&_svg]:h-auto [&_svg]:mx-auto"
                                            dangerouslySetInnerHTML={{ __html: compiled.svgErDiagram }}
                                        />
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {workspace.tables.map((tbl) => (
                                        <div key={tbl.name} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                                            <div className="bg-slate-900 dark:bg-slate-800 text-white px-3 py-2 flex items-center justify-between">
                                                <span className="font-mono font-bold text-xs">{tbl.name}</span>
                                                <span className="text-[10px] text-slate-300">{tbl.rows.length} rows</span>
                                            </div>
                                            <div className="p-2.5 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                                {tbl.columns.map((c) => {
                                                    const fk = compiled.inferredForeignKeys.find(
                                                        (f) => f.fromTable === tbl.name && f.fromColumn === c.name
                                                    );
                                                    return (
                                                        <div key={c.name} className="py-1.5 flex items-center justify-between gap-2">
                                                            <span className="font-mono text-[11px] font-semibold">
                                                                {c.isPrimaryKey ? 'PK ' : ''}{fk ? 'FK ' : ''}{c.name}
                                                            </span>
                                                            <span className="font-mono text-[10px] text-slate-500">{c.rawType}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="min-w-0 lg:col-span-6 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap gap-1">
                                        {[
                                            { id: 'drizzle_ts' as const, label: 'Drizzle' },
                                            { id: 'prisma' as const, label: 'Prisma' },
                                            { id: 'postgres_sql' as const, label: 'PostgreSQL' },
                                            { id: 'mermaid_erd' as const, label: 'Mermaid' },
                                            { id: 'dbml' as const, label: 'DBML' },
                                            { id: 'sqlite_sql' as const, label: 'SQLite DDL' },
                                        ].map((tab) => (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => setSchemaCodeFormat(tab.id)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${schemaCodeFormat === tab.id
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                                    }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                void navigator.clipboard?.writeText(activeSchemaCodeText);
                                                setCopiedTab2Schema(true);
                                                setTimeout(() => setCopiedTab2Schema(false), 2000);
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-white cursor-pointer"
                                        >
                                            {copiedTab2Schema ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                            <span>{copiedTab2Schema ? 'Copied' : 'Copy'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const extMap: Record<typeof schemaCodeFormat, string> = {
                                                    drizzle_ts: 'schema.ts',
                                                    prisma: 'schema.prisma',
                                                    postgres_sql: 'postgres_migration.sql',
                                                    sqlite_sql: 'sqlite_ddl.sql',
                                                    mermaid_erd: 'schema_erd.mmd',
                                                    dbml: 'schema.dbml',
                                                };
                                                triggerDownload(activeSchemaCodeText, extMap[schemaCodeFormat], 'text/plain;charset=utf-8');
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span>Download</span>
                                        </button>
                                    </div>
                                </div>

                                <pre className="rounded-xl bg-slate-950 text-emerald-300 p-4 font-mono text-xs overflow-x-auto max-w-full max-h-[460px] whitespace-pre-wrap break-words leading-relaxed">
                                    {activeSchemaCodeText}
                                </pre>
                            </div>
                        </div>
                    )}

                    {/* ============================================================================
                    TAB 3: LINTER & PROFILER
                    ============================================================================ */}
                    {activeTab === 'linter_profiler' && (
                        <div className="p-4 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-bold">12-Point Health &amp; Index Advisor ({compiled.healthScore}/100)</h3>
                                    <p className="text-xs text-slate-500">Detects missing PKs, unindexed FKs, orphaned rows, freelist bloat &amp; PII.</p>
                                </div>
                                {compiled.lintIssues.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const optimized = autoOptimizeDatabaseWorkspace(workspace);
                                            const newScore = compileAllDatabaseDeliverables(optimized).healthScore;
                                            setWorkspace(optimized);
                                            setLinterActionNotice(`Applied 1-Click Auto-Optimize (Score: ${newScore}/100).`);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                    >
                                        <Wrench className="w-3.5 h-3.5" />
                                        <span>1-Click Auto-Optimize ({compiled.lintIssues.length})</span>
                                    </button>
                                )}
                            </div>

                            {linterActionNotice && (
                                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                                    ✓ {linterActionNotice}
                                </div>
                            )}

                            {compiled.lintIssues.length === 0 ? (
                                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                                    <strong>Passed all 12 integrity &amp; index checks (100/100).</strong>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {compiled.lintIssues.map((issue) => (
                                        <div key={issue.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold">{issue.title}</span>
                                                <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-900 text-white">{issue.ruleCode}</span>
                                            </div>
                                            <p className="text-slate-600 dark:text-slate-400">{issue.explanation}</p>
                                            <pre className="p-2 rounded bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto">{issue.remediationSql}</pre>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                                        <Cpu className="w-4 h-4 text-indigo-600" />
                                        <span>Column Profiler (DuckDB SUMMARIZE)</span>
                                    </h3>
                                    <div className="flex flex-wrap gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setProfilerTableFilter('ALL')}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${profilerTableFilter === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                                                }`}
                                        >
                                            All
                                        </button>
                                        {workspace.tables.map((t) => (
                                            <button
                                                key={t.name}
                                                type="button"
                                                onClick={() => setProfilerTableFilter(t.name)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer ${profilerTableFilter === t.name ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                                                    }`}
                                            >
                                                {t.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="min-w-[640px] w-full text-left border-collapse text-xs">
                                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-[11px] text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
                                            <tr>
                                                <th className="py-2 px-3">Table.Column</th>
                                                <th className="py-2 px-3">Type</th>
                                                <th className="py-2 px-3">Semantic</th>
                                                <th className="py-2 px-3">Distinct</th>
                                                <th className="py-2 px-3">Null %</th>
                                                <th className="py-2 px-3">Sample</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {compiled.columnProfiles
                                                .filter((prof) => profilerTableFilter === 'ALL' || prof.tableName === profilerTableFilter)
                                                .map((prof) => (
                                                    <tr key={`${prof.tableName}.${prof.columnName}`}>
                                                        <td className="py-2 px-3 font-mono font-bold">{prof.tableName}.{prof.columnName}</td>
                                                        <td className="py-2 px-3 font-mono">{prof.declaredType}</td>
                                                        <td className="py-2 px-3 font-mono text-[10px]">{prof.semanticCategory}</td>
                                                        <td className="py-2 px-3 font-mono">{prof.distinctCount}</td>
                                                        <td className="py-2 px-3 font-mono">{prof.nullPercent}%</td>
                                                        <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{prof.sampleDecodedPreview}</td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============================================================================
                    TAB 4: FORENSICS & PII
                    ============================================================================ */}
                    {activeTab === 'binary_forensics' && (
                        <div className="p-4 space-y-5">
                            {workspace.engineFormat === 'DUCKDB_CATALOG' && (
                                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                                    SQLite binary page-level forensics (100-byte header, B-tree page map, freelist carving, and .db-wal logs) do not apply to a DuckDB file. This DuckDB database was imported read-only into SQLite-style tables; PII anonymization still works on the imported rows.
                                </div>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                                        <Lock className="w-4 h-4 text-indigo-600" />
                                        <span>Deleted-Row Carver, Companion .db-wal &amp; PII Scrubber</span>
                                    </h3>
                                    <p className="text-xs text-slate-500">Attach .db-wal logs, run VACUUM, or anonymize PII before sharing.</p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <input ref={walInputRef} type="file" accept=".db-wal,.sqlite-wal,.wal" onChange={handleFileUpload} className="hidden" />
                                    <button type="button" onClick={() => walInputRef.current?.click()} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer">
                                        + Attach .db-wal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const { updatedWorkspace } = executeSqlQuery(workspace, 'VACUUM;');
                                            setWorkspace(syncWorkspaceBinaryTelemetry(updatedWorkspace));
                                            setForensicActionNotice('Executed VACUUM: compacted B-tree pages and zero-wiped freelist slack.');
                                        }}
                                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white cursor-pointer"
                                    >
                                        VACUUM
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setWorkspace((prev) => (prev ? anonymizeDatabasePii(prev) : prev));
                                            setForensicActionNotice('Anonymized PII columns and zero-wiped deleted freelist artifacts.');
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                                    >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        <span>Anonymize PII &amp; Wipe Residue</span>
                                    </button>
                                </div>
                            </div>

                            {forensicActionNotice && (
                                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                                    ✓ {forensicActionNotice}
                                </div>
                            )}

                            {workspace.recoveredArtifacts.length === 0 ? (
                                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                                    Zero unvacuumed deleted artifacts found. Switch to <strong>Forensic DB</strong> above to test live deleted-row carving.
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {workspace.recoveredArtifacts.map((art) => (
                                        <div key={art.id} className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 text-xs space-y-1">
                                            <div className="flex items-center justify-between gap-2 font-bold">
                                                <span>Page #{art.pageNumber} (Offset {art.byteOffset}) — {art.sourceRegion}</span>
                                                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white">{art.inferredTable}</span>
                                            </div>
                                            <pre className="p-2 rounded bg-slate-950 text-amber-300 font-mono text-[11px] overflow-x-auto">{art.recoveredText}</pre>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                <div className="min-w-0 lg:col-span-6 space-y-2">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">100-Byte Header (Page 1)</h4>
                                    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                        <table className="min-w-[400px] w-full text-left border-collapse text-xs">
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono text-[11px]">
                                                {[
                                                    ['0..15', 'Magic', workspace.headerInfo.magicHeaderString],
                                                    ['16..17', 'Page Size', `${workspace.headerInfo.pageSize} B`],
                                                    ['18..19', 'Journal', workspace.headerInfo.writeFormatVersion === 2 ? 'WAL (2)' : 'Rollback (1)'],
                                                    ['28..31', 'Pages', `${workspace.headerInfo.databaseSizeInPages}`],
                                                    ['32..39', 'Freelist', `Trunk ${workspace.headerInfo.firstFreelistTrunkPage} · Total ${workspace.headerInfo.totalFreelistPages}`],
                                                    ['56..59', 'Encoding', workspace.headerInfo.textEncodingLabel],
                                                    ['96..99', 'SQLite Ver', workspace.headerInfo.sqliteVersionString],
                                                ].map(([off, name, val]) => (
                                                    <tr key={off}>
                                                        <td className="py-2 px-3 text-slate-500">{off}</td>
                                                        <td className="py-2 px-3 font-sans font-semibold">{name}</td>
                                                        <td className="py-2 px-3 text-indigo-600 dark:text-indigo-400 font-bold">{val}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="min-w-0 lg:col-span-6 space-y-2">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">B-Tree Page Map ({workspace.pageMap.length})</h4>
                                    <div className="space-y-1.5 max-h-[340px] overflow-y-auto pb-3 pr-1 text-xs">
                                        {workspace.pageMap.map((pg) => (
                                            <div key={pg.pageNumber} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                                <div>
                                                    <span className="font-mono font-bold">Page #{pg.pageNumber} — {pg.ownerObjectName}</span>
                                                    <div className="text-[11px] text-slate-500">{pg.cellCount} cells · {pg.unallocatedBytes} B slack</div>
                                                </div>
                                                <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap shrink-0 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                                    {pg.pageTypeLabel}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============================================================================
                    TAB 5: 12-FORMAT EXPORT & SIDE-BY-SIDE DIFF
                    ============================================================================ */}
                    {activeTab === 'export_diff' && (
                        <div className="p-4 space-y-6">
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-bold">12-Format Export Studio</h3>
                                        <p className="text-xs text-slate-500">Local downloads with CWE-1236 Excel/CSV formula protection.</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const bin = exportBinarySqliteDatabase(workspace);
                                                triggerDownload(bin, workspace.fileName.replace(/\.[a-z0-9]+$/i, '') + '.sqlite', 'application/x-sqlite3');
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5" />1. Binary .sqlite
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const xlsx = exportDatabaseXlsx(workspace);
                                                triggerDownload(xlsx, `${workspace.fileName.replace(/\.[a-z0-9]+$/i, '')}_export.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white cursor-pointer"
                                        >
                                            <FileSpreadsheet className="w-3.5 h-3.5" />2. Excel (.xlsx)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const tbl = activeTableObj || workspace.tables[0];
                                                const csv = exportDatabaseCsv(tbl ? tbl.rows : [], tbl ? tbl.columns.map((c) => c.name) : [], true);
                                                triggerDownload(csv, `${tbl?.name || 'database'}.csv`, 'text/csv;charset=utf-8');
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 cursor-pointer"
                                        >
                                            <FileCode className="w-3.5 h-3.5" />3. CSV (.csv)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const tbl = activeTableObj || workspace.tables[0];
                                                const json = exportDatabaseJson(tbl ? tbl.rows : [], tbl ? tbl.columns.map((c) => c.name) : [], true);
                                                triggerDownload(json, `${tbl?.name || 'database'}.json`, 'application/json;charset=utf-8');
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 cursor-pointer"
                                        >
                                            <FileJson className="w-3.5 h-3.5" />4. JSON (.json)
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap gap-1">
                                        {[
                                            { id: 'table_json' as const, label: 'JSON Preview' },
                                            { id: 'drizzle_ts' as const, label: '5. Drizzle' },
                                            { id: 'prisma' as const, label: '6. Prisma' },
                                            { id: 'postgres_sql' as const, label: '7. PostgreSQL' },
                                            { id: 'duckdb_sql' as const, label: '8. DuckDB' },
                                            { id: 'sqlite_sql' as const, label: '9. SQLite Dump' },
                                            { id: 'mermaid_erd' as const, label: '10. Mermaid' },
                                            { id: 'dbml' as const, label: '11. DBML' },
                                            { id: 'certificate_json' as const, label: '12. SHA-256 Cert' },
                                        ].map((item) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => setExportFormat(item.id)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${exportFormat === item.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                                                    }`}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                void navigator.clipboard?.writeText(activeExportText);
                                                setCopiedExport(true);
                                                setTimeout(() => setCopiedExport(false), 2000);
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-white cursor-pointer"
                                        >
                                            {copiedExport ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                            <span>{copiedExport ? 'Copied' : 'Copy'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const extMap: Record<typeof exportFormat, string> = {
                                                    table_json: `${activeTableObj?.name || 'table'}.json`,
                                                    drizzle_ts: 'schema.ts',
                                                    prisma: 'schema.prisma',
                                                    postgres_sql: 'postgres_migration.sql',
                                                    duckdb_sql: 'duckdb_lakehouse.sql',
                                                    sqlite_sql: 'sqlite_dump.sql',
                                                    mermaid_erd: 'schema_erd.mmd',
                                                    dbml: 'schema.dbml',
                                                    certificate_json: 'sqlite_sha256_audit_certificate.json',
                                                };
                                                triggerDownload(activeExportText, extMap[exportFormat], 'text/plain;charset=utf-8');
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span>Download</span>
                                        </button>
                                    </div>
                                </div>

                                <pre className="rounded-xl bg-slate-950 text-emerald-300 p-4 font-mono text-xs overflow-x-auto max-w-full max-h-[340px] whitespace-pre-wrap break-words leading-relaxed">
                                    {activeExportText}
                                </pre>
                            </div>

                            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-bold flex items-center gap-1.5">
                                            <GitCompare className="w-4 h-4 text-indigo-600" />
                                            <span>Side-by-Side Database Diff (sqldiff)</span>
                                        </h3>
                                        <p className="text-xs text-slate-500">Compare against a second <code>.sqlite</code> / <code>.sql</code> file to generate a migration patch.</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <input
                                            ref={diffInputRef}
                                            type="file"
                                            accept=".sqlite,.db,.sqlite3,.duckdb,.sql"
                                            onChange={async (e) => {
                                                const f = e.target.files?.[0];
                                                if (!f) return;
                                                try {
                                                    const buf = await f.arrayBuffer();
                                                    const secondBytes = new Uint8Array(buf);
                                                    const hasDuckMagic = secondBytes.byteLength >= 12 && secondBytes[8] === 0x44 && secondBytes[9] === 0x55 && secondBytes[10] === 0x43 && secondBytes[11] === 0x4b;
                                                    const secondWs = hasDuckMagic || /\.duckdb$/i.test(f.name)
                                                        ? await (await import('@/lib/duckdbBridge')).openDuckDbFile(secondBytes, f.name, (msg) => setDiffNotice(msg))
                                                        : parseSqliteOrDuckDbFile(secondBytes, f.name);
                                                    setDiffReport(compareSqliteDatabases(workspace, secondWs));
                                                    setDiffNotice(`Compared "${workspace.fileName}" vs "${f.name}".`);
                                                } catch (err: unknown) {
                                                    setErrorMessage(err instanceof Error ? err.message : 'Unable to parse comparison database file.');
                                                }
                                                e.target.value = '';
                                            }}
                                            className="hidden"
                                        />
                                        <button type="button" onClick={() => diffInputRef.current?.click()} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white cursor-pointer">
                                            Upload 2nd .sqlite
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const stagingDemo = generateSampleDatabase('finledger_forensic_demo');
                                                setDiffReport(compareSqliteDatabases(workspace, stagingDemo));
                                                setDiffNotice(`Compared "${workspace.fileName}" vs "${stagingDemo.fileName}".`);
                                            }}
                                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white cursor-pointer"
                                        >
                                            Run Demo Diff
                                        </button>
                                    </div>
                                </div>

                                {diffNotice && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">✓ {diffNotice}</p>}

                                {diffReport && (
                                    <pre className="rounded-xl bg-slate-950 text-emerald-300 p-4 font-mono text-xs overflow-x-auto max-h-[260px]">
                                        {diffReport.migrationSqlScript}
                                    </pre>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}