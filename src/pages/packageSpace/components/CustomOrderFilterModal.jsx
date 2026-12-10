import {
  Button,
  DatePicker,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Typography,
} from "antd";
import { Plus, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import {
  customFilterOperators,
  customOrderFilterFields,
} from "../customOrderFilters";

function createRule() {
  return {
    id: `${Date.now()}-${Math.random()}`,
    field: "product",
    operator: "contains",
    value: "",
  };
}

export default function CustomOrderFilterModal({
  open,
  saving,
  onCancel,
  onSave,
}) {
  const [name, setName] = useState("");
  const [logic, setLogic] = useState("and");
  const [rules, setRules] = useState([createRule()]);

  useEffect(() => {
    if (!open) return;
    setName("");
    setLogic("and");
    setRules([createRule()]);
  }, [open]);

  function updateRule(ruleId, changes) {
    setRules((currentRules) =>
      currentRules.map((rule) =>
        rule.id === ruleId ? { ...rule, ...changes } : rule,
      ),
    );
  }

  function changeField(ruleId, fieldKey) {
    const field = customOrderFilterFields.find(({ key }) => key === fieldKey);
    updateRule(ruleId, {
      field: fieldKey,
      operator: customFilterOperators[field.type][0].value,
      value: "",
    });
  }

  const canSave =
    name.trim() &&
    rules.length > 0 &&
    rules.every((rule) => rule.value != null && rule.value !== "");

  return (
    <Modal
      title="Tạo tag lọc đơn hàng"
      open={open}
      onCancel={onCancel}
      onOk={() => onSave({ name: name.trim(), logic, rules })}
      confirmLoading={saving}
      okText="Lưu tag"
      cancelText="Hủy"
      okButtonProps={{ disabled: !canSave || saving }}
      cancelButtonProps={{ disabled: saving }}
      closable={!saving}
      destroyOnHidden
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Typography.Text strong>Tên tag</Typography.Text>
          <Input
            autoFocus
            maxLength={40}
            placeholder="Ví dụ: Card đồ họa chưa bán"
            value={name}
            onChange={(event) => setName(event.target.value)}
            size="large"
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Typography.Text strong>Điều kiện áp dụng</Typography.Text>
          <Select
            value={logic}
            onChange={setLogic}
            style={{ width: "100%" }}
            options={[
              { value: "and", label: "Thỏa mãn tất cả điều kiện" },
              { value: "or", label: "Thỏa mãn ít nhất một điều kiện" },
            ]}
            size="large"
          />
        </div>
        {rules.map((rule) => {
          const field = customOrderFilterFields.find(
            ({ key }) => key === rule.field,
          );
          const operators = customFilterOperators[field.type];
          return (
            <div
              key={rule.id}
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              <Space.Compact style={{ width: "100%" }}>
                <Select
                  value={rule.field}
                  onChange={(fieldKey) => changeField(rule.id, fieldKey)}
                  options={customOrderFilterFields.map(({ key, label }) => ({
                    value: key,
                    label,
                  }))}
                  aria-label="Trường lọc"
                  size="large"
                />
                <Select
                  value={rule.operator}
                  onChange={(operator) => updateRule(rule.id, { operator })}
                  options={operators}
                  aria-label="Phép so sánh"
                  size="large"
                />
                {field.type === "month" ? (
                  <DatePicker
                    picker="month"
                    format="MM/YYYY"
                    value={rule.value ? dayjs(rule.value) : null}
                    onChange={(date) =>
                      updateRule(rule.id, {
                        value: date?.format("YYYY-MM") ?? "",
                      })
                    }
                    placeholder="Chọn tháng"
                    aria-label="Tháng đặt hàng"
                    size="large"
                  />
                ) : field.type === "select" ? (
                  <Select
                    value={rule.value || undefined}
                    onChange={(value) => updateRule(rule.id, { value })}
                    options={field.options}
                    placeholder="Chọn giá trị"
                    aria-label="Giá trị lọc"
                    size="large"
                  />
                ) : field.type === "number" ? (
                  <InputNumber
                    value={rule.value}
                    onChange={(value) => updateRule(rule.id, { value })}
                    min={0}
                    precision={0}
                    placeholder="Số tiền"
                    aria-label="Giá trị lọc"
                    size="large"
                  />
                ) : (
                  <Input
                    value={rule.value}
                    onChange={(event) =>
                      updateRule(rule.id, { value: event.target.value })
                    }
                    placeholder="Nhập giá trị"
                    aria-label="Giá trị lọc"
                    size="large"
                  />
                )}
              </Space.Compact>
              <Button
                danger
                type="text"
                size="large"
                icon={<Trash2 size={16} aria-hidden="true" />}
                aria-label="Xóa điều kiện"
                disabled={rules.length === 1}
                onClick={() =>
                  setRules((currentRules) =>
                    currentRules.filter(({ id }) => id !== rule.id),
                  )
                }
              />
            </div>
          );
        })}
        <Button
          size="large"
          icon={<Plus size={16} aria-hidden="true" />}
          onClick={() =>
            setRules((currentRules) => [...currentRules, createRule()])
          }
        >
          Thêm điều kiện
        </Button>
      </Space>
    </Modal>
  );
}
