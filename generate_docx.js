// generate_docx.js — Pure Node.js, zero dependencies
// Writes an executive-styled .docx (Office Open XML / ZIP) with standardized typography

import { writeFileSync, mkdirSync, readFileSync, existsSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRATCH = 'C:/Users/Shiva/.gemini/antigravity/brain/c19939c9-baca-43e5-b45c-c91822bf356a/scratch';
const OUT = join(SCRATCH, 'DhvaniVyapar_Pitch_Deck.docx');

// ============================================================
// MINIMAL CRC32 IMPLEMENTATION
// ============================================================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (const b of buf) crc = CRC_TABLE[(crc ^ b) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// ============================================================
// ZIP BUILDER
// ============================================================
class ZipWriter {
  constructor() {
    this.files = [];
    this.chunks = [];
    this.offset = 0;
  }

  addFile(name, data) {
    const nameBytes = Buffer.from(name, 'utf8');
    const dataBytes = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const compressed = zlib.deflateRawSync(dataBytes, { level: 6 });
    const crc = crc32(dataBytes);
    const useCompressed = compressed.length < dataBytes.length;
    const payload = useCompressed ? compressed : dataBytes;
    const method = useCompressed ? 8 : 0;

    const lh = Buffer.alloc(30 + nameBytes.length);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(dataBytes.length, 22);
    lh.writeUInt16LE(nameBytes.length, 26);
    lh.writeUInt16LE(0, 28);
    nameBytes.copy(lh, 30);

    this.files.push({ name, nameBytes, crc, compressed: payload, uncompressed: dataBytes.length, method, offset: this.offset });
    this.chunks.push(lh, payload);
    this.offset += lh.length + payload.length;
  }

  build() {
    const cdEntries = [];
    for (const f of this.files) {
      const cd = Buffer.alloc(46 + f.nameBytes.length);
      cd.writeUInt32LE(0x02014b50, 0);
      cd.writeUInt16LE(20, 4);
      cd.writeUInt16LE(20, 6);
      cd.writeUInt16LE(0, 8);
      cd.writeUInt16LE(f.method, 10);
      cd.writeUInt16LE(0, 12);
      cd.writeUInt16LE(0, 14);
      cd.writeUInt32LE(f.crc, 16);
      cd.writeUInt32LE(f.compressed.length, 20);
      cd.writeUInt32LE(f.uncompressed, 24);
      cd.writeUInt16LE(f.nameBytes.length, 28);
      cd.writeUInt16LE(0, 30);
      cd.writeUInt16LE(0, 32);
      cd.writeUInt16LE(0, 34);
      cd.writeUInt16LE(0, 36);
      cd.writeUInt32LE(0, 38);
      cd.writeUInt32LE(f.offset, 42);
      f.nameBytes.copy(cd, 46);
      cdEntries.push(cd);
    }

    const cdBuf = Buffer.concat(cdEntries);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(this.files.length, 8);
    eocd.writeUInt16LE(this.files.length, 10);
    eocd.writeUInt32LE(cdBuf.length, 12);
    eocd.writeUInt32LE(this.offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...this.chunks, cdBuf, eocd]);
  }
}

// ============================================================
// TYPOGRAPHY CONFIGURATION (Word half-points: 22 = 11pt, 26 = 13pt, 32 = 16pt)
// ============================================================
const esc = s => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const rPr = ({ bold, color, sz = 22, italic, font = 'Calibri' } = {}) => {
  let x = '<w:rPr>';
  if (font) x += `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>`;
  if (bold) x += '<w:b/><w:bCs/>';
  if (italic) x += '<w:i/><w:iCs/>';
  if (color) x += `<w:color w:val="${color}"/>`;
  if (sz) x += `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`;
  x += '</w:rPr>';
  return x;
};

// Default run: 11pt Calibri (sz: 22)
const r = (text, { bold = false, color = '1E293B', sz = 22, italic = false, font = 'Calibri' } = {}) =>
  `<w:r>${rPr({ bold, color, sz, italic, font })}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;

// Section Heading H1: 16pt (sz: 32), Bold, Emerald Green with clean underline accent
const h1 = (text) => `<w:p><w:pPr>
  <w:spacing w:before="360" w:after="120" w:line="280" w:lineRule="auto"/>
  <w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="10B981"/></w:pBdr>
