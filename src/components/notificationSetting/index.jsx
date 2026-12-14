import { useState } from "react";
import { Switch } from "antd";
import {
  disableNotification,
  enableNotification,
} from "../../firebase/notification";
import { useUser } from "../../contexts/UserContext";
import useAntMessage from "../../hooks/useAntMessage";

export default function NotificationSettings({
  enabled,
  onChange,
  loadingProps,
}) {
  const message = useAntMessage();
  const user = useUser();
  const [loading, setLoading] = useState(false);

  const handleToggle = async (checked) => {
    try {
      setLoading(true);
      onChange();
      if (checked) {
        await enableNotification(user.uid);
        message.success("Đã bật thông báo");
      } else {
        const revoked = await disableNotification(user.uid);
        if (!revoked) {
          message.warning(
            "Đã ngừng gửi thông báo nhưng chưa thu hồi được token trên thiết bị",
          );
          return;
        }
        message.success("Đã tắt thông báo");
      }
    } catch (error) {
      message.error(error.message || "Không thể thay đổi cài đặt thông báo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Switch
      checked={enabled}
      loading={loading || loadingProps}
      checkedChildren="Bật"
      unCheckedChildren="Tắt"
      aria-label="Cài đặt thông báo"
      onChange={handleToggle}
    />
  );
}
