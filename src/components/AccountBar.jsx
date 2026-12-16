import {
  Alert,
  Avatar,
  Button,
  Dropdown,
  Modal,
  Space,
  Spin,
  Switch,
  Tag,
  Typography,
} from "antd";
import { signOut } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  Bell,
  CircleAlert,
  Download,
  LogOut,
  Moon,
  SettingsIcon,
  Sun,
  Sunrise,
  Sunset,
  UserRound,
} from "lucide-react";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { ModalSizes } from "../contants";
import { useGlobal } from "../contexts/GlobalContext";
import { useUser, useUserContext } from "../contexts/UserContext";
import { auth, db } from "../firebase";
import {
  disableNotification,
  enableNotification,
} from "../firebase/notification";
import useAntMessage from "../hooks/useAntMessage";
import { useDeviceInfo } from "../hooks/useDeviceInfo";
import { useLocalState } from "../hooks/useLocalState";
import LoginScreen from "./LoginScreen";
import NotificationSettings from "./notificationSetting";
import { ReloadOutlined } from "@ant-design/icons";

function getGreeting(hour, name) {
  if (hour >= 5 && hour < 12) {
    return { text: `Chào buổi sáng, ${name || "bạn"}!`, icon: Sunrise };
  }

  if (hour >= 12 && hour < 18) {
    return { text: `Chào buổi chiều, ${name || "bạn"}!`, icon: Sun };
  }

  if (hour >= 18 && hour < 22) {
    return { text: `Chào buổi tối, ${name || "bạn"}!`, icon: Sunset };
  }

  return { text: `Đêm muộn rồi, ${name || "bạn"}!`, icon: Moon };
}

