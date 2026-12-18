package com.vilanow.myvila;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Share sheet for the website's share and download buttons (see NativeShare).
        getBridge().getWebView().addJavascriptInterface(
            new NativeShare(this, getBridge().getWebView()), "MyVilaNative");
    }
}
