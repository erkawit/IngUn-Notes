<img src="assets/icon-256.png" width="120" alt="">

# IngUn Notes

แอพจดโน้ตสำหรับ Windows, Mac, Linux และ Android จดข้อความและรายการที่ติ๊กได้ ปักหมุด ใส่สี ใส่ป้ายกำกับ แล้วซิงค์ทุกเครื่องผ่าน Google Drive ของคุณเอง

Notes and lists for Windows, macOS, Linux and Android, synced through your own Google Drive. Written in Rust.

| ระบบ | ต้องการ | ไฟล์ติดตั้ง |
|---|---|---|
| Windows | Windows 10 หรือ 11 แบบ 64 บิต | `IngUn-Notes-Setup-x64.exe` หรือ `IngUn-Notes-Portable-x64.exe` |
| macOS | macOS 12 ขึ้นไป ทั้ง Apple silicon และ Intel | `IngUn-Notes-macOS-universal.dmg` |
| Linux | WebKitGTK 4.1 เช่น Ubuntu 22.04 หรือ Debian 12 ขึ้นไป แบบ 64 บิต | `IngUn-Notes-Linux-x64.deb` หรือ `.tar.gz` |
| Android | Android 8 ขึ้นไป | `IngUn-Notes-Android.apk` |

## ทำอะไรได้บ้าง

- จดโน้ตเป็นข้อความ หรือเป็นรายการที่ติ๊กได้ สลับไปมาได้ รายการที่ติ๊กแล้วย้ายไปไว้ท้าย
- ปักหมุด ใส่สีพื้น 11 สี ใส่ป้ายกำกับ และเก็บถาวร
- ค้นหาทุกโน้ตขณะพิมพ์ รวมถึงรายการในลิสต์และป้ายกำกับ
- ถังขยะเก็บโน้ตที่ลบไว้ 30 วัน กู้คืนได้ หรือลบทันที
- แสดงเป็นตาราง (แบบ Google Keep) หรือเป็นรายการ เรียงตามแก้ไขล่าสุด สร้างล่าสุด หรือชื่อเรื่อง
- บัญชี IngUn บัญชีเดียวกับแอพอื่นของ IngUn ซิงค์การตั้งค่า เช่น โทนสีและภาษา
- โน้ตเก็บในโฟลเดอร์ "IngUn Notes" ใน Google Drive ของคุณเอง ไม่มีโน้ตไปอยู่ที่เซิร์ฟเวอร์ของ IngUn
- ใช้ได้แม้ไม่มีเน็ต แล้วซิงค์เมื่อกลับมาออนไลน์ ถ้าแก้โน้ตเดียวกันบนสองเครื่องพร้อมกัน แอพเก็บไว้ทั้งสองแบบ ไม่มีข้อความหาย
- รับข้อความที่แชร์มาจากแอพอื่นบน Android เป็นโน้ตใหม่ และแชร์โน้ตออกไปได้
- โทนสว่างและมืด ภาษาไทยและอังกฤษ

## ข้อมูลอยู่ที่ไหน

| อะไร | อยู่ที่ |
|---|---|
| โน้ต | ในเครื่อง และในโฟลเดอร์ "IngUn Notes" ของ Google Drive ของคุณ (ไฟล์ละโน้ต ชื่อ `<id>.json`) |
| การตั้งค่า (โทนสี ภาษา มุมมอง การเรียง) | ในเครื่อง และในบัญชี IngUn |
| กุญแจเข้าบัญชี IngUn และ Google | Credential Manager ของ Windows, Keychain ของ Mac, Secret Service (GNOME Keyring หรือ KWallet) ของ Linux และโฟลเดอร์ส่วนตัวของแอพบน Android ที่ไม่ถูกสำรองข้อมูล |

แอพขอสิทธิ์ Google Drive แบบ `drive.file` ซึ่งเห็นและแก้ได้เฉพาะไฟล์ที่ IngUn Notes สร้างเอง ไม่เห็นไฟล์อื่นใน Drive Google จัดสิทธิ์นี้เป็นแบบไม่ละเอียดอ่อน (non-sensitive) การเข้าสู่ระบบ Google ทำในเบราว์เซอร์ แอพไม่เห็นรหัสผ่าน Google โน้ตที่ลบถาวรจะไปอยู่ในถังขยะของ Google Drive อีก 30 วัน

