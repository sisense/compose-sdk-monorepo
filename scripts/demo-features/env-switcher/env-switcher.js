/**
 * CSDK demo — environment-switcher.
 *
 * Fixed "⚙ Env" button (bottom-right).
 * States:
 * - Black = built-in default active,
 * - Green = custom environment active.
 * Opens a panel to add/select/delete named environments stored in localStorage.
 *
 * localStorage keys:
 *   'csdk_demo_active_env'  { url, token, isDefault? } | absent — active override.
 *       Read by: demo-app-config.ts (sdk-ui and Angular) · App.vue · react-ts-demo/main.tsx
 *       isDefault marks a refreshed token for the built-in default (widget only).
 *   'csdk_demo_envs'  [{ id, label, url, token, auth? }] — saved envs list (widget only);
 *       auth is 'token' or 'login', the way the form last got the token.
 *   'csdk_demo_creds'  { [url]: { username, password } } — login per server, used to get a
 *       new token (widget only).
 *   'csdk_demo_last_creds'  { username, password } — the login saved last, for any server;
 *       prefills a server that has none yet (widget only).
 *
 * Token: on load the widget checks the current token with GET api/users/loggedin and,
 * when it fails (401, another error, or no answer), only turns red until a reload with a
 * working token. A new token comes from the user: the refresh button of the server
 * in use logs in with its stored credentials (POST api/v1/authentication/login), and each
 * row's edit button opens the add form for that row (token or login).
 * The built-in default { url, token } comes from window.__CSDK_DEMO_DEFAULT_ENV__,
 * set by vite-plugin.mjs (React / Vue) and main.ts (Angular).
 *
 * Injected via:
 *   React / Vue  — vite-plugin.mjs (transformIndexHtml in each Vite config)
 *   Angular      — angular.json "scripts" array
 *
 * This file is the single source of truth. Never duplicate this logic.
 */
