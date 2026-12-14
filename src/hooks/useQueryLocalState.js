import { useCallback, useEffect, useRef, useState } from "react";

function readInitialValue(key, defaultValue) {
  const params = new URLSearchParams(window.location.search);

  if (params.has(key)) {
    return {
      value: params.get(key),
      fromLocalStorage: false,
    };
  }

  try {
    const storedValue = window.localStorage.getItem(key);
    if (storedValue !== null) {
      return {
        value: JSON.parse(storedValue),
        fromLocalStorage: true,
      };
    }
  } catch (error) {
    console.error(`Failed to read localStorage [${key}]:`, error);
  }

  return {
    value: defaultValue,
    fromLocalStorage: false,
  };
}

function updateQuery(key, value, replace) {
  const params = new URLSearchParams(window.location.search);
  if (value == null || value === "") {
    params.delete(key);
  } else {
    params.set(key, value);
  }

  const search = params.toString();
  const url = search ? `?${search}` : window.location.pathname;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (url === currentUrl) {
    return;
  }

  if (replace) {
    window.history.replaceState({}, "", url);
  } else {
    window.history.pushState({}, "", url);
  }
}

function persistValue(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save localStorage [${key}]:`, error);
  }
}

export function useQueryLocalState(
  key,
  defaultValue = null,
  { replace = false } = {},
) {
  const initialValueRef = useRef(null);
  if (initialValueRef.current === null) {
    initialValueRef.current = readInitialValue(key, defaultValue);
  }

  const [value, setValue] = useState(initialValueRef.current.value);
  const currentValueRef = useRef(value);

  useEffect(() => {
    if (initialValueRef.current.fromLocalStorage) {
      updateQuery(key, initialValueRef.current.value, true);
    }
  }, [key]);

  const set = useCallback(
    (newValue, options = {}) => {
      const requestedValue =
        typeof newValue === "function"
          ? newValue(currentValueRef.current)
          : newValue;
      const nextValue = requestedValue ?? defaultValue;

      currentValueRef.current = nextValue;
      setValue(nextValue);
      persistValue(key, nextValue);
      updateQuery(key, requestedValue, options.replace ?? replace);
    },
    [defaultValue, key, replace],
  );

  useEffect(() => {
    const onPopState = () => {
      const nextValue =
        new URLSearchParams(window.location.search).get(key) ?? defaultValue;
      currentValueRef.current = nextValue;
      setValue(nextValue);
      persistValue(key, nextValue);
    };

    const onStorage = (event) => {
      if (event.key !== key && event.key !== null) {
        return;
      }

      let nextValue;
      try {
        nextValue =
          event.key === null || event.newValue === null
            ? (new URLSearchParams(window.location.search).get(key) ??
              defaultValue)
            : JSON.parse(event.newValue);
      } catch (error) {
        console.error(`Failed to sync localStorage [${key}]:`, error);
        return;
      }

      currentValueRef.current = nextValue;
      setValue(nextValue);
      updateQuery(key, nextValue, true);
    };

    window.addEventListener("popstate", onPopState);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("storage", onStorage);
    };
  }, [defaultValue, key]);

  return [value, set];
}
