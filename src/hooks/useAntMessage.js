import { App } from "antd";

export default function useAntMessage() {
  return App.useApp().message;
}