</w:pPr>${r(text, { bold: true, sz: 32, color: '065F46' })}</w:p>`;

// Sub-Heading H2: 13pt (sz: 26), Bold, Dark Navy
const h2 = (text) => `<w:p><w:pPr>
  <w:spacing w:before="240" w:after="80" w:line="260" w:lineRule="auto"/>
</w:pPr>${r(text, { bold: true, sz: 26, color: '0F172A' })}</w:p>`;

// Standard Body Paragraph: 11pt (sz: 22), 1.15 line spacing, 6pt after
const body_p = (runs) => `<w:p><w:pPr>
  <w:spacing w:after="120" w:line="276" w:lineRule="auto"/>
  <w:jc w:val="both"/>
</w:pPr>${runs}</w:p>`;

// Bullet Point: 11pt (sz: 22), proper indentation & spacing
const bullet = (runs) => `<w:p><w:pPr>
  <w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>
  <w:spacing w:after="90" w:line="260" w:lineRule="auto"/>
  <w:ind w:left="440" w:hanging="440"/>
</w:pPr>${runs}</w:p>`;

const gap = () => `<w:p><w:pPr><w:spacing w:after="100"/></w:pPr></w:p>`;

// Table Cells: 10pt (sz: 20) with clean padding
const tcell = (text, { fill, bold = false, color = '1E293B', sz = 20, w: cellW = 2160 } = {}) => {
  const shd = fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : '';
  return `<w:tc>
    <w:tcPr>
      <w:tcW w:w="${cellW}" w:type="dxa"/>
      ${shd}
      <w:tcBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      </w:tcBorders>
      <w:tcMar>
        <w:top w:w="100" w:type="dxa"/>
        <w:left w:w="120" w:type="dxa"/>
        <w:bottom w:w="100" w:type="dxa"/>
        <w:right w:w="120" w:type="dxa"/>
      </w:tcMar>
    </w:tcPr>
    <w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>
      ${r(text, { bold, color, sz })}
    </w:p>
  </w:tc>`;
};

const trow = (...cells) => `<w:tr>${cells.join('')}</w:tr>`;

const table = (rows) => `<w:tbl>
  <w:tblPr>
    <w:tblW w:w="0" w:type="auto"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
    </w:tblBorders>
  </w:tblPr>
  ${rows.join('')}
