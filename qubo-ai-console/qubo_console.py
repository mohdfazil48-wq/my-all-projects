import base64
import json
import os
import threading
import time
from urllib.parse import quote

import cv2
import numpy as np
import requests
from flask import Flask, Response, jsonify, render_template_string, request
from ultralytics import YOLO

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_FILE = os.path.join(BASE_DIR, "qubo_config.json")
LOGS_FILE = os.path.join(BASE_DIR, "qubo_access_logs.json")

DEFAULT_CONFIG = {
    "camera_source": "0",  # "0" = PC Webcam for instant test, or "rtsp://user:pass@192.168.1.45:554/ch0_0.h264"
    "bark_key": "YOUR_BARK_DEVICE_KEY",
    "admin_pin": "7860",
    "confidence": 0.45,
    "cooldown_sec": 15,
    "notify_admin_on_visit": True,
}


def load_json(path, fallback):
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return fallback


def save_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


config = {**DEFAULT_CONFIG, **load_json(CONFIG_FILE, {})}
save_json(CONFIG_FILE, config)
access_logs = load_json(LOGS_FILE, [])

app = Flask(__name__)
model = YOLO("yolov8n.pt")
lock = threading.Lock()

state = {
    "armed": True,
    "person_detected": False,
    "person_count": 0,
    "last_seen": "No activity yet",
    "alert_seq": 0,
    "snapshot_b64": "",
    "latest_jpeg": None,
    "cam_version": 1,
    "cam_status": "Starting...",
}

notified_sessions = set()
ip_geo_cache = {}


def send_bark_push(title, body, critical=True):
    bkey = (config.get("bark_key") or "").strip()
    if not bkey:
        return False
    try:
        url = f"https://api.day.app/{quote(bkey)}/{quote(title)}/{quote(body)}"
        params = {"group": "QuboCCTV"}
        if critical:
            params.update({"level": "critical", "volume": "10", "sound": "alarm", "call": "1"})
        else:
            params.update({"level": "active", "sound": "bell"})
        r = requests.get(url, params=params, timeout=5)
        return r.status_code == 200
    except Exception:
        return False


def make_status_frame(msg):
    img = np.zeros((360, 640, 3), dtype=np.uint8)
    img[:] = (22, 16, 12)
    cv2.putText(img, "QUBO AI SECURITY CONSOLE", (135, 150), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (56, 189, 248), 2)
    cv2.putText(img, msg[:58], (65, 198), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (226, 232, 240), 1)
    ok, buf = cv2.imencode(".jpg", img)
    return buf.tobytes() if ok else None


def parse_camera_source(raw_src):
    s = str(raw_src).strip()
    return int(s) if s.isdigit() else s


