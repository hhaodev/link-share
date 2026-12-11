import { Alert, Button, Drawer, Space, Spin } from "antd";
import { Bell } from "lucide-react";
import TrackingTimeline from "../../packageTracker/TrackingTimeline";
import TrackingNickname from "../../packageTracker/TrackingNickname";
import { DrawerSizes } from "../../../contants";

export default function TrackingDrawer({
  trackingNumber,
  open,
  loading,
  error,
  result,
  externalTracking,
  onClose,
  renameButton,
  watchlistItems,
  watchlistLoading,
  updatingWatchlistTrackingNumber,
  onToggleWatchlist,
}) {
  const spxTrackingNumber =
    String(trackingNumber || "")
      .match(/\bSPX[A-Z0-9]{8,}\b/i)?.[0]
      .toUpperCase() || "";
  const isWatching = watchlistItems.some(
    (item) =>
      String(item.trackingNumber || "")
        .trim()
        .toUpperCase() === spxTrackingNumber,
  );
  const watchedItem = watchlistItems.find(
    (item) =>
      String(item.trackingNumber || "")
        .trim()
        .toUpperCase() === spxTrackingNumber,
  );
  const updatingWatchlist =
    updatingWatchlistTrackingNumber === spxTrackingNumber;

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
      size={DrawerSizes.large}
      extra={
        <>
          {renameButton}
          {spxTrackingNumber && !externalTracking && (
            <Space
              style={{
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <Button
                type={isWatching ? "primary" : "default"}
                icon={
                  <Bell
                    size={16}
                    fill={isWatching ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                }
                loading={updatingWatchlist || watchlistLoading}
                disabled={watchlistLoading}
                onClick={() =>
                  onToggleWatchlist(
                    spxTrackingNumber,
                    isWatching,
                    result?.checkpoints?.[0],
                  )
                }
              >
                {isWatching ? "Bỏ theo dõi" : "Theo dõi đơn này"}
              </Button>
            </Space>
          )}
        </>
      }
    >
      {spxTrackingNumber && isWatching && !externalTracking && (
        <div style={{ marginBottom: 16 }}>
          <TrackingNickname
            trackingNumber={spxTrackingNumber}
            nickname={watchedItem?.nickname}
          />
        </div>
      )}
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
