import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import { UserContext } from "./UserContext";
import { auth, db } from "../firebase";
import {
  getNotificationDeviceId,
  listenForForegroundNotifications,
  syncNotificationToken,
} from "../firebase/notification";

export default function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [notificationStatus, setNotificationStatus] = useState(null);
  const activeUserIdRef = useRef(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (authenticatedUser) => {
      activeUserIdRef.current = authenticatedUser?.uid ?? null;
      setUser(authenticatedUser);
      setAuthLoading(false);
      setProfileError("");

      if (!authenticatedUser) {
        return;
      }

      setDoc(
        doc(db, "users", authenticatedUser.uid),
        {
          uid: authenticatedUser.uid,
          displayName: authenticatedUser.displayName || "",
          email: authenticatedUser.email || "",
          photoURL: authenticatedUser.photoURL || "",
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ).catch((error) => {
        console.error("Failed to update user profile:", error);
        if (active && activeUserIdRef.current === authenticatedUser.uid) {
          setProfileError("Không thể cập nhật hồ sơ người dùng.");
        }
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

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

  const contextValue = useMemo(
    () => ({
      user,
      setUser,
      authLoading,
      profileError,
      notificationData,
      setNotificationsEnabled: (enabled) =>
        setNotificationStatus({ userId: user?.uid, enabled }),
    }),
    [user, authLoading, profileError, notificationData, setNotificationStatus],
  );

  return (
    <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>
  );
}