(function () {
  'use strict';

  const KEY_ACTIVE = 'csdk_demo_active_env';
  const KEY_ENVS = 'csdk_demo_envs';
  const KEY_CREDS = 'csdk_demo_creds';
  const ARIA_PRESSED = 'aria-pressed';
  const KEY_LAST_CREDS = 'csdk_demo_last_creds';
  const NO_CREDS = { username: '', password: '' };

  /* ── Storage ────────────────────────────────────────────────────────────── */

  function loadEnvs() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY_ENVS) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  function saveEnvs(list) {
    localStorage.setItem(KEY_ENVS, JSON.stringify(list));
  }

  function loadActive() {
    try {
      return JSON.parse(localStorage.getItem(KEY_ACTIVE) || 'null');
    } catch {
      return null;
    }
  }

  /** True when a saved / custom environment (not the built-in default) is active. */
  function isCustom(active) {
    return !!active && !active.isDefault;
  }

  /** Set the active override (or clear it) and reload the page. */
  function activate(env) {
    if (env) {
      const value = { url: env.url, token: env.token };
      if (env.isDefault) value.isDefault = true;
      localStorage.setItem(KEY_ACTIVE, JSON.stringify(value));
    } else localStorage.removeItem(KEY_ACTIVE);
    location.reload();
  }

  function credsKey(url) {
    return url.replace(/\/+$/, '');
  }
  function readJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }
  function loadCredsMap() {
    return readJson(KEY_CREDS, {});
  }
  /** Login saved for exactly the server at url, else empty. Refresh sends only this one. */
  function loadOwnCreds(url) {
    const own = loadCredsMap()[credsKey(url)];
    return own && own.username ? own : NO_CREDS;
  }
  /** Form prefill: this server's login, else the login saved last for any server, else empty. */
  function loadCreds(url) {
    const own = loadOwnCreds(url);
    if (own.username) return own;
    // A login saved before KEY_LAST_CREDS existed counts as the last one.
    const last =
      readJson(KEY_LAST_CREDS, null) ||
      Object.values(loadCredsMap()).find(function (c) {
        return c && c.username;
      });
    return last && last.username ? last : NO_CREDS;
  }
  function saveCreds(url, creds) {
    const map = loadCredsMap();
    map[credsKey(url)] = creds;
    localStorage.setItem(KEY_CREDS, JSON.stringify(map));
    localStorage.setItem(KEY_LAST_CREDS, JSON.stringify(creds));
  }

  /** The environment the app runs against: the override, else the built-in default. */
  function currentEnv() {
    return loadActive() || window.__CSDK_DEMO_DEFAULT_ENV__ || null;
  }

  /* ── Sisense API ────────────────────────────────────────────────────────── */

  function apiUrl(base, path) {
    return base.replace(/\/+$/, '') + '/' + path;
  }

  /** Resolves to a new access token; rejects with the server's reason. */
  async function login(url, creds) {
    const r = await fetch(apiUrl(url, 'api/v1/authentication/login'), {
      method: 'POST',
      headers: { accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body:
        'username=' +
        encodeURIComponent(creds.username) +
        '&password=' +
        encodeURIComponent(creds.password),
    });
    const body = await r.json().catch(() => null);
    if (r.ok && body && body.access_token) return body.access_token;
    const reason = (body && body.error && body.error.message) || 'HTTP ' + r.status;
    throw new Error('Login as ' + creds.username + ' failed: ' + reason);
  }

  /** Log in to env's server with its saved credentials, store the token and reload. */
  function refreshToken(env) {
    return login(env.url, loadOwnCreds(env.url)).then(function (token) {
      applyToken(env, token); // reloads
      return token;
    });
  }

  /**
   * Resolves to null when the instance accepts the token, else to the reason it does not.
   * api/users/loggedin, not api/v1/users/loggedin: some instances lack the v1 route and answer 422.
   */
  function checkToken(env) {
    if (!env.token) return Promise.resolve('No token is set');
    return fetch(apiUrl(env.url, 'api/users/loggedin'), {
      headers: { Authorization: 'Bearer ' + env.token },
    }).then(
      function (r) {
        if (r.ok) return null;
        return r.status === 401
          ? 'The instance rejects the current token'
          : 'The instance answered HTTP ' + r.status;
      },
      function () {
        return 'Cannot reach the instance';
      },
    );
  }

  /** Store a new token for env (and the saved env it came from) and reload. */
  function applyToken(env, token) {
    const envs = loadEnvs();
    const saved = envs.filter(function (e) {
      return e.url === env.url && e.token === env.token;
    });
    saved.forEach(function (e) {
      e.token = token;
    });
    if (saved.length) saveEnvs(envs);
    activate({ url: env.url, token: token, isDefault: !isCustom(loadActive()) });
  }

  function genId() {
    return '_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  /* ── DOM helpers ────────────────────────────────────────────────────────── */

  function el(tag, css) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    return e;
  }

  /** Labeled input group. Returns { wrap, input }. */
  function inp(labelText, type, placeholder) {
    const wrap = el('div', 'margin-bottom:.45rem;');
    const label = el(
      'label',
      'display:block;font-size:.72rem;font-weight:600;color:#3f3f46;margin-bottom:.15rem;',
    );
    label.textContent = labelText;
    const input = el(
      'input',
      'width:100%;box-sizing:border-box;padding:.35rem .5rem;border:1px solid #d4d4d8;' +
        'border-radius:4px;font-size:.78rem;outline:none;',
    );
    input.type = type;
    input.placeholder = placeholder;
    wrap.appendChild(label);
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  /* ── Environment-switcher ─────────────────────────────────────────────────────────────── */

  const PRIORITY = 10; // toolbar slot — rightmost

  // ── Shared demo toolbar ─────────────────────────────────────────────────
  // One fixed container (bottom-right). Each feature self-registers with a
  // priority value — lower number = closer to the right edge:
  //   env-switcher=10  ·  source-link=20  ·  back-nav=30
  // Features may run in any order; the container is lazy-created on first use.
  function addToToolbar(element, priority) {
    let t = document.getElementById('csdk-demo-toolbar');
    if (!t) {
      t = document.createElement('div');
      t.id = 'csdk-demo-toolbar';
      t.style.cssText =
        'position:fixed;bottom:1rem;right:1rem;z-index:9999;' +
        'display:flex;flex-direction:row-reverse;gap:.5rem;align-items:center;';
      document.body.appendChild(t);
    }
    element.dataset.csdkPriority = String(priority);
    let sibling = null;
    for (let i = 0; i < t.children.length; i++) {
      if (Number(t.children[i].dataset.csdkPriority || 0) > priority) {
        sibling = t.children[i];
        break;
      }
    }
    t.insertBefore(element, sibling);
  }

  function init() {
    /* Skip entirely when running under visual regression tests. */
    if (window.__CSDK_DISABLE_DEMO_BAR__) return;

    if (document.getElementById('csdk-env-switcher')) return;

    // position:relative so the absolute-positioned panel opens relative to this wrapper.
    const wrapper = el(
      'div',
      'position:relative;font-family:system-ui,sans-serif;font-size:.8rem;',
    );
    wrapper.id = 'csdk-env-switcher';

    /* Button — label is always "⚙ Env"; only background changes */
    const btn = el(
      'button',
      'padding:.45rem .85rem;border:none;border-radius:6px;cursor:pointer;' +
        'font-family:system-ui,sans-serif;font-size:.8rem;font-weight:600;letter-spacing:.01em;' +
        'color:#fff;background:rgba(0,0,0,.72);' +
        'box-shadow:0 2px 8px rgba(0,0,0,.3);transition:background .15s;',
    );
    btn.title = 'Environment settings';
    btn.innerHTML = '&#9881; Env';

    /* Panel */
    const panel = el(
      'div',
      'display:none;position:absolute;bottom:calc(100% + .6rem);right:0;width:300px;' +
        'background:#fff;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.18);' +
        'border:1px solid #e4e4e7;overflow:hidden;',
    );

    const ICONS = {
      refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    };

    function setPressed(b, pressed) {
      b.setAttribute(ARIA_PRESSED, String(pressed));
      b.style.background = pressed ? '#e4e4e7' : '#fff';
    }

    /** 24px outlined icon button for a row; its click never selects the row. */
    function iconBtn(icon, title, onClick) {
      const b = el(
        'button',
        'flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;' +
          'width:24px;height:24px;padding:0;border:1px solid #e4e4e7;border-radius:6px;' +
          'background:#fff;color:#52525b;cursor:pointer;transition:background .1s,color .1s;',
      );
      b.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        ICONS[icon] +
        '</svg>';
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('mouseover', function () {
        b.style.background = '#f4f4f5';
        b.style.color = '#18181b';
      });
      b.addEventListener('mouseout', function () {
        setPressed(b, b.getAttribute(ARIA_PRESSED) === 'true');
        b.style.color = '#52525b';
      });
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        onClick(b);
      });
      return b;
    }

    const hdr = el(
      'div',
      'display:flex;align-items:center;justify-content:space-between;' +
        'padding:.45rem .6rem .45rem .8rem;background:#f4f4f5;border-bottom:1px solid #e4e4e7;',
    );
    const hdrTitle = el('strong', 'font-size:.78rem;color:#18181b;');
    hdrTitle.textContent = 'Sisense Environment';
    hdr.appendChild(hdrTitle);
    hdr.appendChild(
      iconBtn('close', 'Close', function () {
        panel.style.display = 'none';
      }),
    );

    const listEl = el('div', 'max-height:240px;overflow-y:auto;border-bottom:1px solid #e4e4e7;');
    const statusEl = el(
      'div',
      'display:none;padding:.4rem .75rem;font-size:.7rem;word-break:break-word;' +
        'border-bottom:1px solid #e4e4e7;',
    );
    // Holds the add / edit form; empty while no form is open.
    const editorEl = el('div', '');
    const footerEl = el('div', 'padding:.5rem .75rem;');

    panel.appendChild(hdr);
    panel.appendChild(listEl);
    panel.appendChild(statusEl);
    panel.appendChild(editorEl);
    panel.appendChild(footerEl);
    wrapper.appendChild(btn);
    wrapper.appendChild(panel);
    addToToolbar(wrapper, PRIORITY);

    /** Which form is open: 'new', 'default', a saved env id, or null. */
    let editing = null;

    /* ── Buttons ─────────────────────────────────────────────────────────── */

    function showStatus(message, isError) {
      statusEl.style.display = message ? 'block' : 'none';
      statusEl.style.color = isError ? '#dc2626' : '#71717a';
      statusEl.textContent = message;
    }

    function textBtn(text, primary, onClick) {
      const b = el(
        'button',
        'flex:1;display:inline-flex;align-items:center;justify-content:center;gap:.3rem;' +
          'padding:.4rem .6rem;border-radius:6px;cursor:pointer;font-size:.77rem;font-weight:500;' +
          'transition:background .1s;' +
          (primary
            ? 'background:#18181b;color:#fff;border:1px solid #18181b;'
            : 'background:#fff;color:#18181b;border:1px solid #e4e4e7;'),
      );
      b.textContent = text;
      b.addEventListener('mouseover', function () {
        b.style.background = primary ? '#3f3f46' : '#f4f4f5';
      });
      b.addEventListener('mouseout', function () {
        b.style.background = primary ? '#18181b' : '#fff';
      });
      b.addEventListener('click', function () {
        onClick(b);
      });
      return b;
    }

    /** Two-option switch. Returns { wrap, value() }. */
    function segmented(options, value, onChange) {
      const wrap = el(
        'div',
        'display:flex;gap:2px;padding:2px;background:#f4f4f5;border:1px solid #e4e4e7;' +
          'border-radius:7px;margin-bottom:.5rem;',
      );
      const buttons = options.map(function (o) {
        const b = el(
          'button',
          'flex:1;padding:.3rem;border:none;border-radius:5px;cursor:pointer;font-size:.74rem;' +
            'font-weight:500;',
        );
        b.type = 'button';
        b.textContent = o.label;
        b.addEventListener('click', function () {
          select(o.value);
          onChange(o.value);
        });
        wrap.appendChild(b);
        return b;
      });
      function select(v) {
        value = v;
        options.forEach(function (o, i) {
          const on = o.value === v;
          buttons[i].setAttribute(ARIA_PRESSED, String(on));
          buttons[i].style.background = on ? '#fff' : 'transparent';
          buttons[i].style.color = on ? '#18181b' : '#71717a';
          buttons[i].style.boxShadow = on ? '0 1px 2px rgba(0,0,0,.12)' : 'none';
        });
      }
      select(value);
      return {
        wrap: wrap,
        value: function () {
          return value;
        },
      };
    }

    /* ── Environment form (add + edit) ──────────────────────────────────── */

    /**
     * Name, URL and how to authenticate: a pasted token, or a login (prefilled with the
     * server's saved credentials, else the defaults) that fetches a token on submit.
     * Resolves submit(values) with { label, url, auth, token }.
     */
    function envForm(opts) {
      const env = opts.env || {};
      const fixed = !!opts.fixed; // the built-in default: name and URL come from the build
      const nameF = inp('Name', 'text', 'Production');
      const urlF = inp('URL', 'url', 'https://your-instance.sisense.com');
      nameF.input.value = env.label || '';
      urlF.input.value = env.url || '';
      if (fixed) {
        [nameF, urlF].forEach(function (f) {
          f.input.disabled = true;
          f.input.style.background = '#f4f4f5';
          f.input.style.color = '#71717a';
        });
      }

      const creds = loadCreds(env.url || '');
      const savedLogin = env.url && loadCredsMap()[credsKey(env.url)];
      const userF = inp('Username', 'text', 'user@example.com');
      const passF = inp('Password', 'password', '');
      userF.input.value = creds.username;
      passF.input.value = creds.password;
      const tokF = inp('Token', 'password', 'API token');
      tokF.input.value = env.token || '';

      const loginBox = el('div', '');
      loginBox.appendChild(userF.wrap);
      loginBox.appendChild(passF.wrap);
      const tokenBox = el('div', '');
      tokenBox.appendChild(tokF.wrap);

      function showAuth(auth) {
        loginBox.style.display = auth === 'login' ? 'block' : 'none';
        tokenBox.style.display = auth === 'token' ? 'block' : 'none';
      }
      const auth = segmented(
        [
          { value: 'token', label: 'Token' },
          { value: 'login', label: 'Login' },
        ],
        env.auth || (savedLogin || !env.token ? 'login' : 'token'),
        showAuth,
      );
      showAuth(auth.value());

      const authLabel = el(
        'div',
        'font-size:.72rem;font-weight:600;color:#3f3f46;margin:.15rem 0 .25rem;',
      );
      authLabel.textContent = 'Authentication';

      function required(f) {
        const ok = !!f.input.value.trim();
        f.input.style.borderColor = ok ? '' : '#ef4444';
        if (!ok) f.input.focus();
        return ok;
      }

      const box = el(
        'div',
        'padding:.6rem .75rem .7rem;border-bottom:1px solid #e4e4e7;background:#fafafa;',
      );
      const submitBtn = textBtn(opts.submitText, true, function (b) {
        if (!required(nameF) || !required(urlF)) return;
        const mode = auth.value();
        if (mode === 'token' ? !required(tokF) : !required(userF)) return;
        const url = urlF.input.value.trim();
        let token;
        if (mode === 'token') token = Promise.resolve(tokF.input.value.trim());
        else {
          const next = { username: userF.input.value.trim(), password: passF.input.value };
          showStatus('Logging in as ' + next.username + '…', false);
          // Save only a login that works, so a typo never replaces a working one.
          token = login(url, next).then(function (t) {
            if (box.isConnected) saveCreds(url, next);
            return t;
          });
        }
        b.disabled = true;
        token
          .then(function (t) {
            if (!box.isConnected) return null; // see the catch
            showStatus('', false);
            opts.submit({ label: nameF.input.value.trim(), url: url, auth: mode, token: t });
            return null;
          })
          .catch(function (e) {
            // Cancel, or opening another form, removed this one: drop its late result.
            if (!box.isConnected) return;
            b.disabled = false;
            showStatus(e.message, true);
          });
      });
      const cancelBtn = textBtn('Cancel', false, function () {
        closeEditor();
      });
      const buttons = el('div', 'display:flex;gap:.4rem;margin-top:.2rem;');
      buttons.appendChild(cancelBtn);
      buttons.appendChild(submitBtn);

      [nameF.wrap, urlF.wrap, authLabel, auth.wrap, loginBox, tokenBox, buttons].forEach(function (
        n,
      ) {
        box.appendChild(n);
      });
      return box;
    }

    function closeEditor() {
      editing = null;
      while (editorEl.firstChild) editorEl.removeChild(editorEl.firstChild);
      renderPanel();
    }

    /** Opens the form for key ('new', 'default' or a saved env id); a second click closes it. */
    function toggleEditor(key) {
      if (editing === key) {
        closeEditor();
        return;
      }
      editing = key;
      while (editorEl.firstChild) editorEl.removeChild(editorEl.firstChild);
      const builtIn = window.__CSDK_DEMO_DEFAULT_ENV__ || { url: '', token: '' };
      const active = loadActive();
      let form;
      if (key === 'new') {
        form = envForm({
          submitText: 'Add & apply',
          submit: function (v) {
            const env = { id: genId(), label: v.label, url: v.url, token: v.token, auth: v.auth };
            saveEnvs(loadEnvs().concat([env]));
            activate(env); // reloads
          },
        });
      } else if (key === 'default') {
        const current = active && active.isDefault ? active : builtIn;
        form = envForm({
          env: { label: 'Default', url: builtIn.url, token: current.token },
          fixed: true,
          submitText: 'Save & use',
          submit: function (v) {
            activate({ url: v.url, token: v.token, isDefault: true }); // reloads
          },
        });
      } else {
        const env = loadEnvs().find(function (e) {
          return e.id === key;
        });
        if (!env) return;
        const wasActive = isCustom(active) && active.url === env.url && active.token === env.token;
        form = envForm({
          env: env,
          submitText: 'Save',
          submit: function (v) {
            const updated = Object.assign({}, env, v);
            saveEnvs(
              loadEnvs().map(function (e) {
                return e.id === env.id ? updated : e;
              }),
            );
            if (wasActive) activate(updated); // reloads
            else closeEditor();
          },
        });
      }
      editorEl.appendChild(form);
      renderPanel();
      const first = form.querySelector('input:not([disabled])');
      if (first) first.focus();
    }

    /* ── Rows ────────────────────────────────────────────────────────────── */

    function makeRow(label, url, isActive, editKey, onSelect, onDelete) {
      const row = el(
        'div',
        'display:flex;align-items:center;gap:.45rem;padding:.45rem .6rem .45rem .7rem;' +
          'cursor:pointer;border-bottom:1px solid #f4f4f5;' +
          (isActive ? 'background:#f0fdf4;' : ''),
      );
      row.addEventListener('mouseover', function () {
        if (!isActive) row.style.background = '#fafafa';
      });
      row.addEventListener('mouseout', function () {
        row.style.background = isActive ? '#f0fdf4' : '';
      });
      row.addEventListener('click', function () {
        if (!isActive) onSelect();
      });

      row.appendChild(
        el(
          'span',
          'flex-shrink:0;width:8px;height:8px;border-radius:50%;background:' +
            (isActive ? '#16a34a' : '#d4d4d8') +
            ';',
        ),
      );

      const text = el('div', 'flex:1;min-width:0;');
      const name = el(
        'span',
        'display:block;font-size:.78rem;font-weight:' +
          (isActive ? '700' : '500') +
          ';color:#18181b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
      );
      name.textContent = label;
      text.appendChild(name);
      if (url) {
        const hint = el(
          'span',
          'display:block;font-size:.69rem;color:#71717a;white-space:nowrap;overflow:hidden;' +
            'text-overflow:ellipsis;',
        );
        hint.textContent = url;
        text.appendChild(hint);
      }
      row.appendChild(text);

      const actions = el('div', 'display:flex;gap:.3rem;flex-shrink:0;');
      if (isActive && url) {
        const user = loadOwnCreds(url).username;
        const tip = user
          ? 'Get a new token: log in as ' + user
          : 'Get a new token: set a login first';
        actions.appendChild(
          iconBtn('refresh', tip, function (b) {
            if (!user) {
              showStatus('No login for this server yet. Enter one in the edit form.', true);
              if (editing !== editKey) toggleEditor(editKey);
              return;
            }
            b.disabled = true;
            const spin = b.firstChild.animate(
              [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }],
              { duration: 800, iterations: Infinity },
            );
            showStatus('Logging in as ' + user + '…', false);
            refreshToken(currentEnv()).catch(function (e) {
              spin.cancel();
              b.disabled = false;
              showStatus(e.message, true);
            });
          }),
        );
      }
      const edit = iconBtn('edit', 'Edit ' + label, function () {
        toggleEditor(editKey);
      });
      setPressed(edit, editing === editKey);
      actions.appendChild(edit);
      if (onDelete) actions.appendChild(iconBtn('close', 'Remove ' + label, onDelete));
      row.appendChild(actions);
      return row;
    }

    /* ── renderPanel ─────────────────────────────────────────────────────── */

    function renderPanel() {
      const active = isCustom(loadActive()) ? loadActive() : null;
      const envs = loadEnvs();
      const activeEnv =
        active &&
        envs.find(function (e) {
          return e.url === active.url && e.token === active.token;
        });

      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
      const builtIn = window.__CSDK_DEMO_DEFAULT_ENV__;
      listEl.appendChild(
        makeRow('Default', builtIn && builtIn.url, !active, 'default', function () {
          activate(null);
        }),
      );
      envs.forEach(function (env) {
        const isActive = !!activeEnv && env.id === activeEnv.id;
        listEl.appendChild(
          makeRow(
            env.label,
            env.url,
            isActive,
            env.id,
            function () {
              activate(env);
            },
            function () {
              saveEnvs(
                loadEnvs().filter(function (e) {
                  return e.id !== env.id;
                }),
              );
              if (isActive) activate(null); // reloads
              else if (editing === env.id) closeEditor();
              else renderPanel();
            },
          ),
        );
      });

      while (footerEl.firstChild) footerEl.removeChild(footerEl.firstChild);
      const add = textBtn('+ Add environment', false, function () {
        toggleEditor('new');
      });
      add.style.width = '100%';
      footerEl.appendChild(add);

      paintButton();
    }

    /** Set by the connection check on load; only a reload with a working token clears it. */
    let tokenRejected = false;

    /** Red while the token is rejected, else green for a custom env, else black. */
    function paintButton() {
      if (tokenRejected) btn.style.background = 'rgba(220,38,38,.9)';
      else if (isCustom(loadActive())) btn.style.background = 'rgba(22,163,74,.85)';
      else btn.style.background = 'rgba(0,0,0,.72)';
    }

    /* ── Events ──────────────────────────────────────────────────────────── */

    btn.addEventListener('click', function () {
      if (panel.style.display === 'none') {
        editing = null;
        while (editorEl.firstChild) editorEl.removeChild(editorEl.firstChild);
        renderPanel();
        panel.style.display = 'block';
      } else panel.style.display = 'none';
    });

    // composedPath: a click that re-renders the panel detaches its target, so contains() would miss it.
    document.addEventListener('click', function (e) {
      if (!e.composedPath().includes(wrapper)) panel.style.display = 'none';
    });

    paintButton();

    markRejectedToken();

    /* ── Token check (never logs in by itself) ───────────────────────────── */

    function markRejectedToken() {
      const env = currentEnv();
      // An empty built-in token means SSO / WAT setups, which use no token.
      if (!env || !env.url || (!env.token && !loadActive())) return;
      checkToken(env)
        .then(function (problem) {
          if (!problem) return null;
          tokenRejected = true;
          paintButton();
          btn.title = problem;
          showStatus(
            problem +
              '. Get a new token with the refresh button, or set a token or login with the edit button.',
            true,
          );
          return null;
        })
        .catch(function (e) {
          console.warn('[csdk env-switcher] token check failed:', e);
        });
    }
  }

  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
