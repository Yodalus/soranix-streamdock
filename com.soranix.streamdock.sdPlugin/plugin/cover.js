const COVER_ID = 'com.soranix.streamdock.cover';
const TITLE_ID = 'com.soranix.streamdock.title';
const TIME_ID = 'com.soranix.streamdock.time';

function renderCoverPlaceholder(action, state, svgToDataUrl) {
  const ns = 'http://' + 'www.w3.org/2000/svg';

  if (action === TITLE_ID && !state.connected) {
    return svgToDataUrl(
      '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
      '<rect width="72" height="72" rx="10" fill="#121216"/>' +
      '<rect x="12" y="21" width="48" height="30" rx="6" fill="#16161C" stroke="#555562" stroke-width="2.5"/>' +
      '<text x="36" y="40" font-family="monospace" font-size="13" font-weight="bold" fill="#555562" text-anchor="middle">ABC</text>' +
      '</svg>'
    );
  }

  if (action === TIME_ID && !state.connected) {
    return svgToDataUrl(
      '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
      '<rect width="72" height="72" rx="10" fill="#121216"/>' +
      '<rect x="12" y="21" width="48" height="30" rx="6" fill="#16161C" stroke="#555562" stroke-width="2.5"/>' +
      '<text x="36" y="40" font-family="monospace" font-size="12" font-weight="bold" fill="#555562" text-anchor="middle">01:24</text>' +
      '</svg>'
    );
  }

  if (action !== COVER_ID || state.coverDataUrl) return null;
  const stroke = state.connected ? '#7A7A86' : '#555562';
  const dot = state.connected ? '#6E6E7E' : '#4A4A55';
  return svgToDataUrl(
    '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72">' +
    '<rect width="72" height="72" rx="10" fill="#121216"/>' +
    '<rect x="17" y="17" width="38" height="38" rx="6" fill="#1B1B22" stroke="' + stroke + '" stroke-width="2.5"/>' +
    '<circle cx="30" cy="30" r="4.5" fill="' + dot + '"/>' +
    '<path d="M21 48l11-11 7 7 5-5 7 9" fill="none" stroke="' + stroke + '" stroke-width="2.6" stroke-linejoin="round"/>' +
    '</svg>'
  );
}

module.exports = { renderCoverPlaceholder };