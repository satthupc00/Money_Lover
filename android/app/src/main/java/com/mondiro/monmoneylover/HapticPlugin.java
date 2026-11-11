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

// Rung phản hồi khi bấm phím: dùng kiểu rung "tick / click" có sẵn của máy (giống bàn phím Samsung), gọn và nhẹ hơn rung thường
@CapacitorPlugin(name = "Haptic")
public class HapticPlugin extends Plugin {

    private Vibrator vibrator() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void tap(PluginCall call) {
        String kind = call.getString("kind", "tick");
        try {
            Vibrator v = vibrator();
            if (v == null || !v.hasVibrator()) { call.resolve(); return; }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                int effect;
                switch (kind) {
                    case "click": effect = VibrationEffect.EFFECT_CLICK; break;
                    case "heavy": effect = VibrationEffect.EFFECT_HEAVY_CLICK; break;
                    case "double": effect = VibrationEffect.EFFECT_DOUBLE_CLICK; break;
                    default: effect = VibrationEffect.EFFECT_TICK;
                }
                v.vibrate(VibrationEffect.createPredefined(effect));
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                int ms = "heavy".equals(kind) ? 30 : "click".equals(kind) ? 18 : 10;
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                v.vibrate("heavy".equals(kind) ? 30 : 12);
            }
        } catch (Exception e) {
            // máy không hỗ trợ: bỏ qua, không làm phiền người dùng
        }
        call.resolve();
    }
}
