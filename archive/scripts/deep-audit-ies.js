/*
  Deep audit: compare raw IES (LM-63-2002) vs parsed JSON stored in .md file.
  Outputs a JSON report at stored_files/FL50w_audit_report.json
  Run (PowerShell):
    node scripts/deep-audit-ies.js
*/
const fs = require('fs');
const path = require('path');

const RAW_PATH = path.join(__dirname, '..', 'stored_files', 'FL50w.txt');
const PARSED_MD_PATH = path.join(__dirname, '..', 'stored_files', 'FL50w.ies.md');
const OUT_PATH = path.join(__dirname, '..', 'stored_files', 'FL50w_audit_report.json');

function tokenizeNumbers(text) {
  return text
    .replace(/\r/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(t => Number(t))
    .filter(n => !Number.isNaN(n));
}

function parseRawIES(text) {
  const lines = text.split(/\r?\n/);
  const tiltIdx = lines.findIndex(l => /\bTILT\s*=/.test(l));
  if (tiltIdx === -1) throw new Error('TILT line not found');
  let headerIdx = tiltIdx + 1;
  while (headerIdx < lines.length && !lines[headerIdx].trim()) headerIdx++;
  const headerNums = tokenizeNumbers(lines[headerIdx]);
  if (headerNums.length < 10) throw new Error('Unexpected header numeric line');
  const numVertical = headerNums[3];
  const numHorizontal = headerNums[4];
  let cursor = headerIdx + 2; // skip ballast/watts line

  function collectNext(count) {
    const collected = [];
    while (cursor < lines.length && collected.length < count) {
      const nums = tokenizeNumbers(lines[cursor]);
      collected.push(...nums);
      cursor++;
    }
    if (collected.length !== count) throw new Error(`Expected ${count} numbers, got ${collected.length}`);
    return collected;
  }

  const verticalAngles = collectNext(numVertical);
  const horizontalAngles = collectNext(numHorizontal);
  const candelaCount = numHorizontal * numVertical;
  const candelaFlat = collectNext(candelaCount);
  const candelaValues = [];
  for (let h = 0; h < numHorizontal; h++) {
    const start = h * numVertical;
    candelaValues.push(candelaFlat.slice(start, start + numVertical));
  }

  return { numVertical, numHorizontal, verticalAngles, horizontalAngles, candelaValues };
}

function extractJsonFromMarkdown(md) {
  const start = md.indexOf('```json');
  if (start === -1) throw new Error('JSON block start not found');
  const end = md.indexOf('```', start + 7);
  if (end === -1) throw new Error('JSON block end not found');
  const jsonText = md.slice(start + 7, end).trim();
  return JSON.parse(jsonText);
}

function eqArrays(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function countValueInMatrix(mat, value) {
  let c = 0;
  for (const row of mat) for (const x of row) if (x === value) c++;
  return c;
}

function unique(arr) {
  return Array.from(new Set(arr));
}

function main() {
  const rawText = fs.readFileSync(RAW_PATH, 'utf8');
  const mdText = fs.readFileSync(PARSED_MD_PATH, 'utf8');

  const raw = parseRawIES(rawText);
  const parsed = extractJsonFromMarkdown(mdText);

  const report = {
    summary: {},
    checks: {},
    differences: {},
  };

  // Summary counts
  report.summary.raw = { V: raw.numVertical, H: raw.numHorizontal };
  report.summary.parsed = {
    V: parsed.luminaireData["Number of Vertical Angles"],
    H: parsed.luminaireData["Number of Horizontal Angles"],
  };

  // Angle checks
  report.checks.verticalAnglesMatch = eqArrays(raw.verticalAngles, parsed.verticalAngles);
  report.checks.horizontalAnglesMatch = eqArrays(raw.horizontalAngles, parsed.horizontalAngles);
  report.checks.horizontalAnglesInclude360 = parsed.horizontalAngles[parsed.horizontalAngles.length - 1] === 360;

  // Monotonicity
  const isAsc = a => a.every((v,i) => i===0 || a[i-1] <= v);
  report.checks.verticalAnglesAscending = isAsc(parsed.verticalAngles);
  report.checks.horizontalAnglesAscending = isAsc(parsed.horizontalAngles);

  // Candela equality scan
  let firstMismatch = null;
  let total = 0;
  for (let h = 0; h < raw.numHorizontal; h++) {
    for (let v = 0; v < raw.numVertical; v++) {
      total++;
      const a = raw.candelaValues[h][v];
      const b = parsed.candelaValues[h][v];
      if (a !== b) {
        firstMismatch = { h, v, raw: a, parsed: b };
        break;
      }
    }
    if (firstMismatch) break;
  }
  report.checks.candelaAllMatch = !firstMismatch;
  if (firstMismatch) report.differences.firstMismatch = firstMismatch;

  // Edge checks
  // v=0 across all h planes
  const v0Raw = raw.candelaValues.map(row => row[0]);
  const v0Parsed = parsed.candelaValues.map(row => row[0]);
  report.checks.v0RawUniqueValues = unique(v0Raw);
  report.checks.v0ParsedUniqueValues = unique(v0Parsed);
  report.checks.v0AllEqual = report.checks.v0ParsedUniqueValues.length === 1;

  // H wrap equality: last plane equals first plane
  const h0 = 0, hLast = raw.numHorizontal - 1;
  report.checks.firstLastPlaneEqualRaw = eqArrays(raw.candelaValues[h0], raw.candelaValues[hLast]);
  report.checks.firstLastPlaneEqualParsed = eqArrays(parsed.candelaValues[h0], parsed.candelaValues[hLast]);

  // Count occurrences of 3149.08 as numeric in matrices
  report.checks.count3149_08 = {
    raw: countValueInMatrix(raw.candelaValues, 3149.08),
    parsed: countValueInMatrix(parsed.candelaValues, 3149.08)
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2));
  console.log(`Audit written to ${OUT_PATH}`);
}

main();
