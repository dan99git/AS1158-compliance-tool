/*
  Verifies that parsed JSON in stored_files/FL50w.ies.md matches the raw IES in stored_files/FL50w.txt.
  Usage (PowerShell):
    node scripts/verify-ies-parse.js
*/
const fs = require('fs');
const path = require('path');

const RAW_PATH = path.join(__dirname, '..', 'stored_files', 'FL50w.txt');
const PARSED_MD_PATH = path.join(__dirname, '..', 'stored_files', 'FL50w.ies.md');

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
  // Find the line with the numeric header after TILT
  const tiltIdx = lines.findIndex(l => /\bTILT\s*=/.test(l));
  if (tiltIdx === -1) throw new Error('TILT line not found');
  // Header numeric line should be next non-empty line
  let headerIdx = tiltIdx + 1;
  while (headerIdx < lines.length && !lines[headerIdx].trim()) headerIdx++;
  const headerNums = tokenizeNumbers(lines[headerIdx]);
  if (headerNums.length < 10) throw new Error('Unexpected header numeric line');
  const numVertical = headerNums[3];
  const numHorizontal = headerNums[4];

  // Next line is ballast/input watts; skip it
  let cursor = headerIdx + 2;
  // Collect subsequent numbers until we have V angles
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

  // Candela values: H * V numbers following, ordered by horizontal plane, then all verticals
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

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function main() {
  const rawText = fs.readFileSync(RAW_PATH, 'utf8');
  const mdText = fs.readFileSync(PARSED_MD_PATH, 'utf8');

  const raw = parseRawIES(rawText);
  const parsed = extractJsonFromMarkdown(mdText);

  const report = [];
  report.push(`Raw VxH: ${raw.numVertical} x ${raw.numHorizontal}`);
  report.push(`Parsed VxH: ${parsed["luminaireData"]["Number of Vertical Angles"]} x ${parsed["luminaireData"]["Number of Horizontal Angles"]}`);

  const vaOk = arraysEqual(raw.verticalAngles, parsed.verticalAngles);
  const haOk = arraysEqual(raw.horizontalAngles, parsed.horizontalAngles);
  report.push(`Vertical angles match: ${vaOk}`);
  report.push(`Horizontal angles match: ${haOk}`);

  // Compare candela matrices
  let mismatch = null;
  outer: for (let h = 0; h < raw.numHorizontal; h++) {
    for (let v = 0; v < raw.numVertical; v++) {
      const a = raw.candelaValues[h][v];
      const b = parsed.candelaValues[h][v];
      if (a !== b) {
        mismatch = { h, v, a, b };
        break outer;
      }
    }
  }

  if (!mismatch) {
    report.push('Candela values: all match exactly');
  } else {
    report.push(`Candela mismatch at [h=${mismatch.h}, v=${mismatch.v}] raw=${mismatch.a} parsed=${mismatch.b}`);
  }

  // Optional: count exact 3149.08 occurrences
  const rawCount = (rawText.match(/\b3149\.08\b/g) || []).length;
  const parsedCount = (mdText.match(/\b3149\.08\b/g) || []).length;
  report.push(`Exact '3149.08' count — raw: ${rawCount}, parsed: ${parsedCount}`);

  console.log(report.join('\n'));
}

main();
