import { Alert, Drawer, Spin } from "antd";
import TrackingTimeline from "../../packageTracker/TrackingTimeline";

export default function TrackingDrawer({
  trackingNumber,
  open,
  loading,
  error,
  result,
  onClose,
}) {
  return (
    <Drawer
      title={trackingNumber || "Chi tiết vận đơn"}
      open={open}
      onClose={onClose}
      destroyOnHidden
      size="min(100%, 760px)"
    >
      {loading ? (
        <div style={{ padding: 24, textAlign: "center" }}>
          <Spin />
        </div>
      ) : error ? (
        <Alert type="error" showIcon message={error} />
      ) : result ? (
        <TrackingTimeline
          checkpoints={result.checkpoints ?? []}
          loading={false}
          error={null}
          hasCard={false}
        />
      ) : null}
    </Drawer>
  );
}
