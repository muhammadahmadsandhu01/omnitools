import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  extractPdfPages,
  renderPdfPageToDataUrl,
  parsePdfPageRangeString,
  type PdfPageExtraction,
} from './pdfClientEngine';

export type PptAspectRatio = '16:9' | '4:3';
export type PptSlideMode = 'visual_slide_with_notes' | 'editable_text_boxes';

export interface ReconstructedSlideItem {
  slideNumber: number;
  pageNumber: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
  previewDataUrl: string;
  widthPx?: number;
  heightPx?: number;
}

export interface PdfToPptResult {
  fileName: string;
  slideCount: number;
  aspectRatio: PptAspectRatio;
  mode?: PptSlideMode;
  dpi?: 72 | 150 | 300;
  totalPdfPages?: number;
  slides: ReconstructedSlideItem[];
  pptxBytes: Uint8Array;
  pptxBlob: Blob;
}

export interface PageRangeValidationResult {
  valid: boolean;
  error?: string;
}

export const SLIDE_DIMENSIONS_EMU: Record<PptAspectRatio, { cx: number; cy: number }> = {
  '16:9': { cx: 12192000, cy: 6858000 },
  '4:3': { cx: 9144000, cy: 6858000 },
};

const MAX_EDITABLE_BULLETS = 12;

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  if (!base64) return new Uint8Array(0);
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

/**
 * Validates a user-entered page range string (e.g. "1-10", "2-5, 8", "all", or empty).
 * Optionally verifies that at least one requested page falls within totalPages.
 */
export function validatePageRangeInput(
  rangeStr: string,
  totalPages?: number
): PageRangeValidationResult {
  const trimmed = (rangeStr || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'all') {
    return { valid: true };
  }

  const tokens = trimmed.split(/[,;]+/).map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) {
    return { valid: false, error: 'Enter a valid page range such as "1-5" or "2-8, 12".' };
  }

  let matchedAnyInBounds = false;

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const num = parseInt(token, 10);
      if (num < 1) {
        return { valid: false, error: 'Page numbers must be 1 or greater.' };
      }
      if (!totalPages || num <= totalPages) {
        matchedAnyInBounds = true;
      }
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [sRaw, eRaw] = token.split('-').map((x) => parseInt(x.trim(), 10));
      if (sRaw < 1 || eRaw < 1) {
        return { valid: false, error: 'Page range bounds must be 1 or greater.' };
      }
      const low = Math.min(sRaw, eRaw);
      const high = Math.max(sRaw, eRaw);
      if (!totalPages || low <= totalPages) {
        if (!totalPages || high >= 1) {
          matchedAnyInBounds = true;
        }
      }
    } else {
      return {
        valid: false,
        error: `Invalid page range token "${token}". Use formats like "1-10" or "2-6, 9".`,
      };
    }
  }

  if (totalPages && !matchedAnyInBounds) {
    return {
      valid: false,
      error: `Requested page range "${trimmed}" is outside this PDF's ${totalPages} page${totalPages === 1 ? '' : 's'}.`,
    };
  }

  return { valid: true };
}

/**
 * Computes aspect-ratio-preserving centered EMU bounds inside the target slide canvas
 * so portrait or differently proportioned PDF pages never stretch or distort.
 */
function computeFittedImageBounds(
  slideCx: number,
  slideCy: number,
  widthPx?: number,
  heightPx?: number
): { x: number; y: number; cx: number; cy: number } {
  if (!widthPx || !heightPx || widthPx <= 0 || heightPx <= 0) {
    return { x: 0, y: 0, cx: slideCx, cy: slideCy };
  }

  const imgRatio = widthPx / heightPx;
  const slideRatio = slideCx / slideCy;

  // If aspect ratios match within 1.5%, fill the canvas cleanly
  if (Math.abs(imgRatio - slideRatio) / slideRatio <= 0.015) {
    return { x: 0, y: 0, cx: slideCx, cy: slideCy };
  }

  if (imgRatio > slideRatio) {
    // Image is wider than slide -> fit to width, center vertically
    const fitCx = slideCx;
    const fitCy = Math.max(1, Math.round(slideCx / imgRatio));
    const offsetY = Math.max(0, Math.round((slideCy - fitCy) / 2));
    return { x: 0, y: offsetY, cx: fitCx, cy: fitCy };
  }

  // Image is taller than slide (e.g., portrait A4 on 16:9) -> fit to height, center horizontally
  const fitCy = slideCy;
  const fitCx = Math.max(1, Math.round(slideCy * imgRatio));
  const offsetX = Math.max(0, Math.round((slideCx - fitCx) / 2));
  return { x: offsetX, y: 0, cx: fitCx, cy: fitCy };
}

