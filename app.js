// ===== Daten & Speicher (localStorage) =====
var DEF = [
  "Butterfly",
  "B. Latzug",
  "Seitheben",
  "Trizeps Ext.",
  "C. Rudern",
  "Incline fly",
  "C. Recline",
  "Supinat.",
  "R. Fly",
  "Kelso T.",
  "L. Hamstr",
  "Quads T.",
  "Hyperext. T.",
  "Addukt. T",
  "Waden T.",
  "Bauchpr. T.",
];
var KEY = "gym-tracker-v1",
  XKEY = "gym-tracker-ex-v1",
  data = {},
  EX = DEF.slice(),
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
if (!SP || !Array.isArray(SP.splits) || !SP.splits.length)
  SP = { splits: [{ name: "Fullbody", ex: EX.slice() }], cur: 0 };
CUR = Math.min(SP.cur || 0, SP.splits.length - 1);
EX = SP.splits[CUR].ex;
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
function build() {
  chips($("chips"));
  $("cf").hidden = true;
  var g = $("g");
  g.textContent = "";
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
  var cur = data[$("d").value] || {};
  EX.forEach(function (ex, i) {
    g.appendChild(el("div", "ex", ex));
    var l = lastFor(ex, $("d").value) || {},
      c = cur[ex] || {};
    ["wdh", "rir", "kg"].forEach(function (f) {
      var inp = el("input");
      inp.type = "text";
      inp.setAttribute("inputmode", f === "rir" ? "text" : "decimal");
      inp.id = f + i;
      inp.value = c[f] || (f === "kg" ? l.kg || "" : "");
      inp.placeholder = l[f] || "–";
      inp.autocomplete = "off";
      g.appendChild(inp);
    });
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
    var r = {
      wdh: $("wdh" + i).value.trim(),
      rir: $("rir" + i).value.trim(),
      kg: $("kg" + i).value.trim(),
    };
    if (r.wdh || r.rir) {
      s[ex] = r;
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
  EX.forEach(function (ex, i) {
    ["wdh", "rir", "kg"].forEach(function (f) {
      var n = $(f + i);
      n.placeholder = n.value || n.placeholder;
      if (f !== "kg") n.value = "";
    });
  });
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
      "Text aus den Notizen einfügen: eine Zeile mit dem Datum (z. B. 12.11.2026), darunter je Zeile „Übung Wdh. RIR kg“. Mehrere Tage am Stück gehen auch.",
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
function doImport(txt, si) {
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
    while (
      t.length > 1 &&
      nums.length < 3 &&
      /^(\d+(?:[.,]\d+)?(?:[-–]\d+(?:[.,]\d+)?)?|[-–—])$/.test(t[t.length - 1])
    ) {
      var x = t.pop();
      nums.unshift(/^[-–—]$/.test(x) ? "" : x);
    }
    var name = t.join(" ").replace(/[:\s]+$/, "");
    if (!nums.length || !name) {
      bad++;
      return;
    }
    var r =
      nums.length >= 3
        ? { wdh: nums[0], rir: nums[1], kg: nums[2] }
        : nums.length === 2
          ? { wdh: nums[0], rir: "", kg: nums[1] }
          : { wdh: nums[0], rir: "", kg: "" };
    var ex = canon(name);
    if (!ex) {
      ex = name;
      sp.ex.push(ex);
      all.push(ex);
      nw++;
    }
    (days[d] = days[d] || {})[ex] = r;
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
  var v = $("v3");
  v.textContent = "";
  var c = el("div", "card");
  var top = el("div", "tbar"),
    sc = el("div", "chips");
  chips(sc);
  top.appendChild(sc);
  var plus = el("button", "ib pl", "+");
  plus.onclick = function () {
    ADD = !ADD;
    exView();
  };
  top.appendChild(plus);
  c.appendChild(top);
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
      EX = SP.splits[0].ex;
      pendS = false;
      persistEx();
      dirty = true;
      exView();
    };
    sr.appendChild(sq);
    sr.appendChild(sno);
    sr.appendChild(sy);
  } else {
    var sn = el("input", "nm");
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
    var sd = el("button", "ib rd", "✕");
    sd.onclick = function () {
      if (SP.splits.length < 2) {
        toast("Mindestens ein Split nötig");
        return;
      }
      pendS = true;
      exView();
    };
    sr.appendChild(sn);
    sr.appendChild(sd);
  }
  c.appendChild(sr);
  var nr = el("div", "erow"),
    nn = el("input", "nm");
  nn.type = "text";
  nn.placeholder = "Neuer Split (z. B. Push)";
  var nb = el("button", "btn sm", "Hinzufügen");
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
  nr.style.marginBottom = "12px";
  if (ADD) c.insertBefore(nr, sr);
  var hh = el("div", "hint", "Übungen von „" + SP.splits[CUR].name + "“:");
  hh.style.marginTop = "14px";
  c.appendChild(hh);
  c.appendChild(
    el(
      "div",
      "hint",
      "Namen ändern, verschieben oder löschen. Alte Einträge bleiben im Verlauf erhalten.",
    ),
  );
  EX.forEach(function (ex, i) {
    var r = el("div", "erow"),
      inp = el("input", "nm");
    inp.type = "text";
    inp.value = ex;
    inp.onchange = function () {
      rename(i, inp.value, inp);
    };
    var up = el("button", "ib", "↑"),
      dn = el("button", "ib", "↓"),
      del = el("button", "ib rd", "✕");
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
    if (pend === i) {
      var q = el("div", "nm", "„" + ex + "“ löschen?"),
        y = el("button", "btn sm rd", "Löschen"),
        no = el("button", "btn sm gr", "Abbrechen");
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
      r.appendChild(inp);
      r.appendChild(up);
      r.appendChild(dn);
      r.appendChild(del);
    }
    c.appendChild(r);
  });
  var a = el("div", "erow"),
    ni = el("input", "nm");
  ni.type = "text";
  ni.placeholder = "Neue Übung";
  var ab = el("button", "btn sm", "Hinzufügen");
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
