const LIKED_ID = 'com.soranix.streamdock.playliked';

function getLikedExpr(action) {
  if (action !== LIKED_ID) return null;
  return '(async () => { try { const svc = (typeof LS !== "undefined" && (LS.get("serviceNow") || LS.get("service"))) || "spotify"; if (svc !== "spotify") { await ytOpenNode("ytliked"); for (let i = 0; i < 30; i++) { if (L?.view?.node === "ytliked" && L.view.rows?.length) break; await new Promise(r => setTimeout(r, 100)); } if (typeof ytPlayIndex === "function" && L?.view?.rows?.length) { S.now = L.view.rows.slice(); await ytPlayIndex(0); } } else { await openLiked(); for (let i = 0; i < 30; i++) { if (L?.view?.node === "liked" && L.view.rows?.length) break; await new Promise(r => setTimeout(r, 100)); } if (typeof playIndex === "function" && L?.view?.rows?.length) { S.now = L.view.rows.slice(); playIndex(0); } } } catch {} })()';
}

function renderLikedIcon(action, connected, svgToDataUrl) {
  if (action !== LIKED_ID) return null;
  const ns = 'http://' + 'www.w3.org/2000/svg';
  const col = connected ? '#1DB954' : '#555555';
  const playCol = connected ? '#FFFFFF' : '#666666';
  return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="#121216"/><path d="M33 52s-14-9-14-19.2A8 8 0 0 1 33 28a8 8 0 0 1 14 4.8C47 43 33 52 33 52z" fill="' + col + '"/><polygon points="46,38 59,46 46,54" fill="' + playCol + '"/></svg>');
}

module.exports = { getLikedExpr, renderLikedIcon };