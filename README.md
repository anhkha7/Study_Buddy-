# 🎓 StudyBuddy — Ứng Dụng Kết Nối Học Nhóm Thông Minh

**StudyBuddy** là ứng dụng di động React Native giúp sinh viên dễ dàng tìm nhóm học phù hợp theo môn học và lịch rảnh, chat real-time, chia sẻ tài liệu và quản lý lịch họp nhóm.

---

## ✨ Tính năng nổi bật

### 🏠 Dashboard & Smart Matching
- **Thuật toán Matching (Scoring)**: Tự động sắp xếp các nhóm học phù hợp lên đầu dựa trên:
    - **Môn học (+2 điểm)**: Ưu tiên nhóm có môn trùng với sở thích của người dùng.
    - **Lịch rảnh (+1 điểm)**: So khớp từ khóa lịch rảnh của người dùng và nhóm.
- **Animations mượt mà**:
    - **Skeleton Loading**: Hiệu ứng tải dữ liệu nhấp nháy chuyên nghiệp.
    - **Fade-in Animation**: Danh sách xuất hiện mượt mà khi dữ liệu sẵn sàng.
- **Tìm kiếm thông minh**: Lọc nhóm theo tên hoặc môn học theo thời gian thực.

### 💬 Chat Nhóm Real-time
- **Tin nhắn tức thì**: Sử dụng Firestore `onSnapshot` — tin nhắn xuất hiện không cần refresh.
- **Phân biệt người gửi**: Bubble khác màu cho tin của mình và của nhóm.
- **Timestamp & Preview**: Hiển thị giờ gửi và tin nhắn mới nhất trong danh sách chat.

### 📍 Bản đồ & Địa điểm
- **Map Interaction**: Chọn địa điểm bằng cách chấm bản đồ hoặc tìm kiếm địa chỉ.
- **Reverse Geocoding**: Tự động dịch tọa độ thành địa chỉ đầy đủ (expo-location).
- **Google Maps Nav**: Nhấn địa điểm để mở bản đồ dẫn đường.

### 📅 Quản lý Lịch họp
- **DateTimePicker**: Chọn ngày giờ hoàn toàn Việt hóa, chặn chọn thời gian quá khứ.
- **Lịch họp real-time**: Danh sách lịch cập nhật ngay khi có người tạo mới.

### 📂 Chia sẻ Tài liệu (Cloudinary)
- **Quản lý file**: Tích hợp Cloudinary API (25GB free) để upload mọi định dạng file.
- **Xem & Tải về**: Preview file in-app hoặc tải trực tiếp về thiết bị (Android/iOS).
- **Phân quyền**: Chỉ người upload mới có quyền xóa tài liệu.

### 👤 Hồ sơ Cá nhân
- **Dữ liệu Matching**: Cập nhật môn học/lịch rảnh để hệ thống gợi ý nhóm chính xác.
- **Đánh giá & Rating**: Hệ thống đánh giá thành viên và hiển thị điểm uy tín.

---

## 🛠 Công nghệ sử dụng

| Layer | Công nghệ |
|---|---|
| **Frontend** | React Native, Expo SDK 54 |
| **Authentication** | Firebase Authentication |
| **Database** | Firebase Firestore (real-time) |
| **File Storage** | Cloudinary REST API |
| **Maps** | react-native-maps, Expo Location |
| **Animations** | React Native Animated API |
| **UI Components** | Ionicons, react-native-paper |
| **Date Picker** | react-native-modal-datetime-picker |

### 📐 Cấu trúc Firestore

```
users/{uid}
  - displayName, email, subjects[], schedule, rating

groups/{groupId}
  - name, subject, description, location, members[], adminId
  ├── messages/{msgId}       ← Chat real-time
  ├── files/{fileId}         ← Metadata tài liệu
  └── meetings/{meetingId}   ← Lịch họp nhóm
```

---

## 🚀 Hướng dẫn cài đặt

### 1. Clone repository
```bash
git clone <link-repo>
cd Study_Buddy-
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Cấu hình Firebase & Cloudinary
- **Firebase**: Thông tin đã được cấu hình tại `src/services/firebase.js`
- **Cloudinary**: `CLOUDINARY_NAME` và `CLOUDINARY_PRESET` tại `src/screens/files/FileSharingScreen.js`

### 4. Chạy ứng dụng
```bash
npx expo start -c
```

> Quét QR bằng **Expo Go** trên điện thoại Android/iOS

---

## 📁 Cấu trúc thư mục

```
src/
├── context/          # AuthContext — quản lý trạng thái đăng nhập
├── navigation/       # AppNavigator, AuthNavigator, MainNavigator
├── screens/
│   ├── auth/         # LoginScreen, RegisterScreen
│   ├── chat/         # ChatListScreen, ChatRoomScreen
│   ├── dashboard/    # DashboardScreen, GroupDetailScreen, CreateGroupScreen, MeetingScreen
│   ├── files/        # FileSharingScreen
│   └── profile/      # ProfileScreen
├── services/         # firebase.js — khởi tạo Firebase
└── theme/            # colors.js, typography.js — design system
```

---

## 👥 Nhóm thực hiện

| Thành viên | Vai trò |
|---|---|
| **Tống Anh Kha** | Dashboard, Matching, Navigation, Firebase setup, Cloudinary |
| **Nguyễn Thanh Nam** | Chat, File Sharing, Meeting, Map Integration, Profile |

- **Đề tài**: Xây dựng ứng dụng hỗ trợ học nhóm StudyBuddy
- **Môn học**: Lập trình Di động
- **Mục tiêu**: Đồ án cuối kỳ

---

*© 2026 StudyBuddy Project — Built with ❤️ for Education*
