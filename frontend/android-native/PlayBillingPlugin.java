package com.minadiction.game;

import android.util.Log;
import androidx.annotation.NonNull;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.AcknowledgePurchaseResponseListener;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetailsResponseListener;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Capacitor plugin wrapping Google Play Billing Library v8.
 *
 * Exposed methods (JS side):
 *   PlayBilling.connect()            → connects BillingClient.
 *   PlayBilling.queryProducts({ids}) → returns localized prices for product IDs.
 *   PlayBilling.purchase({productId})→ launches the Play Store purchase sheet.
 *
 * Emits:
 *   playPurchase: { productId, purchaseToken, orderId, packageName, signature }
 *
 * IMPORTANT — the JS layer must send the {productId, purchaseToken} pair to
 * the backend (/api/payments/play/verify). Only after the backend confirms
 * the purchase, JS calls PlayBilling.acknowledge({purchaseToken}) to finalize.
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final String TAG = "PlayBillingPlugin";
    private BillingClient billingClient;
    private final Map<String, ProductDetails> productCache = new HashMap<>();

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases()
                .build();
    }

    @PluginMethod
    public void connect(PluginCall call) {
        if (billingClient == null) {
            billingClient = BillingClient.newBuilder(getContext())
                    .setListener(this)
                    .enablePendingPurchases()
                    .build();
        }
        if (billingClient.isReady()) {
            JSObject ret = new JSObject();
            ret.put("connected", true);
            call.resolve(ret);
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                JSObject ret = new JSObject();
                ret.put("connected", billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK);
                ret.put("responseCode", billingResult.getResponseCode());
                ret.put("debugMessage", billingResult.getDebugMessage());
                call.resolve(ret);
            }
            @Override
            public void onBillingServiceDisconnected() {
                // Auto-reconnect on next call
                Log.w(TAG, "Billing service disconnected");
            }
        });
    }

    @PluginMethod
    public void queryProducts(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null || ids.length() == 0) {
            call.reject("Missing 'ids' array");
            return;
        }
        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        for (int i = 0; i < ids.length(); i++) {
            try {
                String id = ids.getString(i);
                productList.add(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build());
            } catch (Exception e) { /* skip */ }
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList).build();
        billingClient.queryProductDetailsAsync(params, new ProductDetailsResponseListener() {
            @Override
            public void onProductDetailsResponse(@NonNull BillingResult billingResult,
                                                 @NonNull List<ProductDetails> productDetailsList) {
                JSArray arr = new JSArray();
                for (ProductDetails pd : productDetailsList) {
                    productCache.put(pd.getProductId(), pd);
                    JSObject o = new JSObject();
                    o.put("productId", pd.getProductId());
                    o.put("name", pd.getName());
                    o.put("title", pd.getTitle());
                    ProductDetails.OneTimePurchaseOfferDetails offer = pd.getOneTimePurchaseOfferDetails();
                    if (offer != null) {
                        o.put("price", offer.getFormattedPrice());
                        o.put("priceMicros", offer.getPriceAmountMicros());
                        o.put("currency", offer.getPriceCurrencyCode());
                    }
                    arr.put(o);
                }
                JSObject ret = new JSObject();
                ret.put("products", arr);
                ret.put("responseCode", billingResult.getResponseCode());
                call.resolve(ret);
            }
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        if (productId == null) { call.reject("Missing 'productId'"); return; }
        ProductDetails pd = productCache.get(productId);
        if (pd == null) { call.reject("Product not in cache — call queryProducts first"); return; }
        BillingFlowParams.ProductDetailsParams pdp = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(pd).build();
        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Arrays.asList(pdp))
                .build();
        BillingResult br = billingClient.launchBillingFlow(getActivity(), flowParams);
        JSObject ret = new JSObject();
        ret.put("launched", br.getResponseCode() == BillingClient.BillingResponseCode.OK);
        ret.put("responseCode", br.getResponseCode());
        ret.put("debugMessage", br.getDebugMessage());
        call.resolve(ret);
    }

    @PluginMethod
    public void acknowledge(PluginCall call) {
        String purchaseToken = call.getString("purchaseToken");
        if (purchaseToken == null) { call.reject("Missing 'purchaseToken'"); return; }
        AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchaseToken).build();
        billingClient.acknowledgePurchase(params, new AcknowledgePurchaseResponseListener() {
            @Override
            public void onAcknowledgePurchaseResponse(@NonNull BillingResult billingResult) {
                JSObject ret = new JSObject();
                ret.put("acknowledged", billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK);
                ret.put("responseCode", billingResult.getResponseCode());
                call.resolve(ret);
            }
        });
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult billingResult, List<Purchase> purchases) {
        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) {
                if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                JSObject data = new JSObject();
                JSArray ids = new JSArray();
                for (String pid : p.getProducts()) ids.put(pid);
                data.put("productIds", ids);
                data.put("productId", p.getProducts().isEmpty() ? null : p.getProducts().get(0));
                data.put("purchaseToken", p.getPurchaseToken());
                data.put("orderId", p.getOrderId());
                data.put("packageName", p.getPackageName());
                data.put("signature", p.getSignature());
                data.put("acknowledged", p.isAcknowledged());
                notifyListeners("playPurchase", data);
            }
        } else {
            JSObject data = new JSObject();
            data.put("error", true);
            data.put("responseCode", billingResult.getResponseCode());
            data.put("debugMessage", billingResult.getDebugMessage());
            notifyListeners("playPurchaseError", data);
        }
    }
}
