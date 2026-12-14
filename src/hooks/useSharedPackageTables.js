import { collectionGroup, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "../firebase";

export default function useSharedPackageTables(user) {
  const [state, setState] = useState({
    userId: null,
    items: [],
    revokedOwnerIds: [],
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (!user?.uid || !user.email) {
      setState({
        userId: user?.uid ?? null,
        items: [],
        revokedOwnerIds: [],
        loading: false,
        error: null,
      });
      return undefined;
    }

    const userId = user.uid;
    const email = user.email.trim().toLowerCase();
    const previousOwnerIds = new Set();
    const revokedOwnerIds = new Set();
    setState({
      userId,
      items: [],
      revokedOwnerIds: [],
      loading: true,
      error: null,
    });
    const sharesQuery = query(
      collectionGroup(db, "packageSpaceShares"),
      where("email", "==", email),
    );

    return onSnapshot(
      sharesQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((share) => ({
            ...share.data(),
            ownerUid: share.ref.parent.parent?.id,
          }))
          .filter(
            (share) =>
              share.ownerUid &&
              share.ownerUid !== userId &&
              share.email === email,
          );
        const currentOwnerIds = new Set(
          items.map((share) => share.ownerUid),
        );
        previousOwnerIds.forEach((ownerId) => {
          if (!currentOwnerIds.has(ownerId)) revokedOwnerIds.add(ownerId);
        });
        currentOwnerIds.forEach((ownerId) => previousOwnerIds.add(ownerId));
        setState({
          userId,
          items,
          revokedOwnerIds: [...revokedOwnerIds],
          loading: false,
          error: null,
        });
      },
      (error) => {
        console.error("Failed to load shared package tables:", error);
        setState({
          userId,
          items: [],
          revokedOwnerIds: [],
          loading: false,
          error,
        });
      },
    );
  }, [user?.email, user?.uid]);

  return state.userId === user?.uid
    ? state
    : {
        userId: user?.uid ?? null,
        items: [],
        revokedOwnerIds: [],
        loading: Boolean(user),
        error: null,
      };
}
