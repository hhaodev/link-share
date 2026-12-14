import {
  Button,
  DatePicker,
  Drawer,
  Input,
  InputNumber,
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
import { DrawerSizes } from "../../../contants";

function createRule() {
  return {
    id: `${Date.now()}-${Math.random()}`,
    field: "product",
    operator: "contains",
    value: "",
  };
}

export default function CustomOrderFilterDrawer({
  open,
  filter,
  saving,
  onCancel,
  onSave,
}) {
  const [name, setName] = useState("");
  const [logic, setLogic] = useState("and");
  const [rules, setRules] = useState([createRule()]);

  useEffect(() => {
    if (!open) return;
    setName(filter?.name ?? "");
    setLogic(filter?.logic ?? "and");
    setRules(
      filter?.rules?.length
        ? filter.rules.map((rule) => ({ ...rule }))
        : [createRule()],
    );
  }, [filter, open]);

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
    <Drawer
      title={filter ? "Sửa tag lọc đơn hàng" : "Tạo tag lọc đơn hàng"}
      open={open}
      onClose={onCancel}
      size={DrawerSizes.middle}
      closable={!saving}
      mask={{ closable: !saving }}
      keyboard={!saving}
      destroyOnHidden
      footer={
        <Space style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button size="large" onClick={onCancel} disabled={saving}>
            Hủy
          </Button>
          <Button
            type="primary"
            size="large"
            onClick={() =>
              onSave({ name: name.trim(), logic, rules }, filter?.id)
            }
            loading={saving}
            disabled={!canSave || saving}
          >
            {filter ? "Lưu thay đổi" : "Lưu tag"}
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Typography.Text strong>Tên tag</Typography.Text>
          <Input
            style={{ width: "100%" }}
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
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                width: "100%",
                border: "1px solid var(--app-border-subtle)",
                borderRadius: 24,
                padding: `16px ${rules.length > 1 ? "4px" : "16px"} 16px 16px`,
              }}
            >
              <Space
                vertical
                style={{
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <Select
                  style={{ width: "100%" }}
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
                  style={{ width: "100%" }}
                  value={rule.operator}
                  onChange={(operator) => updateRule(rule.id, { operator })}
                  options={operators}
                  aria-label="Phép so sánh"
                  size="large"
                />
                {field.type === "month" ? (
                  <DatePicker
                    style={{ width: "100%" }}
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
                    style={{ width: "100%" }}
                    value={rule.value || undefined}
                    onChange={(value) => updateRule(rule.id, { value })}
                    options={field.options}
                    placeholder="Chọn giá trị"
                    aria-label="Giá trị lọc"
                    size="large"
                  />
                ) : field.type === "number" ? (
                  <InputNumber
                    style={{ width: "100%" }}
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
                    style={{ width: "100%" }}
                    value={rule.value}
                    onChange={(event) =>
                      updateRule(rule.id, { value: event.target.value })
                    }
                    placeholder="Nhập giá trị"
                    aria-label="Giá trị lọc"
                    size="large"
                  />
                )}
              </Space>
              {rules?.length > 1 && (
                <Button
                  danger
                  type="text"
                  size="large"
                  icon={<Trash2 size={16} aria-hidden="true" />}
                  aria-label="Xóa điều kiện"
                  onClick={() =>
                    setRules((currentRules) =>
                      currentRules.filter(({ id }) => id !== rule.id),
                    )
                  }
                />
              )}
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
    </Drawer>
  );
}