def camera_ai_worker():
    last_push_ts = 0
    while True:
        with lock:
            cur_ver = state["cam_version"]
            src = parse_camera_source(config.get("camera_source", "0"))
            state["cam_status"] = f"Connecting to {src}..."
            state["latest_jpeg"] = make_status_frame(f"Connecting to camera ({src})...")

        cap = cv2.VideoCapture(src)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not cap.isOpened():
            with lock:
                state["cam_status"] = "Camera offline / Check RTSP URL in Admin"
                state["latest_jpeg"] = make_status_frame("Camera offline! Tap Admin -> Check RTSP URL")
            time.sleep(3)
            continue

        with lock:
            state["cam_status"] = "Live Streaming"

        while True:
            with lock:
                if state["cam_version"] != cur_ver:
                    break
                conf_val = float(config.get("confidence", 0.45))
                cooldown = int(config.get("cooldown_sec", 15))

            ok, frame = cap.read()
            if not ok:
                break

            frame = cv2.resize(frame, (640, 360))
            results = model.predict(frame, classes=[0], conf=conf_val, verbose=False)
            boxes = results[0].boxes
            p_count = len(boxes)

            for box in boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                cv2.putText(
                    frame,
                    f"HUMAN {int(conf * 100)}%",
                    (x1, max(22, y1 - 8)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.58,
                    (0, 0, 255),
                    2,
                )

            now_str = time.strftime("%d %b %Y, %I:%M:%S %p")
            bar_color = (0, 0, 255) if p_count > 0 else (34, 197, 94)
            cv2.putText(
                frame,
                f"QUBO AI | {now_str} | Humans: {p_count}",
                (10, 24),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.52,
                bar_color,
                2,
            )

            ok_jpg, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 76])
            if not ok_jpg:
                continue
            jpg_bytes = buffer.tobytes()

            fire_bark = False
            with lock:
                state["latest_jpeg"] = jpg_bytes
                state["person_detected"] = p_count > 0
                state["person_count"] = p_count

                if p_count > 0:
                    state["last_seen"] = now_str
                    state["snapshot_b64"] = "data:image/jpeg;base64," + base64.b64encode(jpg_bytes).decode("ascii")
                    if state["armed"] and (time.time() - last_push_ts) >= cooldown:
                        last_push_ts = time.time()
                        state["alert_seq"] += 1
                        fire_bark = True

            if fire_bark:
                threading.Thread(
                    target=send_bark_push,
                    args=("ðŸš¨ Qubo Human Alert!", f"CCTV mein {p_count} insan detect hua hai! ({now_str})", True),
                    daemon=True,
                ).start()

            time.sleep(0.04)

        cap.release()
        time.sleep(1)


def get_client_ip():
    cf_ip = request.headers.get("CF-Connecting-IP")
    if cf_ip:
        return cf_ip.strip()
    xff = request.headers.get("X-Forwarded-For")
    if xff:
        return xff.split(",")[0].strip()
    return request.remote_addr or "Unknown"


def detect_device(ua_str):
    ua = ua_str or ""
    if "iPhone" in ua:
        dev = "iPhone (iOS)"
    elif "iPad" in ua:
        dev = "iPad (iOS)"
    elif "Android" in ua:
        dev = "Android Mobile"
    elif "Windows" in ua:
        dev = "Windows PC"
    elif "Macintosh" in ua:
        dev = "Mac"
    else:
        dev = "Other Device"

    if "Edg/" in ua:
        br = "Edge"
    elif "Chrome/" in ua:
        br = "Chrome"
    elif "Safari/" in ua:
        br = "Safari"
    else:
        br = "Browser"
    return f"{dev} â€¢ {br}"


def lookup_ip_geo(ip):
    if ip in ip_geo_cache:
        return ip_geo_cache[ip]
    if ip.startswith(("127.", "192.168.", "10.", "172.")) or ip == "::1":
        info = {"city": "Home Wi-Fi / Local LAN", "isp": "Local Router", "ip_lat": "", "ip_lng": ""}
        ip_geo_cache[ip] = info
        return info
    try:
        r = requests.get(
            f"http://ip-api.com/json/{ip}?fields=status,country,regionName,city,isp,lat,lon",
            timeout=3.5,
        ).json()
        if r.get("status") == "success":
            city_str = ", ".join(filter(None, [r.get("city"), r.get("regionName"), r.get("country")]))
            info = {
                "city": city_str or "Unknown City",
                "isp": r.get("isp") or "",
                "ip_lat": str(r.get("lat") or ""),
                "ip_lng": str(r.get("lon") or ""),
            }
            ip_geo_cache[ip] = info
            return info
    except Exception:
        pass
    return {"city": "Unknown Location", "isp": "", "ip_lat": "", "ip_lng": ""}


