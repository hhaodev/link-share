import { useCallback, useEffect, useState } from "react";

export function useQueryState(
  key,
  defaultValue = null,
  { replace = false } = {},
) {
  const [value, setValue] = useState(
    () => new URLSearchParams(window.location.search).get(key) ?? defaultValue,
  );

  const set = useCallback(
    (newValue, opts = {}) => {
      const params = new URLSearchParams(window.location.search);
      if (newValue == null || newValue === "") {
        params.delete(key);
      } else {
        params.set(key, newValue);
      }
      const search = params.toString();
      const url = search ? `?${search}` : window.location.pathname;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (url !== currentUrl) {
        if (opts.replace ?? replace) {
          window.history.replaceState({}, "", url);
        } else {
          window.history.pushState({}, "", url);
        }
      }
      setValue(newValue ?? defaultValue);
    },
    [defaultValue, key, replace],
  );

  useEffect(() => {
    const onPop = () => {
      setValue(
        new URLSearchParams(window.location.search).get(key) ?? defaultValue,
      );
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [defaultValue, key]);

  return [value, set];
}
