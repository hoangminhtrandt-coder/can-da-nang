# CÂN ĐA NĂNG - Design by MinhDev (Android & iOS)

Ứng dụng cân nông sản thông minh (Lúa, Cá, Củi, Trái cây, Cà phê/Tiêu, Nông sản khác) được phát triển bằng **React Native + Expo SDK (Managed/CNG)** + **TypeScript (`strict: true`)** + **Expo Router**, lưu trữ ngoại tuyến bằng **SQLite (`expo-sqlite`)** và đồng bộ 2 chiều qua **Firebase Auth + Cloud Firestore**.

## Tính năng chính
- **Bàn phím cân tốc độ cao + LCD kỹ thuật số**: Nhập nhanh theo từng bao, nút thêm nhanh (`50`, `55`, `60`, `65`, `70` kg), hoàn tác bao vừa cân, chỉnh sửa/xóa từng mã cân, âm thanh & phản hồi rung.
- **Tự động nhóm 5 mã/đợt**: Tính tổng từng đợt 5 bao, trừ bì, trừ độ ẩm (%), tiền cọc, công bốc xếp, thưởng thêm và đổi thành tiền bằng chữ tiếng Việt.
- **Xuất hóa đơn PDF & Excel/CSV**: In trực tiếp/xuất PDF khổ A4 và chia sẻ file `.csv` (UTF-8 BOM) tương thích Microsoft Excel.
- **Báo cáo doanh thu & sản lượng**: Thống kê tổng hợp và phân nhóm theo từng loại nông sản.
- **Offline-first + Đồng bộ Firebase Auth & Firestore**:
  - Hoạt động 100% ngoài ruộng khi không có Internet (SQLite cục bộ).
  - Đăng nhập/đăng ký bằng Email & Mật khẩu (hoặc Google Sign-In qua `expo-auth-session`), tự động đồng bộ 2 chiều và gộp dữ liệu theo `updatedAt` giữa Android và iOS.

## Cấu hình Firebase cục bộ
1. Sao chép `.env.example` thành `.env` và điền thông số Firebase Web/RN SDK (`EXPO_PUBLIC_FIREBASE_*`).
2. Trong Firebase Console:
   - Bật **Authentication** (Email/Password, và Google nếu dùng).
   - Tạo **Cloud Firestore** và dán nội dung từ [`firestore.rules`](./firestore.rules) vào mục **Rules** để bảo vệ dữ liệu theo từng tài khoản (`users/{uid}/tickets/{ticketId}`).
3. Nếu dùng cấu hình native (`google-services.json`, `GoogleService-Info.plist`), đặt ở thư mục gốc dự án — `app.config.ts` tự động nhận diện khi file tồn tại và `.gitignore` không bao giờ đẩy lên Git.

## Build Android (.apk) & iOS (.ipa) tự động qua GitHub Actions
Workflow [`.github/workflows/build-mobile.yml`](./.github/workflows/build-mobile.yml) chạy tự động khi push lên `main` hoặc kích hoạt thủ công (`workflow_dispatch`), **không cần máy Mac và không cần tài khoản Expo/EAS**:

1. **`verify`**: `npm ci`, `npm run typecheck`, `npm test`.
2. **`build-android` (`ubuntu-latest`)**: Java 17 (Temurin), Android SDK + `sdkmanager --licenses`, `npx expo prebuild --platform android --clean --no-install`, `./gradlew assembleRelease --no-daemon`, ký APK (Release Keystore từ Secrets hoặc fallback Debug Keystore), in SHA-1/SHA-256 lên Job Summary và xuất artifact `CanDaNang-release.apk`.
3. **`build-ios` (`macos-latest`)**: `npx expo prebuild --platform ios --clean --no-install`, `pod install`, `xcodebuild` xuất bản `.ipa` (hỗ trợ cả Signed IPA khi có cert/provisioning secrets và Unsigned IPA `Payload/*.app` để cài qua Sideloadly/AltStore).

### GitHub Secrets hỗ trợ (tùy chọn)
| Secret | Mục đích |
| --- | --- |
| `ENV_FILE` | Nội dung file `.env` chứa `EXPO_PUBLIC_FIREBASE_*` |
| `GOOGLE_SERVICES_JSON` | Nội dung JSON (hoặc base64) của `google-services.json` |
| `GOOGLE_SERVICE_INFO_PLIST` | Nội dung XML (hoặc base64) của `GoogleService-Info.plist` |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Keystore ký bản Android Release (nếu bỏ trống sẽ fallback debug keystore) |
| `IOS_P12_BASE64`, `IOS_P12_PASSWORD`, `IOS_PROVISION_PROFILE_BASE64`, `IOS_EXPORT_METHOD` | Chứng chỉ & Provisioning Profile ký iOS IPA (nếu bỏ trống sẽ build Unsigned IPA) |
