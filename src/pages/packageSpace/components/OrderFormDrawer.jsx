import {
  AutoComplete,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  Typography,
} from "antd";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useRef } from "react";
import {
  formatCurrencyInput,
  parseCurrencyInput,
  orderStatusOptions,
  paymentStatusOptions,
} from "../dashboardConfig";
import dayjs from "dayjs";
import { DrawerSizes } from "../../../contants";

const suggestionFields = [
  "product",
  "distributor",
  "recipient",
  "phone",
  "receivedAddress",
];

function getSuggestionOptions(orders) {
  return Object.fromEntries(
    suggestionFields.map((field) => {
      const values = new Map();
      orders.forEach((order) => {
        const value = String(order?.[field] ?? "").trim();
        const key = value.toLocaleLowerCase();
        if (value && !values.has(key)) {
          values.set(key, value);
        }
      });
      return [field, [...values.values()].map((value) => ({ value }))];
    }),
  );
}

function SuggestedInput({
  options,
  value,
  onChange,
  onValueChange,
  ...inputProps
}) {
  return (
    <AutoComplete
      options={options}
      value={value}
      onChange={(nextValue) => {
        onChange?.(nextValue);
        onValueChange?.(nextValue);
      }}
      showSearch={{
        filterOption: (inputValue, option) => {
          return option?.value
            .toLocaleLowerCase()
            .includes(inputValue.toLocaleLowerCase());
        },
      }}
    >
      <Input {...inputProps} />
    </AutoComplete>
  );
}

function CostOperatorToggle({ value = "+", onChange, index }) {
  const isSubtraction = value === "-";

  return (
    <Button
      className="package-order-cost-operator"
      htmlType="button"
      size="large"
      type="default"
      aria-label={`Đổi phép tính chi phí ${index + 1}`}
      aria-pressed={isSubtraction}
      onClick={() => onChange?.(isSubtraction ? "+" : "-")}
    >
      <span className="package-order-cost-operator-symbol">
        {isSubtraction ? "−" : "+"}
      </span>
    </Button>
  );
}

function preventNonNumericInput(event) {
  if (
    event.key.length === 1 &&
    !/\d/.test(event.key) &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    event.preventDefault();
  }
}

