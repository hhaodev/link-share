import { Button, Checkbox, Popover, Typography } from "antd";
import { Columns3 } from "lucide-react";

export default function ColumnConfigFilter({ columns, visibleKeys, onChange }) {
  const configurableColumns =
    columns?.filter(({ key }) => key !== "actions") ?? [];
  const configurableKeys = configurableColumns.map(({ key }) => key);
  const alwaysVisibleKeys = ["product", "actions"];
  const allConfigurableKeysSelected = configurableKeys.every((key) =>
    visibleKeys.includes(key),
  );

  const toggleSelectAll = () => {
    if (allConfigurableKeysSelected) {
      onChange(alwaysVisibleKeys);
    } else {
      onChange([...new Set([...configurableKeys, "actions"])]);
    }
  };
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      content={
        <div className="package-column-config">
          <div className="package-order-filter-heading">
            <Typography.Text strong>Hiển thị cột</Typography.Text>
            <Button type="link" size="small" onClick={toggleSelectAll}>
              {allConfigurableKeysSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
            </Button>
          </div>
          <Checkbox.Group
            className="package-column-config-options"
            value={visibleKeys.filter((key) => key !== "actions")}
            options={configurableColumns.map(({ key, title }) => ({
              label: title,
              value: key,
              disabled: alwaysVisibleKeys.includes(key),
            }))}
            onChange={(keys) =>
              onChange([...new Set([...keys, ...alwaysVisibleKeys])])
            }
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
