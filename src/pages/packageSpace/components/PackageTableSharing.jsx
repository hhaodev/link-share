import { useEffect, useState } from "react";
import { Button, Input, List, Modal, Space, Typography } from "antd";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { Share2, Trash2 } from "lucide-react";
import { db } from "../../../firebase";
import useAntMessage from "../../../hooks/useAntMessage";
import { ModalSizes } from "../../../contants";

const emailPattern = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;
const sharesByOwner = new Map();

export default function PackageTableSharing({
  ownerId,
  ownerName,
  ownerEmail,
}) {
  const message = useAntMessage();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [shares, setShares] = useState(
    () => sharesByOwner.get(ownerId) ?? [],
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!ownerId) return undefined;

    const cachedShares = sharesByOwner.get(ownerId);
    setShares(cachedShares ?? []);
    setLoading(cachedShares === undefined);
    setLoadError(false);
    return onSnapshot(
      collection(db, "users", ownerId, "packageSpaceShares"),
      (snapshot) => {
        const nextShares = snapshot.docs.map((share) => ({
          id: share.id,
          ...share.data(),
        }));
        sharesByOwner.set(ownerId, nextShares);
        setShares(nextShares);
        setLoading(false);
      },
      (error) => {
        console.error("Failed to load package table shares:", error);
        setLoadError(true);
        setLoading(false);
        message.error("Không thể tải danh sách người được chia sẻ");
      },
    );
  }, [message, ownerId]);

  async function inviteByEmail() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailPattern.test(normalizedEmail)) {
      message.error("Vui lòng nhập email hợp lệ");
      return;
    }
    if (normalizedEmail === ownerEmail?.trim().toLowerCase()) {
      message.error("Email này đang là chủ sở hữu bảng");
      return;
    }

    setSaving(true);
    try {
      await setDoc(
        doc(db, "users", ownerId, "packageSpaceShares", normalizedEmail),
        {
          email: normalizedEmail,
          ownerUid: ownerId,
          ownerName: ownerName || ownerEmail || "Package Space",
          createdAt: serverTimestamp(),
        },
      );
      setEmail("");
      message.success("Đã cấp quyền chỉ xem cho email này");
    } catch (error) {
      console.error("Failed to share package table:", error);
      message.error("Không thể cấp quyền xem. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  async function revokeAccess(share) {
    try {
      await deleteDoc(
        doc(db, "users", ownerId, "packageSpaceShares", share.id),
      );
      message.success(`Đã thu hồi quyền của ${share.email}`);
    } catch (error) {
      console.error("Failed to revoke package table access:", error);
      message.error("Không thể thu hồi quyền xem. Vui lòng thử lại.");
    }
  }

  async function copyViewLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("platform", "packagespace");
    url.searchParams.set("packageOwner", ownerId);
    url.searchParams.delete("tracking");
    url.searchParams.delete("space");
    try {
      await navigator.clipboard.writeText(url.toString());
      message.success("Đã sao chép liên kết xem bảng");
    } catch (error) {
      console.error("Failed to copy package table link:", error);
      message.error("Không thể sao chép liên kết");
    }
  }

  return (
    <>
      <Button
        className="tracker-settings-button"
        icon={<Share2 size={16} aria-hidden="true" />}
        onClick={() => setOpen(true)}
        loading={loading}
      >
        {shares.length > 0 && `(${shares.length})`}
      </Button>
      <Modal
        title="Chia sẻ bảng đơn hàng"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
        centered
        size={ModalSizes.middle}
      >
        <Typography.Paragraph type="secondary">
          Chỉ tài khoản Google có email được mời mới xem được bảng. Người được
          mời không thể chỉnh sửa hoặc xóa dữ liệu.
        </Typography.Paragraph>
        <Space.Compact style={{ width: "100%" }}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="email@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            onPressEnter={inviteByEmail}
            disabled={saving}
            size="large"
          />
          <Button
            size="large"
            type="primary"
            loading={saving}
            onClick={inviteByEmail}
          >
            Mời xem
          </Button>
        </Space.Compact>
        <Button
          size="large"
          style={{ marginTop: 12, marginBottom: 16, width: "100%" }}
          onClick={copyViewLink}
        >
          Sao chép liên kết cho người được mời
        </Button>
        {loadError ? (
          <Typography.Paragraph type="danger">
            Không thể tải danh sách người được chia sẻ.
          </Typography.Paragraph>
        ) : loading ? (
          <Typography.Paragraph type="secondary">
            Đang tải danh sách...
          </Typography.Paragraph>
        ) : shares.length === 0 ? (
          <Typography.Paragraph type="secondary">
            Chưa mời ai.
          </Typography.Paragraph>
        ) : (
          <List
            header="Danh sách người đã được mời"
            size="small"
            style={{ marginTop: 8 }}
            bordered
            dataSource={shares}
            renderItem={(share) => (
              <List.Item
                actions={[
                  <Button
                    key="revoke"
                    danger
                    type="text"
                    icon={<Trash2 size={16} aria-hidden="true" />}
                    aria-label={`Thu hồi quyền của ${share.email}`}
                    onClick={() => revokeAccess(share)}
                  />,
                ]}
              >
                {share.email}
              </List.Item>
            )}
          />
        )}
      </Modal>
    </>
  );
}
