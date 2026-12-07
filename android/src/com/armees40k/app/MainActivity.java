package com.armees40k.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "app.armees40k.local";
    private static final String START = "https://" + HOST + "/index.html";
    private static final int REQ_FILE = 1, REQ_SAVE = 2, REQ_CAM = 3;
    private PermissionRequest camReq;
    /** Adresse de mise à jour par défaut (modifiable dans l'app). */
    private static final String DEFAULT_UPDATE_URL = "https://raw.githubusercontent.com/delevallez62-lgtm/armees40k-app./main/index.html";
    /** Ta page sur Claude : toujours la dernière version, données synchronisées avec ton compte. */
    private static final String ONLINE = "https://claude.ai/artifact/WSNePThxfvBfXjNFPHaaQw";
    private SharedPreferences prefs;
    private boolean offlineShown;

    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private String pendingSave;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0d1511);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        prefs = getSharedPreferences("a40k", MODE_PRIVATE);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if (path == null || path.equals("/")) path = "/index.html";
                try {
                    // Fichiers volumineux (modèle du traducteur) : le téléchargement par morceaux (en-tête Range) reçoit un 206
                    String rg = r.getRequestHeaders() == null ? null : r.getRequestHeaders().get("Range");
                    if (rg != null && !path.equals("/index.html")) {
                        java.util.regex.Matcher rm = java.util.regex.Pattern.compile("bytes=(\\d+)-(\\d*)").matcher(rg.trim());
                        if (rm.matches()) {
                            String an = path.substring(1);
                            long total = -1;
                            try (android.content.res.AssetFileDescriptor fd = getAssets().openFd(an)) { total = fd.getLength(); } catch (Exception ignored) {}
                            if (total < 0) { InputStream c = getAssets().open(an); byte[] cb = new byte[65536]; int cn; total = 0; while ((cn = c.read(cb)) > 0) total += cn; c.close(); }
                            long a0 = Long.parseLong(rm.group(1));
                            long b0 = rm.group(2).isEmpty() ? total - 1 : Math.min(total - 1, Long.parseLong(rm.group(2)));
                            if (a0 > b0 || a0 >= total) return new WebResourceResponse("text/plain", "utf-8", 416, "Range Not Satisfiable", null, null);
                            InputStream rin = getAssets().open(an);
                            long sk = a0; while (sk > 0) { long z = rin.skip(sk); if (z <= 0) break; sk -= z; }
                            byte[] part = new byte[(int) (b0 - a0 + 1)]; int got = 0;
                            while (got < part.length) { int z = rin.read(part, got, part.length - got); if (z < 0) break; got += z; }
                            rin.close();
                            Map<String, String> h2 = new HashMap<>();
                            h2.put("Access-Control-Allow-Origin", "*");
                            h2.put("Cache-Control", "no-cache");
                            h2.put("Accept-Ranges", "bytes");
                            h2.put("Content-Range", "bytes " + a0 + "-" + b0 + "/" + total);
                            h2.put("Content-Length", String.valueOf(got));
                            return new WebResourceResponse(mime(path), "utf-8", 206, "Partial Content", h2, new java.io.ByteArrayInputStream(part, 0, got));
                        }
                    }
                    File upd = new File(getFilesDir(), "index.html");
                    InputStream in = path.equals("/index.html") && upd.exists()
                        ? new FileInputStream(upd) : getAssets().open(path.substring(1));
                    if (path.equals("/index.html")) {
                        // La mise à jour ne se fait qu'au clic sur ⟳ : on neutralise l'ancienne vérification automatique au lancement
                        ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] bf = new byte[16384]; int rn;
                        while ((rn = in.read(bf)) > 0) bo.write(bf, 0, rn);
                        in.close();
                        String pg = new String(bo.toByteArray(), StandardCharsets.UTF_8).replace("!sessionStorage.getItem(\"a40kchk\")", "false");
                        in = new java.io.ByteArrayInputStream(pg.getBytes(StandardCharsets.UTF_8));
                    }
                    WebResourceResponse res = new WebResourceResponse(mime(path), "utf-8", in);
                    Map<String, String> h = new HashMap<>();
                    h.put("Access-Control-Allow-Origin", "*");
                    h.put("Cache-Control", "no-cache");
                    res.setResponseHeaders(h);
                    return res;
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
                }
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                // Pas de connexion : on bascule sur la copie hors ligne.
                if (r.isForMainFrame() && !HOST.equals(r.getUrl().getHost())) openOffline(true);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String h = u.getHost() == null ? "" : u.getHost();
                if (HOST.equals(h) || isClaude(h)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(() -> {
                    boolean video = false;
                    for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) video = true;
                    String h = r.getOrigin() == null || r.getOrigin().getHost() == null ? "" : r.getOrigin().getHost();
                    if (!video || !(HOST.equals(h) || isClaude(h))) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        if (camReq != null) camReq.deny();
                        camReq = r;
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM);
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest r) { if (camReq == r) camReq = null; }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i;
                try { i = p.createIntent(); } catch (Exception e) { i = new Intent(Intent.ACTION_GET_CONTENT); i.setType("*/*"); }
                i.addCategory(Intent.CATEGORY_OPENABLE);
                try {
                    startActivityForResult(Intent.createChooser(i, null), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });

        if (state != null) web.restoreState(state);
        else start();
    }

    private static boolean isClaude(String h) {
        return h.equals("claude.ai") || h.endsWith(".claude.ai") || h.equals("claude.com") || h.endsWith(".claude.com")
            || h.endsWith("anthropic.com") || h.endsWith("claudeusercontent.com");
    }

    private boolean online() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkCapabilities c = cm.getNetworkCapabilities(cm.getActiveNetwork());
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) { return true; }
    }

    private void start() {
        if (prefs.getBoolean("sync", false) && online()) { offlineShown = false; web.loadUrl(ONLINE); }
        else if (online()) launchUpdate();
        else openOffline(false);
    }

    /** Mise à jour au lancement : on télécharge la dernière version AVANT d'afficher l'application (4 s maximum). */
    private void launchUpdate() {
        web.loadData("<html><body style='margin:0;background:#0d1511;color:#e6efe9;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh'><div style='text-align:center'><div style='font-size:34px'>&#9881;</div><div style='font-size:16px;opacity:.85'>Mise &#224; jour&#8230;</div></div></body></html>", "text/html", "utf-8");
        final boolean[] done = {false};
        new Thread(() -> {
            try { fetchAndInstall(DEFAULT_UPDATE_URL, 4000, 8000); } catch (Exception ignored) {}
            synchronized (done) { if (done[0]) return; done[0] = true; }
            runOnUiThread(() -> openOffline(false));
        }).start();
        // garde-fou : si le réseau traîne, on lance l'application telle quelle après 9 s
        web.postDelayed(() -> {
            synchronized (done) { if (done[0]) return; done[0] = true; }
            openOffline(false);
        }, 9000);
    }

    /** Télécharge une page « Mes armées 40k » et l'installe ; renvoie "ok", "same" ou un message d'erreur. */
    private String fetchAndInstall(String url, int connMs, int readMs) throws Exception {
        String sep = url.contains("?") ? "&" : "?";
        HttpURLConnection c = (HttpURLConnection) new URL(url + sep + "t=" + System.currentTimeMillis()).openConnection();
        c.setConnectTimeout(connMs); c.setReadTimeout(readMs);
        c.setRequestProperty("Cache-Control", "no-cache");
        int code = c.getResponseCode();
        if (code != 200) throw new Exception("le serveur a répondu " + code);
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        try (InputStream in = c.getInputStream()) { byte[] buf = new byte[16384]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); }
        return install(new String(b.toByteArray(), StandardCharsets.UTF_8));
    }

    private void openOffline(boolean noNet) {
        if (offlineShown) return;
        offlineShown = true;
        web.loadUrl(START);
        if (noNet) toast("Pas de connexion : version hors ligne (non synchronisée)");
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".gz")) return "application/gzip";
        if (p.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    class Bridge {
        @JavascriptInterface
        public void checkApk() { runOnUiThread(() -> { if (apkUp == null) apkUp = new ApkUpdater(MainActivity.this, prefs); apkUp.check(true); }); }
        @JavascriptInterface
        public String apkVersion() { return apkUp == null ? "" : apkUp.currentName(); }
        @JavascriptInterface
        public String info() {
            try {
                File f = new File(getFilesDir(), "index.html");
                JSONObject o = new JSONObject();
                o.put("custom", f.exists());
                o.put("date", f.exists() ? new SimpleDateFormat("dd/MM/yyyy à HH:mm", Locale.FRANCE).format(new Date(f.lastModified())) : "");
                o.put("url", DEFAULT_UPDATE_URL);
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface
        public String installHtml(String html) { return install(html); }

        @JavascriptInterface
        public void goOnline() {
            runOnUiThread(() -> { prefs.edit().putBoolean("sync", true).apply(); start(); });
        }

        @JavascriptInterface
        public void stayOffline() { prefs.edit().putBoolean("sync", false).apply(); }

        @JavascriptInterface
        public boolean syncOn() { return prefs.getBoolean("sync", true); }

        @JavascriptInterface
        public void resetBuiltIn() { new File(getFilesDir(), "index.html").delete(); }

        @JavascriptInterface
        public void updateFromUrl(final String url) {
            new Thread(() -> {
                String msg; boolean ok = false;
                try {
                    String sep = url.contains("?") ? "&" : "?";
                    HttpURLConnection c = (HttpURLConnection) new URL(url + sep + "t=" + System.currentTimeMillis()).openConnection();
                    c.setConnectTimeout(15000); c.setReadTimeout(30000);
                    c.setRequestProperty("Cache-Control", "no-cache");
                    int code = c.getResponseCode();
                    if (code != 200) throw new Exception("le serveur a répondu " + code);
                    ByteArrayOutputStream b = new ByteArrayOutputStream();
                    try (InputStream in = c.getInputStream()) { byte[] buf = new byte[16384]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); }
                    String r = install(new String(b.toByteArray(), StandardCharsets.UTF_8));
                    ok = "ok".equals(r);
                    msg = ok ? "Nouvelle version installée ! Redémarrage…" : "same".equals(r) ? "Tu as déjà la dernière version." : r;
                } catch (Exception e) { msg = "Échec du téléchargement : " + e.getMessage(); }
                final String m = JSONObject.quote(msg); final boolean k = ok;
                runOnUiThread(() -> web.evaluateJavascript("window.a40kUpd&&a40kUpd(" + k + "," + m + ")", null));
            }).start();
        }

        @JavascriptInterface
        public void saveFile(final String name, final String content) {
            runOnUiThread(() -> {
                pendingSave = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_SAVE); }
                catch (Exception e) { pendingSave = null; toast("Impossible d'ouvrir l'enregistrement de fichier"); }
            });
        }
    }

    /** Adapte une page « Mes armées 40k » venant de Claude puis l'installe à la place de la version embarquée. */
    private String install(String html) {
        try {
            if (html == null || html.length() < 1000) return "Fichier vide ou incomplet.";
            int a = html.indexOf("<!DOCTYPE html>");
            if (a > 0) { // page enveloppée par Claude : on garde le document intérieur
                html = html.substring(a);
                int last = html.lastIndexOf("</html>");
                int prev = last > 0 ? html.lastIndexOf("</html>", last - 1) : -1;
                if (prev > 0) html = html.substring(0, prev + 7);
            }
            if (!html.contains("armees40k") || !html.contains("<script")) return "Ce fichier n'est pas une version de Mes armées 40k.";
            html = html.replace("for(const b of[\"https://cdnjs", "for(const b of[\"lib/\",\"https://cdnjs");
            String extra;
            try (InputStream in = getAssets().open("app-extra.js")) {
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
                while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                extra = new String(b.toByteArray(), StandardCharsets.UTF_8);
            }
            int i = html.lastIndexOf("</body>");
            html = i >= 0 ? html.substring(0, i) + extra + html.substring(i) : html + extra;
            File cur = new File(getFilesDir(), "index.html");
            if (cur.exists() && cur.length() == html.getBytes(StandardCharsets.UTF_8).length) {
                try (InputStream in = new FileInputStream(cur)) {
                    ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
                    while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                    if (new String(b.toByteArray(), StandardCharsets.UTF_8).equals(html)) return "same";
                }
            }
            File tmp = new File(getFilesDir(), "index.tmp");
            try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(html.getBytes(StandardCharsets.UTF_8)); }
            if (!tmp.renameTo(new File(getFilesDir(), "index.html"))) return "Impossible d'enregistrer la mise à jour.";
            return "ok";
        } catch (Exception e) { return "Erreur : " + e.getMessage(); }
    }

    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == REQ_CAM) {
            PermissionRequest r = camReq;
            camReq = null;
            if (r != null) {
                if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                else { r.deny(); toast("Caméra refusée : autorise-la dans Réglages Android > Applications > Mes armées 40k > Autorisations"); }
            }
        } else super.onRequestPermissionsResult(req, perms, res);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE) {
            if (fileCb != null) {
                Uri[] r = null;
                if (res == RESULT_OK && data != null) {
                    if (data.getClipData() != null) {
                        int n = data.getClipData().getItemCount();
                        r = new Uri[n];
                        for (int k = 0; k < n; k++) r[k] = data.getClipData().getItemAt(k).getUri();
                    } else if (data.getData() != null) r = new Uri[]{data.getData()};
                }
                fileCb.onReceiveValue(r);
                fileCb = null;
            }
        } else if (req == REQ_SAVE) {
            String c = pendingSave;
            pendingSave = null;
            if (res == RESULT_OK && data != null && data.getData() != null && c != null) {
                try (OutputStream o = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    o.write(c.getBytes(StandardCharsets.UTF_8));
                    toast("Sauvegarde enregistrée");
                } catch (Exception e) { toast("Échec de l'enregistrement : " + e.getMessage()); }
            }
        } else super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        // Ferme d'abord une fenêtre ouverte dans l'app (Échap), sinon quitte.
        web.evaluateJavascript(
            "(function(){var o=document.querySelectorAll('.ov');if(o.length){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));" +
            "var l=document.querySelectorAll('.ov');if(l.length===o.length){var x=l[l.length-1].querySelector('.cx,[data-act=close],[data-x=c]');if(x)x.click();else l[l.length-1].remove();}return 1}var d=document.querySelector('#dzp.on');if(d){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return 1}return 0})()",
            v -> { if (!"1".equals(v)) { if (web.canGoBack()) web.goBack(); else finish(); } });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    private ApkUpdater apkUp;
    @Override protected void onResume() {
        super.onResume(); web.onResume();
        /* Plus de fenêtre « Nouvelle version disponible » au lancement : l'application se met à jour d'elle-même
           (page chargée au démarrage). La vérification de l'APK reste possible à la demande (Bridge.checkApk). */
    }
}
