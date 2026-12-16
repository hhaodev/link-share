import { Layout } from "antd";
import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";

import "./App.css";

import AppHeader from "./components/AppHeader";
import LiquidGlassNav from "./components/GlassNav";
import LoadingPage from "./components/LoadingPage";
import { GlobalContext } from "./contexts/GlobalContext";
import { useUserContext } from "./contexts/UserContext";
import useAntdOverlay from "./hooks/useAntOverlay";
import { useDeviceInfo } from "./hooks/useDeviceInfo";
import { useQueryLocalState } from "./hooks/useQueryLocalState";
import { useQueryState } from "./hooks/useQueryState";
import GradientWaves from "./components/BackGround";

const LinkShare = lazy(() => import("./pages/linkShare"));
const PackageTracker = lazy(() => import("./pages/packageTracker"));
const PackageSpace = lazy(() => import("./pages/packageSpace"));

const { Content } = Layout;

const PAGE_COMPONENTS = {
  linksharing: LinkShare,
  packagetracker: PackageTracker,
  packagespace: PackageSpace,
};

export default function App() {
  const { isIOS, isStandaloneApp, isMobileView } = useDeviceInfo();
  const { authLoading } = useUserContext();
  const hasOverlay = useAntdOverlay();

  const [activeTab, setActiveTab] = useQueryLocalState(
    "platform",
    "packagetracker",
  );

  const [trackingNumber, setTrackingNumber] = useQueryState("tracking", "");

  const [activeViewTab, setActiveViewTab] = useQueryState("space", "watch");

  const [visitedTabs, setVisitedTabs] = useState(
    () => new Set([PAGE_COMPONENTS[activeTab] ? activeTab : "packagetracker"]),
  );

  const [currencyUnitGlobal, setCurrencyUnitGlobal] = useState(1);
  const [loadingCurrency, setLoadingCurrency] = useState(true);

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

  const [installPrompt, setInstallPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(isStandaloneApp);

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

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

  useEffect(() => {
    if (trackingNumber) {
      setActiveTab("packagetracker", { replace: true });
    }
  }, [trackingNumber, setActiveTab]);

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

      currencyUnitGlobal,
      setCurrencyUnitGlobal,
      loadingCurrency,
      setLoadingCurrency,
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
      currencyUnitGlobal,
      setCurrencyUnitGlobal,
      loadingCurrency,
      setLoadingCurrency,
    ],
  );

  const renderApp = () => {
    if (authLoading) {
      return <LoadingPage />;
    }
    return (
      <Layout className="app-layout">
        <div className="app-background">
          <GradientWaves />
        </div>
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
          className="app-content"
          style={{
            paddingBottom: isMobileView ? "95px" : "",
            paddingLeft: !isMobileView ? "85px" : "",
          }}
        >
          {Object.entries(PAGE_COMPONENTS).map(([key, Component]) => {
            if (!visitedTabs.has(key)) {
              return null;
            }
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
                <Component />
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
    );
  };

  return (
    <GlobalContext.Provider value={globalContextValue}>
      {renderApp()}
    </GlobalContext.Provider>
  );
}
