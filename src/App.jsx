import { Layout } from "antd";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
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

const LinkShare = lazy(() => import("./pages/linkShare"));
const PackageTracker = lazy(() => import("./pages/packageTracker"));
const PackageSpace = lazy(() => import("./pages/packageSpace"));

const { Content } = Layout;

const PAGE_COMPONENTS = {
  linksharing: LinkShare,
  packagetracker: PackageTracker,
  packagespace: PackageSpace,
};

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

  // --------------------------------------------------
  // Keep Alive
  // --------------------------------------------------

  const initialTabRef = useRef(
    PAGE_COMPONENTS[activeTab] ? activeTab : "packagetracker",
  );

  const [visitedTabs, setVisitedTabs] = useState(
    () => new Set([PAGE_COMPONENTS[activeTab] ? activeTab : "packagetracker"]),
  );

  // Bắt các thay đổi activeTab từ URL hoặc notification,
  // không chỉ từ thao tác bấm navbar.
  useEffect(() => {
    if (!PAGE_COMPONENTS[activeTab]) {
      setActiveTab("packagetracker", { replace: true });
      return;
    }

    setVisitedTabs((previous) => {
      if (previous.has(activeTab)) {
        return previous;
      }

      const next = new Set(previous);
      next.add(activeTab);
      return next;
    });
  }, [activeTab, setActiveTab]);

  const handleTabChange = useCallback(
    (tab) => {
      if (!PAGE_COMPONENTS[tab] || tab === activeTab) {
        return;
      }

      // Đánh dấu đã truy cập ngay lập tức.
      // Không cần chờ effect.
      setVisitedTabs((previous) => {
        if (previous.has(tab)) {
          return previous;
        }

        const next = new Set(previous);
        next.add(tab);
        return next;
      });

      setActiveTab(tab);
      setTrackingNumber(undefined, { replace: true });
      setActiveViewTab(undefined, { replace: true });
    },
    [activeTab, setActiveTab, setTrackingNumber, setActiveViewTab],
  );

  // --------------------------------------------------
  // App states
  // --------------------------------------------------

  const [installPrompt, setInstallPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(isStandaloneApp);

  const [isLoadingVisible, setIsLoadingVisible] = useState(true);
  const [isLoadingExiting, setIsLoadingExiting] = useState(false);
  const [hasInitialContentLoaded, setHasInitialContentLoaded] = useState(false);

  const hasInitializedRef = useRef(false);
  const loadingStartedAtRef = useRef(performance.now());

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

  // --------------------------------------------------
  // Header scroll
  // --------------------------------------------------

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY.current;

      if (currentScrollY <= 10) {
        setIsHeaderVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      if (Math.abs(delta) < 6) {
        return;
      }

      setIsHeaderVisible(delta < 0);
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // --------------------------------------------------
  // Initial loading
  // --------------------------------------------------

  const showLoading = useCallback(() => {
    if (hasInitializedRef.current) {
      return;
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

  useEffect(() => {
    if (!hasInitialContentLoaded || !isLoadingVisible) {
      return;
    }

    const elapsed = performance.now() - loadingStartedAtRef.current;

    const remaining = Math.max(0, 1000 - elapsed);

    const timeoutId = window.setTimeout(() => {
      setIsLoadingExiting(true);
    }, remaining);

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

  // --------------------------------------------------
  // Install app
  // --------------------------------------------------

  const shouldShowInstallGuide = isIOS && !isAppInstalled;

  const markAppInstalled = useCallback(() => {
    setIsAppInstalled(true);
    setInstallPrompt(null);
  }, []);

  useEffect(() => {
    function updateStandaloneState() {
      setIsAppInstalled(isStandaloneApp);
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
  }, [isStandaloneApp, markAppInstalled]);

  // --------------------------------------------------
  // Tracking URL
  // --------------------------------------------------

  useEffect(() => {
    if (trackingNumber) {
      setActiveTab("packagetracker", { replace: true });
    }
  }, [trackingNumber, setActiveTab]);

  // --------------------------------------------------
  // Notification click
  // --------------------------------------------------

  useEffect(() => {
    function handleNotificationTrackingClick(event) {
      const data = event.data || event.message || {};

      if (data.type !== "NOTIFICATION_TRACKING_CLICK") {
        return;
      }

      const clickedTrackingNumber = String(data.trackingNumber || "").trim();

      if (!clickedTrackingNumber) {
        return;
      }

      setActiveTab("packagetracker", { replace: true });

      setTrackingNumber(clickedTrackingNumber, {
        replace: true,
      });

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

  // --------------------------------------------------
  // Global context
  // --------------------------------------------------

  const globalContextValue = useMemo(
    () => ({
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
    }),
    [
      activeTab,
      setActiveTab,
      trackingNumber,
      setTrackingNumber,
      activeViewTab,
      setActiveViewTab,
      installPrompt,
      isAppInstalled,
      markAppInstalled,
      isIOS,
      shouldShowInstallGuide,
    ],
  );

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <UserProvider>
      <GlobalContext.Provider value={globalContextValue}>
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
            {Object.entries(PAGE_COMPONENTS).map(([key, Component]) => {
              if (!visitedTabs.has(key)) {
                return null;
              }

              const isInitialPage = key === initialTabRef.current;

              const isActive = activeTab === key;

              return (
                <div
                  key={key}
                  className="app-page"
                  style={{
                    display: isActive ? "block" : "none",
                    width: "100%",
                    minWidth: 0,
                  }}
                >
                  <Suspense
                    fallback={
                      isInitialPage ? (
                        <LoadingFallbackMarker onShow={showLoading} />
                      ) : null
                    }
                  >
                    <Component />

                    {isInitialPage && (
                      <LoadedContentMarker onLoad={finishLoading} />
                    )}
                  </Suspense>
                </div>
              );
            })}
          </Content>

          <div
            className={`navbar-wrapper ${hasOverlay ? "hidden" : "show"} ${
              isMobileView ? "mobile-view" : "desktop-view"
            }`}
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
            className={`app-loading-fallback${
              isLoadingExiting ? " app-loading-fallback--exiting" : ""
            }`}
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
