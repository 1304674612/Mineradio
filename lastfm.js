/**
 * Mineradio Last.fm Scrobbler
 *
 * Usage from main process:
 *   const lastfm = require('./lastfm');
 *   lastfm.configure(apiKey, secret, sessionKey);
 *   lastfm.scrobble({ artist: 'Radiohead', track: 'Creep', album: 'Pablo Honey' });
 *
 * API endpoints (auto-registered on server):
 *   GET  /api/lastfm/auth-url   → returns Last.fm auth URL
 *   GET  /api/lastfm/callback   → Last.fm callback, exchanges token for session
 *   GET  /api/lastfm/status     → returns { connected, username }
 *   POST /api/lastfm/scrobble   → scrobble a track
 *   POST /api/lastfm/nowplaying → update "now playing"
 */

const crypto = require('crypto');
const https = require('https');

const LASTFM_API = 'ws.audioscrobbler.com';
const API_VERSION = '2.0';

let apiKey = '';
let secret = '';
let sessionKey = '';
let username = '';

function md5(s) {
  return crypto.createHash('md5').update(s, 'utf8').digest('hex');
}

function apiSig(params) {
  const keys = Object.keys(params).sort();
  let raw = '';
  for (const k of keys) {
    if (k === 'format') continue;
    raw += k + params[k];
  }
  raw += secret;
  return md5(raw);
}

function apiCall(method, params = {}) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams({
      method,
      api_key: apiKey,
      format: 'json',
      ...params,
    });
    qs.append('api_sig', apiSig(Object.fromEntries(qs)));
    if (sessionKey) qs.set('sk', sessionKey);

    const url = `/2.0/?${qs.toString()}`;
    https.get({ hostname: LASTFM_API, path: url }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Last.fm parse error: ${data.slice(0, 200)}`));
        }
      });
    }).on('error', reject);
  });
}

function configure(key, sec, sk, user) {
  apiKey = key || '';
  secret = sec || '';
  sessionKey = sk || '';
  username = user || '';
}

async function getAuthUrl() {
  if (!apiKey) throw new Error('Last.fm API key not configured');
  // Last.fm web auth: redirect user to this URL, they authorize, Last.fm calls back
  return `https://www.last.fm/api/auth/?api_key=${apiKey}&cb=${encodeURIComponent('mineradio://lastfm-callback')}`;
}

async function getSession(token) {
  const res = await apiCall('auth.getSession', { token });
  if (res.session) {
    sessionKey = res.session.key;
    username = res.session.name;
    return { sessionKey, username };
  }
  throw new Error(res.message || 'Last.fm auth failed');
}

async function scrobble(track, timestamp = Math.floor(Date.now() / 1000)) {
  if (!sessionKey) return false;
  const params = {
    artist: track.artist || 'Unknown',
    track: track.title || 'Unknown',
    timestamp: String(timestamp),
  };
  if (track.album) params.album = track.album;
  const res = await apiCall('track.scrobble', params);
  return !res.error;
}

async function updateNowPlaying(track) {
  if (!sessionKey) return false;
  const params = { artist: track.artist || 'Unknown', track: track.title || 'Unknown' };
  if (track.album) params.album = track.album;
  const res = await apiCall('track.updateNowPlaying', params);
  return !res.error;
}

function getStatus() {
  return { connected: !!sessionKey, username: username || null };
}

module.exports = {
  configure,
  getAuthUrl,
  getSession,
  scrobble,
  updateNowPlaying,
  getStatus,
};
