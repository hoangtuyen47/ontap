/**
 * gas-bridge.js
 * Universal Polyfill cho google.script.run & google.script.url khi chạy trên GitHub Pages.
 * Kết nối trực tiếp tới Google Apps Script Web App (doPost JSON API) lưu dữ liệu trên Google Sheets.
 */
(function () {
  'use strict';

  // Nếu đang chạy thật bên trong iframe Google Apps Script thì không cần polyfill
  if (window.google && window.google.script && window.google.script.run) {
    return;
  }

  var APP_KEY = (window.APP_CONFIG && window.APP_CONFIG.appKey) || window.location.pathname;
  var STORAGE_KEY = 'GAS_API_URL::' + APP_KEY;

  function getApiUrl() {
    var fromStorage = '';
    try {
      fromStorage = (localStorage.getItem(STORAGE_KEY) || '').trim();
    } catch (e) {}
    var fromConfig = (
      (window.APP_CONFIG && window.APP_CONFIG.gasApiUrl) ||
      window.GAS_API_URL ||
      ''
    ).trim();

    if (fromStorage && isValidGasUrl(fromStorage)) return fromStorage;
    if (fromConfig && isValidGasUrl(fromConfig)) return fromConfig;
    return '';
  }

  function isValidGasUrl(url) {
    return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/i.test(url) ||
           /^https:\/\/script\.googleusercontent\.com\//i.test(url);
  }

  function saveApiUrl(url) {
    try {
      if (url) {
        localStorage.setItem(STORAGE_KEY, url.trim());
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {}
  }

  function showConfigModal(message) {
    if (document.getElementById('gas-bridge-modal')) {
      document.getElementById('gas-bridge-modal').style.display = 'flex';
      if (message) {
        var msgEl = document.getElementById('gas-bridge-status');
        if (msgEl) msgEl.textContent = message;
      }
      return;
    }

    var currentUrl = getApiUrl();
    var overlay = document.createElement('div');
    overlay.id = 'gas-bridge-modal';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,0.65);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;' +
      'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;backdrop-filter:blur(4px);';

    overlay.innerHTML =
      '<div style="background:#fff;color:#0f172a;max-width:520px;width:100%;border-radius:16px;' +
      'padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.25);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
      '<h3 style="margin:0;font-size:18px;font-weight:700;">Kết nối Google Sheets (Apps Script API)</h3>' +
      '<button id="gas-bridge-close" style="border:none;background:#f1f5f9;width:30px;height:30px;' +
      'border-radius:8px;cursor:pointer;font-size:16px;">✕</button>' +
      '</div>' +
      '<p style="margin:0 0 12px;font-size:13px;color:#475569;line-height:1.5;">' +
      'Dán đường dẫn Web App (<code>https://script.google.com/macros/s/.../exec</code>) sau khi triển khai file <code>backend/Code.gs</code> trên Google Sheets. ' +
      'Để áp dụng cho tất cả mọi người, hãy dán URL này vào file <code>config.js</code> rồi đẩy lên GitHub.' +
      '</p>' +
      '<input id="gas-bridge-input" type="url" placeholder="https://script.google.com/macros/s/.../exec" ' +
      'value="' + currentUrl.replace(/"/g, '&quot;') + '" ' +
      'style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #cbd5e1;' +
      'border-radius:10px;font-size:13px;outline:none;margin-bottom:10px;" />' +
      '<div id="gas-bridge-status" style="font-size:12px;min-height:18px;margin-bottom:12px;color:#b45309;">' +
      (message || '') +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">' +
      '<button id="gas-bridge-test" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;' +
      'background:#f8fafc;color:#0f172a;cursor:pointer;font-size:13px;font-weight:600;">Kiểm tra kết nối</button>' +
      '<button id="gas-bridge-save" style="padding:8px 16px;border-radius:8px;border:none;' +
      'background:#2563eb;color:#fff;cursor:pointer;font-size:13px;font-weight:600;">Lưu & Tải lại</button>' +
      '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var input = document.getElementById('gas-bridge-input');
    var status = document.getElementById('gas-bridge-status');

    document.getElementById('gas-bridge-close').onclick = function () {
      overlay.style.display = 'none';
    };

    document.getElementById('gas-bridge-test').onclick = function () {
      var u = input.value.trim();
      if (!isValidGasUrl(u)) {
        status.style.color = '#dc2626';
        status.textContent = 'URL chưa đúng định dạng https://script.google.com/macros/s/.../exec';
        return;
      }
      status.style.color = '#2563eb';
      status.textContent = 'Đang kiểm tra kết nối tới Google Apps Script...';
      callGasApi(u, '__ping__', [])
        .then(function (res) {
          status.style.color = '#16a34a';
          status.textContent = 'Kết nối thành công! (' + (res && res.app ? res.app : 'GAS API Online') + ')';
        })
        .catch(function (err) {
          status.style.color = '#dc2626';
          status.textContent = 'Lỗi kết nối: ' + err.message;
        });
    };

    document.getElementById('gas-bridge-save').onclick = function () {
      var u = input.value.trim();
      if (u && !isValidGasUrl(u)) {
        status.style.color = '#dc2626';
        status.textContent = 'URL chưa đúng định dạng https://script.google.com/macros/s/.../exec';
        return;
      }
      saveApiUrl(u);
      window.location.reload();
    };
  }

  function injectSettingsButton() {
    if (document.getElementById('gas-bridge-fab')) return;
    var btn = document.createElement('button');
    btn.id = 'gas-bridge-fab';
    btn.title = 'Cấu hình URL Google Sheets API';
    btn.textContent = '⚙ API';
    btn.style.cssText =
      'position:fixed;bottom:14px;right:14px;z-index:99999;padding:6px 11px;' +
      'border-radius:999px;border:1px solid rgba(148,163,184,0.45);' +
      'background:rgba(15,23,42,0.82);color:#f8fafc;font-size:11px;font-weight:600;' +
      'cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.2);opacity:0.72;transition:opacity .2s;';
    btn.onmouseenter = function () { btn.style.opacity = '1'; };
    btn.onmouseleave = function () { btn.style.opacity = '0.72'; };
    btn.onclick = function () { showConfigModal(''); };
    document.body.appendChild(btn);
  }

  function callGasApi(apiUrl, action, args) {
    var clientUrl = window.location.origin + window.location.pathname;
    return fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: action,
        args: args || [],
        clientUrl: clientUrl
      }),
      redirect: 'follow'
    }).then(function (resp) {
      return resp.text().then(function (text) {
        var data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          throw new Error(
            'Apps Script không trả về JSON (HTTP ' + resp.status + '). ' +
            'Hãy kiểm tra quyền triển khai Web App là "Bất kỳ ai" (Anyone) và đã cập nhật file backend/Code.gs mới nhất.'
          );
        }
        if (!data || data.ok === false) {
          throw new Error((data && data.error) || 'Lỗi không xác định từ Google Apps Script');
        }
        return data.result;
      });
    });
  }

  function createRunner(state) {
    var s = state || {
      successHandler: null,
      failureHandler: null,
      userObject: undefined
    };

    return new Proxy(function () {}, {
      get: function (_target, prop) {
        if (prop === 'withSuccessHandler') {
          return function (fn) {
            return createRunner({
              successHandler: fn,
              failureHandler: s.failureHandler,
              userObject: s.userObject
            });
          };
        }
        if (prop === 'withFailureHandler') {
          return function (fn) {
            return createRunner({
              successHandler: s.successHandler,
              failureHandler: fn,
              userObject: s.userObject
            });
          };
        }
        if (prop === 'withUserObject') {
          return function (obj) {
            return createRunner({
              successHandler: s.successHandler,
              failureHandler: s.failureHandler,
              userObject: obj
            });
          };
        }
        if (typeof prop === 'symbol' || prop === 'then') {
          return undefined;
        }

        // Bất kỳ tên hàm server nào (ví dụ: getData, saveRecord...)
        return function () {
          var args = Array.prototype.slice.call(arguments);
          var apiUrl = getApiUrl();
          if (!apiUrl) {
            var err = new Error('Chưa cấu hình URL Google Apps Script API (config.js).');
            if (document.body) {
              showConfigModal('Vui lòng nhập URL Google Apps Script Web App để kết nối Google Sheets.');
            }
            if (typeof s.failureHandler === 'function') {
              setTimeout(function () { s.failureHandler(err, s.userObject); }, 0);
            } else {
              console.error('[gas-bridge]', err.message);
            }
            return;
          }

          callGasApi(apiUrl, String(prop), args)
            .then(function (result) {
              if (typeof s.successHandler === 'function') {
                s.successHandler(result, s.userObject);
              }
            })
            .catch(function (err) {
              console.error('[gas-bridge] Lỗi gọi hàm ' + String(prop) + ':', err);
              if (typeof s.failureHandler === 'function') {
                s.failureHandler(err, s.userObject);
              }
            });
        };
      }
    });
  }

  // Polyfill google.script.url.getLocation
  function getLocationPolyfill(callback) {
    if (typeof callback !== 'function') return;
    var params = {};
    var parameters = {};
    try {
      var usp = new URLSearchParams(window.location.search);
      usp.forEach(function (val, key) {
        if (!(key in params)) params[key] = val;
        if (!parameters[key]) parameters[key] = [];
        parameters[key].push(val);
      });
    } catch (e) {}
    var hash = (window.location.hash || '').replace(/^#/, '');
    setTimeout(function () {
      callback({
        hash: hash,
        parameter: params,
        parameters: parameters
      });
    }, 0);
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner();
  window.google.script.url = window.google.script.url || {
    getLocation: getLocationPolyfill
  };
  window.google.script.history = window.google.script.history || {
    push: function (state, params, hash) {
      var url = new URL(window.location.href);
      if (params) {
        Object.keys(params).forEach(function (k) { url.searchParams.set(k, params[k]); });
      }
      if (hash !== undefined) url.hash = hash;
      window.history.pushState(state || {}, '', url.toString());
    },
    replace: function (state, params, hash) {
      var url = new URL(window.location.href);
      if (params) {
        Object.keys(params).forEach(function (k) { url.searchParams.set(k, params[k]); });
      }
      if (hash !== undefined) url.hash = hash;
      window.history.replaceState(state || {}, '', url.toString());
    },
    setChangeHandler: function () {}
  };

  window.GASBridge = {
    getApiUrl: getApiUrl,
    saveApiUrl: saveApiUrl,
    openSettings: showConfigModal,
    call: function (action, args) {
      var u = getApiUrl();
      if (!u) return Promise.reject(new Error('Chưa cấu hình GAS API URL'));
      return callGasApi(u, action, args || []);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectSettingsButton);
  } else {
    injectSettingsButton();
  }
})();
