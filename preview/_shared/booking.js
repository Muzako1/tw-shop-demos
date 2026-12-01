/* Preview booking/queue/quote client.
 * Demo default: localStorage only. To plug in Cloudflare Workers or Supabase later,
 * pass { store: new HttpStore({ baseUrl: "https://your-worker.example/api" }) }.
 * Do not put API secrets or service-role keys in this file.
 */
(function (global) {
  "use strict";

  var PHONE_RE = /^(09\d{8}|0\d{1,2}-?\d{6,8})$/;
  var NAME_RE = /^[\u4e00-\u9fffA-Za-z0-9·．.\-— ]{2,30}$/;

  function now() { return Date.now(); }

  function normalizePhone(s) {
    return String(s || "").replace(/[()\s]/g, "");
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function weekday(iso) {
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]).getDay();
  }

  function toMinutes(hhmm) {
    var p = hhmm.split(":").map(Number);
    return p[0] * 60 + p[1];
  }

  function fromMinutes(m) {
    return pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  }

  function uid(prefix) {
    return prefix + "-" + now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function LocalStore(storageKey) {
    this.storageKey = storageKey;
    this.kind = "local-demo";
  }
  LocalStore.prototype._load = function () {
    return readJson(this.storageKey, { appointments: [], tickets: [], quotes: [] });
  };
  LocalStore.prototype._save = function (data) { writeJson(this.storageKey, data); };
  LocalStore.prototype.listAppointments = function () { return this._load().appointments || []; };
  LocalStore.prototype.listTickets = function () { return this._load().tickets || []; };
  LocalStore.prototype.listQuotes = function () { return this._load().quotes || []; };
  LocalStore.prototype.addAppointment = function (row) {
    var d = this._load();
    d.appointments = d.appointments || [];
    d.appointments.push(row);
    this._save(d);
    return Promise.resolve(row);
  };
  LocalStore.prototype.addTicket = function (row) {
    var d = this._load();
    d.tickets = d.tickets || [];
    d.tickets.push(row);
    this._save(d);
    return Promise.resolve(row);
  };
  LocalStore.prototype.addQuote = function (row) {
    var d = this._load();
    d.quotes = d.quotes || [];
    d.quotes.push(row);
    this._save(d);
    return Promise.resolve(row);
  };

  /* Example of a later server-backed store (not used in this preview):
  function HttpStore(opts) {
    this.kind = "http";
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.request = function (method, path, body) {
      return fetch(this.baseUrl + path, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
        credentials: "omit"
      }).then(function (res) {
        if (!res.ok) throw new Error("server " + res.status);
        return res.json();
      });
    };
  }
  HttpStore.prototype.listAppointments = function () { return this.request("GET", "/appointments"); };
  HttpStore.prototype.addAppointment = function (row) { return this.request("POST", "/appointments", row); };
  */

  function PreviewApp(config) {
    this.config = config;
    this.store = config.store || new LocalStore(config.storageKey);
    this.slotMinutes = config.slotMinutes || 30;
    this.rateKey = (config.storageKey || "preview") + ":rate";
  }

  PreviewApp.prototype.hoursFor = function (iso) {
    var day = weekday(iso);
    var table = this.config.hours || {};
    return table[String(day)] || table[day] || [];
  };

  PreviewApp.prototype.isOpenDay = function (iso) {
    return this.hoursFor(iso).length > 0;
  };

  PreviewApp.prototype.slotsFor = function (iso) {
    var periods = this.hoursFor(iso);
    var step = this.slotMinutes;
    var slots = [];
    for (var i = 0; i < periods.length; i++) {
      var start = toMinutes(periods[i].open);
      var end = toMinutes(periods[i].close);
      for (var m = start; m + step <= end; m += step) {
        slots.push(fromMinutes(m));
      }
    }
    var taken = {};
    (this.store.listAppointments() || []).forEach(function (row) {
      if (row.date === iso && row.time) taken[row.time] = true;
    });
    return slots.map(function (t) { return { time: t, taken: !!taken[t] }; });
  };

  PreviewApp.prototype.validateContact = function (fields) {
    var errors = {};
    var name = String(fields.name || "").trim();
    var phone = normalizePhone(fields.phone);
    if (fields.website) {
      errors.form = "提交被拒絕。";
      return errors;
    }
    if (!NAME_RE.test(name)) {
      errors.name = "請輸入 2–30 字的姓名（勿填網址）。";
    }
    if (!PHONE_RE.test(phone)) {
      errors.phone = "請輸入有效的台灣手機或市話，例如 0912345678 或 03-1234567。";
    }
    if (fields.note && String(fields.note).length > 200) {
      errors.note = "備註請在 200 字以內。";
    }
    return errors;
  };

  PreviewApp.prototype._rateOk = function (max, windowMs) {
    var hits = (readJson(this.rateKey, []) || []).filter(function (t) { return now() - t < windowMs; });
    if (hits.length >= max) return false;
    hits.push(now());
    writeJson(this.rateKey, hits);
    return true;
  };

  PreviewApp.prototype._startedOk = function (formEl) {
    var started = Number(formEl && formEl.getAttribute("data-started") || 0);
    return started && now() - started >= 2500;
  };

  PreviewApp.prototype.submitAppointment = function (fields, formEl) {
    var errors = this.validateContact(fields);
    if (!fields.service) errors.service = "請選擇服務。";
    if (!fields.date) errors.date = "請選擇日期。";
    else if (!this.isOpenDay(fields.date)) errors.date = "這一天公休，請改選其他日期。";
    if (!fields.time) errors.time = "請選擇時段。";
    else {
      var ok = this.slotsFor(fields.date || "").some(function (s) { return s.time === fields.time && !s.taken; });
      if (!ok) errors.time = "此時段不可用，請另選。";
    }
    if (!this._startedOk(formEl)) errors.form = "請稍候再送出。";
    if (Object.keys(errors).length) return Promise.resolve({ ok: false, errors: errors });
    if (!this._rateOk(5, 15 * 60 * 1000)) {
      return Promise.resolve({ ok: false, errors: { form: "示範送出次數已達上限，請稍後再試。" } });
    }
    var row = {
      id: uid("apt"),
      name: String(fields.name).trim(),
      phone: normalizePhone(fields.phone),
      service: fields.service,
      date: fields.date,
      time: fields.time,
      note: String(fields.note || "").trim(),
      createdAt: new Date().toISOString(),
      demo: true
    };
    var self = this;
    return Promise.resolve(this.store.addAppointment(row)).then(function (saved) {
      return { ok: true, record: saved || row, mode: self.store.kind };
    });
  };

  PreviewApp.prototype.takeTicket = function (fields, formEl) {
    var errors = this.validateContact(fields);
    if (!this._startedOk(formEl)) errors.form = "請稍候再送出。";
    if (Object.keys(errors).length) return Promise.resolve({ ok: false, errors: errors });
    if (!this._rateOk(5, 15 * 60 * 1000)) {
      return Promise.resolve({ ok: false, errors: { form: "示範送出次數已達上限，請稍後再試。" } });
    }
    var open = this.store.listTickets().filter(function (t) { return t.status === "waiting"; });
    var seq = this.store.listTickets().length + 1;
    var row = {
      id: uid("tkt"),
      number: (this.config.ticketPrefix || "A") + pad(seq),
      name: String(fields.name).trim(),
      phone: normalizePhone(fields.phone),
      ahead: open.length,
      status: "waiting",
      createdAt: new Date().toISOString(),
      demo: true
    };
    var self = this;
    return Promise.resolve(this.store.addTicket(row)).then(function (saved) {
      return { ok: true, record: saved || row, mode: self.store.kind };
    });
  };

  PreviewApp.prototype.queueStatus = function (ticketNumber) {
    var tickets = this.store.listTickets().filter(function (t) { return t.status === "waiting"; });
    var idx = -1;
    for (var i = 0; i < tickets.length; i++) {
      if (tickets[i].number === ticketNumber) idx = i;
    }
    return {
      waiting: tickets.length,
      yours: ticketNumber || "",
      ahead: idx < 0 ? null : idx,
      demo: true
    };
  };

  PreviewApp.prototype.submitQuote = function (fields, formEl) {
    var errors = this.validateContact(fields);
    var detail = String(fields.detail || "").trim();
    if (detail.length < 4) errors.detail = "請簡述需要協助的項目（至少 4 個字）。";
    if (detail.length > 400) errors.detail = "說明請在 400 字以內。";
    if (!this._startedOk(formEl)) errors.form = "請稍候再送出。";
    if (Object.keys(errors).length) return Promise.resolve({ ok: false, errors: errors });
    if (!this._rateOk(5, 15 * 60 * 1000)) {
      return Promise.resolve({ ok: false, errors: { form: "示範送出次數已達上限，請稍後再試。" } });
    }
    var row = {
      id: uid("quo"),
      name: String(fields.name).trim(),
      phone: normalizePhone(fields.phone),
      detail: detail,
      prefer: String(fields.prefer || "").trim(),
      createdAt: new Date().toISOString(),
      demo: true
    };
    var self = this;
    return Promise.resolve(this.store.addQuote(row)).then(function (saved) {
      return { ok: true, record: saved || row, mode: self.store.kind };
    });
  };

  PreviewApp.prototype.stampForm = function (formEl) {
    if (formEl && !formEl.getAttribute("data-started")) {
      formEl.setAttribute("data-started", String(now()));
    }
  };

  PreviewApp.todayISO = todayISO;
  PreviewApp.normalizePhone = normalizePhone;
  PreviewApp.LocalStore = LocalStore;
  global.PreviewApp = PreviewApp;
})(window);
