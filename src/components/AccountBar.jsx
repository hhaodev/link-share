import {
  Alert,
  Avatar,
  Button,
  Modal,
  Space,
  Spin,
  Switch,
  Tag,
  Typography,
} from "antd";
import { Bell, CircleAlert, Download, LogOut, Settings } from "lucide-react";
import { signOut } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import NotificationSettings from "./notificationSetting";
import { useGlobal } from "../contexts/GlobalContext";
import { useUser, useUserContext } from "../contexts/UserContext";
import { auth, db } from "../firebase";
import useAntMessage from "../hooks/useAntMessage";
import {
  disableNotification,
  enableNotification,
} from "../firebase/notification";
import { useLocalState } from "../hooks/useLocalState";
import LoginScreen from "./LoginScreen";
import { ModalSizes } from "../contants";

const AccountBar = forwardRef(function AccountBar(props, ref) {
  const {
    titleLoggedOut = "Lưu đơn và nhận thông báo",
    descLoggedOut = "Đăng nhập để sử nhận thông báo.",
  } = props;
  const message = useAntMessage();
  const user = useUser();
  const { installPrompt, setInstallPrompt, isAppInstalled, markAppInstalled } =
    useGlobal();
  const { authLoading, notificationData, setNotificationsEnabled } =
    useUserContext();
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [enablingNotifications, setEnablingNotifications] = useState(false);
  const [
    dismissedNotificationPromptUserId,
    setDismissedNotificationPromptUserId,
  ] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [showInstallInstructions, setShowInstallInstructions] = useState(false);
  const [trackingSettings, setTrackingSettings] = useState(null);
  const [savingTrackingSettings, setSavingTrackingSettings] = useState(false);
  const [shouldShowNotificationPrompt, setShouldShowNotificationPrompt] =
    useLocalState("shouldShowNotificationPrompt", true);

  const notificationPromptOpen = Boolean(
    user?.uid &&
    notificationData?.enabled === false &&
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission !== "denied" &&
    dismissedNotificationPromptUserId !== user.uid &&
    shouldShowNotificationPrompt,
  );

  useImperativeHandle(ref, () => ({
    openLogin: () => setLoginModalOpen(true),
    closeLogin: () => setLoginModalOpen(false),

    openSettings: () => setSettingsOpen(true),
    closeSettings: () => setSettingsOpen(false),

    getUser: () => user,
  }));

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }

    const userId = user.uid;
    return onSnapshot(
      doc(db, "users", userId, "accountSettings", "tracking"),
      (snapshot) => {
        const settings = snapshot.data();
        const deleteWhenDone = settings?.deleteWhenDone !== false;
        setTrackingSettings({
          userId,
          deleteWhenDone,
          error: null,
        });

        if (typeof settings?.deleteWhenDone !== "boolean") {
          setDoc(
            doc(db, "users", userId, "accountSettings", "tracking"),
            { deleteWhenDone: true },
            { merge: true },
          ).catch((error) => {
            console.error("Failed to initialize tracking settings:", error);
            setTrackingSettings({
              userId,
              deleteWhenDone: true,
              error,
            });
          });
        }
      },
      (error) => {
        console.error("Failed to load tracking settings:", error);
        setTrackingSettings({ userId, deleteWhenDone: false, error });
      },
    );
  }, [user?.uid]);

  async function handleDeleteWhenDoneChange(checked) {
    setSavingTrackingSettings(true);
    try {
      await setDoc(
        doc(db, "users", user.uid, "accountSettings", "tracking"),
        { deleteWhenDone: checked },
        { merge: true },
      );
      message.success(checked ? "Bật thành công" : "Tắt thành công");
    } catch (error) {
      console.error("Failed to update tracking settings:", error);
      message.error("Không thể lưu cài đặt.");
    } finally {
      setSavingTrackingSettings(false);
    }
  }

  async function handleInstallApp() {
    if (!installPrompt) {
      setShowInstallInstructions(true);
      return;
    }

    try {
      const promptEvent = installPrompt;
      setInstallPrompt(null);
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") {
        markAppInstalled();
      }
    } catch (error) {
      message.error(error.message || "Không thể cài đặt ứng dụng");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const tokenRevoked = await disableNotification(user.uid);
      if (!tokenRevoked) {
        message.warning(
          "Đã đăng xuất thiết bị khỏi nhận thông báo, nhưng chưa thu hồi được token cục bộ",
        );
      }
      await signOut(auth);
      setSettingsOpen(false);
    } catch (error) {
      message.error(error.message || "Không thể đăng xuất");
    } finally {
      setSigningOut(false);
    }
  }

  function dismissNotificationPrompt() {
    setDismissedNotificationPromptUserId(user?.uid);
    setShouldShowNotificationPrompt(false);
  }

  async function handleEnableNotifications() {
    setEnablingNotifications(true);
    try {
      await enableNotification(user.uid);
      setNotificationsEnabled(true);
      message.success("Đã bật thông báo");
      setShouldShowNotificationPrompt(false);
    } catch (error) {
      message.error(error.message || "Không thể bật thông báo");
      if ("Notification" in window && Notification.permission === "denied") {
        dismissNotificationPrompt();
      }
    } finally {
      setEnablingNotifications(false);
    }
  }

  return (
    <>
      <div className="tracker-account-card">
        {authLoading ? (
          <div className="tracker-account-loading">
            <Spin />
          </div>
        ) : user ? (
          <>
            <Avatar
              src={user.photoURL}
              size={42}
              className="tracker-account-avatar"
            />
            <div className="tracker-account-copy">
              <div className="tracker-account-name">
                <Typography.Text strong>{user.displayName}</Typography.Text>
                {notificationData === null ? (
                  notificationData?.error ? (
                    <Tag color="red">Không rõ trạng thái</Tag>
                  ) : (
                    <Spin size="small" />
                  )
                ) : (
                  notificationData?.enabled && (
                    <Bell size={16} aria-hidden="true" />
                  )
                )}
              </div>
              <Typography.Text type="secondary">{user.email}</Typography.Text>
            </div>
            <Button
              className="tracker-settings-button"
              icon={<Settings size={16} aria-hidden="true" />}
              aria-label="Cài đặt tài khoản"
              onClick={() => setSettingsOpen(true)}
            />
          </>
        ) : (
          <>
            <div className="tracker-account-copy">
              <Typography.Text strong>{titleLoggedOut}</Typography.Text>
              <Typography.Text type="secondary">
                {descLoggedOut}
              </Typography.Text>
            </div>
            <Button
              className="tracker-login-button"
              onClick={() => setLoginModalOpen(true)}
            >
              Đăng nhập
            </Button>
          </>
        )}
      </div>

      <Modal
        title="Space Tool"
        open={notificationPromptOpen}
        footer={null}
        onCancel={dismissNotificationPrompt}
        centered
        width={ModalSizes.small}
      >
        <Typography.Paragraph>
          Cho phép Space Tool gửi thông báo cho bạn?
        </Typography.Paragraph>
        <Space
          style={{
            width: "100%",
            justifyContent: "flex-end",
          }}
        >
          <Button onClick={dismissNotificationPrompt}>Để sau</Button>
          <Button
            type="primary"
            loading={enablingNotifications}
            onClick={handleEnableNotifications}
          >
            Cho phép
          </Button>
        </Space>
      </Modal>

      <Modal
        title="Cài đặt"
        open={settingsOpen}
        footer={null}
        onCancel={() => setSettingsOpen(false)}
        destroyOnHidden
        centered
        width={ModalSizes.small}
      >
        <Space vertical style={{ width: "100%", padding: "16px 0px" }}>
          <div>
            <Space
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Typography.Text strong>Thông báo</Typography.Text>
              <NotificationSettings
                enabled={notificationData?.enabled}
                onChange={() => setShouldShowNotificationPrompt(false)}
                loadingProps={notificationData === null}
              />
            </Space>
            <Typography.Paragraph type="secondary">
              Nhận thông báo khi trạng thái đơn hàng được cập nhật.
            </Typography.Paragraph>
            <Space
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Typography.Text strong>
                Ngưng theo dõi khi hoàn tất
              </Typography.Text>
              <Switch
                checked={trackingSettings?.deleteWhenDone}
                loading={savingTrackingSettings || trackingSettings === null}
                disabled={Boolean(trackingSettings?.error)}
                checkedChildren="Bật"
                unCheckedChildren="Tắt"
                aria-label="Cài đặt ngưng theo dõi khi hoàn tất đơn hàng"
                onChange={handleDeleteWhenDoneChange}
              />
            </Space>
            <Typography.Paragraph type="secondary">
              Tự động bỏ đơn khỏi danh sách theo dõi khi đơn hàng giao thành
              công.
            </Typography.Paragraph>
            {trackingSettings?.error && (
              <Typography.Text type="danger">
                Không thể tải cài đặt theo dõi.
              </Typography.Text>
            )}
          </div>
          {!isAppInstalled && (
            <div>
              <Button
                block
                icon={<Download size={16} aria-hidden="true" />}
                onClick={handleInstallApp}
                style={{ padding: "20px 0px" }}
              >
                Thêm vào màn hình chính
              </Button>
              {showInstallInstructions && (
                <Alert
                  type="info"
                  icon={<CircleAlert size={16} aria-hidden="true" />}
                  style={{ marginTop: 12 }}
                  closable
                  onClose={() => setShowInstallInstructions(false)}
                  description={
                    /iPhone|iPad|iPod/i.test(navigator.userAgent)
                      ? 'Trong Safari, nhấn nút Chia sẻ rồi chọn "Thêm vào màn hình chính".'
                      : 'Mở menu của trình duyệt rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".'
                  }
                />
              )}
            </div>
          )}
          <Button
            danger
            block
            icon={<LogOut size={16} aria-hidden="true" />}
            loading={signingOut}
            onClick={handleSignOut}
            style={{ padding: "20px 0px" }}
          >
            Đăng xuất
          </Button>
        </Space>
      </Modal>
      <Modal
        open={loginModalOpen}
        footer={null}
        onCancel={() => setLoginModalOpen(false)}
        destroyOnHidden
        centered
        width={ModalSizes.small}
      >
        <LoginScreen
          onSuccess={() => {
            setLoginModalOpen(false);
            setShouldShowNotificationPrompt(true);
          }}
        />
      </Modal>
    </>
  );
});

export default AccountBar;
