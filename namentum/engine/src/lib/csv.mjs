import fs from "node:fs";
import nodePath from "node:path";

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i+1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
    } else {
      if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n") {
        row.push(field); field = "";
        if (row.some(x => x !== "")) rows.push(row);
        row = [];
      } else if (ch !== "\r") field += ch;
    }
  }
  if (field.length || row.length) { row.push(field); if (row.some(x=>x!=="")) rows.push(row); }
  return rows;
}

export function readCsv(path) {
  const text = fs.readFileSync(path, "utf8");
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).map(r => Object.fromEntries(header.map((h,i)=>[h, r[i] ?? ""])));
}

function esc(v) {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"','""')}"` : s;
}

function inferredColumns(rows) {
  const seen = new Set(), cols = [];
  for (const r of rows || []) for (const k of Object.keys(r || {})) if (!seen.has(k)) { seen.add(k); cols.push(k); }
  return cols;
}

export function writeCsv(path, rows, columns=null) {
                                                                                       
                                                                                      
                                                                             
  const cols = columns ?? inferredColumns(rows);
  const out = [cols.join(",")];
  for (const r of rows) out.push(cols.map(c=>esc(r[c])).join(","));
  fs.mkdirSync(nodePath.dirname(path), {recursive:true});
  fs.writeFileSync(path, out.join("\n") + "\n", "utf8");
}

export function ensureCsv(path, columns) {
  fs.mkdirSync(nodePath.dirname(path), {recursive:true});
  if (!fs.existsSync(path)) {
    fs.writeFileSync(path, columns.join(",") + "\n", "utf8");
  }
}

export function appendCsvRows(path, rows, columns) {
  ensureCsv(path, columns);
  if (!rows.length) return;
  fs.appendFileSync(path, rows.map(r=>columns.map(c=>esc(r[c])).join(",")).join("\n") + "\n", "utf8");
}
