function handleNotificationClick(event) {
  event.notification.close();
  event.preventDefault();
  event.stopImmediatePropagation();

  const notificationData = event.notification.data || {};
  const fcmMessage = notificationData.FCM_MSG || {};
  const messageData = fcmMessage.data || notificationData;
  const trackingNumber = String(
    messageData.trackingNumber ||
      messageData.tracking ||
      notificationData.trackingNumber ||
      notificationData.tracking ||
      "",
  ).trim();
  const url = new URL(
    fcmMessage.fcmOptions?.link ||
      messageData.url ||
      notificationData.url ||
      "/",
    self.location.origin,
  );
  if (url.origin !== self.location.origin) {
    url.href = new URL("/", self.location.origin).href;
  }
  url.searchParams.set("platform", "packagetracker");
  if (trackingNumber) url.searchParams.set("tracking", trackingNumber);

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const sameOriginClients = clients.filter((client) =>
        client.url.startsWith(self.location.origin),
      );
      sameOriginClients.sort(
        (a, b) => Number(b.visibilityState === "visible") - Number(a.visibilityState === "visible"),
      );

      for (const client of sameOriginClients) {
        try {
          const navigatedClient = await client.navigate(url.href);
          await (navigatedClient || client).focus();
          return;
        } catch (error) {
          console.error("Failed to navigate an open app window:", error);
          client.postMessage({
            type: "NOTIFICATION_TRACKING_CLICK",
            trackingNumber,
            url: url.href,
          });
          await client.focus();
          return;
        }
      }

      await self.clients.openWindow(url.href);
    })(),
  );
}

self.addEventListener("notificationclick", handleNotificationClick);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js",
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js",
);

const params = new URL(self.location.href).searchParams;

firebase.initializeApp({
  apiKey: params.get("apiKey"),
  authDomain: params.get("authDomain"),
  projectId: params.get("projectId"),
  storageBucket: params.get("storageBucket"),
  messagingSenderId: params.get("messagingSenderId"),
  appId: params.get("appId"),
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  if (payload.notification) return;

  const title = payload.data?.title || "Thông báo mới";
  const body = payload.data?.body || "";
  const trackingNumber = payload.data?.trackingNumber;
  const url = payload.data?.url;

  self.registration.showNotification(title, {
    body,
    icon: "/app-icon.svg",
    tag: trackingNumber ? `spx-${trackingNumber}` : undefined,
    data: { ...(payload.data || {}), url },
  });
});