HTML_UI = r"""
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Qubo AI Siren & Admin Console</title>
  <style>
    body { margin:0; background:#090d16; color:#f8fafc; font-family:system-ui,-apple-system,sans-serif; padding:14px; }
    .wrap { max-width:540px; margin:0 auto; }
    .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; }
    .title { font-size:18px; font-weight:800; }
    .top-right { display:flex; align-items:center; gap:6px; }
    .badge { padding:5px 10px; border-radius:999px; font-size:11.5px; font-weight:800; background:#1e293b; }
    .badge.danger { background:#dc2626; animation:pulse 0.6s infinite alternate; }
    @keyframes pulse { from { opacity:1; } to { opacity:0.4; } }
    button { border:none; border-radius:12px; padding:12px 10px; font-size:13.5px; font-weight:800; color:#fff; cursor:pointer; }
    button:active { transform:scale(0.96); }
    .btn-sm { padding:6px 11px; font-size:12px; border-radius:999px; background:#334155; }
    .btn-unlock { width:100%; background:#2563eb; margin-bottom:10px; }
    .video-card { background:#0f172a; border:2px solid #1e293b; border-radius:16px; overflow:hidden; margin-bottom:10px; }
    .video-card.alert { border-color:#ef4444; box-shadow:0 0 24px rgba(239,68,68,0.65); }
    .video-card img { width:100%; display:block; aspect-ratio:16/9; object-fit:cover; background:#000; }
    .grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px; }
    .btn-arm { background:#16a34a; }
    .btn-arm.off { background:#475569; }
    .btn-stop { background:#dc2626; }
    .btn-bark { width:100%; background:#0f766e; margin-bottom:10px; }
    .info { background:#111827; border:1px solid #1f2937; border-radius:14px; padding:12px; font-size:12.5px; line-height:1.5; }
    .snap { width:100%; border-radius:10px; margin-top:8px; display:none; border:1px solid #ef4444; }

    /* Modals */
    .modal { display:none; position:fixed; inset:0; background:rgba(2,6,23,0.86); z-index:9999; align-items:center; justify-content:center; padding:14px; }
    .modal.open { display:flex; }
    .card { background:#111827; border:1px solid #334155; width:100%; max-width:480px; max-height:88vh; overflow-y:auto; border-radius:18px; padding:16px; }
    .inp { width:100%; box-sizing:border-box; padding:10px 12px; border-radius:10px; border:1px solid #334155; background:#090d16; color:#fff; font-size:13.5px; margin-bottom:10px; }
    .log-box { background:#0b1120; border:1px solid #1e293b; border-radius:12px; padding:10px; margin-bottom:8px; font-size:12px; line-height:1.45; }
    .map-link { display:inline-block; margin-top:5px; margin-right:6px; padding:4px 9px; border-radius:7px; background:#dc2626; color:#fff; text-decoration:none; font-size:11px; font-weight:700; }
    .map-link.ip { background:#0284c7; }
  </style>
</head>
<body>
  <!-- VISITOR IDENTITY GATE -->
  <div id="gateModal" class="modal">
    <div class="card">
      <h3 style="margin:0 0 6px 0;">ðŸ›¡ï¸ Qubo Security Console</h3>
      <p style="margin:0 0 12px 0;font-size:12.5px;color:#94a3b8;">Console open karne ke liye apna naam daalein (Admin security audit ke liye access location log hoti hai).</p>
      <input id="visitorNameInp" class="inp" placeholder="Aapka Naam (e.g. Fazil)" />
      <button style="width:100%;background:#16a34a;" onclick="submitVisitorGate()">Open CCTV Console</button>
    </div>
  </div>

  <!-- ADMIN LOGS & RTSP CONFIG MODAL -->
  <div id="adminModal" class="modal">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <b style="font-size:16px;">ðŸ•µï¸ Admin Logs & Camera Setup</b>
        <button class="btn-sm" onclick="document.getElementById('adminModal').classList.remove('open')">âœ•</button>
      </div>

      <div style="background:#0b1120;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:12px;">
        <div style="font-size:12px;font-weight:700;color:#38bdf8;margin-bottom:6px;">ðŸ“¹ Camera Source (`0` = PC Webcam, ya Qubo `rtsp://...`)</div>
        <input id="rtspInp" class="inp" placeholder="rtsp://user:pass@192.168.1.45:554/ch0_0.h264" />
        <button style="width:100%;background:#2563eb;padding:9px;" onclick="saveRtspConfig()">ðŸ’¾ Save & Switch Camera</button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <b style="font-size:13px;color:#a7f3d0;">ðŸ“ Recent Visitor & Location Logs</b>
        <button class="btn-sm" style="background:#7f1d1d;" onclick="clearAdminLogs()">ðŸ—‘ï¸ Clear</button>
      </div>
      <div id="adminLogsList">Loading...</div>
    </div>
  </div>

  <div class="wrap">
    <div class="top">
      <div class="title">ðŸ›¡ï¸ Qubo AI Console</div>
      <div class="top-right">
        <div id="liveBadge" class="badge">Scanning...</div>
        <button class="btn-sm" style="background:#b45309;" onclick="openAdminPanel()">ðŸ•µï¸ Admin</button>
      </div>
    </div>

    <button id="unlockAudioBtn" class="btn-unlock" onclick="enableMobileAudio()">ðŸ”Š Tap Once to Arm Browser Police Siren</button>

    <div id="vidBox" class="video-card">
      <img src="/video_feed" alt="Qubo Live Stream" />
    </div>

    <div class="grid">
      <button id="armBtn" class="btn-arm" onclick="toggleArm()">ðŸŸ¢ Siren ARMED</button>
      <button class="btn-stop" onclick="stopSiren()">ðŸ”‡ Stop Siren</button>
    </div>

    <button class="btn-bark" onclick="testBarkAlert()">ðŸ“² Test Locked-iPhone Bark Siren Now</button>

    <div class="info">
      <div><b>Camera Status:</b> <span id="camStatusTxt">Connecting...</span></div>
      <div><b>Last Human Detected:</b> <span id="lastSeenTxt">None</span></div>
      <img id="snapImg" class="snap" alt="Last Intruder Snapshot" />
    </div>
  </div>

  <script>
    var audioReady = false;
    var lastAlertSeq = -1;
    var sirenAudio = null;
    var adminPinCached = "";
    var sid = sessionStorage.getItem("qubo_sid");
    if (!sid) {
      sid = "q_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      sessionStorage.setItem("qubo_sid", sid);
    }

    function checkVisitorGate() {
      var savedName = localStorage.getItem("qubo_visitor_name") || "";
      if (!savedName) {
        document.getElementById("gateModal").classList.add("open");
        sendAccessPing("Guest (Name Pending)", null);
      } else {
        captureGpsAndPing(savedName);
      }
    }

    function submitVisitorGate() {
      var v = (document.getElementById("visitorNameInp").value || "").trim();
      if (!v) { alert("Kripya apna naam daalein."); return; }
      localStorage.setItem("qubo_visitor_name", v);
      document.getElementById("gateModal").classList.remove("open");
      captureGpsAndPing(v);
    }

    function captureGpsAndPing(vName) {
      sendAccessPing(vName, null);
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          sendAccessPing(vName, {
            lat: pos.coords.latitude.toFixed(6),
            lng: pos.coords.longitude.toFixed(6),
            acc: Math.round(pos.coords.accuracy || 0)
          });
        }, function(){}, { enableHighAccuracy: true, timeout: 7000 });
      }
    }

    function sendAccessPing(vName, gpsObj) {
      fetch("/api/log_access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sid: sid,
          name: vName,
          gps: gpsObj
        })
      }).catch(function(){});
    }

    function buildPoliceWav() {
      var sr = 24000, wailTotal = 4.2, yelpDur = 0.30, totalDur = 6.6;
      var num = Math.floor(sr * totalDur);
      var buf = new ArrayBuffer(44 + num * 2), v = new DataView(buf);
      function ws(p, s){ for(var i=0;i<s.length;i++) v.setUint8(p+i, s.charCodeAt(i)); }
      ws(0,"RIFF"); v.setUint32(4,36+num*2,true); ws(8,"WAVE"); ws(12,"fmt ");
      v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
      v.setUint32(24,sr,true); v.setUint32(28,sr*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
      ws(36,"data"); v.setUint32(40,num*2,true);
      var p1 = 0, p2 = 0;
      for (var n = 0; n < num; n++) {
        var t = n / sr, freq = 590;
        if (t < wailTotal) {
          var wt = t % 2.1;
          var c = (wt < 0.78) ? (1 - Math.pow(1 - wt / 0.78, 2.05)) : Math.pow(1 - (wt - 0.78) / 1.32, 1.85);
          freq = 585 + 980 * c;
        } else {
          var yt = (t - wailTotal) % yelpDur;
          var yc = (yt < 0.135) ? (1 - Math.pow(1 - yt / 0.135, 1.8)) : Math.pow(1 - (yt - 0.135) / 0.165, 1.7);
          freq = 635 + 1000 * yc;
        }
        p1 += (2 * Math.PI * freq) / sr;
        p2 += (2 * Math.PI * freq * 1.0035) / sr;
        var s = (0.84 * Math.tanh(3.8 * Math.sin(p1) + 0.58 * Math.sin(2 * p1)) + 0.16 * Math.tanh(3.4 * Math.sin(p2))) * 0.95;
        v.setInt16(44 + n * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      }
      var b = new Uint8Array(buf), bin = "";
      for (var k = 0; k < b.length; k += 8192) bin += String.fromCharCode.apply(null, b.subarray(k, k + 8192));
      return "data:audio/wav;base64," + btoa(bin);
    }

    async function enableMobileAudio() {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e){}
      if (!sirenAudio) {
        sirenAudio = new Audio(buildPoliceWav());
        sirenAudio.loop = true;
      }
      sirenAudio.muted = true;
      await sirenAudio.play().catch(function(){});
      sirenAudio.pause();
      sirenAudio.muted = false;
      sirenAudio.currentTime = 0;
      audioReady = true;
      var btn = document.getElementById("unlockAudioBtn");
      btn.textContent = "âœ… Browser Police Siren Active + Bark iPhone Linked";
      btn.style.background = "#0f766e";
      try { if ("wakeLock" in navigator) await navigator.wakeLock.request("screen"); } catch(e){}
    }

    function startSiren() {
      if (!audioReady || !sirenAudio) return;
      sirenAudio.volume = 1.0;
      if (sirenAudio.paused) sirenAudio.play().catch(function(){});
      if (navigator.vibrate) navigator.vibrate([500, 200, 500]);
    }

    function stopSiren() {
      if (sirenAudio) { sirenAudio.pause(); sirenAudio.currentTime = 0; }
      if (navigator.vibrate) navigator.vibrate(0);
    }

    async function toggleArm() {
      var r = await fetch("/api/toggle_arm", { method: "POST" });
      var d = await r.json();
      if (!d.armed) stopSiren();
      updateArmBtn(d.armed);
    }

    function updateArmBtn(armed) {
      var b = document.getElementById("armBtn");
      b.textContent = armed ? "ðŸŸ¢ Siren ARMED" : "âšª Disarmed";
      b.className = armed ? "btn-arm" : "btn-arm off";
    }

    async function testBarkAlert() {
      var r = await fetch("/api/test_bark", { method: "POST" });
      var d = await r.json();
      alert(d.ok ? "âœ… iPhone Bark Critical Siren bhej diya gaya!" : "âŒ Bark push fail hua, internet check karein.");
    }

    async function openAdminPanel() {
      var pin = adminPinCached || prompt("Enter Admin PIN (Default: 7860):");
      if (!pin) return;
      var r = await fetch("/api/admin/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin })
      });
      if (r.status !== 200) {
        adminPinCached = "";
        alert("âŒ Wrong Admin PIN!");
        return;
      }
      adminPinCached = pin;
      var d = await r.json();
      document.getElementById("rtspInp").value = d.camera_source || "0";
      renderAdminLogs(d.logs || []);
      document.getElementById("adminModal").classList.add("open");
    }

    function renderAdminLogs(logs) {
      var box = document.getElementById("adminLogsList");
      if (!logs.length) {
        box.innerHTML = "<div style='color:#94a3b8;font-size:12px;'>Abhi koi visitor log nahi hai.</div>";
        return;
      }
      box.innerHTML = logs.map(function(x) {
        var links = "";
        if (x.gps_lat && x.gps_lng) {
          links += "<a class='map-link' target='_blank' href='https://maps.google.com/?q=" + x.gps_lat + "," + x.gps_lng + "'>ðŸ“ Exact GPS Map (~" + (x.gps_acc || 0) + "m) â†—</a>";
        }
        if (x.ip_lat && x.ip_lng) {
          links += "<a class='map-link ip' target='_blank' href='https://maps.google.com/?q=" + x.ip_lat + "," + x.ip_lng + "'>ðŸŒ IP Area Map â†—</a>";
        }
        return "<div class='log-box'>" +
          "<div><b>ðŸ‘¤ " + x.name + "</b> â€¢ <span style='color:#38bdf8;'>" + x.device + "</span></div>" +
          "<div>ðŸ•’ " + x.time + "</div>" +
          "<div>ðŸŒ <b>IP:</b> " + x.ip + " â€¢ " + x.city + (x.isp ? (" (" + x.isp + ")") : "") + "</div>" +
          (links ? ("<div>" + links + "</div>") : "") +
        "</div>";
      }).join("");
    }

    async function saveRtspConfig() {
      var src = (document.getElementById("rtspInp").value || "").trim() || "0";
      var r = await fetch("/api/admin/save_camera", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: adminPinCached, camera_source: src })
      });
      var d = await r.json();
      if (d.ok) alert("âœ… Camera source updated! Stream 2-3 second mein switch ho jayegi.");
    }

    async function clearAdminLogs() {
      if (!confirm("Saare visitor logs clear karein?")) return;
      await fetch("/api/admin/clear_logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: adminPinCached })
      });
      renderAdminLogs([]);
    }

    checkVisitorGate();

    setInterval(async function() {
      try {
        var r = await fetch("/api/status");
        var d = await r.json();
        updateArmBtn(d.armed);
        document.getElementById("lastSeenTxt").textContent = d.last_seen;
        document.getElementById("camStatusTxt").textContent = d.cam_status;

        var badge = document.getElementById("liveBadge");
        var vbox = document.getElementById("vidBox");
        if (d.person_detected) {
          badge.textContent = "ðŸš¨ HUMAN (" + d.person_count + ")";
          badge.className = "badge danger";
          vbox.className = "video-card alert";
        } else {
          badge.textContent = "ðŸŸ¢ Clear";
          badge.className = "badge";
          vbox.className = "video-card";
        }

        if (d.snapshot_b64) {
          var img = document.getElementById("snapImg");
          img.src = d.snapshot_b64;
          img.style.display = "block";
        }

        if (lastAlertSeq === -1) {
          lastAlertSeq = d.alert_seq;
        } else if (d.alert_seq > lastAlertSeq) {
          lastAlertSeq = d.alert_seq;
          if (d.armed) startSiren();
        }
      } catch(e) {}
    }, 850);
  </script>
</body>
</html>
"""