const AccountBar = forwardRef(function AccountBar(props, ref) {
  const { hideComponent = false, showHello = false } = props;
  const { isMobileView } = useDeviceInfo();
  const message = useAntMessage();
  const user = useUser();
  const {
    installPrompt,
    setInstallPrompt,
    isAppInstalled,
    markAppInstalled,
    setCurrencyUnitGlobal,
    setLoadingCurrency,
  } = useGlobal();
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
  const [currencyUnit, setCurrencyUnit] = useState(null);
  const [savingCurrencyUnitSettings, setSavingCurrencyUnitSettings] =
    useState(false);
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

  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const signingOutRef = useRef(false);

  useEffect(() => {
    const updateTime = () => {
      setCurrentHour(new Date().getHours());
    };

    const interval = setInterval(updateTime, 60 * 1000);

    return () => clearInterval(interval);
  }, []);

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

    const trackingRef = doc(db, "users", userId, "accountSettings", "tracking");

    const currencyRef = doc(
      db,
      "users",
      userId,
      "accountSettings",
      "currencyUnitSettings",
    );

    // Tracking settings
    const unsubscribeTracking = onSnapshot(
      trackingRef,
      (snapshot) => {
        const settings = snapshot.data();
        const deleteWhenDone = settings?.deleteWhenDone !== false;

        setTrackingSettings({
          userId,
          deleteWhenDone,
          error: null,
        });

        if (typeof settings?.deleteWhenDone !== "boolean") {
          setDoc(trackingRef, { deleteWhenDone: true }, { merge: true }).catch(
            (error) => {
              console.error("Failed to initialize tracking settings:", error);
              setTrackingSettings({
                userId,
                deleteWhenDone: true,
                error,
              });
            },
          );
        }
      },
      (error) => {
        console.error("Failed to load tracking settings:", error);
        setTrackingSettings({ userId, deleteWhenDone: false, error });
      },
    );

    // Currency unit settings
    const unsubscribeCurrency = onSnapshot(
      currencyRef,
      (snapshot) => {
        const settings = snapshot.data();
        const currencyUnit = settings?.currencyUnit ?? 1;

        setCurrencyUnit(currencyUnit);

        if (typeof settings?.currencyUnit !== "number") {
          setDoc(currencyRef, { currencyUnit: 1 }, { merge: true }).catch(
            (error) => {
              console.error("Failed to initialize currency settings:", error);
            },
          );
        }
      },
      (error) => {
        console.error("Failed to load currency settings:", error);
      },
    );

    return () => {
      unsubscribeTracking();
      unsubscribeCurrency();
    };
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
  async function handleChangeUnit(int) {
    setSavingCurrencyUnitSettings(true);
    try {
      await setDoc(
        doc(db, "users", user.uid, "accountSettings", "currencyUnitSettings"),
        { currencyUnit: int },
        { merge: true },
      );
      message.success("Lưu thành công");
    } catch (error) {
      console.error("Failed to update tracking settings:", error);
      message.error("Không thể lưu cài đặt.");
    } finally {
      setSavingCurrencyUnitSettings(false);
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
    if (signingOutRef.current) return;

    signingOutRef.current = true;
    setSigningOut(true);
    setDropdownOpen(true);

    try {
      const tokenRevoked = await disableNotification(user.uid);

      if (!tokenRevoked) {
        message.warning(
          "Đã đăng xuất thiết bị khỏi nhận thông báo, nhưng chưa thu hồi được token cục bộ",
        );
      }

      await signOut(auth);
      setSettingsOpen(false);
      setDropdownOpen(false);
    } catch (error) {
      message.error(error.message || "Không thể đăng xuất");
    } finally {
      signingOutRef.current = false;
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

  const handleReloadCurrency = () => {
    window.location.reload();
  };

  return (
    <>
      {showHello &&
        (() => {
          const greeting = getGreeting(currentHour, user?.displayName);
          const GreetingIcon = greeting.icon;

          return (
            <div className="account-greeting">
              <GreetingIcon size={18} strokeWidth={1.8} />
              <span>{greeting.text}</span>
            </div>
          );
        })()}
      {!hideComponent && (
        <div className="tracker-account-card">
          {authLoading ? (
            <div className="tracker-account-loading">
              <Spin />
            </div>
          ) : user ? (
            <>
              <Dropdown
                trigger={["click"]}
                placement={isMobileView ? "top" : "right"}
                open={dropdownOpen}
                onOpenChange={(open) => {
                  if (!open && signingOutRef.current) return;
                  setDropdownOpen(open);
                }}
                menu={{
                  items: [
                    {
                      key: "account-info",
                      disabled: true,
                      label: (
                        <div className="account-dropdown-info">
                          <div className="tracker-account-copy">
                            <div className="tracker-account-name">
                              <Typography.Text strong>
                                {user.displayName}
                              </Typography.Text>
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
                            <Typography.Text type="secondary">
                              {user.email}
                            </Typography.Text>
                          </div>
                        </div>
                      ),
                    },
                    {
                      key: "settings",
                      icon: <SettingsIcon size={16} />,
                      label: "Cài đặt",
                    },
                    {
                      type: "divider",
                    },
                    {
                      key: "logout",
                      danger: true,
                      icon: signingOut ? (
                        <Spin size="small" />
                      ) : (
                        <LogOut size={16} />
                      ),
                      label: signingOut ? "Đang đăng xuất..." : "Đăng xuất",
                      disabled: signingOut,
                    },
                  ],
                  onClick: ({ key }) => {
                    if (key === "settings") {
                      setSettingsOpen(true);
                    }
                    if (key === "logout") {
                      handleSignOut();
                    }
                  },
                }}
              >
                <span className="account-dropdown-trigger">
                  <Avatar
                    src={user.photoURL}
                    icon={<UserRound size={20} />}
                    size={42}
                    className="tracker-account-avatar"
                  />
                </span>
              </Dropdown>
            </>
          ) : (
            <Avatar
              icon={<UserRound size={20} />}
              size={42}
              className="tracker-account-avatar"
              onClick={(e) => {
                setLoginModalOpen(true);
              }}
              style={{ cursor: "pointer" }}
            />
          )}
        </div>
      )}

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
        <Space vertical style={{ width: "100%", padding: "16px 0px 0px 0px" }}>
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
            <Space
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Typography.Text strong>Đơn vị tiền tệ</Typography.Text>
              <div style={{ display: "flex", gap: 4 }}>
                <Button
                  loading={savingCurrencyUnitSettings || currencyUnit === null}
                  icon={<ReloadOutlined />}
                  onClick={() => {
                    handleReloadCurrency();
                  }}
                />
                <Dropdown
                  trigger={["click"]}
                  menu={{
                    selectable: true,
                    selectedKeys: [String(currencyUnit)],
                    items: [
                      { key: "1", label: "1 ₫" },
                      { key: "1000", label: "1.000 ₫" },
                      { key: "1000000", label: "1.000.000 ₫" },
                    ],
                    onClick: ({ key }) => handleChangeUnit(Number(key)),
                  }}
                  loading={savingCurrencyUnitSettings || currencyUnit === null}
                >
                  <Button
                    loading={
                      savingCurrencyUnitSettings || currencyUnit === null
                    }
                  >
                    {currencyUnit?.toLocaleString("vi-VN")} ₫
                  </Button>
                </Dropdown>
              </div>
            </Space>
            <Typography.Paragraph type="secondary">
              Đơn vị tiền tệ của toàn bộ hệ thống. (Giá tiền * đơn vị)
            </Typography.Paragraph>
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
          {/* <Button
            danger
            block
            icon={<LogOut size={16} aria-hidden="true" />}
            loading={signingOut}
            onClick={handleSignOut}
            style={{ padding: "20px 0px" }}
          >
            Đăng xuất
          </Button> */}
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
