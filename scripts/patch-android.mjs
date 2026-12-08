import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');

function edit(relPath, transform) {
  const full = path.join(androidDir, relPath);
  if (!fs.existsSync(full)) {
    console.warn(`[patch-android] Skipping missing file: ${relPath}`);
    return;
  }
  const before = fs.readFileSync(full, 'utf8');
  const after = transform(before);
  if (after !== before) {
    fs.writeFileSync(full, after, 'utf8');
    console.log(`[patch-android] Patched ${relPath}`);
  }
}

// 1. Target SDK 35+ for Google Play Store compliance
edit('variables.gradle', (s) =>
  s
    .replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 23')
    .replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 35')
    .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 35')
);

// 2. Lock landscape orientation in AndroidManifest.xml
edit('app/src/main/AndroidManifest.xml', (s) => {
  if (!s.includes('android:screenOrientation')) {
    s = s.replace('<activity', '<activity android:screenOrientation="sensorLandscape"');
  }
  return s;
});

// 3. Ensure colors.xml exists with dusk_bg
const colorsPath = path.join(androidDir, 'app/src/main/res/values/colors.xml');
fs.mkdirSync(path.dirname(colorsPath), { recursive: true });
if (fs.existsSync(colorsPath)) {
  let c = fs.readFileSync(colorsPath, 'utf8');
  if (!c.includes('dusk_bg')) {
    c = c.replace('</resources>', '    <color name="dusk_bg">#12132b</color>\n</resources>');
    fs.writeFileSync(colorsPath, c, 'utf8');
  }
} else {
  fs.writeFileSync(
    colorsPath,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="dusk_bg">#12132b</color>\n</resources>\n',
    'utf8'
  );
}
console.log('[patch-android] Ensured colors.xml');

// 4. Set dark #12132b window background & shortEdges cutout mode on ALL themes in styles.xml
edit('app/src/main/res/values/styles.xml', (s) => {
  const darkItems = `
        <item name="android:windowBackground">@color/dusk_bg</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>`;
  if (!s.includes('windowLayoutInDisplayCutoutMode')) {
    s = s.replaceAll('</style>', `${darkItems}\n    </style>`);
  }
  return s;
});

// 5. Enable true edge-to-edge immersive fullscreen in MainActivity.java
edit('app/src/main/java/com/muteekhan/duskarchers/MainActivity.java', () => `package com.muteekhan.duskarchers;

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUI();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUI();
        }
    }

    private void hideSystemUI() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View decor = getWindow().getDecorView();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decor);
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }
}
`);
