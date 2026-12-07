(function () {
  "use strict";

  var MASTER_ITEMS = [
    { id: 1, name: "Atta (Wheat Flour)", cat: "Grains & Atta", qty: 4, unit: "kg", min: 1 },
    { id: 2, name: "Basmati Rice (Biryani)", cat: "Grains & Atta", qty: 200, unit: "g", min: 500 },
    { id: 3, name: "Rice (Normal)", cat: "Grains & Atta", qty: 1, unit: "kg", min: 0.5 },
    { id: 4, name: "Rice (Dosa)", cat: "Grains & Atta", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 5, name: "Besan", cat: "Grains & Atta", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 6, name: "Maida", cat: "Grains & Atta", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 7, name: "Cheeni (Sugar)", cat: "Grains & Atta", qty: 1, unit: "kg", min: 0.5 },
    { id: 8, name: "Pasta / Macaroni", cat: "Grains & Atta", qty: 1, unit: "pkt", min: 1 },
    { id: 9, name: "Maggi", cat: "Grains & Atta", qty: 1, unit: "pkt", min: 1 },
    { id: 10, name: "Daliya", cat: "Grains & Atta", qty: 500, unit: "g", min: 200 },
    { id: 11, name: "Sooji (Rava)", cat: "Grains & Atta", qty: 0, unit: "g", min: 250 },
    { id: 12, name: "Poha", cat: "Grains & Atta", qty: 500, unit: "g", min: 200 },
    { id: 13, name: "Mix Daal", cat: "Dal & Pulses", qty: 2, unit: "kg", min: 0.5 },
    { id: 14, name: "Arhar / Toor Dal", cat: "Dal & Pulses", qty: 1, unit: "kg", min: 0.25 },
    { id: 15, name: "Urad Whole", cat: "Dal & Pulses", qty: 100, unit: "g", min: 250 },
    { id: 16, name: "Rajma", cat: "Dal & Pulses", qty: 1, unit: "kg", min: 0.25 },
    { id: 17, name: "Moong Dal", cat: "Dal & Pulses", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 18, name: "Masoor Dal", cat: "Dal & Pulses", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 19, name: "Chana Dal", cat: "Dal & Pulses", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 20, name: "Kabuli Chana", cat: "Dal & Pulses", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 21, name: "Kala Chana", cat: "Dal & Pulses", qty: 0.5, unit: "kg", min: 0.25 },
    { id: 22, name: "Haldi Powder (Turmeric)", cat: "Spices & Masala", qty: 200, unit: "g", min: 50 },
    { id: 23, name: "Namak (Salt)", cat: "Spices & Masala", qty: 1, unit: "kg", min: 0.25 },
    { id: 24, name: "Lal Mirch Powder", cat: "Spices & Masala", qty: 200, unit: "g", min: 50 },
    { id: 25, name: "Dhaniya Powder (Coriander Powder)", cat: "Spices & Masala", qty: 50, unit: "g", min: 100 },
    { id: 26, name: "Moota Dhaniya", cat: "Spices & Masala", qty: 100, unit: "g", min: 30 },
    { id: 27, name: "Jeera (Cumin)", cat: "Spices & Masala", qty: 100, unit: "g", min: 30 },
    { id: 28, name: "Kali Mirch (Black Pepper)", cat: "Spices & Masala", qty: 50, unit: "g", min: 20 },
    { id: 29, name: "Garam Masala", cat: "Spices & Masala", qty: 100, unit: "g", min: 30 },
    { id: 30, name: "Everest Chaat Masala", cat: "Spices & Masala", qty: 1, unit: "pkt", min: 1 },
    { id: 31, name: "Chicken Tandoori Masala", cat: "Spices & Masala", qty: 1, unit: "pkt", min: 1 },
    { id: 32, name: "Biryani Masala", cat: "Spices & Masala", qty: 1, unit: "pkt", min: 1 },
    { id: 33, name: "Hing (Asafoetida)", cat: "Spices & Masala", qty: 50, unit: "g", min: 10 },
    { id: 34, name: "Kasuri Methi", cat: "Spices & Masala", qty: 1, unit: "pkt", min: 1 },
    { id: 35, name: "Chai Patti (Tea)", cat: "Spices & Masala", qty: 250, unit: "g", min: 100 },
    { id: 36, name: "Tomato Sauce", cat: "Spices & Masala", qty: 200, unit: "g", min: 250 },
    { id: 37, name: "Kero (Kewra Water)", cat: "Spices & Masala", qty: 1, unit: "pkt", min: 1 },
    { id: 38, name: "Aloo (Potato)", cat: "Vegetables & Fruits", qty: 2, unit: "kg", min: 0.5 },
    { id: 39, name: "Pyaz (Onion)", cat: "Vegetables & Fruits", qty: 1.5, unit: "kg", min: 0.5 },
    { id: 40, name: "Tamatar (Tomato)", cat: "Vegetables & Fruits", qty: 1, unit: "kg", min: 0.5 },
    { id: 41, name: "Hari Mirch", cat: "Vegetables & Fruits", qty: 100, unit: "g", min: 150 },
    { id: 42, name: "Shimla Mirch", cat: "Vegetables & Fruits", qty: 300, unit: "g", min: 500 },
    { id: 43, name: "Lahsun & Adrak (Garlic-Ginger)", cat: "Vegetables & Fruits", qty: 100, unit: "g", min: 250 },
    { id: 44, name: "Nimbu (Lemon)", cat: "Vegetables & Fruits", qty: 4, unit: "pcs", min: 2 },
    { id: 45, name: "Hara Dhaniya", cat: "Vegetables & Fruits", qty: 100, unit: "g", min: 50 },
    { id: 46, name: "Mustard Oil", cat: "Oil", qty: 500, unit: "g", min: 1000 },
    { id: 47, name: "Refined Oil", cat: "Oil", qty: 500, unit: "g", min: 1000 },
    { id: 48, name: "Desi Ghee", cat: "Oil", qty: 500, unit: "g", min: 100 },
    { id: 49, name: "Milk (Doodh)", cat: "Dairy", qty: 1, unit: "l", min: 0.5 },
    { id: 50, name: "Dahi (Curd)", cat: "Dairy", qty: 500, unit: "g", min: 200 },
    { id: 51, name: "Cheese Slice", cat: "Dairy", qty: 200, unit: "g", min: 250 },
    { id: 52, name: "Paneer", cat: "Dairy", qty: 200, unit: "g", min: 100 },
    { id: 53, name: "Eggs (Anda)", cat: "Meat & Eggs", qty: 6, unit: "pcs", min: 2 },
    { id: 54, name: "Biscuits", cat: "Snacks & Household", qty: 1, unit: "pkt", min: 1 },
    { id: 55, name: "Surf / Detergent", cat: "Snacks & Household", qty: 1, unit: "kg", min: 0.25 },
    { id: 56, name: "Shampoo", cat: "Snacks & Household", qty: 1, unit: "pkt", min: 1 },
    { id: 57, name: "Hand Wash", cat: "Snacks & Household", qty: 1, unit: "pkt", min: 1 },
    { id: 58, name: "Dishwash Gel", cat: "Snacks & Household", qty: 1, unit: "pkt", min: 1 }
  ];

  var STORAGE_KEY = "rt_items_v105";

  function safeGetStorage(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function safeSetStorage(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function loadInventory() {
    var saved = safeGetStorage(STORAGE_KEY);
    if (Array.isArray(saved) && saved.length >= 20) return saved;

    var legacy = safeGetStorage("rt_items_v102") || safeGetStorage("rt_items_v100");
    var base = (Array.isArray(legacy) && legacy.length >= 20) ? legacy : JSON.parse(JSON.stringify(MASTER_ITEMS));
    var maxId = 60;
    for (var i = 0; i < base.length; i++) {
      if ((Number(base[i].id) || 0) > maxId) maxId = Number(base[i].id);
    }
    for (var j = 0; j < MASTER_ITEMS.length; j++) {
      var m = MASTER_ITEMS[j];
      var kw = m.name.split(/[\s(/]+/)[0].toLowerCase();
      var found = false;
      for (var k = 0; k < base.length; k++) {
        if (String(base[k].name || "").toLowerCase().indexOf(kw) !== -1) { found = true; break; }
      }
      if (!found) {
        var copy = JSON.parse(JSON.stringify(m));
        copy.id = ++maxId;
        base.push(copy);
      }
    }
    safeSetStorage(STORAGE_KEY, base);
    return base;
  }

  var items = loadInventory();
  var statusFilter = "all";
  var lastFlashId = null;
  var undoStack = [];
  var lastHi = "";
  var lastEn = "";
  var audioCtx = null;
  var cachedVoices = [];
  var activeRec = null;
  var isListening = false;
  var silTimer = null;
  var ttsFallbackTimer = null;
  var bestAlts = [];
  window._activeUtt = null;

  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isIosNonSafari = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  try {
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
      navigator.serviceWorker.getRegistrations().then(function (rs) {
        for (var i = 0; i < rs.length; i++) rs[i].unregister();
      }).catch(function () {});
    }
  } catch (e) {}

  function refreshVoices() {
    try {
      if (window.speechSynthesis && typeof window.speechSynthesis.getVoices === "function") {
        var v = window.speechSynthesis.getVoices();
        if (v && v.length) cachedVoices = v;
      }
    } catch (e) {}
  }
  refreshVoices();
  try {
    if (window.speechSynthesis && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    }
  } catch (e) {}

  function esc(s) {
    var a = String.fromCharCode(38);
    var m = { "&": a + "amp;", "<": a + "lt;", ">": a + "gt;", '"': a + "quot;", "'": a + "#39;" };
    return String(s || "").replace(/[&<>"']/g, function (c) { return m[c]; });
  }
  function rnd(n) { return Math.round((Number(n) || 0) * 1000) / 1000; }
  function cName(n) { return String(n || "").replace(/\s*\(.*?\)/g, "").trim(); }
  function cUnit(u) {
    var m = { g: "gram", gm: "gram", kg: "kilo", pkt: "packet", pcs: "piece", l: "litre", ml: "ml" };
    return m[String(u || "").toLowerCase()] || u;
  }
  function getStatus(it) {
    var q = Number(it.qty) || 0, mn = Number(it.min) || 0;
    return q <= 0 ? "out" : (q < mn ? "low" : "ok");
  }
  function setDiag(txt) {
    var el = document.getElementById("audioDiag");
    if (el) el.textContent = txt;
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window._tTimer);
    window._tTimer = setTimeout(function () { t.classList.remove("show"); }, 2500);
  }
  function saveItems() {
    safeSetStorage(STORAGE_KEY, items);
    var uBtn = document.getElementById("btnUndo");
    if (uBtn) uBtn.style.display = undoStack.length ? "inline-flex" : "none";
  }
  function pushUndo(lbl) {
    undoStack.push({ label: lbl, snap: JSON.parse(JSON.stringify(items)) });
    if (undoStack.length > 12) undoStack.shift();
  }

  // ===========================================================================
  // GUARANTEED SOUND ENGINE (Chime + Smart Local TTS + Cloud Audio Fallback)
  // ===========================================================================
  function unlockAudioContext(forMic) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = forMic ? "play-and-record" : "playback";
    } catch (e) {}
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
      }
    } catch (e2) {}
  }

  function playChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880.0, now + 0.06);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch (e) {}
  }

  function playCloudFallback(textToPlay) {
    try {
      var player = document.getElementById("rtAudio");
      if (!player || !textToPlay) return;
      var shortTxt = String(textToPlay).slice(0, 170);
      player.src = "https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=hi&q=" + encodeURIComponent(shortTxt);
      var pr = player.play();
      if (pr && pr.then) {
        pr.then(function () { setDiag("Speaking (Cloud Hindi Audio)"); }).catch(function () {
          setDiag("Check speaker volume / unmute device");
        });
      }
    } catch (e) {}
  }

  function speakNow(hiText, enText) {
    lastHi = hiText || enText || "";
    lastEn = enText || hiText || "";
    if (!lastHi && !lastEn) return;

    unlockAudioContext(false);
    playChime();
    clearTimeout(ttsFallbackTimer);

    var synth = window.speechSynthesis;
    if (!synth || typeof synth.speak !== "function") {
      playCloudFallback(lastHi || lastEn);
      return;
    }

    function runUtterance() {
      try {
        if (synth.paused) synth.resume();
        refreshVoices();
        var allV = cachedVoices.length ? cachedVoices : (synth.getVoices() || []);
        var localPool = isIOS ? allV : allV.filter(function (v) { return v.localService !== false; });
        if (!localPool.length) localPool = allV;

        var vHi = null, vEnIn = null, vEnAny = null;
        for (var i = 0; i < localPool.length; i++) {
          var v = localPool[i];
          var lg = String(v.lang || "");
          if (!vHi && /^hi/i.test(lg)) vHi = v;
          if (!vEnIn && /^en[-_]IN/i.test(lg)) vEnIn = v;
          if (!vEnAny && /^en/i.test(lg)) vEnAny = v;
        }

        // Key Fix: Send Devanagari ONLY if a real Hindi voice is installed; otherwise send Hinglish so Windows/Brave speaks 100%!
        var chosen = vHi || vEnIn || vEnAny || localPool[0] || null;
        var textOut = vHi ? lastHi : lastEn;
        var u = new SpeechSynthesisUtterance(textOut);

        if (chosen) {
          u.voice = chosen;
          u.lang = chosen.lang;
        } else {
          u.lang = "en-IN";
        }
        u.rate = 0.95;
        u.pitch = 1.0;
        u.volume = 1.0;

        var started = false;
        window._activeUtt = u;

        u.onstart = function () {
          started = true;
          clearTimeout(ttsFallbackTimer);
          setDiag("Speaking (" + (chosen ? chosen.name : u.lang) + ")");
        };
        u.onend = function () {
          window._activeUtt = null;
          setDiag("Speaker Ready");
        };
        u.onerror = function () {
          window._activeUtt = null;
          if (!started && !synth.speaking) playCloudFallback(lastHi || lastEn);
        };

        ttsFallbackTimer = setTimeout(function () {
          if (!started && !synth.speaking) playCloudFallback(lastHi || lastEn);
        }, 750);

        synth.speak(u);
      } catch (err) {
        playCloudFallback(lastHi || lastEn);
      }
    }

    if (synth.speaking || synth.pending) {
      try { synth.cancel(); } catch (e) {}
      setTimeout(runUtterance, 140);
    } else {
      runUtterance();
    }
  }

  // ===========================================================================
  // 100% PRECISION HINDI + HINGLISH + PHONETIC ITEM MATCHER
  // ===========================================================================
  var DV = { 0x0905:"a", 0x0906:"aa", 0x0907:"i", 0x0908:"ee", 0x0909:"u", 0x090A:"oo", 0x090B:"ri", 0x090D:"e", 0x090F:"e", 0x0910:"ai", 0x0911:"o", 0x0913:"o", 0x0914:"au" };
  var DC = {
    0x0915:"k", 0x0916:"kh", 0x0917:"g", 0x0918:"gh", 0x0919:"n",
    0x091A:"ch", 0x091B:"chh", 0x091C:"j", 0x091D:"jh", 0x091E:"n",
    0x091F:"t", 0x0920:"th", 0x0921:"d", 0x0922:"dh", 0x0923:"n",
    0x0924:"t", 0x0925:"th", 0x0926:"d", 0x0927:"dh", 0x0928:"n", 0x0929:"n",
    0x092A:"p", 0x092B:"ph", 0x092C:"b", 0x092D:"bh", 0x092E:"m",
    0x092F:"y", 0x0930:"r", 0x0931:"r", 0x0932:"l", 0x0933:"l", 0x0935:"v",
    0x0936:"sh", 0x0937:"sh", 0x0938:"s", 0x0939:"h",
    0x0958:"k", 0x0959:"kh", 0x095A:"g", 0x095B:"z", 0x095C:"d", 0x095D:"dh", 0x095E:"f"
  };
  var DM = { 0x093E:"a", 0x093F:"i", 0x0940:"i", 0x0941:"u", 0x0942:"u", 0x0943:"ri", 0x0945:"e", 0x0947:"e", 0x0948:"ai", 0x0949:"o", 0x094B:"o", 0x094C:"au", 0x094D:"" };

  function devToRoman(str) {
    var o = "", s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0x0966 && c <= 0x096F) { o += (c - 0x0966); continue; }
      if (c === 0x0964 || c === 0x0965) { o += " "; continue; }
      if (c === 0x0901 || c === 0x0902) { o += "n"; continue; }
      if (c === 0x0903) { o += "h"; continue; }
      if (c === 0x093C) continue;
      if (DV[c] !== undefined) { o += DV[c]; continue; }
      if (DM[c] !== undefined) { o += DM[c]; continue; }
      if (DC[c] !== undefined) {
        o += DC[c];
        var nxIdx = (s.charCodeAt(i + 1) === 0x093C) ? i + 2 : i + 1;
        var nx = s.charCodeAt(nxIdx);
        if (DM[nx] === undefined && nx >= 0x0900 && nx <= 0x097F && nx !== 0x0902 && nx !== 0x0901) o += "a";
        continue;
      }
      o += s.charAt(i);
    }
    return o;
  }

  function skel(word) {
    var w = String(word || "").toLowerCase().trim();
    if (w.length <= 2) return w;
    w = w.replace(/chh|ch/g, "c").replace(/sh/g, "s").replace(/ph/g, "f")
         .replace(/bh/g, "b").replace(/dh/g, "d").replace(/th/g, "t")
         .replace(/gh/g, "g").replace(/kh/g, "k").replace(/z/g, "j")
         .replace(/w/g, "v").replace(/aa/g, "a").replace(/ee|ii/g, "i")
         .replace(/oo|uu/g, "u").replace(/([a-z])\1+/g, "$1");
    if (w.length <= 3) return w;
    return w.charAt(0) + w.slice(1, -1).replace(/a/g, "") + w.charAt(w.length - 1);
  }

  function edit1(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || a.length < 4 || b.length < 4) return false;
    var i = 0, j = 0, ed = 0;
    while (i < a.length && j < b.length) {
      if (a.charAt(i) === b.charAt(j)) { i++; j++; }
      else {
        if (++ed > 1) return false;
        if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
      }
    }
    return true;
  }

  var ALIAS_BANK = [
    [/\b(haldi|haldhi|huldi|healthy|hardy|aldi|turmeric)\b/g, "haldi turmeric"],
    [/\b(suji|sooji|soji|rava|rawa|semolina|sushi|suzy)\b/g, "sooji rava"],
    [/\b(dalia|daliya|dalya|dahlia)\b/g, "daliya"],
    [/\b(aata|atta|ata|gehu|gehun|wheat)\b/g, "atta wheat"],
    [/\b(chawal|chaval)\b/g, "rice"],
    [/\b(biryani|pulao|basmati)\b/g, "basmati rice"],
    [/\b(besan|basin)\b/g, "besan"],
    [/\b(maida|meda)\b/g, "maida"],
    [/\b(cheeni|chini|shakkar|shakar|sugar)\b/g, "cheeni sugar"],
    [/\b(namak|salt)\b/g, "namak salt"],
    [/\b(jeera|jira|zeera|zira|cumin)\b/g, "jeera cumin"],
    [/\b(kali\s*mirch|black\s*pepper)\b/g, "kali mirch pepper"],
    [/\b(hing|heeng)\b/g, "hing"],
    [/\b(methi|kasuri)\b/g, "kasuri methi"],
    [/\b(sarson|sarso|sarason|kadwa)\b/g, "mustard oil"],
    [/\b(refined|fortune)\b/g, "refined oil"],
    [/\b(ghee|ghi)\b/g, "desi ghee"],
    [/\b(tel|tail)\b/g, "oil"],
    [/\b(miks|mix|mixed)\s*(dal|daal|doll)?\b/g, "mix daal"],
    [/\b(arhar|arahar|toor|tur|tuvar|peeli\s*dal|pili\s*dal)\b/g, "arhar toor"],
    [/\b(moong|mung)\b/g, "moong"],
    [/\b(masoor|masur|malka)\b/g, "masoor"],
    [/\b(urad|udad)\b/g, "urad"],
    [/\b(rajma|rajama)\b/g, "rajma"],
    [/\b(kabuli|chhole|chole)\b/g, "kabuli chana"],
    [/\b(pisa\s*dhaniya|dhaniya\s*pisa|dhaniya\s*paudar|dhaniya\s*powder|coriander\s*powder)\b/g, "dhaniya powder coriander"],
    [/\b(sabut\s*dhaniya|khada\s*dhaniya|mota\s*dhaniya|moota\s*dhaniya)\b/g, "moota dhaniya"],
    [/\b(hara\s*dhaniya|kothmir)\b/g, "hara dhaniya"],
    [/\b(lal\s*mirch|pisi\s*mirch|chilli\s*powder)\b/g, "lal mirch powder"],
    [/\b(hari\s*mirch|hari\s*mirchi|green\s*chilli)\b/g, "hari mirch"],
    [/\b(shimla|shimala|capsicum)\b/g, "shimla mirch"],
    [/\b(lahsun|lehsun|lahasun|lasun|garlic|adrak|adarak|ginger)\b/g, "lahsun adrak garlic ginger"],
    [/\b(pyaz|pyaj|piyaz|kanda|onion)\b/g, "pyaz onion"],
    [/\b(alu|aloo|aaloo|potato)\b/g, "aloo potato"],
    [/\b(tamatar|tomato)\b/g, "tamatar tomato"],
    [/\b(nimbu|neembu|lemon)\b/g, "nimbu lemon"],
    [/\b(chai|chay|patti|tea)\b/g, "chai patti tea"],
    [/\b(chat\s*masala|chaat\s*masala)\b/g, "everest chaat masala"],
    [/\b(tandoori|tanduri)\b/g, "chicken tandoori masala"],
    [/\b(garam\s*masala)\b/g, "garam masala"],
    [/\b(sos|sauce|ketchup)\b/g, "tomato sauce"],
    [/\b(kero|kewra|kevda)\b/g, "kero kewra"],
    [/\b(chij|cheez|cheese)\b/g, "cheese slice"],
    [/\b(paneer|panir)\b/g, "paneer"],
    [/\b(dudh|doodh|milk)\b/g, "milk doodh"],
    [/\b(dahi|curd)\b/g, "dahi curd"],
    [/\b(anda|ande|egg|eggs)\b/g, "eggs anda"],
    [/\b(maggi|maggie|noodles)\b/g, "maggi"],
    [/\b(pasta|macaroni|macroni)\b/g, "pasta macaroni"],
    [/\b(poha|chivda)\b/g, "poha"],
    [/\b(sarf|surf|detergent)\b/g, "surf detergent"],
    [/\b(shampu|shampoo)\b/g, "shampoo"]
  ];

  var STOP_WORDS = {
    hai:1, hain:1, ha:1, he:1, tha:1, thi:1, kya:1, kitna:1, kitni:1, kitne:1, kaun:1, kaunsa:1,
    batao:1, bataiye:1, samaan:1, saman:1, stock:1, mein:1, me:1, mai:1, ka:1, ki:1, ke:1, ko:1, se:1,
    rakha:1, rakhi:1, rakhe:1, hua:1, hui:1, bacha:1, bachi:1, aur:1, ya:1, nahi:1, nhi:1, na:1,
    add:1, aid:1, jod:1, jodo:1, badha:1, badhao:1, plus:1, kam:1, ghata:1, ghatao:1, nikal:1, nikalo:1,
    minus:1, remove:1, hata:1, hatao:1, "delete":1, mitao:1, use:1, kharch:1, khatam:1, khatm:1,
    out:1, of:1, zero:1, set:1, kar:1, karo:1, kardo:1, do:1, le:1, aaye:1, laye:1, naya:1, item:1,
    list:1, ghar:1, rasoi:1, kitchen:1, check:1, available:1, please:1, bhai:1, zara:1, abhi:1
  };

  // Generic words only tie-break when a specific word also exists in query (prevents "amchur powder" matching "Haldi Powder"!)
  var GENERIC_WORDS = { powder:1, paudar:1, masala:1, dal:1, daal:1, oil:1, tel:1, mirch:1, rice:1, whole:1, slice:1, water:1, flour:1 };

  function normText(raw) {
    var s = devToRoman(raw).toLowerCase().replace(/[?!,;]+/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/\b(high|hey)\s*$/g, "hai");
    s = s.replace(/\b(ek\s+paav|ek\s+pav|paav\s+bhar)\b/g, "250 g")
         .replace(/\b(aadha|adha|half)\b/g, "0.5")
         .replace(/\bdedh\b/g, "1.5").replace(/\bdhai\b/g, "2.5")
         .replace(/\bpa?anch\s+sau\b/g, "500").replace(/\bdo\s+sau\b/g, "200");
    var mapN = [["ek|one","1"],["do|two","2"],["teen|three","3"],["cha?ar|four","4"],["pa?anch|five","5"],["das|ten","10"],["pachas","50"],["sau","100"]];
    for (var i = 0; i < mapN.length; i++) {
      s = s.replace(new RegExp("\\b(?:" + mapN[i][0] + ")(?=\\s*(?:kg|kilo|g|gm|gram|pkt|packet|pcs|piece|l|litre|ml)\\b)", "g"), mapN[i][1]);
    }
    return s;
  }

  function findMatches(queryNorm) {
    var ex = queryNorm;
    for (var i = 0; i < ALIAS_BANK.length; i++) {
      ex = ex.replace(ALIAS_BANK[i][0], "$& " + ALIAS_BANK[i][1]);
    }
    var rawWords = ex.replace(/[^a-z0-9\s]+/g, " ").split(/\s+/);
    var toks = [];
    for (var j = 0; j < rawWords.length; j++) {
      var w = rawWords[j];
      if (w.length >= 2 && !/^\d+$/.test(w) && !STOP_WORDS[w] && toks.indexOf(w) === -1) toks.push(w);
    }
    var hasSpecificInQuery = toks.some(function (t) { return !GENERIC_WORDS[t]; });
    var skelToks = toks.map(skel);

    var out = [];
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var nm = String(it.name || "").toLowerCase();
      var iWords = nm.split(/[^a-z0-9]+/).filter(Boolean);
      var iSkels = iWords.map(skel);
      var specScore = 0, genScore = 0;

      for (var tIdx = 0; tIdx < toks.length; tIdx++) {
        var t = toks[tIdx], st = skelToks[tIdx], isGen = Boolean(GENERIC_WORDS[t]);
        var pts = 0;
        if (iWords.indexOf(t) !== -1) pts = isGen ? 3 : 12;
        else if (st.length >= 3 && iSkels.indexOf(st) !== -1) pts = isGen ? 2 : 10;
        else if (!isGen && t.length >= 4 && iWords.some(function (iw) { return edit1(t, iw); })) pts = 7;
        else if (!isGen && t.length >= 3 && nm.indexOf(t) !== -1) pts = 5;

        if (isGen) genScore += pts; else specScore += pts;
      }

      if (hasSpecificInQuery && specScore === 0) continue;
      var totalScore = specScore + genScore;
      if (totalScore > 0) out.push({ it: it, score: totalScore });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function showReply(html, withBtns, quickId) {
    var box = document.getElementById("replyBox");
    if (!box) return;
    box.style.display = "block";
    box.innerHTML = html;
    if (withBtns !== false) {
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;";

      var b1 = document.createElement("button");
      b1.type = "button";
      b1.className = "btn btn-mic";
      b1.style.padding = "6px 12px";
      b1.innerHTML = "🔊 Aawaz Sunein";
      b1.onclick = function () { speakNow(lastHi, lastEn); };
      row.appendChild(b1);

      if (quickId) {
        var qIt = items.find(function (x) { return Number(x.id) === Number(quickId); });
        if (qIt && Number(qIt.qty) <= 0) {
          var defQ = (qIt.unit === "g" || qIt.unit === "ml") ? Math.max(200, Number(qIt.min) || 200) : 1;
          var bAdd = document.createElement("button");
          bAdd.type = "button";
          bAdd.className = "btn btn-wa";
          bAdd.style.padding = "6px 12px";
          bAdd.innerHTML = "+ Add Stock (" + defQ + " " + qIt.unit + ")";
          bAdd.onclick = function () {
            pushUndo(cName(qIt.name) + " restock");
            qIt.qty = defQ;
            lastFlashId = qIt.id;
            saveItems(); renderAll();
            showReply("✅ <b>" + esc(cName(qIt.name)) + "</b> ab <b>" + defQ + " " + qIt.unit + " (In Stock)</b> ho gaya!", true);
            speakNow(cName(qIt.name) + " \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u091C\u094B\u0921\u093C \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964", "Haan, " + cName(qIt.name) + " stock mein add ho gaya hai.");
          };
          row.appendChild(bAdd);
        }
      }

      if (undoStack.length) {
        var b2 = document.createElement("button");
        b2.type = "button";
        b2.className = "btn btn-undo";
        b2.style.padding = "6px 12px";
        b2.innerHTML = "↩ Undo";
        b2.onclick = doUndo;
        row.appendChild(b2);
      }
      box.appendChild(row);
    }
  }

  function doUndo() {
    if (!undoStack.length) return toast("Undo ke liye koi badlav nahi hai.");
    var last = undoStack.pop();
    items = last.snap;
    saveItems(); renderAll();
    showReply("↩️ <b>Undo Done:</b> " + esc(last.label), true);
    speakNow("\u092A\u093F\u091B\u0932\u093E \u092C\u0926\u0932\u093E\u0935 \u0935\u093E\u092A\u0938 \u0915\u0930 \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964", "Pichla badlav wapas kar diya gaya hai.");
  }

  function speakLowStock() {
    var out = items.filter(function (i) { return getStatus(i) === "out"; });
    var low = items.filter(function (i) { return getStatus(i) === "low"; });
    if (!out.length && !low.length) {
      showReply("✅ <b>Sabhi samaan stock mein hai!</b>", true);
      return speakNow("\u0938\u092D\u0940 \u0938\u093E\u092E\u093E\u0928 \u092A\u0942\u0930\u093E \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0939\u0948\u0964", "Sabhi samaan poora stock mein hai.");
    }
    var oN = out.map(function (i) { return cName(i.name); }).join(", ");
    var lH = low.map(function (i) { return cName(i.name) + " \u0938\u093F\u0930\u094D\u092B " + i.qty + " " + cUnit(i.unit); }).join(", ");
    var lE = low.map(function (i) { return cName(i.name) + " sirf " + i.qty + " " + cUnit(i.unit); }).join(", ");
    var hi = [], en = [], ui = [];
    if (out.length) {
      hi.push("\u0916\u0924\u094D\u092E \u0938\u093E\u092E\u093E\u0928: " + oN);
      en.push("Khatam ho gaya samaan: " + oN);
      ui.push("❌ <b>Khatam (" + out.length + "):</b> " + esc(oN));
    }
    if (low.length) {
      hi.push("\u0915\u092E \u092C\u091A\u093E \u0938\u093E\u092E\u093E\u0928: " + lH);
      en.push("Kam bacha samaan: " + lE);
      ui.push("⚠️ <b>Kam Stock (" + low.length + "):</b> " + esc(lE));
    }
    showReply(ui.join("<br>"), true);
    speakNow(hi.join(". "), en.join(". "));
  }

  function shareWhatsApp() {
    var out = items.filter(function (i) { return getStatus(i) === "out"; });
    var low = items.filter(function (i) { return getStatus(i) === "low"; });
    if (!out.length && !low.length) return toast("Koi samaan kam nahi hai!");
    var lines = ["*RasoiTrack Bazaar List*"];
    if (out.length) {
      lines.push("\n*Khatam (Out of Stock):*");
      out.forEach(function (i) { lines.push("- " + cName(i.name)); });
    }
    if (low.length) {
      lines.push("\n*Kam Hai (Low Stock):*");
      low.forEach(function (i) { lines.push("- " + cName(i.name) + " (Bacha: " + i.qty + " " + i.unit + ")"); });
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  }

  function normU(u) {
    if (!u) return null;
    if (/^(kg|kilo|kilogram)s?$/.test(u)) return "kg";
    if (/^(g|gm|gram)s?$/.test(u)) return "g";
    if (/^(l|lt|ltr|liter|litre)s?$/.test(u)) return "l";
    if (/^ml$/.test(u)) return "ml";
    if (/^(pkt|pack|packet|pouch|bottle)s?$/.test(u)) return "pkt";
    if (/^(pcs|pc|piece|nag)s?$/.test(u)) return "pcs";
    return null;
  }

  function convQ(amt, fromU, toU) {
    if (!fromU || fromU === toU) return amt;
    if ((fromU === "kg" && toU === "g") || (fromU === "l" && (toU === "ml" || toU === "g"))) return amt * 1000;
    if ((fromU === "g" && toU === "kg") || (fromU === "ml" && toU === "l")) return amt / 1000;
    return amt;
  }

  function pickBestTranscript(alts) {
    if (!alts || !alts.length) return "";
    var best = alts[0], bestSc = -1;
    for (var i = 0; i < alts.length; i++) {
      var m = findMatches(normText(alts[i]));
      var sc = m.length ? m[0].score : 0;
      if (sc > bestSc) { bestSc = sc; best = alts[i]; }
    }
    return best;
  }

  function processCommand(rawInput, delayMs) {
    var raw = String(rawInput || "").trim();
    if (!raw) return;
    var cl = normText(raw);

    if (/\b(undo|wapas)\b/.test(cl)) return doUndo();
    if (/(\bkam\s+samaan|\bsamaan\s+kam|\blow\s+stock|\bkya\s+kya\s+kam|\bkya\s+khatam|\bshopping\s+list|\bkya\s+lana)/.test(cl)) {
      return speakLowStock();
    }

    // "hai ya nahi" / "hai ki nahi" / "kya" / "kitna" -> ALWAYS a Stock Check Question!
    var isAsk = /\?/.test(raw) || /\b(kya|kitna|kitni|kitne|kaun|kaunsa|check|batao)\b/.test(cl) || /\b(ya|ki)\s+(nahi|nhi)\b/.test(cl);
    var qm = cl.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilograms?|g|gm|grams?|pkt|pack|packets?|pouch|bottle|pcs|pc|pieces?|nag|l|lt|ltr|litres?|ml)?\b/);
    var hasN = Boolean(qm), amt = hasN ? parseFloat(qm[1]) : null, spU = hasN ? normU(qm[2]) : null;

    var isDel = /\b(delete|list\s+se\s+hata|mitao)\b/.test(cl) && !hasN;
    var isZero = !isAsk && !hasN && (/\b(khatam|khatm|out\s+of\s+stock|zero)\b/.test(cl) || /\b(nahi|nhi)\s+hai\b/.test(cl));
    var isMarkLow = !isAsk && !hasN && /\bkam\s+(hai|ho\s+gaya|ho\s+gayi|bacha|bachi)\b/.test(cl);
    var isAdd = /\b(add|aid|jod|jodo|badha|badhao|plus|le\s+aaye|laye)\b/.test(cl);
    var isSub = /\b(kam\s+kar|kam\s+karo|kam\s+kardo|ghata|ghatao|nikal|nikalo|minus|use\s+ho|remove|hata\s+do|hatao)\b/.test(cl) && !isDel;
    var isSet = !isAdd && !isSub && !isZero && !isMarkLow && hasN && !isAsk && /\b(set|kar\s*do|kardo|karo|rakho|hai)\b/.test(cl);

    var stripped = hasN ? cl.replace(qm[0], " ") : cl;
    var scored = findMatches(stripped);
    var hdr = "<div style='font-size:12px;color:#64748b;margin-bottom:4px;'>🎙 Input: \"<b>" + esc(raw) + "</b>\"</div>";
    var res = null, quickId = null;

    if (!(isDel || isZero || isMarkLow || isAdd || isSub || isSet)) {
      if (!scored.length) {
        res = {
          ui: "❓ <b>\"" + esc(raw) + "\"</b> aapki inventory list mein nahi mila.",
          hi: raw + " \u0906\u092A\u0915\u0940 \u0932\u093F\u0938\u094D\u091F \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964",
          en: raw + " aapki inventory list mein nahi mila."
        };
      } else {
        var topSc = scored[0].score;
        var topM = scored.filter(function (x) { return x.score >= topSc - 2; }).slice(0, 2);
        var uiA = [], hiA = [], enA = [];
        for (var m = 0; m < topM.length; m++) {
          var it = topM[m].it, nm = cName(it.name), un = cUnit(it.unit), st = getStatus(it);
          if (st === "out") {
            quickId = it.id;
            uiA.push("❌ <b>Nahi, " + esc(nm) + " khatam hai</b> (0 " + it.unit + " — Out of Stock)");
            hiA.push("\u0928\u0939\u0940\u0902, " + nm + " \u0916\u0924\u094D\u092E \u0939\u094B \u0917\u092F\u093E \u0939\u0948, \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964");
            enA.push("Nahi, " + nm + " khatam ho gaya hai, stock mein nahi hai.");
          } else if (st === "low") {
            uiA.push("⚠️ <b>Haan, " + esc(nm) + " hai par kam bacha hai</b> (" + it.qty + " " + it.unit + " — Low Stock)");
            hiA.push("\u0939\u093E\u0901, " + nm + " \u0939\u0948 \u0932\u0947\u0915\u093F\u0928 \u0915\u092E \u092C\u091A\u093E \u0939\u0948, \u0938\u093F\u0930\u094D\u092B " + it.qty + " " + un + " \u0939\u0948\u0964");
            enA.push("Haan, " + nm + " hai par kam bacha hai, sirf " + it.qty + " " + un + " hai.");
          } else {
            uiA.push("✅ <b>Haan, " + esc(nm) + " stock mein hai</b> — <b>" + it.qty + " " + it.unit + "</b> rakha hai");
            hiA.push("\u0939\u093E\u0901, " + nm + " \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0939\u0948, " + it.qty + " " + un + " \u0930\u0916\u093E \u0939\u0948\u0964");
            enA.push("Haan, " + nm + " stock mein hai, " + it.qty + " " + un + " rakha hai.");
          }
        }
        lastFlashId = topM[0].it.id;
        renderAll();
        res = { ui: uiA.join("<br>"), hi: hiA.join(" "), en: enA.join(" ") };
      }
    } else if (!scored.length) {
      if (isAdd || isSet) {
        var newNm = stripped.replace(/\b(add|aid|jod|jodo|badha|plus|set|kar|karo|kardo|do|naya|item|samaan|mein|ko|le|aaye|hai)\b/g, " ").replace(/[^a-z0-9\s]+/g, " ").trim().replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
        if (!newNm) {
          res = { ui: "⚠️ Item ka naam saaf bolein.", hi: "\u0915\u0943\u092A\u092F\u093E \u0906\u0907\u091F\u092E \u0915\u093E \u0928\u093E\u092E \u092C\u0924\u093E\u090F\u0902\u0964", en: "Kripya item ka naam batayein." };
        } else {
          var uNew = spU || "pkt", qNew = rnd(amt || 1);
          var maxId = items.reduce(function (mx, x) { return Math.max(mx, Number(x.id) || 0); }, 0) + 1;
          pushUndo("New item " + newNm);
          items.unshift({ id: maxId, name: newNm, cat: "Grains & Atta", qty: qNew, unit: uNew, min: (uNew === "g" || uNew === "ml") ? 100 : 1 });
          lastFlashId = maxId;
          saveItems(); renderAll();
          res = { ui: "🆕 <b>Naya Samaan Added:</b> " + esc(newNm) + " (" + qNew + " " + uNew + ")", hi: "\u0928\u092F\u093E \u0938\u093E\u092E\u093E\u0928 " + newNm + " " + qNew + " " + cUnit(uNew) + " \u091C\u094B\u0921\u093C \u0926\u093F\u092F\u093E\u0964", en: "Naya samaan " + newNm + " " + qNew + " " + cUnit(uNew) + " add ho gaya." };
        }
      } else {
        res = { ui: "❓ Yeh item list mein nahi mila.", hi: "\u092F\u0939 \u0938\u093E\u092E\u093E\u0928 \u0932\u093F\u0938\u094D\u091F \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964", en: "Yeh samaan list mein nahi mila." };
      }
    } else {
      var t = scored[0].it, tNm = cName(t.name), oldQ = Number(t.qty) || 0;
      if (isDel) {
        pushUndo("Delete " + tNm);
        items.splice(items.indexOf(t), 1);
        saveItems(); renderAll();
        res = { ui: "🗑️ <b>" + esc(tNm) + "</b> list se hata diya.", hi: tNm + " \u0932\u093F\u0938\u094D\u091F \u0938\u0947 \u0939\u091F\u093E \u0926\u093F\u092F\u093E \u0917\u092F\u093E\u0964", en: tNm + " list se hata diya gaya." };
      } else if (isZero) {
        pushUndo(tNm + " -> 0");
        t.qty = 0; lastFlashId = t.id;
        saveItems(); renderAll();
        res = { ui: "❌ <b>" + esc(tNm) + ":</b> Out of Stock mark kar diya (0 " + t.unit + ")", hi: tNm + " \u0915\u094B \u0916\u0924\u094D\u092E \u092E\u093E\u0930\u094D\u0915 \u0915\u0930 \u0926\u093F\u092F\u093E\u0964", en: tNm + " ko out of stock mark kar diya." };
      } else if (isMarkLow) {
        var lowTarget = (Number(t.min) > 0) ? rnd(Number(t.min) / 2) : 1;
        pushUndo(tNm + " -> Low");
        t.qty = lowTarget; lastFlashId = t.id;
        saveItems(); renderAll();
        res = { ui: "⚠️ <b>" + esc(tNm) + ":</b> Low Stock (" + t.qty + " " + t.unit + ")", hi: tNm + " \u0915\u094B \u0915\u092E \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0921\u093E\u0932 \u0926\u093F\u092F\u093E\u0964", en: tNm + " ko low stock mark kar diya." };
      } else {
        var d = hasN ? convQ(amt, spU, t.unit) : ((t.unit === "g" || t.unit === "ml") ? 100 : 1);
        var newQ = isAdd ? rnd(oldQ + d) : (isSub ? rnd(Math.max(0, oldQ - d)) : rnd(Math.max(0, d)));
        pushUndo(tNm + " (" + oldQ + " -> " + newQ + ")");
        t.qty = newQ; lastFlashId = t.id;
        saveItems(); renderAll();
        var uW = cUnit(t.unit);
        res = {
          ui: (isAdd ? "➕ " : (isSub ? "➖ " : "✅ ")) + "<b>" + esc(tNm) + ":</b> " + oldQ + " " + t.unit + " → <b>" + newQ + " " + t.unit + "</b>",
          hi: tNm + " \u0905\u092C " + newQ + " " + uW + " \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0939\u0948\u0964",
          en: tNm + " ab " + newQ + " " + uW + " stock mein hai."
        };
      }
    }

    if (res) {
      lastHi = res.hi; lastEn = res.en;
      showReply(hdr + res.ui, true, quickId);
      if (delayMs > 0) setTimeout(function () { speakNow(res.hi, res.en); }, delayMs);
      else speakNow(res.hi, res.en);
    }
  }

  // ===========================================================================
  // LIVE MICROPHONE ENGINE
  // ===========================================================================
  function stopAll() {
    clearTimeout(silTimer);
    clearTimeout(ttsFallbackTimer);
    bestAlts = [];
    isListening = false;
    if (activeRec) { try { activeRec.abort(); } catch (e) {} activeRec = null; }
    var p = document.getElementById("rtAudio");
    if (p) { try { p.pause(); } catch (e2) {} }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e3) {}
    var btn = document.getElementById("btnMic");
    if (btn) {
      btn.classList.remove("listening");
      btn.innerHTML = "🎤 Bol Kar Poocho / Add";
    }
    setDiag("Speaker Ready");
  }

  function startMic(langOverride) {
    var btn = document.getElementById("btnMic");
    var inp = document.getElementById("cmdInput");
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (isListening && activeRec) {
      clearTimeout(silTimer);
      try { activeRec.stop(); } catch (e) {}
      return;
    }

    if (!SR || isIosNonSafari) {
      showReply("ℹ️ iPhone Chrome mein Apple live mic block karta hai — niche box mein keyboard ka <b>🎙 mic</b> dabayein ya <b>Safari</b> mein kholein!", false);
      if (inp) inp.focus();
      return;
    }

    unlockAudioContext(true);
    try { if (window.speechSynthesis && window.speechSynthesis.speaking) window.speechSynthesis.cancel(); } catch (e) {}

    var rec = new SR();
    activeRec = rec;
    bestAlts = [];
    rec.lang = langOverride || "hi-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 5;

    btn.classList.add("listening");
    btn.innerHTML = "🛑 Bol Liya (Tap)";
    setDiag("Listening (" + rec.lang + ")...");
    showReply("🎙 <b>Ab bolein...</b> (e.g. <i>'Haldi hai?'</i>, <i>'Sooji 500 gram add karo'</i>)", false);

    rec.onstart = function () { isListening = true; };
    rec.onresult = function (ev) {
      var cands = [];
      var lastRes = ev.results[ev.results.length - 1];
      var prefix = "";
      for (var r = 0; r < ev.results.length - 1; r++) prefix += ev.results[r][0].transcript + " ";
      for (var a = 0; a < lastRes.length; a++) {
        var c = (prefix + lastRes[a].transcript).trim();
        if (c && cands.indexOf(c) === -1) cands.push(c);
      }
      bestAlts = cands;
      if (bestAlts.length) {
        showReply("🎙 Sun raha hoon: <b>" + esc(bestAlts[0]) + "</b>", false);
        clearTimeout(silTimer);
        silTimer = setTimeout(function () {
          if (isListening && activeRec) { try { activeRec.stop(); } catch (e) {} }
        }, 1150);
      }
    };

    rec.onerror = function (ev) {
      if (rec.lang === "hi-IN" && (ev.error === "language-not-supported" || ev.error === "service-not-allowed")) {
        isListening = false; activeRec = null;
        return startMic("en-IN");
      }
      stopAll();
      if (ev.error === "network") {
        showReply("⚠️ <b>Brave Browser</b> live mic server ko block karta hai! Live mic ke liye <b>Chrome, Edge ya iPhone Safari</b> kholein — ya niche box mein likh kar <b>Run</b> dabayein (Windows par <b>Win + H</b> se bol kar likh sakte hain)!", false);
        if (inp) inp.focus();
      } else if (ev.error === "not-allowed") {
        showReply("⚠️ <b>Mic Blocked:</b> Browser address bar se Microphone: <b>Allow</b> set karein.", false);
      } else {
        showReply("ℹ️ Aawaz saaf nahi aayi (" + esc(ev.error) + "). Dubara tap karein.", false);
      }
    };

    rec.onend = function () {
      clearTimeout(silTimer);
      isListening = false;
      activeRec = null;
      btn.classList.remove("listening");
      btn.innerHTML = "🎤 Bol Kar Poocho / Add";
      if (bestAlts.length) {
        var picked = pickBestTranscript(bestAlts);
        bestAlts = [];
        processCommand(picked, isIOS ? 260 : 40);
      } else {
        setDiag("Speaker Ready");
      }
    };

    try { rec.start(); } catch (err) { stopAll(); }
  }

  // ===========================================================================
  // UI RENDERING
  // ===========================================================================
  function populateCategories() {
    var sel = document.getElementById("catSelect");
    var cur = sel.value, cats = [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].cat && cats.indexOf(items[i].cat) === -1) cats.push(items[i].cat);
    }
    sel.innerHTML = '<option value="ALL">All Sections</option>' + cats.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join("");
    if (cats.indexOf(cur) !== -1) sel.value = cur;
  }

  function stepFor(it) {
    if (it.unit === "kg" || it.unit === "l") return 0.5;
    if (it.unit === "g" || it.unit === "ml") return (Number(it.qty) >= 200 || Number(it.min) >= 200) ? 100 : 50;
    return 1;
  }

  window.chgQty = function (id, dir) {
    var it = items.find(function (x) { return Number(x.id) === Number(id); });
    if (!it) return;
    pushUndo(cName(it.name) + " qty");
    it.qty = rnd(Math.max(0, (Number(it.qty) || 0) + dir * stepFor(it)));
    saveItems(); renderAll();
  };

  window.openEdit = function (id) {
    var it = items.find(function (x) { return Number(x.id) === Number(id); });
    document.getElementById("modalTitle").textContent = it ? "Edit Samaan" : "Add Naya Samaan";
    document.getElementById("mId").value = it ? it.id : "";
    document.getElementById("mName").value = it ? it.name : "";
    document.getElementById("mCat").value = it ? it.cat : "Grains & Atta";
    document.getElementById("mQty").value = it ? it.qty : 1;
    document.getElementById("mUnit").value = it ? it.unit : "pkt";
    document.getElementById("mMin").value = it ? it.min : 1;
    document.getElementById("mDelBtn").style.display = it ? "inline-flex" : "none";
    document.getElementById("itemModal").style.display = "flex";
  };

  var RECIPES = [
    { name: "Veg Biryani / Pulao", need: ["Basmati", "Pyaz", "Tamatar", "Oil", "Garam Masala"] },
    { name: "Mix Dal Tadka & Chawal", need: ["Mix Daal", "Rice", "Pyaz", "Tamatar", "Haldi", "Jeera"] },
    { name: "Rajma Chawal", need: ["Rajma", "Rice", "Pyaz", "Tamatar", "Lahsun"] },
    { name: "Sooji Halwa / Upma", need: ["Sooji", "Cheeni", "Ghee"] },
    { name: "Healthy Namkeen Daliya", need: ["Daliya", "Pyaz", "Tamatar", "Hari Mirch"] },
    { name: "Aloo Tamatar Sabzi & Roti", need: ["Atta", "Aloo", "Tamatar", "Dhaniya Powder", "Haldi"] }
  ];

  function renderAll() {
    populateCategories();
    var total = items.length, okC = 0, lowC = 0, outC = 0;
    for (var i = 0; i < items.length; i++) {
      var s = getStatus(items[i]);
      if (s === "out") outC++; else if (s === "low") lowC++; else okC++;
    }
    document.getElementById("stTotal").textContent = total;
    document.getElementById("stOk").textContent = okC;
    document.getElementById("stLow").textContent = lowC;
    document.getElementById("stOut").textContent = outC;
    document.getElementById("navShopCnt").textContent = lowC + outC;
    document.getElementById("liveBadge").textContent = "v105 (" + total + " items)";

    var q = document.getElementById("searchInput").value.trim().toLowerCase();
    var catF = document.getElementById("catSelect").value;
    var filtered = items.filter(function (it) {
      if (statusFilter !== "all" && getStatus(it) !== statusFilter) return false;
      if (catF !== "ALL" && it.cat !== catF) return false;
      if (q && String(it.name || "").toLowerCase().indexOf(q) === -1 && String(it.cat || "").toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var groups = {};
    filtered.forEach(function (it) {
      var c = it.cat || "Other";
      if (!groups[c]) groups[c] = [];
      groups[c].push(it);
    });

    var html = "";
    Object.keys(groups).forEach(function (cat) {
      var arr = groups[cat];
      html += '<div class="sec-title">' + esc(cat) + ' <span style="color:#64748b;font-weight:600;font-size:13px;">(' + arr.length + ')</span></div><div class="cards-grid">';
      arr.forEach(function (it) {
        var st = getStatus(it);
        var bCls = st === "out" ? "b-out" : (st === "low" ? "b-low" : "b-ok");
        var bTxt = st === "out" ? "Out of Stock" : (st === "low" ? "Low Stock" : "In Stock");
        var fl = (lastFlashId && Number(lastFlashId) === Number(it.id)) ? " flash" : "";
        html += '<div class="item-card' + fl + '">' +
          '<div class="card-top">' +
            '<div onclick="window.openEdit(' + it.id + ')">' +
              '<div class="item-name">' + esc(it.name) + ' ✎</div>' +
              '<div class="item-cat">' + esc(it.cat) + ' • Min: ' + it.min + ' ' + esc(it.unit) + '</div>' +
            '</div>' +
            '<span class="badge ' + bCls + '">' + bTxt + '</span>' +
          '</div>' +
          '<div class="card-btm">' +
            '<div class="qty-txt">' + it.qty + ' ' + esc(it.unit) + '</div>' +
            '<div class="step-btns">' +
              '<button type="button" class="qty-btn" onclick="window.chgQty(' + it.id + ',-1)">−</button>' +
              '<button type="button" class="qty-btn" onclick="window.chgQty(' + it.id + ',1)">+</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      });
      html += '</div>';
    });
    document.getElementById("invGrid").innerHTML = html || '<div style="padding:30px;text-align:center;color:#64748b;">Koi samaan nahi mila.</div>';
    if (lastFlashId) setTimeout(function () { lastFlashId = null; }, 1800);

    var needItems = items.filter(function (i) { return getStatus(i) !== "ok"; });
    document.getElementById("shopList").innerHTML = needItems.length ? '<div class="cards-grid">' + needItems.map(function (it) {
      var st = getStatus(it);
      return '<div class="item-card"><div class="card-top"><div><div class="item-name">' + esc(it.name) + '</div><div class="item-cat">Bacha: <b>' + it.qty + ' ' + esc(it.unit) + '</b> (Min: ' + it.min + ' ' + esc(it.unit) + ')</div></div>' +
        '<span class="badge ' + (st === "out" ? "b-out" : "b-low") + '">' + (st === "out" ? "Khatam" : "Kam Hai") + '</span></div></div>';
    }).join("") + '</div>' : '<div style="padding:24px;background:#fff;border-radius:12px;text-align:center;font-weight:700;color:#166534;">✅ Sabhi samaan poora hai!</div>';

    document.getElementById("cookList").innerHTML = RECIPES.map(function (r) {
      var miss = [];
      r.need.forEach(function (kw) {
        var found = items.find(function (x) { return String(x.name || "").toLowerCase().indexOf(kw.toLowerCase()) !== -1; });
        if (!found || Number(found.qty) <= 0) miss.push(kw);
      });
      var ready = miss.length === 0;
      return '<div class="item-card"><div class="card-top"><div class="item-name">' + esc(r.name) + '</div>' +
        '<span class="badge ' + (ready ? "b-ok" : "b-low") + '">' + (ready ? "Ready" : "Missing " + miss.length) + '</span></div>' +
        '<div class="item-cat" style="margin-top:8px;">' + (ready ? "✅ Saara samaan ghar mein hai!" : "⚠️ Khatam hai: <b>" + esc(miss.join(", ")) + "</b>") + '</div></div>';
    }).join("");
  }

  document.getElementById("btnMic").addEventListener("click", function () { startMic(); });
  document.getElementById("btnLow").addEventListener("click", speakLowStock);
  document.getElementById("btnTestSound").addEventListener("click", function () {
    showReply("🔊 <b>Sound Check:</b> Namaste! RasoiTrack ki aawaz bilkul sahi kaam kar rahi hai.", true);
    speakNow(
      "\u0928\u092E\u0938\u094D\u0924\u0947! \u0930\u0938\u094B\u0908 \u091F\u094D\u0930\u0948\u0915 \u0915\u0940 \u0906\u0935\u093E\u091C\u093C \u092C\u093F\u0932\u094D\u0915\u0941\u0932 \u0938\u0939\u0940 \u0915\u093E\u092E \u0915\u0930 \u0930\u0939\u0940 \u0939\u0948\u0964",
      "Namaste! RasoiTrack ki aawaz bilkul sahi kaam kar rahi hai."
    );
  });
  document.getElementById("btnWa").addEventListener("click", shareWhatsApp);
  document.getElementById("btnWaShop").addEventListener("click", shareWhatsApp);
  document.getElementById("btnUndo").addEventListener("click", doUndo);
  document.getElementById("btnStop").addEventListener("click", stopAll);

  function submitBar() {
    var inp = document.getElementById("cmdInput");
    if (!inp.value.trim()) return;
    var v = inp.value.trim();
    inp.value = "";
    inp.blur();
    processCommand(v, 0);
  }
  document.getElementById("btnRun").addEventListener("click", submitBar);
  document.getElementById("cmdInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); submitBar(); }
  });

  var chips = document.querySelectorAll(".chip");
  for (var c = 0; c < chips.length; c++) {
    chips[c].addEventListener("click", function () { processCommand(this.getAttribute("data-cmd"), 0); });
  }

  var sCards = document.querySelectorAll(".stat-card");
  for (var s = 0; s < sCards.length; s++) {
    sCards[s].addEventListener("click", function () {
      for (var k = 0; k < sCards.length; k++) sCards[k].classList.remove("active");
      this.classList.add("active");
      statusFilter = this.getAttribute("data-filter");
      renderAll();
    });
  }

  document.getElementById("searchInput").addEventListener("input", renderAll);
  document.getElementById("catSelect").addEventListener("change", renderAll);

  var navs = document.querySelectorAll(".nav-btn");
  for (var n = 0; n < navs.length; n++) {
    navs[n].addEventListener("click", function () {
      for (var k = 0; k < navs.length; k++) navs[k].classList.remove("active");
      this.classList.add("active");
      var t = this.getAttribute("data-tab");
      document.getElementById("tabInv").style.display = t === "inv" ? "block" : "none";
      document.getElementById("tabShop").style.display = t === "shop" ? "block" : "none";
      document.getElementById("tabCook").style.display = t === "cook" ? "block" : "none";
    });
  }

  document.getElementById("openAddBtn").addEventListener("click", function () { window.openEdit(null); });
  document.getElementById("mCancelBtn").addEventListener("click", function () { document.getElementById("itemModal").style.display = "none"; });
  document.getElementById("mSaveBtn").addEventListener("click", function () {
    var nm = document.getElementById("mName").value.trim();
    if (!nm) return toast("Item ka naam likhein!");
    var idVal = document.getElementById("mId").value;
    var cat = document.getElementById("mCat").value;
    var qty = rnd(document.getElementById("mQty").value);
    var unit = document.getElementById("mUnit").value;
    var min = rnd(document.getElementById("mMin").value);
    pushUndo("Save " + nm);
    if (idVal) {
      var ex = items.find(function (x) { return Number(x.id) === Number(idVal); });
      if (ex) { ex.name = nm; ex.cat = cat; ex.qty = qty; ex.unit = unit; ex.min = min; lastFlashId = ex.id; }
    } else {
      var newId = items.reduce(function (mx, x) { return Math.max(mx, Number(x.id) || 0); }, 0) + 1;
      items.unshift({ id: newId, name: nm, cat: cat, qty: qty, unit: unit, min: min });
      lastFlashId = newId;
    }
    document.getElementById("itemModal").style.display = "none";
    saveItems(); renderAll(); toast("Saved: " + nm);
  });
  document.getElementById("mDelBtn").addEventListener("click", function () {
    var idVal = document.getElementById("mId").value;
    var idx = items.findIndex(function (x) { return Number(x.id) === Number(idVal); });
    if (idx !== -1) {
      pushUndo("Delete " + items[idx].name);
      items.splice(idx, 1);
      saveItems(); renderAll();
    }
    document.getElementById("itemModal").style.display = "none";
  });

  setDiag("Speaker Ready");
  renderAll();
})();