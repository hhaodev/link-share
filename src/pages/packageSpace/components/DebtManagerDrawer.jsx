import {
  Alert,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { db } from "../../../firebase";
import useAntMessage from "../../../hooks/useAntMessage";
import useUserCollection from "../../../hooks/useUserCollection";
import { toVND } from "../../../utils/helpers";
import { formatCurrencyInput, parseCurrencyInput } from "../dashboardConfig";
import { DrawerSizes } from "../../../contants";

const debtDirections = [
  { label: "Người khác nợ tôi", value: "receivable" },
  { label: "Tôi nợ người khác", value: "payable" },
];

function getDateValue(value) {
  if (!value) {
    return null;
  }

  const date = dayjs(
    typeof value?.toDate === "function" ? value.toDate() : value,
  );
  return date.isValid() ? date : null;
}

function getDebtDateLabel(value) {
  return getDateValue(value)?.format("DD/MM/YYYY") ?? "—";
}

export default function DebtManagerDrawer({ userId, open, balance, onClose }) {
  const message = useAntMessage();
  const {
    items: debts,
    loading,
    error,
  } = useUserCollection(userId, "debts", "updatedAt");
  const [form] = Form.useForm();
  const [editingDebt, setEditingDebt] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingDebtId, setUpdatingDebtId] = useState(null);
  const [deletingDebtId, setDeletingDebtId] = useState(null);

  const debtTotals = useMemo(
    () =>
      debts.reduce(
        (totals, debt) => {
          if (debt.status === "paid") {
            return totals;
          }

          if (debt.direction === "receivable") {
            totals.receivable += Number(debt.amount) || 0;
          } else {
            totals.payable += Number(debt.amount) || 0;
          }
          return totals;
        },
        { receivable: 0, payable: 0 },
      ),
    [debts],
  );

  function openCreateForm() {
    setEditingDebt(null);
    form.resetFields();
    form.setFieldsValue({
      direction: "receivable",
      date: dayjs(),
      amount: null,
      person: "",
      note: "",
    });
    setFormOpen(true);
  }

  function openEditForm(debt) {
    setEditingDebt(debt);
    form.setFieldsValue({
      person: debt.person ?? "",
      direction: debt.direction ?? "receivable",
      date: getDateValue(debt.date),
      amount: debt.amount ?? null,
      note: debt.note ?? "",
    });
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) {
      return;
    }

    setFormOpen(false);
    setEditingDebt(null);
    form.resetFields();
  }

  async function handleSaveDebt(values) {
    if (!userId) {
      message.error("Không xác định được tài khoản người dùng");
      return;
    }

    setSaving(true);
    const debtData = {
      person: values.person.trim(),
      direction: values.direction,
      date: values.date.format("YYYY-MM-DD"),
      amount: values.amount,
      note: values.note?.trim() || null,
      status: editingDebt?.status ?? "unpaid",
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingDebt) {
        await updateDoc(
          doc(db, "users", userId, "debts", editingDebt.id),
          debtData,
        );
        message.success("Đã cập nhật khoản nợ");
      } else {
        await addDoc(collection(db, "users", userId, "debts"), {
          ...debtData,
          createdAt: serverTimestamp(),
        });
        message.success("Đã thêm khoản nợ");
      }

      closeForm();
    } catch (saveError) {
      console.error("Failed to save debt record:", saveError);
      message.error("Không thể lưu khoản nợ. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleDebtStatus(debt) {
    setUpdatingDebtId(debt.id);
    try {
      await updateDoc(doc(db, "users", userId, "debts", debt.id), {
        status: debt.status === "paid" ? "unpaid" : "paid",
        updatedAt: serverTimestamp(),
      });
      message.success(
        debt.status === "paid"
          ? "Đã đánh dấu chưa thanh toán"
          : "Đã đánh dấu đã thanh toán",
      );
    } catch (updateError) {
      console.error("Failed to update debt status:", updateError);
      message.error("Không thể cập nhật khoản nợ. Vui lòng thử lại.");
    } finally {
      setUpdatingDebtId(null);
    }
  }

  async function handleDeleteDebt(debt) {
    setDeletingDebtId(debt.id);
    try {
      await deleteDoc(doc(db, "users", userId, "debts", debt.id));
      message.success("Đã xóa khoản nợ");
    } catch (deleteError) {
      console.error("Failed to delete debt record:", deleteError);
      message.error("Không thể xóa khoản nợ. Vui lòng thử lại.");
    } finally {
      setDeletingDebtId(null);
    }
  }

  const columns = [
    {
      title: "Ngày",
      dataIndex: "date",
      key: "date",
      render: getDebtDateLabel,
    },
    {
      title: "Người liên quan",
      dataIndex: "person",
      key: "person",
      render: (person, debt) => (
        <div className="package-debt-person">
          <Typography.Text strong>{person}</Typography.Text>
          {debt.note && (
            <Typography.Text type="secondary">{debt.note}</Typography.Text>
          )}
        </div>
      ),
    },
    {
      title: "Chiều nợ",
      dataIndex: "direction",
      key: "direction",
      render: (direction) => (direction === "payable" ? "Tôi nợ" : "Nợ tôi"),
    },
    {
      title: "Số tiền",
      dataIndex: "amount",
      key: "amount",
      render: toVND,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "paid" ? "green" : "orange"}>
          {status === "paid" ? "Đã thanh toán" : "Chưa thanh toán"}
        </Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      render: (_, debt) => (
        <Space size="small" wrap>
          <Button size="small" onClick={() => openEditForm(debt)}>
            Sửa
          </Button>
          <Button
            size="small"
            loading={updatingDebtId === debt.id}
            onClick={() => toggleDebtStatus(debt)}
          >
            {debt.status === "paid" ? "Chưa trả" : "Đã trả"}
          </Button>
          <Popconfirm
            title="Xóa khoản nợ này?"
            okText="Xóa"
            cancelText="Hủy"
            onConfirm={() => handleDeleteDebt(debt)}
          >
            <Button danger size="small" loading={deletingDebtId === debt.id}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Drawer
        title="Ví & quản lý nợ"
        open={open}
        onClose={onClose}
        size={DrawerSizes.extra}
        destroyOnHidden
        extra={
          <Button size="large" type="primary" onClick={openCreateForm}>
            Thêm khoản nợ
          </Button>
        }
      >
        <div className="package-wallet-overview">
          <div className="package-wallet-balance">
            <span>Số dư ví (theo tiền đã thu)</span>
            <strong>{balance}</strong>
          </div>
          <div>
            <span>Người khác nợ tôi</span>
            <strong>{toVND(debtTotals.receivable)}</strong>
          </div>
          <div>
            <span>Tôi nợ người khác</span>
            <strong>{toVND(debtTotals.payable)}</strong>
          </div>
        </div>
        {error && (
          <Alert
            className="package-debt-error"
            type="error"
            showIcon
            message="Không thể tải danh sách khoản nợ"
          />
        )}
        <Table
          className="package-debt-table"
          rowKey="id"
          columns={columns}
          dataSource={debts}
          loading={loading}
          scroll={{ x: "max-content" }}
          pagination={debts.length > 10 ? { pageSize: 10 } : false}
          tableLayout="auto"
          locale={{
            emptyText: "Chưa có khoản nợ nào",
          }}
        />
      </Drawer>
      <Drawer
        title={editingDebt ? "Sửa khoản nợ" : "Thêm khoản nợ"}
        open={formOpen}
        onClose={closeForm}
        closable={!saving}
        keyboard={!saving}
        mask={{ closable: !saving }}
        destroyOnHidden
        size={DrawerSizes.middle}
        footer={
          <div className="package-order-drawer-footer">
            <Button size="large" onClick={closeForm} disabled={saving}>
              Hủy
            </Button>
            <Button
              size="large"
              type="primary"
              onClick={() => form.submit()}
              loading={saving}
            >
              Lưu khoản nợ
            </Button>
          </div>
        }
      >
        <Form
          className="package-debt-form"
          form={form}
          layout="vertical"
          onFinish={handleSaveDebt}
          initialValues={{ direction: "receivable" }}
        >
          <Form.Item
            label="Người liên quan"
            name="person"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Nhập tên người liên quan",
              },
            ]}
          >
            <Input
              size="large"
              maxLength={120}
              placeholder="Tên người liên quan"
            />
          </Form.Item>
          <Form.Item
            label="Chiều khoản nợ"
            name="direction"
            rules={[{ required: true }]}
          >
            <Select size="large" options={debtDirections} />
          </Form.Item>
          <Form.Item
            label="Ngày ghi nợ"
            name="date"
            rules={[{ required: true, message: "Chọn ngày ghi nợ" }]}
          >
            <DatePicker
              className="package-order-date-input"
              format="DD/MM/YYYY"
              placeholder="Chọn ngày"
              size="large"
            />
          </Form.Item>
          <Form.Item
            label="Số tiền"
            name="amount"
            rules={[
              { required: true, message: "Nhập số tiền" },
              { type: "number", min: 1, message: "Số tiền phải lớn hơn 0" },
            ]}
          >
            <InputNumber
              inputMode="numeric"
              className="package-order-amount-input"
              style={{ width: "100%" }}
              min={0}
              precision={0}
              formatter={formatCurrencyInput}
              parser={parseCurrencyInput}
              addonAfter="₫"
              placeholder="0"
              size="large"
            />
          </Form.Item>
          <Form.Item label="Ghi chú" name="note">
            <Input.TextArea size="large" rows={3} maxLength={300} />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
