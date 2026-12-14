import { useEffect, useState } from "react";

export default function useAntdOverlay() {
  const [hasOverlay, setHasOverlay] = useState(false);

  useEffect(() => {
    const checkOverlay = () => {
      // Ant Design Modal
      const modals = document.querySelectorAll(".ant-modal-wrap");

      const hasModal = [...modals].some((el) => {
        const style = window.getComputedStyle(el);

        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          el.getBoundingClientRect().width > 0
        );
      });

      // Ant Design Drawer
      const hasDrawer = document.querySelector(".ant-drawer.ant-drawer-open");

      setHasOverlay(hasModal || !!hasDrawer);
    };

    const observer = new MutationObserver(checkOverlay);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    checkOverlay();

    return () => observer.disconnect();
  }, []);

  return hasOverlay;
}
