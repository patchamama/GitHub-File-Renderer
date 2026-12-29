package app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONException;
import org.json.JSONObject;

/** The web app in a window of its own. Its service worker keeps the page and the apps, so after the first time no network is needed. */
public class MainActivity extends Activity {
    private static final String HOME = "https://patchamama.github.io/GitHub-File-Renderer/app/";
    private static final int DEVICES = 1, PICTURE = 2;
    private WebView web;
    private Runnable granted, refused;
    private Bluetooth bluetooth;
    private Sensors sensors;
    private View whole;
    private WebChromeClient.CustomViewCallback leave;
    private FrameLayout room;
    private final Set<String> yes = new HashSet<>();   // what was allowed to which app, until this program is closed
    private ValueCallback<Uri[]> chosen;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView v, String url, Bitmap icon) { if (sensors != null) sensors.stop(); }   // they were for the page before
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String to = r.getUrl().toString(), s = r.getUrl().getScheme();
                if (to.startsWith(HOME)) return false;
                if ("https".equals(s) || "http".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* no browser */ }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, getString(R.string.first), "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {   // camera and microphone, for each app by itself
                boolean camera = false, sound = false;
                for (String x : r.getResources()) { camera |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x); sound |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x); }
                if (!camera && !sound) { r.deny(); return; }
                List<String> give = new ArrayList<>(), need = new ArrayList<>();
                if (camera) { give.add(PermissionRequest.RESOURCE_VIDEO_CAPTURE); need.add(Manifest.permission.CAMERA); }
                if (sound) { give.add(PermissionRequest.RESOURCE_AUDIO_CAPTURE); need.add(Manifest.permission.RECORD_AUDIO); }
                ask(r.getOrigin().toString(), camera && sound ? 3 : camera ? 0 : 1, need, () -> r.grant(give.toArray(new String[0])), r::deny);
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback c) {
                List<String> need = new ArrayList<>();
                need.add(Manifest.permission.ACCESS_FINE_LOCATION);
                need.add(Manifest.permission.ACCESS_COARSE_LOCATION);
                ask(origin, 2, need, () -> c.invoke(origin, true, false), () -> c.invoke(origin, false, false));
            }
            @Override public void onShowCustomView(View v, CustomViewCallback c) {   // a game or a video that fills the screen
                if (whole != null) { c.onCustomViewHidden(); return; }
                whole = v; leave = c; web.setVisibility(View.GONE); room.addView(v);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
            }
            @Override public void onHideCustomView() {
                if (whole == null) return;
                room.removeView(whole); whole = null; web.setVisibility(View.VISIBLE); getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE); leave.onCustomViewHidden();
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (chosen != null) chosen.onReceiveValue(null);
                chosen = done;
                try { startActivityForResult(p.createIntent(), PICTURE); } catch (ActivityNotFoundException e) { chosen = null; return false; }
                return true;
            }
        });
        web.getSettings().setGeolocationEnabled(true);
        room = new FrameLayout(this);   // the page stays clear of the bars of the system
        room.setBackgroundColor(0xFF14171C);
        room.addView(web);
        if (Build.VERSION.SDK_INT >= 30) room.setOnApplyWindowInsetsListener((v, i) -> {
            Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsets.CONSUMED;
        });
        web.addJavascriptInterface(new Phone(), "Phone");
        setContentView(room);
        if (state == null || web.restoreState(state) == null) web.loadUrl(address(getIntent()));
    }

    /** An icon made for one app opens that one. */
    private static String address(Intent i) {
        String id = i == null ? null : i.getStringExtra("app");
        return id != null && id.matches("[0-9a-f]{10}") ? HOME + "?app=" + id : HOME;
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (i.hasExtra("app")) web.loadUrl(address(i)); }

    /** What the page may ask of the phone. The system asks the person before it puts an icon. */
    private class Phone {
        @JavascriptInterface public String preset() { return getString(R.string.code); }
        @JavascriptInterface public boolean hasBluetooth() { return Bluetooth.adapter(MainActivity.this) != null; }
        @JavascriptInterface public void bluetooth(String text) {
            runOnUiThread(() -> {
                try {
                    JSONObject o = new JSONObject(text);
                    if (bluetooth == null) bluetooth = new Bluetooth(MainActivity.this, a -> web.evaluateJavascript("window.__bluetooth && window.__bluetooth(" + a + ")", null));
                    List<String> need = new ArrayList<>();
                    if (Build.VERSION.SDK_INT >= 31) { need.add(Manifest.permission.BLUETOOTH_SCAN); need.add(Manifest.permission.BLUETOOTH_CONNECT); } else need.add(Manifest.permission.ACCESS_FINE_LOCATION);
                    ask(HOME, 4, need, () -> bluetooth.run(o), () -> web.evaluateJavascript("window.__bluetooth && window.__bluetooth({id:" + o.optInt("id") + ",name:'NotAllowedError',error:'It was not allowed'})", null));
                } catch (JSONException e) { /* not from pad.js */ }
            });
        }
        /** All the sensors, for the page that is open: it gets them in window.__sensors. */
        @JavascriptInterface public void sensors(boolean on) {
            runOnUiThread(() -> {
                if (!on) { if (sensors != null) sensors.stop(); return; }
                if (sensors == null) sensors = new Sensors(MainActivity.this, l -> web.evaluateJavascript("window.__sensors && window.__sensors(" + l + ")", null));
                ask(HOME, 5, new ArrayList<>(), () -> {
                    sensors.start();
                    List<String> lack = sensors.lack();   // the pulse and the steps; without them the others go on
                    if (lack.isEmpty() || granted != null) return;
                    granted = refused = sensors::start;
                    requestPermissions(lack.toArray(new String[0]), DEVICES);
                }, () -> { /* the page goes on without them */ });
            });
        }
        @JavascriptInterface public String infrared() { return Sensors.infrared(MainActivity.this); }
        @JavascriptInterface public boolean flash() { return Sensors.flash(MainActivity.this); }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "0"; }
        }
        @JavascriptInterface public void pin(String id, String title, String picture) {
            ShortcutManager m = getSystemService(ShortcutManager.class);
            if (m == null || !m.isRequestPinShortcutSupported() || id == null || !id.matches("[0-9a-f]{10}") || title == null || title.trim().isEmpty()) return;
            Bitmap b = null;
            try { byte[] raw = Base64.decode(picture, Base64.DEFAULT); b = BitmapFactory.decodeByteArray(raw, 0, raw.length); } catch (RuntimeException e) { /* without its picture */ }
            Intent open = new Intent(MainActivity.this, MainActivity.class).setAction(Intent.ACTION_VIEW).putExtra("app", id);
            String name = title.length() > 40 ? title.substring(0, 40) : title;
            m.requestPinShortcut(new ShortcutInfo.Builder(MainActivity.this, id).setShortLabel(name).setIcon(b == null ? Icon.createWithResource(MainActivity.this, R.drawable.icon) : Icon.createWithBitmap(b)).setIntent(open).build(), null);
        }
    }

    private static final String[][] WORDS = {
        { "en", "%s wants to use %s", "the camera", "the microphone", "your position", "the camera and the microphone", "Bluetooth", "all the sensors" },
        { "es", "%s quiere usar %s", "la cámara", "el micrófono", "tu posición", "la cámara y el micrófono", "Bluetooth", "todos los sensores" },
        { "de", "%s möchte %s verwenden", "die Kamera", "das Mikrofon", "deinen Standort", "Kamera und Mikrofon", "Bluetooth", "alle Sensoren" },
        { "it", "%s vuole usare %s", "la fotocamera", "il microfono", "la tua posizione", "fotocamera e microfono", "Bluetooth", "tutti i sensori" },
        { "pt", "%s quer usar %s", "a câmera", "o microfone", "a sua posição", "a câmera e o microfone", "Bluetooth", "todos os sensores" },
        { "fr", "%s veut utiliser %s", "l'appareil photo", "le micro", "votre position", "l'appareil photo et le micro", "Bluetooth", "tous les capteurs" } };

    /** All the apps share one address, so the system would let every one in after the first: here each is asked about by its name. */
    private void ask(String origin, int what, List<String> need, Runnable ok, Runnable no) {
        String at = web.getUrl() == null ? "" : web.getUrl(), who = HOME.startsWith(origin.endsWith("/") ? origin : origin + "/") ? app(at) : origin, key = who + " " + what;
        Runnable system = () -> {
            List<String> lack = new ArrayList<>();
            for (String p : need) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) lack.add(p);
            if (lack.isEmpty() || need.contains(Manifest.permission.ACCESS_COARSE_LOCATION) && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { ok.run(); return; }
            if (refused != null) refused.run();
            granted = ok; refused = no;
            requestPermissions(lack.toArray(new String[0]), DEVICES);
        };
        if (who.isEmpty() || yes.contains(key)) { system.run(); return; }
        String[] w = WORDS[0];
        for (String[] x : WORDS) if (x[0].equals(Locale.getDefault().getLanguage())) w = x;
        String name = who.startsWith("http") || web.getTitle() == null || web.getTitle().isEmpty() ? who : web.getTitle();
        new AlertDialog.Builder(this).setMessage(String.format(w[1], "«" + name + "»", w[2 + what])).setPositiveButton(android.R.string.ok, (d, n) -> { yes.add(key); system.run(); }).setNegativeButton(android.R.string.cancel, (d, n) -> no.run()).setOnCancelListener(d -> no.run()).show();
    }
    private static final Pattern APP = Pattern.compile("(?:/app/|[?&]app=)([0-9a-f]{10})");
    /** The app that is open, or "" in our own page, which only uses the camera for the QR. */
    private static String app(String at) { Matcher m = APP.matcher(at); return m.find() ? m.group(1) : ""; }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code != DEVICES || granted == null) return;
        boolean all = results.length > 0, some = false;
        for (int i = 0; i < results.length; i++) { boolean ok = results[i] == PackageManager.PERMISSION_GRANTED; all &= ok; some |= ok && names[i].equals(Manifest.permission.ACCESS_COARSE_LOCATION); }
        Runnable next = all || some ? granted : refused;
        granted = refused = null;
        next.run();
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICTURE || chosen == null) return;
        chosen.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        chosen = null;
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { if (sensors != null) sensors.sleep(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (sensors != null) sensors.wake(); }
    @Override protected void onDestroy() { if (sensors != null) sensors.stop(); if (bluetooth != null) bluetooth.close(); super.onDestroy(); }
    @Override public void onBackPressed() { if (whole != null) { leave.onCustomViewHidden(); return; } if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
