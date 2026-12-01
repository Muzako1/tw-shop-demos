(function () {
  "use strict";
  document.documentElement.classList.add("js");

  function taipeiNow() {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Taipei",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    var parts = {};
    fmt.formatToParts(new Date()).forEach(function (p) {
      parts[p.type] = p.value;
    });
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: map[parts.weekday],
      minutes: parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10),
    };
  }

  function parseHM(s) {
    var bits = String(s || "").split(":");
    return parseInt(bits[0], 10) * 60 + parseInt(bits[1] || "0", 10);
  }

  function statusFor(hours, live) {
    if (live === false) {
      return { state: "unknown", label: "時段請先向店家確認" };
    }
    var now = taipeiNow();
    var periods = (hours && hours[String(now.day)]) || [];
    if (!periods.length) {
      return { state: "closed", label: "今日公休" };
    }
    for (var i = 0; i < periods.length; i++) {
      var a = parseHM(periods[i].open);
      var b = parseHM(periods[i].close);
      if (now.minutes >= a && now.minutes < b) {
        return { state: "open", label: "目前營業中" };
      }
    }
    return { state: "closed", label: "已打烊" };
  }

  function applyOpenNow() {
    var el = document.getElementById("preview-config");
    if (!el) return;
    var cfg;
    try {
      cfg = JSON.parse(el.textContent || "{}");
    } catch (e) {
      return;
    }
    var info = statusFor(cfg.hours, cfg.liveHours !== false);
    var pills = document.querySelectorAll("[data-open-now]");
    pills.forEach(function (pill) {
      pill.textContent = "";
      var dot = document.createElement("span");
      dot.className = "pill-dot";
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode(info.label));
      pill.classList.remove("is-open", "is-closed");
      if (info.state === "open") pill.classList.add("is-open");
      if (info.state === "closed") pill.classList.add("is-closed");
    });
    var today = taipeiNow().day;
    document.querySelectorAll("tr[data-days]").forEach(function (row) {
      var days = (row.getAttribute("data-days") || "")
        .split(",")
        .map(function (s) {
          return parseInt(s, 10);
        });
      if (days.indexOf(today) !== -1) row.classList.add("is-today");
    });
  }

  function faq() {
    document.querySelectorAll(".faq-item").forEach(function (item) {
      var btn = item.querySelector("button[aria-controls], button.faq-q");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var open = !item.classList.contains("is-open");
        item.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  function reveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(function (n) {
        n.classList.add("is-in");
      });
      return;
    }
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (n) {
        n.classList.add("is-in");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    nodes.forEach(function (n) {
      io.observe(n);
    });
  }

  applyOpenNow();
  faq();
  reveal();
})();
