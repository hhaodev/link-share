import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { UserContext, useUserContext } from "../../contexts/UserContext";
import { db } from "../../firebase";
import {
  getNotificationDeviceId,
  listenForForegroundNotifications,
  syncNotificationToken,
} from "../../firebase/notification";
import PackageTracker from "./PackageTracker";

export default function PackageTrackerPage() {
  const userContext = useUserContext();
  const { user } = userContext;
  const [notificationStatus, setNotificationStatus] = useState(null);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const userId = user.uid;
    const tokensQuery = query(
      collection(db, "users", userId, "fcmTokens"),
      where("deviceId", "==", getNotificationDeviceId()),
    );
    const unsubscribe = onSnapshot(
      tokensQuery,
      (snapshot) => {
        setNotificationStatus({
          userId,
          enabled: !snapshot.empty,
          error: null,
        });
      },
      (error) => {
        console.error("Failed to load notification status:", error);
        setNotificationStatus({ userId, enabled: null, error });
      },
    );

    let active = true;
    let unsubscribeForeground;
    listenForForegroundNotifications()
      .then((unsubscribe) => {
        if (active) {
          unsubscribeForeground = unsubscribe;
        } else {
          unsubscribe();
        }
      })
      .catch((error) => {
        console.error("Failed to listen for foreground notifications:", error);
      });

    syncNotificationToken(userId).catch((error) => {
      console.error("Failed to synchronize the FCM token:", error);
    });

    return () => {
      active = false;
      unsubscribe();
      unsubscribeForeground?.();
    };
  }, [user]);

  const notificationData =
    notificationStatus?.userId === user?.uid ? notificationStatus : null;

  const contextValue = {
    ...userContext,
    setNotificationsEnabled: (enabled) =>
      setNotificationStatus({ userId: user?.uid, enabled }),
    notificationData,
  };

  return (
    <UserContext.Provider value={contextValue}>
      <PackageTracker />
    </UserContext.Provider>
  );
}
