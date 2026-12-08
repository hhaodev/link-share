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
  const trackingNumber = payload.data?.trackingNumber;

  self.registration.showNotification(title, {
    body: payload.data?.body || "",
    icon: "/app-icon.svg",
    tag: trackingNumber ? `spx-${trackingNumber}` : undefined,
    data: payload.data || {},
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const trackingNumber = event.notification.data?.trackingNumber;
  const url = new URL("/", self.location.origin);
  url.searchParams.set("platform", "packagetracker");
  if (trackingNumber) {
    url.searchParams.set("tracking", String(trackingNumber));
  }

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clients) {
        if (client.url.startsWith(self.location.origin)) {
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
