import { Spin, Typography } from "antd";
import { useUserContext } from "../../contexts/UserContext";
import LoginScreen from "../../components/LoginScreen";
import DashBoard from "./dashBoard";

export default function PackageSpace() {
  const { user, authLoading } = useUserContext();

  if (authLoading) {
    return (
      <div style={{ padding: 24, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ display: "flex", justifyContent: "center" }}>
        <LoginScreen
          title="Package Space"
          description="Đăng nhập để truy cập Package Space."
        />
      </div>
    );
  }

  return (
    <div>
      <DashBoard />
    </div>
  );
}
