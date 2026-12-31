// 上架工具共用：拿 Spotify 權杖。
//   import { spotifyToken } from './spotify-token.mjs';  const token = await spotifyToken();
// 先向後端拿（與正式站同一個 app）：要帶工具金鑰，雲端環境由網路密鑰自動加上，本機設環境變數 DIP_TOOL_KEY。
// 後端不給時，改直接向 Spotify 要（只有接好 accounts.spotify.com 的雲端環境才拿得到；那是另一個 app，額度分開算）。
// 用 curl 不用 fetch：Node 的 fetch 預設不走雲端代理，密鑰就加不上去。
import { execFileSync } from 'node:child_process';

function ask(args, input) {
  try {
    const out = execFileSync('curl', ['-s', '-m', '20', ...args], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    return JSON.parse(out).access_token || '';
  } catch { return ''; }
}

export async function spotifyToken() {
  const key = process.env.DIP_TOOL_KEY;
  // 金鑰從標準輸入給 curl，不出現在程序清單裡
  return ask([...(key ? ['-H', '@-'] : []), 'https://dip-vinyl-worker.kubinice06.workers.dev/spotify-token'], key ? `X-Tool-Key: ${key}\n` : '')
    || ask(['-X', 'POST', '-d', 'grant_type=client_credentials', 'https://accounts.spotify.com/api/token']);
}
