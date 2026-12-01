// ===== Daten & Speicher (localStorage) =====
var KEY = "gym-tracker-v1",
  XKEY = "gym-tracker-ex-v1",
  data = {},
  EX = [],
  dirty = false,
  pend = -1,
  pendD = "",
  pendS = false;
try {
  data = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
} catch (e) {
  data = {};
}
try {
  var xs = JSON.parse(localStorage.getItem(XKEY) || "null");
  if (Array.isArray(xs) && xs.length) EX = xs;
} catch (e) {}
var SKEY = "gym-tracker-splits-v1",
  SP = null,
  CUR = 0;
function persistEx() {
  if (SP) SP.cur = CUR;
  try {
    localStorage.setItem(SKEY, JSON.stringify(SP));
  } catch (e) {
    toast("Speichern im Browser nicht möglich");
  }
}
try {
  SP = JSON.parse(localStorage.getItem(SKEY) || "null");
} catch (e) {
  SP = null;
}
if (!SP || !Array.isArray(SP.splits))
  SP = {
    splits: EX.length ? [{ name: "Fullbody", ex: EX.slice() }] : [],
    cur: 0,
  };
CUR = Math.max(0, Math.min(SP.cur || 0, SP.splits.length - 1));
EX = SP.splits[CUR] ? SP.splits[CUR].ex : [];

// Sätze: Werte mehrerer Sätze stehen mit " : " getrennt im Feld (z. B. "3 : 2.5")
var SETS = {};
try {
  SETS = JSON.parse(localStorage.getItem("gym-tracker-sets-v1") || "{}") || {};
} catch (e) {
  SETS = {};
}
function persistSets() {
  try {
    localStorage.setItem("gym-tracker-sets-v1", JSON.stringify(SETS));
  } catch (e) {}
}
function splitParts(s) {
  return String(s || "")
    .split(":")
    .map(function (x) {
      var t = x.trim();
      return t === "/" ? "" : t;
    });
}
function joinParts(a) {
  if (
    a.every(function (x) {
      return x === "";
    })
  )
    return "";
  if (a.length === 1) return a[0];
  return a
    .map(function (x) {
      return x === "" ? "/" : x;
    })
    .join(" : ");
}
function joinKg(a) {
  var u = a.filter(function (x, i) {
    return a.indexOf(x) === i;
  });
  return u.length === 1 ? u[0] : joinParts(a);
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    toast("Speichern im Browser nicht möglich");
  }
}
function $(id) {
  return document.getElementById(id);
}
function el(t, c, x) {
  var e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
}
function today() {
  var n = new Date(),
    p = function (v) {
      return String(v).padStart(2, "0");
    };
  return n.getFullYear() + "-" + p(n.getMonth() + 1) + "-" + p(n.getDate());
}
function fmt(s) {
  var a = s.split("-");
  return a[2] + "." + a[1] + "." + a[0];
}
function toast(m) {
  var t = $("toast");
  t.textContent = m;
  t.classList.add("show");
  setTimeout(function () {
    t.classList.remove("show");
  }, 1600);
}
// ===== Training: Eingabe, Vorschau der letzten Werte =====
function lastFor(ex, before) {
  var ds = Object.keys(data).sort().reverse();
  for (var i = 0; i < ds.length; i++) {
    if (before && ds[i] >= before) continue;
    var r = data[ds[i]][ex];
    if (r && (r.wdh || r.rir || r.kg)) return r;
  }
  return null;
}
// ===== Training: Übungsliste aufbauen =====
var SN = [];

