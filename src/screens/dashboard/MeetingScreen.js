/**
 * MeetingScreen.js
 * Màn hình quản lý lịch họp nhóm.
 *
 * Tính năng:
 * - Xem danh sách lịch họp của nhóm (real-time từ Firestore)
 * - Tạo lịch họp mới với tiêu đề, ngày giờ, và địa điểm
 * - DateTimePicker đã Việt hóa (locale: "vi"), chặn chọn thời gian quá khứ
 * - Map Picker tích hợp trong Modal để chọn địa điểm họp
 * - Nhấn địa điểm → mở Google Maps dẫn đường
 */
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Modal, TextInput, Alert, ActivityIndicator, Linking,
} from 'react-native';
import { collection, addDoc, query, onSnapshot, serverTimestamp, orderBy } from 'firebase/firestore';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { db } from '../../services/firebase';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const MeetingScreen = ({ route }) => {
  const { groupId } = route.params;

  // State danh sách lịch họp
  const [meetings, setMeetings] = useState([]);

  // State cho Modal tạo lịch họp mới
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date());
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [location, setLocation] = useState('');
  const [creating, setCreating] = useState(false);

  /**
   * Lắng nghe danh sách lịch họp real-time từ Firestore.
   * Subcollection: groups/{groupId}/meetings, sắp xếp mới nhất lên đầu.
   */
  useEffect(() => {
    const q = query(
      collection(db, `groups/${groupId}/meetings`),
      orderBy('date', 'asc') // Sắp xếp theo thời gian họp thực tế (từ gần đến xa)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMeetings(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return unsubscribe; // Hủy listener khi unmount
  }, [groupId]);

  // ── DateTimePicker handlers ──────────────────────────────────────
  const showDatePicker = () => setDatePickerVisibility(true);
  const hideDatePicker = () => setDatePickerVisibility(false);

  /**
   * Cập nhật ngày giờ khi user xác nhận trên DateTimePicker.
   * @param {Date} selectedDate - Ngày giờ user chọn
   */
  const handleConfirmDate = (selectedDate) => {
    setDate(selectedDate);
    hideDatePicker();
  };



  /**
   * Mở Google Maps để dẫn đường đến địa điểm họp.
   * @param {string} loc - Địa chỉ cần dẫn đường
   */
  const handleOpenMap = (loc) => {
    if (!loc) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc)}`;
    Linking.openURL(url).catch(() => Alert.alert('Lỗi', 'Không thể mở bản đồ'));
  };

  /**
   * Tạo lịch họp mới và lưu vào Firestore.
   * Lịch họp được lưu trong subcollection: groups/{groupId}/meetings
   */
  const handleCreateMeeting = async () => {
    if (!title.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tiêu đề buổi họp');
      return;
    }
    setCreating(true);
    try {
      await addDoc(collection(db, `groups/${groupId}/meetings`), {
        title:     title.trim(),
        time:      date.toLocaleString('vi-VN'),  // Hiển thị dạng chuỗi VN
        date:      date,                          // Lưu dạng Date để sorting
        location:  location,
        createdAt: serverTimestamp(),
      });
      // Reset form sau khi tạo thành công
      setModalVisible(false);
      setTitle('');
      setLocation('');
      setDate(new Date());
      Alert.alert('Thành công', 'Đã đặt lịch họp nhóm!');
    } catch {
      Alert.alert('Lỗi', 'Không thể tạo lịch họp');
    } finally {
      setCreating(false);
    }
  };

  /** Render từng thẻ lịch họp trong danh sách */
  const renderMeetingItem = ({ item }) => (
    <View style={styles.meetingCard}>
      {/* Icon lịch */}
      <View style={styles.dateContainer}>
        <Ionicons name="calendar" size={24} color={colors.primary} />
      </View>

      {/* Nội dung lịch họp */}
      <View style={styles.meetingInfo}>
        <Text style={[styles.meetingTitle, typography.h3]}>{item.title}</Text>
        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={14} color={colors.accent} />
          <Text style={styles.meetingTime}> {item.time}</Text>
        </View>
        {/* Địa điểm — nhấn để mở Google Maps */}
        {item.location ? (
          <TouchableOpacity
            onPress={() => handleOpenMap(item.location)}
            style={styles.locationRow}
          >
            <Ionicons name="location-outline" size={14} color={colors.primary} />
            <Text style={styles.meetingLocation}>{item.location}</Text>
            <Text style={styles.mapLink}> (Xem bản đồ)</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Danh sách lịch họp */}
      <FlatList
        data={meetings}
        renderItem={renderMeetingItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color={colors.border} />
            <Text style={styles.emptyTitle}>Chưa có lịch họp nào</Text>
            <Text style={styles.emptyText}>Nhấn nút + để đặt lịch họp nhóm</Text>
          </View>
        }
      />

      {/* FAB — Nút mở Modal tạo lịch họp */}
      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>

      {/* ── Modal tạo lịch họp mới ─────────────────────────── */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, typography.h2]}>Đặt lịch họp mới</Text>

            {/* Tiêu đề buổi họp */}
            <TextInput
              style={styles.input}
              placeholder="Tiêu đề buổi họp"
              placeholderTextColor={colors.textSecondary}
              value={title}
              onChangeText={setTitle}
            />

            {/* Nút chọn ngày giờ — DateTimePicker tiếng Việt */}
            <TouchableOpacity style={styles.datePickerBtn} onPress={showDatePicker}>
              <Ionicons name="time-outline" size={20} color={colors.primary} />
              <Text style={styles.datePickerBtnText}>
                {date.toLocaleString('vi-VN')}
              </Text>
            </TouchableOpacity>

            {/* DateTimePicker với locale tiếng Việt và chặn ngày quá khứ */}
            <DateTimePickerModal
              isVisible={isDatePickerVisible}
              mode="datetime"
              onConfirm={handleConfirmDate}
              onCancel={hideDatePicker}
              minimumDate={new Date()}   // Chặn chọn thời gian trong quá khứ
              locale="vi"
              confirmTextIOS="Xác nhận"
              cancelTextIOS="Hủy"
            />

            {/* Nhập địa điểm thủ công (Thay thế bản đồ) */}
            <TextInput
              style={styles.input}
              placeholder="Địa điểm họp (VD: Thư viện, Zoom...)"
              placeholderTextColor={colors.textSecondary}
              value={location}
              onChangeText={setLocation}
            />

            {/* Nút Hủy / Xác nhận */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.btnText, { color: colors.text }]}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnConfirm]}
                onPress={handleCreateMeeting}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text style={styles.btnText}>Xác nhận</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Map Modal — chọn địa điểm họp ─────────────────── */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 20 },
  meetingCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 16, borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  dateContainer: {
    width: 50, height: 50,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 16,
  },
  meetingInfo: { flex: 1 },
  meetingTitle: { color: colors.text, marginBottom: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  meetingTime: { color: colors.accent, fontSize: 13 },
  locationRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 2 },
  meetingLocation: { color: colors.textSecondary, fontSize: 13, marginLeft: 4 },
  mapLink: { color: colors.primary, fontSize: 12, fontWeight: 'bold' },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
  emptyText: { color: colors.textSecondary },
  fab: {
    position: 'absolute', bottom: 30, right: 30,
    backgroundColor: colors.primary,
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
    elevation: 5,
  },
  // Modal tạo lịch họp
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', padding: 20,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: colors.border,
  },
  modalTitle: { color: colors.text, marginBottom: 20, textAlign: 'center' },
  input: {
    backgroundColor: colors.background, color: colors.text,
    padding: 12, borderRadius: 12, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  datePickerBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.background,
    padding: 12, borderRadius: 12, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  datePickerBtnText: { color: colors.text, marginLeft: 10, fontSize: 14 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  btn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  btnCancel: { marginRight: 10, backgroundColor: colors.border },
  btnConfirm: { backgroundColor: colors.primary },
  btnText: { color: colors.white, fontWeight: 'bold' },
});

export default MeetingScreen;
