import { useState } from "react";
import { Button, Input, Space } from "antd";
import { Plus } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useUserContext } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useAntMessage from "../../hooks/useAntMessage";

export default function CreateBoxForm() {
  const message = useAntMessage();
  const { user, authLoading } = useUserContext();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCreating(true);
    try {
      await addDoc(collection(db, "boxes"), {
        name: trimmed,
        createdAt: serverTimestamp(),
        ...(user?.uid
          ? {
              createdByUid: user.uid,
              createdByName:
                user.displayName || user.email || "Người dùng",
            }
          : {}),
      });
      setName("");
    } catch (err) {
      console.error("Failed to create box:", err);
      message.error("Không thể tạo box. Vui lòng thử lại.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Space.Compact>
      <Input
        placeholder="Tên box mới…"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onPressEnter={handleSubmit}
        disabled={creating || authLoading}
        maxLength={50}
        allowClear
        size="large"
      />
      <Button
        type="primary"
        icon={<Plus size={16} aria-hidden="true" />}
        loading={creating}
        disabled={!name.trim() || creating || authLoading}
        onClick={handleSubmit}
        size="large"
      >
        Tạo Box
      </Button>
    </Space.Compact>
  );
}
