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

// ─── PRODUCTION AdMob IDs (MINADICTION, Android) ─────────────────────────────
// App ID:    ca-app-pub-7045542429129154~2557418137
//            (declared in AndroidManifest.xml as
//             <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" .../>)
// Rewarded:  ca-app-pub-7045542429129154/6560242326  ("5 gemas MINEADICT")
// ─────────────────────────────────────────────────────────────────────────────
export const ADMOB_APP_ID = "ca-app-pub-7045542429129154~2557418137";
export const REWARDED_AD_UNIT_ID = "ca-app-pub-7045542429129154/6560242326";

// Google's reserved test ad unit, used when running a debug build so we never
// accidentally request a real ad during development (AdMob can ban accounts
// that self-click their own production units).
const REWARDED_AD_UNIT_ID_TEST = "ca-app-pub-3940256099942544/5224354917";

// Flip to `false` only when shipping a signed release that has finished AdMob
// review. The flag also gets forwarded to `prepareRewardVideoAd({ isTesting })`.
const USE_TEST_ADS = false;

let initialized = false;

async function ensureInit() {
  if (initialized || !admob || !isNative) return;
  try {
    await admob.AdMob.initialize({
      // We don't request ATT (iOS only) here — Android uses UMP for consent.
      requestTrackingAuthorization: false,
      // `initializeForTesting` adds the current device as a test-device so
      // Google won't penalize you while you're QA-ing the build. Set to false
      // for the public release.
      initializeForTesting: USE_TEST_ADS,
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
      adId: USE_TEST_ADS ? REWARDED_AD_UNIT_ID_TEST : REWARDED_AD_UNIT_ID,
      isTesting: USE_TEST_ADS,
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