// RIR: nur Ziffern; zwei Ziffern werden automatisch zu einem Bereich (01 → 0-1)
function fmtRir(e) {
  var d = e.target.value.replace(/\D/g, "").slice(0, 2);
  e.target.value = d.length === 2 ? d[0] + "-" + d[1] : d;
}
function build(keep) {
  keep = keep && keep.after ? keep : null;
  chips($("chips"));
  $("cf").hidden = true;
  var g = $("g");
  g.textContent = "";
  g.style.gridTemplateColumns = "";
  SN = [];
  if (!SP.splits.length) {
    var no = el(
      "div",
      "hint",
      "Noch kein Split angelegt. Tippe im Tab „Übungen“ auf + und lege deinen ersten Split an.",
    );
    no.style.gridColumn = "1/-1";
    g.appendChild(no);
    return;
  }
  ["Übung", "Wdh.", "RIR", "kg"].forEach(function (h) {
    g.appendChild(el("div", "head", h));
  });
  if (!EX.length) {
    var em = el(
      "div",
      "hint",
      "Keine Übungen in diesem Split. Im Tab „Übungen“ hinzufügen.",
    );
    em.style.gridColumn = "1/-1";
    g.appendChild(em);
  }
  var date = $("d").value,
    cur = data[date] || {};
  EX.forEach(function (ex, i) {
    var l = lastFor(ex, keep ? "9999-12-31" : date) || {},
      c = keep ? {} : cur[ex] || {},
      lv = { w: splitParts(l.wdh), r: splitParts(l.rir), k: splitParts(l.kg) },
      cv = { w: splitParts(c.wdh), r: splitParts(c.rir), k: splitParts(c.kg) },
      has = !!(c.wdh || c.rir || c.kg),
      n = has
        ? Math.max(cv.w.length, cv.r.length)
        : SETS[ex] || Math.max(lv.w.length, lv.r.length);
    n = Math.max(1, Math.min(8, n || 1));
    SN[i] = n;
    // Eine Zeile pro Satz; der Name steht nur in der Zeile des ersten Satzes
    function row(k) {
      var first = k === 0 && i > 0;
      g.appendChild(
        k === 0 ? el("div", "ex" + (first ? " grp" : ""), ex) : el("div"),
      );
      ["w", "r", "k"].forEach(function (f) {
        var inp = el("input"),
          val;
        if (f === "k")
          val = has
            ? cv.k[k] !== undefined
              ? cv.k[k]
              : cv.k[0] || ""
            : lv.k[k] || lv.k[lv.k.length - 1] || "";
        else val = has ? cv[f][k] || "" : "";
        inp.type = "text";
        inp.setAttribute("inputmode", "decimal");
        if (f === "r") inp.addEventListener("input", fmtRir);
        inp.id = f + i + "_" + k;
        inp.value = val;
        inp.placeholder = lv[f][Math.min(k, lv[f].length - 1)] || "–";
        inp.autocomplete = "off";
        if (first) inp.className = "grp";
        g.appendChild(inp);
      });
    }
    for (var k = 0; k < n; k++) row(k);
  });
}
// ===== Training speichern =====
function save(force) {
  var d = $("d").value;
  if (!d) {
    toast("Bitte Datum wählen");
    return;
  }
  var s = {},
    any = false;
  EX.forEach(function (ex, i) {
    var w = [],
      r = [],
      kg = [];
    for (var k = 0; k < SN[i]; k++) {
      w.push($("w" + i + "_" + k).value.trim());
      r.push($("r" + i + "_" + k).value.trim());
      kg.push($("k" + i + "_" + k).value.trim());
    }
    var row = { wdh: joinParts(w), rir: joinParts(r), kg: joinKg(kg) };
    if (row.wdh || row.rir) {
      s[ex] = row;
      any = true;
    }
  });
  if (!any) {
    toast("Keine Werte eingetragen");
    return;
  }
  var miss = EX.filter(function (ex) {
    return !s[ex];
  });
  if (miss.length && force !== true) {
    askDone(miss);
    return;
  }
  $("cf").hidden = true;
  data[d] = Object.assign(data[d] || {}, s);
  persist();
  if (T0) {
    DUR[d] = (DUR[d] || 0) + Math.round((Date.now() - T0) / 1000);
    persistDur();
    setT(0);
  }
  var keep = { n: {}, v: {}, after: true };
  EX.forEach(function (ex, i) {
    keep.n[ex] = SN[i];
  });
  build(keep);
  toast("Gespeichert ✓ – Felder geleert");
  if (true) {
    $("bkt").textContent =
      "Gespeichert ✓ – Backup " + nextSlot() + " erstellen?";
    $("bk").hidden = false;
  }
}
function askDone(m) {
  $("cft").textContent =
    m.length +
    " von " +
    EX.length +
    " Übungen nicht eingetragen" +
    (m.length <= 4 ? ": " + m.join(", ") : "") +
    ". Wirklich fertig?";
  $("cf").hidden = false;
}
// ===== Verlauf =====
function keysOf(d) {
  var s = data[d],
    a = allEx().filter(function (e) {
      return s[e];
    });
  Object.keys(s).forEach(function (k) {
    if (a.indexOf(k) < 0) a.push(k);
  });
  if (HS !== "" && SP.splits[HS]) {
    var fl = SP.splits[HS].ex;
    a = a.filter(function (e) {
      return fl.indexOf(e) > -1;
    });
  }
  return a;
}
function asText(d) {
  var s = data[d],
    t =
      "Datum: " +
      fmt(d) +
      (DUR[d] ? " (" + fmtD(DUR[d]) + ")" : "") +
      "\nÜbung\tWdh.\tRIR\tkg\n";
  keysOf(d).forEach(function (ex) {
    var r = s[ex];
    t +=
      ex +
      "\t" +
      (r.wdh || "") +
      "\t" +
      (r.rir || "") +
      "\t" +
      (r.kg || "") +
      "\n";
  });
  return t;
}
function history() {
  var v = $("v2");
  v.textContent = "";
  if (HS !== "" && !SP.splits[HS]) HS = "";
  var hb = el("div", "hbar"),
    sel = el("select", "sel"),
    o0 = el("option", null, "Alle Splits");
  o0.value = "";
  sel.appendChild(o0);
  SP.splits.forEach(function (s, i) {
    var o = el("option", null, s.name);
    o.value = String(i);
    sel.appendChild(o);
  });
  sel.value = HS;
  sel.onchange = function () {
    HS = sel.value;
    history();
  };
  var imp = el("button", "btn sm gr", "Import");
  imp.onclick = function () {
    IMP = !IMP;
    IMSG = "";
    history();
  };
  hb.appendChild(sel);
  hb.appendChild(imp);
  v.appendChild(hb);
  var kb = el("div", "hbar"),
    kb1 = el("button", "btn sm gr", "Backup speichern"),
    kb2 = el("button", "btn sm gr", "Backup einlesen"),
    fi = el("input");
  fi.type = "file";
  fi.accept = ".json,application/json";
  fi.hidden = true;
  kb1.onclick = backup;
  kb2.onclick = function () {
    fi.click();
  };
  fi.onchange = function () {
    var f = fi.files && fi.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var msg;
      try {
        msg = restore(JSON.parse(rd.result));
      } catch (e) {
        msg = "Datei konnte nicht gelesen werden.";
      }
      toast(msg);
      history();
    };
    rd.readAsText(f);
  };
  kb.appendChild(kb1);
  kb.appendChild(kb2);
  kb.appendChild(fi);
  v.appendChild(kb);
  if (IMP) v.appendChild(impCard());
  var ds = Object.keys(data)
    .sort()
    .reverse()
    .filter(function (d) {
      return keysOf(d).length;
    });
  if (!ds.length) {
    v.appendChild(el("div", "empty", "Noch keine Einträge."));
    return;
  }
  ds.forEach(function (d) {
    var c = el("div", "card"),
      h = el("div", "hd", fmt(d));
    var sn2 = SP.splits
      .filter(function (s) {
        return s.ex.some(function (e) {
          return data[d][e];
        });
      })
      .map(function (s) {
        return s.name;
      })
      .join(", ");
    h.appendChild(
      el(
        "span",
        null,
        (sn2 ? sn2 + " · " : "") + Object.keys(data[d]).length + " Übungen",
      ),
    );
    c.appendChild(h);
    if (DUR[d]) {
      var du = el("div", "hint", "⏱ Dauer: " + fmtD(DUR[d]));
      du.style.marginTop = "2px";
      c.appendChild(du);
    }
    var tb = el("table"),
      hr = el("tr");
    ["Übung", "Wdh.", "RIR", "kg"].forEach(function (x) {
      hr.appendChild(el("th", null, x));
    });
    tb.appendChild(hr);
    keysOf(d).forEach(function (ex) {
      var r = data[d][ex];
      var tr = el("tr");
      [ex, r.wdh, r.rir, r.kg].forEach(function (x) {
        tr.appendChild(el("td", null, x || "–"));
      });
      tb.appendChild(tr);
    });
    c.appendChild(tb);
    var b1 = el("button", "btn sm gr", "Bearbeiten"),
      b2 = el("button", "btn sm gr", "Text kopieren"),
      b3 = el(
        "button",
        "btn sm " + (pendD === d ? "gr" : "rd"),
        pendD === d ? "Abbrechen" : "Löschen",
      );
    b1.onclick = function () {
      $("d").value = d;
      show(1);
      build();
    };
    b2.onclick = function () {
      var ta = el("textarea");
      ta.value = asText(d);
      c.appendChild(ta);
      ta.select();
      try {
        navigator.clipboard.writeText(ta.value).then(
          function () {
            toast("Kopiert ✓");
          },
          function () {},
        );
      } catch (e) {}
    };
    b3.onclick = function () {
      pendD = pendD === d ? "" : d;
      history();
    };
    c.appendChild(b1);
    c.appendChild(b2);
    c.appendChild(b3);
    if (pendD === d) {
      var b4 = el("button", "btn sm rd", "Wirklich löschen?");
      b4.onclick = function () {
        delete data[d];
        delete DUR[d];
        pendD = "";
        persist();
        persistDur();
        history();
      };
      c.appendChild(b4);
    }
    v.appendChild(c);
  });
}
function chips(c) {
  c.textContent = "";
  SP.splits.forEach(function (s, i) {
    var b = el("button", "chip" + (i === CUR ? " on" : ""), s.name);
    b.onclick = function () {
      pickSplit(i);
    };
    c.appendChild(b);
  });
}
function pickSplit(i) {
  CUR = i;
  EX = SP.splits[i].ex;
  pend = -1;
  pendS = false;
  persistEx();
  if ($("v3").hidden) {
    build();
  } else {
    dirty = true;
    exView();
  }
}
function allEx() {
  var a = [];
  SP.splits.forEach(function (s) {
    s.ex.forEach(function (e) {
      if (a.indexOf(e) < 0) a.push(e);
    });
  });
  return a;
}
// ===== Import aus Notizen =====
var IMP = false,
  HS = "",
  IMSG = "";
