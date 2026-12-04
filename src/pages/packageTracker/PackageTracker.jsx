import { Modal, Typography } from "antd";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useGlobal } from "../../contexts/GlobalContext";
import { useUser, useUserContext } from "../../contexts/UserContext";
import { db } from "../../firebase";
import useUserCollection from "../../hooks/useUserCollection";
import { fetchTracking } from "../../utils/spxApi";
import LoginScreen from "./LoginScreen";
import TrackerAccountBar from "./TrackerAccountBar";
import TrackerLists from "./TrackerLists";
import TrackingDetail from "./TrackingDetail";
import TrackingForm from "./TrackingForm";

const VITE_INTERVAL_REFRESH_DETAIL = 60 * 1000; // 60 seconds

function saveSearchHistory(userId, data) {
  return setDoc(doc(db, "users", userId, "history", data.trackingNumber), {
    trackingNumber: data.trackingNumber,
    lastStatus: data.status,
    searchedAt: serverTimestamp(),
  });
}

export default function PackageTracker() {
  const user = useUser();
  const { authLoading } = useUserContext();
  const { setTrackingNumber } = useGlobal();
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [result, setResult] = useState({ checkpoints: [] });
  const [activeView, setActiveView] = useState("list");

  const watchList = useUserCollection(user?.uid, "watchlist", "updatedAt");
  const history = useUserCollection(user?.uid, "history", "searchedAt");
  const watchedItems = watchList.items;
  const historyItems = history.items;
  const watchedMap = Object.fromEntries(
    watchedItems.map((item) => [item.trackingNumber, true]),
  );

  const trackingFormRef = useRef();

  const [isPageVisible, setIsPageVisible] = useState(
    () => document.visibilityState === "visible",
  );
  const refreshOpenDetailRef = useRef(null);

  async function handleSearch(trackingNumber, options = {}) {
    const { updateUrl = true } = options;
    const normalizedTrackingNumber = trackingNumber.trim().toUpperCase();

    if (updateUrl) {
      setTrackingNumber(normalizedTrackingNumber);
    }
    trackingFormRef.current.setValue(normalizedTrackingNumber);
    setActiveView("detail");
    setSearchLoading(true);
    setSearchError("");
    setResult({ trackingNumber: normalizedTrackingNumber, checkpoints: [] });
    try {
      const data = await fetchTracking(normalizedTrackingNumber);
      setResult(data);
      if (user?.uid) {
        await saveSearchHistory(user.uid, data);
      }
    } catch (err) {
      console.error("Failed to search tracking or save history:", err);
      setSearchError(
        err.message || "Không thể tra cứu. Kiểm tra lại mã vận đơn.",
      );
    } finally {
      setSearchLoading(false);
    }
  }

  const handleSearchRef = useRef(handleSearch);
  useLayoutEffect(() => {
    handleSearchRef.current = handleSearch;
  });

  useEffect(() => {
    const syncTrackingFromUrl = () => {
      const currentTrackingNumber =
        new URLSearchParams(window.location.search).get("tracking") ?? "";
      if (currentTrackingNumber) {
        handleSearchRef.current(currentTrackingNumber, {
          updateUrl: false,
        });
      } else {
        setActiveView("list");
        trackingFormRef.current.clear();
      }
    };

    syncTrackingFromUrl();
    window.addEventListener("popstate", syncTrackingFromUrl);
    return () => window.removeEventListener("popstate", syncTrackingFromUrl);
  }, []);

  async function refreshOpenDetail(trackingNumber) {
    if (document.visibilityState !== "visible") return;

    try {
      const data = await fetchTracking(trackingNumber);
      setResult((current) =>
        current.trackingNumber === data.trackingNumber ? data : current,
      );
      setSearchError("");
    } catch (error) {
      console.error("Failed to refresh tracking detail:", error);
    }
  }

  useEffect(() => {
    refreshOpenDetailRef.current =
      activeView === "detail" && result.trackingNumber
        ? () => refreshOpenDetail(result.trackingNumber)
        : () => {};
  }, [activeView, result.trackingNumber, refreshOpenDetail]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = document.visibilityState === "visible";
      setIsPageVisible(visible);
      if (visible) {
        refreshOpenDetailRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!isPageVisible || activeView !== "detail" || !result.trackingNumber) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      refreshOpenDetail(result.trackingNumber);
    }, VITE_INTERVAL_REFRESH_DETAIL);

    return () => window.clearInterval(intervalId);
  }, [isPageVisible, activeView, result.trackingNumber]);

  function handleWatchChange(trackingNumber, watching) {
    watchList.updateItems((items) => {
      if (!watching) {
        return items.filter((item) => item.trackingNumber !== trackingNumber);
      }
      if (items.some((item) => item.trackingNumber === trackingNumber)) {
        return items;
      }
      return [...items, { trackingNumber }];
    });
  }

  function handleRemoveWatch(trackingNumber) {
    watchList.updateItems((items) =>
      items.filter((item) => item.trackingNumber !== trackingNumber),
    );
  }

  function handleDeleteHistory(trackingNumber) {
    history.updateItems((items) =>
      items.filter((item) => item.trackingNumber !== trackingNumber),
    );
  }

  return (
    <div className="tracker-page">
      <TrackerAccountBar onSignIn={() => setLoginModalOpen(true)} />
      <section>
        <div className="tracker-search-panel">
          <div className="tracker-search-heading">
            <div>
              <Typography.Text className="tracker-search-label">
                TRA CỨU VẬN ĐƠN
              </Typography.Text>
            </div>
          </div>
          <TrackingForm
            ref={trackingFormRef}
            onSearch={handleSearch}
            loading={searchLoading}
          />
        </div>
      </section>

      {activeView === "detail" && (
        <TrackingDetail
          key={result.trackingNumber || "empty"}
          result={result}
          watchedItems={watchedItems}
          watchedMap={watchedMap}
          onWatchChange={handleWatchChange}
          onSignIn={() => setLoginModalOpen(true)}
          onBack={() => {
            setTrackingNumber("");
            setActiveView("list");
            trackingFormRef.current.clear();
          }}
          authLoading={authLoading}
          loading={searchLoading}
          error={searchError}
          watchList={watchList}
        />
      )}

      {activeView === "list" && user && (
        <TrackerLists
          watchList={watchList}
          history={history}
          watchedItems={watchedItems}
          historyItems={historyItems}
          onSearch={handleSearch}
          onRemoveWatch={handleRemoveWatch}
          onDeleteHistory={handleDeleteHistory}
        />
      )}

      <Modal
        open={loginModalOpen}
        footer={null}
        onCancel={() => setLoginModalOpen(false)}
        destroy
        centered
        width={300}
      >
        <LoginScreen onSuccess={() => setLoginModalOpen(false)} />
      </Modal>
    </div>
  );
}
