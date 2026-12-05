/**
 * dsh-affinity —— 浏览器半端（设置 → 好感度）
 *
 * client bundle 是自注册脚本（与 dsh-qzone / dsh-free-search 同一约定）：
 *   window.__ModuleLoader__.load({ id, factory })
 * 往 settings.section 槽位注册一项，label 就是左侧导航那一行。
 */
window.__ModuleLoader__.load({
  id: 'dsh-affinity',
  factory: (require) => {
    const React = require('react');
    const h = React.createElement;
    const API = '/dsh-affinity/api';

    const asJson = async (res) => {
      let body = null;
      try { body = await res.json(); } catch {}
      if (!res.ok) {
        const err = new Error(body?.error || `HTTP ${res.status}`);
        err.code = body?.code || '';
        err.hint = body?.hint || '';
        throw err;
      }
      if (body && body.ok === false) {
        const err = new Error(body.error || '接口返回失败');
        err.code = body.code || '';
        err.hint = body.hint || '';
        throw err;
      }
      return body;
    };
    const jget = (p) => fetch(API + p, { credentials: 'same-origin' }).then(asJson);
    const jpost = (p, body) => fetch(API + p, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(asJson);

    const CSS = `
[data-aff-page]{display:flex;flex-direction:column;gap:12px;padding:2px 2px 12px;max-width:760px}
[data-aff-head]{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}
[data-aff-mood-emoji]{font-size:38px;line-height:1}
[data-aff-title]{margin:0;font-size:15px;font-weight:600}
[data-aff-note]{font-size:12px;opacity:.65;line-height:1.6}
[data-aff-warn]{font-size:12px;line-height:1.6;color:#c05555}
[data-aff-card]{border:1px solid rgba(128,128,128,.22);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
[data-aff-row]{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
[data-aff-badge]{font-size:10.5px;border:1px solid rgba(128,128,128,.35);border-radius:999px;padding:1px 8px;opacity:.85}
[data-aff-badge][data-tone="ok"]{border-color:rgba(80,180,120,.6);color:#3f9d6a}
[data-aff-badge][data-tone="warn"]{border-color:rgba(214,137,16,.6);color:#b07a18}
[data-aff-badge][data-tone="bad"]{border-color:rgba(210,90,90,.6);color:#c05555}
[data-aff-meter-head]{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px}
[data-aff-meter]{height:8px;border-radius:999px;background:rgba(127,127,127,.18);overflow:hidden;margin:4px 0 8px}
[data-aff-meter]>i{display:block;height:100%;border-radius:inherit;background:var(--dsh-accent,#4b6bfb);transition:width .25s ease}
[data-aff-meter][data-tone="ok"]>i{background:#3f9d6a}
[data-aff-meter][data-tone="warn"]>i{background:#d68910}
[data-aff-meter][data-tone="bad"]>i{background:#c05555}
[data-aff-btn]{font-size:12.5px;padding:6px 12px;border-radius:8px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;cursor:pointer}
[data-aff-btn]:disabled{opacity:.45;cursor:not-allowed}
[data-aff-btn][data-primary]{background:var(--dsh-accent,#4b6bfb);border-color:transparent;color:#fff}
[data-aff-input]{min-width:180px;flex:1 1 200px;border-radius:8px;border:1px solid rgba(128,128,128,.3);background:rgba(128,128,128,.06);color:inherit;font-size:12.5px;padding:6px 9px;font-family:inherit}
[data-aff-table]{width:100%;border-collapse:collapse;font-size:12px}
[data-aff-table] th,[data-aff-table] td{text-align:left;padding:7px 6px;border-bottom:.5px solid rgba(128,128,128,.18);vertical-align:top}
[data-aff-table] th{opacity:.6;font-weight:500;font-size:11px}
[data-aff-err]{border:1px solid rgba(210,90,90,.45);border-radius:10px;padding:10px 12px;font-size:12.5px;line-height:1.6;color:#c05555}
[data-aff-hint]{font-size:11.5px;opacity:.7;line-height:1.6}
[data-aff-check]{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:6px 0;border-bottom:.5px dashed rgba(128,128,128,.16)}
[data-aff-check]:last-child{border-bottom:none}
[data-aff-name]{font-weight:600}
[data-aff-small]{font-size:11px;opacity:.6}
[data-aff-scroll]{max-height:440px;overflow:auto}
[data-aff-select]{border-radius:8px;border:1px solid rgba(128,128,128,.3);background:transparent;color:inherit;font-size:12.5px;padding:5px 8px;max-width:180px}
[data-aff-range]{display:flex;gap:6px;align-items:center;margin-left:auto}
[data-aff-btn][data-active="1"]{border-color:var(--dsh-accent,#4b6bfb);color:var(--dsh-accent,#4b6bfb);font-weight:600}
[data-aff-chart-box]{width:100%;overflow:hidden}
[data-aff-chart-box] svg{display:block;width:100%;height:auto;color:inherit}
[data-aff-legend]{display:flex;gap:12px;align-items:center;font-size:11px;opacity:.65;flex-wrap:wrap}
[data-aff-tier-list]{display:flex;flex-direction:column;gap:4px;margin-top:4px}
[data-aff-tier]{display:grid;grid-template-columns:86px 1fr;gap:8px;font-size:11.5px;line-height:1.55;padding:4px 6px;border-radius:6px}
[data-aff-tier][data-active="1"]{background:rgba(127,127,127,.10);outline:1px solid rgba(128,128,128,.25)}
[data-aff-tier-label]{font-weight:600;white-space:nowrap}
`;

    const levelTone = (score) => (score >= 75 ? 'ok' : score < 30 ? 'bad' : '');

    const PERSONA_LEVELS = [
      { key: 'special', min: 90, label: '特别' },
      { key: 'close', min: 75, label: '亲近' },
      { key: 'familiar', min: 60, label: '熟悉' },
      { key: 'known', min: 40, label: '认识' },
      { key: 'seen', min: 20, label: '眼熟' },
      { key: 'stranger', min: 0, label: '陌生' },
    ];
    const PERSONA_TIERS = {
      stranger: '礼貌、保持距离；不主动开暧昧玩笑，不装熟。',
      seen: '可以正常搭话，但别太热络；对方主动时再回应。',
      known: '正常相处，可以开玩笑；不用刻意客气，也别过度亲密。',
      familiar: '放松一点，可以主动接话、关心对方；允许轻松的打趣。',
      close: '把对方当亲近的人：主动关心、记得细节，可以撒娇/示弱，但别越界。',
      special: '把对方当特别的人：更主动、更依赖，允许专属称呼和更私密的话；仍然尊重边界。',
    };

    function rel(ms) {
      const t = Number(ms) || 0;
      if (!t) return '—';
      const d = Date.now() - t;
      if (d < 60000) return '刚刚';
      if (d < 3600000) return `${Math.floor(d / 60000)} 分钟前`;
      if (d < 86400000) return `${Math.floor(d / 3600000)} 小时前`;
      if (d < 7 * 86400000) return `${Math.floor(d / 86400000)} 天前`;
      return new Date(t).toLocaleString('zh-CN', { hour12: false }).slice(5, 16);
    }

    function Meter({ value, tone, label, hint }) {
      const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
      return h('div', null,
        h('div', { 'data-aff-meter-head': '' },
          h('span', null, label, hint ? h('span', { 'data-aff-small': '' }, ` · ${hint}`) : null),
          h('b', null, String(v))),
        h('div', { 'data-aff-meter': '', 'data-tone': tone || '' },
          h('i', { style: { width: `${v}%` } })));
    }

    // 每日好感度曲线：取每天收盘分（c.close）做平滑曲线，底部保留当天聊天条数的细柱。
    // 开始按天记录之前的日期是回放估算（estimated），用虚线段 + 空心点区分。
    function TrendChart({ data }) {
      const candles = Array.isArray(data?.candles) ? data.candles : [];
      if (!candles.length) return h('div', { 'data-aff-note': '' }, '还没有日线数据。');
      const W = 760;
      const H = 300;
      const padL = 42;
      const padR = 16;
      const padT = 16;
      const padB = 46;
      const volH = 34;
      const priceH = H - padT - padB - volH - 20;
      const pts = candles.map((c) => ({
        date: c.date,
        close: Number(c.close) || 0,
        volume: Number(c.volume) || 0,
        estimated: Boolean(c.estimated),
        x: 0,
        y: 0,
      }));
      let max = Math.max(...pts.map((p) => p.close));
      let min = Math.min(...pts.map((p) => p.close));
      if (!(max > min)) { max += 1; min -= 1; }
      const pad = Math.max(1, (max - min) * 0.12);
      max += pad;
      min = Math.max(0, min - pad);
      const step = (W - padL - padR) / pts.length;
      const y = (v) => padT + (max - v) / (max - min) * priceH;
      const baseY = padT + priceH;
      pts.forEach((p, i) => {
        p.x = padL + step * (i + 0.5);
        p.y = y(p.close);
      });
      // Catmull-Rom → 三次贝塞尔，分段生成，便于把估算段画成虚线。
      const seg = (i) => {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const k = 1 / 6;
        const c1x = p1.x + (p2.x - p0.x) * k;
        const c1y = p1.y + (p2.y - p0.y) * k;
        const c2x = p2.x - (p3.x - p1.x) * k;
        const c2y = p2.y - (p3.y - p1.y) * k;
        return `M${p1.x},${p1.y} C${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
      };
      const linePath = pts.length === 1
        ? `M${pts[0].x},${pts[0].y}`
        : pts.slice(0, -1).map((_, i) => seg(i)).join(' ');
      const areaPath = pts.length > 1
        ? `${linePath} L${pts[pts.length - 1].x},${baseY} L${pts[0].x},${baseY} Z`
        : null;
      const vmax = Math.max(1, ...pts.map((p) => p.volume));
      const volTop = baseY + 20;
      const volY = (v) => volTop + (1 - v / vmax) * volH;
      const barW = Math.max(2, Math.min(14, step * 0.5));
      const ticks = [0, 1, 2, 3, 4].map((i) => min + (max - min) * i / 4);
      const dateEvery = Math.max(1, Math.ceil(pts.length / 6));
      const showDots = pts.length <= 31;
      return h('div', { 'data-aff-chart-box': '' },
        h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '每日好感度曲线' },
          h('defs', null,
            h('linearGradient', { id: 'dsh-aff-area', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '0%', stopColor: 'var(--dsh-accent,#4b6bfb)', stopOpacity: 0.28 }),
              h('stop', { offset: '100%', stopColor: 'var(--dsh-accent,#4b6bfb)', stopOpacity: 0.02 }))),
          h('g', null, ticks.map((t, i) => h('g', { key: `t${i}` },
            h('line', { x1: padL, x2: W - padR, y1: y(t), y2: y(t), stroke: 'rgba(128,128,128,.16)', strokeWidth: 1 }),
            h('text', { x: padL - 6, y: y(t) + 3, textAnchor: 'end', fill: 'currentColor', opacity: 0.55, fontSize: 9 }, String(Math.round(t)))))),
          areaPath ? h('path', { d: areaPath, fill: 'url(#dsh-aff-area)', stroke: 'none' }) : null,
          h('line', { x1: padL, x2: W - padR, y1: volTop - 4, y2: volTop - 4, stroke: 'rgba(128,128,128,.18)' }),
          pts.map((p) => (p.volume > 0 ? h('rect', {
            key: `v${p.date}`,
            x: p.x - barW / 2,
            y: volY(p.volume),
            width: barW,
            height: Math.max(1, volTop + volH - volY(p.volume)),
            fill: 'var(--dsh-accent,#4b6bfb)',
            opacity: p.estimated ? 0.12 : 0.3,
            rx: 1,
          }) : null)),
          pts.slice(0, -1).map((p, i) => {
            const estimated = p.estimated || pts[i + 1].estimated;
            return h('path', {
              key: `s${p.date}`,
              d: seg(i),
              fill: 'none',
              stroke: 'var(--dsh-accent,#4b6bfb)',
              strokeWidth: 2,
              strokeLinecap: 'round',
              opacity: estimated ? 0.55 : 1,
              strokeDasharray: estimated ? '4 4' : undefined,
            });
          }),
          showDots ? pts.map((p) => h('circle', {
            key: `d${p.date}`,
            cx: p.x, cy: p.y, r: 2.2,
            fill: p.estimated ? 'none' : 'var(--dsh-accent,#4b6bfb)',
            stroke: 'var(--dsh-accent,#4b6bfb)',
            strokeWidth: 1,
            opacity: p.estimated ? 0.7 : 1,
          }, h('title', null,
            `${p.date}${p.estimated ? '（估算）' : ''}\n好感 ${p.close}\n聊天 ${p.volume} 条`))) : null,
          pts.map((p, i) => {
            if (i % dateEvery !== 0 && i !== pts.length - 1) return null;
            return h('text', { key: `d${p.date}`, x: p.x, y: H - 16, textAnchor: 'middle', fill: 'currentColor', opacity: 0.55, fontSize: 9 }, p.date.slice(5));
          })));
    }

    function Panel() {
      const [data, setData] = React.useState(null);
      const [err, setErr] = React.useState(null);
      const [busy, setBusy] = React.useState('');
      const [q, setQ] = React.useState('');
      const [person, setPerson] = React.useState('');
      const [days, setDays] = React.useState(7);
      const [klines, setKlines] = React.useState(null);
      const [klineErr, setKlineErr] = React.useState(null);
      const [personaCfg, setPersonaCfg] = React.useState(null);
      const load = React.useCallback(async () => {
        try {
          const r = await jget('/state');
          setData(r);
          setErr(null);
        } catch (e) {
          setErr(e);
        }
      }, []);
      React.useEffect(() => {
        load();
        const timer = setInterval(load, 30000);
        return () => clearInterval(timer);
      }, [load]);
      const cfg = data?.config || {};
      const toggle = async (key) => {
        const next = !(cfg[key] !== false);
        setBusy(key);
        try {
          const r = await jpost('/config', { patch: { [key]: next } });
          setData((prev) => (prev ? { ...prev, config: { ...(prev.config || {}), ...(r?.config || {}), [key]: next } } : prev));
          setErr(null);
        } catch (e) {
          setErr(e);
        } finally {
          setBusy('');
        }
      };
      const people = Array.isArray(data?.people) ? data.people : [];
      React.useEffect(() => {
        if (!people.length) {
          if (person) setPerson('');
          return;
        }
        if (!person || !people.some((p) => p.id === person)) {
          const owner = people.find((p) => p.isOwner);
          setPerson((owner || people[0]).id);
        }
      }, [people, person]);
      const loadKlines = React.useCallback(async () => {
        if (!person) {
          setKlines(null);
          return;
        }
        try {
          const r = await jget(`/klines?person=${encodeURIComponent(person)}&days=${days}`);
          setKlines(r);
          setKlineErr(null);
        } catch (e) {
          setKlineErr(e);
        }
      }, [person, days]);
      React.useEffect(() => {
        loadKlines();
        const timer = setInterval(loadKlines, 30000);
        return () => clearInterval(timer);
      }, [loadKlines]);
      // 关系人格文案存在 QQ config.json；插件 Host 旧版没有透传时，直接读 SurfCore 的 config API。
      const loadPersona = React.useCallback(async () => {
        try {
          const res = await fetch('/dsh-surfcore/api/config', { credentials: 'same-origin' });
          if (!res.ok) return;
          const body = await res.json();
          const persona = body?.qq?.socialV2?.affinity?.persona;
          if (persona && typeof persona === 'object' && !Array.isArray(persona)) setPersonaCfg(persona);
        } catch {
          // SurfCore 不在时用内置默认文案。
        }
      }, []);
      React.useEffect(() => {
        loadPersona();
        const timer = setInterval(loadPersona, 60000);
        return () => clearInterval(timer);
      }, [loadPersona]);
      const query = q.trim().toLowerCase();
      const filtered = query
        ? people.filter((p) => `${p.name} ${p.id} ${p.note || ''}`.toLowerCase().includes(query))
        : people;
      const mood = data?.mood;
      const moodTone = mood?.tone || '';
      const moodHistory = Array.isArray(mood?.history) ? mood.history.slice().reverse() : [];
      const selected = people.find((p) => p.id === person) || null;
      const persona = (data?.config?.persona && typeof data.config.persona === 'object')
        ? data.config.persona
        : (personaCfg || {});
      const tiers = { ...PERSONA_TIERS, ...(persona.tiers && typeof persona.tiers === 'object' ? persona.tiers : {}) };
      const personaEnabled = persona.enabled !== false;
      const personaApplies = Boolean(selected) && personaEnabled
        && (selected.isOwner ? persona.applyToOwner === true : true);
      const activeLevel = selected?.level || 'stranger';
      const checkRow = (label, hint, key) => h('div', { 'data-aff-check': '' },
        h('div', null,
          h('div', null, label),
          h('div', { 'data-aff-hint': '' }, hint)),
        h('input', {
          type: 'checkbox',
          checked: cfg[key] !== false,
          disabled: busy === key || !data,
          onChange: () => toggle(key),
        }));
      return h('div', { 'data-aff-page': '' },
        h('div', { 'data-aff-head': '' },
          h('div', { 'data-aff-mood-emoji': '' }, mood?.emoji || '🙂'),
          h('div', { style: { flex: '1 1 260px', minWidth: 0 } },
            h('h3', { 'data-aff-title': '' }, '好感度 & 心情',
              h('span', { 'data-aff-badge': '', 'data-tone': moodTone }, mood?.label || '—'),
              data?.character ? h('span', { 'data-aff-badge': '' }, data.character.name) : null),
            h('div', { 'data-aff-note': '' }, mood?.reason || '还没什么心事',
              ` · 更新于 ${rel(mood?.at)}`)),
          h('div', { 'data-aff-row': '', style: { marginLeft: 'auto' } },
            h('button', { 'data-aff-btn': '', onClick: load, disabled: busy === 'load' }, '刷新'))),

        err ? h('div', { 'data-aff-err': '' },
          h('div', null, `✗ ${err.message || err}`),
          h('div', null, err.code ? `code：${err.code}` : ''),
          h('div', null, err.hint ? `下一步：${err.hint}` : '稍后重试；若持续失败，检查 SurfCore 是否已安装/运行。')) : null,
        !data && !err ? h('div', { 'data-aff-note': '' }, '读取好感度…') : null,

        data ? h('div', { 'data-aff-card': '' },
          h('div', { 'data-aff-row': '' },
            h('div', { style: { flex: '1 1 220px' } },
              h(Meter, { label: '心情', value: mood?.valence, tone: moodTone, hint: '越高越开心' })),
            h('div', { style: { flex: '1 1 220px' } },
              h(Meter, { label: '精力', value: mood?.energy, tone: 'warn', hint: '低 = 困了' })),
            h('div', { style: { flex: '1 1 220px' } },
              h(Meter, { label: '压力', value: mood?.stress, tone: mood?.stress >= 62 ? 'bad' : mood?.stress >= 45 ? 'warn' : '', hint: '高 = 烦躁' })),
            h('div', { style: { flex: '1 1 220px' } },
              h(Meter, { label: '生气', value: mood?.anger, tone: mood?.anger >= 75 ? 'bad' : mood?.anger >= 50 ? 'warn' : '', hint: '≥50 不理人' }))),
          mood?.anger >= 50 ? h('div', { 'data-aff-warn': '' },
            `正在生气（${mood.anger}/100）：${mood.angerReason || '谁都不想理'} · 只有安慰/道歉/夸奖和时间能降；消气前她不会回消息。`) : null,
          moodHistory.length ? h('div', null,
            h('div', { 'data-aff-hint': '' }, '最近的心情变化'),
            h('div', { 'data-aff-row': '' }, moodHistory.slice(0, 8).map((item, index) => h('span', {
              key: `${item.at}-${index}`, 'data-aff-badge': '', 'data-tone': '',
            }, `${item.label} · ${rel(item.at)}`)))) : null) : null,

        data && people.length ? h('div', { 'data-aff-card': '' },
          h('div', { 'data-aff-row': '' },
            h('div', { 'data-aff-title': '', style: { fontSize: '13px' } }, '每日好感度曲线'),
            h('select', {
              'data-aff-select': '', value: person,
              onChange: (e) => setPerson(e.target.value),
            }, people.map((p) => h('option', { key: p.id, value: p.id }, `${p.name}${p.isOwner ? '（主人）' : ''}`))),
            h('div', { 'data-aff-range': '' }, [7, 30, 90].map((n) => h('button', {
              key: n, 'data-aff-btn': '', 'data-active': days === n ? '1' : undefined,
              onClick: () => setDays(n),
            }, `${n} 天`)))),
          klineErr ? h('div', { 'data-aff-err': '' },
            h('div', null, `✗ ${klineErr.message || klineErr}`),
            h('div', null, klineErr.hint ? `下一步：${klineErr.hint}` : '刷新后重试。'))
            : (klines ? h(TrendChart, { data: klines }) : h('div', { 'data-aff-note': '' }, '读取曲线…')),
          h('div', { 'data-aff-legend': '' },
            h('span', null, `曲线 = 每天结束时的好感度 · 估算 ${klines?.estimatedDays ?? 0} 天`),
            h('span', null, `柱 = 当天聊天条数 · 最后好感 ${klines?.person?.score ?? '—'}`))) : null,

        data ? h('div', { 'data-aff-card': '' },
          h('div', { 'data-aff-row': '' },
            h('div', { 'data-aff-title': '', style: { fontSize: '13px' } }, '关系人格'),
            h('span', { 'data-aff-badge': '', 'data-tone': selected ? levelTone(selected.score) : '' }, selected ? `${selected.name} · ${selected.levelLabel}` : '—'),
            h('span', { 'data-aff-small': '' }, personaEnabled ? '按好感等级自动切换' : '已关闭')),
          selected
            ? h('div', { 'data-aff-note': '' }, personaApplies
              ? `当前：${tiers[activeLevel] || ''}`
              : (selected.isOwner ? '主人默认不套用；在 config 里把 persona.applyToOwner 设为 true 后生效。' : '关系人格未启用。'))
            : h('div', { 'data-aff-note': '' }, '先在上方选一个好友。'),
          h('div', { 'data-aff-tier-list': '' }, PERSONA_LEVELS.map((t) => h('div', {
            key: t.key, 'data-aff-tier': '', 'data-active': selected?.level === t.key ? '1' : undefined,
          },
            h('span', { 'data-aff-tier-label': '' }, `${t.label} ≥${t.min}`),
            h('span', { 'data-aff-small': '' }, tiers[t.key] || '')))),
          h('div', { 'data-aff-hint': '' }, '只调对当前私聊对象的说话分寸，不重写人格卡；改文案：QQ config.json → socialV2.affinity.persona.tiers（重启 QQ 桥接生效）。')) : null,

        data ? h('div', { 'data-aff-card': '' },
          h('div', { 'data-aff-title': '', style: { fontSize: '13px' } }, '开关'),
          checkRow('启用好感度与心情', '关掉后不统计、不注入；已有数值保留', 'enabled'),
          checkRow('注入 QQ 提示词', '每轮多几十字：当前心情 + 对当前私聊对象的好感', 'injectPrompt'),
          checkRow('允许角色微调', '她可以在聊天里用 qq_affinity 调整 ±10；关掉后只保留自动涨落', 'allowAiAdjust'),
          h('div', { 'data-aff-hint': '' }, '改完立即写入 QQ config.json；自动涨落/提示词注入要重启 QQ 桥接才生效。')) : null,

        data ? h('div', { 'data-aff-row': '' },
          h('input', {
            'data-aff-input': '', placeholder: '搜好友名字 / QQ / 备注', value: q,
            onChange: (e) => setQ(e.target.value),
          }),
          h('span', { 'data-aff-hint': '' }, `${data.totalPeople ?? people.length} 位私聊好友`)) : null,

        data && people.length === 0 ? h('div', { 'data-aff-card': '' },
          h('div', { 'data-aff-note': '' }, '还没有私聊好友。等 QQ 桥接收到私聊后会自动出现；也可以在私聊里让她调用 qq_affinity 建第一条关系。')) : null,

        filtered.length ? h('div', { 'data-aff-card': '', 'data-aff-scroll': '' },
          h('table', { 'data-aff-table': '' },
            h('thead', null, h('tr', null,
              h('th', null, '好友'), h('th', null, '好感'), h('th', null, '等级'), h('th', null, '7 天'), h('th', null, '最近'), h('th', null, '聊天'))),
            h('tbody', null, filtered.map((p) => {
              const tone = levelTone(p.score);
              return h('tr', { key: p.id },
                h('td', null,
                  h('div', { 'data-aff-name': '' }, p.name, p.isOwner ? h('span', { 'data-aff-badge': '', 'data-tone': 'ok' }, '主人') : null),
                  h('div', { 'data-aff-small': '' }, p.id),
                  p.note ? h('div', { 'data-aff-small': '' }, `备注：${p.note}`) : null,
                  p.lastText ? h('div', { 'data-aff-small': '' }, `“${p.lastText}”`) : null),
                h('td', { style: { minWidth: '120px' } },
                  h('div', { 'data-aff-meter-head': '' }, h('span', null, `${p.score}/100`), h('span', { 'data-aff-small': '' }, p.levelLabel)),
                  h('div', { 'data-aff-meter': '', 'data-tone': tone },
                    h('i', { style: { width: `${Math.max(0, Math.min(100, p.score))}%` } }))),
                h('td', null, h('span', { 'data-aff-badge': '', 'data-tone': tone }, p.levelLabel)),
                h('td', null, p.trend > 0 ? `+${p.trend}` : p.trend < 0 ? String(p.trend) : '—'),
                h('td', null, rel(p.lastAt)),
                h('td', { style: { whiteSpace: 'nowrap' } }, `${p.inbound} 收 / ${p.outbound} 发`));
            })))) : (data ? h('div', { 'data-aff-note': '' }, q ? '没有匹配的好友。' : '') : null),

        data ? h('div', { 'data-aff-hint': '' },
          '好感分级：陌生 <20 · 眼熟 20–39 · 认识 40–59 · 熟悉 60–74 · 亲近 75–89 · 特别 90+。',
          '长期不联系会缓慢淡到各自的基线（主人 82 / 其他人 42），不会一夜清零。',
          '数据文件：~/.dsh/surfcore/characters/<角色>/affinity.json（由 SurfCore 桥接写入）。') : null);
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const style = document.createElement('style');
        style.setAttribute('data-plugin-css', 'dsh-affinity');
        style.textContent = CSS;
        document.head.appendChild(style);
        try { ctx.effect(() => () => style.remove(), 'dsh-affinity: 设置页样式'); } catch {}
        const slots = (typeof ctx.get === 'function' ? ctx.get('slots') : undefined) || ctx.slots;
        if (!slots) return;
        slots.inject('settings.section', () => slots.register(
          { name: 'settings.section', id: 'affinity', order: 8, label: '好感度' },
          () => h(Panel),
        ));
      },
    };
  },
});
