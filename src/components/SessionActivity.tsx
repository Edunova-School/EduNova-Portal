import { useEffect, useRef } from "react";
import {
  getToken,
  recordSessionActivity,
} from "../lib/api"

const HEARTBEAT_INTERVAL = 3 * 60 * 1000;
const ACTIVE_WINDOW = 4 * 60 * 1000;
const CHECK_INTERVAL = 15 * 1000;

export default function SessionActivity() {
  const lastActivityAt = useRef(Date.now());
  const lastHeartbeatAt = useRef(Date.now());
  const requestInProgress = useRef(false);

  useEffect(() => {
    if (!getToken()) return;

    let mounted = true;

    const sendHeartbeat = async () => {
      if (!mounted || requestInProgress.current) return;

      if (!getToken()) return;

      const now = Date.now();

      // Do not send heartbeats if the user has been inactive.
      if (now - lastActivityAt.current > ACTIVE_WINDOW) {
        return;
      }

      // Respect the three-minute heartbeat interval.
      if (now - lastHeartbeatAt.current < HEARTBEAT_INTERVAL) {
        return;
      }

      requestInProgress.current = true;
      lastHeartbeatAt.current = now;

      try {
        await recordSessionActivity();
      } catch (error) {
        // Transient network/server errors should not
        // automatically terminate the user's session.
        console.error("Session activity request failed:", error);
      } finally {
        requestInProgress.current = false;
      }
    };

    const recordUserActivity = () => {
      lastActivityAt.current = Date.now();

      // If the user returns after being away, send a
      // heartbeat immediately when the interval permits.
      void sendHeartbeat();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        recordUserActivity();
      }
    };

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    activityEvents.forEach((event) => {
      window.addEventListener(event, recordUserActivity, {
        passive: true,
      });
    });

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // Check periodically whether a heartbeat is due.
    const interval = window.setInterval(() => {
      void sendHeartbeat();
    }, CHECK_INTERVAL);

    return () => {
      mounted = false;

      activityEvents.forEach((event) => {
        window.removeEventListener(
          event,
          recordUserActivity
        );
      });

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      window.clearInterval(interval);
    };
  }, []);

  return null;
}