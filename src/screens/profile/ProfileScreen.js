/**
 * ProfileScreen.js
 * Màn hình hồ sơ cá nhân người dùng.
 *
 * Tính năng:
 * - Hiển thị thông tin user: tên, email, điểm rating, môn học, lịch rảnh
 * - Chỉnh sửa môn học và lịch rảnh — phục vụ thuật toán matching nhóm trên Dashboard
 * - Đăng xuất khỏi tài khoản Firebase
 */
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, Alert,
} from 'react-native';
import { signOut } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const ProfileScreen = () => {
  const { user } = useAuth();
  const [userData, setUserData] = useState(null);
  const [subjects, setSubjects] = useState('');    // Danh sách môn học (cách nhau bởi dấu phẩy)
  const [schedule, setSchedule] = useState('');    // Lịch rảnh
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (user) fetchUserData();
  }, [user]);

  /**
   * Lấy thông tin user từ Firestore (subjects, schedule, rating).
   */
  const fetchUserData = async () => {
    try {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserData(data);
        setSubjects(data.subjects?.join(', ') || '');
        setSchedule(data.schedule || '');
      }
    } catch (error) {
      console.error('Lỗi lấy dữ liệu user:', error);
    }
  };

  /**
   * Lưu cập nhật môn học và lịch rảnh vào Firestore.
   * Môn học được parse từ chuỗi "Toán, Lý, Lập trình" → mảng ['Toán', 'Lý', 'Lập trình']
   * Dữ liệu này được dùng trong DashboardScreen để matching nhóm phù hợp.
   */
  const handleUpdateProfile = async () => {
    try {
      // Tách chuỗi môn học thành mảng, loại bỏ khoảng trắng thừa và chuỗi rỗng
      const subjectArray = subjects
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== '');

      await updateDoc(doc(db, 'users', user.uid), {
        subjects: subjectArray,
        schedule: schedule,
      });

      setIsEditing(false);
      await fetchUserData(); // Refresh dữ liệu sau khi cập nhật
      Alert.alert('Thành công', 'Đã cập nhật thông tin cá nhân!');
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể cập nhật thông tin');
    }
  };

  /**
   * Đăng xuất khỏi Firebase Auth.
   * AuthContext tự động điều hướng về màn hình Login.
   */
  const handleLogout = async () => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đăng xuất',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể đăng xuất');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header: avatar, tên, email, rating */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.displayName?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <Text style={[styles.userName, typography.h2]}>{user?.displayName || 'Người dùng'}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>

        {/* Badge điểm rating */}
        <View style={styles.ratingBadge}>
          <Ionicons name="star" size={16} color={colors.warning} />
          <Text style={styles.ratingText}>{userData?.rating?.toFixed(1) || '5.0'}</Text>
        </View>
      </View>

      <View style={styles.section}>
        {/* Header section với nút chỉnh sửa */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, typography.h3]}>Thông tin học tập</Text>
          <TouchableOpacity
            onPress={() => isEditing ? handleUpdateProfile() : setIsEditing(true)}
          >
            <Text style={{ color: colors.primary, fontWeight: 'bold' }}>
              {isEditing ? '✓ Lưu' : 'Chỉnh sửa'}
            </Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          /* Chế độ chỉnh sửa */
          <View>
            <Text style={styles.label}>Môn học (cách nhau bởi dấu phẩy):</Text>
            <TextInput
              style={styles.input}
              value={subjects}
              onChangeText={setSubjects}
              placeholder="VD: Toán, Lý, Lập trình di động"
              placeholderTextColor={colors.textSecondary}
            />
            <Text style={styles.label}>Lịch rảnh:</Text>
            <TextInput
              style={styles.input}
              value={schedule}
              onChangeText={setSchedule}
              placeholder="VD: Tối thứ 2, 4, 6"
              placeholderTextColor={colors.textSecondary}
            />
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setIsEditing(false)}
            >
              <Text style={styles.cancelBtnText}>Hủy chỉnh sửa</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Chế độ xem */
          <View>
            {/* Hiển thị môn học dưới dạng badge */}
            <Text style={styles.label}>Môn học đang học:</Text>
            <View style={styles.subjectContainer}>
              {userData?.subjects && userData.subjects.length > 0 ? (
                userData.subjects.map((s, index) => (
                  <View key={index} style={styles.subjectBadge}>
                    <Text style={styles.subjectBadgeText}>{s}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>Chưa chọn môn học nào</Text>
              )}
            </View>

            {/* Lịch rảnh */}
            <View style={styles.menuItem}>
              <Ionicons name="calendar-outline" size={24} color={colors.primary} />
              <Text style={styles.menuText}>
                Lịch rảnh: {userData?.schedule || 'Chưa cập nhật'}
              </Text>
            </View>
          </View>
        )}

        {/* Nút đăng xuất */}
        <TouchableOpacity
          style={[styles.menuItem, styles.logoutItem]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color={colors.error} />
          <Text style={[styles.menuText, styles.logoutText]}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.versionText}>StudyBuddy v1.0.0</Text>
        <Text style={styles.versionText}>Tống Anh Kha & Nguyễn Thanh Nam</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    alignItems: 'center', paddingVertical: 40,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
  },
  avatar: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    borderWidth: 4, borderColor: 'rgba(79,70,229,0.3)',
  },
  avatarText: { color: colors.white, fontSize: 40, fontWeight: 'bold' },
  userName: { color: colors.text, marginBottom: 4 },
  userEmail: { color: colors.textSecondary, fontSize: 14, marginBottom: 8 },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20,
  },
  ratingText: { color: colors.warning, fontWeight: 'bold', marginLeft: 4 },
  section: { padding: 20, marginTop: 10 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  sectionTitle: { color: colors.text },
  label: { color: colors.text, fontWeight: '600', marginBottom: 8, fontSize: 14 },
  subjectContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
  subjectBadge: {
    backgroundColor: 'rgba(79, 70, 229, 0.15)',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 8, marginRight: 8, marginBottom: 8,
    borderWidth: 1, borderColor: colors.primary,
  },
  subjectBadgeText: { color: colors.primary, fontSize: 13, fontWeight: 'bold' },
  input: {
    backgroundColor: colors.surface, color: colors.text,
    padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, marginBottom: 16,
  },
  cancelBtn: {
    alignItems: 'center', marginBottom: 8, padding: 10,
  },
  cancelBtnText: { color: colors.textSecondary, fontSize: 14 },
  emptyText: { color: colors.textSecondary, fontStyle: 'italic', marginBottom: 20 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, padding: 16,
    borderRadius: 16, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  menuText: { flex: 1, color: colors.text, fontSize: 15, marginLeft: 16 },
  logoutItem: { marginTop: 20, borderColor: 'rgba(239, 68, 68, 0.2)' },
  logoutText: { color: colors.error },
  footer: { alignItems: 'center', padding: 20, marginBottom: 40, gap: 4 },
  versionText: { color: colors.textSecondary, fontSize: 12 },
});

export default ProfileScreen;
