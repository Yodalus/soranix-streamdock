const UP_ID = 'com.soranix.streamdock.volup';
const DOWN_ID = 'com.soranix.streamdock.voldown';
const MUTE_ID = 'com.soranix.streamdock.mute';

function renderVolumeIcon(action, state, svgToDataUrl) {
  if (action !== UP_ID && action !== DOWN_ID && action !== MUTE_ID) return null;
  const ns = 'http://' + 'www.w3.org/2000/svg';
  const accent = state.connected ? '#1DB954' : '#555555';
  const bodyCol = state.connected ? '#FFFFFF' : '#7A7A86';
  const hasVol = typeof state.vol === 'number';

  if (action === MUTE_ID) {
    const muted = state.vol === 0;
    const xCol = muted ? '#FF4D4F' : (state.connected ? '#FF4D4F' : '#666666');
    const spkCol = muted ? '#7A7A86' : bodyCol;
    return svgToDataUrl(
      '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
      '<rect width="72" height="72" rx="12" fill="#121216"/>' +
      '<polygon points="16,30 25,30 35,21 35,51 25,42 16,42" fill="' + spkCol + '"/>' +
      '<path d="M43 29l13 14M56 29L43 43" fill="none" stroke="' + xCol + '" stroke-width="4" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  const cy = hasVol ? 30 : 36;
  const spk = '<polygon points="16,' + (cy - 6) + ' 25,' + (cy - 6) + ' 35,' + (cy - 15) + ' 35,' + (cy + 15) + ' 25,' + (cy + 6) + ' 16,' + (cy + 6) + '" fill="' + bodyCol + '"/>';
  const sign = action === UP_ID
    ? '<path d="M43 ' + cy + 'h13M49.5 ' + (cy - 6.5) + 'v13" fill="none" stroke="' + accent + '" stroke-width="4.2" stroke-linecap="round"/>'
    : '<path d="M43 ' + cy + 'h13" fill="none" stroke="' + accent + '" stroke-width="4.2" stroke-linecap="round"/>';
  const pct = hasVol
    ? '<text x="36" y="59" font-family="Arial" font-size="12" font-weight="bold" fill="' + accent + '" text-anchor="middle">' + state.vol + '%</text>'
    : '';

  return svgToDataUrl(
    '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
    '<rect width="72" height="72" rx="12" fill="#121216"/>' +
    spk + sign + pct +
    '</svg>'
  );
}

module.exports = { renderVolumeIcon };