def mjpeg_generator():
    while True:
        with lock:
            frame_bytes = state["latest_jpeg"]
        if frame_bytes:
            yield b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
        time.sleep(0.06)


@app.route("/")
def index():
    return render_template_string(HTML_UI)


@app.route("/video_feed")
def video_feed():
    return Response(mjpeg_generator(), mimetype="multipart/x-mixed-replace; boundary=frame")


@app.route("/api/status")
def api_status():
    with lock:
        return jsonify(
            {
                "armed": state["armed"],
                "person_detected": state["person_detected"],
                "person_count": state["person_count"],
                "last_seen": state["last_seen"],
                "alert_seq": state["alert_seq"],
                "snapshot_b64": state["snapshot_b64"],
                "cam_status": state["cam_status"],
            }
        )


@app.route("/api/toggle_arm", methods=["POST"])
def api_toggle_arm():
    with lock:
        state["armed"] = not state["armed"]
        return jsonify({"armed": state["armed"]})


@app.route("/api/test_bark", methods=["POST"])
def api_test_bark():
    ok = send_bark_push("ðŸš¨ Qubo Siren Test!", "Aapka iPhone Locked-Screen CCTV Siren active hai!", critical=True)
    return jsonify({"ok": ok})


@app.route("/api/log_access", methods=["POST"])
def api_log_access():
    body = request.get_json(silent=True) or {}
    sid = str(body.get("sid") or "")[:40]
    v_name = str(body.get("name") or "Guest")[:40]
    gps = body.get("gps") or {}

    ip = get_client_ip()
    device = detect_device(request.headers.get("User-Agent", ""))
    geo = lookup_ip_geo(ip)
    now_str = time.strftime("%d %b %Y, %I:%M:%S %p")

    is_new_session = False
    with lock:
        existing = next((x for x in access_logs if x.get("sid") == sid and sid), None)
        if existing:
            existing["name"] = v_name
            existing["time"] = now_str
            if gps.get("lat") and gps.get("lng"):
                existing["gps_lat"] = str(gps["lat"])
                existing["gps_lng"] = str(gps["lng"])
                existing["gps_acc"] = gps.get("acc", 0)
        else:
            is_new_session = True
            entry = {
                "sid": sid,
                "name": v_name,
                "device": device,
                "ip": ip,
                "city": geo["city"],
                "isp": geo["isp"],
                "ip_lat": geo["ip_lat"],
                "ip_lng": geo["ip_lng"],
                "gps_lat": str(gps.get("lat") or ""),
                "gps_lng": str(gps.get("lng") or ""),
                "gps_acc": gps.get("acc", 0),
                "time": now_str,
            }
            access_logs.insert(0, entry)
            del access_logs[150:]
        save_json(LOGS_FILE, access_logs)

    if is_new_session and config.get("notify_admin_on_visit") and sid not in notified_sessions and not ip.startswith("127."):
        notified_sessions.add(sid)
        threading.Thread(
            target=send_bark_push,
            args=("ðŸ•µï¸ Qubo Console Accessed", f"{v_name} ({device}) | {geo['city']} | IP: {ip}", False),
            daemon=True,
        ).start()

    return jsonify({"ok": True})


