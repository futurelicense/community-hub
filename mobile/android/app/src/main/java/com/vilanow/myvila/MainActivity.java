package com.vilanow.myvila;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    static final String SITE = "https://myvila.vilanow.com";
    static final String EXTRA_LINK = "myvila_link";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        AlertChannels.create(this);
        // Share sheet and push registration for the website (see NativeShare).
        getBridge().getWebView().addJavascriptInterface(
            new NativeShare(this, getBridge().getWebView()), "MyVilaNative");
        // Opened from an alert: go straight to it instead of playing the intro.
        openLink(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openLink(intent);
    }

    private void openLink(Intent intent) {
        if (intent == null) return;
        String link = intent.getStringExtra(EXTRA_LINK);
        intent.removeExtra(EXTRA_LINK);
        if (link == null || !link.startsWith("/") || link.startsWith("//")) return;
        getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(SITE + link));
    }
}
