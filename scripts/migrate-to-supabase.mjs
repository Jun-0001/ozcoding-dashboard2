// One-off migration: load open_payments.csv / part_d_prescriber.csv into Supabase.
// Usage:
//   cd scripts && npm install
//   cd ..
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_KEY=<secret key> node scripts/migrate-to-supabase.mjs
//
// Re-run any time the local CSVs change to refresh the Supabase tables (this script
// wipes each target table before re-inserting, so it's safe to run repeatedly).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Papa from 'papaparse';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.');
  console.error('Get the service_role secret key from Project Settings -> API Keys (do NOT use the publishable key here).');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

const NUMERIC_FIELDS = new Set([
  'payment_amount_usd', 'payment_count',
  'tot_clms', 'tot_30day_fills', 'tot_day_suply', 'tot_drug_cst', 'tot_benes',
  'ge65_tot_clms', 'ge65_tot_30day_fills', 'ge65_tot_drug_cst', 'ge65_tot_day_suply', 'ge65_tot_benes',
]);

function loadCsvRows(filename) {
  const csvText = fs.readFileSync(path.join(ROOT, filename), 'utf8');
  const { data, errors } = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  if (errors.length) {
    console.warn(`${filename}: ${errors.length} parse warning(s), showing first:`, errors[0]);
  }
  return data.map((row) => {
    const out = {};
    for (const [key, value] of Object.entries(row)) {
      const col = key.toLowerCase();
      if (value === '' || value === undefined) {
        out[col] = null;
      } else if (NUMERIC_FIELDS.has(col)) {
        const n = parseFloat(value);
        out[col] = Number.isNaN(n) ? null : n;
      } else {
        out[col] = value;
      }
    }
    return out;
  });
}

async function replaceTable(table, rows) {
  console.log(`\n[${table}] wiping existing rows...`);
  const { error: delErr } = await supabase.from(table).delete().gt('id', 0);
  if (delErr) throw new Error(`[${table}] delete failed: ${delErr.message}`);

  console.log(`[${table}] inserting ${rows.length} rows...`);
  const BATCH = 500;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const { error } = await supabase.from(table).insert(batch);
    if (error) throw new Error(`[${table}] insert failed at row ${i}: ${error.message}`);
    process.stdout.write(`\r[${table}] ${Math.min(i + BATCH, rows.length)}/${rows.length}`);
  }
  console.log(`\n[${table}] done.`);
}

async function main() {
  const payments = loadCsvRows('open_payments.csv');
  const rx = loadCsvRows('part_d_prescriber.csv');

  await replaceTable('open_payments', payments);
  await replaceTable('part_d_prescriber', rx);

  console.log('\nMigration complete.');
}

main().catch((err) => {
  console.error('\nMigration failed:', err.message);
  process.exit(1);
});