function impCard() {
  var c = el("div", "card"),
    ta = el("textarea");
  c.appendChild(
    el(
      "div",
      "hint",
      "Text aus den Notizen einfügen: eine Zeile mit dem Datum (z. B. 12.11.2026), darunter je Zeile „Übung Wdh. RIR kg“. Mehrere Tage am Stück gehen auch. Mehrere Sätze trennst du mit „ : “, ein „/“ heißt leer.",
    ),
  );
  ta.placeholder = "Hier einfügen";
  c.appendChild(ta);
  var tl = el("div", "hint", "Neue Übungen hinzufügen zu:");
  tl.style.marginTop = "8px";
  c.appendChild(tl);
  var ss = el("select", "sel");
  SP.splits.forEach(function (s, i) {
    var o = el("option", null, s.name);
    o.value = String(i);
    ss.appendChild(o);
  });
  ss.value = String(CUR);
  c.appendChild(ss);
  var go = el("button", "btn sm", "Importieren");
  go.onclick = function () {
    IMSG = doImport(ta.value, +ss.value);
    history();
  };
  c.appendChild(go);
  if (IMSG) {
    var m = el("div", "hint", IMSG);
    m.style.marginTop = "8px";
    c.appendChild(m);
  }
  return c;
}
var VAL = "(?:\\d+(?:[.,]\\d+)?(?:[-–]\\d+(?:[.,]\\d+)?)?|[-–—/])",
  TOK = new RegExp("^" + VAL + "(?::" + VAL + ")*$");
