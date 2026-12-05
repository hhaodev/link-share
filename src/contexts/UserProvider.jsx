import { onAuthStateChanged } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import { UserContext } from "./UserContext";
import { auth, db } from "../firebase";

export default function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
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

  const contextValue = useMemo(
    () => ({ user, setUser, authLoading, profileError }),
    [user, authLoading, profileError],
  );

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
}
