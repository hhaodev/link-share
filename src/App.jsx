import { Layout } from "antd";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import "./App.css";

import AppHeader from "./components/AppHeader";
import LiquidGlassNav from "./components/GlassNav";
import { GlobalContext } from "./contexts/GlobalContext";
import UserProvider from "./contexts/UserProvider";
import useAntdOverlay from "./hooks/useAntOverlay";
import { useDeviceInfo } from "./hooks/useDeviceInfo";
import { useQueryLocalState } from "./hooks/useQueryLocalState";
import { useQueryState } from "./hooks/useQueryState";
import PackageSpace from "./pages/packageSpace";

const LinkShare = lazy(() => import("./pages/linkShare"));
const PackageTracker = lazy(() => import("./pages/packageTracker"));

const { Content } = Layout;

function LoadingFallbackMarker({ onShow }) {
  useEffect(() => {
    onShow();
  }, [onShow]);

  return null;
}

function LoadedContentMarker({ onLoad }) {
  useEffect(() => {
    onLoad();
  }, [onLoad]);

  return null;
}

export default function App() {
  const { isIOS, isStandaloneApp, isMobileView } = useDeviceInfo();
  const hasOverlay = useAntdOverlay();
  const [activeTab, setActiveTab] = useQueryLocalState(
    "platform",
    "packagetracker",
  );
  const [trackingNumber, setTrackingNumber] = useQueryState("tracking", "");
  const [activeViewTab, setActiveViewTab] = useQueryState("space", "watch");
  const [, startTransition] = useTransition();

  const [installPrompt, setInstallPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(isStandaloneApp);
  const [isLoadingVisible, setIsLoadingVisible] = useState(true);
  const [isLoadingExiting, setIsLoadingExiting] = useState(false);
  const [hasInitialContentLoaded, setHasInitialContentLoaded] = useState(false);
  const hasInitializedRef = useRef(false);
  const loadingStartedAtRef = useRef(null);

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY.current;

      // Luôn hiện header khi ở gần đầu trang
      if (currentScrollY <= 10) {
        setIsHeaderVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      // Bỏ qua chuyển động quá nhỏ để tránh header nhấp nháy
      if (Math.abs(delta) < 6) return;

      if (delta > 0) {
        // Cuộn xuống nội dung -> ẩn header
        setIsHeaderVisible(false);
      } else {
        // Cuộn lên nội dung -> hiện header
        setIsHeaderVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const showLoading = useCallback(() => {
    if (hasInitializedRef.current) {
      return;
    }

    if (loadingStartedAtRef.current === null) {
      loadingStartedAtRef.current = performance.now();
    }

    setIsLoadingExiting(false);
    setIsLoadingVisible(true);
  }, []);

  const finishLoading = useCallback(() => {
    if (hasInitializedRef.current) {
      return;
    }

    hasInitializedRef.current = true;
    setHasInitialContentLoaded(true);
  }, []);

  const handleTabChange = useCallback(
    (tab) => {
      startTransition(() => {
        setActiveTab(tab);
        setTrackingNumber(undefined, { replace: true });
        setActiveViewTab(undefined, { replace: true });
      });
    },
    [setActiveTab, setActiveViewTab, setTrackingNumber, startTransition],
  );

  useEffect(() => {
    if (!hasInitialContentLoaded || !isLoadingVisible) {
      return;
    }

    const elapsed = performance.now() - loadingStartedAtRef.current;
    const remaining = Math.max(0, 1000 - elapsed);
    const timeoutId = window.setTimeout(
      () => setIsLoadingExiting(true),
      remaining,
    );

    return () => window.clearTimeout(timeoutId);
  }, [hasInitialContentLoaded, isLoadingVisible]);

  useEffect(() => {
    if (!isLoadingExiting) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsLoadingVisible(false);
      setIsLoadingExiting(false);
    }, 200);

    return () => window.clearTimeout(timeoutId);
  }, [isLoadingExiting]);

  const shouldShowInstallGuide = isIOS && !isAppInstalled;

  function markAppInstalled() {
    setIsAppInstalled(true);
    setInstallPrompt(null);
  }

  useEffect(() => {
    if (trackingNumber) {
      setActiveTab("packagetracker", { replace: true });
    }
  }, [trackingNumber, setActiveTab, setActiveViewTab]);

  useEffect(() => {
    function handleNotificationTrackingClick(event) {
      const data = event.data || event.message || {};
      if (data.type !== "NOTIFICATION_TRACKING_CLICK") return;
      const clickedTrackingNumber = String(data.trackingNumber || "").trim();
      if (!clickedTrackingNumber) return;
      setActiveTab("packagetracker", { replace: true });
      setTrackingNumber(clickedTrackingNumber, { replace: true });
      window.dispatchEvent(new PopStateEvent("popstate"));
    }

    navigator.serviceWorker?.addEventListener(
      "message",
      handleNotificationTrackingClick,
    );
    window.addEventListener("message", handleNotificationTrackingClick);
    return () => {
      navigator.serviceWorker?.removeEventListener(
        "message",
        handleNotificationTrackingClick,
      );
      window.removeEventListener("message", handleNotificationTrackingClick);
    };
  }, [setActiveTab, setTrackingNumber]);

  useEffect(() => {
    function updateStandaloneState() {
      setIsAppInstalled(() => isStandaloneApp);
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleAppInstalled() {
      markAppInstalled();
    }

    const displayMode = window.matchMedia("(display-mode: standalone)");

    displayMode.addEventListener("change", updateStandaloneState);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    window.addEventListener("appinstalled", handleAppInstalled);

    updateStandaloneState();

    return () => {
      displayMode.removeEventListener("change", updateStandaloneState);

      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );

      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case "linksharing":
        return <LinkShare />;
      case "packagetracker":
        return <PackageTracker />;
      case "packagespace":
        return <PackageSpace />;
      default:
        return <PackageTracker />;
    }
  };
  return (
    <UserProvider>
      <GlobalContext.Provider
        value={{
          activeTab,
          setActiveTab,

          trackingNumber,
          setTrackingNumber,

          activeViewTab,
          setActiveViewTab,

          installPrompt,
          setInstallPrompt,

          isAppInstalled,
          markAppInstalled,

          isIOS,
          shouldShowInstallGuide,
        }}
      >
        <Layout className="app-layout">
          <div
            className={`app-header-wrapper ${
              isHeaderVisible
                ? "app-header-wrapper--visible"
                : "app-header-wrapper--hidden"
            }`}
          >
            <AppHeader activeTab={activeTab} />
          </div>
          <Content
            style={{
              paddingBottom: isMobileView ? "90px" : "",
              paddingLeft: !isMobileView ? "80px" : "",
            }}
            className="app-content"
          >
            <Suspense fallback={<LoadingFallbackMarker onShow={showLoading} />}>
              {renderContent()}
              <LoadedContentMarker onLoad={finishLoading} />
            </Suspense>
          </Content>
          <div
            className={`navbar-wrapper ${
              hasOverlay ? "hidden" : "show"
            } ${isMobileView ? "mobile-view" : "desktop-view"}`}
            style={{
              ...(!isMobileView
                ? {
                    left: 40,
                    top: "50%",
                    transform: "translateY(-50%)",
                  }
                : {
                    bottom: 20,
                    left: "50%",
                    transform: "translateX(-50%)",
                  }),
              width: 0,
              overflow: "visible",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              gap: 16,
              zIndex: 9999,
            }}
          >
            <LiquidGlassNav
              layout={isMobileView ? "horizontal" : "vertical"}
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
          </div>
        </Layout>
        {isLoadingVisible && (
          <div
            className={`app-loading-fallback${isLoadingExiting ? " app-loading-fallback--exiting" : ""}`}
            aria-hidden="true"
          >
            <div className="app-loading-icon">
              <img src="/icon-512.png" alt="" width="100" height="100" />
            </div>
            <div className="app-loading-credit">dev by HaoDev</div>
          </div>
        )}
      </GlobalContext.Provider>
    </UserProvider>
  );
}
