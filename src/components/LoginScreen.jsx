import { useState } from "react";
import { Alert, Button, Card, Space, Typography } from "antd";
import { signInWithPopup } from "firebase/auth";
import { CircleAlert, LogIn } from "lucide-react";
import { auth, googleProvider } from "../firebase";

const { Title, Paragraph } = Typography;

export default function LoginScreen({
  onSuccess,
  title = "Space Tool",
  description = "Đăng nhập để quản lý mã vận đơn, xem lịch sử và nhận thông báo mới nhất.",
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignIn() {
    setLoading(true);
    setError("");

    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
    } catch (signInError) {
      if (signInError.code !== "auth/popup-closed-by-user") {
        console.error("Google sign-in failed:", signInError);
        setError("Đăng nhập thất bại. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="tracker-login-card">
      <Space vertical size={16} style={{ width: "100%" }}>
        <div>
          <Title level={3} style={{ margin: 0, textAlign: "center" }}>
            {title}
          </Title>
          <Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
            {description}
          </Paragraph>
        </div>
        {error && (
          <Alert
            message={error}
            type="error"
            icon={<CircleAlert size={16} aria-hidden="true" />}
            showIcon
          />
        )}
        <Button
          className="tracker-google-button"
          size="large"
          block
          loading={loading}
          icon={<LogIn size={18} aria-hidden="true" />}
          onClick={handleSignIn}
        >
          Đăng nhập với Google
        </Button>
      </Space>
    </Card>
  );
}
