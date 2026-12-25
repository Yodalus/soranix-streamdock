let websocket = null;
let uuid = null;
let settings = {};

function connectElgatoStreamDeckSocket(inPort, inUUID, inRegisterEvent, inInfo, inActionInfo) {
  uuid = inUUID;
  try { settings = JSON.parse(inActionInfo).payload.settings || {}; } catch (e) { settings = {}; }
  document.getElementById('exe').value = settings.soranixPath || '';
  websocket = new WebSocket('ws://127.0.0.1:' + inPort);
  websocket.onopen = () => {
    websocket.send(JSON.stringify({ event: inRegisterEvent, uuid: uuid }));
    websocket.send(JSON.stringify({ event: 'getSettings', context: uuid }));
  };
  websocket.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.event === 'didReceiveSettings') {
      settings = (msg.payload && msg.payload.settings) || {};
      document.getElementById('exe').value = settings.soranixPath || '';
    } else if (msg.event === 'sendToPropertyInspector' && msg.payload && msg.payload.soranixPath) {
      settings.soranixPath = msg.payload.soranixPath;
      document.getElementById('exe').value = settings.soranixPath;
      sendSettings();
    }
  };
  document.getElementById('exe').addEventListener('input', () => { settings.soranixPath = document.getElementById('exe').value; sendSettings(); });
  document.getElementById('browse').addEventListener('click', () => {
    if (websocket && websocket.readyState === 1) {
      websocket.send(JSON.stringify({ event: 'sendToPlugin', context: uuid, action: 'com.soranix.streamdock.launch', payload: { pickSoranix: true } }));
    }
  });
}
function sendSettings() {
  if (websocket && websocket.readyState === 1) {
    websocket.send(JSON.stringify({ event: 'setSettings', context: uuid, payload: settings }));
  }
}
