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

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const notificationData = event.notification.data || {};
  const fcmMessage = notificationData.FCM_MSG || {};
  const messageData = fcmMessage.data || notificationData;
  const trackingNumber =
    String(
      messageData.trackingNumber ||
        messageData.tracking ||
        notificationData.trackingNumber ||
        notificationData.tracking ||
        "",
    ).trim();
  const url = new URL(
    fcmMessage.fcmOptions?.link || messageData.url || notificationData.url || "/",
    self.location.origin,
  );
  if (url.origin !== self.location.origin) {
    url.href = new URL("/", self.location.origin).href;
  }
  url.searchParams.set("platform", "packagetracker");
  if (trackingNumber) url.searchParams.set("tracking", String(trackingNumber));

  event.waitUntil(
    (async () => {
      try {
        const openedClient = await self.clients.openWindow(url.href);
        if (openedClient) {
          await openedClient.focus();
          return;
        }
      } catch (error) {
        console.error("Failed to open tracking page from notification:", error);
      }

      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of clients) {
        if (!client.url.startsWith(self.location.origin)) continue;
        try {
          await client.navigate(url.href);
          await client.focus();
          return;
        } catch (error) {
          console.error("Failed to navigate an open app window:", error);
        }
      }
    })(),
  );
});
