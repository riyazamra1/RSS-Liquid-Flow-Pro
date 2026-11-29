import fs from 'node:fs';
import path from 'node:path';

const config = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
if (config.appId !== 'com.riyaz.rssliquidflowpro') {
  throw new Error('Unexpected Android application ID: ' + config.appId);
}

const root = path.resolve('android');
const appRoot = path.join(root, 'app');
const gradlePath = path.join(appRoot, 'build.gradle');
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

const manifestPath = path.join(appRoot, 'src/main/AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
function ensurePermission(name) {
  const tag = '<uses-permission android:name="' + name + '" />';
  if (!manifest.includes('android:name="' + name + '"')) {
    manifest = manifest.replace('<application', tag + '\n    <application');
  }
}
ensurePermission('android.permission.INTERNET');
ensurePermission('android.permission.REQUEST_INSTALL_PACKAGES');

const appId = (process.env.VITE_GOOGLE_ADMOB_APP_ID || '').trim();
const isMainRelease = process.env.GITHUB_REF === 'refs/heads/main';
const admobAppId = appId || (isMainRelease ? '' : 'ca-app-pub-3940256099942544~3347511713');
if (!/^ca-app-pub-\d{10,20}~\d{6,20}$/.test(admobAppId)) {
  throw new Error('A valid production VITE_GOOGLE_ADMOB_APP_ID secret is required for main releases.');
}
const admobMeta = '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + admobAppId + '" />\n';
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace('</application>', admobMeta + '    </application>');
} else {
  manifest = manifest.replace(/<meta-data[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/, admobMeta.trim());
}

const providerAuthority = config.appId + '.rssupdater.fileprovider';
if (!manifest.includes(providerAuthority)) {
  manifest = manifest.replace('</application>', [
    '        <provider android:name="androidx.core.content.FileProvider"',
    '            android:authorities="' + providerAuthority + '"',
    '            android:exported="false" android:grantUriPermissions="true">',
    '            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/rss_update_file_paths" />',
    '        </provider>',
    '    </application>',
  ].join('\n'));
}
fs.writeFileSync(manifestPath, manifest);

const javaPackageDir = path.join(appRoot, 'src/main/java/com/riyaz/rssliquidflowpro');
fs.mkdirSync(javaPackageDir, { recursive: true });
fs.copyFileSync('native/android/RssApkUpdaterPlugin.java', path.join(javaPackageDir, 'RssApkUpdaterPlugin.java'));
const xmlDir = path.join(appRoot, 'src/main/res/xml');
fs.mkdirSync(xmlDir, { recursive: true });
fs.copyFileSync('native/android/res/xml/rss_update_file_paths.xml', path.join(xmlDir, 'rss_update_file_paths.xml'));

function findMainActivity(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java' || entry.name === 'MainActivity.kt') {
      return full;
    }
  }
  return null;
}
const mainActivity = findMainActivity(path.join(appRoot, 'src/main/java'));
if (!mainActivity || !mainActivity.endsWith('.java')) {
  throw new Error('Expected generated Java MainActivity.java for RSS native updater registration');
}
let activity = fs.readFileSync(mainActivity, 'utf8');
if (!activity.includes('RssApkUpdaterPlugin.class')) {
  activity = activity.replace(/(package [^;]+;\s*)/, '$1\nimport android.os.Bundle;\nimport com.riyaz.rssliquidflowpro.RssApkUpdaterPlugin;\n');
  activity = activity.replace(/public class MainActivity extends BridgeActivity\s*\{/, 'public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(RssApkUpdaterPlugin.class);\n        super.onCreate(savedInstanceState);\n    }');
  fs.writeFileSync(mainActivity, activity);
}
console.log('Configured RSS background APK updater, checksum-verified FileProvider installer, AdMob App ID and persistent release signing.');
