import { Button, Checkbox, Popover, Typography } from "antd";
import { Columns3 } from "lucide-react";

export default function ColumnConfigFilter({ columns, visibleKeys, onChange }) {
  const allKeys = columns?.map(({ key }) => key);
  const disabledKey = ["product", "actions"];
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      content={
        <div className="package-column-config">
          <div className="package-order-filter-heading">
            <Typography.Text strong>Hiển thị cột</Typography.Text>
            <Button type="link" size="small" onClick={() => onChange(allKeys)}>
              Hiện tất cả
            </Button>
          </div>
          <Checkbox.Group
            className="package-column-config-options"
            value={visibleKeys}
            options={columns?.map(({ key, title }) => ({
              label: title,
              value: key,
              disabled: disabledKey.includes(key),
            }))}
            onChange={onChange}
          />
        </div>
      }
    >
      <Button
        icon={<Columns3 size={16} aria-hidden="true" />}
        size="large"
        aria-label="Cấu hình cột hiển thị"
      />
    </Popover>
  );
}
