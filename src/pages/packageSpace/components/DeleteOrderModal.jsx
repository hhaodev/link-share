import { Modal, Typography } from "antd";

export default function DeleteOrderModal({
  order,
  deleting,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      title="Xóa đơn hàng"
      open={Boolean(order)}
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
      width={300}
    >
      <Typography.Paragraph>
        Xóa đơn hàng{" "}
        <Typography.Text strong>{order?.trackingNumber}</Typography.Text>. Thao
        tác này không thể hoàn tác.
      </Typography.Paragraph>
    </Modal>
  );
}
