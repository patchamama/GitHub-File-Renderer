package app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.ConsumerIrManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** All the sensors of the phone for the page that asks: first the list, then four times a second those that have changed. */
class Sensors implements SensorEventListener {
    interface Answer { void give(JSONArray l); }
    private static final int BATTERY = -1;
    private final Context home;
    private final Answer answer;
    private final SensorManager all;
    private final Handler hand = new Handler(Looper.getMainLooper());
    private final List<Sensor> list = new ArrayList<>();
    private final Map<Integer, JSONObject> fresh = new HashMap<>();
    private boolean on, awake = true;

    Sensors(Context home, Answer answer) { this.home = home; this.answer = answer; all = home.getSystemService(SensorManager.class); if (all != null) list.addAll(all.getSensorList(Sensor.TYPE_ALL)); }

    /** The word the page has for a type, "" for those that only have the name of the phone. */
    private static String kind(int type) {
        switch (type) {
            case Sensor.TYPE_ACCELEROMETER: return "accelerometer";
            case Sensor.TYPE_LINEAR_ACCELERATION: return "linear";
            case Sensor.TYPE_GRAVITY: return "gravity";
            case Sensor.TYPE_GYROSCOPE: return "gyroscope";
            case Sensor.TYPE_MAGNETIC_FIELD: return "magnetometer";
            case Sensor.TYPE_LIGHT: return "light";
            case Sensor.TYPE_PRESSURE: return "pressure";
            case Sensor.TYPE_AMBIENT_TEMPERATURE: return "temperature";
            case Sensor.TYPE_RELATIVE_HUMIDITY: return "humidity";
            case Sensor.TYPE_PROXIMITY: return "proximity";
            case Sensor.TYPE_HEART_RATE: return "heart";
            case Sensor.TYPE_STEP_COUNTER: return "steps";
            case Sensor.TYPE_GAME_ROTATION_VECTOR: return "rotation";
            case Sensor.TYPE_ROTATION_VECTOR: return "turnNorth";
            case 36: return "hinge";   // TYPE_HINGE_ANGLE, Android 11
            default: return "";
        }
    }
    private static String permission(int type) {
        if (type == Sensor.TYPE_HEART_RATE || type == Sensor.TYPE_HEART_BEAT) return Manifest.permission.BODY_SENSORS;
        if (Build.VERSION.SDK_INT >= 29 && (type == Sensor.TYPE_STEP_COUNTER || type == Sensor.TYPE_STEP_DETECTOR)) return Manifest.permission.ACTIVITY_RECOGNITION;
        return "";
    }
    private boolean may(Sensor s) { String p = permission(s.getType()); return p.isEmpty() || home.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    /** The permissions that the sensors of this phone still lack. */
    List<String> lack() { List<String> l = new ArrayList<>(); for (Sensor s : list) if (!may(s) && !l.contains(permission(s.getType()))) l.add(permission(s.getType())); return l; }

    void start() {
        stop();
        on = true;
        for (int i = 0; i < list.size(); i++) fresh.put(i, about(i));
        listen();
    }
    void stop() { on = false; deaf(); fresh.clear(); }
    /** Behind another program nothing is measured. */
    void sleep() { awake = false; deaf(); }
    void wake() { awake = true; if (on) listen(); }
    private void deaf() { hand.removeCallbacks(tell); if (all != null) all.unregisterListener(this); }
    private void listen() {
        deaf();
        if (!awake) return;
        for (Sensor s : list) if (may(s) && s.getReportingMode() != Sensor.REPORTING_MODE_ONE_SHOT) all.registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
        tell.run();
    }
    private JSONObject about(int i) {
        JSONObject o = new JSONObject();
        Sensor s = list.get(i);
        try { o.put("id", i).put("kind", kind(s.getType())).put("name", s.getName()).put("vendor", s.getVendor()).put("lacks", !may(s)); } catch (JSONException e) { /* cannot be */ }
        return o;
    }
    private final Runnable tell = new Runnable() {
        @Override public void run() {
            JSONArray l = new JSONArray();
            for (JSONObject o : fresh.values()) l.put(o);
            fresh.clear();
            battery(l);
            answer.give(l);
            hand.postDelayed(this, 250);
        }
    };
    private int heat = Integer.MIN_VALUE;
    private void battery(JSONArray l) {
        Intent b = home.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (b == null || !b.hasExtra(BatteryManager.EXTRA_TEMPERATURE)) return;
        heat = b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0);
        try { l.put(new JSONObject().put("id", BATTERY).put("kind", "batteryHeat").put("name", "BatteryManager").put("values", new JSONArray().put(heat / 10.0))); } catch (JSONException e) { /* cannot be */ }
    }
    @Override public void onSensorChanged(SensorEvent e) {
        int i = list.indexOf(e.sensor);
        if (!on || i < 0) return;
        JSONArray v = new JSONArray();
        for (int k = 0; k < Math.min(e.values.length, size(e.sensor.getType())); k++) try { v.put((double) e.values[k]); } catch (JSONException x) { v.put(String.valueOf(e.values[k])); }
        try { fresh.put(i, about(i).put("values", v)); } catch (JSONException x) { /* cannot be */ }
    }
    /** Some phones fill what a sensor does not use with zeros. */
    private static int size(int type) {
        switch (type) {
            case Sensor.TYPE_LIGHT: case Sensor.TYPE_PRESSURE: case Sensor.TYPE_AMBIENT_TEMPERATURE: case Sensor.TYPE_RELATIVE_HUMIDITY: case Sensor.TYPE_PROXIMITY: case Sensor.TYPE_HEART_RATE: case Sensor.TYPE_STEP_COUNTER: case 36: return 1;
            case Sensor.TYPE_ACCELEROMETER: case Sensor.TYPE_LINEAR_ACCELERATION: case Sensor.TYPE_GRAVITY: case Sensor.TYPE_GYROSCOPE: case Sensor.TYPE_MAGNETIC_FIELD: return 3;
            default: return 8;
        }
    }
    @Override public void onAccuracyChanged(Sensor s, int n) { /* the values are shown as they come */ }

    /** The frequencies of the infrared lamp, "" when there is none. */
    static String infrared(Context c) {
        ConsumerIrManager m = c.getSystemService(ConsumerIrManager.class);
        if (m == null || !m.hasIrEmitter()) return "";
        StringBuilder s = new StringBuilder();
        ConsumerIrManager.CarrierFrequencyRange[] l = m.getCarrierFrequencies();
        if (l != null) for (ConsumerIrManager.CarrierFrequencyRange r : l) s.append(s.length() == 0 ? "" : ", ").append(r.getMinFrequency() / 1000).append("–").append(r.getMaxFrequency() / 1000).append(" kHz");
        return s.length() == 0 ? "?" : s.toString();
    }
    /** Lights it for a moment, with a rhythm that is no order of any remote control. */
    static boolean flash(Context c) {
        ConsumerIrManager m = c.getSystemService(ConsumerIrManager.class);
        if (m == null || !m.hasIrEmitter()) return false;
        int[] p = new int[40];
        java.util.Arrays.fill(p, 20000);   // 0.8 seconds; the system allows two
        try { m.transmit(38000, p); return true; } catch (RuntimeException e) { return false; }
    }
}
