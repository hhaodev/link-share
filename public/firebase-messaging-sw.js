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
  const trackingNumber =
    notificationData.trackingNumber ||
    notificationData.tracking ||
    "";
  const url = notificationData.url
    ? new URL(notificationData.url, self.location.origin)
    : new URL("/", self.location.origin);
  url.searchParams.set("platform", "packagetracker");
  if (trackingNumber) url.searchParams.set("tracking", String(trackingNumber));

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clients) {
        if (client.url.startsWith(self.location.origin)) {
          client.postMessage({
            type: "NOTIFICATION_TRACKING_CLICK",
            trackingNumber: String(trackingNumber),
            url: url.href,
          });
          if ("navigate" in client) {
            await client.navigate(url.href);
          }
          await client.focus();
          return;
        }
      }

      await self.clients.openWindow(url.href);
    })(),
  );
});
