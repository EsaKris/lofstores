// Adds a row to one tab of the Google Sheet. Returns true only if the sheet confirms it.
// Staff pay, salaries, bank details and passwords are never sent here.
export async function backup(tab: 'Orders' | 'Updates' | 'Money' | 'Expenses' | 'Agents', row: Record<string, unknown>): Promise<boolean> {
  const url = process.env.SHEETS_WEBHOOK_URL;
  if (!url) return false;
  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ secret: process.env.SHEETS_SECRET, tab, row }), signal: AbortSignal.timeout(25000), cache: 'no-store' });
    return (await r.json()).ok === true;
  } catch { console.error('Sheet backup failed', tab, row.number); return false; }
}