function tokParts(x) {
  return x.split(":").map(function (p) {
    return /^[-–—/]$/.test(p) ? "" : p;
  });
}
function doImport(txt, si) {
  txt = txt.replace(/[ \t]*:[ \t]*/g, ":");
  if (!SP.splits.length) {
    SP.splits.push({ name: "Mein Split", ex: [] });
    CUR = 0;
    EX = SP.splits[0].ex;
    si = 0;
  }
  var lines = txt.split(/\r?\n/),
    d = null,
    days = {},
    cnt = 0,
    nw = 0,
    bad = 0,
    sp = SP.splits[si] || SP.splits[0],
    all = allEx();
  function canon(n) {
    var k = all
      .map(function (e) {
        return e.toLowerCase();
      })
      .indexOf(n.toLowerCase());
    return k > -1 ? all[k] : null;
  }
  lines.forEach(function (raw) {
    var ln = raw.replace(/\u00a0/g, " ").trim();
    if (!ln) return;
    var m = ln.match(
      /^(?:datum:?\s*)?(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{2,4})(?!\d)/i,
    );
    if (m) {
      var y = m[3].length === 2 ? "20" + m[3] : m[3];
      d = y + "-" + pad(m[2]) + "-" + pad(m[1]);
      return;
    }
    if (!d || /wdh/i.test(ln)) return;
    var t = ln.split(/[\t ]+/),
      nums = [];
    while (t.length > 1 && nums.length < 3 && TOK.test(t[t.length - 1]))
      nums.unshift(tokParts(t.pop()));
    var name = t.join(" ").replace(/[:\s]+$/, "");
    if (!nums.length || !name) {
      bad++;
      return;
    }
    var p =
      nums.length >= 3
        ? { w: nums[0], r: nums[1], k: nums[2] }
        : nums.length === 2
          ? { w: nums[0], r: [""], k: nums[1] }
          : { w: nums[0], r: [""], k: [""] };
    var ex = canon(name);
    if (!ex) {
      ex = name;
      sp.ex.push(ex);
      all.push(ex);
      nw++;
    }
    (days[d] = days[d] || {})[ex] = {
      wdh: joinParts(p.w),
      rir: joinParts(p.r),
      kg: joinKg(p.k),
    };
    cnt++;
  });
  var ds = Object.keys(days);
  if (!ds.length)
    return "Nichts erkannt. Steht vor den Übungen eine Datumszeile wie 12.11.2026?";
  ds.forEach(function (k) {
    data[k] = Object.assign(data[k] || {}, days[k]);
  });
  persist();
  persistEx();
  dirty = true;
  return (
    ds.length +
    " Tage importiert (" +
    cnt +
    " Einträge" +
    (nw ? ", " + nw + " neue Übungen" : "") +
    ")" +
    (bad ? ", " + bad + " Zeilen übersprungen" : "") +
    "."
  );
}
// ===== Übungen & Splits bearbeiten =====
function rename(i, nv, inp) {
  nv = nv.trim();
  var old = EX[i];
  if (!nv || nv === old) {
    inp.value = old;
    return;
  }
  if (EX.indexOf(nv) > -1) {
    toast("Name gibt es schon");
    inp.value = old;
    return;
  }
  Object.keys(data).forEach(function (d) {
    if (data[d][old]) {
      data[d][nv] = data[d][old];
      delete data[d][old];
    }
  });
  SP.splits.forEach(function (s) {
    var k = s.ex.indexOf(old);
    if (k > -1 && s.ex.indexOf(nv) < 0) s.ex[k] = nv;
  });
  EX[i] = nv;
  if (SETS[old]) {
    SETS[nv] = SETS[old];
    delete SETS[old];
    persistSets();
  }
  persist();
  persistEx();
  dirty = true;
  toast("Umbenannt ✓");
}
function mv(i, k) {
  pend = -1;
  var j = i + k;
  if (j < 0 || j >= EX.length) return;
  var t = EX[i];
  EX[i] = EX[j];
  EX[j] = t;
  persistEx();
  dirty = true;
  exView();
}
function exView() {
  var v = $("v3"),
    has = SP.splits.length > 0,
    c = el("div", "card"),
    nn = el("input", "nm");
  v.textContent = "";
  if (!has) ADD = true;
  var top = el("div", "tbar"),
    sc = el("div", "chips"),
    plus = el("button", "ib pl", "+");
  chips(sc);
  top.appendChild(sc);
  plus.onclick = function () {
    if (has) {
      ADD = !ADD;
      exView();
    }
  };
  top.appendChild(plus);
  c.appendChild(top);
  if (ADD) {
    var nr = el("div", "erow"),
      nb = el("button", "btn sm", "Hinzufügen");
    nn.type = "text";
    nn.placeholder = "Name des Splits (z. B. Push)";
    nr.style.marginBottom = "12px";
    nb.onclick = function () {
      var n = nn.value.trim();
      if (!n) return;
      ADD = false;
      SP.splits.push({ name: n, ex: [] });
      CUR = SP.splits.length - 1;
      EX = SP.splits[CUR].ex;
      persistEx();
      dirty = true;
      exView();
    };
    nr.appendChild(nn);
    nr.appendChild(nb);
    c.appendChild(nr);
    if (!has)
      c.appendChild(
        el(
          "div",
          "hint",
          "Willkommen! Lege hier deinen ersten Split an, danach fügst du seine Übungen hinzu.",
        ),
      );
  }
  if (has) {
    var sr = el("div", "erow");
    if (pendS) {
      var sq = el("div", "nm", "Split „" + SP.splits[CUR].name + "“ löschen?"),
        sno = el("button", "btn sm gr", "Abbrechen"),
        sy = el("button", "btn sm rd", "Löschen");
      sq.style.fontWeight = "600";
      sno.onclick = function () {
        pendS = false;
        exView();
      };
      sy.onclick = function () {
        SP.splits.splice(CUR, 1);
        CUR = 0;
        EX = SP.splits[0] ? SP.splits[0].ex : [];
        pendS = false;
        persistEx();
        dirty = true;
        exView();
      };
      sr.appendChild(sq);
      sr.appendChild(sno);
      sr.appendChild(sy);
    } else {
      var sn = el("input", "nm"),
        sd = el("button", "ib rd", "✕");
      sn.type = "text";
      sn.value = SP.splits[CUR].name;
      sn.onchange = function () {
        var n = sn.value.trim();
        if (!n) {
          sn.value = SP.splits[CUR].name;
          return;
        }
        SP.splits[CUR].name = n;
        persistEx();
        dirty = true;
        exView();
      };
      sd.onclick = function () {
        pendS = true;
        exView();
      };
      sr.appendChild(sn);
      sr.appendChild(sd);
    }
    c.appendChild(sr);
    var hh = el("div", "hint", "Übungen von „" + SP.splits[CUR].name + "“:");
    hh.style.marginTop = "14px";
    c.appendChild(hh);
    c.appendChild(
      el(
        "div",
        "hint",
        "Namen ändern, Anzahl der Sätze (Zahl rechts) eintippen, verschieben oder löschen. Alte Einträge bleiben im Verlauf erhalten.",
      ),
    );
    EX.forEach(function (ex, i) {
      var r = el("div", "erow");
      if (pend === i) {
        var q = el("div", "nm", "„" + ex + "“ löschen?"),
          no = el("button", "btn sm gr", "Abbrechen"),
          y = el("button", "btn sm rd", "Löschen");
        q.style.fontWeight = "600";
        y.onclick = function () {
          pend = -1;
          EX.splice(i, 1);
          persistEx();
          dirty = true;
          exView();
        };
        no.onclick = function () {
          pend = -1;
          exView();
        };
        r.appendChild(q);
        r.appendChild(no);
        r.appendChild(y);
      } else {
        var inp = el("input", "nm"),
          st = el("input", "nm st"),
          up = el("button", "ib", "↑"),
          dn = el("button", "ib", "↓"),
          del = el("button", "ib rd", "✕");
        inp.type = "text";
        inp.value = ex;
        inp.onchange = function () {
          rename(i, inp.value, inp);
        };
        st.type = "text";
        st.setAttribute("inputmode", "numeric");
        st.title = "Anzahl Sätze";
        st.value = String(SETS[ex] || 1);
        st.onchange = function () {
          var n = Math.max(1, Math.min(8, parseInt(st.value, 10) || 1));
          st.value = String(n);
          SETS[ex] = n;
          persistSets();
          dirty = true;
        };
        up.onclick = function () {
          mv(i, -1);
        };
        dn.onclick = function () {
          mv(i, 1);
        };
        del.onclick = function () {
          pend = i;
          exView();
        };
        [inp, st, up, dn, del].forEach(function (x) {
          r.appendChild(x);
        });
      }
      c.appendChild(r);
    });
    var a = el("div", "erow"),
      ni = el("input", "nm"),
      ab = el("button", "btn sm", "Hinzufügen");
    ni.type = "text";
    ni.placeholder = "Neue Übung";
    ab.onclick = function () {
      var n = ni.value.trim();
      if (!n) return;
      if (EX.indexOf(n) > -1) {
        toast("Gibt es schon");
        return;
      }
      EX.push(n);
      persistEx();
      dirty = true;
      exView();
    };
    a.appendChild(ni);
    a.appendChild(ab);
    c.appendChild(a);
  }
  v.appendChild(c);
  if (ADD)
    setTimeout(function () {
      nn.focus();
    }, 50);
}
// ===== Tabs =====
function show(n) {
  $("bk").hidden = true;
  $("cf").hidden = true;
  $("v1").hidden = n !== 1;
  $("v2").hidden = n !== 2;
  $("v3").hidden = n !== 3;
  $("bar").style.display = n === 1 ? "" : "none";
  $("t1").className = n === 1 ? "on" : "";
  $("t2").className = n === 2 ? "on" : "";
  $("t3").className = n === 3 ? "on" : "";
  if (n === 1 && dirty) {
    build();
    dirty = false;
  }
  if (n === 2) {
    pendD = "";
    history();
  }
  if (n === 3) {
    pend = -1;
    pendS = false;
    ADD = false;
    exView();
  }
}
$("t1").onclick = function () {
  show(1);
};
$("t2").onclick = function () {
  show(2);
};
$("t3").onclick = function () {
  show(3);
};
$("save").onclick = save;
$("d").onchange = build;
$("td").onclick = function () {
  $("d").value = today();
  build();
};
// ===== Timer & Dauer =====
var DKEY = "gym-tracker-dur-v1",
  TKEY = "gym-tracker-timer-v1",
  DUR = {},
  T0 = 0,
  tick = null;
