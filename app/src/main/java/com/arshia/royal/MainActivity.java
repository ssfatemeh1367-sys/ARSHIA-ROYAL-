package com.arshia.royal;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.content.pm.ActivityInfo;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.JavascriptInterface;
import android.graphics.Color;
import android.net.wifi.WifiManager;
import android.net.Uri;
import android.content.Intent;
import android.webkit.ValueCallback;
import android.content.Context;
import androidx.webkit.WebViewAssetLoader;
import java.io.*;
import java.net.*;
import java.util.*;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int PICK_IMAGE_REQUEST = 201;
    private WebViewAssetLoader assetLoader;
    private volatile ServerSocket serverSocket;
    private volatile Socket peerSocket;
    private volatile BufferedReader peerIn;
    private volatile BufferedWriter peerOut;
    private volatile String roomCode = "";
    private final Handler main = new Handler(Looper.getMainLooper());

    private void immersive() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        );
    }
    @Override public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if (hasFocus) immersive(); }

    private void emit(String value) {
        final String safe = org.json.JSONObject.quote(value);
        main.post(() -> { if (web != null) web.evaluateJavascript("window.AR_NET_EVENT && window.AR_NET_EVENT(" + safe + ")", null); });
    }
    private synchronized void sendLine(String value) {
        try { if (peerOut != null) { peerOut.write(value); peerOut.newLine(); peerOut.flush(); } } catch (Exception e) { emit("DISCONNECTED"); }
    }
    private void listen(Socket socket, BufferedReader reader) {
        new Thread(() -> {
            try {
                String line;
                while ((line = reader.readLine()) != null) emit(line);
            } catch (Exception ignored) { }
            emit("DISCONNECTED");
        }, "RoyalRoomReader").start();
    }
    private String localHotspotIp() {
        try {
            Enumeration<NetworkInterface> all = NetworkInterface.getNetworkInterfaces();
            String fallback = "";
            while (all.hasMoreElements()) {
                NetworkInterface ni = all.nextElement();
                Enumeration<InetAddress> addresses = ni.getInetAddresses();
                while (addresses.hasMoreElements()) {
                    InetAddress a = addresses.nextElement();
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                        String ip = a.getHostAddress();
                        if (ip.startsWith("192.168.") || ip.startsWith("10.")) return ip;
                        if (fallback.isEmpty()) fallback = ip;
                    }
                }
            }
            return fallback.isEmpty() ? "192.168.43.1" : fallback;
        } catch (Exception e) { return "192.168.43.1"; }
    }
    private String wifiGateway() {
        try {
            WifiManager wm = (WifiManager)getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            int g = wm.getDhcpInfo().gateway;
            return (g & 255) + "." + ((g >> 8) & 255) + "." + ((g >> 16) & 255) + "." + ((g >> 24) & 255);
        } catch (Exception e) { return ""; }
    }

    public class RoyalBridge {
        @JavascriptInterface public String startRoom(String code) {
            stopRoom(); roomCode = code == null ? "" : code.trim();
            try {
                serverSocket = new ServerSocket(47891, 1, InetAddress.getByName("0.0.0.0"));
                new Thread(() -> {
                    try {
                        Socket s = serverSocket.accept();
                        s.setTcpNoDelay(true);
                        BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
                        BufferedWriter out = new BufferedWriter(new OutputStreamWriter(s.getOutputStream(), "UTF-8"));
                        String hello = in.readLine();
                        if (hello == null || !hello.equals("JOIN|" + roomCode)) {
                            out.write("BAD_CODE"); out.newLine(); out.flush(); s.close(); return;
                        }
                        peerSocket = s; peerIn = in; peerOut = out;
                        out.write("ROOM_JOINED"); out.newLine(); out.flush();
                        emit("JOINED");
                        listen(s, in);
                    } catch (Exception e) { emit("ROOM_ERROR:" + e.getMessage()); }
                }, "RoyalRoomHost").start();
                return "HOSTING:" + localHotspotIp();
            } catch (Exception e) { return "ERROR:" + e.getMessage(); }
        }
        @JavascriptInterface public String joinRoom(String code) {
            try {
                String gateway = wifiGateway();
                if (gateway.isEmpty()) return "ERROR:Wi-Fi gateway not found";
                Socket s = new Socket();
                s.connect(new InetSocketAddress(gateway, 47891), 4500);
                s.setTcpNoDelay(true);
                BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
                BufferedWriter out = new BufferedWriter(new OutputStreamWriter(s.getOutputStream(), "UTF-8"));
                out.write("JOIN|" + (code == null ? "" : code.trim())); out.newLine(); out.flush();
                s.setSoTimeout(4500);
                String answer = in.readLine();
                s.setSoTimeout(0);
                if (!"ROOM_JOINED".equals(answer)) { s.close(); return "ERROR:Wrong room code"; }
                peerSocket = s; peerIn = in; peerOut = out;
                listen(s, in);
                return "CONNECTED:" + gateway;
            } catch (Exception e) { return "ERROR:" + e.getMessage(); }
        }
        @JavascriptInterface public void sendGameData(String value) { sendLine(value == null ? "" : value.replace("\\n", " ")); }
        @JavascriptInterface public void stopRoom() {
            try { if (peerSocket != null) peerSocket.close(); } catch (Exception ignored) {}
            try { if (serverSocket != null) serverSocket.close(); } catch (Exception ignored) {}
            peerSocket = null; peerIn = null; peerOut = null; serverSocket = null;
        }
    }

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        immersive();
        getWindow().setStatusBarColor(Color.rgb(16,21,27));
        getWindow().setNavigationBarColor(Color.rgb(11,17,24));
        assetLoader = new WebViewAssetLoader.Builder().addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11,17,24));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.addJavascriptInterface(new RoyalBridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) { return assetLoader.shouldInterceptRequest(request.getUrl()); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("image/*");
                try { startActivityForResult(Intent.createChooser(intent, "Choose profile picture"), PICK_IMAGE_REQUEST); }
                catch (Exception e) { filePathCallback = null; return false; }
                return true;
            }
        });
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_IMAGE_REQUEST && filePathCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) result = new Uri[]{data.getData()};
            filePathCallback.onReceiveValue(result);
            filePathCallback = null;
        }
    }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onDestroy() { new RoyalBridge().stopRoom(); super.onDestroy(); }
}