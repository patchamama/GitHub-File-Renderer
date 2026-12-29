package app;

import android.Manifest;
import android.app.Activity;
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
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** The web app in a window of its own. Its service worker keeps the page and the apps, so after the first time no network is needed. */
public class MainActivity extends Activity {
    private static final String HOME = "https://patchamama.github.io/GitHub-File-Renderer/app/";
    private static final int CAMERA = 1, PICTURE = 2;
    private WebView web;
    private PermissionRequest waiting;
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
            @Override public void onPermissionRequest(PermissionRequest r) {   // only the camera, only for our own page
                boolean camera = false;
                for (String x : r.getResources()) camera |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x);
                if (!camera || !HOME.startsWith(r.getOrigin().toString())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) grant(r);
                else { waiting = r; requestPermissions(new String[] { Manifest.permission.CAMERA }, CAMERA); }
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (chosen != null) chosen.onReceiveValue(null);
                chosen = done;
                try { startActivityForResult(p.createIntent(), PICTURE); } catch (ActivityNotFoundException e) { chosen = null; return false; }
                return true;
            }
        });
        FrameLayout room = new FrameLayout(this);   // the page stays clear of the bars of the system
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

    private static void grant(PermissionRequest r) { r.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code != CAMERA || waiting == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) grant(waiting); else waiting.deny();
        waiting = null;
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICTURE || chosen == null) return;
        chosen.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        chosen = null;
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
