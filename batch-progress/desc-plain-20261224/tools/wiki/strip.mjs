// wikitext → 可讀純文字；另抽 infobox 欄位與外部連結
export function strip(src) {
  let s = src.replace(/<!--[\s\S]*?-->/g, '');
  const box = {}; const bm = s.match(/\{\{\s*Infobox[\s\S]*?\n\}\}/i) || s.match(/\{\{\s*Infobox[\s\S]{0,4000}/i);
  if (bm) for (const l of bm[0].split(/\n\s*\|/)) { const m = l.match(/^\s*([\w ]+?)\s*=\s*([\s\S]*)$/); if (m && /^(artist|genre|genres|recorded|released|producer|studio|venue|composer|label|name|type|length)$/i.test(m[1])) { const v = clean(m[2].replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')).replace(/\s+/g, ' ').trim(); if (v) box[m[1].toLowerCase()] = v.slice(0, 160) } }
  const links = [...new Set([...src.matchAll(/https?:\/\/[^\s|\]}<]+/g)].map(m => m[0]))].filter(u => /review|allmusic|pitchfork|album|interview|bbc|guardian|quietus|popmatters|jazz|bandcamp|stylus|drowned|line-?of|sputnik|musicomh|rolling|nme|fact|resident/i.test(u) && !/archive\.org|google|apple|chart|riaa|bpi|billboard/i.test(u)).slice(0, 12);
  s = s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '');
  s = clean(s).replace(/\n{3,}/g, '\n\n');
  // 切段：丟掉曲目、人員、排行、參考
  const parts = s.split(/\n(?==+[^=\n]+=+\s*\n)/); const drop = /^=+\s*(track ?list|personnel|charts?|certifications?|references|external links|see also|release history|notes|sources|bibliography|further reading|weekly|year-end|credits|credits and personnel|musicians|production|technical|samples|accolades|曲目|収録曲|脚注|外部リンク|参考|チャート|クレジット|參考資料|參考|外部連結|榜)/i;
  s = parts.filter(p => !drop.test(p) || (/^=+\s*production/i.test(p) && p.length > 400 && !/^\*/m.test(p))).join('\n').replace(/^\s*\*.*(–|—|-)\s*(vocals|guitar|bass|drums|piano|producer|engineer|mixing|mastering).*$/gim, '').replace(/\n{3,}/g, '\n\n').trim();
  return { box, links, text: s };
}
function clean(s) {
  s = s.replace(/\{\{\s*(?:quote|blockquote|cquote|quote box|quotebox|rquote|pull quote|centered pull quote)\s*\|([\s\S]*?)\}\}/gi, (_, x) => '「' + x.replace(/\b(quote|text|source|author|align|width|bgcolor|style|salign|quoted|title|sign)\s*=/g, '') + '」');
  s = s.replace(/\{\{\s*(?:lang|langx|transl|transliteration)\s*\|[^|}]*\|([^|}]*)[^}]*\}\}/gi, '$1').replace(/\{\{\s*(?:nihongo|nihongo2)\s*\|([^|}]*)\|?([^|}]*)[^}]*\}\}/gi, '$1 $2').replace(/\{\{\s*(?:start date|film date|release date)\s*\|(\d+)[^}]*\}\}/gi, '$1').replace(/\{\{\s*(?:hlist|flatlist|plainlist|ubl|unbulleted list|nowrap|small)\s*\|([^{}]*)\}\}/gi, (_, x) => x.replace(/[|\n*]+/g, ', '));
  for (let i = 0; i < 6; i++) { const n = s.replace(/\{\{[^{}]*\}\}/g, ''); if (n === s) break; s = n }
  s = s.replace(/\{\|[\s\S]*?\n\|\}/g, '').replace(/\[\[(?:File|Image|檔案|ファイル|Fichier|Datei|Archivo|Category|分類)[^\]]*(?:\[\[[^\]]*\]\][^\]]*)*\]\]/gi, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s?([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<br\s*\/?>/gi, '、').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&');
  return s;
}
