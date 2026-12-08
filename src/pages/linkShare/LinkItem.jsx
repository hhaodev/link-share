import { useState } from "react";
import { Button, Input, Modal, QRCode, Space, Typography } from "antd";
import { Check, Copy, Pencil, Share2, Trash2, X } from "lucide-react";
import { deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import useAntMessage from "../../hooks/useAntMessage";
import { getDomain, isValidUrl, timeAgo } from "../../utils/helpers";

export default function LinkItem({ link, boxId, canManageLink }) {
  const message = useAntMessage();
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [url, setUrl] = useState(link.url);
  const [description, setDescription] = useState(link.description || "");
  const [shareOpen, setShareOpen] = useState(false);

  async function handleSave() {
    if (!canManageLink) return;
    const trimmedUrl = url.trim();
    if (!isValidUrl(trimmedUrl)) {
      message.error("URL không hợp lệ (cần bắt đầu bằng http/https)");
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "boxes", boxId, "links", link.id), {
        url: trimmedUrl,
        description: description.trim(),
      });
      setEditing(false);
      message.success("Đã cập nhật link");
    } catch (error) {
      console.error("Failed to update link:", error);
      message.error("Không thể cập nhật link. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setUrl(link.url);
    setDescription(link.description || "");
    setEditing(false);
  }

  async function handleDelete() {
    if (!canManageLink) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, "boxes", boxId, "links", link.id));
    } catch (err) {
      console.error("Failed to delete link:", err);
      message.error("Không thể xóa link. Vui lòng thử lại.");
      setDeleting(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator?.clipboard?.writeText(link.url);
      message.success("Đã sao chép link");
    } catch (error) {
      console.error("Failed to copy link:", error);
      message.error("Không thể sao chép link");
    }
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "7px 0px",
        opacity: deleting ? 0.4 : 1,
        transition: "opacity 0.2s",
      }}
    >
      <div className="link-favicon">
        <img
          src={`https://www.google.com/s2/favicons?sz=32&domain=${getDomain(link.url)}`}
          alt=""
          width="16"
          height="16"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      </div>

      {editing ? (
        <Space vertical size={4} style={{ flex: 1 }}>
          <Input
            size="large"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-label="Địa chỉ link"
            disabled={saving}
          />
          <Input.TextArea
            size="large"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-label="Mô tả link"
            maxLength={120}
            disabled={saving}
            rows={1}
          />
        </Space>
      ) : (
        <div className="link-info">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-share-qr-url"
            onClick={(e) => e.stopPropagation()}
          >
            {link.url}
          </a>
          {link.description && (
            <span className="link-desc">{link.description}</span>
          )}
        </div>
      )}

      <Space size={2}>
        {canManageLink &&
          (editing ? (
            <>
              <Button
                type="text"
                icon={<Check size={16} aria-hidden="true" />}
                loading={saving}
                onClick={handleSave}
                aria-label="Lưu thay đổi"
              />
              <Button
                type="text"
                icon={<X size={16} aria-hidden="true" />}
                disabled={saving}
                onClick={cancelEdit}
                aria-label="Hủy sửa"
              />
            </>
          ) : (
            <>
              <Typography.Text
                type="secondary"
                style={{ fontSize: 11, flexShrink: 0 }}
              >
                {timeAgo(link.createdAt?.toDate())}
              </Typography.Text>
              <Button
                type="text"
                icon={<Share2 size={16} aria-hidden="true" />}
                onClick={() => setShareOpen(true)}
                aria-label="Chia sẻ link bằng QR"
              />
              <Button
                type="text"
                icon={<Pencil size={16} aria-hidden="true" />}
                disabled={deleting}
                onClick={() => setEditing(true)}
                aria-label="Sửa link"
              />
              <Button
                type="text"
                danger
                icon={<Trash2 size={16} aria-hidden="true" />}
                loading={deleting}
                disabled={editing}
                onClick={handleDelete}
                aria-label="Xóa"
              />
            </>
          ))}
      </Space>
      <Modal
        title="Chia sẻ link"
        open={shareOpen}
        onCancel={() => setShareOpen(false)}
        footer={null}
        centered
        width="min(300px, calc(100vw - 32px))"
        styles={{
          body: { width: "100%", maxWidth: "100%", overflow: "hidden" },
        }}
      >
        <div className="link-share-qr-modal">
          <div className="link-share-qr">
            <QRCode
              value={link.url}
              size={256}
              bordered={false}
              style={{ width: "100%", height: "100%", aspectRatio: "1 / 1" }}
            />
          </div>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-share-qr-url"
            title={link.url}
            style={{
              display: "block",
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              boxSizing: "border-box",
              overflow: "hidden",
              textAlign: "center",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {link.url}
          </a>
          <Button
            icon={<Copy size={16} aria-hidden="true" />}
            onClick={handleCopy}
          >
            Sao chép link
          </Button>
        </div>
      </Modal>
    </div>
  );
}
