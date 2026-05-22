// AdMob bridge — uses @capacitor-community/admob if installed on native Android.
// On web (dev/preview) all calls resolve gracefully so the UI button still works:
// `showRewarded()` resolves with {rewarded: true} after a short delay to simulate the ad.

let admob = null;
let isNative = false;

try {
  // eslint-disable-next-line global-require
  const cap = require('@capacitor/core');
  isNative = cap.Capacitor && cap.Capacitor.isNativePlatform && cap.Capacitor.isNativePlatform();
} catch (_) { /* web */ }

try {
  if (isNative) {
    // Optional native plugin — only loaded when installed in the Android build.
    // eslint-disable-next-line global-require
    admob = require(/* webpackIgnore: true */ '@capacitor-community/admob');
  }
} catch (_) { /* plugin not installed yet — falls back to stub */ }

// AdMob unit IDs — REPLACE with your real production IDs before publishing.
// Test IDs from Google: https://developers.google.com/admob/android/test-ads
const REWARDED_AD_UNIT_ID_TEST = "ca-app-pub-3940256099942544/5224354917";

let initialized = false;

async function ensureInit() {
  if (initialized || !admob || !isNative) return;
  try {
    await admob.AdMob.initialize({
      requestTrackingAuthorization: false,
      initializeForTesting: true,
    });
    initialized = true;
  } catch (e) {
    // ignore — fallback to stub
  }
}

export const isAdmobAvailable = () => isNative && !!admob;

/**
 * Show a rewarded ad. Resolves with {rewarded: true} once the user has earned the reward,
 * or {rewarded: false, reason} if the ad was dismissed early / failed to load.
 * On the web stub, simulates a 2-second ad and always rewards.
 */
export async function showRewarded() {
  if (!isAdmobAvailable()) {
    // Web stub — pretend the user watched a 2s ad
    await new Promise((r) => setTimeout(r, 2000));
    return { rewarded: true, stub: true };
  }
  try {
    await ensureInit();
    await admob.AdMob.prepareRewardVideoAd({
      adId: REWARDED_AD_UNIT_ID_TEST,
      isTesting: true,
    });
    let rewarded = false;
    const onReward = admob.AdMob.addListener("onRewardedVideoReward", () => {
      rewarded = true;
    });
    const closed = new Promise((resolve) => {
      const sub = admob.AdMob.addListener("onRewardedVideoAdClosed", () => {
        sub.remove();
        onReward.remove();
        resolve();
      });
    });
    await admob.AdMob.showRewardVideoAd();
    await closed;
    return { rewarded, reason: rewarded ? null : "dismissed" };
  } catch (e) {
    return { rewarded: false, reason: String(e) };
  }
}
