const express = require("express");
const cors = require("cors");
const webpush = require("web-push");

const app = express();
app.use(cors());
app.use(express.json({ limit: "64kb" }));

const PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "";
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";
const CONTACT_EMAIL = process.env.VAPID_EMAIL || "mailto:admin@gowalicallapp.surge.sh";

if (PUBLIC_KEY && PRIVATE_KEY) {
  webpush.setVapidDetails(CONTACT_EMAIL, PUBLIC_KEY, PRIVATE_KEY);
}

// In-memory store: phone10 -> push subscription
const subscriptions = new Map();

app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "gowali-push-server",
    vapidConfigured: Boolean(PUBLIC_KEY && PRIVATE_KEY),
    subscribers: subscriptions.size
  });
});

app.post("/subscribe", (req, res) => {
  const { phone10, subscription } = req.body || {};
  const cleanPhone = String(phone10 || "").replace(/\D/g, "").slice(-10);
  if (cleanPhone.length !== 10 || !subscription || !subscription.endpoint) {
    return res.status(400).json({ ok: false, error: "Invalid phone10 or subscription" });
  }
  subscriptions.set(cleanPhone, subscription);
  return res.json({ ok: true, phone10: cleanPhone });
});

app.post("/notify-call", async (req, res) => {
  try {
    if (!PUBLIC_KEY || !PRIVATE_KEY) {
      return res.status(500).json({ ok: false, error: "VAPID keys missing on server" });
    }
    const { targetPhone10, callerName, isVideo, callId } = req.body || {};
    const cleanTarget = String(targetPhone10 || "").replace(/\D/g, "").slice(-10);
    const sub = subscriptions.get(cleanTarget);
    if (!sub) {
      return res.json({ ok: false, reason: "No push subscription for target user" });
    }

    const payload = JSON.stringify({
      title: isVideo ? ("Incoming Video Call - " + (callerName || "Member")) : ("Incoming Voice Call - " + (callerName || "Member")),
      body: "Tap to open gowali call app Chat call screen",
      callId: String(callId || ""),
      url: callId ? ("https://gowalicallapp.surge.sh/?callId=" + encodeURIComponent(callId)) : "https://gowalicallapp.surge.sh/"
    });

    await webpush.sendNotification(sub, payload);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Push failed" });
  }
});

app.post("/notify-chat", async (req, res) => {
  try {
    if (!PUBLIC_KEY || !PRIVATE_KEY) {
      return res.status(500).json({ ok: false, error: "VAPID keys missing on server" });
    }
    const { targetPhone10, senderPhone10, senderName, text, isGroup, groupName } = req.body || {};
    const cleanSender = String(senderPhone10 || "").replace(/\D/g, "").slice(-10);
    const cleanTarget = String(targetPhone10 || "").replace(/\D/g, "").slice(-10);
    const title = isGroup
      ? ((groupName || "General Group") + " - " + (senderName || "Member"))
      : ((senderName || "Member") + " - gowali call app");
    const body = String(text || "New message").slice(0, 120);
    const payload = JSON.stringify({
      title,
      body,
      url: "https://gowalicallapp.surge.sh/"
    });

    if (!isGroup && cleanTarget.length === 10) {
      const sub = subscriptions.get(cleanTarget);
      if (!sub) return res.json({ ok: false, reason: "No push subscription for target user" });
      await webpush.sendNotification(sub, payload);
      return res.json({ ok: true, sent: 1 });
    }

    if (isGroup) {
      let sent = 0;
      for (const [phone10, sub] of subscriptions.entries()) {
        if (phone10 === cleanSender) continue;
        try {
          await webpush.sendNotification(sub, payload);
          sent++;
        } catch (e) {}
      }
      return res.json({ ok: true, sent });
    }

    return res.json({ ok: false, reason: "No valid target" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Chat push failed" });
  }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Gowali Push Server running on port", PORT));