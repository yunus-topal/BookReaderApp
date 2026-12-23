# Book Reader

An Android app for reading German books: long-press a word or phrase to see its translation, and
save it to your own word list. It is built with Expo and
[react-native-readium](https://github.com/5-stones/react-native-readium).

Translations go through the server in [`../server`](../server).

## Try a change

Every push that touches this folder builds a test APK. Open the
[Android APK workflow](https://github.com/yunus-topal/BookReaderApp/actions/workflows/android-apk.yml),
pick the run, and download `reader-test.apk` at the bottom. It installs as "Reader Test", next to
the released app.

```sh
npm install
npm run typecheck
npm test
npm run android   # needs Android Studio and a phone or emulator
```

## Publish a release

Open the [Release workflow](https://github.com/yunus-topal/BookReaderApp/actions/workflows/release.yml),
click "Run workflow", and enter a version such as `1.0.0`. When it finishes, the APK is on the
[Releases page](https://github.com/yunus-topal/BookReaderApp/releases).

### Set up signing once

Releases need a private signing key. Keep the key file and its passwords safe: without them you
can't publish updates that install over the app people already have.

Use the key you already have, or make one with `keytool`, which comes with Java:

```sh
keytool -genkeypair -v -keystore release.jks -alias book-reader -keyalg RSA -keysize 2048 -validity 10000
```

Then add four secrets under
[Settings > Secrets and variables > Actions](https://github.com/yunus-topal/BookReaderApp/settings/secrets/actions):

| Secret | Value |
| --- | --- |
| `RELEASE_KEYSTORE_BASE64` | The key file as base64 text, see below |
| `RELEASE_KEYSTORE_PASSWORD` | The password of the key file |
| `RELEASE_KEY_ALIAS` | The alias, such as `book-reader` |
| `RELEASE_KEY_PASSWORD` | The password of the key, often the same as the file's |

This copies the key file as base64 text in PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\release.jks")) | Set-Clipboard
```
