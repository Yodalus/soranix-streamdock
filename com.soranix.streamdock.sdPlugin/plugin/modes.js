const SHUF_ID = 'com.soranix.streamdock.shuffle';
const REP_ID = 'com.soranix.streamdock.repeat';

function renderModeIcon(action, state, svgToDataUrl) {
  if (action !== SHUF_ID && action !== REP_ID) return null;
  const ns = 'http://' + 'www.w3.org/2000/svg';
  const accent = state.connected ? '#1DB954' : '#555555';
  const off = '#7A7A86';

  if (action === SHUF_ID) {
    const col = state.shuffle ? accent : off;
    return svgToDataUrl(
      '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
      '<rect width="72" height="72" rx="12" fill="#121216"/>' +
      '<path d="M18 28h8c4 0 6.5 2.5 10 8s6 8 10 8h8M18 44h8c4 0 6.5-2.5 10-8s6-8 10-8h8" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<polyline points="48,23 54,28 48,33" fill="none" stroke="' + col + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<polyline points="48,39 54,44 48,49" fill="none" stroke="' + col + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }

  const active = state.repeat > 0;
  const col = active ? accent : off;
  const one = state.repeat === 2
    ? '<text x="36" y="40.5" font-family="Arial" font-size="13" font-weight="bold" fill="' + col + '" text-anchor="middle">1</text>'
    : '';
  return svgToDataUrl(
    '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
    '<rect width="72" height="72" rx="12" fill="#121216"/>' +
    '<path d="M22 34v-3a8 8 0 0 1 8-8h20M50 38v3a8 8 0 0 1-8 8H22" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="45,18 51,23 45,28" fill="none" stroke="' + col + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<polyline points="27,44 21,49 27,54" fill="none" stroke="' + col + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    one +
    '</svg>'
  );
}

module.exports = { renderModeIcon };