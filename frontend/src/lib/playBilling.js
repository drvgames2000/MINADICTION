// PlayBilling bridge — talks to the Capacitor native plugin on Android.
// On the web (preview/dev) all calls are stubs that resolve "not-supported".
//
// Native plugin contract (Android side, see /app/frontend/android-native/PlayBillingPlugin.java):
//   connect()                  → {connected, responseCode, debugMessage}
//   queryProducts({ids})       → {products:[{productId,price,priceMicros,currency,...}], responseCode}
//   purchase({productId})      → {launched, responseCode, debugMessage}
//   acknowledge({purchaseToken}) → {acknowledged, responseCode}
//   addListener('playPurchase', cb)      → cb({productId, purchaseToken, orderId, ...})
//   addListener('playPurchaseError', cb) → cb({responseCode, debugMessage})

let cap = null;
let nativePlugin = null;
let isNative = false;

try {
  // eslint-disable-next-line global-require
  cap = require('@capacitor/core');
  isNative = cap.Capacitor && cap.Capacitor.isNativePlatform && cap.Capacitor.isNativePlatform();
  if (isNative && cap.registerPlugin) {
    nativePlugin = cap.registerPlugin('PlayBilling');
  }
} catch (_) { /* web build — Capacitor absent */ }

export const isPlayBillingAvailable = () => isNative && !!nativePlugin;

export const connect = async () => {
  if (!isPlayBillingAvailable()) return { connected: false, reason: 'not-native' };
  return nativePlugin.connect();
};

export const queryProducts = async (ids) => {
  if (!isPlayBillingAvailable()) return { products: [], reason: 'not-native' };
  return nativePlugin.queryProducts({ ids });
};

export const purchase = async (productId) => {
  if (!isPlayBillingAvailable()) return { launched: false, reason: 'not-native' };
  return nativePlugin.purchase({ productId });
};

export const acknowledge = async (purchaseToken) => {
  if (!isPlayBillingAvailable()) return { acknowledged: false };
  return nativePlugin.acknowledge({ purchaseToken });
};

export const onPurchase = (cb) => {
  if (!isPlayBillingAvailable()) return () => {};
  const handle = nativePlugin.addListener('playPurchase', cb);
  return () => handle.then ? handle.then((h) => h.remove()) : handle.remove();
};

export const onPurchaseError = (cb) => {
  if (!isPlayBillingAvailable()) return () => {};
  const handle = nativePlugin.addListener('playPurchaseError', cb);
  return () => handle.then ? handle.then((h) => h.remove()) : handle.remove();
};
