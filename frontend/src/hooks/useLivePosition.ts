import { useEffect, useState } from "react";
import * as Location from "expo-location";

type LivePosition = {
  permission: "unknown" | "granted" | "denied";
  /** The latest fix, or null before the first one. */
  coords: Location.LocationObjectCoords | null;
};

/**
 * Watches the position while `enabled`.
 *
 * On iOS, expo-location ends a watch for good, without telling anyone, the first
 * time the system reports "location unknown", which happens indoors and in
 * underpasses. So when no fix arrives for `quietMs`, this subscribes again.
 * Standing still looks the same from here, and then it only costs one extra fix.
 */
export const useLivePosition = (
  enabled: boolean,
  { accuracy, distanceInterval, quietMs }: { accuracy: Location.Accuracy; distanceInterval: number; quietMs: number }
): LivePosition => {
  const [permission, setPermission] = useState<LivePosition["permission"]>("unknown");
  const [coords, setCoords] = useState<LivePosition["coords"]>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    let timer: ReturnType<typeof setTimeout>;

    const subscribe = async () => {
      subscription?.remove();
      subscription = null;
      clearTimeout(timer);
      if (!active) return;
      timer = setTimeout(subscribe, quietMs);
      try {
        const watcher = await Location.watchPositionAsync(
          { accuracy, distanceInterval, timeInterval: 1000 },
          (position) => {
            if (!active) return;
            clearTimeout(timer);
            timer = setTimeout(subscribe, quietMs);
            setCoords(position.coords);
          }
        );
        if (active) subscription = watcher;
        else watcher.remove();
      } catch (error) {
        console.warn("Location unavailable, trying again:", error);
      }
    };

    Location.requestForegroundPermissionsAsync()
      .then(({ status }) => {
        if (!active) return;
        setPermission(status === "granted" ? "granted" : "denied");
        if (status === "granted") subscribe();
      })
      .catch((error) => console.warn("Location permission unavailable:", error));

    return () => {
      active = false;
      clearTimeout(timer);
      subscription?.remove();
    };
  }, [enabled, accuracy, distanceInterval, quietMs]);

  return { permission, coords };
};
