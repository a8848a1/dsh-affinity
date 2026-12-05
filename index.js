/**
 * dsh-affinity —— 好感度 & 心情（独立 Host 插件）
 *
 * 数据来源：SurfCore 桥接写入的
 *   ~/.dsh/surfcore/characters/<当前角色>/affinity.json
 *
 * 本插件不重复实现好感度算法：运行时从 SurfCore 仓库动态加载 src/affinity.js，
 * 读同一份状态、同一套等级/心情口径。这样桥接写、设置页读，永远不会两套算法。
 *
 * 页面开关写 QQ 的 config.json（socialV2.affinity），与桥接读取的来源一致；
 * 保存后需要重启 QQ 桥接才生效。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

export const name = 'dsh-affinity';
export const inject = ['webServer'];

const HOME = process.env.USERPROFILE || os.homedir();
const DSH_HOME = process.env.DSH_HOME || path.join(HOME, '.dsh');
const SURFCORE_DIR = path.join(DSH_HOME, 'surfcore');
const CHARACTERS_DIR = path.join(SURFCORE_DIR, 'characters');
const CURRENT_FILE = path.join(CHARACTERS_DIR, 'current.json');

const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  includeOwner: true,
  injectPrompt: true,
  allowAiAdjust: true,
  maxPeople: 40,
  maxDays: 0,
});

function clamp(n, min, max) {
  const x = Number(n);
  if (!Number.isFinite(x)) return min;
  return Math.min(max, Math.max(min, x));
}

function readJson(file, fallback = null) {
  try {
    let text = fs.readFileSync(file, 'utf8');
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, file);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch {}
    throw error;
  }
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function currentCharacter() {
  const raw = readJson(CURRENT_FILE, null);
  if (!raw || !raw.id) return null;
  const id = String(raw.id);
  const dir = path.join(CHARACTERS_DIR, id);
  if (!fs.existsSync(dir)) return null;
  return { id, name: String(raw.name || id) };
}

function affinityFile() {
  const cur = currentCharacter();
  return cur ? path.join(CHARACTERS_DIR, cur.id, 'affinity.json') : path.join(SURFCORE_DIR, 'affinity.json');
}

/** 找 SurfCore 仓库根：环境变量、profile 里的 surfcore 插件链接、默认 ~/surfcore。 */
function qqRoot() {
  const candidates = [
    process.env.SURFCORE_QQBOT_ROOT,
    process.env.SURFCORE_ROOT,
    path.join(DSH_HOME, 'plugins', 'surfcore'),
    path.join(HOME, 'surfcore'),
  ].filter(Boolean);
  const looksRight = (root) => Boolean(root)
    && fs.existsSync(path.join(root, 'src', 'affinity.js'))
    && fs.existsSync(path.join(root, 'config.json'));
  for (const candidate of candidates) {
    try {
      const real = fs.realpathSync(candidate);
      if (looksRight(real)) return real;
      const parent = path.resolve(real, '..', '..');
      if (looksRight(parent)) return parent;
    } catch {}
  }
  return '';
}

let corePromise = null;
function loadCore() {
  if (!corePromise) {
    corePromise = (async () => {
      const root = qqRoot();
      if (!root) return null;
      const file = path.join(root, 'src', 'affinity.js');
      if (!fs.existsSync(file)) return null;
      // 插件热重载时 DSH 进程里的 ESM 缓存不会自动失效：用 mtime 做 cache bust。
      const version = Math.round(fs.statSync(file).mtimeMs);
      return import(`${pathToFileURL(file).href}?v=${version}`);
    })().catch(() => null);
  }
  return corePromise;
}

function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    enabled: src.enabled !== false,
    includeOwner: src.includeOwner !== false,
    injectPrompt: src.injectPrompt !== false,
    allowAiAdjust: src.allowAiAdjust !== false,
    maxPeople: Math.round(clamp(src.maxPeople ?? DEFAULT_CONFIG.maxPeople, 5, 200)),
    maxDays: Math.round(clamp(src.maxDays ?? 0, 0, 3650)),
  };
}

function readConfig() {
  const root = qqRoot();
  if (!root) return normalizeConfig(null);
  const cfg = readJson(path.join(root, 'config.json'), {}) ?? {};
  return normalizeConfig(cfg.socialV2?.affinity);
}

