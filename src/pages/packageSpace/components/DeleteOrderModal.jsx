import { Modal, Typography } from "antd";
import { ModalSizes } from "../../../contants";

export default function DeleteOrderModal({
  order,
  selectedCount = 0,
  deleting,
  onCancel,
  onConfirm,
}) {
  const isBulkDelete = selectedCount > 0;

  return (
    <Modal
      title={isBulkDelete ? "Xóa đơn hàng đã chọn" : "Xóa đơn hàng"}
      open={Boolean(order) || isBulkDelete}
      onCancel={onCancel}
      onOk={onConfirm}
      okText="Xóa"
      cancelText="Hủy"
      okButtonProps={{ danger: true }}
      confirmLoading={deleting}
      closable={!deleting}
      mask={{
        closable: !deleting,
      }}
      keyboard={!deleting}
      centered
      width={ModalSizes.small}
    >
      {isBulkDelete ? (
        <Typography.Paragraph>
          Xóa <Typography.Text strong>{selectedCount} đơn hàng</Typography.Text>{" "}
          đã chọn? Thao tác này không thể hoàn tác.
        </Typography.Paragraph>
      ) : (
        <Typography.Paragraph>
          Xóa đơn hàng{" "}
          <Typography.Text strong>{order?.trackingNumber}</Typography.Text>.
          Thao tác này không thể hoàn tác.
        </Typography.Paragraph>
      )}
    </Modal>
  );
}
