package app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.util.Base64;
import android.widget.ArrayAdapter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What pad.js asks for in the name of navigator.bluetooth, which the browser inside Android apps does not have. A page only reaches
    the devices the person has chosen in the window of this class. pad.js asks one thing at a time. */
@SuppressLint("MissingPermission")   // MainActivity asks before anything gets here
class Bluetooth {
    interface Answer { void give(JSONObject o); }
    private static final UUID CONFIG = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private final Activity home;
    private final Answer answer;
    private final Handler hand = new Handler(Looper.getMainLooper());
    private final Map<String, BluetoothDevice> chosen = new HashMap<>();
    private final Map<String, BluetoothGatt> open = new HashMap<>();
    private JSONObject now;   // what is being done

    Bluetooth(Activity home, Answer answer) { this.home = home; this.answer = answer; }

    static BluetoothAdapter adapter(Context c) { BluetoothManager m = c.getSystemService(BluetoothManager.class); return m == null ? null : m.getAdapter(); }

    private void end(JSONObject r) { hand.removeCallbacks(late); if (now == null) return; try { r.put("id", now.getInt("id")); } catch (JSONException e) { return; } now = null; answer.give(r); }
    private void fail(String text, String name) { try { end(new JSONObject().put("error", text).put("name", name)); } catch (JSONException e) { /* cannot be */ } }
    private void done() { end(new JSONObject()); }
    private final Runnable late = () -> fail("The device does not answer", "NetworkError");

