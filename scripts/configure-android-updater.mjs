import fs from 'node:fs';
import path from 'node:path';

const config = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
if (config.appId !== 'com.riyaz.rssliquidflowpro') {
  throw new Error('Unexpected Android application ID: ' + config.appId);
}

const root = path.resolve('android');
const gradlePath = path.join(root, 'app/build.gradle');
let gradle = fs.readFileSync(gradlePath, 'utf8');

if (!gradle.includes('rssBuildVersionCode')) {
  gradle = gradle.replace(
    /android\s*\{/,
    'def rssBuildVersionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInteger()\n\nandroid {'
  );
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode rssBuildVersionCode');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "1.0.$' + '{rssBuildVersionCode}"');
}

if (!gradle.includes('rssPersistentReleaseSigning')) {
  const signing = [
    '    signingConfigs {',
    '        release {',
    '            def rssStoreFile = System.getenv("RSS_ANDROID_KEYSTORE_FILE")',
    '            def rssStorePassword = System.getenv("RSS_ANDROID_STORE_PASSWORD")',
    '            def rssKeyAlias = System.getenv("RSS_ANDROID_KEY_ALIAS")',
    '            def rssKeyPassword = System.getenv("RSS_ANDROID_KEY_PASSWORD")',
    '            if (!rssStoreFile || !rssStorePassword || !rssKeyAlias || !rssKeyPassword) {',
    '                throw new GradleException("Persistent Android release signing secrets are required")',
    '            }',
    '            storeFile file(rssStoreFile)',
    '            storePassword rssStorePassword',
    '            keyAlias rssKeyAlias',
    '            keyPassword rssKeyPassword',
    '        }',
    '    }',
    '    ext.rssPersistentReleaseSigning = true',
  ].join('\n');
  if (!gradle.includes('buildTypes {')) throw new Error('Generated Gradle file has no buildTypes block');
  gradle = gradle.replace('buildTypes {', signing + '\n    buildTypes {');
  const releaseIndex = gradle.indexOf('release {', gradle.indexOf('buildTypes {'));
  if (releaseIndex < 0) throw new Error('Generated Gradle file has no release build type');
  const insertAt = releaseIndex + 'release {'.length;
  gradle = gradle.slice(0, insertAt) + '\n            signingConfig signingConfigs.release' + gradle.slice(insertAt);
}

fs.writeFileSync(gradlePath, gradle);

const manifestPath = path.join(root, 'app/src/main/AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android.permission.INTERNET')) {
  manifest = manifest.replace('<application', '<uses-permission android:name="android.permission.INTERNET" />\n    <application');
}

// Google Play policy: never request REQUEST_INSTALL_PACKAGES or self-install APKs.
manifest = manifest
  .replace(/\s*<uses-permission[^>]*android:name="android\.permission\.REQUEST_INSTALL_PACKAGES"[^>]*\/>/g, '')
  .replace(/\s*<provider[^>]*android:name="androidx\.core\.content\.FileProvider"[\s\S]*?<\/provider>/g, '');

const admobAppId = (process.env.VITE_GOOGLE_ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713').trim();
if (!/^ca-app-pub-\d{10,20}~\d{6,20}$/.test(admobAppId)) {
  throw new Error('VITE_GOOGLE_ADMOB_APP_ID is not a valid AdMob application ID');
}
const admobMeta = '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + admobAppId + '" />\n';
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace('</application>', admobMeta + '    </application>');
} else {
  manifest = manifest.replace(/<meta-data[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/, admobMeta.trim());
}
fs.writeFileSync(manifestPath, manifest);

console.log('Configured Google Play in-app updates, AdMob application ID, version and persistent release signing. No external APK installer permission is included.');
