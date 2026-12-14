import { Empty, Spin } from "antd";
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import AccountBar from "../../components/AccountBar";
import { useUserContext } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useAntMessage from "../../hooks/useAntMessage";
import Box from "./Box";
import CreateBoxForm from "./CreateBoxForm";

const LinkShare = () => {
  const message = useAntMessage();
  const { user } = useUserContext();
  const [boxes, setBoxes] = useState([]);
  const [loadingBoxes, setLoadingBoxes] = useState(true);
  const [deletingBoxIds, setDeletingBoxIds] = useState(new Set());
  const [boxOrder, setBoxOrder] = useState([]);
  const [movingBoxIds, setMovingBoxIds] = useState(new Set());

  useEffect(() => {
    const q = query(collection(db, "boxes"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setBoxes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadingBoxes(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      try {
        const storedOrder = JSON.parse(
          localStorage.getItem("link-share-box-order:guest"),
        );
        setBoxOrder(Array.isArray(storedOrder) ? storedOrder : []);
      } catch (error) {
        console.error("Failed to load guest box order:", error);
        setBoxOrder([]);
      }
      return undefined;
    }

    const orderRef = doc(
      db,
      "users",
      user.uid,
      "accountSettings",
      "boxOrder",
    );
    return onSnapshot(
      orderRef,
      (snap) => {
        const storedOrder = snap.data()?.ids;
        setBoxOrder(Array.isArray(storedOrder) ? storedOrder : []);
      },
      (error) => {
        console.error("Failed to load box order:", error);
        setBoxOrder([]);
      },
    );
  }, [user?.uid]);

  async function handleDeleteBox(boxId) {
    const box = boxes.find((item) => item.id === boxId);
    if (
      !box ||
      (box.createdByUid && (!user?.uid || box.createdByUid !== user.uid))
    ) {
      return;
    }
    setDeletingBoxIds((prev) => new Set(prev).add(boxId));
    try {
      const linksSnap = await getDocs(collection(db, "boxes", boxId, "links"));
      const batch = writeBatch(db);
      linksSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, "boxes", boxId));
      await batch.commit();
    } catch (err) {
      console.error("Failed to delete box:", err);
      message.error("Không thể xóa box. Vui lòng thử lại.");
      setDeletingBoxIds((prev) => {
        const n = new Set(prev);
        n.delete(boxId);
        return n;
      });
    }
  }

  async function persistBoxOrder(nextOrder) {
    if (user?.uid) {
      await setDoc(
        doc(db, "users", user.uid, "accountSettings", "boxOrder"),
        { ids: nextOrder },
        { merge: true },
      );
      return;
    }

    localStorage.setItem("link-share-box-order:guest", JSON.stringify(nextOrder));
  }

  async function handleMoveBox(boxId, offset) {
    const orderedBoxes = getOrderedBoxes();
    const currentIndex = orderedBoxes.findIndex((box) => box.id === boxId);
    const targetIndex = currentIndex + offset;
    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= orderedBoxes.length
    ) {
      return;
    }

    const nextBoxes = [...orderedBoxes];
    [nextBoxes[currentIndex], nextBoxes[targetIndex]] = [
      nextBoxes[targetIndex],
      nextBoxes[currentIndex],
    ];
    const nextOrder = nextBoxes.map((box) => box.id);

    setMovingBoxIds((prev) => new Set(prev).add(boxId));
    try {
      await persistBoxOrder(nextOrder);
      setBoxOrder(nextOrder);
    } catch (error) {
      console.error("Failed to save box order:", error);
      message.error("Không thể lưu thứ tự box. Vui lòng thử lại.");
    } finally {
      setMovingBoxIds((prev) => {
        const next = new Set(prev);
        next.delete(boxId);
        return next;
      });
    }
  }

  function getOrderedBoxes() {
    if (!boxOrder.length) return boxes;
    const knownIds = new Set(boxes.map((box) => box.id));
    const boxById = new Map(boxes.map((box) => [box.id, box]));
    const ordered = boxOrder
      .filter((id) => typeof id === "string" && knownIds.has(id))
      .map((id) => boxById.get(id));
    const orderedIds = new Set(ordered.map((box) => box.id));
    return [...ordered, ...boxes.filter((box) => !orderedIds.has(box.id))];
  }

  const orderedBoxes = getOrderedBoxes();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <AccountBar
        titleLoggedOut="Đăng nhập để tạo box cho riêng bạn"
        descLoggedOut=""
      />
      <CreateBoxForm />
      {loadingBoxes ? (
        <div style={{ padding: 24, textAlign: "center" }}>
          <Spin />
        </div>
      ) : orderedBoxes.length === 0 ? (
        <Empty
          description="Chưa có box nào. Tạo một box để bắt đầu!"
          image={<Link2 size={36} aria-hidden="true" />}
          imageStyle={{ height: 36 }}
          style={{ marginTop: 60 }}
        />
      ) : (
        <div className="boxes-grid">
          {orderedBoxes.map((box, index) => (
            <Box
              key={box.id}
              box={box}
              onDelete={handleDeleteBox}
              onMove={handleMoveBox}
              moveIndex={index}
              moveLength={orderedBoxes.length}
              isDeleting={deletingBoxIds.has(box.id)}
              isMoving={movingBoxIds.has(box.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default LinkShare;