</w:tbl>
<w:p><w:pPr><w:spacing w:after="140"/></w:pPr></w:p>`;

// ============================================================
// DOCUMENT CONTENT
// ============================================================

const content = [

  // --- COVER ---
  `<w:p><w:pPr><w:spacing w:before="0" w:after="140"/><w:jc w:val="center"/></w:pPr>
    ${r('DhvaniVyapar (ध्वनि व्यापार)', { bold: true, sz: 52, color: '065F46' })}
  </w:p>`,

  `<w:p><w:pPr><w:spacing w:after="90"/><w:jc w:val="center"/></w:pPr>
    ${r('Zero-Touch Ambient Voice Ledger for Bharat\'s 65 Million Micro-Merchants', { bold: true, sz: 28, color: '0D9488' })}
  </w:p>`,

  `<w:p><w:pPr><w:spacing w:after="70"/><w:jc w:val="center"/></w:pPr>
    ${r('Scaler × Wispr Flow Hackathon · Round 2  |  Theme: Livelihoods & Small Business', { sz: 20, color: '64748B' })}
  </w:p>`,

  `<w:p><w:pPr><w:spacing w:after="420"/><w:jc w:val="center"/></w:pPr>
    ${r('Author: Pranay Tej  |  Live: pranay207.github.io/dhvani-vyapar  |  GitHub: github.com/Pranay207/dhvani-vyapar', { sz: 19, color: '94A3B8' })}
  </w:p>`,

  // --- SECTION 1 ---
  h1('1. Problem and Solution'),
  h2('The Problem: Hands-Busy Merchants Cannot Log Credit at the Point of Sale'),

  body_p(
    r('India is powered by over ') + r('65 million Kirana stores, Mandi stalls, and micro-retailers.', { bold: true }) +
    r(' While the Unified Payments Interface (UPI) digitized cash collections, informal customer credit (') + r('udhaar', { italic: true }) +
    r(') remains trapped in manual paper registers (') + r('bahi-khata', { italic: true }) + r(').')
  ),

  bullet(r('Hands-Busy Reality: ', { bold: true }) + r('Shopkeepers\' hands are physically occupied measuring grains, cutting vegetables, or packing orders during peak hours. Stopping to type on a smartphone keyboard breaks retail workflow entirely.', { color: '374151' })),
  bullet(r('10%–15% Credit Leakage: ', { bold: true }) + r('Postponed ledger entries scribbled on scrap paper are forgotten by closing time, silently eroding merchant net profit.', { color: '374151' })),
  bullet(r('90-Minute Nightly Tally: ', { bold: true }) + r('After a 14-hour workday, merchants waste an hour and a half manually cross-checking paper receipts against registers.', { color: '374151' })),
  bullet(r('Confrontational Debt Recovery: ', { bold: true }) + r('Manual verbal credit reminders cause interpersonal friction and strain valuable community customer relationships.', { color: '374151' })),

  gap(),
  h2('The Solution: Ambient Voice Ledger — Zero Touch, Zero Cost'),

  body_p(
    r('DhvaniVyapar converts a merchant\'s mobile device into an ambient, hands-free voice terminal. It operates passively while the shopkeeper conducts trade — ') +
    r('with no typing, no screen tapping, and zero interruption to business.', { bold: true })
  ),

  bullet(r('Spoken Natural Hinglish: ', { bold: true }) + r('"Ramesh bhai ko 2 bori chawal aur 1 kilo tel udhar diya, aath sau rupaye bache hain, Somwar ko denge."', { italic: true, color: '065F46' })),
  bullet(r('Instant Indic NLP: ', { bold: true }) + r('Client-side parser isolates trade units (bori, pao, ser) from monetary amounts (₹800) in under 500 milliseconds.', { color: '374151' })),
  bullet(r('Dual Eyes-Free Audio Feedback: ', { bold: true }) + r('Hindi speech synthesis speaks back a confirmation in under 2 seconds; a synthesizer chime signals auto-save without glancing at the screen.', { color: '374151' })),
  bullet(r('Conversational Correction: ', { bold: true }) + r('Saying "nahi, 800 nahi, 900 rupaye" rewrites the amount hands-free — zero menu navigation required.', { color: '374151' })),
  bullet(r('WhatsApp + UPI Debt Recovery: ', { bold: true }) + r('Generates polite vernacular payment reminders with pre-filled 1-click UPI repayment deep links.', { color: '374151' })),

  gap(),

  // --- SECTION 2 ---
  h1('2. Who It Is For'),
  h2('User Personas'),

  bullet(r('Primary Users — Kirana & Mandi Shopkeepers: ', { bold: true }) + r('Low-to-mid digital literacy traders aged 25–60 in Tier 2, Tier 3, and rural India, handling 50 to 150 customer orders daily in high-noise physical markets.', { color: '374151' })),
  bullet(r('Secondary Beneficiaries — 400M+ Everyday Consumers: ', { bold: true }) + r('Working-class households buying groceries on monthly salary credit cycles, receiving transparent itemized WhatsApp digital statements.', { color: '374151' })),

  gap(),
  h2('Market Opportunity (TAM)'),

  body_p(
    r('65 Million MSMEs', { bold: true }) + r(' drive India\'s informal retail sector, transacting over ₹50,000 Crore daily. Over 85% still use paper registers because typing on a phone disrupts the rapid pace of Mandi trade.')
  ),

  gap(),
  h2('Quantifiable Economic ROI for Bharat Merchants'),

  table([
    trow(
      tcell('Operational Metric',         { fill: '0F172A', bold: true, color: 'FFFFFF', sz: 20 }),
      tcell('Traditional Paper (Bahi)',    { fill: '0F172A', bold: true, color: 'FFFFFF', sz: 20 }),
      tcell('With DhvaniVyapar',          { fill: '0F172A', bold: true, color: 'FFFFFF', sz: 20 }),
      tcell('Quantified Benefit',         { fill: '0F172A', bold: true, color: 'FFFFFF', sz: 20 }),
    ),
    trow(
      tcell('Nightly Ledger Balancing',    { fill: 'F8FAFC', bold: true, color: '0F172A', sz: 20 }),
      tcell('90 minutes manual tally',     { fill: 'F8FAFC', color: '374151', sz: 20 }),
      tcell('< 5 minutes (1-click export)',{ fill: 'F8FAFC', color: '374151', sz: 20 }),
      tcell('>94% time saved daily',       { fill: 'ECFDF5', bold: true, color: '047857', sz: 20 }),
    ),
    trow(
      tcell('Unrecorded Credit Leakage',   { bold: true, color: '0F172A', sz: 20 }),
      tcell('10%–15% forgotten entries',   { color: '374151', sz: 20 }),
      tcell('0% (captured at POS)',         { color: '374151', sz: 20 }),
      tcell('+₹8,000–₹15,000/mo retained', { fill: 'ECFDF5', bold: true, color: '047857', sz: 20 }),
    ),
    trow(
      tcell('Debt Recovery Cycle (DSO)',   { fill: 'F8FAFC', bold: true, color: '0F172A', sz: 20 }),
      tcell('28–30 days overdue',          { fill: 'F8FAFC', color: '374151', sz: 20 }),
      tcell('< 10 days (WhatsApp + UPI)',  { fill: 'F8FAFC', color: '374151', sz: 20 }),
      tcell('3x faster capital turnaround',{ fill: 'ECFDF5', bold: true, color: '047857', sz: 20 }),
    ),
    trow(
      tcell('Customer Disputes',           { bold: true, color: '0F172A', sz: 20 }),
      tcell('High (unclear scrap notes)',  { color: '374151', sz: 20 }),
      tcell('Zero (timestamped voice log)', { color: '374151', sz: 20 }),
      tcell('Preserves community trust',   { fill: 'ECFDF5', bold: true, color: '047857', sz: 20 }),
    ),
  ]),

  // --- SECTION 3 ---
  h1('3. What It Depends On & Failure Resilience'),
  h2('Technical Stack'),

  bullet(r('Speech Recognition: ', { bold: true }) + r('Native browser Web Speech API (webkitSpeechRecognition) with continuous recognition in hi-IN and en-IN.', { color: '374151' })),
  bullet(r('Indic NLP Parser: ', { bold: true }) + r('Custom on-device deterministic slot extractor for customer names, Hindi trade units (bori, pao, ser), compound numbers, and relative dates.', { color: '374151' })),
  bullet(r('Speech Synthesis (TTS): ', { bold: true }) + r('Native window.speechSynthesis for real-time vernacular spoken confirmation.', { color: '374151' })),
  bullet(r('Audio Synthesizer: ', { bold: true }) + r('HTML5 Web Audio API tone generation — zero external audio assets or CDN network dependencies.', { color: '374151' })),
  bullet(r('Debt Recovery: ', { bold: true }) + r('WhatsApp Click-to-Chat (wa.me) pre-filled with clean UPI repayment ID strings.', { color: '374151' })),

  gap(),
  h2('Resilience & Cost Safety'),

  bullet(r('What if external AI models get costly? ', { bold: true }) + r('₹0 Cloud Dependency: Runs 100% on native browser APIs and on-device logic. Cloud cost is ₹0, with zero per-token LLM charges, no API keys, and no monthly subscriptions.', { color: '374151' })),
  bullet(r('What if internet drops in remote Mandis? ', { bold: true }) + r('Offline-First Architecture: All transactions write to encrypted local storage (localStorage) immediately. Merchants record all day offline; entries sync once connectivity returns.', { color: '374151' })),
  bullet(r('What if ambient market noise blocks speech? ', { bold: true }) + r('Instant Quick-Touch Chips: 1-tap quick action chips and a streamlined manual modal provide instant fallbacks without losing any transaction state.', { color: '374151' })),
  bullet(r('What if external services fail? ', { bold: true }) + r('Graceful Decoupling: The core ledger, daily summaries, and CSV exports operate fully offline, completely independent of external endpoints.', { color: '374151' })),

  gap(),

  // --- SECTION 4 ---
  h1('4. Launch Plan & Scaling Roadmap'),
  h2('Phase 1 — Hyperlocal Mandi Pilot (Month 1)'),

  bullet(r('Target: ', { bold: true }) + r('Deploy with 20–30 Kirana and Mandi merchants in Indore (e.g., Choithram Sabzi Mandi), A/B tested against a paper control cohort.', { color: '374151' })),
  bullet(r('Success Metrics: ', { bold: true }) + r('≥30 voice entries per day per store, evening reconciliation completed in under 5 minutes, debt recovery cycle reduced to under 10 days.', { color: '374151' })),

  gap(),
  h2('Phase 2 — B2B Wholesale & Mandi Distribution (Months 2–6)'),

  bullet(r('Merchant Associations: ', { bold: true }) + r('Partner with Vyapar Mandals (grain, spice, vegetable trader unions) for collective merchant onboarding.', { color: '374151' })),
  bullet(r('FMCG Stockist Flywheel: ', { bold: true }) + r('Wholesale distributors (ITC, Unilever stockists) incentivize retailers to maintain verifiable digital credit records.', { color: '374151' })),
  bullet(r('Built-In Viral Loop: ', { bold: true }) + r('Every WhatsApp credit reminder carries "Recorded via DhvaniVyapar Voice Ledger", driving organic peer-to-peer discovery.', { color: '374151' })),
  bullet(r('Vernacular Expansion: ', { bold: true }) + r('Add regional Indian language support: Telugu, Tamil, Marathi, and Gujarati.', { color: '374151' })),

  gap(),
  h2('Phase 3 — Fintech & Micro-Lending Monetization (Months 6–12)'),

  bullet(r('Core Ledger Remains Free Forever: ', { bold: true }) + r('Zero subscription cost for micro-retailers eliminates all adoption resistance.', { color: '374151' })),
  bullet(r('NBFC Micro-Credit: ', { bold: true }) + r('Partner with NBFCs and public sector banks to offer Mudra / PM SVANidhi working capital loans backed by verified voice transaction trails.', { color: '374151' })),
  bullet(r('Revenue Model: ', { bold: true }) + r('1%–2% loan origination fee paid by lending institutions upon capital disbursement.', { color: '374151' })),

  gap(), gap(),

  `<w:p><w:pPr><w:spacing w:before="360" w:after="0"/><w:jc w:val="center"/>
    <w:pBdr><w:top w:val="single" w:sz="6" w:space="3" w:color="E2E8F0"/></w:pBdr>
  </w:pPr>
    ${r('DhvaniVyapar  ·  Scaler × Wispr Flow "India Runs on Voice: Build for Bharat"  ·  github.com/Pranay207/dhvani-vyapar', { sz: 18, color: '94A3B8' })}
  </w:p>`,

].join('\n');

// ============================================================
// XML PARTS
// ============================================================

const files = {
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
</Types>`,

  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,

  'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
