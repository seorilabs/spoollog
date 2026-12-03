import React from "react";
import { Share } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import {
  AnchoredBanner,
  useAppBootstrap,
  type AppBootstrapController,
  type AppBootstrapOptions,
  type PlatformAdUnitIdOverrides,
} from "@seorilabs/app-mobile-kit";
import type { KeyValueStoragePort } from "@seorilabs/product-core";

// Read EXPO_PUBLIC_ADMOB_* inside app source (not node_modules) so Expo/Metro
// statically inlines production AdMob unit IDs into the release Hermes bundle.
const APP_ADMOB_UNIT_IDS: PlatformAdUnitIdOverrides = {
  android: {
    banner: process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_OPEN_ID,
  },
  ios: {
    banner: process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_OPEN_ID,
  },
};

export interface PlatformBootstrapController {
  ready: boolean;
  consent: AppBootstrapController["consent"];
  storage: KeyValueStoragePort;
  recordCoreTaskCompleted: (placement?: string) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  showRewardedUnlock: (placement?: string) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  openPrivacyOptions: () => Promise<AppBootstrapController["consent"]>;
  exportLocalBackup: () => Promise<string>;
  clearAllLocalData: () => Promise<void>;
  suppressNextAppOpen: (durationMs?: number) => void;
}

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate?: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrapController {
  const bootstrapOptions: AppBootstrapOptions = {
    appSlug: options.appSlug,
    adUnitIds: APP_ADMOB_UNIT_IDS,
    onHydrate: options.onHydrate,
  };
  return useAppBootstrap(bootstrapOptions);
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
  return (
    <AnchoredBanner
      canRequestAds={canRequestAds}
      adUnitIds={APP_ADMOB_UNIT_IDS}
      backgroundColor={backgroundColor}
      dividerColor={dividerColor}
    />
  );
}

export async function shareQuoteDocument(params: {
  quoteId: string;
  text: string;
  html: string;
  format: "text" | "html";
}): Promise<boolean> {
  if (params.format === "html") {
    const file = new File(Paths.cache, `${params.quoteId.toLowerCase()}.html`);
    file.write(params.html);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: "text/html",
        dialogTitle: params.quoteId,
      });
      return true;
    }
  }
  await Share.share({ message: params.text, title: params.quoteId });
  return true;
}
