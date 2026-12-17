/**
 * Backfill purchase order totals to one VAT basis.
 *
 * Old purchase orders stored the VAT-exclusive line total in
 * PurchaseOrder.totalAmountNpr. New ones store the grand total with 13% VAT.
 * This script finds the old rows and adds the VAT once. It is safe to run
 * more than one time, because rows that already hold the grand total are skipped.
 *
 * Usage:
 *   node scripts/backfill-purchase-order-vat.mjs           (dry run)
 *   node scripts/backfill-purchase-order-vat.mjs --apply   (write changes)
 */

import { Client } from "pg";
import { config } from "dotenv";

config();

const VAT_RATE = 0.13;
const apply = process.argv.includes("--apply");

const money = (value) => Math.round(Number(value) * 100) / 100;

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const { rows } = await client.query(`
  select po.id,
         po."poNumber",
         po."totalAmountNpr" as total,
         coalesce(sum(l."lineTotalNpr"), 0) as line_net
  from "PurchaseOrder" po
  left join "PurchaseOrderLine" l on l."purchaseOrderId" = po.id
  group by po.id
  order by po."createdAt" asc
`);

let changed = 0;
let alreadyGross = 0;
let skipped = 0;

for (const row of rows) {
  const total = money(row.total);
  const net = money(row.line_net);

  if (net <= 0) {
    console.log(`SKIP ${row.poNumber}: no line totals (total ${total})`);
    skipped += 1;
    continue;
  }

  const gross = money(net + Math.round(net * VAT_RATE));

  if (Math.abs(total - gross) < 0.01) {
    alreadyGross += 1;
    continue;
  }

  if (Math.abs(total - net) >= 0.01) {
    console.log(
      `SKIP ${row.poNumber}: total ${total} is neither net ${net} nor gross ${gross}`,
    );
    skipped += 1;
    continue;
  }

  console.log(`${apply ? "UPDATE" : "WOULD UPDATE"} ${row.poNumber}: ${total} -> ${gross}`);

  if (apply) {
    await client.query(
      `update "PurchaseOrder"
         set "totalAmountNpr" = $2, "updatedAt" = now()
       where id = $1 and "totalAmountNpr" = $3`,
      [row.id, gross, row.total],
    );
  }
  changed += 1;
}

console.log(
  `\nRows checked: ${rows.length}. Changed: ${changed}. Already VAT-inclusive: ${alreadyGross}. Skipped: ${skipped}.`,
);
console.log(apply ? "Changes written." : "Dry run only. Add --apply to write changes.");

await client.end();
