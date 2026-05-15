/**
 * CreateGroupScreen.js
 * Màn hình tạo nhóm học mới.
 *
 * Tính năng:
 * - Nhập tên nhóm, môn học, mô tả
 * - Chọn địa điểm học qua Map Picker (react-native-maps)
 * - Reverse Geocoding: tọa độ → địa chỉ văn bản (expo-location)
 * - Tìm kiếm địa chỉ trong bản đồ (Geocoding)
 * - Lưu nhóm mới vào Firestore collection 'groups'
 */
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, Modal, ActivityIndicator,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const CreateGroupScreen = ({ navigation }) => {
  const { user } = useAuth();

  // State form nhập liệu
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');   // Địa chỉ văn bản sau khi reverse geocode
  const [maxMembers, setMaxMembers] = useState('5'); // Số lượng thành viên tối đa (mặc định 5)
  const [groupSchedule, setGroupSchedule] = useState(''); // Lịch học dự kiến
  const [loading, setLoading] = useState(false);

  // State cho Map Modal
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null); // Tọa độ {lat, lng} user chọn
  const [searchAddress, setSearchAddress] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);

  // Vùng bản đồ mặc định: Hà Nội
  const [region, setRegion] = useState({
    latitude: 21.0285,
    longitude: 105.8542,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  /**
   * Xử lý khi user chạm vào điểm trên bản đồ.
   * Cập nhật marker tại vị trí được chọn.
   * @param {MapPressEvent} e - Sự kiện chạm bản đồ
   */
  const handleMapPress = (e) => {
    setSelectedLocation(e.nativeEvent.coordinate);
  };

  /**
   * Geocoding: Tìm kiếm địa chỉ → tọa độ.
   * Cho phép user gõ tên địa điểm để bản đồ nhảy đến vị trí đó.
   */
  const handleSearchLocation = async () => {
    if (!searchAddress) return;
    setSearchLoading(true);
    try {
      const results = await Location.geocodeAsync(searchAddress);
      if (results.length > 0) {
        const { latitude, longitude } = results[0];
        const newCoord = { latitude, longitude };
        setSelectedLocation(newCoord);
        // Di chuyển camera bản đồ đến vị trí tìm được
        setRegion({ ...region, latitude, longitude });
      } else {
        Alert.alert('Thông báo', 'Không tìm thấy địa chỉ này. Thử từ khóa khác.');
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tìm kiếm địa điểm');
    } finally {
      setSearchLoading(false);
    }
  };

  /**
   * Reverse Geocoding: Tọa độ → địa chỉ văn bản.
   * Gọi khi user nhấn "Xong" trong Map Modal.
   * Chuyển đổi tọa độ {lat, lng} đã chọn thành chuỗi địa chỉ đầy đủ.
   */
  const confirmMapLocation = async () => {
    if (!selectedLocation) {
      Alert.alert('Thông báo', 'Vui lòng chấm một điểm trên bản đồ');
      return;
    }
    try {
      const [address] = await Location.reverseGeocodeAsync({
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
      });

      if (address) {
        // Ghép các thành phần địa chỉ thành chuỗi có nghĩa
        const fullAddress = [
          address.name,
          address.street,
          address.subregion,
        ]
          .filter(Boolean)
          .join(', ');
        setLocation(fullAddress);
        setMapModalVisible(false);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể lấy địa chỉ từ bản đồ');
    }
  };

  /**
   * Tạo nhóm học mới và lưu vào Firestore.
   * Người tạo tự động trở thành admin và thành viên đầu tiên của nhóm.
   */
  const handleCreate = async () => {
    if (!name.trim() || !subject.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên nhóm và môn học');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'groups'), {
        name:        name.trim(),
        subject:     subject.trim(),
        description: description.trim(),
        location:    location,
        members:     [user.uid],  // Người tạo tự động tham gia nhóm
        adminId:     user.uid,    // Người tạo là admin
        maxMembers:  parseInt(maxMembers) || 5, // Ép kiểu về number
        schedule:    groupSchedule.trim(),      // Lịch học dự kiến
        createdAt:   serverTimestamp(),
      });

      Alert.alert('Thành công 🎉', 'Nhóm học đã được tạo!');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tạo nhóm. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>

        {/* Tên nhóm học */}
        <Text style={styles.label}>Tên nhóm học *</Text>
        <TextInput
          style={styles.input}
          placeholder="VD: Nhóm ôn thi cuối kỳ Toán"
          placeholderTextColor={colors.textSecondary}
          value={name}
          onChangeText={setName}
        />

        {/* Môn học */}
        <Text style={styles.label}>Môn học *</Text>
        <TextInput
          style={styles.input}
          placeholder="VD: Lập trình di động"
          placeholderTextColor={colors.textSecondary}
          value={subject}
          onChangeText={setSubject}
        />

        {/* Địa điểm với Map Picker */}
        <View style={styles.labelRow}>
          <Text style={styles.label}>Địa điểm học tập</Text>
          <TouchableOpacity
            style={styles.mapPickerLink}
            onPress={() => setMapModalVisible(true)}
          >
            <Ionicons name="map" size={16} color={colors.primary} />
            <Text style={styles.mapPickerText}>Chọn trên bản đồ</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.input}
          placeholder="VD: Thư viện tầng 2, Cafe X..."
          placeholderTextColor={colors.textSecondary}
          value={location}
          onChangeText={setLocation}
        />

        {/* Số lượng thành viên & Lịch học dự kiến */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: '45%' }}>
            <Text style={styles.label}>Số thành viên tối đa</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: 5"
              placeholderTextColor={colors.textSecondary}
              value={maxMembers}
              onChangeText={setMaxMembers}
              keyboardType="numeric"
            />
          </View>
          <View style={{ width: '50%' }}>
            <Text style={styles.label}>Lịch học dự kiến</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: Chiều T2, T4"
              placeholderTextColor={colors.textSecondary}
              value={groupSchedule}
              onChangeText={setGroupSchedule}
            />
          </View>
        </View>

        {/* Mô tả nhóm */}
        <Text style={styles.label}>Mô tả (không bắt buộc)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Mục tiêu nhóm, yêu cầu thành viên..."
          placeholderTextColor={colors.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        {/* Nút tạo nhóm */}
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="people" size={20} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Tạo nhóm ngay</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Map Modal — Chọn địa điểm trên bản đồ */}
      <Modal
        visible={mapModalVisible}
        animationType="slide"
        onRequestClose={() => setMapModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          {/* Header Modal */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setMapModalVisible(false)}>
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, typography.h3]}>Chọn địa điểm</Text>
            <TouchableOpacity onPress={confirmMapLocation}>
              <Text style={styles.confirmText}>Xong</Text>
            </TouchableOpacity>
          </View>

          {/* Thanh tìm kiếm địa chỉ trong bản đồ */}
          <View style={styles.mapSearchBox}>
            <TextInput
              style={styles.mapSearchInput}
              placeholder="Tìm địa chỉ (VD: Đại học Bách Khoa HN)..."
              placeholderTextColor={colors.textSecondary}
              value={searchAddress}
              onChangeText={setSearchAddress}
              returnKeyType="search"
              onSubmitEditing={handleSearchLocation}
            />
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearchLocation}>
              {searchLoading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="search" size={20} color={colors.white} />
              )}
            </TouchableOpacity>
          </View>

          {/* Bản đồ tương tác */}
          <MapView
            style={styles.map}
            region={region}
            onRegionChangeComplete={setRegion}
            onPress={handleMapPress}  // Chạm bản đồ để đặt marker
          >
            {selectedLocation && <Marker coordinate={selectedLocation} />}
          </MapView>

          {/* Hướng dẫn sử dụng */}
          <View style={styles.mapInstruction}>
            <Ionicons name="information-circle" size={16} color={colors.white} />
            <Text style={styles.instructionText}> Chạm vào bản đồ để chọn địa điểm</Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  form: { padding: 20 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: colors.surface, color: colors.text,
    padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  textArea: { height: 120, textAlignVertical: 'top' },
  labelRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 16, marginBottom: 8,
  },
  mapPickerLink: { flexDirection: 'row', alignItems: 'center' },
  mapPickerText: { color: colors.primary, marginLeft: 4, fontSize: 13, fontWeight: 'bold' },
  button: {
    backgroundColor: colors.primary,
    padding: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 32,
    flexDirection: 'row', justifyContent: 'center',
  },
  buttonDisabled: { backgroundColor: colors.textSecondary },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: 'bold' },
  // Map Modal styles
  modalContainer: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, paddingTop: 50,
    backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  modalTitle: { color: colors.text },
  confirmText: { color: colors.primary, fontWeight: 'bold', fontSize: 16 },
  mapSearchBox: {
    flexDirection: 'row', padding: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    alignItems: 'center',
  },
  mapSearchInput: {
    flex: 1, backgroundColor: colors.background, color: colors.text,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginRight: 10,
  },
  searchBtn: { backgroundColor: colors.primary, padding: 10, borderRadius: 8 },
  map: { flex: 1 },
  mapInstruction: {
    position: 'absolute', bottom: 30, left: 20, right: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 12, borderRadius: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  instructionText: { color: colors.white, fontSize: 14 },
});

export default CreateGroupScreen;