try {
  DUR = JSON.parse(localStorage.getItem(DKEY) || "{}") || {};
} catch (e) {
  DUR = {};
}
try {
  T0 = +localStorage.getItem(TKEY) || 0;
} catch (e) {
  T0 = 0;
}
if (T0 && Date.now() - T0 > 43200000) {
  T0 = 0;
  try {
    localStorage.removeItem(TKEY);
  } catch (e) {}
}
function persistDur() {
  try {
    localStorage.setItem(DKEY, JSON.stringify(DUR));
  } catch (e) {}
}
function pad(n) {
  return String(n).padStart(2, "0");
}
function fmtT(s) {
  var h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return (h ? h + ":" + pad(m) : pad(m)) + ":" + pad(s % 60);
}
function fmtD(s) {
  var m = Math.max(1, Math.round(s / 60)),
    h = Math.floor(m / 60);
  return h ? h + " Std. " + (m % 60) + " Min." : m + " Min.";
}
function upd() {
  if (T0)
    $("tt").textContent = fmtT(
      Math.max(0, Math.floor((Date.now() - T0) / 1000)),
    );
}
function timerUI() {
  var r = $("tr");
  if (!T0) {
    if (tick) {
      clearInterval(tick);
      tick = null;
    }
    $("tt").textContent = "00:00";
    r.textContent = "Start";
    r.className = "go";
    return;
  }
  r.textContent = "Verwerfen";
  r.className = "";
  upd();
  if (!tick) tick = setInterval(upd, 1000);
}
function setT(v) {
  T0 = v;
  try {
    if (v) localStorage.setItem(TKEY, String(v));
    else localStorage.removeItem(TKEY);
  } catch (e) {}
  timerUI();
}
$("g").addEventListener("input", function () {
  if (!T0) setT(Date.now());
});
var TA = 0,
  ADD = false;