ถ้า Linux ไม่มี Secret Service แอพจะเก็บกุญแจเป็นไฟล์ในโฟลเดอร์ของแอพที่อ่านได้เฉพาะผู้ใช้คนนั้น

## ข้อจำกัด

- ยังไม่มีรูปภาพ ภาพวาด เสียง หรือการแจ้งเตือนในโน้ต
- ยังไม่มีการแชร์โน้ตให้คนอื่นแก้ไขร่วมกัน
- ตัวติดตั้งยังไม่ได้ลงลายเซ็นดิจิทัล Windows และ macOS จึงเตือนเมื่อเปิดครั้งแรก
- แอพแจ้งเมื่อมีรุ่นใหม่ แล้วให้ดาวน์โหลดเอง ยังไม่ติดตั้งให้ในแอพ

## Development

| Folder | |
|---|---|
| `core/` | Rust: the notes, the IngUn account, signing in to Google, Google Drive and the sync, without a window |
| `desktop/` | Rust: the window (wry and tao) for Windows, macOS and Linux, and the packages |
| `android/` | Java: the Android app, with `android/jni` between it and the core |
| `ui/` | The interface of all of them: HTML, CSS and JavaScript without a build step |
| `website/` | The product website with the user guide and the privacy policy |

```sh
# Linux: apt install libwebkit2gtk-4.1-dev libdbus-1-dev
cargo run
INGUN_VAULT_FILES=1 cargo test
cargo build -p ingun-notes --features testing && python3 desktop/tests/app.py target/debug/ingun-notes shots

# Android, with the SDK, the NDK and cargo-ndk
cargo ndk --platform 26 -t arm64-v8a -t armeabi-v7a -t x86_64 -o android/app/src/main/jniLibs build --release -p ingun-android
cd android && ./gradlew assembleRelease
```

`desktop/tests/app.py` uses the real app against stand-ins for the IngUn account and Google Drive: it writes notes, searches, signs in, connects Google Drive, and checks that a second device gets every note, every change and every deletion.

### Windows and the Visual C++ runtime

`.cargo/config.toml` builds the C runtime into the program (`+crt-static`), so `IngUnNotes.exe` never asks for `VCRUNTIME140.dll` or `VCRUNTIME140_1.dll`, whatever runtime the computer has. The Windows job checks the finished program with `dumpbin /dependents` and fails if it would need the runtime.

### Google Drive

Signing in to Google needs IngUn Notes registered with Google Cloud as an OAuth client of the type **Desktop app**, with the scope `https://www.googleapis.com/auth/drive.file` on the consent screen and the Google Drive API switched on. The build reads `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the environment; CI takes them from the Actions secrets of the same names. Without them the app works on the device alone and says so on the Google Drive setting. The consent screen needs the privacy policy at `https://ingun-notes.vercel.app/privacy`.

Android uses the same Desktop client: the core opens a door on 127.0.0.1 and the system's browser comes back to it, as on a computer.

### The IngUn account

The account server is the Supabase project of IngUn Desk (`server/account.sql` there). IngUn Notes keeps its settings there with `sync('notes', …)`, as `kind = 'setting'`. It needs no change to the database.

### Releasing

1. Change the version in `Cargo.toml` and `package/release.json`, and write there what is new.
2. Push the tag, for example `v0.1.0`. The workflow tests and builds everything and publishes the release with `update.json` and `SHA256SUMS.txt`.

The Android app needs the secrets `INGUN_KEYSTORE_DATA` (base64), `INGUN_KEYSTORE_PASSWORD` and `INGUN_KEY_ALIAS`. Without them the release has no Android app.

Installed apps look for `update.json` of the latest release. While the repository is private, nobody outside can download the release files, and the apps find no new version.

## Credits

Font: [Anuphan](https://github.com/cadsondemak/Anuphan), SIL Open Font License (`ui/anuphan-license.txt`).
