/**
 * firebase.js
 * Khởi tạo và export các dịch vụ Firebase cho toàn ứng dụng.
 *
 * Các dịch vụ sử dụng:
 * - Firebase Authentication: Đăng ký / đăng nhập người dùng
 * - Firestore: Lưu trữ dữ liệu nhóm, tin nhắn, tài liệu, user profile
 * - AsyncStorage: Duy trì phiên đăng nhập sau khi tắt app
 *
 * Lưu ý: Firebase Storage không được sử dụng vì yêu cầu plan trả phí (Blaze).
 * Thay thế bằng Cloudinary API (miễn phí 25GB) trong FileSharingScreen.
 */
import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cấu hình Firebase project: studybuddy-7d632
const firebaseConfig = {
  apiKey:            'AIzaSyAp8oKTN9DrPpgo0BW5Uq2kiSiypMWjUNY',
  authDomain:        'studybuddy-7d632.firebaseapp.com',
  projectId:         'studybuddy-7d632',
  storageBucket:     'studybuddy-7d632.firebasestorage.app',
  messagingSenderId: '1096771462616',
  appId:             '1:1096771462616:web:37e2905949d480d161fead',
};

// Khởi tạo Firebase App
const app = initializeApp(firebaseConfig);

/**
 * Firebase Authentication với persistence bằng AsyncStorage.
 * Cho phép user vẫn đăng nhập sau khi tắt và mở lại app.
 */
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

/**
 * Firestore Database — lưu trữ dữ liệu chính của app.
 *
 * Cấu trúc Firestore collections:
 * ├── users/{uid}                    — Profile người dùng
 * ├── groups/{groupId}               — Thông tin nhóm học
 * │   ├── messages/{msgId}           — Tin nhắn chat (subcollection)
 * │   ├── files/{fileId}             — Metadata tài liệu (subcollection)
 * │   └── meetings/{meetingId}       — Lịch họp nhóm (subcollection)
 */
export const db = getFirestore(app);

export default app;
