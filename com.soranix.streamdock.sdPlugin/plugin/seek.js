const BACK_ID = 'com.soranix.streamdock.seekback';
const FWD_ID = 'com.soranix.streamdock.seekfwd';

function getSeekExpr(action) {
  if (action === BACK_ID) {
    return '(() => { if (S?.track && S.player?.seek) S.player.seek(Math.max(0, Math.round(curPos() - 15000))); })()';
  }
  if (action === FWD_ID) {
    return '(() => { if (S?.track && S.player?.seek) { const max = S.dur ? Math.max(0, S.dur - 500) : curPos() + 15000; S.player.seek(Math.min(max, Math.round(curPos() + 15000))); } })()';
  }
  return null;
}

function renderSeekIcon(action, connected, svgToDataUrl) {
  if (action !== BACK_ID && action !== FWD_ID) return null;
  const ns = 'http://' + 'www.w3.org/2000/svg';
  const col = connected ? '#1DB954' : '#555555';
  const shapes = action === BACK_ID
    ? '<polygon points="34,19 15,30 34,41" fill="#fff"/><polygon points="52,19 33,30 52,41" fill="' + col + '"/><text x="36" y="59" font-family="Arial" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">-15s</text>'
    : '<polygon points="20,19 39,30 20,41" fill="' + col + '"/><polygon points="38,19 57,30 38,41" fill="#fff"/><text x="36" y="59" font-family="Arial" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">+15s</text>';
  return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="#121216"/>' + shapes + '</svg>');
}

module.exports = { getSeekExpr, renderSeekIcon };