export default function OrderFormDrawer({
  form,
  open,
  editingOrder,
  orders = [],
  saving,
  onClose,
  onSave,
}) {
  const suggestions = useMemo(() => getSuggestionOptions(orders), [orders]);
  const phoneByRecipient = useMemo(() => {
    const phones = new Map();
    orders.forEach((order) => {
      const recipient = String(order?.recipient ?? "")
        .trim()
        .toLocaleLowerCase();
      const phone = String(order?.phone ?? "").trim();
      if (recipient && phone && !phones.has(recipient)) {
        phones.set(recipient, phone);
      }
    });
    return phones;
  }, [orders]);
  const autoFilledPhone = useRef("");

  function handleRecipientChange(value) {
    const recipient = String(value ?? "")
      .trim()
      .toLocaleLowerCase();
    const matchingPhone = phoneByRecipient.get(recipient);
    if (matchingPhone) {
      form.setFieldValue("phone", matchingPhone);
      autoFilledPhone.current = matchingPhone;
      return;
    }

    if (
      autoFilledPhone.current &&
      form.getFieldValue("phone") === autoFilledPhone.current
    ) {
      form.setFieldValue("phone", "");
    }
    autoFilledPhone.current = "";
  }

  return (
    <Drawer
      title={editingOrder ? "Chỉnh sửa đơn hàng" : "Thêm đơn hàng"}
      open={open}
      onClose={onClose}
      size={DrawerSizes.large}
      closable={!saving}
      mask={{
        closable: !saving,
      }}
      keyboard={!saving}
      destroyOnHidden
      footer={
        <div className="package-order-drawer-footer">
          <Button size="large" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button
            size="large"
            type="primary"
            onClick={() => form.submit()}
            loading={saving}
          >
            Lưu đơn hàng
          </Button>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onSave}
        initialValues={{
          orderStatus: "Đang chuẩn bị",
          paymentStatus: "Chưa thu tiền",
          otherFees: [],
          orderDate: dayjs(),
        }}
      >
        <div className="package-order-form-grid">
          <Form.Item
            label="Mã vận đơn"
            name="trackingNumber"
            normalize={(value) => value?.toUpperCase()}
          >
            <Input placeholder="Mã vận đơn" maxLength={100} size="large" />
          </Form.Item>
          <Form.Item
            label="Mã đơn hàng"
            name="orderNumber"
            normalize={(value) => value?.toUpperCase()}
          >
            <Input placeholder="Mã đơn hàng" maxLength={100} size="large" />
          </Form.Item>
          <Form.Item
            // className="package-order-form-wide"
            label="Sản phẩm"
            name="product"
          >
            <SuggestedInput
              options={suggestions.product}
              placeholder="Sản phẩm"
              maxLength={200}
              size="large"
            />
          </Form.Item>
          <Form.Item
            // className="package-order-form-wide"
            label="Nhà phân phối"
            name="distributor"
          >
            <SuggestedInput
              options={suggestions.distributor}
              placeholder="Nhà phân phối"
              maxLength={100}
              size="large"
            />
          </Form.Item>
          <Form.Item label="Trạng thái đơn hàng" name="orderStatus">
            <Select
              options={orderStatusOptions}
              size="large"
              onChange={(status) => {
                if (status === "Đã bán ra") {
                  form.setFieldValue("saleDate", dayjs());
                }
                if (status === "Đã nhận kho") {
                  form.setFieldValue("receivedDate", dayjs());
                }
              }}
            />
          </Form.Item>
          <Form.Item label="Trạng thái thu tiền" name="paymentStatus">
            <Select options={paymentStatusOptions} size="large" />
          </Form.Item>
          <Form.Item label="Giá vốn" name="cost">
            <InputNumber
              className="package-order-amount-input"
              min={0}
              precision={0}
              placeholder="0"
              addonAfter="₫"
              formatter={formatCurrencyInput}
              parser={parseCurrencyInput}
              size="large"
              inputMode="numeric"
              onKeyDown={preventNonNumericInput}
            />
          </Form.Item>
          <Form.Item label="Giá thu" name="salePrice">
            <InputNumber
              className="package-order-amount-input"
              min={0}
              precision={0}
              placeholder="0"
              addonAfter="₫"
              formatter={formatCurrencyInput}
              parser={parseCurrencyInput}
              size="large"
              inputMode="numeric"
              onKeyDown={preventNonNumericInput}
            />
          </Form.Item>
          <div className="package-order-extra-cost-section package-order-form-wide">
            <div className="package-order-extra-cost-heading">
              <Typography.Text strong>Chi phí khác</Typography.Text>
            </div>
            <Form.List name="otherFees">
              {(fields, { add, remove }) => (
                <div className="package-order-extra-cost-list">
                  {fields.map((field, index) => (
                    <div
                      className="package-order-extra-cost-row"
                      key={field.key}
                    >
                      <div className="package-order-extra-cost">
                        <Form.Item name={[field.name, "operator"]} noStyle>
                          <CostOperatorToggle index={index} />
                        </Form.Item>
                        <Form.Item name={[field.name, "amount"]} noStyle>
                          <InputNumber
                            className="package-order-amount-input"
                            min={0}
                            precision={0}
                            placeholder="Số tiền"
                            addonAfter="₫"
                            formatter={formatCurrencyInput}
                            parser={parseCurrencyInput}
                            size="large"
                            aria-label={`Số tiền chi phí ${index + 1}`}
                            inputMode="numeric"
                            onKeyDown={preventNonNumericInput}
                          />
                        </Form.Item>
                      </div>
                      <Button
                        type="text"
                        danger
                        icon={<Trash2 size={16} aria-hidden="true" />}
                        aria-label={`Xóa chi phí ${index + 1}`}
                        onClick={() => remove(field.name)}
                      />
                    </div>
                  ))}
                  <Button
                    className="package-order-add-cost"
                    icon={<Plus size={16} aria-hidden="true" />}
                    onClick={() => add({ operator: "+", amount: null })}
                  >
                    Thêm chi phí khác
                  </Button>
                </div>
              )}
            </Form.List>
          </div>
          <Form.Item label="Người nhận" name="recipient">
            <SuggestedInput
              options={suggestions.recipient}
              onValueChange={handleRecipientChange}
              placeholder="Tên người nhận"
              maxLength={120}
              size="large"
            />
          </Form.Item>
          <Form.Item label="Số điện thoại" name="phone">
            <SuggestedInput
              options={suggestions.phone}
              placeholder="Số điện thoại người nhận"
              maxLength={30}
              size="large"
              type="tel"
            />
          </Form.Item>
          <Form.Item
            className="package-order-form-wide"
            label="Địa chỉ nhận hàng"
            name="receivedAddress"
          >
            <SuggestedInput
              options={suggestions.receivedAddress}
              placeholder="Địa chỉ nhận hàng"
              size="large"
            />
          </Form.Item>
          <Form.Item label="Ngày đặt hàng" name="orderDate">
            <DatePicker
              className="package-order-date-input"
              placeholder="Chọn ngày đặt hàng"
              format="DD/MM/YYYY"
              size="large"
            />
          </Form.Item>
          <Form.Item label="Ngày nhận hàng" name="receivedDate">
            <DatePicker
              className="package-order-date-input"
              placeholder="Chọn ngày nhận hàng"
              format="DD/MM/YYYY"
              size="large"
            />
          </Form.Item>
          <Form.Item label="Ngày bán hàng" name="saleDate">
            <DatePicker
              className="package-order-date-input"
              placeholder="Chọn ngày bán hàng"
              format="DD/MM/YYYY"
              size="large"
            />
          </Form.Item>
        </div>
      </Form>
    </Drawer>
  );
}
