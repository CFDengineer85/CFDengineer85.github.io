/* Shared calculator engine. Each page defines window.CALC = {inputs, outputs, presets, compute}. */
(function () {
  "use strict";
  var C = window.CALC;
  if (!C) return;
  var form = document.getElementById("calc-form");
  if (!form) return;

  var SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

  function fmt(x, digits) {
    if (typeof x === "string") return x;
    if (x === null || x === undefined || !isFinite(x)) return "—";
    digits = digits || 4;
    if (x === 0) return "0";
    var a = Math.abs(x);
    if (a >= 1e6 || a < 1e-3) {
      var parts = x.toExponential(digits - 1).split("e");
      var exp = String(parseInt(parts[1], 10)).split("").map(function (c) { return SUP[c] || c; }).join("");
      return parts[0] + " × 10" + exp;
    }
    var s = Number(x.toPrecision(digits));
    return s.toLocaleString("en-US", { maximumFractionDigits: 8 });
  }

  function unitSel(id) { return document.getElementById(id + "__u"); }

  function readInputs() {
    var v = {};
    C.inputs.forEach(function (inp) {
      var el = document.getElementById(inp.id);
      if (!el) return;
      if (inp.type === "select") { v[inp.id] = parseFloat(el.value); return; }
      var raw = parseFloat(String(el.value).replace(",", "."));
      var f = 1, o = 0, us = unitSel(inp.id);
      if (us) { var u = inp.units[us.selectedIndex]; f = u[1]; o = u[2] || 0; }
      else if (inp.units && inp.units.length) { f = inp.units[0][1]; o = inp.units[0][2] || 0; }
      v[inp.id] = raw * f + o;
    });
    return v;
  }

  function show(id, text, on) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text || "";
    el.className = el.className.replace(/\s*show/g, "") + (on ? " show" : "");
  }

  function run() {
    var v = readInputs(), bad = false;
    C.inputs.forEach(function (inp) { if (inp.type !== "select" && !isFinite(v[inp.id])) bad = true; });
    var r = bad ? { error: "Please enter a number in every field." } : C.compute(v);
    show("calc-error", r.error, !!r.error);
    show("calc-note", r.note, !!r.note && !r.error);
    C.outputs.forEach(function (out) {
      var el = document.getElementById("out-" + out.id);
      if (!el) return;
      var val = r.error ? NaN : r[out.id];
      if (typeof val === "number" && out.units && out.units.length) {
        var us = unitSel("out-" + out.id), u = out.units[us ? us.selectedIndex : 0];
        val = (val - (u[2] || 0)) / u[1];
      }
      el.textContent = fmt(val, out.digits);
    });
  }

  function convertInput(inp, oldIdx, newIdx) {
    var el = document.getElementById(inp.id);
    var x = parseFloat(String(el.value).replace(",", "."));
    if (!isFinite(x)) return;
    var a = inp.units[oldIdx], b = inp.units[newIdx];
    var si = x * a[1] + (a[2] || 0);
    var y = (si - (b[2] || 0)) / b[1];
    el.value = Number(y.toPrecision(6));
  }

  C.inputs.forEach(function (inp) {
    var el = document.getElementById(inp.id);
    if (el) el.addEventListener("input", run);
    if (el && inp.type === "select") el.addEventListener("change", run);
    var us = unitSel(inp.id);
    if (us) {
      us.dataset.prev = us.selectedIndex;
      us.addEventListener("change", function () {
        convertInput(inp, +us.dataset.prev, us.selectedIndex);
        us.dataset.prev = us.selectedIndex;
        run();
      });
    }
  });
  C.outputs.forEach(function (out) {
    var us = unitSel("out-" + out.id);
    if (us) us.addEventListener("change", run);
  });
  (C.presets || []).forEach(function (p, pi) {
    var sel = document.getElementById("preset-" + pi);
    if (!sel) return;
    sel.addEventListener("change", function () {
      var opt = p.options[sel.selectedIndex];
      if (!opt || !opt[1]) return;
      Object.keys(opt[1]).forEach(function (k) {
        var el = document.getElementById(k);
        var inp = C.inputs.filter(function (i) { return i.id === k; })[0];
        if (!el || !inp) return;
        var us = unitSel(k), idx = us ? us.selectedIndex : 0;
        var u = inp.units && inp.units.length ? inp.units[idx] : ["", 1, 0];
        el.value = Number(((opt[1][k] - (u[2] || 0)) / u[1]).toPrecision(6));
      });
      run();
    });
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  run();
})();
