// KV 整批讀（每次 100 鍵，讀不花 Spotify 額度）：回 Map(鍵 → 物件；KV 沒有這個鍵的不放進 Map)。
// 給吃 Spotify API 額度的腳本在出手前用：正式站已補上連結的卡跳過；KV 有記錄但沒連結的（正式站找過、沒找到，使用者看到灰的）可以排前面。
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
export async function kvBulk(keys) {
  const out = new Map();
  const uniq = [...new Set(keys)];
  for (let i = 0; i < uniq.length; i += 100) {
    let j = null;
    for (let t = 0; t < 4 && !j?.success; t++) {
      try { j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: uniq.slice(i, i + 100) }) })).json(); } catch { j = null; }
      if (!j?.success) await new Promise(r => setTimeout(r, 2000 * (t + 1)));
    }
    if (!j?.success) throw new Error('KV bulk get failed: ' + JSON.stringify(j?.errors || j));
    for (const [k, v] of Object.entries(j.result?.values || {})) {
      if (v == null) continue;
      try { out.set(k, typeof v === 'string' ? JSON.parse(v) : v); } catch { out.set(k, {}); }
    }
  }
  return out;
}
