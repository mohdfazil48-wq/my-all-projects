const CACHE_NAME = 'gowali-v27-clean-20261222130423';

self.addEventListener("install", function(event) {
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(names.map(function(n) { return caches.delete(n); }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener("push", function(event) {
  var payload = {
    title: "gowali call app - Incoming Call",
    body: "Tap to open call screen",
    callId: "",
    url: "./"
  };
  try {
    if (event.data) {
      var parsed = event.data.json();
      payload.title = parsed.title || payload.title;
      payload.body = parsed.body || payload.body;
      payload.callId = parsed.callId || "";
      payload.url = parsed.callId ? ("./?callId=" + encodeURIComponent(parsed.callId)) : (parsed.url || "./");
    }
  } catch (e) {}

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.callId ? ("call_" + payload.callId) : "gs_call",
      renotify: true,
      requireInteraction: true,
      data: { url: payload.url, callId: payload.callId }
    })
  );
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if ("focus" in client) {
          client.navigate(targetUrl).catch(function(){});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});