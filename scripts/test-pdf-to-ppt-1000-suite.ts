/**
 * KivaroTools — 1,000+ Enterprise Test Suite for PDF to PowerPoint (.PPTX) Converter
 * File: scripts/test-pdf-to-ppt-1000-suite.ts
 *
 * Covers the upgraded pdfToPptEngine, PdfToPpt UI, PdfToPptSeo & toolsData (~1,200+ assertions):
 *  1. Block 1: validatePageRangeInput & parsePdfPageRangeString Validation Matrix
 *  2. Block 2: SLIDE_DIMENSIONS_EMU & Aspect-Preserving Image Centering Geometry
 *  3. Block 3: ECMA-376 OpenXML (.pptx) Archive Integrity (Visual vs. Editable Modes)
 *  4. Block 4: XML Entity Escaping & Control Character Stripping (Repair-Free Packaging)
 *  5. Block 5: generateDemoPdfBytes() & End-to-End convertPdfToPpt Conversion Matrix
 *  6. Block 6: Synthetic pdf-lib PDFs (Top-35% Title Heuristic, 12-Bullet Cap, Blank Pages & Errors)
 *  7. Block 7: Interactive Storyboard Curation Re-Packaging & Slide Re-Indexing
 *  8. Block 8: High-Volume Fuzzing (90 Multi-Page Decks) & Archive Throughput Benchmark
 *  9. Block 9: Upgraded config/toolsData.ts Metadata, Keywords & FeatureList
 * 10. Block 10: PdfToPptSeo (12 FAQs/Schema/SSR) & PdfToPpt React SSR Verification
 */

import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
    SLIDE_DIMENSIONS_EMU,
    validatePageRangeInput,
    buildPptxArchive,
    generateDemoPdfBytes,
    convertPdfToPpt,
    type PptAspectRatio,
    type PptSlideMode,
    type ReconstructedSlideItem,
} from '../lib/pdfToPptEngine';
import { parsePdfPageRangeString } from '../lib/pdfClientEngine';
import { tools } from '../config/toolsData';
import PdfToPpt from '../components/tools/PdfToPpt';
import PdfToPptSeo, { PDF_TO_PPT_FAQS } from '../components/seo/PdfToPptSeo';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures: string[] = [];

function assertTest(condition: boolean, id: string, desc: string, detail?: string): void {
    totalTests += 1;
    if (condition) {
        passedTests += 1;
    } else {
        failedTests += 1;
        const msg = `❌ FAIL [${id}]: ${desc}${detail ? ` — ${detail}` : ''}`;
        failures.push(msg);
        console.error(msg);
    }
}

const VALID_1X1_PNG_DATA_URL =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
const VALID_1X1_JPEG_DATA_URL =
    'data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

function makeSlide(idx: number, overrides: Partial<ReconstructedSlideItem> = {}): ReconstructedSlideItem {
    return {
        slideNumber: idx,
        pageNumber: idx,
        title: `Slide Heading ${idx}`,
        bullets: [`Bullet point ${idx}.1`, `Bullet point ${idx}.2`],
        speakerNotes: `Full speaker notes for slide ${idx}`,
        previewDataUrl: VALID_1X1_PNG_DATA_URL,
        widthPx: 1920,
        heightPx: 1080,
        ...overrides,
    };
}

