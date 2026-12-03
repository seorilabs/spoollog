import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  AdFrequencyGuard,
  createBackupEnvelope,
  createInitialAdFrequencyState,
  type AdConsentState,
  type KeyValueStoragePort,
} from "@seorilabs/product-core";

const WEB_PREFIX = "seori.web.kv.";

class WebLocalStoragePort implements KeyValueStoragePort {
  async getString(key: string): Promise<string | null> {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(`${WEB_PREFIX}${key}`);
  }

  async setString(key: string, value: string): Promise<void> {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(`${WEB_PREFIX}${key}`, value);
  }

  async deleteKey(key: string): Promise<void> {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.removeItem(`${WEB_PREFIX}${key}`);
  }

  async clearAll(): Promise<void> {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(WEB_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  }

  async dumpAll(): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    if (typeof window === "undefined" || !window.localStorage) {
      return out;
    }
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(WEB_PREFIX)) {
        const val = window.localStorage.getItem(k);
        if (val !== null) {
          out[k.slice(WEB_PREFIX.length)] = val;
        }
      }
    }
    return out;
  }
}

export interface PlatformBootstrapController {
  ready: boolean;
  consent: AdConsentState;
  storage: KeyValueStoragePort;
  recordCoreTaskCompleted: (placement?: string) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  showRewardedUnlock: (placement?: string) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  openPrivacyOptions: () => Promise<AdConsentState>;
  exportLocalBackup: () => Promise<string>;
  clearAllLocalData: () => Promise<void>;
  suppressNextAppOpen: (durationMs?: number) => void;
}

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate?: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrapController {
  const storageRef = useRef(new WebLocalStoragePort());
  const adGuardRef = useRef(new AdFrequencyGuard(createInitialAdFrequencyState(Date.now())));
  const onHydrateRef = useRef(options.onHydrate);
  onHydrateRef.current = options.onHydrate;

  const [ready, setReady] = useState(false);
  const [consent] = useState<AdConsentState>({
    canRequestAds: true,
    isPrivacyOptionsRequired: false,
  });

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        if (onHydrateRef.current) {
          await onHydrateRef.current(storageRef.current);
        }
      } catch (err) {
        console.warn("SpoolLog web hydration failed; preserving existing storage.", err);
      } finally {
        if (active) {
          setReady(true);
        }
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const recordCoreTaskCompleted = useCallback(async () => {
    adGuardRef.current.recordCoreAction();
    return adGuardRef.current.canShowInterstitial(Date.now(), consent.canRequestAds);
  }, [consent.canRequestAds]);

  const showRewardedUnlock = useCallback(async () => {
    const check = adGuardRef.current.canShowRewarded(consent.canRequestAds);
    if (!check.shown) {
      return check;
    }
    adGuardRef.current.recordRewardedCompleted(Date.now());
    return { shown: true, rewarded: true };
  }, [consent.canRequestAds]);

  const openPrivacyOptions = useCallback(async () => consent, [consent]);

  const exportLocalBackup = useCallback(async () => {
    const payload = await storageRef.current.dumpAll();
    const envelope = createBackupEnvelope(options.appSlug, payload, Date.now());
    const json = JSON.stringify(envelope, null, 2);
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${options.appSlug}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    return json;
  }, [options.appSlug]);

  const clearAllLocalData = useCallback(async () => {
    await storageRef.current.clearAll();
  }, []);

  const suppressNextAppOpen = useCallback(() => {}, []);

  return {
    ready,
    consent,
    storage: storageRef.current,
    recordCoreTaskCompleted,
    showRewardedUnlock,
    openPrivacyOptions,
    exportLocalBackup,
    clearAllLocalData,
    suppressNextAppOpen,
  };
}

export function PlatformBannerSlot({
  canRequestAds,
  backgroundColor,
  dividerColor,
}: {
  canRequestAds: boolean;
  backgroundColor: string;
  dividerColor: string;
}) {
  if (!canRequestAds) {
    return null;
  }
  if (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("hideDevBanner") === "1"
  ) {
    return null;
  }
  const isLight = backgroundColor.toLowerCase() === "#f4f6f9";
  return (
    <View
      testID="dev-ad-banner-slot"
      style={[styles.container, { backgroundColor, borderTopColor: dividerColor }]}
    >
      <View
        style={[
          styles.pill,
          { borderColor: isLight ? "#94A3B8" : "rgba(148, 163, 184, 0.45)" },
        ]}
      >
        <Text style={[styles.pillText, { color: isLight ? "#475569" : "#94A3B8" }]}>
          AdMob Adaptive Banner (Test Slot)
        </Text>
      </View>
    </View>
  );
}

export async function shareQuoteDocument(params: {
  quoteId: string;
  text: string;
  html: string;
  format: "text" | "html";
}): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }
  if (params.format === "html" && typeof document !== "undefined") {
    const blob = new Blob([params.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${params.quoteId.toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(params.text);
    return true;
  }
  return true;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderTopWidth: 1,
    paddingTop: 10,
    paddingBottom: 6,
    minHeight: 60,
  },
  pill: {
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.35)",
    borderStyle: "dashed",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pillText: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});
