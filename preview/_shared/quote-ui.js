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
  var cfgEl = document.getElementById("preview-config");
  if (!cfgEl || !window.PreviewApp) return;
  var config = JSON.parse(cfgEl.textContent);
  var app = new PreviewApp(config);
  var form = $("[data-form='quote']");
  if (!form) return;
  app.stampForm(form);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    showErrors(form, {});
    var fields = {};
    $all("input, select, textarea", form).forEach(function (el) { fields[el.name] = el.value; });
    app.submitQuote(fields, form).then(function (res) {
      if (!res.ok) { showErrors(form, res.errors || {}); return; }
      form.hidden = true;
      var done = $("[data-quote-done]");
      if (done) done.hidden = false;
    });
  });
})();
