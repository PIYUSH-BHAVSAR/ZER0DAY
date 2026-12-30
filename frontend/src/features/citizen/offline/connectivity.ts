import { useEffect, useState } from "react";

export function browserOnline(
  navigatorValue: Pick<Navigator, "onLine"> | undefined,
) {
  return navigatorValue?.onLine !== false;
}

export function watchConnectivity(
  target: EventTarget,
  changed: (online: boolean) => void,
) {
  const connected = () => changed(true);
  const disconnected = () => changed(false);
  target.addEventListener("online", connected);
  target.addEventListener("offline", disconnected);
  return () => {
    target.removeEventListener("online", connected);
    target.removeEventListener("offline", disconnected);
  };
}

export function useConnectivity() {
  const [online, setOnline] = useState(() =>
    browserOnline(typeof navigator === "undefined" ? undefined : navigator),
  );
  const [reconnected, setReconnected] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = watchConnectivity(window, (connected) => {
      setOnline(connected);
      if (connected) {
        setReconnected(true);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setReconnected(false), 5000);
      } else setReconnected(false);
    });
    setOnline(browserOnline(navigator));
    return () => {
      stop();
      if (timer) clearTimeout(timer);
    };
  }, []);
  return { online, reconnected };
}