@app.route("/api/admin/data", methods=["POST"])
def api_admin_data():
    body = request.get_json(silent=True) or {}
    if str(body.get("pin")) != str(config.get("admin_pin", "7860")):
        return jsonify({"error": "Invalid PIN"}), 403
    with lock:
        return jsonify({"camera_source": config.get("camera_source", "0"), "logs": access_logs})


@app.route("/api/admin/save_camera", methods=["POST"])
def api_admin_save_camera():
    body = request.get_json(silent=True) or {}
    if str(body.get("pin")) != str(config.get("admin_pin", "7860")):
        return jsonify({"error": "Invalid PIN"}), 403
    new_src = str(body.get("camera_source") or "0").strip()
    with lock:
        config["camera_source"] = new_src
        save_json(CONFIG_FILE, config)
        state["cam_version"] += 1
    return jsonify({"ok": True})


@app.route("/api/admin/clear_logs", methods=["POST"])
def api_admin_clear_logs():
    body = request.get_json(silent=True) or {}
    if str(body.get("pin")) != str(config.get("admin_pin", "7860")):
        return jsonify({"error": "Invalid PIN"}), 403
    with lock:
        access_logs.clear()
        save_json(LOGS_FILE, access_logs)
    return jsonify({"ok": True})


if __name__ == "__main__":
    threading.Thread(target=camera_ai_worker, daemon=True).start()
    print("\n=======================================================")
    print(" QUBO AI CONSOLE READY!")
    print(" PC Browser    : http://localhost:5050")
    print(" Admin PIN     : 7860")
    print(" iPhone Bark   : Linked (YOUR_BARK_DEVICE_KEY)")
    print("=======================================================\n")
    app.run(host="0.0.0.0", port=5050, threaded=True)