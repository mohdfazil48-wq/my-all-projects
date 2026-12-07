(function () {
  "use strict";

  var activeRec = null;
  var isListening = false;
  var liveTranscript = "";
  var silenceTimer = null;
  var undoStack = [];
  var cachedVoices = [];
  var lastHi = "";
  var lastEn = "";
  window._rtActiveUtt = null;

  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isIosNonSafari = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  function loadVoices() {
    if (!("speechSynthesis" in window)) return;
    try {
      var v = window.speechSynthesis.getVoices();
      if (v && v.length) cachedVoices = v;
    } catch (e) {}
  }
  loadVoices();
  if ("speechSynthesis" in window && "onvoiceschanged" in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&", "<": "<", ">": ">", '"': """, "'": "'" }[c];
    });
  }

  function roundQty(n) {
    return Math.round((Number(n) || 0) * 1000) / 1000;
  }

  function getLiveItems() {
    try {
      if (typeof items !== "undefined" && Array.isArray(items)) return items;
    } catch (e) {}
    try {
      var keys = Object.keys(localStorage);
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].indexOf("rt_items") === 0) {
          var parsed = JSON.parse(localStorage.getItem(keys[i]));
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e2) {}
    return [];
  }

  function itemStatus(it) {
    try {
      if (typeof getStatus === "function") return getStatus(it);
    } catch (e) {}
    var q = Number(it.qty) || 0;
    var m = Number(it.min) || 0;
    if (q <= 0) return "out";
    if (q < m) return "low";
    return "ok";
  }

  function cleanName(n) {
    return String(n || "").replace(/\s*\(.*?\)/g, "").trim();
  }

  function cleanUnit(u) {
    var map = { g: "gram", gm: "gram", kg: "kilo", pkt: "packet", pcs: "piece", l: "litre", ml: "ml" };
    return map[String(u || "").toLowerCase()] || u;
  }

  function syncInventoryUI(highlightName) {
    var list = getLiveItems();
    try {
      if (typeof STORAGE_KEY !== "undefined" && STORAGE_KEY) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
      var keys = Object.keys(localStorage);
      var wrote = false;
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].indexOf("rt_items") === 0) {
          localStorage.setItem(keys[i], JSON.stringify(list));
          wrote = true;
        }
      }
      if (!wrote) localStorage.setItem("rt_items_v27", JSON.stringify(list));
    } catch (e) {}

    var fns = ["save", "saveData", "saveItems", "render", "renderAll", "renderInventory", "renderInv", "renderShop", "updateStats"];
    for (var j = 0; j < fns.length; j++) {
      if (typeof window[fns[j]] === "function") {
        try { window[fns[j]](); } catch (err) {}
      }
    }

    var undoBtn = document.getElementById("rtUndoBtn");
    if (undoBtn) undoBtn.style.display = undoStack.length ? "inline-flex" : "none";

    var badge = document.getElementById("rtReadyBadge");
    if (badge) badge.textContent = "\uD83D\uDFE2 Ready (" + list.length + " items)";

    if (highlightName) {
      setTimeout(function () {
        var grid = document.getElementById("invGrid");
        if (!grid) return;
        var target = cleanName(highlightName).toLowerCase();
        var divs = grid.querySelectorAll("div");
        for (var k = 0; k < divs.length; k++) {
          var el = divs[k];
          if (el.children && el.children.length >= 2 && el.children.length <= 6) {
            var t = (el.textContent || "").toLowerCase();
            if (t.indexOf(target) !== -1 && (t.indexOf("stock") !== -1)) {
              el.style.transition = "box-shadow 0.3s ease";
              el.style.boxShadow = "0 0 0 3px #0f766e";
              setTimeout(function (card) { card.style.boxShadow = ""; }, 2200, el);
              break;
            }
          }
        }
      }, 80);
    }
  }

  function pickVoice() {
    if (!("speechSynthesis" in window)) return { voice: null, isHindi: false };
    var list = cachedVoices.length ? cachedVoices : (window.speechSynthesis.getVoices() || []);
    var hi = null;
    var enIn = null;
    var enAny = null;

    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var lang = String(v.lang || "");
      if (!hi && /^hi/i.test(lang) && /Lekha|Kiyara|Neel|Swara|Madhur|Google/i.test(v.name)) hi = v;
      if (!enIn && /^en[-_]IN/i.test(lang) && /Rishi|Veena|Neerja|Prabhat|Google/i.test(v.name)) enIn = v;
    }
    if (!hi) {
      for (var j = 0; j < list.length; j++) {
        if (/^hi/i.test(list[j].lang || "")) { hi = list[j]; break; }
      }
    }
    if (!enIn) {
      for (var k = 0; k < list.length; k++) {
        if (/^en[-_]IN/i.test(list[k].lang || "")) { enIn = list[k]; break; }
      }
    }
    if (!enAny) {
      for (var m = 0; m < list.length; m++) {
        if (/^en/i.test(list[m].lang || "")) { enAny = list[m]; break; }
      }
    }

    if (hi) return { voice: hi, isHindi: true };
    if (enIn) return { voice: enIn, isHindi: false };
    return { voice: enAny || list[0] || null, isHindi: false };
  }

  // Synchronous speech call — NO setTimeout so iOS Safari user-gesture stays 100% active!
  function speakOut(hiText, enText) {
    lastHi = hiText || enText || "";
    lastEn = enText || hiText || "";
    if (!("speechSynthesis" in window)) return;

    try {
      // Only cancel if currently speaking; unnecessary cancel() can mute utterance on WebKit
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      var picked = pickVoice();
      var textToSay = picked.isHindi ? lastHi : lastEn;
      var u = new SpeechSynthesisUtterance(textToSay);
      if (picked.voice) {
        u.voice = picked.voice;
        u.lang = picked.voice.lang;
      } else {
        u.lang = picked.isHindi ? "hi-IN" : "en-IN";
      }
      u.rate = 0.95;
      u.pitch = 1.0;
      u.volume = 1.0;

      window._rtActiveUtt = u;
      u.onend = function () { window._rtActiveUtt = null; };
      u.onerror = function () { window._rtActiveUtt = null; };
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function showReply(html, showButtons) {
    var box = document.getElementById("rtVoiceReply");
    if (!box) return;
    box.style.display = "block";
    box.innerHTML = html;

    if (showButtons !== false) {
      var bar = document.createElement("div");
      bar.style.cssText = "display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;";

      var replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.textContent = "\uD83D\uDD0A Jawab Sunein";
      replayBtn.style.cssText = "background:#0f766e;color:#fff;border:none;padding:7px 13px;border-radius:7px;font-size:12.5px;font-weight:700;cursor:pointer;touch-action:manipulation;";
      replayBtn.addEventListener("click", function () {
        if (lastHi || lastEn) speakOut(lastHi, lastEn);
      });
      bar.appendChild(replayBtn);

      if (undoStack.length) {
        var uBtn = document.createElement("button");
        uBtn.type = "button";
        uBtn.textContent = "\u21A9 Undo Change";
        uBtn.style.cssText = "background:#7c3aed;color:#fff;border:none;padding:7px 13px;border-radius:7px;font-size:12.5px;font-weight:700;cursor:pointer;touch-action:manipulation;";
        uBtn.addEventListener("click", undoLast);
        bar.appendChild(uBtn);
      }
      box.appendChild(bar);
    }
  }

  function pushUndo(label) {
    var list = getLiveItems();
    undoStack.push({ label: label, snapshot: JSON.parse(JSON.stringify(list)) });
    if (undoStack.length > 12) undoStack.shift();
  }

  function undoLast() {
    if (!undoStack.length) {
      showReply("\u2139\uFE0F Abhi undo karne ke liye koi badlav nahi hai.", false);
      speakOut("\u0905\u092D\u0940 \u0935\u093E\u092A\u0938 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0915\u094B\u0908 \u092C\u0926\u0932\u093E\u0935 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964", "Nothing to undo right now.");
      return;
    }
    var last = undoStack.pop();
    var list = getLiveItems();
    list.length = 0;
    for (var i = 0; i < last.snapshot.length; i++) list.push(last.snapshot[i]);
    syncInventoryUI();
    showReply("\u21A9\uFE0F <b>Undo Done:</b> " + esc(last.label) + " wapas pehle jaisa kar diya gaya.", true);
    speakOut("\u092A\u093F\u091B\u0932\u093E \u092C\u0926\u0932\u093E\u0935 \u0935\u093E\u092A\u0938 \u0915\u0930 \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964", "Previous change undone.");
  }

  // Devanagari -> Roman Hinglish converter (pure charCode, encoding-proof)
  var DEV_VOWELS = { 0x0905:"a", 0x0906:"a", 0x0907:"i", 0x0908:"i", 0x0909:"u", 0x090A:"u", 0x090B:"ri", 0x090F:"e", 0x0910:"ai", 0x0913:"o", 0x0914:"au" };
  var DEV_CONS = {
    0x0915:"k", 0x0916:"kh", 0x0917:"g", 0x0918:"gh", 0x0919:"n",
    0x091A:"ch", 0x091B:"chh", 0x091C:"j", 0x091D:"jh", 0x091E:"n",
    0x091F:"t", 0x0920:"th", 0x0921:"d", 0x0922:"dh", 0x0923:"n",
    0x0924:"t", 0x0925:"th", 0x0926:"d", 0x0927:"dh", 0x0928:"n", 0x0929:"n",
    0x092A:"p", 0x092B:"ph", 0x092C:"b", 0x092D:"bh", 0x092E:"m",
    0x092F:"y", 0x0930:"r", 0x0931:"r", 0x0932:"l", 0x0933:"l", 0x0935:"v",
    0x0936:"sh", 0x0937:"sh", 0x0938:"s", 0x0939:"h"
  };
  var DEV_MATRAS = { 0x093E:"a", 0x093F:"i", 0x0940:"i", 0x0941:"u", 0x0942:"u", 0x0943:"ri", 0x0945:"e", 0x0947:"e", 0x0948:"ai", 0x0949:"o", 0x094B:"o", 0x094C:"au", 0x094D:"" };

  function devToRoman(str) {
    var out = "";
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0x0966 && c <= 0x096F) { out += String(c - 0x0966); continue; }
      if (c === 0x0964 || c === 0x0965) { out += " "; continue; }
      if (c === 0x0901 || c === 0x0902) { out += "n"; continue; }
      if (c === 0x0903) { out += "h"; continue; }
      if (c === 0x093C) continue;
      if (DEV_VOWELS[c] !== undefined) { out += DEV_VOWELS[c]; continue; }
      if (DEV_MATRAS[c] !== undefined) { out += DEV_MATRAS[c]; continue; }
      if (DEV_CONS[c] !== undefined) {
        out += DEV_CONS[c];
        var nextIdx = i + 1;
        if (nextIdx < s.length && s.charCodeAt(nextIdx) === 0x093C) nextIdx++;
        var nextC = nextIdx < s.length ? s.charCodeAt(nextIdx) : 0;
        var hasMatra = DEV_MATRAS[nextC] !== undefined;
        var isEnd = !nextC || !(nextC >= 0x0900 && nextC <= 0x097F);
        var prevC = i > 0 ? s.charCodeAt(i - 1) : 0;
        var single = isEnd && !(prevC >= 0x0900 && prevC <= 0x097F);
        if (!hasMatra && (!isEnd || single)) out += "a";
        continue;
      }
      out += s.charAt(i);
    }
    return out;
  }

  function phoneticKey(w) {
    return String(w || "")
      .toLowerCase()
      .replace(/x/g, "ks")
      .replace(/ph/g, "f")
      .replace(/oo|uu/g, "u")
      .replace(/ee|ii/g, "i")
      .replace(/aa/g, "a")
      .replace(/w/g, "v")
      .replace(/z/g, "j")
      .replace(/([bcdfghjklmnpqrstvwxyz])\1+/g, "$1");
  }

  var SYNONYMS = [
    [/\b(suji|sooji|rava|rawa|semolina)\b/g, "sooji rava"],
    [/\b(dalia|daliya)\b/g, "daliya"],
    [/\b(aata|atta|gehu|gehun)\b/g, "atta wheat flour"],
    [/\b(chawal)\b/g, "rice"],
    [/\b(biryani|pulao|basmati)\b/g, "basmati rice biryani"],
    [/\b(cheeni|chini|shakkar|shakar)\b/g, "cheeni sugar"],
    [/\b(namak|salt)\b/g, "namak salt"],
    [/\b(sarson|sarso|kadwa)\b/g, "mustard oil"],
    [/\b(refined)\b/g, "refined oil"],
    [/\b(tel)\b/g, "oil"],
    [/\b(miks|mix)\s*(dal|daal)?\b/g, "mix daal"],
    [/\b(arhar|toor|tuvar)\b/g, "arhar toor"],
    [/\b(pisa\s*dhaniya|dhaniya\s*paudar|dhaniya\s*powder)\b/g, "dhaniya powder coriander"],
    [/\b(sabut\s*dhaniya|khada\s*dhaniya|mota\s*dhaniya)\b/g, "moota dhaniya"],
    [/\b(lahsun|lehsun|adrak)\b/g, "lahsun adrak garlic ginger"],
    [/\b(pyaz|pyaj|kanda)\b/g, "pyaz onion"],
    [/\b(alu|aloo)\b/g, "aloo potato"],
    [/\b(tamatar)\b/g, "tamatar tomato"],
    [/\b(shimla|capsicum)\b/g, "shimla mirch"],
    [/\b(hari\s*mirch|mirchi)\b/g, "hari mirch"],
    [/\b(haldi)\b/g, "haldi"],
    [/\b(chat\s*masala|chaat\s*masala)\b/g, "chaat masala"],
    [/\b(tandoori|tanduri)\b/g, "chicken tandoori masala"],
    [/\b(sos|sauce|ketchup)\b/g, "tomato sauce"],
    [/\b(chij|cheese)\b/g, "cheese slice"],
    [/\b(dudh|doodh)\b/g, "milk doodh"],
    [/\b(dahi)\b/g, "dahi curd"],
    [/\b(sarf|surf|detergent)\b/g, "surf detergent"],
    [/\b(shampu|shampoo)\b/g, "shampoo"],
    [/\b(anda|ande|eggs)\b/g, "egg anda"]
  ];

  function normalizeInput(raw) {
    var s = devToRoman(raw).toLowerCase();
    s = s.replace(/[?!,;]+/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/\b(ek\s+paav|ek\s+pav|paav\s+bhar|pav\s+bhar)\b/g, "250 g");
    s = s.replace(/\bdo\s+sau\b/g, "200")
         .replace(/\bdhai\s+sau\b/g, "250")
         .replace(/\bteen\s+sau\b/g, "300")
         .replace(/\bcha?ar\s+sau\b/g, "400")
         .replace(/\bpa?anch\s+sau\b/g, "500")
         .replace(/\bek\s+haza?ar\b/g, "1000");
    s = s.replace(/\b(aadha|adha|half)\b/g, "0.5")
         .replace(/\b(paav|pav|pao|quarter)\b/g, "0.25")
         .replace(/\b(sawa|sava)\b/g, "1.25")
         .replace(/\bdedh\b/g, "1.5")
         .replace(/\b(dhai|adhai)\b/g, "2.5");

    var uLook = "(?=\\s*(?:kg|kilo|kilogram|g|gm|gram|grams|pkt|pack|packet|packets|pouch|bottle|dabba|pcs|pc|piece|pieces|nag|l|lt|ltr|liter|litre|ml|dozen)\\b)";
    var nums = [
      ["ek|one", "1"], ["do|two", "2"], ["teen|three", "3"], ["cha?ar|four", "4"],
      ["pa?anch|five", "5"], ["chhah|cheh?|six", "6"], ["saat|seven", "7"],
      ["aath|eight", "8"], ["nau|nine", "9"], ["das|ten", "10"], ["pachas", "50"], ["sau", "100"]
    ];
    for (var i = 0; i < nums.length; i++) {
      s = s.replace(new RegExp("\\b(?:" + nums[i][0] + ")" + uLook, "g"), nums[i][1]);
    }
    return s;
  }

  function normalizeUnit(u) {
    if (!u) return null;
    var x = u.toLowerCase();
    if (/^(kg|kilo|kilogram|kilograms)$/.test(x)) return "kg";
    if (/^(g|gm|gms|gram|grams)$/.test(x)) return "g";
    if (/^(l|lt|ltr|liter|litre|litres)$/.test(x)) return "l";
    if (/^(ml|milliliter|millilitre)$/.test(x)) return "ml";
    if (/^(pkt|pack|packet|packets|pouch|dabba|bottle|shishi)$/.test(x)) return "pkt";
    if (/^(pcs|pc|piece|pieces|nag|dana)$/.test(x)) return "pcs";
    if (/^(dozen|darjan)$/.test(x)) return "dozen";
    return null;
  }

  function convertQty(amount, fromUnit, targetUnit) {
    if (!fromUnit || fromUnit === targetUnit) return amount;
    if (fromUnit === "dozen") return amount * 12;
    if (fromUnit === "kg" && targetUnit === "g") return amount * 1000;
    if (fromUnit === "g" && targetUnit === "kg") return amount / 1000;
    if (fromUnit === "l" && (targetUnit === "ml" || targetUnit === "g")) return amount * 1000;
    if (fromUnit === "ml" && targetUnit === "l") return amount / 1000;
    return amount;
  }

  function guessCategory(name, list) {
    var cats = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].cat && cats.indexOf(list[i].cat) === -1) cats.push(list[i].cat);
    }
    function findCat(rx, fb) {
      for (var j = 0; j < cats.length; j++) if (rx.test(cats[j])) return cats[j];
      return fb;
    }
    var n = name.toLowerCase();
    if (/dal|daal|rajma|chana|lobia|moong|urad|masoor|arhar|soya/.test(n)) return findCat(/dal|pulse/i, "Dal & Pulses");
    if (/masala|powder|haldi|mirch|jeera|dhaniya|hing|namak|salt|sauce|elaichi|pepper/.test(n)) return findCat(/spice|masala/i, "Spices & Masala");
    if (/aloo|pyaz|tamatar|gobhi|bhindi|palak|matar|nimbu|shimla|lahsun|adrak|sabzi/.test(n)) return findCat(/veg|fruit/i, "Vegetables & Fruits");
    if (/milk|doodh|dahi|paneer|cheese|butter|ghee|cream/.test(n)) return findCat(/dairy/i, "Dairy");
    if (/oil|tel|mustard|refined/.test(n)) return findCat(/oil/i, "Oil");
    if (/chicken|mutton|egg|anda|fish|meat/.test(n)) return findCat(/meat|egg/i, "Meat & Eggs");
    if (/soap|sabun|surf|detergent|shampoo|wash|vim|harpic|paste/.test(n)) return findCat(/house|clean|care/i, cats[cats.length - 1] || "Household");
    return findCat(/grain|atta/i, cats[0] || "Grains & Atta");
  }

  function titleCase(str) {
    return String(str || "").trim().split(/\s+/).map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(" ");
  }

  var STOP_WORDS = {
    hai:1, hain:1, tha:1, thi:1, kya:1, kitna:1, kitni:1, kitne:1, batao:1, bataiye:1, samaan:1, stock:1,
    mein:1, me:1, ka:1, ki:1, ke:1, ko:1, se:1, rakha:1, rakhi:1, hua:1, hui:1, bacha:1, bachi:1, aur:1, ya:1,
    nahi:1, add:1, aid:1, jod:1, jodo:1, badha:1, badhao:1, plus:1, kam:1, ghata:1, ghatao:1, nikal:1, nikalo:1,
    minus:1, remove:1, hata:1, hatao:1, "delete":1, mitao:1, use:1, kharch:1, khatam:1, khatm:1, out:1, of:1,
    zero:1, set:1, kar:1, karo:1, kardo:1, do:1, le:1, aaye:1, laye:1, naya:1, "new":1, item:1, list:1,
    available:1, check:1, is:1, there:1, how:1, much:1, left:1, please:1, bhai:1, zara:1
  };

  function findBestItems(queryText, list) {
    var expanded = queryText;
    for (var i = 0; i < SYNONYMS.length; i++) {
      expanded = expanded.replace(SYNONYMS[i][0], "$& " + SYNONYMS[i][1]);
    }
    var parts = expanded.replace(/[^a-z0-9\s]+/g, " ").split(/\s+/);
    var tokens = [];
    for (var j = 0; j < parts.length; j++) {
      var w = parts[j];
      if (w.length >= 2 && !/^\d+$/.test(w) && !STOP_WORDS[w]) tokens.push(w);
    }
    var pTokens = tokens.map(phoneticKey);
    var scored = [];

    for (var k = 0; k < list.length; k++) {
      var it = list[k];
      var rawName = String(it.name || "").toLowerCase();
      var words = rawName.split(/[^a-z0-9]+/).filter(Boolean);
      var pWords = words.map(phoneticKey);
      var score = 0;
      for (var idx = 0; idx < tokens.length; idx++) {
        var t = tokens[idx];
        var pt = pTokens[idx];
        if (words.indexOf(t) !== -1) score += 6;
        else if (pWords.indexOf(pt) !== -1) score += 5;
        else if (rawName.indexOf(t) !== -1 && t.length >= 3) score += 3;
        else {
          for (var pw = 0; pw < pWords.length; pw++) {
            if (pWords[pw].length >= 3 && pt.length >= 3 && (pWords[pw].indexOf(pt) === 0 || pt.indexOf(pWords[pw]) === 0)) {
              score += 2;
              break;
            }
          }
        }
      }
      if (score > 0) scored.push({ it: it, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored;
  }

  function speakLowStock() {
    var list = getLiveItems();
    var out = list.filter(function (i) { return itemStatus(i) === "out"; });
    var low = list.filter(function (i) { return itemStatus(i) === "low"; });

    if (!out.length && !low.length) {
      showReply("\u2705 <b>Sabhi samaan stock mein hai!</b> Kuch bhi kam ya khatam nahi hai.", true);
      speakOut("\u0938\u092D\u0940 \u0938\u093E\u092E\u093E\u0928 \u092A\u0942\u0930\u093E \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902 \u0939\u0948\u0964", "Sabhi samaan stock mein hai, nothing is low.");
      return;
    }

    var outNames = out.map(function (i) { return cleanName(i.name); }).join(", ");
    var lowHi = low.map(function (i) { return cleanName(i.name) + " \u0938\u093F\u0930\u094D\u092B " + i.qty + " " + cleanUnit(i.unit); }).join(", ");
    var lowEn = low.map(function (i) { return cleanName(i.name) + " only " + i.qty + " " + cleanUnit(i.unit); }).join(", ");

    var hiParts = [], enParts = [], uiParts = [];
    if (out.length) {
      hiParts.push("\u0916\u0924\u094D\u092E \u0939\u094B \u0917\u092F\u093E \u0938\u093E\u092E\u093E\u0928: " + outNames);
      enParts.push("Khatam ho gaya samaan: " + outNames);
      uiParts.push("\u274C <b>Khatam (" + out.length + "):</b> " + esc(outNames));
    }
    if (low.length) {
      hiParts.push("\u0915\u092E \u092C\u091A\u093E \u0939\u0941\u0906 \u0938\u093E\u092E\u093E\u0928: " + lowHi);
      enParts.push("Kam bacha samaan: " + lowEn);
      uiParts.push("\u26A0\uFE0F <b>Kam Stock (" + low.length + "):</b> " + esc(lowEn));
    }

    showReply(uiParts.join("<br>"), true);
    speakOut(hiParts.join(". "), enParts.join(". "));
  }

  function shareWhatsApp() {
    var list = getLiveItems();
    var out = list.filter(function (i) { return itemStatus(i) === "out"; });
    var low = list.filter(function (i) { return itemStatus(i) === "low"; });
    if (!out.length && !low.length) {
      showReply("\u2705 Koi samaan kam nahi hai \u2014 Shopping list khali hai!", false);
      return;
    }
    var lines = ["*RasoiTrack Shopping List*"];
    if (out.length) {
      lines.push("\n*Khatam (Out of Stock):*");
      out.forEach(function (i) { lines.push("- " + cleanName(i.name) + " (Need min " + i.min + " " + i.unit + ")"); });
    }
    if (low.length) {
      lines.push("\n*Kam Bacha Hai (Low Stock):*");
      low.forEach(function (i) { lines.push("- " + cleanName(i.name) + " (Bacha: " + i.qty + " " + i.unit + ")"); });
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  }

  function executeClause(clauseNorm, rawClause) {
    var list = getLiveItems();

    if (/\b(undo|wapas|vapas|revert)\b/.test(clauseNorm)) {
      undoLast();
      return null;
    }
    if (/\bwhatsapp\b/.test(clauseNorm)) {
      shareWhatsApp();
      return null;
    }
    if (/(\bkam\s+samaan|\bsamaan\s+kam|\blow\s+stock|\bkya\s+kya\s+kam|\bkya\s+khatam|\bshopping\s+list|\bkya\s+mangwana|\bkya\s+lana)/.test(clauseNorm)) {
      speakLowStock();
      return null;
    }
    if (/(\bstock\s+report|\bfull\s+report|\bkul\s+kitna|\btotal\s+item|\binventory\s+status)/.test(clauseNorm)) {
      var outC = list.filter(function (i) { return itemStatus(i) === "out"; }).length;
      var lowC = list.filter(function (i) { return itemStatus(i) === "low"; }).length;
      var okC = list.length - outC - lowC;
      return {
        ui: "\uD83D\uDCCA <b>Stock Report:</b> Total <b>" + list.length + "</b> items — \u2705 In Stock: <b>" + okC + "</b> | \u26A0\uFE0F Low: <b>" + lowC + "</b> | \u274C Out: <b>" + outC + "</b>",
        hi: "\u0915\u0941\u0932 " + list.length + " \u0906\u0907\u091F\u092E \u0939\u0948\u0902\u0964 " + okC + " \u0938\u094D\u091F\u0949\u0915 \u092E\u0947\u0902, " + lowC + " \u0915\u092E, \u0914\u0930 " + outC + " \u0916\u0924\u094D\u092E \u0939\u0948\u0902\u0964",
        en: "Total " + list.length + " items. " + okC + " in stock, " + lowC + " low stock, and " + outC + " out of stock."
      };
    }

    var qtyMatch = clauseNorm.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilogram|kilograms|g|gm|gms|gram|grams|pkt|pack|packet|packets|pouch|dabba|bottle|shishi|pcs|pc|piece|pieces|nag|dana|l|lt|ltr|liter|litre|litres|ml|dozen|darjan)?\b/);
    var hasNum = Boolean(qtyMatch);
    var rawAmt = hasNum ? parseFloat(qtyMatch[1]) : null;
    var spUnit = hasNum ? normalizeUnit(qtyMatch[2]) : null;

    var isDelete = /\b(delete|list\s+se\s+hata|mitao)\b/.test(clauseNorm) && !hasNum;
    var isZero = /\b(khatam|khatm|out\s+of\s+stock|zero)\b/.test(clauseNorm) && !/\b(kya|kaun|kitna|kitni)\b/.test(clauseNorm);
    var isAdd = /\b(add|aid|jod|jodo|badha|badhao|plus|le\s+aaye|laye|kharida)\b/.test(clauseNorm);
    var isSub = /\b(kam\s+kar|kam\s+karo|kam\s+kardo|ghata|ghatao|nikal|nikalo|minus|use\s+ho|use\s+kar|kharch|remove|hata\s+do|hatao)\b/.test(clauseNorm) && !isDelete;
    var isSet = !isAdd && !isSub && !isZero && hasNum && /\b(set|kar\s*do|kardo|karo|rakho|rakha|rakhi|bacha|bachi|hai)\b/.test(clauseNorm) && !/\b(kya|kitna|kitni|kitne)\b/.test(clauseNorm);

    var isMutation = isDelete || isZero || isAdd || isSub || isSet;
    var cleanClause = hasNum ? clauseNorm.replace(qtyMatch[0], " ") : clauseNorm;
    var scored = findBestItems(cleanClause, list);

    if (!isMutation) {
      if (!scored.length) {
        return {
          ui: "\u2753 <b>\"" + esc(rawClause) + "\"</b> aapki list mein nahi mila.",
          hi: rawClause + " \u0932\u093F\u0938\u094D\u091F \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964",
          en: rawClause + " list mein nahi mila."
        };
      }
      var top = scored[0].score;
      var matches = scored.filter(function (x) { return x.score >= top - 1; }).slice(0, 2);
      var uiA = [], hiA = [], enA = [];
      for (var m = 0; m < matches.length; m++) {
        var it = matches[m].it;
        var nm = cleanName(it.name), un = cleanUnit(it.unit), st = itemStatus(it);
        if (Number(it.qty) <= 0 || st === "out") {
          uiA.push("\u274C <b>" + esc(nm) + ":</b> Out of Stock (0 " + it.unit + ")");
          hiA.push(nm + " \u0916\u0924\u094D\u092E \u0939\u094B \u0917\u092F\u093E \u0939\u0948\u0964");
          enA.push(nm + " khatam ho gaya hai, out of stock.");
        } else if (st === "low") {
          uiA.push("\u26A0\uFE0F <b>" + esc(nm) + ":</b> Low Stock (" + it.qty + " " + it.unit + ")");
          hiA.push(nm + " \u0915\u092E \u0939\u0948, \u0938\u093F\u0930\u094D\u092B " + it.qty + " " + un + " \u092C\u091A\u093E \u0939\u0948\u0964");
          enA.push(nm + " kam hai, sirf " + it.qty + " " + un + " bacha hai.");
        } else {
          uiA.push("\u2705 <b>" + esc(nm) + ":</b> In Stock (" + it.qty + " " + it.unit + ")");
          hiA.push("\u0939\u093E\u0901, " + nm + " " + it.qty + " " + un + " \u0930\u0916\u093E \u0939\u0948\u0964");
          enA.push("Haan, " + nm + " " + it.qty + " " + un + " available hai.");
        }
      }
      return { ui: uiA.join("<br>"), hi: hiA.join(" "), en: enA.join(" ") };
    }

    // Auto-create brand new item if ADD/SET and not in list
    if (!scored.length || scored[0].score < 3) {
      if (isAdd || isSet) {
        var junk = /\b(add|aid|jod|jodo|badha|badhao|plus|set|kar|karo|kardo|do|naya|new|item|samaan|mein|list|ko|ka|ki|le|aaye|laye|hai|rakho)\b/g;
        var newName = titleCase(cleanClause.replace(junk, " ").replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " "));
        if (!newName || newName.length < 2) {
          return {
            ui: "\u26A0\uFE0F Item ka naam saaf bolein (e.g. <i>\"Poha 500 gram add karo\"</i>).",
            hi: "\u0915\u0943\u092A\u092F\u093E \u0906\u0907\u091F\u092E \u0915\u093E \u0928\u093E\u092E \u092C\u0924\u093E\u090F\u0902\u0964",
            en: "Please say the item name clearly."
          };
        }
        var nUnit = spUnit === "dozen" ? "pcs" : (spUnit || "pkt");
        var nQty = roundQty(spUnit === "dozen" ? (rawAmt || 1) * 12 : (rawAmt || 1));
        var nCat = guessCategory(newName, list);
        var maxId = 0;
        for (var c = 0; c < list.length; c++) if ((Number(list[c].id) || 0) > maxId) maxId = Number(list[c].id);
        var nMin = (nUnit === "kg" || nUnit === "l") ? 0.5 : ((nUnit === "g" || nUnit === "ml") ? (nQty >= 500 ? 200 : 100) : 1);

        pushUndo("New item " + newName);
        list.unshift({ id: maxId + 1, name: newName, cat: nCat, qty: nQty, unit: nUnit, min: nMin });
        syncInventoryUI(newName);
        return {
          ui: "\uD83C\uDD95 <b>Naya Item Added:</b> <b>" + esc(newName) + "</b> (" + nQty + " " + nUnit + ") → <i>" + esc(nCat) + "</i>",
          hi: "\u0928\u092F\u093E \u0906\u0907\u091F\u092E " + newName + " " + nQty + " " + cleanUnit(nUnit) + " \u091C\u094B\u0921\u093C \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964",
          en: "Added new item " + newName + ", " + nQty + " " + cleanUnit(nUnit) + "."
        };
      }
      return {
        ui: "\u2753 <b>\"" + esc(rawClause) + "\"</b> list mein nahi mila.",
        hi: "\u092F\u0939 \u0906\u0907\u091F\u092E \u0932\u093F\u0938\u094D\u091F \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964",
        en: "Item not found in your inventory."
      };
    }

    var target = scored[0].it;
    var tName = cleanName(target.name);
    var oldQty = Number(target.qty) || 0;

    if (isDelete) {
      pushUndo("Delete " + tName);
      var pos = list.indexOf(target);
      if (pos !== -1) list.splice(pos, 1);
      syncInventoryUI();
      return {
        ui: "\uD83D\uDDD1\uFE0F <b>" + esc(tName) + "</b> ko list se hata diya gaya.",
        hi: tName + " \u0932\u093F\u0938\u094D\u091F \u0938\u0947 \u0939\u091F\u093E \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964",
        en: "Removed " + tName + " from list."
      };
    }

    if (isZero) {
      pushUndo(tName + " (" + oldQty + " -> 0 " + target.unit + ")");
      target.qty = 0;
      syncInventoryUI(tName);
      return {
        ui: "\u274C <b>" + esc(tName) + ":</b> " + oldQty + " " + target.unit + " → <b>0 " + target.unit + " (Out of Stock)</b>",
        hi: tName + " \u0916\u0924\u094D\u092E \u092E\u093E\u0930\u094D\u0915 \u0915\u0930 \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964",
        en: "Marked " + tName + " out of stock."
      };
    }

    var step = (target.unit === "g" || target.unit === "ml") ? 100 : 1;
    var delta = hasNum ? convertQty(rawAmt, spUnit, target.unit) : step;
    var newQty = oldQty;
    if (isAdd) newQty = roundQty(oldQty + delta);
    else if (isSub) newQty = roundQty(Math.max(0, oldQty - delta));
    else if (isSet) newQty = roundQty(Math.max(0, delta));

    pushUndo(tName + " (" + oldQty + " -> " + newQty + " " + target.unit + ")");
    target.qty = newQty;
    syncInventoryUI(tName);

    var uWord = cleanUnit(target.unit);
    var stNow = itemStatus(target);
    var stBadge = stNow === "out" ? "\u274C Out of Stock" : (stNow === "low" ? "\u26A0\uFE0F Low Stock" : "\u2705 In Stock");

    if (isAdd) {
      return {
        ui: "\u2795 <b>" + esc(tName) + ":</b> " + oldQty + " " + target.unit + " → <b>" + newQty + " " + target.unit + "</b> (" + stBadge + ")",
        hi: tName + " \u092C\u0922\u093C\u093E \u0926\u093F\u092F\u093E, \u0905\u092C " + newQty + " " + uWord + " \u0939\u0948\u0964",
        en: "Added " + tName + ", now " + newQty + " " + uWord + " in stock."
      };
    }
    if (isSub) {
      return {
        ui: "\u2796 <b>" + esc(tName) + ":</b> " + oldQty + " " + target.unit + " → <b>" + newQty + " " + target.unit + "</b> (" + stBadge + ")",
        hi: tName + " \u0915\u092E \u0915\u0930 \u0926\u093F\u092F\u093E, \u0905\u092C " + newQty + " " + uWord + " \u092C\u091A\u093E \u0939\u0948\u0964",
        en: "Reduced " + tName + ", now " + newQty + " " + uWord + " left."
      };
    }
    return {
      ui: "\u2705 <b>" + esc(tName) + ":</b> Set to <b>" + newQty + " " + target.unit + "</b> (" + stBadge + ")",
      hi: tName + " \u0905\u092C " + newQty + " " + uWord + " \u0915\u0930 \u0926\u093F\u092F\u093E \u0917\u092F\u093E \u0939\u0948\u0964",
      en: "Set " + tName + " to " + newQty + " " + uWord + "."
    };
  }

  function processCommand(rawText, hideHeader, delaySpeakMs) {
    var raw = String(rawText || "").trim();
    if (!raw) return;

    var normFull = normalizeInput(raw);
    var actRx = /\b(\d+|add|aid|jod|jodo|badha|kam|ghata|nikal|khatam|khatm|delete|hata|set|kar\s*do|kardo)\b/;
    var splitParts = normFull.split(/\b(?:aur|and|phir|then)\b/);
    var clauses = [normFull];

    if (splitParts.length > 1) {
      var allAct = true;
      for (var i = 0; i < splitParts.length; i++) {
        if (!actRx.test(splitParts[i])) { allAct = false; break; }
      }
      if (allAct) clauses = splitParts.map(function (p) { return p.trim(); }).filter(Boolean);
    }

    var uiList = [], hiList = [], enList = [];
    for (var j = 0; j < clauses.length; j++) {
      var res = executeClause(clauses[j], raw);
      if (res) {
        uiList.push(res.ui);
        hiList.push(res.hi);
        enList.push(res.en);
      }
    }

    if (uiList.length) {
      var hdr = hideHeader ? "" : "<div style='font-size:12px;color:#64748b;margin-bottom:4px;'>\uD83C\uDF99\uFE0F Command: \"<i>" + esc(raw) + "</i>\"</div>";
      var hiJoined = hiList.join(" ");
      var enJoined = enList.join(" ");
      lastHi = hiJoined;
      lastEn = enJoined;
      showReply(hdr + uiList.join("<br>"), true);

      if (delaySpeakMs && delaySpeakMs > 0) {
        setTimeout(function () { speakOut(hiJoined, enJoined); }, delaySpeakMs);
      } else {
        speakOut(hiJoined, enJoined);
      }
    }
  }

  function stopAll() {
    clearTimeout(silenceTimer);
    liveTranscript = "";
    isListening = false;
    if (activeRec) {
      try { activeRec.abort(); } catch (e) {}
      activeRec = null;
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e2) {}
    }
    var btn = document.getElementById("rtMicBtn");
    if (btn) {
      btn.textContent = "\uD83C\uDFA4 Voice Command";
      btn.style.background = "#0f766e";
    }
  }

  function toggleMic() {
    var btn = document.getElementById("rtMicBtn");
    var inp = document.getElementById("rtCmdInput");
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (isListening && activeRec) {
      clearTimeout(silenceTimer);
      try { activeRec.stop(); } catch (e) {}
      return;
    }

    if (!SR || isIosNonSafari) {
      showReply("\u2139\uFE0F Is browser mein direct live mic nahi hai — niche box mein iPhone keyboard ka \uD83C\uDF99\uFE0F mic daba kar bolein aur <b>Run</b> dabayein (ya <b>Safari</b> mein kholein).", false);
      if (inp) inp.focus();
      return;
    }

    if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }

    var rec = new SR();
    activeRec = rec;
    var hiChk = document.getElementById("rtLangHi");
    rec.lang = (hiChk && hiChk.checked) ? "hi-IN" : (isIOS ? "en-IN" : "hi-IN");
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    liveTranscript = "";

    // Immediate visual feedback on button tap
    if (btn) {
      btn.textContent = "\uD83D\uDED1 Bol Liya (Tap)";
      btn.style.background = "#dc2626";
    }
    showReply("\uD83C\uDF99\uFE0F <b>Ab bolein...</b> (Jaise: <i>\"Sooji 500 gram add karo\"</i>, <i>\"Atta 1 kilo kam karo\"</i>, <i>\"Mix daal kitni hai?\"</i>)", false);

    rec.onstart = function () {
      isListening = true;
    };

    rec.onresult = function (event) {
      var txt = "";
      for (var i = 0; i < event.results.length; i++) {
        txt += event.results[i][0].transcript + " ";
      }
      liveTranscript = txt.trim();
      if (liveTranscript) {
        showReply("\uD83C\uDF99\uFE0F Sun raha hoon: <b>" + esc(liveTranscript) + "</b>", false);
        clearTimeout(silenceTimer);
        silenceTimer = setTimeout(function () {
          if (isListening && activeRec) {
            try { activeRec.stop(); } catch (e) {}
          }
        }, 1200);
      }
    };

    rec.onerror = function (event) {
      clearTimeout(silenceTimer);
      isListening = false;
      activeRec = null;
      if (btn) {
        btn.textContent = "\uD83C\uDFA4 Voice Command";
        btn.style.background = "#0f766e";
      }
      if (event.error === "network") {
        showReply("\u26A0\uFE0F Is browser (Brave/Chromium) mein Google Live Mic blocked hai. Niche box mein type karein (Windows par <b>Win + H</b> dabayein) aur <b>Run</b> dabayein, ya <b>Chrome / Edge / Safari</b> use karein!", false);
        if (inp) inp.focus();
        return;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        showReply("\u26A0\uFE0F <b>Mic Permission Allow Karein:</b> Safari address bar ke <b>[AA]</b> → <b>Website Settings</b> → <b>Microphone: Allow</b> set karein.", false);
        return;
      }
      showReply("\u2139\uFE0F Koi aawaz nahi sunayi di (" + esc(event.error) + "). Dubara <b>Voice Command</b> dabayein ya niche box mein likhein.", false);
    };

    rec.onend = function () {
      clearTimeout(silenceTimer);
      isListening = false;
      activeRec = null;
      if (btn) {
        btn.textContent = "\uD83C\uDFA4 Voice Command";
        btn.style.background = "#0f766e";
      }
      if (liveTranscript) {
        var captured = liveTranscript;
        liveTranscript = "";
        processCommand(captured, false, isIOS ? 250 : 0);
      }
    };

    try {
      rec.start();
    } catch (err) {
      isListening = false;
      activeRec = null;
      if (btn) {
        btn.textContent = "\uD83C\uDFA4 Voice Command";
        btn.style.background = "#0f766e";
      }
      showReply("\u26A0\uFE0F Mic start nahi ho paya: " + esc(err.message || err) + ". Niche box mein likh kar <b>Run</b> dabayein.", false);
    }
  }

  function buildCopilotUI() {
    var old = document.getElementById("voiceBanner");
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var count = getLiveItems().length;
    var wrap = document.createElement("div");
    wrap.id = "voiceBanner";
    wrap.style.cssText = "position:relative;z-index:20;display:flex;flex-direction:column;gap:10px;background:linear-gradient(135deg,#ffffff 0%,#f0fdfa 100%);border:2px solid #0f766e;padding:14px;border-radius:14px;margin:12px 0 18px;box-shadow:0 4px 14px rgba(15,118,110,0.10);";

    wrap.innerHTML =
      "<div style='display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;'>" +
        "<div style='display:flex;align-items:center;gap:8px;flex-wrap:wrap;'>" +
          "<span style='font-size:15px;font-weight:800;color:#0f172a;'>\u2728 Rasoi AI Copilot</span>" +
          "<span id='rtReadyBadge' style='background:#dcfce7;color:#166534;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;'>\uD83D\uDFE2 Ready (" + count + " items)</span>" +
        "</div>" +
        "<div style='display:flex;gap:6px;flex-wrap:wrap;align-items:center;'>" +
          "<button type='button' id='rtMicBtn' style='background:#0f766e;color:#fff;border:none;padding:9px 14px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\uD83C\uDFA4 Voice Command</button>" +
          "<button type='button' id='rtLowBtn' style='background:#ea580c;color:#fff;border:none;padding:9px 13px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\u25B6 Kam Samaan</button>" +
          "<button type='button' id='rtRepBtn' style='background:#0284c7;color:#fff;border:none;padding:9px 12px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\uD83D\uDCCA Report</button>" +
          "<button type='button' id='rtWaBtn' style='background:#16a34a;color:#fff;border:none;padding:9px 12px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\uD83D\uDCF2 WhatsApp</button>" +
          "<button type='button' id='rtUndoBtn' style='display:none;background:#7c3aed;color:#fff;border:none;padding:9px 12px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\u21A9 Undo</button>" +
          "<button type='button' id='rtStopBtn' style='background:#64748b;color:#fff;border:none;padding:9px 11px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\u23F9</button>" +
        "</div>" +
      "</div>" +
      "<div style='display:flex;gap:6px;align-items:center;'>" +
        "<input id='rtCmdInput' type='search' enterkeyhint='send' placeholder=\"Bolein ya likhein: 'Sooji 500g add karo', 'Atta 1kg kam karo', 'Mix daal kitni hai?'\" style='flex:1;padding:10px 12px;border:1.5px solid #99f6e4;background:#fff;border-radius:9px;font-size:16px;color:#0f172a;outline:none;' />" +
        "<button type='button' id='rtRunBtn' style='background:#0f766e;color:#fff;border:none;padding:10px 15px;border-radius:9px;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap;touch-action:manipulation;'>\u26A1 Run</button>" +
      "</div>" +
      "<div style='display:flex;gap:6px;flex-wrap:wrap;align-items:center;'>" +
        "<button type='button' data-ex='Sooji 500 gram add karo' style='background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;touch-action:manipulation;'>\u2795 Sooji 500g add</button>" +
        "<button type='button' data-ex='Atta 1 kilo kam karo' style='background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;touch-action:manipulation;'>\u2796 Atta 1kg kam</button>" +
        "<button type='button' data-ex='Hari mirch khatam kar do' style='background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;touch-action:manipulation;'>\u274C Mirch khatam</button>" +
        "<button type='button' id='rtGuideBtn' style='background:#fef3c7;color:#92400e;border:1px solid #fde68a;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;touch-action:manipulation;'>\uD83D\uDCA1 Voice Guide</button>" +
        "<label style='margin-left:auto;display:flex;align-items:center;gap:4px;font-size:12px;font-weight:600;color:#475569;cursor:pointer;'>" +
          "<input type='checkbox' id='rtLangHi' style='accent-color:#0f766e;' /> Hindi Mic" +
        "</label>" +
      "</div>" +
      "<div id='rtHelpBox' style='display:none;background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:10px 12px;font-size:12.5px;color:#78350f;line-height:1.55;'>" +
        "<b>\uD83C\uDF99\uFE0F Voice Commands Guide:</b><br>" +
        "• <b>Samaan Add / Naya Item:</b> <i>\"Sooji 500 gram add karo\"</i>, <i>\"Poha 2 packet add karo\"</i><br>" +
        "• <b>Samaan Kam / Minus:</b> <i>\"Atta aadha kilo kam karo\"</i>, <i>\"Maggi 1 packet nikal do\"</i><br>" +
        "• <b>Set / Khatam / Delete:</b> <i>\"Mix daal 3 kilo kar do\"</i>, <i>\"Hari mirch khatam kar do\"</i>, <i>\"Pasta delete karo\"</i><br>" +
        "• <b>Poochhein:</b> <i>\"Dhaniya powder kitna hai?\"</i>, <i>\"Kam samaan batao\"</i>" +
      "</div>" +
      "<div id='rtVoiceReply' style='display:none;background:#ffffff;border:1.5px solid #5eead4;color:#0f172a;padding:11px 13px;border-radius:10px;font-size:14px;font-weight:600;line-height:1.5;'></div>";

    var grid = document.getElementById("invGrid");
    if (grid && grid.parentNode) {
      grid.parentNode.insertBefore(wrap, grid);
    } else {
      document.body.insertBefore(wrap, document.body.firstChild);
    }

    // Bind direct click listeners (100% immune to inline HTML issues)
    document.getElementById("rtMicBtn").addEventListener("click", toggleMic);
    document.getElementById("rtLowBtn").addEventListener("click", speakLowStock);
    document.getElementById("rtRepBtn").addEventListener("click", function () {
      processCommand("stock report batao", true, 0);
    });
    document.getElementById("rtWaBtn").addEventListener("click", shareWhatsApp);
    document.getElementById("rtUndoBtn").addEventListener("click", undoLast);
    document.getElementById("rtStopBtn").addEventListener("click", stopAll);

    var cmdInput = document.getElementById("rtCmdInput");
    function runTyped() {
      if (!cmdInput || !cmdInput.value.trim()) return;
      var q = cmdInput.value.trim();
      cmdInput.value = "";
      cmdInput.blur();
      processCommand(q, false, 0);
    }
    document.getElementById("rtRunBtn").addEventListener("click", runTyped);
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); runTyped(); }
    });

    document.getElementById("rtGuideBtn").addEventListener("click", function () {
      var hb = document.getElementById("rtHelpBox");
      if (hb) hb.style.display = hb.style.display === "none" ? "block" : "none";
    });

    var chips = wrap.querySelectorAll("[data-ex]");
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener("click", function () {
        var ex = this.getAttribute("data-ex");
        processCommand(ex, false, 0);
      });
    }
  }

  // Export globals for compatibility
  window.rtToggleMic = toggleMic;
  window.rtSpeakLowStock = speakLowStock;
  window.rtShareWhatsApp = shareWhatsApp;
  window.rtUndoLast = undoLast;
  window.rtStopAll = stopAll;
  window.speakLowStock = speakLowStock;
  window.startVoiceQuery = toggleMic;
  window.stopVoice = stopAll;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildCopilotUI);
  } else {
    buildCopilotUI();
  }
})();