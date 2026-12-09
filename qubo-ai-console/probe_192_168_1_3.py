import json, os, socket
from urllib.parse import quote
os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp|stimeout;4000000"
import cv2

ip = "192.168.1.3"
print(f"Checking open ports on {ip}...")
open_ports = []
for p in [554, 8554, 80, 8080, 8899, 1935]:
    try:
        with socket.create_connection((ip, p), timeout=1.5):
            open_ports.append(p)
    except Exception:
        pass

print("Open ports:", open_ports if open_ports else "None (Firewall / RTSP closed)")

creds = [("", ""), ("admin", "admin"), ("admin", "123456"), ("admin", ""), ("qubo", "qubo")]
u_inp = input("Agar aapko camera ka RTSP/admin username pata hai toh daalein (warna Enter dabayein): ").strip()
p_inp = input("Agar password pata hai toh daalein (warna Enter dabayein): ").strip()
if u_inp or p_inp:
    creds.insert(0, (u_inp, p_inp))

paths = [
    "/ch0_0.h264", "/ch0_1.h264", "/live/ch0", "/live/main", "/live/sub",
    "/stream1", "/stream0", "/h264", "/Streaming/Channels/101",
    "/cam/realmonitor?channel=1&subtype=0", ""
]

found = None
for port in [p for p in [554, 8554] if p in open_ports]:
    for u, p in creds:
        auth_part = f"{quote(u, safe='')}:{quote(p, safe='')}@" if (u or p) else ""
        for path in paths:
            url = f"rtsp://{auth_part}{ip}:{port}{path}"
            cap = cv2.VideoCapture(url, cv2.CAP_FFMPEG)
            ok, frame = (cap.read() if cap.isOpened() else (False, None))
            cap.release()
            if ok and frame is not None:
                found = url
                break
        if found:
            break
    if found:
        break

if found:
    cfg_path = os.path.join(os.path.dirname(__file__), "qubo_config.json")
    cfg = {}
    if os.path.exists(cfg_path):
        with open(cfg_path, "r", encoding="utf-8") as f:
            cfg = json.load(f)
    cfg["camera_source"] = found
    with open(cfg_path, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)
    print(f"\nCONNECTED! Saved to qubo_config.json: {found}")
else:
    print("\n192.168.1.3 par open RTSP stream nahi mili (zyadatar Qubo consumer models RTSP band rakhte hain).")