(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

  function setStatus(id, message, ok) {
    var node = $(id);
    if (!node) return;
    node.textContent = message || '';
    node.className = 'tool-status' + (ok ? ' is-ok' : message ? ' is-error' : '');
  }

  function showToast(message) {
    var node = $('toolToast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('is-visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () {
      node.classList.remove('is-visible');
    }, 1800);
  }

  function fallbackCopy(value) {
    var input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (error) { copied = false; }
    document.body.removeChild(input);
    return copied;
  }

  function copyText(value, label) {
    if (!value) {
      showToast('没有可复制的内容');
      return;
    }
    var task = navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(value)
      : Promise.resolve(fallbackCopy(value));
    task.then(function () {
      showToast('已复制' + (label || '内容'));
    }).catch(function () {
      showToast(fallbackCopy(value) ? '已复制' + (label || '内容') : '复制失败，请手动复制');
    });
  }

  function randomHex() {
    return '#' + Math.floor(Math.random() * 16777216).toString(16).padStart(6, '0');
  }

  function normalizeHex(value) {
    var hex = String(value || '').trim().replace(/^#/, '');
    if (/^[\da-f]{3}$/i.test(hex)) hex = hex.split('').map(function (part) { return part + part; }).join('');
    return /^[\da-f]{6}$/i.test(hex) ? '#' + hex.toUpperCase() : null;
  }

  function hexToRgb(value) {
    var hex = normalizeHex(value);
    if (!hex) return null;
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (value) {
      return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  }

  function getLuminance(rgb) {
    if (!rgb) return 0;
    var channels = [rgb.r, rgb.g, rgb.b].map(function (value) {
      var normalized = value / 255;
      return normalized <= 0.03928
        ? normalized / 12.92
        : Math.pow((normalized + 0.055) / 1.055, 2.4);
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }

  function textColorForBackground(value) {
    return getLuminance(hexToRgb(value)) > 0.5 ? '#111827' : '#ffffff';
  }

  function installFilters() {
    var cards = $$('[data-tool-category]');
    var buttons = $$('[data-tool-filter]');
    function applyFilter(filter) {
      cards.forEach(function (card) {
        card.hidden = filter !== 'all' && card.getAttribute('data-tool-category') !== filter;
      });
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-tool-filter') === filter;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        applyFilter(button.getAttribute('data-tool-filter'));
      });
    });
    applyFilter('all');

    function revealHash() {
      var id = window.location.hash.slice(1);
      if (!id) return;
      var target = $(decodeURIComponent(id));
      if (!target) return;
      applyFilter('all');
      window.setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.add('is-target');
        window.setTimeout(function () { target.classList.remove('is-target'); }, 1800);
      }, 80);
    }
    window.addEventListener('hashchange', revealHash);
    revealHash();
  }

  function setupCopyButtons() {
    $$('[data-copy-target]').forEach(function (button) {
      button.addEventListener('click', function () {
        var target = $(button.getAttribute('data-copy-target'));
        if (target) copyText(target.value !== undefined ? target.value : target.textContent, button.getAttribute('data-copy-label'));
      });
    });
  }

  /* Base64 */
  function encodeBase64(value) {
    var bytes = new TextEncoder().encode(value);
    var binary = '';
    for (var index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
    return btoa(binary);
  }

  function decodeBase64(value) {
    var normalized = String(value || '').trim().replace(/-/g, '+').replace(/_/g, '/');
    while (normalized.length % 4) normalized += '=';
    var binary = atob(normalized);
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new TextDecoder().decode(bytes);
  }

  function setupBase64() {
    if (!$('baseEncode')) return;
    $('baseEncode').addEventListener('click', function () {
      try {
        $('baseOutput').value = encodeBase64($('baseInput').value);
        setStatus('baseStatus', '编码完成', true);
      } catch (error) { setStatus('baseStatus', '编码失败：请输入可处理的文本'); }
    });
    $('baseDecode').addEventListener('click', function () {
      try {
        $('baseOutput').value = decodeBase64($('baseInput').value);
        setStatus('baseStatus', '解码完成', true);
      } catch (error) { setStatus('baseStatus', '解码失败：内容不是有效的 Base64'); }
    });
  }

  /* JSON */
  var translations = {
    name: '名称', age: '年龄', email: '邮箱', phone: '电话', address: '地址', city: '城市',
    country: '国家', title: '标题', description: '描述', content: '内容', type: '类型', status: '状态',
    id: 'ID', created_at: '创建时间', updated_at: '更新时间', user: '用户', admin: '管理员',
    true: '是', false: '否', active: '激活', inactive: '未激活', pending: '待处理', success: '成功',
    error: '错误', message: '消息', data: '数据', code: '代码', result: '结果'
  };

  function convertLuaTableToJSON(input) {
    var result = input.trim();
    if (!/{\s*\w+\s*=/.test(result)) return null;
    result = result.replace(/;\s*(?=\s*[}\]])/g, '');
    result = result.replace(/;(?!["'])/g, ',');
    result = result.replace(/([{,]\s*)([a-zA-Z_]\w*)\s*=/g, '$1"$2":');
    result = result.replace(/:\s*([a-zA-Z\u4e00-\u9fa5_]+)(\s*[,}\]])/g, ':"$1"$2');
    result = result.replace(/^\s*\{?\s*/g, '{').replace(/\s*\}?\s*$/g, '}');
    return result.replace(/,\s*}/g, '}').replace(/,\s*\]/g, ']');
  }

  function parseJSON(value) {
    var source = String(value || '').trim();
    try { return { data: JSON.parse(source), error: null }; } catch (error) {}
    var converted = convertLuaTableToJSON(source);
    if (!converted) return { data: null, error: '无法识别的格式，请输入标准 JSON 或 Lua table 格式' };
    try { return { data: JSON.parse(converted), error: null }; }
    catch (error) { return { data: null, error: '转换失败：' + error.message }; }
  }

  function translateJSON(value) {
    if (typeof value === 'string') return translations[value] || value;
    if (!value || typeof value !== 'object') return value;
    var result = Array.isArray(value) ? [] : {};
    Object.keys(value).forEach(function (key) {
      result[translations[key] || key] = translateJSON(value[key]);
    });
    return result;
  }

  function setupJSON() {
    if (!$('jsonFormat')) return;
    var lastData = null;
    $('jsonFormat').addEventListener('click', function () {
      if (!$('jsonInput').value.trim()) { setStatus('jsonStatus', '请输入 JSON 内容'); return; }
      var result = parseJSON($('jsonInput').value);
      if (result.error) { lastData = null; $('jsonOutput').textContent = ''; setStatus('jsonStatus', result.error); return; }
      lastData = result.data;
      $('jsonOutput').textContent = JSON.stringify(result.data, null, 2);
      setStatus('jsonStatus', '格式化完成', true);
    });
    $('jsonMinify').addEventListener('click', function () {
      var result = parseJSON($('jsonInput').value);
      if (result.error) { setStatus('jsonStatus', result.error); return; }
      lastData = result.data;
      $('jsonOutput').textContent = JSON.stringify(result.data);
      setStatus('jsonStatus', '压缩完成', true);
    });
    $('jsonUnescape').addEventListener('click', function () {
      $('jsonInput').value = $('jsonInput').value.replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r').replace(/\\\\/g, '\\');
      setStatus('jsonStatus', '已去除常见转义字符', true);
    });
    $('jsonTranslate').addEventListener('click', function () {
      if (lastData === null) {
        var parsed = parseJSON($('jsonOutput').textContent || $('jsonInput').value);
        if (parsed.error) { setStatus('jsonStatus', parsed.error); return; }
        lastData = parsed.data;
      }
      $('jsonOutput').textContent = JSON.stringify(translateJSON(lastData), null, 2);
      setStatus('jsonStatus', '已转译常用字段', true);
    });
    $('jsonCopy').addEventListener('click', function () { copyText($('jsonOutput').textContent, ' JSON'); });
    $('jsonClear').addEventListener('click', function () {
      $('jsonInput').value = '';
      $('jsonOutput').textContent = '';
      lastData = null;
      setStatus('jsonStatus', '');
    });
  }

  /* Hashing: SHA-1 / SHA-256 use Web Crypto; MD5 is implemented locally. */
  var md5Shifts = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  var md5Constants = Array.from({ length: 64 }, function (_, index) { return Math.floor(Math.abs(Math.sin(index + 1)) * 4294967296) >>> 0; });

  function leftRotate(value, amount) {
    return (value << amount) | (value >>> (32 - amount));
  }

  function md5(value) {
    var bytes = new TextEncoder().encode(value);
    var data = Array.prototype.slice.call(bytes);
    var bitLength = bytes.length * 8;
    data.push(128);
    while (data.length % 64 !== 56) data.push(0);
    var low = bitLength >>> 0;
    var high = Math.floor(bitLength / 4294967296) >>> 0;
    for (var i = 0; i < 4; i += 1) data.push((low >>> (i * 8)) & 255);
    for (var j = 0; j < 4; j += 1) data.push((high >>> (j * 8)) & 255);

    var a0 = 0x67452301;
    var b0 = 0xefcdab89;
    var c0 = 0x98badcfe;
    var d0 = 0x10325476;
    for (var offset = 0; offset < data.length; offset += 64) {
      var words = [];
      for (var wordIndex = 0; wordIndex < 16; wordIndex += 1) {
        var position = offset + wordIndex * 4;
        words[wordIndex] = (data[position] | (data[position + 1] << 8) | (data[position + 2] << 16) | (data[position + 3] << 24)) >>> 0;
      }
      var a = a0, b = b0, c = c0, d = d0;
      for (var step = 0; step < 64; step += 1) {
        var f, g;
        if (step < 16) { f = (b & c) | (~b & d); g = step; }
        else if (step < 32) { f = (d & b) | (~d & c); g = (5 * step + 1) % 16; }
        else if (step < 48) { f = b ^ c ^ d; g = (3 * step + 5) % 16; }
        else { f = c ^ (b | ~d); g = (7 * step) % 16; }
        var next = d;
        var sum = (a + f + md5Constants[step] + words[g]) >>> 0;
        d = c;
        c = b;
        b = (b + leftRotate(sum, md5Shifts[step])) >>> 0;
        a = next;
      }
      a0 = (a0 + a) >>> 0;
      b0 = (b0 + b) >>> 0;
      c0 = (c0 + c) >>> 0;
      d0 = (d0 + d) >>> 0;
    }
    return [a0, b0, c0, d0].map(function (word) {
      return [0, 8, 16, 24].map(function (shift) { return ((word >>> shift) & 255).toString(16).padStart(2, '0'); }).join('');
    }).join('');
  }

  function digestHex(algorithm, value) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('当前浏览器不支持 Web Crypto'));
    return window.crypto.subtle.digest(algorithm, new TextEncoder().encode(value)).then(function (buffer) {
      return Array.prototype.map.call(new Uint8Array(buffer), function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    });
  }

  function setupHash() {
    if (!$('hashGenerate')) return;
    $('hashGenerate').addEventListener('click', function () {
      var algorithm = $('hashAlgorithm').value;
      var input = $('hashInput').value;
      var promise = algorithm === 'MD5' ? Promise.resolve(md5(input)) : digestHex(algorithm, input);
      promise.then(function (result) {
        $('hashOutput').textContent = result;
        setStatus('hashStatus', algorithm + ' 生成完成（浏览器本地处理）', true);
      }).catch(function (error) { $('hashOutput').textContent = ''; setStatus('hashStatus', '生成失败：' + error.message); });
    });
    $('hashCopy').addEventListener('click', function () { copyText($('hashOutput').textContent, '哈希值'); });
  }

  /* JWT */
  function setupJWT() {
    if (!$('jwtParse')) return;
    $('jwtParse').addEventListener('click', function () {
      $('jwtHeader').textContent = '';
      $('jwtPayload').textContent = '';
      $('jwtExpiry').textContent = '';
      setStatus('jwtStatus', '');
      try {
        var parts = $('jwtInput').value.trim().split('.');
        if (parts.length !== 3) throw new Error('JWT 必须由三段组成');
        var header = JSON.parse(decodeBase64(parts[0]));
        var payload = JSON.parse(decodeBase64(parts[1]));
        $('jwtHeader').textContent = JSON.stringify(header, null, 2);
        $('jwtPayload').textContent = JSON.stringify(payload, null, 2);
        if (typeof payload.exp === 'number') {
          var expiry = new Date(payload.exp * 1000);
          var expired = expiry.getTime() <= Date.now();
          $('jwtExpiry').textContent = (expired ? '已过期：' : '过期时间：') + expiry.toLocaleString('zh-CN');
          $('jwtExpiry').className = 'tool-status ' + (expired ? 'is-error' : 'is-ok');
        } else {
          $('jwtExpiry').textContent = 'Payload 未包含 exp，无法判断过期时间';
          $('jwtExpiry').className = 'tool-status';
        }
        setStatus('jwtStatus', '解析完成；仅解码内容，不验证签名', true);
      } catch (error) { setStatus('jwtStatus', '解析失败：' + error.message); }
    });
  }

  /* UUID */
  function uuid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      return Array.prototype.map.call(bytes, function (byte, index) {
        var value = byte.toString(16).padStart(2, '0');
        return [4, 6, 8, 10].indexOf(index) !== -1 ? '-' + value : value;
      }).join('');
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (char) {
      var random = Math.random() * 16 | 0;
      var value = char === 'x' ? random : (random & 3 | 8);
      return value.toString(16);
    });
  }

  function setupUUID() {
    if (!$('uuidGenerate')) return;
    $('uuidGenerate').addEventListener('click', function () {
      var count = Math.max(1, Math.min(20, Number($('uuidCount').value) || 1));
      var values = [];
      for (var index = 0; index < count; index += 1) values.push(uuid());
      $('uuidOutput').value = values.join('\n');
      setStatus('uuidStatus', '已生成 ' + count + ' 个 UUID', true);
    });
    $('uuidCopy').addEventListener('click', function () { copyText($('uuidOutput').value, ' UUID'); });
  }

  /* Regular expressions */
  function appendText(parent, className, value) {
    var node = document.createElement('span');
    node.className = className;
    node.textContent = value;
    parent.appendChild(node);
  }

  function setupRegex() {
    if (!$('regexTest')) return;
    $('regexTest').addEventListener('click', function () {
      var pattern = $('regexPattern').value;
      var flags = $('regexFlags').value;
      var effectiveFlags = flags.indexOf('g') === -1 ? flags + 'g' : flags;
      $('regexMatches').replaceChildren();
      try {
        var expression = new RegExp(pattern, effectiveFlags);
        var matches = Array.from($('regexText').value.matchAll(expression));
        var visibleMatches = matches.slice(0, 100);
        setStatus('regexStatus', '找到 ' + matches.length + ' 个匹配' + (matches.length > 100 ? '（仅展示前 100 个）' : ''), !!matches.length);
        if (!matches.length) setStatus('regexStatus', '未找到匹配');
        visibleMatches.forEach(function (match, index) {
          var row = document.createElement('div');
          row.className = 'regex-match';
          appendText(row, 'regex-match-index', '#' + (index + 1));
          appendText(row, 'regex-match-position', '位置 ' + match.index);
          appendText(row, 'regex-match-value', match[0] || '（空匹配）');
          if (match.length > 1) appendText(row, 'regex-match-groups', '分组：' + match.slice(1).join(' · '));
          $('regexMatches').appendChild(row);
        });
      } catch (error) { setStatus('regexStatus', '正则错误：' + error.message); }
    });
  }

  /* Time and date */
  function updateClock() {
    if (!$('currentTimestamp')) return;
    var now = new Date();
    $('currentTimestamp').textContent = Math.floor(now.getTime() / 1000);
    $('currentTimestampMs').textContent = now.getTime();
    $('currentLocalDate').textContent = now.toLocaleString('zh-CN', { hour12: false });
    $('currentGmt').textContent = now.toUTCString();
    $('currentWeekday').textContent = '星期' + ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    $('currentTimezone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || '本地时区';
  }

  function parseLocalDate(value) {
    var parts = String(value || '').split('-').map(Number);
    return parts.length === 3 && parts.every(function (part) { return Number.isFinite(part); })
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : null;
  }

  function setupTime() {
    if (!$('timestampToDate')) return;
    updateClock();
    window.setInterval(updateClock, 1000);
    $('copyTimestampSeconds').addEventListener('click', function () { copyText($('currentTimestamp').textContent, '秒级时间戳'); });
    $('copyTimestampMilliseconds').addEventListener('click', function () { copyText($('currentTimestampMs').textContent, '毫秒级时间戳'); });
    $('timestampToDate').addEventListener('click', function () {
      var value = $('timestampInput').value.trim();
      var number = Number(value);
      if (!value || !Number.isFinite(number)) { setStatus('timeStatus', '请输入有效的时间戳'); return; }
      var date = new Date(value.length <= 10 ? number * 1000 : number);
      if (Number.isNaN(date.getTime())) { setStatus('timeStatus', '时间戳无效'); return; }
      $('timestampResult').textContent = '本地：' + date.toLocaleString('zh-CN', { hour12: false }) + '\nGMT：' + date.toUTCString();
      setStatus('timeStatus', '转换完成', true);
    });
    $('dateToTimestamp').addEventListener('click', function () {
      var date = parseLocalDate($('dateInput').value);
      var time = $('timeInput').value || '00:00';
      if (!date) { setStatus('timeStatus', '请选择日期'); return; }
      var timeParts = time.split(':').map(Number);
      date.setHours(timeParts[0] || 0, timeParts[1] || 0, timeParts[2] || 0, 0);
      $('dateResult').textContent = Math.floor(date.getTime() / 1000) + '（秒） · ' + date.getTime() + '（毫秒）';
      setStatus('timeStatus', '转换完成', true);
    });
  }

  var worldCities = [
    { name: '北京', timezone: 'Asia/Shanghai', flag: '🇨🇳', region: '亚洲' },
    { name: '东京', timezone: 'Asia/Tokyo', flag: '🇯🇵', region: '亚洲' },
    { name: '首尔', timezone: 'Asia/Seoul', flag: '🇰🇷', region: '亚洲' },
    { name: '新加坡', timezone: 'Asia/Singapore', flag: '🇸🇬', region: '亚洲' },
    { name: '曼谷', timezone: 'Asia/Bangkok', flag: '🇹🇭', region: '亚洲' },
    { name: '孟买', timezone: 'Asia/Kolkata', flag: '🇮🇳', region: '亚洲' },
    { name: '迪拜', timezone: 'Asia/Dubai', flag: '🇦🇪', region: '亚洲' },
    { name: '香港', timezone: 'Asia/Hong_Kong', flag: '🇭🇰', region: '亚洲' },
    { name: '纽约', timezone: 'America/New_York', flag: '🇺🇸', region: '美洲' },
    { name: '库比蒂诺', timezone: 'America/Los_Angeles', flag: '🍎', region: '美洲', subtitle: 'Apple' },
    { name: '洛杉矶', timezone: 'America/Los_Angeles', flag: '🇺🇸', region: '美洲' },
    { name: '芝加哥', timezone: 'America/Chicago', flag: '🇺🇸', region: '美洲' },
    { name: '多伦多', timezone: 'America/Toronto', flag: '🇨🇦', region: '美洲' },
    { name: '圣保罗', timezone: 'America/Sao_Paulo', flag: '🇧🇷', region: '美洲' },
    { name: '墨西哥城', timezone: 'America/Mexico_City', flag: '🇲🇽', region: '美洲' },
    { name: '伦敦', timezone: 'Europe/London', flag: '🇬🇧', region: '欧洲' },
    { name: '巴黎', timezone: 'Europe/Paris', flag: '🇫🇷', region: '欧洲' },
    { name: '柏林', timezone: 'Europe/Berlin', flag: '🇩🇪', region: '欧洲' },
    { name: '罗马', timezone: 'Europe/Rome', flag: '🇮🇹', region: '欧洲' },
    { name: '马德里', timezone: 'Europe/Madrid', flag: '🇪🇸', region: '欧洲' },
    { name: '阿姆斯特丹', timezone: 'Europe/Amsterdam', flag: '🇳🇱', region: '欧洲' },
    { name: '莫斯科', timezone: 'Europe/Moscow', flag: '🇷🇺', region: '欧洲' },
    { name: '悉尼', timezone: 'Australia/Sydney', flag: '🇦🇺', region: '大洋洲' },
    { name: '墨尔本', timezone: 'Australia/Melbourne', flag: '🇦🇺', region: '大洋洲' },
    { name: '奥克兰', timezone: 'Pacific/Auckland', flag: '🇳🇿', region: '大洋洲' },
    { name: '开普敦', timezone: 'Africa/Johannesburg', flag: '🇿🇦', region: '非洲' },
    { name: '开罗', timezone: 'Africa/Cairo', flag: '🇪🇬', region: '非洲' }
  ];

  function timeIcon(hour) {
    if (hour >= 5 && hour < 8) return '🌅';
    if (hour >= 8 && hour < 18) return '☀️';
    if (hour >= 18 && hour < 22) return '🌇';
    return '🌙';
  }

  function setupWorldTime() {
    if (!$('worldTimeGrid')) return;
    var regionOrder = ['亚洲', '美洲', '欧洲', '大洋洲', '非洲'];
    function render() {
      var now = new Date();
      var groups = {};
      worldCities.forEach(function (city) { (groups[city.region] || (groups[city.region] = [])).push(city); });
      var fragment = document.createDocumentFragment();
      regionOrder.forEach(function (region) {
        var section = document.createElement('section');
        section.className = 'world-region';
        var title = document.createElement('h3');
        title.className = 'world-region-title';
        title.textContent = region;
        section.appendChild(title);
        var grid = document.createElement('div');
        grid.className = 'world-time-grid';
        (groups[region] || []).forEach(function (city) {
          var hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: city.timezone, hour: 'numeric', hour12: false }).format(now));
          if (hour === 24) hour = 0;
          var card = document.createElement('article');
          card.className = 'world-time-card ' + (hour < 6 || hour >= 22 ? 'is-night' : hour < 12 ? 'is-morning' : hour < 18 ? 'is-afternoon' : 'is-evening');
          var header = document.createElement('div');
          header.className = 'world-city-header';
          appendText(header, 'world-city-flag', city.flag);
          var info = document.createElement('div');
          info.className = 'world-city-info';
          appendText(info, 'world-city-name', city.name + (city.subtitle ? ' · ' + city.subtitle : ''));
          appendText(info, 'world-city-zone', city.timezone);
          header.appendChild(info);
          appendText(header, 'world-city-icon', timeIcon(hour));
          card.appendChild(header);
          appendText(card, 'world-city-date', new Intl.DateTimeFormat('zh-CN', { timeZone: city.timezone, dateStyle: 'medium' }).format(now));
          appendText(card, 'world-city-time', new Intl.DateTimeFormat('zh-CN', { timeZone: city.timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now));
          grid.appendChild(card);
        });
        section.appendChild(grid);
        fragment.appendChild(section);
      });
      $('worldTimeGrid').replaceChildren(fragment);
      $('worldTimeUpdated').textContent = '更新于 ' + now.toLocaleTimeString('zh-CN', { hour12: false });
    }
    render();
    window.setInterval(render, 1000);
  }

  function formatLongDate(date) {
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  }

  function setupDateCalculator() {
    if (!$('dateCalcAdd')) return;
    $('dateCalcDays').addEventListener('input', function () { $('dateCalcDaysValue').textContent = $('dateCalcDays').value; });
    function calculateDate(direction) {
      var date = parseLocalDate($('dateCalcStart').value);
      if (!date) { setStatus('dateCalcStatus', '请选择开始日期'); return; }
      date.setDate(date.getDate() + direction * Number($('dateCalcDays').value));
      $('dateCalcResult').textContent = formatLongDate(date);
      setStatus('dateCalcStatus', '计算完成', true);
    }
    $('dateCalcAdd').addEventListener('click', function () { calculateDate(1); });
    $('dateCalcSubtract').addEventListener('click', function () { calculateDate(-1); });
    function diff(mode) {
      var start = parseLocalDate($('dateDiffStart').value);
      var end = parseLocalDate($('dateDiffEnd').value);
      if (!start || !end) { setStatus('dateDiffStatus', '请选择开始和结束日期'); return; }
      if (mode === 'days') {
        $('dateDiffResult').textContent = '相隔 ' + Math.round(Math.abs(end - start) / 86400000) + ' 天';
      } else {
        var first = start < end ? start : end;
        var last = start < end ? end : start;
        var workdays = 0, weekends = 0;
        while (first <= last) {
          var day = first.getDay();
          if (day === 0 || day === 6) weekends += 1; else workdays += 1;
          first.setDate(first.getDate() + 1);
        }
        $('dateDiffResult').textContent = '总天数：' + (workdays + weekends) + ' 天 · 工作日：' + workdays + ' 天 · 周末：' + weekends + ' 天';
      }
      setStatus('dateDiffStatus', '计算完成', true);
    }
    $('dateDiffDays').addEventListener('click', function () { diff('days'); });
    $('dateDiffWorkdays').addEventListener('click', function () { diff('workdays'); });
  }

  /* Text statistics */
  function setupTextStats() {
    if (!$('textInput')) return;
    function update() {
      var value = $('textInput').value;
      $('charCount').textContent = value.length;
      $('noSpaceCount').textContent = value.replace(/\s/g, '').length;
      $('cnCount').textContent = (value.match(/[\u4e00-\u9fff]/g) || []).length;
      $('wordCount').textContent = (value.trim().match(/[A-Za-z0-9_]+/g) || []).length;
      $('lineCount').textContent = value ? value.split(/\r?\n/).length : 0;
      $('paragraphCount').textContent = value.trim() ? value.trim().split(/\n\s*\n/).filter(function (part) { return part.trim(); }).length : 0;
    }
    $('textInput').addEventListener('input', update);
    update();
  }

  function formatBytes(value) {
    if (value < 1024) return value + ' B';
    if (value < 1048576) return (value / 1024).toFixed(1) + ' KB';
    return (value / 1048576).toFixed(2) + ' MB';
  }

  /* Image preview and compression */
  function setupImages() {
    var previewUrl = '';
    var compressedUrl = '';
    if ($('imagePreviewInput')) {
      $('imagePreviewInput').addEventListener('change', function () {
        var file = $('imagePreviewInput').files[0];
        if (!file) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(file);
        $('imagePreviewImage').onload = function () {
          $('imagePreviewInfo').textContent = file.name + ' · ' + formatBytes(file.size) + ' · ' + file.type + ' · ' + this.naturalWidth + '×' + this.naturalHeight;
        };
        $('imagePreviewImage').src = previewUrl;
        $('imagePreviewImage').hidden = false;
        $('imagePreviewInfo').textContent = file.name + ' · ' + formatBytes(file.size) + ' · ' + file.type;
        setStatus('imagePreviewStatus', '图片仅在当前浏览器预览', true);
      });
    }
    if (!$('imageCompress')) return;
    var imageFile = null;
    $('imageInput').addEventListener('change', function () {
      imageFile = $('imageInput').files[0] || null;
      if (!imageFile) return;
      $('imageOriginal').src = URL.createObjectURL(imageFile);
      $('imageOriginalInfo').textContent = imageFile.name + ' · ' + formatBytes(imageFile.size);
      $('imageCompress').disabled = false;
      setStatus('imageStatus', '已选择图片，可开始压缩', true);
    });
    $('imageQuality').addEventListener('input', function () { $('qualityValue').textContent = $('imageQuality').value + '%'; });
    $('imageCompress').addEventListener('click', function () {
      if (!imageFile) return;
      var image = new Image();
      image.onload = function () {
        var canvas = document.createElement('canvas');
        var scale = Math.min(1, 2000 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        var context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          if (!blob) { setStatus('imageStatus', '浏览器无法生成压缩图片'); return; }
          if (compressedUrl) URL.revokeObjectURL(compressedUrl);
          compressedUrl = URL.createObjectURL(blob);
          $('imageCompressed').src = compressedUrl;
          $('imageCompressedInfo').textContent = formatBytes(blob.size) + ' · ' + canvas.width + '×' + canvas.height;
          $('imageDownload').href = compressedUrl;
          $('imageDownload').download = 'compressed-' + imageFile.name.replace(/\.[^.]+$/, '') + '.jpg';
          $('imageDownload').hidden = false;
          var saved = Math.max(0, Math.round((1 - blob.size / imageFile.size) * 100));
          setStatus('imageStatus', '压缩完成，体积减少约 ' + saved + '%', true);
        }, 'image/jpeg', Number($('imageQuality').value) / 100);
      };
      image.onerror = function () { setStatus('imageStatus', '图片读取失败'); };
      image.src = URL.createObjectURL(imageFile);
    });
  }

  /* Color conversion */
  function rgbToHsl(rgb) {
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    var h = 0, s = 0, l = (max + min) / 2;
    if (delta) {
      s = delta / (1 - Math.abs(2 * l - 1));
      if (max === r) h = 60 * (((g - b) / delta) % 6);
      else if (max === g) h = 60 * ((b - r) / delta + 2);
      else h = 60 * ((r - g) / delta + 4);
    }
    if (h < 0) h += 360;
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hslToRgb(h, s, l) {
    h = ((Number(h) % 360) + 360) % 360 / 360;
    s = Math.max(0, Math.min(100, Number(s))) / 100;
    l = Math.max(0, Math.min(100, Number(l))) / 100;
    var hue = function (p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    if (s === 0) return { r: l * 255, g: l * 255, b: l * 255 };
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return { r: hue(p, q, h + 1 / 3) * 255, g: hue(p, q, h) * 255, b: hue(p, q, h - 1 / 3) * 255 };
  }

  function setupColorConverter() {
    if (!$('colorConvertHex')) return;
    var setting = false;
    function render(value, statusMessage) {
      var rgb = hexToRgb(value);
      if (!rgb) { setStatus('colorConvertStatus', '请输入有效的 HEX 颜色'); return false; }
      var hex = normalizeHex(value), hsl = rgbToHsl(rgb);
      setting = true;
      $('colorConvertHex').value = hex;
      $('colorConvertPicker').value = hex;
      $('colorConvertR').value = rgb.r;
      $('colorConvertG').value = rgb.g;
      $('colorConvertB').value = rgb.b;
      $('colorConvertH').value = hsl.h;
      $('colorConvertS').value = hsl.s;
      $('colorConvertL').value = hsl.l;
      setting = false;
      $('colorConvertPreview').style.background = hex;
      $('colorConvertHexResult').textContent = hex;
      $('colorConvertRgbResult').textContent = 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')';
      $('colorConvertHslResult').textContent = 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)';
      setStatus('colorConvertStatus', statusMessage || '已更新', true);
      return true;
    }
    $('colorConvertPicker').addEventListener('input', function () { render($('colorConvertPicker').value); });
    $('colorConvertHex').addEventListener('input', function () { if (!setting) render($('colorConvertHex').value); });
    function fromRGB() {
      var values = ['colorConvertR', 'colorConvertG', 'colorConvertB'].map(function (id) { return Number($(id).value); });
      if (values.some(function (value) { return !Number.isFinite(value) || value < 0 || value > 255; })) { setStatus('colorConvertStatus', 'RGB 范围应为 0 到 255'); return; }
      render(rgbToHex(values[0], values[1], values[2]));
    }
    function fromHSL() {
      var values = ['colorConvertH', 'colorConvertS', 'colorConvertL'].map(function (id) { return Number($(id).value); });
      if (!Number.isFinite(values[0]) || !Number.isFinite(values[1]) || !Number.isFinite(values[2]) || values[1] < 0 || values[1] > 100 || values[2] < 0 || values[2] > 100) { setStatus('colorConvertStatus', 'HSL 的 S、L 范围应为 0 到 100'); return; }
      var rgb = hslToRgb(values[0], values[1], values[2]);
      render(rgbToHex(rgb.r, rgb.g, rgb.b));
    }
    ['colorConvertR', 'colorConvertG', 'colorConvertB'].forEach(function (id) { $(id).addEventListener('input', fromRGB); });
    ['colorConvertH', 'colorConvertS', 'colorConvertL'].forEach(function (id) { $(id).addEventListener('input', fromHSL); });
    $('colorConvertCopyHex').addEventListener('click', function () { copyText($('colorConvertHexResult').textContent, ' HEX'); });
    $('colorConvertCopyRgb').addEventListener('click', function () { copyText($('colorConvertRgbResult').textContent, ' RGB'); });
    $('colorConvertCopyHsl').addEventListener('click', function () { copyText($('colorConvertHslResult').textContent, ' HSL'); });
    render('#6D7CF4', '已加载默认颜色');
  }

  /* WCAG contrast */
  function setupContrast() {
    if (!$('contrastBgHex')) return;
    function update() {
      var bg = normalizeHex($('contrastBgHex').value), text = normalizeHex($('contrastTextHex').value);
      if (!bg || !text) { setStatus('contrastStatus', '请输入有效的 HEX 颜色'); return; }
      var ratio = (Math.max(getLuminance(hexToRgb(bg)), getLuminance(hexToRgb(text))) + 0.05) / (Math.min(getLuminance(hexToRgb(bg)), getLuminance(hexToRgb(text))) + 0.05);
      var level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : '不通过';
      $('contrastBgPicker').value = bg;
      $('contrastTextPicker').value = text;
      $('contrastRatio').textContent = ratio.toFixed(2) + ':1';
      $('contrastLevel').textContent = level;
      $('contrastLevel').className = 'contrast-level ' + (ratio >= 4.5 ? 'is-pass' : ratio >= 3 ? 'is-large' : 'is-fail');
      $('contrastPreview').style.background = bg;
      $('contrastPreview').style.color = text;
      $('contrastPreview').style.fontSize = $('contrastFont').value + 'px';
      $('contrastFontValue').textContent = $('contrastFont').value + 'px';
      setStatus('contrastStatus', '符合 WCAG 2.1：普通文本至少 4.5:1，大文本至少 3:1', true);
    }
    $('contrastBgPicker').addEventListener('input', function () { $('contrastBgHex').value = $('contrastBgPicker').value; update(); });
    $('contrastTextPicker').addEventListener('input', function () { $('contrastTextHex').value = $('contrastTextPicker').value; update(); });
    $('contrastBgHex').addEventListener('input', update);
    $('contrastTextHex').addEventListener('input', update);
    $('contrastFont').addEventListener('input', update);
    $('contrastInvert').addEventListener('click', function () {
      var bg = hexToRgb($('contrastBgHex').value), text = hexToRgb($('contrastTextHex').value);
      if (bg && text) {
        $('contrastBgHex').value = rgbToHex(255 - bg.r, 255 - bg.g, 255 - bg.b);
        $('contrastTextHex').value = rgbToHex(255 - text.r, 255 - text.g, 255 - text.b);
        update();
      }
    });
    $('contrastCopy').addEventListener('click', function () { copyText('background: ' + $('contrastBgHex').value + '; color: ' + $('contrastTextHex').value + ';', ' CSS 颜色'); });
    update();
  }

  /* Palette extraction */
  function setupPalette() {
    if (!$('paletteInput')) return;
    var colors = [];
    var imageUrl = '';
    function render() {
      $('paletteGrid').replaceChildren();
      $('paletteDownload').hidden = !colors.length;
      colors.forEach(function (color, index) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'palette-swatch';
        item.style.background = color;
        item.style.color = textColorForBackground(color);
        item.title = '点击复制 ' + color;
        item.innerHTML = '<strong>' + color + '</strong><small>#' + (index + 1) + '</small>';
        item.addEventListener('click', function () { copyText(color, ' 颜色值'); });
        $('paletteGrid').appendChild(item);
      });
    }
    function extract(image) {
      var canvas = document.createElement('canvas');
      var scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      var context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      var pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      var map = new Map();
      for (var index = 0; index < pixels.length; index += 40) {
        if (pixels[index + 3] < 128) continue;
        var r = Math.min(255, Math.round(pixels[index] / 16) * 16);
        var g = Math.min(255, Math.round(pixels[index + 1] / 16) * 16);
        var b = Math.min(255, Math.round(pixels[index + 2] / 16) * 16);
        var color = rgbToHex(r, g, b);
        map.set(color, (map.get(color) || 0) + 1);
      }
      colors = Array.from(map.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10).map(function (entry) { return entry[0]; });
      render();
      setStatus('paletteStatus', '已提取 ' + colors.length + ' 个主要颜色', true);
    }
    $('paletteInput').addEventListener('change', function () {
      var file = $('paletteInput').files[0];
      if (!file) return;
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(file);
      $('paletteImage').src = imageUrl;
      $('paletteImage').hidden = false;
      $('paletteImage').onload = function () { extract($('paletteImage')); };
      setStatus('paletteStatus', '正在读取图片…');
    });
    $('paletteRandom').addEventListener('click', function () {
      colors = Array.from({ length: 10 }, randomHex);
      render();
      setStatus('paletteStatus', '已生成随机调色板', true);
    });
    $('paletteDownload').addEventListener('click', function () {
      if (!colors.length) return;
      var cell = 120, columns = 5;
      var canvas = document.createElement('canvas');
      canvas.width = cell * columns;
      canvas.height = cell * Math.ceil(colors.length / columns);
      var context = canvas.getContext('2d');
      colors.forEach(function (color, index) {
        var x = index % columns * cell, y = Math.floor(index / columns) * cell;
        context.fillStyle = color; context.fillRect(x, y, cell, cell);
        context.fillStyle = textColorForBackground(color); context.font = '700 16px sans-serif'; context.textAlign = 'center'; context.fillText(color, x + cell / 2, y + cell / 2);
      });
      var link = document.createElement('a'); link.download = 'palette.png'; link.href = canvas.toDataURL('image/png'); link.click();
    });
  }

  /* Color mixer */
  function setupMixer() {
    if (!$('mixerColor1Hex')) return;
    function update() {
      var first = normalizeHex($('mixerColor1Hex').value), second = normalizeHex($('mixerColor2Hex').value);
      if (!first || !second) { setStatus('mixerStatus', '请输入有效的 HEX 颜色'); return; }
      $('mixerColor1Picker').value = first; $('mixerColor2Picker').value = second;
      var ratio = Number($('mixerRatio').value), a = hexToRgb(first), b = hexToRgb(second);
      var mixed = rgbToHex(a.r + (b.r - a.r) * ratio / 100, a.g + (b.g - a.g) * ratio / 100, a.b + (b.b - a.b) * ratio / 100);
      $('mixerRatioValue').textContent = ratio + '%';
      $('mixerResult').style.background = mixed; $('mixerResult').style.color = textColorForBackground(mixed);
      $('mixerResultHex').textContent = mixed;
      $('mixerGradient').style.background = 'linear-gradient(90deg, ' + first + ', ' + mixed + ', ' + second + ')';
      $('mixerCopy').dataset.copyValue = mixed;
      setStatus('mixerStatus', '0% 为颜色 1，100% 为颜色 2', true);
    }
    $('mixerColor1Picker').addEventListener('input', function () { $('mixerColor1Hex').value = $('mixerColor1Picker').value; update(); });
    $('mixerColor2Picker').addEventListener('input', function () { $('mixerColor2Hex').value = $('mixerColor2Picker').value; update(); });
    $('mixerColor1Hex').addEventListener('input', update); $('mixerColor2Hex').addEventListener('input', update); $('mixerRatio').addEventListener('input', update);
    $('mixerSwap').addEventListener('click', function () { var value = $('mixerColor1Hex').value; $('mixerColor1Hex').value = $('mixerColor2Hex').value; $('mixerColor2Hex').value = value; update(); });
    $('mixerCopy').addEventListener('click', function () { copyText($('mixerResultHex').textContent, '混合颜色'); });
    update();
  }

  /* CSS gradient generator */
  function setupGradient() {
    if (!$('gradientColors')) return;
    var colors = ['#FF512F', '#DD2476'];
    var presets = [
      ['Sunset', 90, ['#ff512f', '#dd2476']], ['Ocean', 135, ['#667eea', '#764ba2']], ['Sky', 90, ['#89f7fe', '#66a6ff']],
      ['Fire', 45, ['#f12711', '#f5af19']], ['Forest', 135, ['#134e5e', '#71b280']], ['Mint', 90, ['#96e6a1', '#d4fc79']],
      ['Berry', 45, ['#833ab4', '#fd1d1d', '#fcb045']], ['Night', 135, ['#232526', '#414345']], ['Cloud', 135, ['#e0eafc', '#cfdef3']], ['Cherry', 90, ['#ff0844', '#ffb199']]
    ];
    function currentGradient() {
      var type = $('gradientType').value;
      return type === 'linear' ? 'linear-gradient(' + $('gradientAngle').value + 'deg, ' + colors.join(', ') + ')' : 'radial-gradient(circle, ' + colors.join(', ') + ')';
    }
    function update() {
      $('gradientAngleValue').textContent = $('gradientAngle').value + '°';
      $('gradientAngle').disabled = $('gradientType').value !== 'linear';
      var value = currentGradient();
      $('gradientPreview').style.background = value;
      $('gradientCss').textContent = 'background: ' + value + ';';
    }
    function renderColors() {
      $('gradientColors').replaceChildren();
      colors.forEach(function (color, index) {
        var row = document.createElement('div'); row.className = 'gradient-color-row';
        var picker = document.createElement('input'); picker.type = 'color'; picker.value = normalizeHex(color) || '#000000'; picker.setAttribute('aria-label', '颜色 ' + (index + 1));
        var text = document.createElement('input'); text.type = 'text'; text.className = 'tool-text-input'; text.value = color; text.maxLength = 7; text.setAttribute('aria-label', '颜色 ' + (index + 1) + ' HEX');
        var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'el-button'; remove.textContent = '删除'; remove.disabled = colors.length <= 2;
        picker.addEventListener('input', function () { colors[index] = picker.value.toUpperCase(); text.value = colors[index]; update(); });
        text.addEventListener('input', function () { var value = normalizeHex(text.value); if (value) { colors[index] = value; picker.value = value; update(); } });
        remove.addEventListener('click', function () { colors.splice(index, 1); renderColors(); update(); });
        row.appendChild(picker); row.appendChild(text); row.appendChild(remove); $('gradientColors').appendChild(row);
      });
    }
    presets.forEach(function (preset) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'gradient-preset'; button.textContent = preset[0]; button.style.background = 'linear-gradient(120deg, ' + preset[2].join(', ') + ')';
      button.addEventListener('click', function () { colors = preset[2].slice(); $('gradientAngle').value = preset[1]; $('gradientType').value = 'linear'; renderColors(); update(); });
      $('gradientPresets').appendChild(button);
    });
    $('gradientType').addEventListener('change', update); $('gradientAngle').addEventListener('input', update);
    $('gradientAdd').addEventListener('click', function () { colors.push(randomHex()); renderColors(); update(); });
    $('gradientRandom').addEventListener('click', function () { colors = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, randomHex); $('gradientAngle').value = Math.floor(Math.random() * 360); renderColors(); update(); });
    $('gradientCopy').addEventListener('click', function () { copyText($('gradientCss').textContent, ' CSS 渐变'); });
    renderColors(); update();
  }

  /* Grid gradient generator */
  function setupGridGradient() {
    if (!$('gridRows')) return;
    var latestColors = [];
    function render() {
      var rows = Number($('gridRows').value), cols = Number($('gridCols').value), amount = Number($('gridRandomness').value);
      $('gridRowsValue').textContent = rows; $('gridColsValue').textContent = cols; $('gridRandomnessValue').textContent = amount + '%';
      var start = hexToRgb($('gridStartColor').value) || { r: 0, g: 0, b: 0 }, end = hexToRgb($('gridEndColor').value) || { r: 255, g: 255, b: 255 };
      latestColors = [];
      $('gridPreview').replaceChildren();
      var total = rows * cols;
      for (var index = 0; index < total; index += 1) {
        var t = total <= 1 ? 0 : index / (total - 1);
        var color = rgbToHex(start.r + (end.r - start.r) * t + (Math.random() - 0.5) * amount * 2, start.g + (end.g - start.g) * t + (Math.random() - 0.5) * amount * 2, start.b + (end.b - start.b) * t + (Math.random() - 0.5) * amount * 2);
        latestColors.push(color);
        var cell = document.createElement('button'); cell.type = 'button'; cell.className = 'grid-color-cell'; cell.style.background = color; cell.style.color = textColorForBackground(color); cell.textContent = color; cell.title = '点击复制 ' + color; cell.addEventListener('click', (function (value) { return function () { copyText(value, '颜色值'); }; }(color)));
        $('gridPreview').appendChild(cell);
      }
    }
    ['gridRows', 'gridCols', 'gridRandomness', 'gridStartColor', 'gridEndColor'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('gridRandomize').addEventListener('click', function () { $('gridStartColor').value = randomHex(); $('gridEndColor').value = randomHex(); render(); });
    $('gridDownload').addEventListener('click', function () {
      var rows = Number($('gridRows').value), cols = Number($('gridCols').value), cellSize = 100;
      var canvas = document.createElement('canvas'); canvas.width = cols * cellSize; canvas.height = rows * cellSize;
      var context = canvas.getContext('2d');
      latestColors.forEach(function (color, index) { var x = index % cols * cellSize, y = Math.floor(index / cols) * cellSize; context.fillStyle = color; context.fillRect(x, y, cellSize, cellSize); context.fillStyle = textColorForBackground(color); context.font = '700 14px sans-serif'; context.textAlign = 'center'; context.fillText(color, x + cellSize / 2, y + cellSize / 2); });
      var link = document.createElement('a'); link.download = 'grid-gradient.png'; link.href = canvas.toDataURL('image/png'); link.click();
    });
    render();
  }

  /* Existing static-page tools */
  function setupExistingTools() {
    if ($('jsonFormat') && !$('jsonOutput')) return;
    if ($('colorPicker') && $('colorHex')) {
      function updateColor(value) {
        var rgb = hexToRgb(value);
        if (!rgb) { $('colorHex').classList.add('has-error'); return; }
        $('colorHex').classList.remove('has-error');
        var hsl = rgbToHsl(rgb);
        $('colorPicker').value = normalizeHex(value);
        $('colorPreview').style.background = normalizeHex(value);
        $('colorRgb').textContent = 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')';
        $('colorHsl').textContent = 'hsl(' + hsl.h + '°, ' + hsl.s + '%, ' + hsl.l + '%)';
        $('colorCss').textContent = '--brand-color: ' + normalizeHex(value) + ';';
      }
      $('colorPicker').addEventListener('input', function () { $('colorHex').value = $('colorPicker').value; updateColor($('colorPicker').value); });
      $('colorHex').addEventListener('input', function () { updateColor($('colorHex').value); });
      updateColor($('colorHex').value || '#6D7CF4');
    }
    if ($('urlEncode')) {
      function transform(input, output, status, fn) { try { $(output).value = fn($(input).value); setStatus(status, '转换完成', true); } catch (error) { setStatus(status, '无法转换：' + error.message); } }
      $('urlEncode').addEventListener('click', function () { transform('urlInput', 'urlOutput', 'urlStatus', encodeURIComponent); });
      $('urlDecode').addEventListener('click', function () { transform('urlInput', 'urlOutput', 'urlStatus', decodeURIComponent); });
    }
    if ($('randomImageRefresh')) {
      function randomImage() { var seed = Date.now() + Math.floor(Math.random() * 10000), category = $('randomImageCategory').value, url = 'https://loremflickr.com/900/560/' + category + '?lock=' + seed; $('randomImagePreview').src = url; $('randomImageSource').href = url; setStatus('randomImageStatus', '已更新' + $('randomImageCategory').selectedOptions[0].text, true); }
      $('randomImageRefresh').addEventListener('click', randomImage); $('randomImageCategory').addEventListener('change', randomImage); randomImage();
    }
  }

  installFilters();
  setupCopyButtons();
  setupBase64();
  setupJSON();
  setupHash();
  setupJWT();
  setupUUID();
  setupRegex();
  setupTime();
  setupWorldTime();
  setupDateCalculator();
  setupTextStats();
  setupImages();
  setupColorConverter();
  setupContrast();
  setupPalette();
  setupMixer();
  setupGradient();
  setupGridGradient();
  setupExistingTools();
}());
