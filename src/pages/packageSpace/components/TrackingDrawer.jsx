import { Alert, Drawer, Spin } from "antd";
import TrackingTimeline from "../../packageTracker/TrackingTimeline";

export default function TrackingDrawer({
  trackingNumber,
  open,
  loading,
  error,
  result,
  externalTracking,
  onClose,
}) {
  return (
    <Drawer
      title={
        externalTracking
          ? `${externalTracking.provider} - ${trackingNumber}`
          : trackingNumber || "Chi tiết vận đơn"
      }
      open={open}
      onClose={onClose}
      destroyOnHidden
      size="min(100%, 760px)"
    >
      {externalTracking ? (
        <iframe
          src={externalTracking.url}
          title={`Tra cứu ${externalTracking.provider} ${trackingNumber}`}
          referrerPolicy="no-referrer"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            border: 0,
            borderRadius: 8,
          }}
        />
      ) : loading ? (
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
