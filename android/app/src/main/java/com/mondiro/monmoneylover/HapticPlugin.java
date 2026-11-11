package com.mondiro.monmoneylover;

import android.content.Context;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Rung phản hồi khi bấm phím, cùng cách với bàn phím MonKey: 1 xung ngắn, độ mạnh (biên độ) theo thanh chỉnh trong Cài đặt
@CapacitorPlugin(name = "Haptic")
public class HapticPlugin extends Plugin {

    private Vibrator vibrator() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
    }

    // kind: tick (phím số) · click (phép tính, xoá) · heavy (lưu); strength: 0..100, 0 = tắt
    @PluginMethod
    public void tap(PluginCall call) {
        String kind = call.getString("kind", "tick");
        int st = Math.max(0, Math.min(100, call.getInt("strength", 70)));
        if (st == 0) { call.resolve(); return; }
        try {
            Vibrator v = vibrator();
            if (v == null || !v.hasVibrator()) { call.resolve(); return; }
            int ms = "heavy".equals(kind) ? 32 : "click".equals(kind) ? 18 : 14;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (v.hasAmplitudeControl()) {
                    v.vibrate(VibrationEffect.createOneShot(ms, Math.max(1, Math.min(255, st * 255 / 100))));
                } else {
                    v.vibrate(VibrationEffect.createOneShot(Math.max(4, ms * st / 100 + 4), VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } else {
                v.vibrate(Math.max(4, ms * st / 100 + 4));
            }
        } catch (Exception e) {
            // máy không hỗ trợ: bỏ qua
        }
        call.resolve();
    }
}
