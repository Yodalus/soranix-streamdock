const NS = 'http://' + 'www.w3.org/2000/svg';
const BG = '#121216';
const BORDER = '#26262E';
const GREEN = '#1DB954';
const WHITE = '#FFFFFF';
const DIM = '#555562';
const DIM2 = '#43434E';
const RED = '#FF4D4F';

function card(inner) {
  return (
    '<svg xmlns="' + NS + '" width="72" height="72" viewBox="0 0 72 72">' +
    '<rect width="72" height="72" rx="14" fill="' + BG + '" stroke="' + BORDER + '" stroke-width="2"/>' +
    inner +
    '</svg>'
  );
}

function fmtSec(s) {
  s = Math.max(0, Math.floor(s || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function escXml(s) {
  return String(s || '').replace(/[<>&'"]/g, function (c) {
    return { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c];
  });
}

function renderThemedIcon(action, state, marqueeOffset, svgToDataUrl) {
  const on = !!state.connected;
  const main = on ? WHITE : DIM;
  const acc = on ? GREEN : DIM;

  switch (action) {
    case 'com.soranix.streamdock.playpause':
      if (on && state.playing) {
        return svgToDataUrl(card(
          '<rect x="23" y="21" width="9" height="30" rx="2.5" fill="' + GREEN + '"/>' +
          '<rect x="40" y="21" width="9" height="30" rx="2.5" fill="' + GREEN + '"/>'
        ));
      }
      return svgToDataUrl(card(
        '<polygon points="20,21 38,36 20,51" fill="' + acc + '"/>' +
        '<rect x="42" y="21" width="5" height="30" rx="2" fill="' + main + '"/>' +
        '<rect x="50" y="21" width="5" height="30" rx="2" fill="' + main + '"/>'
      ));

    case 'com.soranix.streamdock.next':
      return svgToDataUrl(card(
        '<polygon points="19,21 43,36 19,51" fill="' + main + '"/>' +
        '<rect x="47" y="21" width="6" height="30" rx="2" fill="' + acc + '"/>'
      ));

    case 'com.soranix.streamdock.prev':
      return svgToDataUrl(card(
        '<rect x="19" y="21" width="6" height="30" rx="2" fill="' + acc + '"/>' +
        '<polygon points="53,21 29,36 53,51" fill="' + main + '"/>'
      ));

    case 'com.soranix.streamdock.like': {
      const heartFill = !on ? 'none' : (state.liked ? GREEN : 'none');
      const heartStroke = !on ? DIM : (state.liked ? GREEN : WHITE);
      return svgToDataUrl(card(
        '<path d="M36 52s-16-10.2-16-21.6A9 9 0 0 1 36 25a9 9 0 0 1 16 5.4C52 41.8 36 52 36 52z" fill="' + heartFill + '" stroke="' + heartStroke + '" stroke-width="3.2" stroke-linejoin="round"/>'
      ));
    }

    case 'com.soranix.streamdock.shuffle': {
      const col = !on ? DIM : (state.shuffle ? GREEN : '#7A7A86');
      return svgToDataUrl(card(
        '<path d="M18 25h10l16 22h10M18 47h10l16-22h10" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="49,20 55,25 49,30" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="49,42 55,47 49,52" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'
      ));
    }

    case 'com.soranix.streamdock.repeat': {
      const active = on && state.repeat > 0;
      const col = !on ? DIM : (active ? GREEN : '#7A7A86');
      const one = on && state.repeat === 2
        ? '<text x="36" y="40.5" font-family="Arial" font-size="13" font-weight="bold" fill="' + col + '" text-anchor="middle">1</text>'
        : '';
      return svgToDataUrl(card(
        '<path d="M22 28a10 10 0 0 1 10-10h18M50 44a10 10 0 0 1-10 10H22" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round"/>' +
        '<polyline points="45,13 51,18 45,23" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="27,49 21,54 27,59" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        one
      ));
    }

    case 'com.soranix.streamdock.volup': {
      const hasVol = on && typeof state.vol === 'number';
      const dy = hasVol ? -4 : 0;
      const pct = hasVol
        ? '<text x="36" y="61" font-family="Arial" font-size="11" font-weight="bold" fill="' + GREEN + '" text-anchor="middle">' + state.vol + '%</text>'
        : '';
      return svgToDataUrl(card(
        '<g transform="translate(0,' + dy + ')">' +
        '<polygon points="16,30 25,30 35,21 35,51 25,42 16,42" fill="' + main + '"/>' +
        '<path d="M43 36h13M49.5 29.5v13" stroke="' + acc + '" stroke-width="4.2" stroke-linecap="round"/>' +
        '</g>' + pct
      ));
    }

    case 'com.soranix.streamdock.voldown': {
      const hasVol = on && typeof state.vol === 'number';
      const dy = hasVol ? -4 : 0;
      const pct = hasVol
        ? '<text x="36" y="61" font-family="Arial" font-size="11" font-weight="bold" fill="' + GREEN + '" text-anchor="middle">' + state.vol + '%</text>'
        : '';
      return svgToDataUrl(card(
        '<g transform="translate(0,' + dy + ')">' +
        '<polygon points="16,30 25,30 35,21 35,51 25,42 16,42" fill="' + main + '"/>' +
        '<path d="M43 36h13" stroke="' + acc + '" stroke-width="4.2" stroke-linecap="round"/>' +
        '</g>' + pct
      ));
    }

    case 'com.soranix.streamdock.mute': {
      const spk = !on ? DIM : (state.vol === 0 ? '#7A7A86' : WHITE);
      const xCol = on ? RED : DIM;
      return svgToDataUrl(card(
        '<polygon points="16,30 25,30 35,21 35,51 25,42 16,42" fill="' + spk + '"/>' +
        '<path d="M43 29l13 14M56 29L43 43" stroke="' + xCol + '" stroke-width="4" stroke-linecap="round"/>'
      ));
    }

    case 'com.soranix.streamdock.seekback':
      return svgToDataUrl(card(
        '<polygon points="34,20 15,31 34,42" fill="' + main + '"/>' +
        '<polygon points="52,20 33,31 52,42" fill="' + acc + '"/>' +
        '<text x="36" y="59" font-family="Arial" font-size="13" font-weight="bold" fill="' + main + '" text-anchor="middle">-15s</text>'
      ));

    case 'com.soranix.streamdock.seekfwd':
      return svgToDataUrl(card(
        '<polygon points="20,20 39,31 20,42" fill="' + acc + '"/>' +
        '<polygon points="38,20 57,31 38,42" fill="' + main + '"/>' +
        '<text x="36" y="59" font-family="Arial" font-size="13" font-weight="bold" fill="' + main + '" text-anchor="middle">+15s</text>'
      ));

    case 'com.soranix.streamdock.playliked':
      return svgToDataUrl(card(
        '<path d="M33 52s-14-9-14-19.2A8 8 0 0 1 33 28a8 8 0 0 1 14 4.8C47 43 33 52 33 52z" fill="' + acc + '"/>' +
        '<polygon points="46,38 59,46 46,54" fill="' + main + '"/>'
      ));

    case 'com.soranix.streamdock.cover':
      if (on && state.coverDataUrl) return null;
      return svgToDataUrl(card(
        '<rect x="17" y="17" width="38" height="38" rx="6" fill="#1B1B22" stroke="' + DIM + '" stroke-width="2.5"/>' +
        '<circle cx="30" cy="30" r="4.5" fill="' + DIM2 + '"/>' +
        '<path d="M21 48l11-11 7 7 5-5 7 9" fill="none" stroke="' + DIM + '" stroke-width="2.6" stroke-linejoin="round"/>'
      ));

    case 'com.soranix.streamdock.title': {
      if (!on) {
        return svgToDataUrl(card(
          '<text x="36" y="40" font-family="monospace" font-size="13" font-weight="bold" fill="' + DIM + '" text-anchor="middle">ABC</text>'
        ));
      }
      const base = state.trackText || 'Soranix';
      const full = base + '   ***   ';
      const visible = base.length > 10
        ? (full + full).slice(marqueeOffset % full.length, (marqueeOffset % full.length) + 10)
        : base;
      return svgToDataUrl(card(
        '<text x="36" y="40" font-family="monospace" font-size="11" font-weight="bold" fill="' + GREEN + '" text-anchor="middle">' + escXml(visible) + '</text>'
      ));
    }

    case 'com.soranix.streamdock.time':
      if (!on) {
        return svgToDataUrl(card(
          '<text x="36" y="40" font-family="monospace" font-size="12" font-weight="bold" fill="' + DIM + '" text-anchor="middle">01:24</text>'
        ));
      }
      return svgToDataUrl(card(
        '<text x="36" y="34" font-family="monospace" font-size="14" font-weight="bold" fill="' + GREEN + '" text-anchor="middle">' + fmtSec(state.curSec) + '</text>' +
        '<text x="36" y="49" font-family="monospace" font-size="11" fill="#7A7A86" text-anchor="middle">/ ' + fmtSec(state.durSec) + '</text>'
      ));

    case 'com.soranix.streamdock.provider':
      if (!on) {
        return svgToDataUrl(card(
          '<circle cx="29" cy="36" r="12" fill="' + DIM + '"/>' +
          '<polygon points="46,21 48.5,29 55,25 51,32 58,35 50.5,37 53,45 46,39 42,50 43,38 34,42 41,34 33,31 42,30" fill="' + DIM2 + '"/>'
        ));
      }
      return null;

    default:
      return null;
  }
}

module.exports = { renderThemedIcon };