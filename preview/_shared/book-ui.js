(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function showErrors(form, errors) {
    $all("[data-error]", form).forEach(function (el) { el.textContent = ""; });
    var box = $("[data-form-error]", form);
    if (box) box.textContent = errors.form || "";
    Object.keys(errors).forEach(function (k) {
      if (k === "form") return;
      var el = $('[data-error="' + k + '"]', form);
      if (el) el.textContent = errors[k];
    });
  }

  function values(form) {
    var data = {};
    $all("input, select, textarea", form).forEach(function (el) {
      data[el.name] = el.value;
    });
    return data;
  }

  function fillDates(select, app, days) {
    var start = new Date();
    var added = 0;
    select.innerHTML = "";
    var i = 0;
    while (added < days && i < 21) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      i += 1;
      if (!app.isOpenDay(iso)) continue;
      var opt = document.createElement("option");
      opt.value = iso;
      opt.textContent = iso + "（" + "日一二三四五六".charAt(d.getDay()) + "）";
      select.appendChild(opt);
      added += 1;
    }
  }

  function renderSlots(mount, app, date, selected) {
    mount.innerHTML = "";
    if (!date) return;
    var slots = app.slotsFor(date);
    if (!slots.length) {
      mount.innerHTML = "<p class='hint'>這一天沒有示範時段。</p>";
      return;
    }
    slots.forEach(function (s) {
      var id = "slot-" + s.time.replace(":", "");
      var lab = document.createElement("label");
      lab.className = "slot" + (s.taken ? " is-taken" : "");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "time";
      input.value = s.time;
      input.disabled = !!s.taken;
      if (selected && selected === s.time && !s.taken) input.checked = true;
      var span = document.createElement("span");
      span.textContent = s.taken ? s.time + " 已約滿" : s.time;
      lab.appendChild(input);
      lab.appendChild(span);
      lab.setAttribute("for", id);
      input.id = id;
      mount.appendChild(lab);
    });
  }

  function paintQueue(app, number) {
    var status = app.queueStatus(number);
    var el = $("[data-queue-board]");
    if (!el) return;
    var msg;
    if (status.yours && status.ahead != null) {
      msg = "你的號碼是 " + status.yours + "，前面還有 " + status.ahead + " 組（示範，只存在這個瀏覽器）。目前等候 " + status.waiting + " 組。";
    } else {
      msg = "目前等候 " + status.waiting + " 組（示範資料，只存在這個瀏覽器）。";
    }
    el.textContent = msg;
  }

  globalInit();

  function globalInit() {
    var cfgEl = document.getElementById("preview-config");
    if (!cfgEl || !window.PreviewApp) return;
    var config;
    try { config = JSON.parse(cfgEl.textContent); } catch (e) { return; }
    var app = new PreviewApp(config);
    window.__previewApp = app;

    var aptForm = $("[data-form='appointment']");
    var tktForm = $("[data-form='ticket']");
    var dateSel = aptForm && $('[name="date"]', aptForm);
    var slotMount = $("[data-slots]");

    if (aptForm) app.stampForm(aptForm);
    if (tktForm) app.stampForm(tktForm);

    if (dateSel) {
      fillDates(dateSel, app, 10);
      renderSlots(slotMount, app, dateSel.value);
      dateSel.addEventListener("change", function () {
        renderSlots(slotMount, app, dateSel.value);
      });
    }

    $all("[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-tab");
        $all("[data-tab]").forEach(function (b) {
          b.classList.toggle("is-on", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        $all("[data-panel]").forEach(function (p) {
          p.hidden = p.getAttribute("data-panel") !== tab;
        });
      });
    });

    if (aptForm) {
      aptForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        showErrors(aptForm, {});
        app.submitAppointment(values(aptForm), aptForm).then(function (res) {
          if (!res.ok) { showErrors(aptForm, res.errors || {}); return; }
          aptForm.hidden = true;
          var done = $("[data-apt-done]");
          if (done) {
            done.hidden = false;
            $("[data-apt-summary]", done).textContent =
              "示範預約：" + res.record.date + " " + res.record.time + "／" + res.record.service +
              "。資料只存在這個瀏覽器，沒有送到店家。若要真正預約，請改用電話或店家的 Facebook／LINE。";
          }
        });
      });
    }

    if (tktForm) {
      tktForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        showErrors(tktForm, {});
        app.takeTicket(values(tktForm), tktForm).then(function (res) {
          if (!res.ok) { showErrors(tktForm, res.errors || {}); return; }
          tktForm.hidden = true;
          var done = $("[data-tkt-done]");
          if (done) {
            done.hidden = false;
            $("[data-tkt-number]", done).textContent = res.record.number;
            $("[data-tkt-ahead]", done).textContent = String(res.record.ahead);
          }
          paintQueue(app, res.record.number);
        });
      });
    }

    paintQueue(app, "");
  }
})();
