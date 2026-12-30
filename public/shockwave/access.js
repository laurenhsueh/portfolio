// Asking for the camera and microphone, and what to tell people when a browser, an app, or the computer itself says no.

/** Which browser and device this is. Only used to pick the right instructions, never to turn features on or off. */
export function where(ua = navigator.userAgent, touch = navigator.maxTouchPoints, installed = !!navigator.standalone) {
  const ios = /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && touch > 1, android = /Android/.test(ua);   // iPads say they are Macs
  const system = ios ? 'ios' : android ? 'android' : /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'mac' : 'other';
  // Pages opened inside another app run in that app's own small browser, which often can't use the camera.
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Threads|Barcelona|TikTok|musical_ly|Bytedance|Snapchat|\bLine\/|Twitter|LinkedInApp|Pinterest|MicroMessenger|GSA\/|Discord|; wv\)/i.test(ua) || ios && !installed && !/Safari\//.test(ua);
  const browser = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /OPR\/|OPiOS|OPT\//.test(ua) ? 'Opera' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'your browser';
  return { system, inApp, browser, phone: ios || android };
}

/** What to do about a "no". why: 'app', 'system' (the phone or computer is blocking the browser), or 'site'. */
export function help(why, { system, browser, phone }) {
  const b = browser, reload = 'Reload this page.';
  if (why === 'app') { const to = system === 'ios' ? 'Safari' : 'Chrome'; return { title: `Open in ${to}`, act: 'Copy link', steps: ["This app's browser is blocking the camera.", 'Tap the menu, then "Open in browser."', `Or copy the link and paste it in ${to}.`] }; }
  if (system === 'ios' && (why === 'system' || b !== 'Safari')) return { act: 'Reload', steps: ['Open the Settings app, tap Apps, then ' + b + '.', 'Allow Camera and Microphone.', 'Come back and reload this page.'] };
  if (system === 'ios') return { act: 'Reload', steps: ['Tap the page icon next to the web address.', 'Find the website settings. Allow Camera and Microphone.', reload] };
  if (system === 'android') return why === 'system' ? { act: 'Try again', steps: [`Open your phone's Settings, then Apps, then ${b}.`, 'Tap Permissions. Allow Camera and Microphone.', 'Come back and try again.'] }
    : { act: 'Try again', steps: ['Tap the icon next to the web address.', 'Tap Permissions. Allow Camera and Microphone.', 'Come back here and try again.'] };
  if (why === 'system' && system === 'mac') return { act: 'Reload', steps: ['Open System Settings, then Privacy & Security.', `Turn on ${b} under Camera and Microphone.`, `Quit ${b}, then open this page again.`] };
  if (why === 'system' && system === 'windows') return { act: 'Try again', steps: ['Open Windows Settings, then Privacy & security.', 'Turn on Camera and Microphone, including for desktop apps.', 'Come back here and try again.'] };
  if (b === 'Safari') return { act: 'Reload', steps: ['In the menu bar, open Safari, then "Settings for laurenhsueh.com."', 'Set Camera and Microphone to Allow.', reload] };
  if (b === 'Firefox') return { act: 'Try again', steps: ['Click the camera icon next to the web address.', 'Remove the block on the camera and microphone.', 'Come back here and try again.'] };
  return { act: 'Try again', steps: ['Click the icon next to the web address.', 'Turn on Camera and Microphone.', 'Come back here and try again.'] };
}

/** 'granted', 'denied', 'prompt', or null when the browser won't say. Some never answer, so it doesn't wait long. */
export async function permission(name) {
  try { return await Promise.race([navigator.permissions.query({ name }).then((p) => p.state), new Promise((r) => setTimeout(r, 600, null))]); } catch { return null; }
}

const VIDEO = { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: where().phone ? 30 : 60 } };   // phones have one graphics chip for everything, so they track at the speed the style model learned from
// Phone call clean-up would strip the music out, so it is all switched off.
const SOUND = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
const refused = (e) => e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'PermissionDeniedError';

/**
 * Opens the camera and microphone with one question, and keeps both. Asking twice makes iPhones ask twice, or refuse.
 * If only the microphone is the problem, the camera opens without it. Returns { video, sound }, where sound may be null.
 */
export async function open(again = false) {
  const media = navigator.mediaDevices; if (!media?.getUserMedia) throw Object.assign(new Error('No camera access'), { name: 'NoCameraAccess' });
  const camera = async () => { try { return await media.getUserMedia({ video: VIDEO }); } catch (e) { if (refused(e) || e.name === 'NotFoundError') throw e; return await media.getUserMedia({ video: true }); } };   // some cameras refuse the size, so take whatever they have
  let s;
  if (await permission('microphone') === 'denied') s = await camera();
  else try { s = await media.getUserMedia({ video: VIDEO, audio: SOUND }); } catch (e) {
    if (refused(e)) { const [c, m] = await Promise.all([permission('camera'), permission('microphone')]); if (c === 'denied' || c !== 'granted' && m !== 'denied' && !again) throw e; }   // they said no to the camera: don't ask again right away
    s = await camera();
  }
  const track = s.getAudioTracks()[0]; if (track) s.removeTrack(track);
  return { video: s, sound: track ? new MediaStream([track]) : null };
}
