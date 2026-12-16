import { Alert, Button, Input, Modal, Space, Table, Typography } from "antd";
import { Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { parsePastedOrders, readXlsxRows } from "../orderImport";
import { toVND } from "../../../utils/helpers";
import { ModalSizes } from "../../../contants";
import { calculateAdditionalCostAdjustment } from "../dashboardConfig";

const previewColumns = [
  {
    title: "Mã đơn hàng",
    dataIndex: "orderNumber",
    key: "orderNumber",
  },
  {
    title: "Mã vận đơn",
    dataIndex: "trackingNumber",
    key: "trackingNumber",
  },
  {
    title: "Sản phẩm",
    dataIndex: "product",
    key: "product",
  },
  {
    title: "Nhà phân phối",
    dataIndex: "distributor",
    key: "distributor",
  },
  {
    title: "Giá nhập",
    dataIndex: "cost",
    render: (value) => toVND(value),
    key: "cost",
  },
  {
    title: "Giá bán",
    dataIndex: "salePrice",
    render: (value) => toVND(value),
    key: "salePrice",
  },
  {
    title: "Chi phí khác",
    dataIndex: "salePrice",
    render: (_, od) => calculateAdditionalCostAdjustment(od),
    key: "salePrice",
  },
  {
    title: "Người nhận",
    dataIndex: "recipient",
    key: "recipient",
  },
  {
    title: "Nơi nhận",
    dataIndex: "receivedAddress",
    key: "receivedAddress",
  },
];

export default function ImportOrdersModal({ open, saving, onClose, onImport }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef(null);
  const parsed = useMemo(() => parsePastedOrders(text), [text]);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFileError("");
    try {
      if (!file.name.toLocaleLowerCase().endsWith(".xlsx")) {
        throw new Error("Vui lòng chọn tệp .xlsx.");
      }
      setText(await readXlsxRows(file));
      setFileName(file.name);
    } catch (error) {
      console.error("Failed to read order spreadsheet:", error);
      setFileError(
        error instanceof Error
          ? error.message
          : "Không thể đọc tệp Excel. Vui lòng kiểm tra định dạng tệp.",
      );
    }
  }

  async function handleImport() {
    const shouldClose = await onImport(parsed.orders);
    if (shouldClose) {
      setText("");
      setFileName("");
      setFileError("");
      onClose();
    }
  }

  function handleClose() {
    if (saving) return;
    setText("");
    setFileName("");
    setFileError("");
    onClose();
  }

  return (
    <Modal
      title="Nhập nhiều đơn hàng từ Excel"
      open={open}
      onCancel={handleClose}
      closable={!saving}
      mask={{ closable: !saving }}
      keyboard={!saving}
      width={ModalSizes.extra}
      centered
      footer={[
        <Button key="cancel" onClick={handleClose} disabled={saving}>
          Hủy
        </Button>,
        <Button
          key="import"
          type="primary"
          loading={saving}
          disabled={!parsed.orders.length || parsed.errors.length > 0}
          onClick={handleImport}
        >
          Nhập {parsed.orders.length} đơn hàng
        </Button>,
      ]}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx"
        onChange={handleFileChange}
        hidden
        disabled={saving}
      />
      <Space vertical size="middle" style={{ width: "100%" }}>
        <Typography.Paragraph style={{ marginBottom: 0 }}>
          Sao chép các ô trong Excel rồi dán vào đây. Dữ liệu gồm 6 cột theo thứ
          tự: Mã đơn hàng, Mã vận đơn, Sản phẩm, Nhà phân phối, Giá nhập, Giá
          bán, Chi phí khác, Người nhận, Nơi nhận hàng. Có thể dán kèm hàng tiêu
          đề. Khi nhập tay, ngăn cột bằng dấu | hoặc 2 dấu cách.
        </Typography.Paragraph>

        <Space>
          <Button
            icon={<Upload size={16} aria-hidden="true" />}
            onClick={() => fileInputRef.current?.click()}
            disabled={saving}
          >
            Chọn tệp Excel (.xlsx)
          </Button>
          {fileName && (
            <Typography.Text type="secondary">{fileName}</Typography.Text>
          )}
        </Space>
        {fileError && <Alert type="error" showIcon message={fileError} />}
        <Input.TextArea
          autoFocus
          autoSize={{ minRows: 6, maxRows: 12 }}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setFileName("");
            setFileError("");
          }}
          size="large"
          placeholder="Mã đơn hàng, Mã vận đơn, Sản phẩm, Nhà phân phối, Giá nhập, Giá bán, Chi phí khác, Người nhận, Nơi nhận hàng"
          aria-label="Dữ liệu đơn hàng sao chép từ Excel"
          disabled={saving}
        />
        {(text || parsed.errors.length > 0) && (
          <Alert
            type={parsed.errors.length ? "error" : "success"}
            showIcon
            message={
              parsed.errors.length
                ? `Tìm thấy ${parsed.errors.length} lỗi. Hãy sửa dữ liệu trước khi nhập.`
                : `Đã nhận diện ${parsed.orders.length} đơn hàng${parsed.headerDetected ? " (có hàng tiêu đề)" : ""}.`
            }
            description={
              parsed.errors.length ? (
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {parsed.errors.slice(0, 10).map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                  {parsed.errors.length > 10 && (
                    <li>Còn {parsed.errors.length - 10} lỗi khác.</li>
                  )}
                </ul>
              ) : null
            }
          />
        )}
        {parsed.orders.length > 0 && (
          <Table
            size="small"
            pagination={false}
            rowKey={(_, index) => index}
            columns={previewColumns}
            dataSource={parsed.orders}
            scroll={{ x: "max-content", y: "500px" }}
          />
        )}
      </Space>
    </Modal>
  );
}
