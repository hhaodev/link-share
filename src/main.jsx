import { App as AntdApp, ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import UserProvider from "./contexts/UserProvider";

createRoot(document.getElementById("root")).render(
  <ConfigProvider
    locale={viVN}
    theme={{
      algorithm: theme.darkAlgorithm,
      token: {
        colorPrimary: "#aa3bff",
        colorBgBase: "#000000",
        colorBgLayout: "#090a11",
        colorBgContainer: "#12131c",
        colorBgElevated: "#12131c",
        colorFillAlter: "rgba(255, 255, 255, 0.035)",
        colorBorder: "rgba(255, 255, 255, 0.12)",
        colorText: "#f4f3fa",
        colorTextSecondary: "#a4a2b1",
        borderRadius: 8,
        fontFamily: "system-ui, 'Segoe UI', Roboto, sans-serif",
      },
    }}
  >
    <AntdApp>
      <UserProvider>
        <App />
      </UserProvider>
    </AntdApp>
  </ConfigProvider>,
);
