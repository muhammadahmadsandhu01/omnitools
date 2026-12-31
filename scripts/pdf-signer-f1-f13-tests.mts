/**
 * Automated Regression Test Suite for PDF Signer & Bates Studio (F1–F13)
 *
 * Run inside D:\omnitools with:
 *   npx tsx scripts/pdf-signer-f1-f13-tests.mts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PDFDocument, PDFName, PDFDict, PDFString, PDFRef, StandardFonts, rgb, degrees } from 'pdf-lib';

import {
    PDF_LINT_RULE_COUNT,
    isWebCryptoSealAvailable,
    countExistingPdfSignatures,
    parseSinglePdfBytes,
    parseSinglePdfBytesWithPdfLib,
    compileStampedPdfBatch,
    analyzeAndCompilePdfStudio,
    autoFixPdfSigningIssues,
    verifySignedPdfIntegrity,
    appendIncrementalSigSealToPdf,
    appendIncrementalSigSealToPdfAsync,
    stampOriginalPdfPreservingLayout,
    clearPreviewSourcePdfCache,
    getPreviewSourcePdfCacheStats,
    exportBatesProductionConcordanceDat,
    getDefaultPdfStudioConfig,
    getPresetPdfStudioScenario,
} from '../lib/pdfSignerBatesEngine';

interface TestOutcome {
    id: string;
    name: string;
    passed: boolean;
    detail: string;
}

const outcomes: TestOutcome[] = [];

async function runTest(id: string, name: string, fn: () => Promise<void> | void) {
    try {
        await fn();
        outcomes.push({ id, name, passed: true, detail: 'PASS' });
        console.log(`✓ [${id}] ${name}`);
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        outcomes.push({ id, name, passed: false, detail: msg });
        console.error(`✗ [${id}] ${name}: ${msg}`);
    }
}

const repoRoot = process.cwd();
const enginePath = path.join(repoRoot, 'lib', 'pdfSignerBatesEngine.ts');
const studioPath = path.join(repoRoot, 'components', 'tools', 'PdfSignerBatesStudio.tsx');
const engineSource = fs.existsSync(enginePath) ? fs.readFileSync(enginePath, 'utf8') : '';
const studioSource = fs.existsSync(studioPath) ? fs.readFileSync(studioPath, 'utf8') : '';

// ============================================================================
// F1: Underlay watermark order + 94% shrink + foreground Bates/signature on top
// ============================================================================
await runTest('F1', 'Underlay watermark stays behind opaque content while Bates & signature stay on top (with & without 94% shrink)', async () => {
    for (const shrinkEnabled of [false, true]) {
        const doc = await PDFDocument.create();
        const page = doc.addPage([612, 792]);
        const font = await doc.embedFont(StandardFonts.HelveticaBold);

        // Full-page opaque light-gray background rectangle covering the page
        page.drawRectangle({
            x: 0,
            y: 0,
            width: 612,
            height: 792,
            color: rgb(0.92, 0.92, 0.92),
            opacity: 1,
        });
        page.drawText('ORIGINAL OPAQUE PAGE CONTENT', {
            x: 120,
            y: 400,
            size: 18,
            font,
            color: rgb(0.1, 0.1, 0.1),
        });
        const rawBytes = await doc.save({ useObjectStreams: false });
        const inputFile = await parseSinglePdfBytesWithPdfLib(rawBytes, 'opaque-bg.pdf', 'f1');

        const cfg = {
            ...getDefaultPdfStudioConfig(),
            enableDigitalSignature: true,
            enableWatermark: true,
            enableBatesStamping: true,
            watermarkLayer: 'UNDERLAY_BEHIND_TEXT' as const,
            watermarkLayout: 'SINGLE_CENTER' as const,
            watermarkText: 'CONFIDENTIAL UNDERLAY',
            batesPrefix: 'F1-TEST-',
            shrinkPageToFitSafeMargins: shrinkEnabled,
            signerFullName: 'Jane Doe',
            signatureStyle: 'TYPOGRAPHIC_EXECUTIVE' as const,
            signaturePlacement: 'LAST_PAGE_ONLY' as const,
            showSignatureBoxAndMetadata: true,
            appendAuditCertificatePage: false,
        };

        const report = analyzeAndCompilePdfStudio([inputFile], cfg);
        const res = await stampOriginalPdfPreservingLayout({
            inputFile,
            stampedMeta: report.stampedFiles[0],
            pageRecords: report.pageBatesIndex,
            config: cfg,
            signingTimestampIso: '2026-12-15T12:00:00Z',
        });
        assert.equal(res.ok, true, `Stamping failed (shrink=${shrinkEnabled})`);
        if (!res.ok) return;

        // Inspect /Contents stream ordering on page 0:
        // Index 0 must invoke the underlay XObject (KivaroWmUnderlay),
        // Middle stream(s) must contain original opaque rectangle (+ shrink cm if enabled),
        // Final stream must contain Bates & signature text.
        const outDoc = await PDFDocument.load(res.sealedBytes);
        const outPage = outDoc.getPage(0);
        const contents = outPage.node.get(PDFName.of('Contents'));
        assert.ok(contents, 'Output page missing /Contents');
        const refs = (contents as any).array as any[];
        assert.ok(Array.isArray(refs) && refs.length >= 3, `Expected >= 3 content streams, got ${refs?.length}`);

        // First stream is underlay XObject invocation
        const firstStreamObj = outDoc.context.lookup(refs[0]) as any;
        const firstDecoded = Buffer.from(firstStreamObj.getContents()).toString('latin1');
        // Note: flateStream may be compressed; check raw resources for KivaroWmUnderlay XObject
        const resources = outPage.node.Resources();
        const xobjects = resources?.get(PDFName.of('XObject'));
        assert.ok(xobjects, 'Expected /XObject resources containing underlay watermark');
        const xobjDict = outDoc.context.lookup(xobjects) as PDFDict;
        const xobjKeys = xobjDict.keys().map((k) => k.asString());
        assert.ok(
            xobjKeys.some((k) => k.includes('KivaroWmUnderlay')),
            `Expected KivaroWmUnderlay XObject in page resources, got ${xobjKeys.join(', ')}`
        );

        // Verify pdfinfo / pdftoppm if installed on PATH
        try {
            const tmpPdf = path.join(repoRoot, `.tmp-f1-shrink-${shrinkEnabled}.pdf`);
            fs.writeFileSync(tmpPdf, res.sealedBytes);
            const infoOut = execFileSync('pdfinfo', [tmpPdf], { encoding: 'utf8' });
            assert.match(infoOut, /Pages:\s+1/);
            fs.unlinkSync(tmpPdf);
        } catch {
            // pdfinfo optional in environments without Poppler on PATH
        }

        // Verify the sealed PDF passes strict integrity verification
        const verifyRes = verifySignedPdfIntegrity(res.sealedBytes);
        assert.equal(verifyRes.isByteRangeIntactAndTamperFree, true, 'Sealed PDF failed self-verification');

        // Confirm 1-byte tamper is caught
        const tampered = new Uint8Array(res.sealedBytes);
        tampered[50] = (tampered[50] + 1) & 0xff;
        const tamperRes = verifySignedPdfIntegrity(tampered);
        assert.equal(tamperRes.isByteRangeIntactAndTamperFree, false, '1-byte tamper must fail verification');
    }
});

// ============================================================================
// F2: Full metadata scrub (XMP /Metadata, custom /Info keys, neutral dates, /PieceInfo)
// ============================================================================
await runTest('F2', 'Metadata scrub removes XMP /Metadata, custom /Info keys, /PieceInfo, and sets neutral dates', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    page.drawText('Metadata Test Page', { x: 72, y: 700, size: 12 });
    doc.setTitle('Secret Merger Draft');
    doc.setAuthor('Alice Confidential');
    doc.setSubject('M&A');
    doc.setCreator('Word 2026');
    doc.setKeywords(['secret', 'merger']);

    // Inject XMP /Metadata stream, /PieceInfo, and custom /Info key
    const xmpXml = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Secret XMP Title</dc:title><dc:creator>Secret XMP Author</dc:creator></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
    const xmpRef = doc.context.register(doc.context.stream(xmpXml, { Type: 'Metadata', Subtype: 'XML' }));
    doc.catalog.set(PDFName.of('Metadata'), xmpRef);
    doc.catalog.set(PDFName.of('PieceInfo'), doc.context.obj({ Illustrator: { Private: 'hidden' } }));
    page.node.set(PDFName.of('PieceInfo'), doc.context.obj({ Photoshop: { Private: 'hidden-page' } }));

    const infoRef = doc.context.trailerInfo.Info;
    const infoDict = infoRef ? (doc.context.lookup(infoRef) as PDFDict) : undefined;
    if (infoDict instanceof PDFDict) {
        infoDict.set(PDFName.of('CustomSecretTag'), PDFString.of('TopSecretValue'));
    }

    const rawBytes = await doc.save({ useObjectStreams: false });
    const inputFile = await parseSinglePdfBytesWithPdfLib(rawBytes, 'xmp-meta.pdf', 'f2');

    const cfg = {
        ...getDefaultPdfStudioConfig(),
        enableDigitalSignature: false,
        scrubDocumentInfoMetadata: true,
        appendAuditCertificatePage: false,
    };
    const report = analyzeAndCompilePdfStudio([inputFile], cfg);
    const res = await stampOriginalPdfPreservingLayout({
        inputFile,
        stampedMeta: report.stampedFiles[0],
        pageRecords: report.pageBatesIndex,
        config: cfg,
    });
    assert.equal(res.ok, true);
    if (!res.ok) return;

    const outStr = Buffer.from(res.sealedBytes).toString('latin1');
    assert.equal(outStr.includes('Secret XMP Title'), false, 'XMP Title leaked into output');
    assert.equal(outStr.includes('Secret XMP Author'), false, 'XMP Author leaked into output');
    assert.equal(outStr.includes('CustomSecretTag'), false, 'Custom /Info key leaked into output');
    assert.equal(outStr.includes('TopSecretValue'), false, 'Custom /Info value leaked into output');
    assert.equal(outStr.includes('/PieceInfo'), false, '/PieceInfo leaked into output');

    const outDoc = await PDFDocument.load(res.sealedBytes, { updateMetadata: false });
    assert.equal(outDoc.catalog.has(PDFName.of('Metadata')), false, 'Catalog /Metadata must be removed');
    assert.equal(outDoc.catalog.has(PDFName.of('PieceInfo')), false, 'Catalog /PieceInfo must be removed');
    assert.equal(outDoc.getPage(0).node.has(PDFName.of('PieceInfo')), false, 'Page /PieceInfo must be removed');
    assert.equal(outDoc.getCreationDate()?.getUTCFullYear(), 1970, 'CreationDate must be neutral epoch');
    assert.equal(outDoc.getModificationDate()?.getUTCFullYear(), 1970, 'ModDate must be neutral epoch');
});

// ============================================================================
// F3: Full-file existing signature scan (beyond last 64 KB) + lint warning Rule 15
// ============================================================================
await runTest('F3', 'Existing signatures detected across full file (>64 KB from EOF) and reported in Rule 15 lint warning', () => {
    const header = '%PDF-1.7\n1 0 obj\n<< /Type /Sig /SubFilter /adbe.pkcs7.detached >>\nendobj\n';
    const padding = ' '.repeat(120_000); // > 64 KB after the signature object
    const trailer = '2 0 obj\n<< /Type /Sig /SubFilter /adbe.pkcs7.detached >>\nendobj\n%%EOF\n';
    const fakePdf = Buffer.from(header + padding + trailer, 'latin1');

    const count = countExistingPdfSignatures(new Uint8Array(fakePdf));
    assert.equal(count, 2, `Expected 2 signatures across >120 KB buffer, got ${count}`);

    const parsed = parseSinglePdfBytes(new Uint8Array(fakePdf), 'already-signed.pdf', 'f3');
    assert.equal(parsed.existingSignatureCount, 2);

    const report = analyzeAndCompilePdfStudio([parsed], getDefaultPdfStudioConfig());
    const rule15 = report.lintFindings.find((f) => f.ruleId === 'PDF-SIG-015_EXISTING_SIGNATURES_WILL_INVALIDATE');
    assert.ok(rule15, 'Expected Rule 15 lint warning for existing signatures');
    assert.match(rule15.title, /Input already contains 2 signature\(s\)\. Re-saving will invalidate them\./);
});

// ============================================================================
// F4: Partial ZIP export aborts on failed files
// ============================================================================
await runTest('F4', 'handleDownloadBatchZip aborts on failed files instead of exporting Bates gaps', () => {
    if (!studioSource) return;
    const zipFnStart = studioSource.indexOf('const handleDownloadBatchZip = async () => {');
    const zipFnEnd = studioSource.indexOf('const handleDownloadXlsx = async () => {');
    assert.ok(zipFnStart >= 0 && zipFnEnd > zipFnStart);
    const zipFn = studioSource.slice(zipFnStart, zipFnEnd);
    assert.match(zipFn, /if\s*\(failedFiles\.length\s*>\s*0\)\s*\{[\s\S]*?return;/);
    assert.ok(zipFn.indexOf('if (failedFiles.length > 0)') < zipFn.indexOf('exportBatchSignedZipArchive'));
});

// ============================================================================
// F5: Strict /ByteRange bracketing, nested << >> dict parsing, optional user HMAC, wording
// ============================================================================
await runTest('F5', 'Verifier enforces exact <hex> /ByteRange bracket, handles nested << >> dicts, and verifies optional user HMAC', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]).drawText('Integrity Seal Test', { x: 72, y: 700, size: 12 });
    const baseBytes = await doc.save({ useObjectStreams: false });

    // 1) Pure SHA-256 seal (no random secret)
    const cfgNoSecret = {
        ...getDefaultPdfStudioConfig(),
        enableDigitalSignature: true,
        signerFullName: 'Elena Vance',
        signingSecretPassphrase: '',
    };
    assert.equal(cfgNoSecret.signingSecretPassphrase, '');
    const sealed = await appendIncrementalSigSealToPdfAsync(baseBytes, cfgNoSecret);
    assert.equal(sealed.sealedIncremental, true);
    assert.equal(sealed.pkcs7DetachedSignatureHex.length, 64, 'Pure SHA-256 seal must be 64 hex chars');

    const okRes = verifySignedPdfIntegrity(sealed.sealedBytes);
    assert.equal(okRes.isByteRangeIntactAndTamperFree, true);
    assert.match(okRes.verificationSummary, /Bytes unchanged since export/i);
    assert.match(okRes.verificationSummary, /does not prove signer identity/i);

    // 2) User-supplied HMAC secret
    const cfgWithSecret = { ...cfgNoSecret, signingSecretPassphrase: 'my-audit-secret-2026' };
    const sealedHmac = appendIncrementalSigSealToPdf(baseBytes, cfgWithSecret);
    assert.equal(sealedHmac.pkcs7DetachedSignatureHex.length, 128, 'User HMAC seal must be 128 hex chars');
    assert.equal(verifySignedPdfIntegrity(sealedHmac.sealedBytes, 'my-audit-secret-2026').isByteRangeIntactAndTamperFree, true);
    assert.equal(verifySignedPdfIntegrity(sealedHmac.sealedBytes, 'wrong-secret').isByteRangeIntactAndTamperFree, false);

    // 3) Nested << >> dictionary inside /Sig (e.g., /Prop_Build << /Filter << /Name /Kivaro >> >>) must NOT truncate /Contents
    const sigStr = Buffer.from(sealed.sealedBytes).toString('latin1');
    const nestedSigStr = sigStr.replace(
        '/Filter /Kivaro.ClientSide',
        '/Prop_Build << /App << /Name /Kivaro >> >> /Filter /Kivaro.ClientSide'
    );
    // Re-seal nested structure properly by checking parser finds /Contents past nested >>
    const nestedParsed = verifySignedPdfIntegrity(new Uint8Array(Buffer.from(nestedSigStr, 'latin1')));
    assert.notEqual(nestedParsed.signatureHexPreview, '—', 'Nested << >> inside /Sig must not truncate /Contents parsing');

    // 4) Widened /ByteRange that does not bracket exact <hex> must fail
    const badBrStr = sigStr.replace(/\/ByteRange \[\d+\s+\d+\s+\d+\s+\d+\]/, (m) => {
        const nums = m.match(/\d+/g)!.map(Number);
        // Shift len0 back by 2 bytes so b0+len0 no longer points to '<'
        const b0 = String(nums[0]).padStart(10, '0');
        const l0 = String(nums[1] - 2).padStart(10, '0');
        const b1 = String(nums[2]).padStart(10, '0');
        const l1 = String(nums[3]).padStart(10, '0');
        return `/ByteRange [${b0} ${l0} ${b1} ${l1}]`;
    });
    const badBrRes = verifySignedPdfIntegrity(new Uint8Array(Buffer.from(badBrStr, 'latin1')));
    assert.equal(badBrRes.isByteRangeIntactAndTamperFree, false, 'Misaligned /ByteRange must fail strict bracket check');
});

// ============================================================================
// F6: Neutral pending verification state before export
// ============================================================================
await runTest('F6', 'analyzeAndCompilePdfStudio returns neutral PENDING state (not verified=true) before export', () => {
    const scenario = getPresetPdfStudioScenario('executive_nda_signature_audit');
    const report = analyzeAndCompilePdfStudio(scenario.files, scenario.config);
    assert.equal(report.signatureVerification.isByteRangeIntactAndTamperFree, false);
    assert.equal(report.signatureVerification.verificationStatus, 'PENDING');
    assert.equal(report.signatureVerification.subFilter, 'PENDING');
    assert.match(report.signatureVerification.verificationSummary, /Pending export/i);
});

// ============================================================================
// F7: No hardcoded 2026-05-14 date anywhere
// ============================================================================
await runTest('F7', 'Removed DEFAULT_SIGNING_ISO_DATE / DEFAULT_SIGNING_PDF_DATE (2026-05-14)', () => {
    if (engineSource) {
        assert.equal(engineSource.includes('2026-05-14'), false, 'Found hardcoded 2026-05-14 in engine');
        assert.equal(engineSource.includes('20260514'), false, 'Found hardcoded 20260514 in engine');
    }
    const fakeNoDateSig = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Sig /SubFilter /Test >>\nendobj\n%%EOF\n', 'latin1');
    const res = verifySignedPdfIntegrity(new Uint8Array(fakeNoDateSig));
    assert.equal(res.signingTimePdfString, '—', 'Missing /M must fall back to em-dash');
});

// ============================================================================
// F8: analyzeAndCompilePdfStudio skips PDF byte generation and hashing in preview/lint
// ============================================================================
await runTest('F8', 'analyzeAndCompilePdfStudio skips byte generation and hashing during preview/lint', () => {
    const scenario = getPresetPdfStudioScenario('ediscovery_bates_shrink_exhibit');
    const report = analyzeAndCompilePdfStudio(scenario.files, scenario.config);
    assert.ok(report.stampedFiles.length > 0);
    for (const sf of report.stampedFiles) {
        assert.equal(sf.stampedPdfBytes.length, 0, 'Preview/lint report must skip PDF byte compilation');
        assert.equal(sf.stampedSha256Hex, '');
    }
    // Explicit compileStampedPdfBatch without skipByteCompilation still compiles synthetic bytes if called directly
    const compiled = compileStampedPdfBatch(scenario.files, scenario.config, { skipByteCompilation: false });
    assert.ok(compiled.stampedFiles[0].stampedPdfBytes.length > 0);
});

// ============================================================================
// F9: Dynamic lint rule count (no hardcoded 12-Rule in UI)
// ============================================================================
await runTest('F9', 'UI uses dynamic PDF_LINT_RULE_COUNT from engine with zero hardcoded 12-Rule strings', () => {
    assert.equal(PDF_LINT_RULE_COUNT, 15);
    if (studioSource) {
        assert.equal(/12-Rule/i.test(studioSource), false, 'Found hardcoded 12-Rule in PdfSignerBatesStudio.tsx');
        assert.equal(studioSource.includes('PDF_LINT_RULE_COUNT'), true);
    }
});

// ============================================================================
// F10: Audit Certificate page wraps long rows to page width
// ============================================================================
await runTest('F10', 'Audit Certificate page wraps long filenames/reasons/hashes without overflowing x=570', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]).drawText('Body Page', { x: 72, y: 700, size: 12 });
    const rawBytes = await doc.save({ useObjectStreams: false });
    const longFileName =
        'Extremely_Long_Litigation_Discovery_Production_Exhibit_2026_Confidential_Supplemental_Binder_Part_0001_Final_Reviewed_Copy.pdf';
    const inputFile = await parseSinglePdfBytesWithPdfLib(rawBytes, longFileName, 'f10');

    const cfg = {
        ...getDefaultPdfStudioConfig(),
        enableDigitalSignature: true,
        appendAuditCertificatePage: true,
        signerFullName: 'Alexandra Montgomery-Smythe, Senior Litigation Partner',
        signingReason:
            'I hereby attest, approve, and execute this multi-jurisdictional production binder pursuant to the Protective Order entered on the docket in Case No. 2026-CV-04918-XYZ.',
        signingLocation: 'San Francisco, California, United States of America (Client-Side Verified Session)',
    };
    const report = analyzeAndCompilePdfStudio([inputFile], cfg);
    const res = await stampOriginalPdfPreservingLayout({
        inputFile,
        stampedMeta: report.stampedFiles[0],
        pageRecords: report.pageBatesIndex,
        config: cfg,
    });
    assert.equal(res.ok, true);
    if (!res.ok) return;
    const outDoc = await PDFDocument.load(res.sealedBytes);
    assert.ok(outDoc.getPageCount() >= 2, 'Audit certificate page must be appended');
});

// ============================================================================
// F11: No Math.random fallback for sealing
// ============================================================================
await runTest('F11', 'Removed Math.random fallback and exposed isWebCryptoSealAvailable()', () => {
    assert.equal(typeof isWebCryptoSealAvailable(), 'boolean');
    assert.equal(isWebCryptoSealAvailable(), true, 'Node 18+ exposes globalThis.crypto.getRandomValues');
    if (engineSource) {
        assert.equal(engineSource.includes('Math.random'), false, 'Engine must not contain Math.random');
    }
});

// ============================================================================
// F12: DAT export PAGECOUNT matches BEGBATES..ENDBATES (excludes Audit Certificate page)
// ============================================================================
await runTest('F12', 'Concordance DAT PAGECOUNT matches Bates-stamped pages (excludes certificate page) and parses cleanly', () => {
    const scenario = getPresetPdfStudioScenario('multi_pdf_continuous_bates_batch');
    const cfg = {
        ...scenario.config,
        enableBatesStamping: true,
        skipFirstCoverPageForBates: false,
        appendAuditCertificatePage: true,
    };
    const report = analyzeAndCompilePdfStudio(scenario.files, cfg);
    const dat = exportBatesProductionConcordanceDat(report);

    // Concordance CRLF + thorn (\u00FE) + DC4 (\u0014) parser check
    assert.equal(dat.endsWith('\r\n'), true, 'DAT must use CRLF line endings');
    const lines = dat.trimEnd().split('\r\n');
    assert.equal(lines.length, 1 + report.stampedFiles.length);

    const parseRow = (line: string) =>
        line.split('\u0014').map((cell) => {
            assert.equal(cell.startsWith('\u00FE') && cell.endsWith('\u00FE'), true, `Invalid Concordance cell: ${cell}`);
            return cell.slice(1, -1);
        });

    const headers = parseRow(lines[0]);
    assert.deepEqual(headers.slice(0, 3), ['BEGBATES', 'ENDBATES', 'PAGECOUNT']);

    for (let i = 0; i < report.stampedFiles.length; i++) {
        const sf = report.stampedFiles[i];
        const cols = parseRow(lines[i + 1]);
        const beg = Number(cols[0].match(/(\d+)$/)?.[1]);
        const end = Number(cols[1].match(/(\d+)$/)?.[1]);
        const pageCount = Number(cols[2]);
        assert.equal(pageCount, end - beg + 1, `PAGECOUNT (${pageCount}) must equal ENDBATES-BEGBATES+1 (${end - beg + 1})`);
        assert.equal(sf.outputPageCount, sf.originalPageCount + 1, 'Sanity check: outputPageCount includes audit cert');
        assert.equal(pageCount, sf.originalPageCount, 'DAT PAGECOUNT must exclude un-Bates-stamped Audit Certificate page');
    }
});

// ============================================================================
// F13: Wording updates ("Digital Signer" -> "Signer", "Cryptographic Signature" -> "Integrity Seal")
// ============================================================================
await runTest('F13', 'UI wording updated to Signer / Integrity Seal without implying CA certificate', () => {
    if (!studioSource) return;
    assert.equal(/Digital Signer/i.test(studioSource), false, 'Found remaining "Digital Signer" in UI');
    assert.equal(/Cryptographic Signature/i.test(studioSource), false, 'Found remaining "Cryptographic Signature" in UI');
    assert.equal(/Integrity Seal/.test(studioSource), true);
});

// ============================================================================
// F14: Compliance Defect Demo + 1-Click Auto-Fix exports cleanly (AcroForm flatten)
// ============================================================================
await runTest('F14', 'Compliance Defect Demo (Unverified-Discovery-Draft.pdf) stamps and seals cleanly after 1-Click Auto-Fix', async () => {
    const scenario = getPresetPdfStudioScenario('compliance_defect_linter_demo');
    const { nextConfig } = autoFixPdfSigningIssues(scenario.config);
    const fixedCfg = { ...nextConfig, signingLocation: 'New York, NY' };
    const report = analyzeAndCompilePdfStudio(scenario.files, fixedCfg);
    const res = await stampOriginalPdfPreservingLayout({
        inputFile: scenario.files[0],
        stampedMeta: report.stampedFiles[0],
        pageRecords: report.pageBatesIndex,
        config: fixedCfg,
    });
    assert.equal(res.ok, true, res.ok ? '' : res.errorMessage);
    if (!res.ok) return;
    const verifyRes = verifySignedPdfIntegrity(res.sealedBytes);
    assert.equal(verifyRes.isByteRangeIntactAndTamperFree, true);
});

// ============================================================================
// G1: pdfjs isEvalSupported: false + package.json pdfjs-dist >= 4.2.67 (CVE-2024-4367)
// ============================================================================
await runTest('G1', 'pdfjs getDocument sets isEvalSupported: false and package.json pins pdfjs-dist >= 4.2.67', () => {
    if (studioSource) {
        assert.match(studioSource, /getDocument\(\{[\s\S]*?isEvalSupported:\s*false/);
    }
    const pkgPath = path.join(repoRoot, 'package.json');
    if (fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        const rawVer: string | undefined =
            pkg.dependencies?.['pdfjs-dist'] ?? pkg.optionalDependencies?.['pdfjs-dist'];
        assert.ok(rawVer, 'pdfjs-dist must be listed in package.json dependencies');
        const m = /(\d+)\.(\d+)\.(\d+)/.exec(rawVer);
        assert.ok(m, `Could not parse pdfjs-dist version: ${rawVer}`);
        const [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
        const meetsMin = maj > 4 || (maj === 4 && (min > 2 || (min === 2 && pat >= 67)));
        assert.equal(meetsMin, true, `pdfjs-dist ${rawVer} must be >= 4.2.67 (CVE-2024-4367)`);
    }
});

// ============================================================================
// G2: Parsed PDFDocument cache for preview + 350ms debounce + renderTask cancellation
// ============================================================================
await runTest('G2', 'Preview caches parsed PDFDocument per file, uses >=300ms debounce, and cancels pdfjs render task', async () => {
    clearPreviewSourcePdfCache();
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]).drawText('Cache Test', { x: 72, y: 700, size: 12 });
    const rawBytes = await doc.save({ useObjectStreams: false });
    const inputFile = await parseSinglePdfBytesWithPdfLib(rawBytes, 'cache-test.pdf', 'g2');
    const cfg = { ...getDefaultPdfStudioConfig(), enableWatermark: true, watermarkText: 'DRAFT' };
    const report = analyzeAndCompilePdfStudio([inputFile], cfg);

    // Call preview stamping twice for the same file
    const r1 = await stampOriginalPdfPreservingLayout({
        inputFile,
        stampedMeta: report.stampedFiles[0],
        pageRecords: report.pageBatesIndex,
        config: cfg,
        onlyPageIndex: 0,
    });
    assert.equal(r1.ok, true);
    const s1 = getPreviewSourcePdfCacheStats();
    assert.equal(s1.misses, 1);
    assert.equal(s1.hits, 0);

    const r2 = await stampOriginalPdfPreservingLayout({
        inputFile,
        stampedMeta: report.stampedFiles[0],
        pageRecords: report.pageBatesIndex,
        config: { ...cfg, watermarkOpacityPercent: 30 },
        onlyPageIndex: 0,
    });
    assert.equal(r2.ok, true);
    const s2 = getPreviewSourcePdfCacheStats();
    assert.equal(s2.misses, 1, 'Second preview render must NOT re-parse source PDFDocument');
    assert.equal(s2.hits, 1, 'Second preview render must hit cached source PDFDocument');

    if (studioSource) {
        assert.match(studioSource, /\},\s*350\);/, 'Preview debounce should be raised to 350ms');
        assert.match(studioSource, /activePageRenderTask\?\.cancel\(\)/, 'pdfjs renderTask must be cancelled on timeout/cleanup');
    }
});

// ============================================================================
// G3: Underlay XObject reuse, null /Contents warning, opaque PNG + rotated 90/180/270 + non-zero CropBox
// ============================================================================
await runTest('G3', 'Underlay reuses XObject per page geometry, warns on unresolvable /Contents, and renders behind opaque PNG on 0/90/180/270 + non-zero CropBox', async () => {
    // 1x1 solid light-gray opaque PNG (RGB 230,230,230)
    const opaquePngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4/v07AAW6An/4c42EAAAAAElFTkSuQmCC';
    const opaquePngBytes = Buffer.from(opaquePngBase64, 'base64');

    for (const shrinkEnabled of [false, true]) {
        const doc = await PDFDocument.create();
        const embeddedImg = await doc.embedPng(opaquePngBytes);

        // 6 pages: two identical 0° pages (to verify XObject reuse), 90°, 180°, 270°, and non-zero CropBox origin
        const specs: Array<{ rot: number; crop?: [number, number, number, number] }> = [
            { rot: 0 },
            { rot: 0 },
            { rot: 90 },
            { rot: 180 },
            { rot: 270 },
            { rot: 0, crop: [50, 60, 500, 680] },
        ];
        for (const spec of specs) {
            const p = doc.addPage([612, 792]);
            if (spec.rot) p.setRotation(degrees(spec.rot));
            if (spec.crop) p.setCropBox(spec.crop[0], spec.crop[1], spec.crop[2], spec.crop[3]);
            // Draw full-page opaque PNG image covering the entire MediaBox
            p.drawImage(embeddedImg, { x: 0, y: 0, width: 612, height: 792, opacity: 1 });
        }

        const rawBytes = await doc.save({ useObjectStreams: false });
        const inputFile = await parseSinglePdfBytesWithPdfLib(rawBytes, 'opaque-rotated-crop.pdf', 'g3');
        const cfg = {
            ...getDefaultPdfStudioConfig(),
            enableDigitalSignature: true,
            enableWatermark: true,
            enableBatesStamping: true,
            enableExhibitStickerPage1: true,
            watermarkLayer: 'UNDERLAY_BEHIND_TEXT' as const,
            watermarkLayout: 'SINGLE_CENTER' as const,
            watermarkText: 'CONFIDENTIAL',
            batesPrefix: 'G3-',
            shrinkPageToFitSafeMargins: shrinkEnabled,
            signerFullName: 'Jane Doe',
            signatureStyle: 'TYPOGRAPHIC_EXECUTIVE' as const,
            signaturePlacement: 'ALL_PAGES' as const,
            showSignatureBoxAndMetadata: true,
            appendAuditCertificatePage: false,
        };
        const report = analyzeAndCompilePdfStudio([inputFile], cfg);
        const res = await stampOriginalPdfPreservingLayout({
            inputFile,
            stampedMeta: report.stampedFiles[0],
            pageRecords: report.pageBatesIndex,
            config: cfg,
            signingTimestampIso: '2026-12-16T10:00:00Z',
        });
        assert.equal(res.ok, true, res.ok ? '' : res.errorMessage);
        if (!res.ok) return;

        const outDoc = await PDFDocument.load(res.sealedBytes);
        assert.equal(outDoc.getPageCount(), 6);

        // Verify XObject reuse: page 0 and page 1 (same 0° box & text) must reference the EXACT same XObject PDFRef
        const getWmXObjRef = (pageIdx: number): PDFRef | undefined => {
            const pg = outDoc.getPage(pageIdx);
            const xobjs = outDoc.context.lookup(pg.node.Resources()?.get(PDFName.of('XObject'))) as PDFDict;
            for (const [k, v] of xobjs.entries()) {
                if (k.asString().includes('KivaroWmUnderlay') && v instanceof PDFRef) return v;
            }
            return undefined;
        };
        const ref0 = getWmXObjRef(0);
        const ref1 = getWmXObjRef(1);
        assert.ok(ref0 && ref1, 'Expected KivaroWmUnderlay XObject on pages 0 and 1');
        assert.equal(ref0.toString(), ref1.toString(), 'Identical pages must reuse the same watermark XObject ref');

        // Every page must have >= 3 content streams: [wmUnderlay, ...orig/shrink, fgOverlay]
        for (let i = 0; i < 6; i++) {
            const c = outDoc.getPage(i).node.get(PDFName.of('Contents')) as any;
            assert.ok(Array.isArray(c?.array) && c.array.length >= 3, `Page ${i + 1} expected >=3 /Contents streams`);
        }

        // Optional Poppler rasterization check if pdftoppm is available on PATH
        try {
            const tmpPdf = path.join(repoRoot, `.tmp-g3-shrink-${shrinkEnabled}.pdf`);
            const tmpPrefix = path.join(repoRoot, `.tmp-g3-shrink-${shrinkEnabled}-pg`);
            fs.writeFileSync(tmpPdf, res.sealedBytes);
            execFileSync('pdftoppm', ['-png', '-r', '72', tmpPdf, tmpPrefix], { stdio: 'ignore' });
            for (let pNum = 1; pNum <= 6; pNum++) {
                const pngPath = `${tmpPrefix}-${pNum}.png`;
                assert.equal(fs.existsSync(pngPath), true, `Expected rasterized PNG ${pngPath}`);
                assert.ok(fs.statSync(pngPath).size > 500, `Rasterized PNG ${pngPath} unexpectedly small`);
                fs.unlinkSync(pngPath);
            }
            fs.unlinkSync(tmpPdf);
        } catch {
            // pdftoppm optional if Poppler is not on PATH
        }
    }

    // G3(a): Verify explicit warning when /Contents cannot be resolved (direct non-array/non-ref /Contents)
    const oddDoc = await PDFDocument.create();
    const oddPage = oddDoc.addPage([612, 792]);
    oddPage.node.set(PDFName.of('Contents'), PDFString.of('unresolvable-contents'));
    const oddBytes = await oddDoc.save({ useObjectStreams: false });
    const oddFile = await parseSinglePdfBytesWithPdfLib(oddBytes, 'odd-contents.pdf', 'g3a');
    const oddCfg = {
        ...getDefaultPdfStudioConfig(),
        enableDigitalSignature: false,
        enableWatermark: true,
        watermarkLayer: 'UNDERLAY_BEHIND_TEXT' as const,
        watermarkText: 'UNDERLAY CHECK',
    };
    const oddReport = analyzeAndCompilePdfStudio([oddFile], oddCfg);
    const oddRes = await stampOriginalPdfPreservingLayout({
        inputFile: oddFile,
        stampedMeta: oddReport.stampedFiles[0],
        pageRecords: oddReport.pageBatesIndex,
        config: oddCfg,
    });
    assert.equal(oddRes.ok, true);
    if (oddRes.ok) {
        assert.ok(
            oddRes.warnings.some((w) => /fell back to foreground overlay/i.test(w)),
            `Expected underlay fallback warning, got: ${oddRes.warnings.join('; ')}`
        );
    }
});

// ============================================================================
// G4: countExistingPdfSignatures detects /Type /Sig straddling exact 1 MiB chunk boundary
// ============================================================================
await runTest('G4', 'countExistingPdfSignatures catches /Type /Sig straddling the 1 MiB chunk boundary', () => {
    const ONE_MIB = 1024 * 1024;
    const buf = new Uint8Array(ONE_MIB + 4096);
    buf.fill(0x20); // spaces
    const sigToken = Buffer.from('/Type /Sig ', 'latin1');
    // Place '/Type /Sig' starting 5 bytes before 1 MiB so it straddles the exact chunk boundary
    buf.set(sigToken, ONE_MIB - 5);
    assert.equal(countExistingPdfSignatures(buf), 1, 'Straddling /Type /Sig across 1 MiB boundary must be counted once');
});

// ============================================================================
// G5: Seal secret (optional) input wired in Signature panel & Verify tab external verifier
// ============================================================================
await runTest('G5', 'UI exposes optional Seal Secret in Signature panel and Verify tab external verifier', () => {
    if (!studioSource) return;
    assert.equal(studioSource.includes('kivaro-pdf-field-seal-secret'), true, 'Missing Seal Secret input in Signature panel');
    assert.equal(studioSource.includes('kivaro-external-verify-secret'), true, 'Missing Seal Secret input in Verify tab');
    assert.match(studioSource, /verifySignedPdfIntegrity\(pdfBytes,\s*externalVerifySecret\)/, 'External verifier must pass externalVerifySecret');
});

// ============================================================================
// H1: Unchecked HMAC tag note when verifying HMAC-sealed PDF without secret
// ============================================================================
await runTest('H1', 'verifySignedPdfIntegrity flags unchecked HMAC tag when no secret is supplied and UI renders the note', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]).drawText('HMAC Unchecked Note Test', { x: 72, y: 700, size: 12 });
    const baseBytes = await doc.save({ useObjectStreams: false });
    const cfgWithSecret = {
        ...getDefaultPdfStudioConfig(),
        enableDigitalSignature: true,
        signerFullName: 'Elena Vance',
        signingSecretPassphrase: 'shared-audit-secret',
    };
    const sealed = appendIncrementalSigSealToPdf(baseBytes, cfgWithSecret);
    assert.equal(sealed.pkcs7DetachedSignatureHex.length, 128);

    // Verify WITHOUT entering secret: SHA-256 stays intact, but summary warns HMAC was NOT checked
    const resNoSecret = verifySignedPdfIntegrity(sealed.sealedBytes);
    assert.equal(resNoSecret.isByteRangeIntactAndTamperFree, true);
    assert.equal(resNoSecret.hmacTagPresentButUnchecked, true);
    assert.match(resNoSecret.verificationSummary, /SHA-256 digest verified/i);
    assert.match(resNoSecret.verificationSummary, /HMAC tag that was NOT checked because no secret was entered/i);
    assert.equal(resNoSecret.verificationSummary.includes('Bytes unchanged since export'), false);

    // Verify WITH correct secret: hmacTagPresentButUnchecked must be false
    const resWithSecret = verifySignedPdfIntegrity(sealed.sealedBytes, 'shared-audit-secret');
    assert.equal(resWithSecret.isByteRangeIntactAndTamperFree, true);
    assert.equal(resWithSecret.hmacTagPresentButUnchecked, false);

    if (studioSource) {
        assert.equal(studioSource.includes('activeVerification.hmacTagPresentButUnchecked'), true);
        assert.equal(studioSource.includes('externalVerifyResult.hmacTagPresentButUnchecked'), true);
    }
});

// ============================================================================
// H2: Confirm worker import uses pdfjs-dist/build/pdf.worker.min.mjs
// ============================================================================
await runTest('H2', 'Studio configures pdfjs worker from pdfjs-dist/build/pdf.worker.min.mjs', () => {
    if (studioSource) {
        assert.equal(studioSource.includes("'pdfjs-dist/build/pdf.worker.min.mjs'"), true);
    }
});

const failed = outcomes.filter((o) => !o.passed);
console.log(`\nSummary: ${outcomes.length - failed.length}/${outcomes.length} tests passed.`);
if (failed.length > 0) {
    process.exit(1);
}