    void run(JSONObject o) {
        now = o;
        BluetoothAdapter a = adapter(home);
        if (a == null) { fail("There is no Bluetooth", "NotFoundError"); return; }
        if (!a.isEnabled()) { fail("Bluetooth is turned off", "NotFoundError"); return; }
        try {
            String op = o.getString("op"), id = o.optString("device");
            if (op.equals("choose")) { choose(a, o.optJSONArray("filters")); return; }
            BluetoothDevice d = chosen.get(id);
            if (d == null) { fail("That device was not chosen", "SecurityError"); return; }
            hand.postDelayed(late, 20000);
            if (op.equals("connect")) { BluetoothGatt g = open.remove(id); if (g != null) g.close(); open.put(id, d.connectGatt(home, false, back, BluetoothDevice.TRANSPORT_LE)); return; }
            BluetoothGatt g = open.get(id);
            if (op.equals("disconnect")) { if (g != null) { open.remove(id); g.disconnect(); g.close(); } done(); return; }
            BluetoothGattService s = g == null ? null : g.getService(UUID.fromString(o.getString("service")));
            BluetoothGattCharacteristic c = s == null ? null : s.getCharacteristic(UUID.fromString(o.getString("characteristic")));
            if (c == null) { fail("Not connected", "NetworkError"); return; }
            if (op.equals("read")) { if (!g.readCharacteristic(c)) fail("It cannot be read", "NotSupportedError"); return; }
            if (op.equals("write")) {
                c.setWriteType(o.optBoolean("response", true) ? BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT : BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
                c.setValue(Base64.decode(o.getString("value"), Base64.DEFAULT));
                if (!g.writeCharacteristic(c)) fail("It cannot be written", "NotSupportedError");
                return;
            }
            boolean on = o.optBoolean("on");
            BluetoothGattDescriptor x = c.getDescriptor(CONFIG);
            if (!g.setCharacteristicNotification(c, on)) { fail("It does not notify", "NotSupportedError"); return; }
            if (x == null) { done(); return; }
            boolean tell = (c.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0;
            x.setValue(!on ? BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE : tell ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.ENABLE_INDICATION_VALUE);
            if (!g.writeDescriptor(x)) fail("It does not notify", "NotSupportedError");
        } catch (JSONException | IllegalArgumentException | SecurityException e) { fail(String.valueOf(e.getMessage()), "NetworkError"); }
    }

    /** The person sees what is near and touches one; the page learns nothing of the others. */
    private void choose(BluetoothAdapter a, JSONArray filters) {
        List<BluetoothDevice> found = new ArrayList<>();
        ArrayAdapter<String> list = new ArrayAdapter<>(home, android.R.layout.simple_list_item_1);
        ScanCallback look = new ScanCallback() {
            @Override public void onScanResult(int type, ScanResult r) {
                ScanRecord s = r.getScanRecord();
                String name = s != null && s.getDeviceName() != null ? s.getDeviceName() : r.getDevice().getName();
                if (found.contains(r.getDevice()) || !fits(filters, s, name)) return;
                found.add(r.getDevice());
                list.add((name == null ? r.getDevice().getAddress() : name) + "  ·  " + r.getRssi() + " dBm");
            }
        };
        if (a.getBluetoothLeScanner() == null) { fail("There is no Bluetooth", "NotFoundError"); return; }
        boolean[] picked = { false };
        AlertDialog d = new AlertDialog.Builder(home).setTitle("Bluetooth …").setAdapter(list, (w, n) -> {
            picked[0] = true;
            BluetoothDevice b = found.get(n);
            chosen.put(b.getAddress(), b);
            try { end(new JSONObject().put("device", b.getAddress()).put("name", b.getName() == null ? "" : b.getName())); } catch (JSONException e) { fail("", "NetworkError"); }
        }).setNegativeButton(android.R.string.cancel, null).create();
        d.setOnDismissListener(w -> { a.getBluetoothLeScanner().stopScan(look); if (!picked[0]) fail("Nothing was chosen", "NotFoundError"); });
        a.getBluetoothLeScanner().startScan(look);
        d.show();
    }

    private static boolean fits(JSONArray filters, ScanRecord s, String name) {
        if (filters == null || filters.length() == 0) return true;
        for (int i = 0; i < filters.length(); i++) {
            JSONObject f = filters.optJSONObject(i);
            JSONArray services = f.optJSONArray("services");
            boolean ok = (f.optString("name").isEmpty() || f.optString("name").equals(name)) && (f.optString("prefix").isEmpty() || name != null && name.startsWith(f.optString("prefix")));
            for (int j = 0; ok && services != null && j < services.length(); j++) ok = s != null && s.getServiceUuids() != null && s.getServiceUuids().contains(ParcelUuid.fromString(services.optString(j)));
            if (ok) return true;
        }
        return false;
    }

    private final BluetoothGattCallback back = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
            hand.post(() -> {
                if (state == BluetoothProfile.STATE_CONNECTED) { g.discoverServices(); return; }
                if (state != BluetoothProfile.STATE_DISCONNECTED) return;
                String id = g.getDevice().getAddress();
                if (open.get(id) == g) open.remove(id);
                g.close();
                if (now != null && id.equals(now.optString("device"))) fail("The device went away", "NetworkError");
                try { answer.give(new JSONObject().put("event", "gone").put("device", id)); } catch (JSONException e) { /* cannot be */ }
            });
        }
        @Override public void onServicesDiscovered(BluetoothGatt g, int status) {
            hand.post(() -> {
                try {
                    JSONArray all = new JSONArray();
                    for (BluetoothGattService s : g.getServices()) {
                        JSONArray cs = new JSONArray();
                        for (BluetoothGattCharacteristic c : s.getCharacteristics()) {
                            int p = c.getProperties();
                            cs.put(new JSONObject().put("uuid", c.getUuid().toString()).put("properties", new JSONObject().put("read", (p & 2) != 0).put("writeWithoutResponse", (p & 4) != 0).put("write", (p & 8) != 0).put("notify", (p & 16) != 0).put("indicate", (p & 32) != 0)));
                        }
                        all.put(new JSONObject().put("uuid", s.getUuid().toString()).put("characteristics", cs));
                    }
                    end(new JSONObject().put("services", all));
                } catch (JSONException e) { fail(String.valueOf(e.getMessage()), "NetworkError"); }
            });
        }
        @Override public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            byte[] v = c.getValue();
            hand.post(() -> { if (status != BluetoothGatt.GATT_SUCCESS || v == null) { fail("It cannot be read (" + status + ")", "NetworkError"); return; } try { end(new JSONObject().put("value", Base64.encodeToString(v, Base64.NO_WRAP))); } catch (JSONException e) { fail("", "NetworkError"); } });
        }
        @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) { hand.post(() -> { if (status == BluetoothGatt.GATT_SUCCESS) done(); else fail("It cannot be written (" + status + ")", "NetworkError"); }); }
        @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor x, int status) { hand.post(() -> { if (status == BluetoothGatt.GATT_SUCCESS) done(); else fail("It does not notify (" + status + ")", "NetworkError"); }); }
        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            byte[] v = c.getValue();
            hand.post(() -> { try { answer.give(new JSONObject().put("event", "value").put("device", g.getDevice().getAddress()).put("service", c.getService().getUuid().toString()).put("characteristic", c.getUuid().toString()).put("value", Base64.encodeToString(v, Base64.NO_WRAP))); } catch (JSONException e) { /* cannot be */ } });
        }
    };

    void close() { for (BluetoothGatt g : open.values()) g.close(); open.clear(); }
}