function saveConfig(patch) {
  const root = qqRoot();
  if (!root) {
    throw Object.assign(new Error('找不到 SurfCore 的 config.json'), {
      code: 'AFFINITY_ROOT_MISSING',
      hint: '确认 SurfCore 插件已安装并链接到仓库（~/.dsh/plugins/surfcore），或设置 SURFCORE_QQBOT_ROOT',
    });
  }
  const file = path.join(root, 'config.json');
  const current = readJson(file, null);
  if (!current || typeof current !== 'object' || Array.isArray(current)) {
    throw Object.assign(new Error('QQ config.json 读取失败或格式不对'), {
      code: 'AFFINITY_CONFIG_UNREADABLE',
      hint: '检查 SurfCore 仓库根目录的 config.json 是否是合法 JSON',
    });
  }
  const clean = {};
  for (const key of ['enabled', 'injectPrompt', 'allowAiAdjust', 'includeOwner']) {
    if (patch[key] !== undefined) clean[key] = patch[key] === true;
  }
  if (!Object.keys(clean).length) {
    throw Object.assign(new Error('没有可保存的开关'), {
      code: 'AFFINITY_CONFIG_EMPTY',
      hint: '可用字段：enabled / injectPrompt / allowAiAdjust / includeOwner',
    });
  }
  let backup = '';
  try {
    backup = path.join(SURFCORE_DIR, 'backups', `qq-config-affinity-${stamp()}.json`);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.copyFileSync(file, backup);
  } catch {
    backup = '';
  }
  const next = {
    ...current,
    socialV2: {
      ...(current.socialV2 && typeof current.socialV2 === 'object' ? current.socialV2 : {}),
      affinity: {
        ...(current.socialV2?.affinity && typeof current.socialV2.affinity === 'object' ? current.socialV2.affinity : {}),
        ...clean,
      },
    },
  };
  writeJsonAtomic(file, next);
  return { backup, config: normalizeConfig(next.socialV2.affinity) };
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(data);
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > limit) {
        fail(Object.assign(new Error('请求体过大'), { code: 'AFFINITY_BODY_LARGE', hint: '只提交一个小对象，例如 {patch:{injectPrompt:false}}' }));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) { resolve({}); return; }
      try { resolve(JSON.parse(text)); } catch {
        reject(Object.assign(new Error('请求体不是合法 JSON'), { code: 'AFFINITY_BAD_JSON', hint: '提交 {patch:{enabled:true}} 这样的 JSON' }));
      }
    });
    req.on('error', () => fail(Object.assign(new Error('请求体读取失败'), { code: 'AFFINITY_BODY_FAILED', hint: '刷新页面后重试' })));
    req.on('aborted', () => fail(Object.assign(new Error('请求体读取中断'), { code: 'AFFINITY_BODY_ABORTED', hint: '刷新页面后重试' })));
  });
}

async function stateView() {
  const config = readConfig();
  const character = currentCharacter();
  const core = await loadCore();
  if (!core) {
    return {
      ok: false,
      code: 'AFFINITY_CORE_MISSING',
      error: '找不到 SurfCore 的 src/affinity.js',
      hint: '本插件需要 SurfCore 仓库/桥接：确认 SurfCore 已安装并启用，或设置 SURFCORE_QQBOT_ROOT',
      character,
      config,
    };
  }
  const state = core.readAffinityState();
  const now = Date.now();
  if (!state.seededAt) {
    try {
      core.seedFromInbox(state, { config });
      core.refreshAffinityState(state, { now, config });
      core.saveAffinityState(state, { now, config });
    } catch {
      // 回填失败不影响读取：返回空状态，页面会显示「还没有私聊好友」。
    }
  } else {
    core.refreshAffinityState(state, { now, config });
  }
  const view = core.affinityView(state, { now, config });
  return { ...view, config };
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/dsh-affinity/api',
    handler: async (req, res) => {
      try {
        const base = `http://${String(req.headers?.host || '127.0.0.1')}`;
        const url = new URL(String(req.url || '/'), base);
        const sub = url.pathname.replace(/^\/dsh-affinity\/api/, '') || '/';
        if (req.method === 'GET' && (sub === '/state' || sub === '/')) {
          sendJson(res, 200, await stateView());
          return;
        }
        if (req.method === 'GET' && sub === '/klines') {
          const personId = String(url.searchParams.get('person') || '').trim();
          const days = Number(url.searchParams.get('days')) || 30;
          const core = await loadCore();
          if (!core || typeof core.buildDailyKlines !== 'function') {
            sendJson(res, 409, {
              ok: false,
              code: 'AFFINITY_CORE_MISSING',
              error: 'SurfCore 核心没有 buildDailyKlines',
              hint: '确认 SurfCore 的 src/affinity.js 已更新（本插件需要按天曲线数据）',
            });
            return;
          }
          const state = core.readAffinityState();
          const result = core.buildDailyKlines(state, personId, { days, now: Date.now() });
          sendJson(res, result.ok ? 200 : 404, result);
          return;
        }
        if (req.method === 'POST' && sub === '/config') {
          const body = await readBody(req);
          const patch = body && typeof body.patch === 'object' && !Array.isArray(body.patch) ? body.patch : null;
          if (!patch) {
            sendJson(res, 400, { ok: false, code: 'AFFINITY_CONFIG_EMPTY', error: '缺少 patch', hint: '提交 {patch:{enabled:true}}' });
            return;
          }
          const saved = saveConfig(patch);
          sendJson(res, 200, {
            ok: true,
            config: saved.config,
            restartRequired: true,
            hint: '开关已写入 QQ config.json；重启 QQ 桥接后生效。',
            backup: saved.backup,
          });
          return;
        }
        sendJson(res, 404, {
          ok: false,
          code: 'AFFINITY_NOT_FOUND',
          error: '未知接口',
          hint: 'GET /dsh-affinity/api/state 或 POST /dsh-affinity/api/config',
        });
      } catch (error) {
        const status = error?.code === 'AFFINITY_ROOT_MISSING' ? 409 : error?.code === 'AFFINITY_BAD_JSON' ? 400 : 500;
        sendJson(res, status, {
          ok: false,
          code: error?.code || 'AFFINITY_FAILED',
          error: String(error?.message ?? error),
          hint: error?.hint || '稍后重试；若持续失败，检查 SurfCore 是否已安装/运行',
        });
      }
    },
  }), 'dsh-affinity: /dsh-affinity/api');
}
