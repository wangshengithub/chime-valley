/**
 * input.js —— 输入层：鼠标/触摸/键盘 → 逻辑坐标与点击派发
 * - 逻辑坐标系：384×216（canvas.js 负责缩放映射）
 * - 热点 hover 高亮由 scene.js 消费；此处只派发 {x, y, type}
 * - 键盘快捷键：B 背包 / J 手账 / M 地图 / Esc 设置·关闭
 */
(function () {
  'use strict';
  const WV = window.WV;

  let canvasEl = null;
  const pos = { x: 0, y: 0, over: false };

  function toLogical(clientX, clientY) {
    const r = canvasEl.getBoundingClientRect();
    return {
      x: (clientX - r.left) / r.width * WV.CONST.W,
      y: (clientY - r.top) / r.height * WV.CONST.H,
    };
  }

  function init() {
    canvasEl = document.getElementById('scene');

    canvasEl.addEventListener('mousemove', function (e) {
      const p = toLogical(e.clientX, e.clientY);
      pos.x = p.x; pos.y = p.y; pos.over = true;
      WV.emit('input:hover', { x: pos.x, y: pos.y });
    });
    canvasEl.addEventListener('mouseleave', function () { pos.over = false; });

    // 触摸：touchstart 即 hover+click（点选式天然适配）
    canvasEl.addEventListener('touchstart', function (e) {
      e.preventDefault();
      const t = e.changedTouches[0];
      const p = toLogical(t.clientX, t.clientY);
      pos.x = p.x; pos.y = p.y; pos.over = true;
      WV.emit('input:hover', { x: p.x, y: p.y });
      WV.emit('input:click', { x: p.x, y: p.y });
      WV.Audio.unlock();
    }, { passive: false });

    canvasEl.addEventListener('click', function (e) {
      const p = toLogical(e.clientX, e.clientY);
      WV.emit('input:click', { x: p.x, y: p.y });
      WV.Audio.unlock();
    });

    window.addEventListener('keydown', function (e) {
      const t = e.target || null;
      const tag = t && t.tagName;
      // P2-1 修复：只有「文字录入类」控件才让出快捷键。
      // checkbox/range 等自绘开关点击后同样会拿到焦点，旧实现一刀切屏蔽了 Esc/B/J/M。
      const isTextEntry = tag === 'TEXTAREA' ||
        (tag === 'INPUT' && !/^(checkbox|radio|range|button|submit|reset|file|color|image)$/i.test(t.type || 'text')) ||
        (t && t.isContentEditable);
      if (isTextEntry && e.code !== 'Escape') return;   // 命名/口令输入时不拦截；Esc 始终放行
      if (!WV.state) return;   // 标题/命名屏：游戏未开始，快捷键不生效
      // 用物理键位 e.code 判定：不受中文输入法影响（e.key 在输入法激活时为 'Process'）
      const c = e.code;
      if (c === 'KeyB') WV.emit('ui:toggle', 'bag');
      else if (c === 'KeyJ') WV.emit('ui:toggle', 'journal');
      else if (c === 'KeyM') WV.emit('ui:toggle', 'map');
      else if (c === 'Escape') WV.emit('ui:escape');
      else if (c === 'Space') {
        // 聚焦控件（按钮/开关/滑杆）时让控件独占空格，杜绝「空格同时触发按钮与推进对话」的双触发
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
        e.preventDefault();
        WV.emit('dialogue:advance');
      }
    });
  }

  WV.Input = { init: init, pos: pos };
})();