$("tr").onclick = function () {
  if (!T0) {
    setT(Date.now());
    return;
  }
  if (TA) {
    TA = 0;
    setT(0);
  } else {
    TA = 1;
    $("tr").textContent = "Wirklich?";
    setTimeout(function () {
      TA = 0;
      if (T0) $("tr").textContent = "Verwerfen";
    }, 3000);
  }
};
document.addEventListener("visibilitychange", upd);
window.addEventListener("pageshow", upd);
var DL = null;
try {
  if (window.claude && claude.use)
    claude.use("downloads").then(
      function (x) {
        DL = x;
      },
      function () {},
    );
} catch (e) {}
// ===== Backup (Datei A/B im Wechsel) =====
function nextSlot() {
  var l = "";
  try {
    l = localStorage.getItem("gym-tracker-slot-v1") || "";
  } catch (e) {}
  return l === "A" ? "B" : "A";
}
function setSlot(s) {
  try {
    localStorage.setItem("gym-tracker-slot-v1", s);
  } catch (e) {}
}
function backup() {
  var n = new Date(),
    sl = nextSlot(),
    name = "Gym-Backup_" + sl + ".json";
  var o = {
    app: "gym-tracker",
    version: 1,
    saved: n.toISOString(),
    data: data,
    dur: DUR,
    splits: { splits: SP.splits, cur: CUR },
  };
  var txt = JSON.stringify(o, null, 1),
    f = null;
  // Native App (Capacitor): Datei in den Cache schreiben und das Teilen-Menü öffnen
  var cap =
    window.Capacitor &&
    Capacitor.isNativePlatform &&
    Capacitor.isNativePlatform()
      ? Capacitor.Plugins
      : null;
  if (cap && cap.Filesystem && cap.Share) {
    cap.Filesystem.writeFile({
      path: name,
      data: txt,
      directory: "CACHE",
      encoding: "utf8",
    })
      .then(function (r) {
        return cap.Share.share({ url: r.uri });
      })
      .then(
        function () {
          setSlot(sl);
          toast("Backup " + sl + " gespeichert ✓");
        },
        function (e) {
          if (!/cancel/i.test(String((e && e.message) || e)))
            toast("Backup nicht möglich");
        },
      );
    return;
  }
  try {
    f = new File([txt], name, { type: "application/json" });
  } catch (e) {}
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    navigator.share({ files: [f] }).then(
      function () {
        setSlot(sl);
        toast("Backup " + sl + " gespeichert \u2713");
      },
      function (e) {
        if (!e || e.name !== "AbortError") toast("Backup nicht m\u00f6glich");
      },
    );
    return;
  }
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setSlot(sl);
  toast("Backup " + sl + " heruntergeladen");
}
function restore(o) {
  if (!o || typeof o !== "object" || !o.data) return "Keine gültige Sicherung.";
  var n = 0;
  Object.keys(o.data).forEach(function (d) {
    data[d] = Object.assign(data[d] || {}, o.data[d]);
    n++;
  });
  Object.keys(o.dur || {}).forEach(function (d) {
    DUR[d] = o.dur[d];
  });
  ((o.splits && o.splits.splits) || []).forEach(function (s) {
    var t = null;
    SP.splits.forEach(function (x) {
      if (x.name === s.name) t = x;
    });
    if (!t) {
      t = { name: s.name, ex: [] };
      SP.splits.push(t);
    }
    (s.ex || []).forEach(function (e) {
      if (t.ex.indexOf(e) < 0) t.ex.push(e);
    });
  });
  persist();
  persistDur();
  persistEx();
  dirty = true;
  return n + " Tage wiederhergestellt.";
}
$("cfno").onclick = function () {
  $("cf").hidden = true;
};
$("cfyes").onclick = function () {
  save(true);
};
$("bkgo").onclick = function () {
  $("bk").hidden = true;
  backup();
};
$("bkx").onclick = function () {
  $("bk").hidden = true;
};
$("g").addEventListener("input", function () {
  $("bk").hidden = true;
  $("cf").hidden = true;
});
$("d").value = today();
build();
timerUI();