</Relationships>`,

  'word/settings.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:defaultTabStop w:val="720"/>
  <w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>
</w:settings>`,

  'word/numbering.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:multiLevelType w:val="hybridMultilevel"/>
    <w:lvl w:ilvl="0">
      <w:start w:val="1"/>
      <w:numFmt w:val="bullet"/>
      <w:lvlText w:val="&#x2022;"/>
      <w:lvlJc w:val="left"/>
      <w:pPr><w:ind w:left="440" w:hanging="440"/></w:pPr>
      <w:rPr><w:color w:val="10B981"/><w:sz w:val="22"/></w:rPr>
    </w:lvl>
  </w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>`,

  'word/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/><w:szCs w:val="22"/>
        <w:color w:val="1E293B"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr><w:spacing w:after="120"/></w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="table" w:styleId="TableGrid">
    <w:name w:val="Table Grid"/>
    <w:tblPr>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      </w:tblBorders>
    </w:tblPr>
  </w:style>
</w:styles>`,

  'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${content}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`,
};

// ============================================================
// WRITE ZIP
// ============================================================
const zip = new ZipWriter();
for (const [name, data] of Object.entries(files)) {
  zip.addFile(name, data);
}
const zipBuffer = zip.build();
writeFileSync(OUT, zipBuffer);
console.log(`\n✅ DhvaniVyapar_Pitch_Deck.docx generated successfully!`);
console.log(`   Size: ${(zipBuffer.length / 1024).toFixed(1)} KB`);
console.log(`   Path: ${OUT}\n`);
