import {
  Badge,
  Button,
  Card,
  Dropdown,
  Empty,
  Input,
  Space,
  Spin,
  Typography,
} from "antd";
import {
  ArrowDown,
  ArrowUp,
  Check,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { useUserContext } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useAntMessage from "../../hooks/useAntMessage";
import { isValidUrl } from "../../utils/helpers";
import LinkItem from "./LinkItem";

export default function Box({
  box,
  onDelete,
  onMove,
  moveIndex,
  moveLength,
  isDeleting,
  isMoving,
}) {
  const message = useAntMessage();
  const { user, authLoading } = useUserContext();
  const canManageBox = !box.createdByUid || user?.uid === box.createdByUid;
  const [links, setLinks] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [inputUrl, setInputUrl] = useState("");
  const [inputDesc, setInputDesc] = useState("");
  const [urlError, setUrlError] = useState("");
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isRenamingName, setIsRenamingName] = useState(false);
  const [nameValue, setNameValue] = useState(box.name);
  const nameInputRef = useRef(null);

  useEffect(() => {
    const q = query(
      collection(db, "boxes", box.id, "links"),
      orderBy("createdAt", "desc"),
    );
    const unsub = onSnapshot(q, (snap) => {
      setLinks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadingLinks(false);
    });
    return unsub;
  }, [box.id]);

  useEffect(() => {
    if (isEditingName) nameInputRef.current?.focus();
  }, [isEditingName]);

  async function handleAddLink() {
    if (!canManageBox) return;
    const url = inputUrl.trim();
    if (!url) return;
    if (!isValidUrl(url)) {
      setUrlError("URL không hợp lệ (cần bắt đầu bằng http/https)");
      return;
    }
    setUrlError("");
    setIsAddingLink(true);
    try {
      await addDoc(collection(db, "boxes", box.id, "links"), {
        url,
        description: inputDesc.trim(),
        createdAt: serverTimestamp(),
        ...(user?.uid
          ? {
              createdByUid: user.uid,
              createdByName: user.displayName || user.email || "Người dùng",
            }
          : {}),
      });
      setInputUrl("");
      setInputDesc("");
    } catch (err) {
      console.error("Failed to add link:", err);
      message.error("Không thể thêm link. Vui lòng thử lại.");
    } finally {
      setIsAddingLink(false);
    }
  }

  async function handleRename() {
    if (!canManageBox) return;
    const trimmed = nameValue.trim();
    if (!trimmed) {
      setNameValue(box.name);
      setIsEditingName(false);
      return;
    }
    if (trimmed !== box.name) {
      setIsRenamingName(true);
      try {
        await updateDoc(doc(db, "boxes", box.id), { name: trimmed });
      } catch (error) {
        console.error("Failed to rename box:", error);
        setNameValue(box.name);
        message.error("Không thể đổi tên box. Vui lòng thử lại.");
      } finally {
        setIsRenamingName(false);
      }
    }
    setIsEditingName(false);
  }

  function handleCancelRename() {
    setNameValue(box.name);
    setIsEditingName(false);
  }

  const titleNode = isEditingName ? (
    <div style={{ padding: "0px 10px 0px 0px" }}>
      <Input
        ref={nameInputRef}
        value={nameValue}
        size="large"
        style={{ fontWeight: 600 }}
        onChange={(e) => setNameValue(e.target.value)}
        onPressEnter={handleRename}
        disabled={isRenamingName}
        maxLength={50}
        suffix={
          <>
            <Button
              type="text"
              size="small"
              icon={<Check size={16} aria-hidden="true" />}
              loading={isRenamingName}
              aria-label="Lưu tên gợi nhớ"
              onClick={handleRename}
            />
            <Button
              type="text"
              size="small"
              icon={<X size={16} aria-hidden="true" />}
              disabled={isRenamingName}
              aria-label="Hủy đổi tên"
              onClick={handleCancelRename}
            />
          </>
        }
      />
    </div>
  ) : (
    <Space size={4}>
      <Typography.Text strong style={{ fontSize: 14 }}>
        {box.name}
      </Typography.Text>
      <Badge
        count={links.length}
        color="var(--app-accent)"
        style={{ fontSize: 11 }}
      />
    </Space>
  );

  return (
    <Card
      size="small"
      style={{
        opacity: isDeleting || isMoving ? 0.5 : 1,
        transition: "opacity 0.2s",
        pointerEvents: isDeleting || isMoving ? "none" : undefined,
      }}
      title={titleNode}
      extra={
        <Dropdown
          trigger={["click"]}
          placement="bottomRight"
          menu={{
            items: [
              ...[
                canManageBox
                  ? {
                      key: "edit",
                      label: "Sửa",
                      icon: <Pencil size={14} aria-hidden="true" />,
                      onClick: () => setIsEditingName(true),
                    }
                  : {},
              ],
              {
                key: "move-up",
                label: "Chuyển lên",
                icon: <ArrowUp size={14} aria-hidden="true" />,
                disabled: isMoving || moveIndex === 0,
                onClick: () => onMove(box.id, -1),
              },
              {
                key: "move-down",
                label: "Chuyển xuống",
                icon: <ArrowDown size={14} aria-hidden="true" />,
                disabled: isMoving || moveIndex === moveLength - 1,
                onClick: () => onMove(box.id, 1),
              },
              { key: "tag-divider", type: "divider" },
              ...[
                canManageBox
                  ? {
                      key: "delete",
                      label: "Xóa",
                      danger: true,
                      icon: <Trash2 size={14} aria-hidden="true" />,
                      onClick: () => onDelete(box.id),
                    }
                  : {},
              ],
            ],
          }}
        >
          <Button
            type="text"
            size="medium"
            loading={isDeleting}
            icon={<MoreHorizontal size={14} aria-hidden="true" />}
          />
        </Dropdown>
      }
    >
      {canManageBox && (
        <Space vertical style={{ width: "100%", marginBottom: 8 }} size={6}>
          <Space.Compact style={{ width: "100%" }}>
            <Input
              placeholder="Dán link vào đây…"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                setUrlError("");
              }}
              onPressEnter={handleAddLink}
              disabled={isAddingLink || isDeleting || authLoading}
              status={urlError ? "error" : ""}
              allowClear
              size="large"
            />
            <Button
              type="primary"
              icon={<Plus size={16} aria-hidden="true" />}
              loading={isAddingLink}
              disabled={!inputUrl.trim() || isDeleting || authLoading}
              onClick={handleAddLink}
              size="large"
            >
              Thêm
            </Button>
          </Space.Compact>
          {urlError && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>
              {urlError}
            </Typography.Text>
          )}
          <Input.TextArea
            placeholder="Mô tả (tuỳ chọn)…"
            value={inputDesc}
            onChange={(e) => setInputDesc(e.target.value)}
            disabled={isAddingLink || isDeleting || authLoading}
            maxLength={200}
            size="large"
            rows={1}
          />
        </Space>
      )}

      {/* Links list */}
      {loadingLinks ? (
        <div style={{ padding: 24, textAlign: "center" }}>
          <Spin />
        </div>
      ) : links.length === 0 ? (
        <Empty
          description="Chưa có link nào"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ margin: "12px 0" }}
        />
      ) : (
        <div>
          {links.map((link) => (
            <LinkItem
              key={link.id}
              link={link}
              boxId={box.id}
              canManageLink={canManageBox}
            />
          ))}
        </div>
      )}
      <Typography.Text
        type="secondary"
        style={{
          display: "block",
          fontSize: 11,
          textAlign: "right",
          marginTop: 8,
        }}
      >
        by {box.createdByName || "Công khai"}
      </Typography.Text>
    </Card>
  );
}