// ===== Offline-Nutzung (Service Worker) =====
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0)
  navigator.serviceWorker.register("sw.js").catch(function () {});

// ===== Rechner: Prozent von kg (Arbeitssatz), in der Timer-Zeile =====
function num(v) {
  var n = parseFloat(String(v).replace(",", "."));
  return isNaN(n) ? null : n;
}
function calc() {
  var p = num($("cp").value),
    k = num($("ck").value);
  $("cres").textContent =
    p === null || k === null ? "–" : Math.round(k * p) / 100 + " kg";
}
[50, 60, 70, 80, 90].forEach(function (p) {
  var b = el("button", "chip", p + " %");
  b.onclick = function () {
    $("cp").value = p;
    calc();
  };
  $("cchips").appendChild(b);
});
$("cp").addEventListener("input", calc);
$("ck").addEventListener("input", calc);
$("tc").onclick = function () {
  $("calc").hidden = !$("calc").hidden;
};

// ===== Version & Aktualisieren =====
var VERSION = "2026-12-01 · 3";
function refreshApp() {
  var done = function () {
    location.reload();
  };
  if (!("serviceWorker" in navigator)) return done();
  navigator.serviceWorker
    .getRegistrations()
    .then(function (rs) {
      return Promise.all(
        rs.map(function (r) {
          return r.unregister();
        }),
      );
    })
    .then(function () {
      return window.caches
        ? caches.keys().then(function (ks) {
            return Promise.all(
              ks.map(function (k) {
                return caches.delete(k);
              }),
            );
          })
        : null;
    })
    .then(done, done);
}
(function () {
  var v = el("div", "hint ver"),
    b = el("button", "linkbtn", "Aktualisieren");
  v.appendChild(document.createTextNode("Version " + VERSION + " · "));
  b.onclick = refreshApp;
  v.appendChild(b);
  $("v1").appendChild(v);
})();