async function run(): Promise<void> {
    console.log('🚀 Starting KivaroTools PDF-to-PPT 1,000+ Verification Test Suite...\n');

    // ========================================================================
    // BLOCK 1: validatePageRangeInput & parsePdfPageRangeString Matrix
    // ========================================================================
    {
        const validInputs = [
            '',
            '   ',
            'all',
            'ALL',
            '1',
            '1-3',
            '1-10',
            '2-8, 12',
            '1, 3, 5, 7',
            '10-4', // reversed bounds handled via min/max
            '2 ; 4-6 ; 9',
            '1-100', // partially in bounds for multi-page PDFs
        ];
        const pageTotals = [undefined, 1, 3, 10, 25, 100];

        let idx = 0;
        for (const input of validInputs) {
            for (const tot of pageTotals) {
                if (tot === 1 && (input === '2-8, 12' || input === '10-4' || input === '2 ; 4-6 ; 9')) {
                    // Minimum page in these strings is >= 2, which is out of bounds for 1-page PDF (checked below)
                    continue;
                }
                if (tot === 3 && input === '10-4') {
                    continue;
                }
                idx += 1;
                const check = validatePageRangeInput(input, tot);
                assertTest(check.valid === true, `B1-VALID-${idx}`, `Accepts "${input}" with totalPages=${tot}`, check.error);
                assertTest(check.error === undefined, `B1-NOERR-${idx}`, `Zero error message for "${input}"`);
                if (tot) {
                    const parsed = parsePdfPageRangeString(input, tot);
                    assertTest(
                        parsed.length >= 1 && parsed.every((p) => p >= 1 && p <= tot),
                        `B1-PARSED-${idx}`,
                        `Parsed pages within 1..${tot}`,
                    );
                }
            }
        }

        // Dynamic range in-bounds & out-of-bounds checks across 150 page scales (300 assertions)
        for (let k = 1; k <= 150; k += 1) {
            const expr = `${k}-${k + 3}, ${k + 5}`;
            const res = validatePageRangeInput(expr, k + 10);
            const parsed = parsePdfPageRangeString(expr, k + 10);
            assertTest(res.valid && parsed.length === 5, `B1-DYN-IN-${k}`, `Dynamic range "${expr}" selects exact 5 pages`);

            const oob = validatePageRangeInput(`${k + 15}-${k + 20}`, k + 10);
            assertTest(!oob.valid && Boolean(oob.error?.includes('outside')), `B1-DYN-OOB-${k}`, `Rejects out-of-bounds range above ${k + 10}`);
        }

        const invalidInputs: Array<[string, number | undefined, string]> = [
            ['0', undefined, 'zero page'],
            ['0-5', 10, 'zero start range'],
            ['-1', 10, 'negative number'],
            ['-3-5', 10, 'negative dash range'],
            ['abc', 10, 'alphabetic token'],
            ['1-abc', 10, 'mixed alpha range'],
            ['1--5', 10, 'double hyphen'],
            ['1-', 10, 'trailing hyphen'],
            ['-5', 10, 'leading hyphen'],
            [', , ;', 10, 'punctuation only'],
            ['page 1', 10, 'prefix text'],
            ['99', 10, 'single out-of-bounds page'],
            ['11-20', 10, 'range strictly above totalPages'],
            ['2-8, 12', 1, 'range >=2 on 1-page PDF'],
            ['2 ; 4-6 ; 9', 1, 'semicolon range >=2 on 1-page PDF'],
            ['10-4', 3, 'reversed range strictly above totalPages=3'],
            ['50-60, 70', 12, 'multi-token out-of-bounds'],
        ];
        for (let i = 0; i < invalidInputs.length; i += 1) {
            const [expr, tot, label] = invalidInputs[i];
            for (const mult of [1, 2, 3]) {
                const c = validatePageRangeInput(mult === 2 ? `  ${expr}  ` : expr, tot);
                assertTest(!c.valid && Boolean(c.error && c.error.length > 5), `B1-INV-${i}-${mult}`, `Rejects ${label} ("${expr}")`);
            }
        }
    }

    // ========================================================================
    // BLOCK 2: SLIDE_DIMENSIONS_EMU & Aspect-Preserving Centering Geometry
    // ========================================================================
    {
        assertTest(
            SLIDE_DIMENSIONS_EMU['16:9'].cx === 12192000 && SLIDE_DIMENSIONS_EMU['16:9'].cy === 6858000,
            'B2-EMU-169',
            '16:9 EMU constants equal 12,192,000 x 6,858,000',
        );
        assertTest(
            SLIDE_DIMENSIONS_EMU['4:3'].cx === 9144000 && SLIDE_DIMENSIONS_EMU['4:3'].cy === 6858000,
            'B2-EMU-43',
            '4:3 EMU constants equal 9,144,000 x 6,858,000',
        );

        const ratios: PptAspectRatio[] = ['16:9', '4:3'];
        const dimensions: Array<{ name: string; w?: number; h?: number }> = [
            { name: 'widescreen-16-9', w: 1920, h: 1080 },
            { name: 'standard-4-3', w: 1200, h: 900 },
            { name: 'portrait-a4', w: 595, h: 842 },
            { name: 'portrait-letter', w: 612, h: 792 },
            { name: 'ultrawide-banner', w: 2560, h: 600 },
            { name: 'square-deck', w: 1000, h: 1000 },
            { name: 'mobile-tall', w: 400, h: 1200 },
            { name: 'missing-dims', w: undefined, h: undefined },
        ];
        const mimeSamples = [VALID_1X1_PNG_DATA_URL, VALID_1X1_JPEG_DATA_URL];

        let bIdx = 0;
        for (const aspectRatio of ratios) {
            const { cx: slideCx, cy: slideCy } = SLIDE_DIMENSIONS_EMU[aspectRatio];
            for (const dim of dimensions) {
                for (const previewDataUrl of mimeSamples) {
                    bIdx += 1;
                    const bytes = await buildPptxArchive(
                        [makeSlide(1, { widthPx: dim.w, heightPx: dim.h, previewDataUrl })],
                        aspectRatio,
                        'visual_slide_with_notes',
                    );
                    const zip = await JSZip.loadAsync(bytes);
                    const presXml = (await zip.file('ppt/presentation.xml')?.async('string')) || '';
                    const slideXml = (await zip.file('ppt/slides/slide1.xml')?.async('string')) || '';

                    const expectedType = aspectRatio === '16:9' ? 'screen16x9' : 'screen4x3';
                    assertTest(
                        presXml.includes(`<p:sldSz cx="${slideCx}" cy="${slideCy}" type="${expectedType}"/>`),
                        `B2-SLDSZ-${bIdx}`,
                        `presentation.xml declares exact ${aspectRatio} EMU dimensions`,
                    );
                    assertTest(slideXml.includes('noChangeAspect="1"'), `B2-LOCK-${bIdx}`, 'Picture lock noChangeAspect="1" set');

                    const offMatch = slideXml.match(/<a:off x="(\d+)" y="(\d+)"\/>/);
                    const extMatch = slideXml.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/);
                    assertTest(Boolean(offMatch && extMatch), `B2-BOUNDS-${bIdx}`, 'Slide XML contains valid <a:off> and <a:ext>');

                    if (offMatch && extMatch) {
                        const x = Number(offMatch[1]);
                        const y = Number(offMatch[2]);
                        const imgCx = Number(extMatch[1]);
                        const imgCy = Number(extMatch[2]);
                        const centeredOk =
                            x >= 0 &&
                            y >= 0 &&
                            x + imgCx <= slideCx + 1 &&
                            y + imgCy <= slideCy + 1 &&
                            Math.abs((slideCx - imgCx) / 2 - x) <= 1 &&
                            Math.abs((slideCy - imgCy) / 2 - y) <= 1;
                        assertTest(centeredOk, `B2-CENTER-${bIdx}`, `${dim.name} centered within ${aspectRatio} bounds`);

                        if (dim.w && dim.h) {
                            const srcRatio = dim.w / dim.h;
                            const fitRatio = imgCx / imgCy;
                            const relDiff = Math.abs(srcRatio - fitRatio) / srcRatio;
                            assertTest(
                                relDiff <= 0.02,
                                `B2-RATIO-${bIdx}`,
                                `${dim.name} preserves original aspect ratio on ${aspectRatio} (diff=${relDiff.toFixed(4)})`,
                            );
                        }
                    }
                }
            }
        }
    }

    // ========================================================================
    // BLOCK 3: ECMA-376 OpenXML (.pptx) Archive Integrity
    // ========================================================================
    {
        let threwEmpty = false;
        try {
            await buildPptxArchive([], '16:9', 'visual_slide_with_notes');
        } catch {
            threwEmpty = true;
        }
        assertTest(threwEmpty, 'B3-EMPTY-THROW', 'buildPptxArchive([]) rejects empty slide array');

        const slideCounts = [1, 3, 5, 10];
        const aspectRatios: PptAspectRatio[] = ['16:9', '4:3'];
        const modes: PptSlideMode[] = ['visual_slide_with_notes', 'editable_text_boxes'];

        let mIdx = 0;
        for (const count of slideCounts) {
            for (const ratio of aspectRatios) {
                for (const mode of modes) {
                    mIdx += 1;
                    const inputSlides = Array.from({ length: count }, (_, k) =>
                        makeSlide(k + 1, {
                            previewDataUrl: k % 2 === 0 ? VALID_1X1_PNG_DATA_URL : VALID_1X1_JPEG_DATA_URL,
                        }),
                    );
                    const archive = await buildPptxArchive(inputSlides, ratio, mode);
                    const zip = await JSZip.loadAsync(archive);

                    const contentTypes = (await zip.file('[Content_Types].xml')?.async('string')) || '';
                    const rootRels = (await zip.file('_rels/.rels')?.async('string')) || '';
                    const presXml = (await zip.file('ppt/presentation.xml')?.async('string')) || '';
                    const presRels = (await zip.file('ppt/_rels/presentation.xml.rels')?.async('string')) || '';
                    const themeXml = (await zip.file('ppt/theme/theme1.xml')?.async('string')) || '';
                    const masterXml = (await zip.file('ppt/slideMasters/slideMaster1.xml')?.async('string')) || '';
                    const masterRels = (await zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels')?.async('string')) || '';
                    const layoutXml = (await zip.file('ppt/slideLayouts/slideLayout1.xml')?.async('string')) || '';
                    const layoutRels = (await zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels')?.async('string')) || '';

                    assertTest(
                        contentTypes.includes('theme1.xml') &&
                            contentTypes.includes(`slide${count}.xml`) &&
                            rootRels.includes('ppt/presentation.xml'),
                        `B3-ROOT-${mIdx}`,
                        `[Content_Types].xml & _rels/.rels complete for ${count} slides`,
                    );
                    assertTest(
                        themeXml.includes('KivaroTools Theme') &&
                            themeXml.includes('<a:clrScheme') &&
                            masterXml.includes('<p:clrMap') &&
                            masterRels.includes('theme1.xml'),
                        `B3-THEME-${mIdx}`,
                        'theme1.xml and slideMaster1 relationship tree intact',
                    );
                    assertTest(
                        layoutXml.includes('type="blank"') &&
                            layoutRels.includes('slideMaster1.xml') &&
                            presRels.includes(`rIdSlide${count}`),
                        `B3-MASTER-${mIdx}`,
                        'slideLayout1 and presentation rels complete',
                    );

                    const slideIdsOk = Array.from({ length: count }, (_, k) =>
                        presXml.includes(`<p:sldId id="${256 + k}" r:id="rIdSlide${k + 1}"/>`),
                    ).every(Boolean);
                    assertTest(slideIdsOk, `B3-SLDIDS-${mIdx}`, `Sequential sldId 256..${256 + count - 1}`);

                    const lastSlideXml = (await zip.file(`ppt/slides/slide${count}.xml`)?.async('string')) || '';
                    const lastSlideRel = (await zip.file(`ppt/slides/_rels/slide${count}.xml.rels`)?.async('string')) || '';
                    const mediaFiles = Object.values(zip.files).filter((f) => !f.dir && f.name.startsWith('ppt/media/'));

                    if (mode === 'visual_slide_with_notes') {
                        assertTest(
                            mediaFiles.length === count &&
                                lastSlideXml.includes('<p:pic>') &&
                                lastSlideRel.includes('rIdImg1'),
                            `B3-VISUAL-${mIdx}`,
                            `Visual mode embeds all ${count} raster images cleanly (got ${mediaFiles.length})`,
                        );
                    } else {
                        assertTest(
                            mediaFiles.length === 0 &&
                                !lastSlideXml.includes('<p:pic>') &&
                                !lastSlideRel.includes('rIdImg1') &&
                                lastSlideXml.includes(`TitleBox${count}`) &&
                                lastSlideXml.includes(`ContentBox${count}`),
                            `B3-EDITABLE-${mIdx}`,
                            'Editable mode omits raster media and builds DrawingML TitleBox + ContentBox',
                        );
                    }
                }
            }
        }
    }

    // ========================================================================
    // BLOCK 4: XML Entity Escaping & Control Char Stripping
    // ========================================================================
    {
        const payloads = [
            'R&D Investment <2027>',
            'Quote "Double" & \'Single\' Marks',
            '<script>alert("xss")</script>',
            'A & B & C < D > E',
            'BadCtrl\x00\x01\x07\x08\x0B\x0C\x1F\x7FEnd',
            'Ratio 16:9 vs 4:3 — Revenue ↑ +38%',
            '日本語・العربية・Français & Café',
            'Math: x < y && y > z && a != b',
            'Formula: =SUM(A1:A5) & <tag attr="v">',
        ];

        for (let rep = 0; rep < 5; rep += 1) {
            for (let pIdx = 0; pIdx < payloads.length; pIdx += 1) {
                const payload = `${payloads[pIdx]} [${rep}]`;
                const s = makeSlide(1, {
                    title: payload,
                    bullets: [payload],
                });
                const bytes = await buildPptxArchive([s], '16:9', 'editable_text_boxes');
                const zip = await JSZip.loadAsync(bytes);
                const slideXml = (await zip.file('ppt/slides/slide1.xml')?.async('string')) || '';

                const stripped = payload.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
                const bareAmpersands = slideXml.match(/&(?!amp;|lt;|gt;|quot;|apos;|#x2022;)/g);

                assertTest(
                    bareAmpersands === null,
                    `B4-AMP-${rep}-${pIdx}`,
                    'Zero unescaped bare ampersands in slide XML',
                );
                assertTest(
                    !/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(slideXml),
                    `B4-CTRL-${rep}-${pIdx}`,
                    'Zero invalid XML 1.0 ASCII control bytes remain',
                );
                assertTest(
                    !slideXml.includes('<script>') &&
                        (stripped.includes('&') ? slideXml.includes('&amp;') : true) &&
                        (stripped.includes('<') ? slideXml.includes('&lt;') : true),
                    `B4-ESC-${rep}-${pIdx}`,
                    'Dangerous angle brackets / ampersands properly escaped as XML entities',
                );
            }
        }
    }

    // ========================================================================
    // BLOCK 5: generateDemoPdfBytes() & End-to-End Conversion Matrix
    // ========================================================================
    {
        const demoBytes = await generateDemoPdfBytes();
        const header = Buffer.from(demoBytes.slice(0, 5)).toString('ascii');
        const loadedDemo = await PDFDocument.load(demoBytes);
        assertTest(header === '%PDF-' && loadedDemo.getPageCount() === 3, 'B5-DEMO-PDF', 'Demo PDF is valid 3-page PDF document');

        const p0Size = loadedDemo.getPage(0).getSize();
        assertTest(p0Size.width === 960 && p0Size.height === 540, 'B5-DEMO-169', 'Demo PDF page geometry is 960x540 (16:9)');

        const configs: Array<{
            mode: PptSlideMode;
            aspectRatio: PptAspectRatio;
            dpi: 72 | 150 | 300;
            pageRange: string;
            expectedSlides: number;
        }> = [
            { mode: 'visual_slide_with_notes', aspectRatio: '16:9', dpi: 72, pageRange: 'all', expectedSlides: 3 },
            { mode: 'visual_slide_with_notes', aspectRatio: '16:9', dpi: 150, pageRange: 'all', expectedSlides: 3 },
            { mode: 'visual_slide_with_notes', aspectRatio: '16:9', dpi: 300, pageRange: 'all', expectedSlides: 3 },
            { mode: 'visual_slide_with_notes', aspectRatio: '4:3', dpi: 150, pageRange: '2-3', expectedSlides: 2 },
            { mode: 'visual_slide_with_notes', aspectRatio: '4:3', dpi: 300, pageRange: '1, 3', expectedSlides: 2 },
            { mode: 'editable_text_boxes', aspectRatio: '16:9', dpi: 300, pageRange: 'all', expectedSlides: 3 },
            { mode: 'editable_text_boxes', aspectRatio: '4:3', dpi: 150, pageRange: '2', expectedSlides: 1 },
            { mode: 'editable_text_boxes', aspectRatio: '16:9', dpi: 72, pageRange: '2-3', expectedSlides: 2 },
        ];

        let cIdx = 0;
        let width72 = 0;
        let width300 = 0;
        for (const cfg of configs) {
            cIdx += 1;
            const progressSteps: Array<[number, number]> = [];
            const res = await convertPdfToPpt(demoBytes, 'kivarotools-sample-pitch-deck.pdf', {
                ...cfg,
                onProgress: (cur, tot) => progressSteps.push([cur, tot]),
            });

            if (cfg.mode === 'visual_slide_with_notes' && cfg.dpi === 72) width72 = res.slides[0].widthPx || 0;
            if (cfg.mode === 'visual_slide_with_notes' && cfg.dpi === 300) width300 = res.slides[0].widthPx || 0;

            assertTest(
                res.fileName === 'kivarotools-sample-pitch-deck.pptx' &&
                    res.slideCount === cfg.expectedSlides &&
                    res.totalPdfPages === 3,
                `B5-CONV-META-${cIdx}`,
                `Converted metadata matches (${cfg.mode}, ${cfg.aspectRatio}, range=${cfg.pageRange})`,
            );
            assertTest(
                res.pptxBytes.byteLength > 500 &&
                    res.pptxBlob.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                `B5-CONV-BLOB-${cIdx}`,
                'Output PPTX bytes and OOXML MIME Blob valid',
            );
            assertTest(
                progressSteps.length === cfg.expectedSlides &&
                    progressSteps[0][0] === 1 &&
                    progressSteps[progressSteps.length - 1][0] === cfg.expectedSlides,
                `B5-CONV-PROG-${cIdx}`,
                `Monotonic onProgress callbacks 1..${cfg.expectedSlides}`,
            );

            if (cfg.mode === 'editable_text_boxes') {
                assertTest(
                    res.slides[0].widthPx === 960 && res.slides[0].heightPx === 540,
                    `B5-EDIT-THUMB-${cIdx}`,
                    'Editable mode caps preview render at fast 72 DPI (960x540 for 16:9)',
                );
            }

            const zip = await JSZip.loadAsync(res.pptxBytes);
            assertTest(
                Boolean(zip.file(`ppt/slides/slide${cfg.expectedSlides}.xml`) && !zip.file(`ppt/slides/slide${cfg.expectedSlides + 1}.xml`)),
                `B5-ZIP-COUNT-${cIdx}`,
                `Archive contains exact slide1..slide${cfg.expectedSlides}.xml parts`,
            );
        }

        assertTest(
            width72 === 960 && width300 === 4000,
            'B5-DPI-SCALE',
            `DPI pixel scaling accurate (72 DPI=${width72}px, 300 DPI=${width300}px)`,
        );
    }

    // ========================================================================
    // BLOCK 6: Synthetic PDFs (Title Heuristic, 12-Bullet Cap, Blank & Errors)
    // ========================================================================
    {
        const doc = await PDFDocument.create();
        const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontReg = await doc.embedFont(StandardFonts.Helvetica);

        const p1 = doc.addPage([612, 792]);
        p1.drawText('CONFIDENTIAL MEMORANDUM', { x: 50, y: 740, size: 9, font: fontReg, color: rgb(0.4, 0.4, 0.4) });
        p1.drawText('Annual Operating Plan 2027', { x: 50, y: 690, size: 28, font: fontBold, color: rgb(0, 0, 0) });
        for (let b = 1; b <= 16; b += 1) {
            p1.drawText(`• Metric bullet line ${b}`, { x: 60, y: 620 - b * 24, size: 12, font: fontReg, color: rgb(0.1, 0.1, 0.1) });
        }

        doc.addPage([595.28, 841.89]);

        const p3 = doc.addPage([960, 540]);
        p3.drawText('Appendix Cover Slide', { x: 80, y: 440, size: 30, font: fontBold, color: rgb(0, 0, 0) });

        const p4 = doc.addPage([960, 540]);
        p4.drawText('AT&T <Q4> Financial "Summary"', { x: 60, y: 450, size: 24, font: fontBold, color: rgb(0, 0, 0) });
        p4.drawText('- Margin > 40% & Debt < 1.2x', { x: 60, y: 380, size: 14, font: fontReg, color: rgb(0, 0, 0) });

        const customPdfBytes = await doc.save();

        const editableRes = await convertPdfToPpt(customPdfBytes, 'custom-report.pdf', {
            mode: 'editable_text_boxes',
            aspectRatio: '16:9',
        });

        assertTest(
            editableRes.slides[0].title.includes('Annual Operating Plan 2027'),
            'B6-TITLE-LARGEST',
            `Picks largest font-size heading over tiny eyebrow text (got "${editableRes.slides[0].title}")`,
        );
        assertTest(
            editableRes.slides[0].bullets.length <= 12 && editableRes.slides[0].bullets.length >= 10,
            'B6-BULLET-CAP',
            `Enforces <= 12 editable bullets per slide (got ${editableRes.slides[0].bullets.length})`,
        );
        assertTest(
            !editableRes.slides[0].bullets[0].startsWith('•'),
            'B6-STRIP-PREFIX',
            'Strips leading bullet glyph from extracted lines',
        );
        assertTest(
            editableRes.slides[1].title === 'Slide 2 (Page 2)' && editableRes.slides[1].bullets.length === 0,
            'B6-BLANK-SLIDE',
            'Blank page receives clean fallback slide title and empty bullet list',
        );

        const zipEdit = await JSZip.loadAsync(editableRes.pptxBytes);
        const s2Xml = (await zipEdit.file('ppt/slides/slide2.xml')?.async('string')) || '';
        const s3Xml = (await zipEdit.file('ppt/slides/slide3.xml')?.async('string')) || '';
        const s4Xml = (await zipEdit.file('ppt/slides/slide4.xml')?.async('string')) || '';

        assertTest(
            s2Xml.includes('No selectable body text detected on this PDF page.') &&
                s3Xml.includes('No selectable body text detected on this PDF page.'),
            'B6-EMPTY-BODY-MSG',
            'Slide without distinct body lines shows descriptive placeholder message',
        );
        assertTest(
            s4Xml.includes('AT&amp;T &lt;Q4&gt;') && s4Xml.includes('&gt; 40% &amp; Debt &lt; 1.2x'),
            'B6-PDF-XML-ESC',
            'Special XML chars from PDF text safely escaped inside PPTX slide XML',
        );

        const visualCustom = await convertPdfToPpt(customPdfBytes, 'custom-report.pdf', {
            mode: 'visual_slide_with_notes',
            aspectRatio: '16:9',
            dpi: 150,
            pageRange: '2',
        });
        const vZip = await JSZip.loadAsync(visualCustom.pptxBytes);
        const vSlide1 = (await vZip.file('ppt/slides/slide1.xml')?.async('string')) || '';
        const vOff = vSlide1.match(/<a:off x="(\d+)" y="(\d+)"\/>/);
        assertTest(
            Boolean(vOff && Number(vOff[1]) > 0 && Number(vOff[2]) === 0),
            'B6-PORTRAIT-CENTER',
            `Portrait A4 page centered horizontally on 16:9 canvas (x=${vOff?.[1]})`,
        );

        let errEmpty = false;
        try {
            await convertPdfToPpt(new Uint8Array(0));
        } catch (e) {
            errEmpty = (e as Error).message.includes('empty');
        }
        assertTest(errEmpty, 'B6-ERR-EMPTY', 'Empty Uint8Array throws descriptive error');

        let errRange = false;
        try {
            await convertPdfToPpt(customPdfBytes, 'x.pdf', { pageRange: '99-105' });
        } catch (e) {
            errRange = (e as Error).message.includes('outside');
        }
        assertTest(errRange, 'B6-ERR-RANGE', 'Out-of-bounds page range throws explicit error');

        let errCorrupt = false;
        try {
            await convertPdfToPpt(new Uint8Array([1, 2, 3, 4, 5]));
        } catch {
            errCorrupt = true;
        }
        assertTest(errCorrupt, 'B6-ERR-CORRUPT', 'Corrupt byte buffer rejects cleanly');
    }

    // ========================================================================
    // BLOCK 7: Interactive Storyboard Curation Re-Packaging
    // ========================================================================
    {
        const deck = Array.from({ length: 6 }, (_, i) => makeSlide(i + 1));
        for (let excludeMask = 1; excludeMask <= 20; excludeMask += 1) {
            const kept = deck.filter((_, idx) => ((excludeMask + idx) % 3) !== 0);
            const curated = kept.map((sl, newIdx) => ({ ...sl, slideNumber: newIdx + 1 }));
            const mode: PptSlideMode = excludeMask % 2 === 0 ? 'visual_slide_with_notes' : 'editable_text_boxes';
            const bytes = await buildPptxArchive(curated, excludeMask % 3 === 0 ? '4:3' : '16:9', mode);
            const zip = await JSZip.loadAsync(bytes);
            const presXml = (await zip.file('ppt/presentation.xml')?.async('string')) || '';
            const count = curated.length;

            assertTest(
                Boolean(zip.file(`ppt/slides/slide${count}.xml`) && !zip.file(`ppt/slides/slide${count + 1}.xml`)),
                `B7-CURATE-COUNT-${excludeMask}`,
                `Curated archive matches exact kept slide count (${count})`,
            );
            assertTest(
                presXml.includes(`<p:sldId id="${256 + count - 1}" r:id="rIdSlide${count}"/>`),
                `B7-CURATE-IDS-${excludeMask}`,
                'Curated presentation.xml re-indexes slide IDs contiguously',
            );
            assertTest(
                bytes.byteLength > 400,
                `B7-CURATE-BYTES-${excludeMask}`,
                'Curated archive non-empty valid ZIP bytes',
            );
        }
    }

    // ========================================================================
    // BLOCK 8: High-Volume Multi-Page Fuzzing & Throughput Benchmark (90 decks)
    // ========================================================================
    {
        for (let i = 0; i < 90; i += 1) {
            const slideCount = (i % 7) + 1;
            const ratio: PptAspectRatio = i % 2 === 0 ? '16:9' : '4:3';
            const mode: PptSlideMode = i % 3 === 0 ? 'editable_text_boxes' : 'visual_slide_with_notes';
            const slides = Array.from({ length: slideCount }, (_, s) =>
                makeSlide(s + 1, {
                    title: `Fuzz ${i}-${s} & <test>`,
                    bullets: Array.from({ length: (s + i) % 14 }, (__, b) => `Point ${b} <tag>`),
                    widthPx: 400 + ((i * 137) % 2000),
                    heightPx: 400 + ((s * 211) % 1500),
                }),
            );
            const out = await buildPptxArchive(slides, ratio, mode);
            const zip = await JSZip.loadAsync(out);
            const contentTypes = (await zip.file('[Content_Types].xml')?.async('string')) || '';
            assertTest(
                out[0] === 0x50 && out[1] === 0x4b && contentTypes.includes(`slide${slideCount}.xml`),
                `B8-FUZZ-ZIP-${i}`,
                `Fuzz deck #${i} (${slideCount} slides, ${ratio}, ${mode}) valid PKZIP`,
            );
            assertTest(
                Boolean(zip.file('ppt/theme/theme1.xml')),
                `B8-FUZZ-THEME-${i}`,
                `Fuzz deck #${i} bundles Office theme1.xml`,
            );
        }

        const t0 = Date.now();
        let bytesAcc = 0;
        for (let k = 0; k < 60; k += 1) {
            const b = await buildPptxArchive(
                [makeSlide(1), makeSlide(2), makeSlide(3)],
                k % 2 === 0 ? '16:9' : '4:3',
                k % 2 === 0 ? 'visual_slide_with_notes' : 'editable_text_boxes',
            );
            bytesAcc += b.byteLength;
        }
        const elapsed = Date.now() - t0;
        assertTest(
            bytesAcc > 0 && elapsed < 4000,
            'B8-PERF-60',
            `Built 60 3-slide PPTX archives in ${elapsed}ms (<4000ms)`,
        );
    }

    // ========================================================================
    // BLOCK 9: Upgraded config/toolsData.ts Registry Metadata & Keywords
    // ========================================================================
    {
        const tool = tools.find((t) => t.id === 'pdf-to-ppt');
        assertTest(Boolean(tool), 'B9-EXISTS', 'pdf-to-ppt registered in config/toolsData.ts');
        assertTest(tool?.categoryId === 'document' && tool?.status === 'published', 'B9-CAT', 'Published under document category');
        assertTest(
            tool?.seoTitle === 'PDF to PPTX Converter (No Upload) | KivaroTools',
            'B9-SEOTITLE',
            `Upgraded seoTitle="${tool?.seoTitle}"`,
        );
        assertTest(
            Boolean(tool?.seoDescription?.includes('Convert PDF to PPTX online without uploading files')),
            'B9-SEODESC',
            'Upgraded seoDescription present',
        );

        const expectedKws = [
            'pdf to pptx',
            'convert pdf to ppt without uploading',
            'pdf to ppt specific pages',
            'pdf to ppt 16:9 widescreen',
            'pdf to pptx 300 dpi',
            'pdf to pptx converter 250mb limit',
            'free pdf to ppt converter without watermark',
        ];
        for (const kw of expectedKws) {
            assertTest(Boolean(tool?.keywords?.includes(kw)), `B9-KW-${kw}`, `Upgraded keyword present: "${kw}"`);
        }

        const featJoined = (tool?.featureList || []).join(' | ');
        assertTest(
            (tool?.featureList?.length || 0) === 4 &&
                featJoined.includes('Client-side ECMA-376 OpenXML') &&
                featJoined.includes('2 conversion modes') &&
                featJoined.includes('16:9 Widescreen') &&
                featJoined.includes('Demo PDF loader'),
            'B9-FEATURES',
            '4 upgraded featureList items describe 2-mode + Demo PDF workflow',
        );
        assertTest(
            Boolean(tool?.relatedToolSlugs?.every((s) => tools.some((t) => t.slug === s))),
            'B9-REL',
            'All relatedToolSlugs resolve to valid tools',
        );
    }

    // ========================================================================
    // BLOCK 10: PdfToPptSeo (12 FAQs/Schemas/SSR) & PdfToPpt UI React SSR
    // ========================================================================
    {
        assertTest(PDF_TO_PPT_FAQS.length === 12, 'B10-FAQ-COUNT', `PDF_TO_PPT_FAQS exports 12 FAQs (got ${PDF_TO_PPT_FAQS.length})`);
        assertTest(
            PDF_TO_PPT_FAQS.some((f) => f.answer.includes('250 MB') && f.answer.includes('50 MB')),
            'B10-FAQ-250MB',
            'FAQ highlights 250 MB local browser limit vs 50 MB cloud limits',
        );
        assertTest(
            PDF_TO_PPT_FAQS.some((f) => f.answer.includes('theme1.xml')),
            'B10-FAQ-REPAIR',
            'FAQ explains theme1.xml and XML escaping preventing file-needs-repair errors',
        );
        assertTest(
            PDF_TO_PPT_FAQS.some((f) => f.question.includes('scanned PDFs') && f.answer.includes('does not run cloud OCR')),
            'B10-FAQ-OCR',
            'FAQ honestly discloses no OCR limitation on scanned PDFs',
        );

        const seoHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(PdfToPptSeo));
        assertTest(seoHtml.length > 15_000, 'B10-SEO-LEN', `PdfToPptSeo SSR rendered ${seoHtml.length} chars`);
        assertTest(
            seoHtml.includes('"@type":"FAQPage"') &&
                seoHtml.includes('"@type":"HowTo"') &&
                seoHtml.includes('12,192,000') &&
                seoHtml.includes('theme1.xml') &&
                seoHtml.includes('/document/pdf-to-jpg') &&
                seoHtml.includes('/document/pdf-to-word'),
            'B10-SEO-CONTENT',
            'PdfToPptSeo SSR includes FAQPage, HowTo, EMU dimensions & related tool links',
        );

        const uiHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(PdfToPpt));
        assertTest(uiHtml.length > 5_000, 'B10-UI-LEN', `PdfToPpt SSR rendered ${uiHtml.length} chars`);
        assertTest(
            uiHtml.includes('Client-Side PDF to PPTX Builder') &&
                uiHtml.includes('Load 3-Page Demo PDF') &&
                uiHtml.includes('High-DPI Visual Slides') &&
                uiHtml.includes('Editable Native PowerPoint Text Boxes') &&
                uiHtml.includes('Widescreen 16:9') &&
                uiHtml.includes('Standard 4:3') &&
                uiHtml.includes('300 DPI') &&
                uiHtml.includes('Convert PDF to PPTX'),
            'B10-UI-CONTROLS',
            'PdfToPpt UI renders Demo loader, 2 modes, 16:9/4:3 ratios, DPI selector & Convert button',
        );

        const uiSource = fs.readFileSync(path.resolve(process.cwd(), 'components/tools/PdfToPpt.tsx'), 'utf8');
        assertTest(
            uiSource.includes('MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024') &&
                uiSource.includes('handleLoadDemoPdf') &&
                uiSource.includes('validatePageRangeInput') &&
                uiSource.includes('toggleSlideIncluded'),
            'B10-SRC-WIRING',
            'PdfToPpt source wires 250 MB limit, Demo PDF, page range validation & Storyboard toggling',
        );
    }

    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('\n======================================================================');
    console.log(`🏁 PDF-to-PPT Test Suite Finished: ${passedTests} / ${totalTests} Passed`);
    if (failedTests > 0) {
        console.error(`❌ FAILED TESTS: ${failedTests}`);
        failures.slice(0, 20).forEach((f) => console.error(f));
        process.exit(1);
    } else {
        console.log(`🎉 100% OF ALL ${totalTests} TESTS PASSED WITH ZERO ERRORS!`);
        console.log('✅ pdfToPptEngine, PdfToPpt, PdfToPptSeo & toolsData verified.');
    }
}

run().catch((err) => {
    console.error('Fatal suite error:', err);
    process.exit(1);
});