/**
 * Selects the slide title (largest font-size line in the top 35% of the page,
 * falling back to the first non-empty line) and groups remaining lines into up to 12 bullets.
 */
function extractTitleAndBullets(
  page: PdfPageExtraction,
  slideNumber: number
): { title: string; bullets: string[] } {
  const nonEmptyLines = page.lines
    .map((l) => ({
      text: l.text.trim(),
      y: l.y,
      fontSize: l.fontSize || 12,
    }))
    .filter((l) => l.text.length > 0);

  if (nonEmptyLines.length === 0) {
    return {
      title: `Slide ${slideNumber} (Page ${page.pageNumber})`,
      bullets: [],
    };
  }

  // PDF coordinate origin is bottom-left; top 35% means y >= height * 0.65
  const topThreshold = page.height > 0 ? page.height * 0.65 : 0;
  let titleIndex = 0;
  let bestScore = -1;

  for (let i = 0; i < nonEmptyLines.length; i++) {
    const line = nonEmptyLines[i];
    if (line.y >= topThreshold && line.text.length >= 2) {
      // Favor largest font size; break ties by higher Y position (earlier in array)
      if (line.fontSize > bestScore) {
        bestScore = line.fontSize;
        titleIndex = i;
      }
    }
  }

  const title = nonEmptyLines[titleIndex].text;
  const bullets = nonEmptyLines
    .filter((_, idx) => idx !== titleIndex)
    .map((l) => l.text.replace(/^[•▪▸\-–—*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, MAX_EDITABLE_BULLETS);

  return { title, bullets };
}

/**
 * Minimal ECMA-376 Office Theme (ppt/theme/theme1.xml) required by Microsoft PowerPoint
 * desktop to avoid "file needs repair" prompts when inheriting clrMap on slideMaster1.xml.
 */
const DEFAULT_THEME_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KivaroTools Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
      <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="0F172A"/></a:dk2>
      <a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="EA580C"/></a:accent1>
      <a:accent2><a:srgbClr val="2563EB"/></a:accent2>
      <a:accent3><a:srgbClr val="059669"/></a:accent3>
      <a:accent4><a:srgbClr val="7C3AED"/></a:accent4>
      <a:accent5><a:srgbClr val="D97706"/></a:accent5>
      <a:accent6><a:srgbClr val="475569"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink>
      <a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont>
        <a:latin typeface="Calibri"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Calibri"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="28575"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

/**
 * Builds a valid ECMA-376 OpenXML PowerPoint (.pptx) archive from slide items using JSZip.
 */
export async function buildPptxArchive(
  slides: ReconstructedSlideItem[],
  aspectRatio: PptAspectRatio = '16:9',
  mode: PptSlideMode = 'visual_slide_with_notes'
): Promise<Uint8Array> {
  if (!slides || slides.length === 0) {
    throw new Error('At least one slide is required to build a PowerPoint (.pptx) presentation.');
  }

  const zip = new JSZip();

  // EMUs (English Metric Units): 1 inch = 914,400 EMUs
  // 16:9 Widescreen = 13.333 in x 7.5 in = 12,192,000 x 6,858,000 EMUs
  // 4:3 Standard = 10 in x 7.5 in = 9,144,000 x 6,858,000 EMUs
  const { cx, cy } = SLIDE_DIMENSIONS_EMU[aspectRatio] || SLIDE_DIMENSIONS_EMU['16:9'];

  const slideOverrides = slides
    .map(
      (_, i) =>
        `  <Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('\n');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
${slideOverrides}
</Types>`
  );

  zip.folder('_rels')?.file(
    '.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const ppt = zip.folder('ppt');

  const presRels = slides
    .map(
      (_, i) =>
        `  <Relationship Id="rIdSlide${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join('\n');

  ppt?.folder('_rels')?.file(
    'presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
${presRels}
</Relationships>`
  );

  const sldIdLst = slides
    .map((_, i) => `    <p:sldId id="${256 + i}" r:id="rIdSlide${i + 1}"/>`)
    .join('\n');

  ppt?.file(
    'presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rIdMaster1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="${cx}" cy="${cy}" type="${aspectRatio === '16:9' ? 'screen16x9' : 'screen4x3'}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  ppt?.folder('theme')?.file('theme1.xml', DEFAULT_THEME_XML);

  ppt?.folder('slideMasters')?.folder('_rels')?.file(
    'slideMaster1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdLayout1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rIdTheme1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  );

  ppt?.folder('slideMasters')?.file(
    'slideMaster1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rIdLayout1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );

  ppt?.folder('slideLayouts')?.folder('_rels')?.file(
    'slideLayout1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  ppt?.folder('slideLayouts')?.file(
    'slideLayout1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  );

  const slidesFolder = ppt?.folder('slides');
  const slidesRelsFolder = slidesFolder?.folder('_rels');
  const mediaFolder = mode === 'visual_slide_with_notes' ? ppt?.folder('media') : null;

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const slideIdx = i + 1;
    const previewUrl = s.previewDataUrl || '';
    const isVisualMode = mode === 'visual_slide_with_notes';

    let hasEmbeddedImage = false;
    let imgFileName = '';

    // Only embed raster images and image relationships in visual_slide_with_notes mode
    if (isVisualMode && previewUrl) {
      const imgBytes = dataUrlToUint8Array(previewUrl);
      if (imgBytes.byteLength > 0) {
        const isPng = previewUrl.startsWith('data:image/png');
        const imgExt = isPng ? 'png' : 'jpeg';
        imgFileName = `slide_img_${slideIdx}.${imgExt}`;
        mediaFolder?.file(imgFileName, imgBytes);
        hasEmbeddedImage = true;
      }
    }

    const imageRelXml = hasEmbeddedImage
      ? `\n  <Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${imgFileName}"/>`
      : '';

    slidesRelsFolder?.file(
      `slide${slideIdx}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdLayout1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>${imageRelXml}
</Relationships>`
    );

    let slideBodyXml = '';

    if (isVisualMode && hasEmbeddedImage) {
      const bounds = computeFittedImageBounds(cx, cy, s.widthPx, s.heightPx);
      slideBodyXml = `<p:pic>
            <p:nvPicPr>
              <p:cNvPr id="2" name="SlideImage${slideIdx}"/>
              <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
              <p:nvPr/>
            </p:nvPicPr>
            <p:blipFill>
              <a:blip r:embed="rIdImg1"/>
              <a:stretch><a:fillRect/></a:stretch>
            </p:blipFill>
            <p:spPr>
              <a:xfrm><a:off x="${bounds.x}" y="${bounds.y}"/><a:ext cx="${bounds.cx}" cy="${bounds.cy}"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            </p:spPr>
          </p:pic>`;
    } else {
      const bulletLines =
        s.bullets.length > 0
          ? s.bullets.slice(0, MAX_EDITABLE_BULLETS)
          : s.speakerNotes.trim() && s.speakerNotes.trim() !== s.title.trim()
            ? [s.speakerNotes.trim()]
            : [];

      const bulletParagraphs =
        bulletLines.length > 0
          ? bulletLines
            .map(
              (bText) =>
                `<a:p><a:pPr marL="285750" indent="-285750"><a:spcAft><a:spcPts val="800"/></a:spcAft><a:buChar char="&#x2022;"/></a:pPr><a:r><a:rPr lang="en-US" sz="1800" dirty="0"><a:solidFill><a:srgbClr val="334155"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${escapeXml(
                  bText
                )}</a:t></a:r></a:p>`
            )
            .join('')
          : `<a:p><a:r><a:rPr lang="en-US" sz="1600" i="1" dirty="0"><a:solidFill><a:srgbClr val="64748B"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>No selectable body text detected on this PDF page.</a:t></a:r></a:p>`;

      slideBodyXml = `<p:sp>
            <p:nvSpPr>
              <p:cNvPr id="3" name="TitleBox${slideIdx}"/>
              <p:cNvSpPr txBox="1"/>
              <p:nvPr/>
            </p:nvSpPr>
            <p:spPr>
              <a:xfrm><a:off x="609600" y="457200"/><a:ext cx="${cx - 1219200}" cy="1066800"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            </p:spPr>
            <p:txBody>
              <a:bodyPr wrap="square"/>
              <a:lstStyle/>
              <a:p><a:r><a:rPr lang="en-US" sz="2800" b="1" dirty="0"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${escapeXml(
        s.title
      )}</a:t></a:r></a:p>
            </p:txBody>
          </p:sp>
          <p:sp>
            <p:nvSpPr>
              <p:cNvPr id="4" name="ContentBox${slideIdx}"/>
              <p:cNvSpPr txBox="1"/>
              <p:nvPr/>
            </p:nvSpPr>
            <p:spPr>
              <a:xfrm><a:off x="609600" y="1676400"/><a:ext cx="${cx - 1219200}" cy="${cy - 2133600}"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            </p:spPr>
            <p:txBody>
              <a:bodyPr wrap="square"/>
              <a:lstStyle/>
              ${bulletParagraphs}
            </p:txBody>
          </p:sp>`;
    }

    slidesFolder?.file(
      `slide${slideIdx}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      ${slideBodyXml}
    </p:spTree>
  </p:cSld>
</p:sld>`
    );
  }

  return await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/**
 * Generates a lightweight 3-page vector PDF presentation in-browser via pdf-lib
 * so users and QA testers can verify both conversion modes, page ranges, and aspect ratios.
 */
export async function generateDemoPdfBytes(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Standard 16:9 presentation page size in points (960 x 540 pt = 13.33 x 7.5 in)
  const pageWidth = 960;
  const pageHeight = 540;

  const demoSlides: Array<{ title: string; subtitle?: string; bullets: string[] }> = [
    {
      title: 'Q4 Product Strategy & Revenue Review',
      subtitle: 'Sample 16:9 Presentation PDF — KivaroTools Demo Deck',
      bullets: [
        'Executive summary covering Q4 growth, retention, and 2027 roadmap priorities',
        'Prepared for board review — confidential figures stay locally in your browser',
        'Try Page Range "2-3" to skip this cover slide during .pptx export',
      ],
    },
    {
      title: 'Key Quarterly Performance Highlights',
      bullets: [
        'Annual Recurring Revenue (ARR) grew 38% year-over-year to $4.2M',
        'Net Dollar Retention (NDR) reached 118% across enterprise cohorts',
        'Self-serve onboarding reduced average time-to-value from 14 days to 3 days',
        'Gross margin improved by 420 bps following infrastructure optimization',
      ],
    },
    {
      title: '2027 Product & Engineering Roadmap',
      bullets: [
        'Q1: Launch automated workspace templates and single sign-on (SAML 2.0)',
        'Q2: Expand real-time analytics dashboards with CSV and PPTX exports',
        'Q3: Regional EU data residency and SOC 2 Type II compliance milestone',
        'Q4: Partner ecosystem API and workflow automation connectors',
      ],
    },
  ];

  for (let i = 0; i < demoSlides.length; i++) {
    const slide = demoSlides[i];
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Subtle top accent bar
    page.drawRectangle({
      x: 0,
      y: pageHeight - 14,
      width: pageWidth,
      height: 14,
      color: rgb(0.92, 0.35, 0.05),
    });

    // Slide title
    page.drawText(slide.title, {
      x: 64,
      y: pageHeight - 96,
      size: 28,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    let cursorY = pageHeight - 145;

    if (slide.subtitle) {
      page.drawText(slide.subtitle, {
        x: 64,
        y: cursorY,
        size: 16,
        font: fontRegular,
        color: rgb(0.39, 0.45, 0.55),
      });
      cursorY -= 44;
    }

    for (const bullet of slide.bullets) {
      page.drawText(`- ${bullet}`, {
        x: 72,
        y: cursorY,
        size: 16,
        font: fontRegular,
        color: rgb(0.2, 0.25, 0.33),
      });
      cursorY -= 38;
    }

    // Slide footer
    page.drawText(`KivaroTools Sample Deck  |  Slide ${i + 1} of ${demoSlides.length}`, {
      x: 64,
      y: 32,
      size: 11,
      font: fontRegular,
      color: rgb(0.58, 0.64, 0.72),
    });
  }

  return await pdfDoc.save();
}

/**
 * Converts a PDF byte buffer into a PowerPoint (.pptx) presentation deck.
 */
export async function convertPdfToPpt(
  pdfBytes: Uint8Array,
  originalFileName = 'presentation.pdf',
  options: {
    aspectRatio?: PptAspectRatio;
    mode?: PptSlideMode;
    dpi?: 72 | 150 | 300;
    pageRange?: string;
    onProgress?: (current: number, total: number) => void;
  } = {}
): Promise<PdfToPptResult> {
  if (!pdfBytes || pdfBytes.byteLength === 0) {
    throw new Error('The uploaded PDF file is empty.');
  }

  const aspectRatio = options.aspectRatio || '16:9';
  const mode = options.mode || 'visual_slide_with_notes';
  const dpi = options.dpi || 150;
  const rawRange = (options.pageRange || 'all').trim();

  const allPages = await extractPdfPages(pdfBytes);
  if (allPages.length === 0) {
    throw new Error(
      'No readable pages were found in this PDF. Ensure the file is a valid, unencrypted PDF document.'
    );
  }

  const rangeCheck = validatePageRangeInput(rawRange, allPages.length);
  if (!rangeCheck.valid) {
    throw new Error(rangeCheck.error || 'Invalid page range.');
  }

  const selectedNums = parsePdfPageRangeString(rawRange, allPages.length);
  const selectedSet = new Set(selectedNums);
  const filteredPages = allPages.filter((p) => selectedSet.has(p.pageNumber));

  if (filteredPages.length === 0) {
    throw new Error(
      `No pages matched the range "${rawRange}" in this ${allPages.length}-page PDF.`
    );
  }

  const slides: ReconstructedSlideItem[] = [];
  // In editable mode, render lightweight 72 DPI storyboard thumbnails for fast UI preview
  const renderDpi = mode === 'editable_text_boxes' ? 72 : dpi;

  for (let i = 0; i < filteredPages.length; i++) {
    const p = filteredPages[i];
    options.onProgress?.(i + 1, filteredPages.length);

    const rendered = await renderPdfPageToDataUrl(pdfBytes, p.pageNumber, {
      dpi: renderDpi,
      format: 'image/jpeg',
      quality: mode === 'editable_text_boxes' ? 0.78 : 0.9,
    });

    const { title, bullets } = extractTitleAndBullets(p, i + 1);

    slides.push({
      slideNumber: i + 1,
      pageNumber: p.pageNumber,
      title,
      bullets,
      speakerNotes: p.rawText,
      previewDataUrl: rendered.dataUrl,
      widthPx: rendered.widthPx,
      heightPx: rendered.heightPx,
    });
  }

  const pptxBytes = await buildPptxArchive(slides, aspectRatio, mode);
  const pptxBlob = new Blob([pptxBytes as unknown as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  const baseName = originalFileName.replace(/\.pdf$/i, '') || 'presentation';

  return {
    fileName: `${baseName}.pptx`,
    slideCount: slides.length,
    aspectRatio,
    mode,
    dpi,
    totalPdfPages: allPages.length,
    slides,
    pptxBytes,
    pptxBlob,
  };
}