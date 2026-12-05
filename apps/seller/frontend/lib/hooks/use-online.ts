"use client";

import { useEffect, useState } from "react";

/**
 * Sprint 10 (S10-B4, D-124): whether the browser has a network connection (navigator.onLine and its online/offline events). The counter never sells
 * offline: this turns Finish off with a message. A request that still fails while "online" is handled where it is sent (status 0).
 */
export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
