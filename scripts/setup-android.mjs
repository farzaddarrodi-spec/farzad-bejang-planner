import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const iconSrcRoot = path.join(root, 'assets', 'android-icons');

if (!fs.existsSync(androidRes)) {
  console.error('Android project not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Copy custom user-approved app icons across all Android densities
const densities = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
for (const d of densities) {
  const srcDir = path.join(iconSrcRoot, d);
  const dstDir = path.join(androidRes, d);
  fs.mkdirSync(dstDir, { recursive: true });
  if (fs.existsSync(srcDir)) {
    for (const file of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const s = path.join(srcDir, file);
      const t = path.join(dstDir, file);
      if (fs.existsSync(s)) fs.copyFileSync(s, t);
    }
  }
}

// 2. Safely configure adaptive icon background color (#040b1e matching icon border)
const valuesDir = path.join(androidRes, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
const bgXmlPath = path.join(valuesDir, 'ic_launcher_background.xml');
const colorsPath = path.join(valuesDir, 'colors.xml');

// Avoid duplicate color definition if colors.xml already defines ic_launcher_background
if (fs.existsSync(colorsPath)) {
  let colorsXml = fs.readFileSync(colorsPath, 'utf-8');
  if (colorsXml.includes('name="ic_launcher_background"')) {
    colorsXml = colorsXml.replace(
      /<color name="ic_launcher_background">[^<]*<\/color>/g,
      '<color name="ic_launcher_background">#040b1e</color>'
    );
    fs.writeFileSync(colorsPath, colorsXml, 'utf-8');
    if (fs.existsSync(bgXmlPath)) fs.unlinkSync(bgXmlPath);
  } else {
    fs.writeFileSync(
      bgXmlPath,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#040b1e</color>\n</resources>\n`,
      'utf-8'
    );
  }
} else {
  fs.writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#040b1e</color>\n</resources>\n`,
    'utf-8'
  );
}

// Ensure adaptive icon XMLs point cleanly to @color/ic_launcher_background and @mipmap/ic_launcher_foreground
const anydpiDir = path.join(androidRes, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpiDir, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf-8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf-8');

// 3. Create crisp monochrome white vector notification icon (calendar + checkmark) for Android status bar
const drawableDir = path.join(androidRes, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
const notifIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M19,4h-1V2h-2v2H8V2H6v2H5C3.89,4 3,4.9 3,6v14c0,1.1 0.89,2 2,2h14c1.1,0 2,-0.9 2,-2V6C21,4.9 20.1,4 19,4zM19,20H5V9h14V20zM10.5,17.5l-3.5,-3.5l1.41,-1.41L10.5,14.67l5.09,-5.09L17,11L10.5,17.5z"/>
</vector>
`;
fs.writeFileSync(path.join(drawableDir, 'ic_stat_bejang.xml'), notifIconXml, 'utf-8');

// 4. Patch AndroidManifest.xml with offline notification permissions & RTL support
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf-8');
  const perms = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.VIBRATE',
    'android.permission.WAKE_LOCK'
  ];
  for (const perm of perms) {
    if (!xml.includes(perm)) {
      xml = xml.replace(
        '<application',
        `    <uses-permission android:name="${perm}" />\n    <application`
      );
    }
  }
  if (!xml.includes('android:supportsRtl')) {
    xml = xml.replace('<application', '<application android:supportsRtl="true"');
  }
  fs.writeFileSync(manifestPath, xml, 'utf-8');
}

// 5. Standard Android splash: black background + app icon centered (no blank black screen)
const splashXml = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@android:color/black" />
    <item>
        <bitmap android:gravity="center" android:src="@mipmap/ic_launcher_foreground" />
    </item>
</layer-list>
`;
fs.writeFileSync(path.join(drawableDir, 'splash.xml'), splashXml, 'utf-8');
const drawablePortDir = path.join(androidRes, 'drawable-port');
fs.mkdirSync(drawablePortDir, { recursive: true });
fs.writeFileSync(path.join(drawablePortDir, 'splash.xml'), splashXml, 'utf-8');
const drawableLandDir = path.join(androidRes, 'drawable-land');
fs.mkdirSync(drawableLandDir, { recursive: true });
fs.writeFileSync(path.join(drawableLandDir, 'splash.xml'), splashXml, 'utf-8');

const stylesPath = path.join(valuesDir, 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf-8');
  // Launch theme background = splash drawable (icon centered), other themes stay black
  styles = styles.replace(
    /(<style name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<item name="android:windowBackground">)[^<]*(<\/item>)/,
    '$1@drawable/splash$2'
  );
  if (!styles.includes('AppTheme.NoActionBarLaunch')) {
    styles = styles.replace('</resources>', `    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:statusBarColor">#000000</item>
        <item name="android:navigationBarColor">#000000</item>
    </style>
</resources>`);
  }
  if (!styles.includes('android:statusBarColor')) {
    styles = styles.replace(
      '</style>',
      `        <item name="android:statusBarColor">#000000</item>\n        <item name="android:navigationBarColor">#000000</item>\n        <item name="android:windowBackground">#000000</item>\n    </style>`
    );
  }
  fs.writeFileSync(stylesPath, styles, 'utf-8');
}

console.log('Android customization (custom icon, splash with centered icon, notification vector, RTL, dark theme, permissions) applied successfully!');
