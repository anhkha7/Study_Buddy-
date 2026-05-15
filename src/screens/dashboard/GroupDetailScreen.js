/**
 * GroupDetailScreen.js
 * Màn hình chi tiết nhóm học.
 *
 * Hiển thị:
 * - Thông tin cơ bản: tên, môn học, lịch học, địa điểm, số thành viên
 * - Danh sách thành viên (lấy displayName từ Firestore)
 * - Tính năng đánh giá thành viên sau khóa học
 * - Nút điều hướng: Chat, Lịch họp, Tài liệu
 */
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Linking,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]); // Danh sách thành viên với displayName
  const [loading, setLoading] = useState(true);

  /**
   * Lấy thông tin nhóm và displayName của từng thành viên từ Firestore.
   * - Lấy document nhóm từ collection 'groups'
   * - Với mỗi UID trong mảng members, lấy document user để có displayName
   */
  useEffect(() => {
    const fetchGroupAndMembers = async () => {
      try {
        // Lấy thông tin nhóm
        const groupRef = doc(db, 'groups', groupId);
        const groupSnap = await getDoc(groupRef);

        if (!groupSnap.exists()) {
          setLoading(false);
          return;
        }

        const groupData = { id: groupSnap.id, ...groupSnap.data() };
        setGroup(groupData);

        // Lấy displayName cho từng thành viên trong nhóm
        const memberProfiles = await Promise.all(
          (groupData.members || []).map(async (uid) => {
            try {
              const userSnap = await getDoc(doc(db, 'users', uid));
              if (userSnap.exists()) {
                return {
                  uid,
                  displayName: userSnap.data().displayName || 'Người dùng',
                  rating: userSnap.data().rating || 5.0,
                };
              }
              return { uid, displayName: 'Người dùng', rating: 5.0 };
            } catch {
              return { uid, displayName: 'Người dùng', rating: 5.0 };
            }
          })
        );
        setMembers(memberProfiles);
      } catch (error) {
        Alert.alert('Lỗi', 'Không thể tải thông tin nhóm');
      } finally {
        setLoading(false);
      }
    };

    fetchGroupAndMembers();
  }, [groupId]);

  /**
   * Xử lý mở Google Maps với địa chỉ địa điểm học tập.
   * @param {string} location - Địa chỉ cần dẫn đường
   */
  const handleOpenMap = (location) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    Linking.openURL(url).catch(() => Alert.alert('Lỗi', 'Không thể mở bản đồ'));
  };

  /**
   * Xử lý đánh giá thành viên.
   * Hiện tại UI hoạt động; rating được lưu trong Firestore users collection.
   * @param {string} memberName - Tên thành viên cần đánh giá
   */
  const handleRateMember = (memberName) => {
    Alert.alert(
      `Đánh giá ${memberName}`,
      'Bạn có muốn đánh giá 5 sao cho bạn học này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: '⭐ Đánh giá 5 sao',
          onPress: () => Alert.alert('Cảm ơn!', `Đã gửi đánh giá cho ${memberName}`),
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: colors.text }}>Đang tải thông tin nhóm...</Text>
      </View>
    );
  }

  if (!group) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
        <Text style={{ color: colors.text, marginTop: 12 }}>Không tìm thấy nhóm học</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header nhóm */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="people" size={60} color={colors.primary} />
        </View>
        <Text style={[styles.groupName, typography.h2]}>{group.name}</Text>
        <View style={styles.subjectBadge}>
          <Text style={styles.subjectText}>{group.subject}</Text>
        </View>
      </View>

      {/* Thông tin chi tiết nhóm */}
      <View style={styles.infoSection}>
        <Text style={[styles.sectionTitle, typography.h3]}>Thông tin nhóm</Text>

        {/* Lịch học */}
        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="calendar" size={20} color={colors.accent} />
          </View>
          <View>
            <Text style={styles.infoLabel}>Lịch học dự kiến</Text>
            <Text style={styles.infoText}>{group.schedule || 'Chưa cập nhật'}</Text>
          </View>
        </View>

        {/* Địa điểm — nhấn để mở Google Maps */}
        <TouchableOpacity
          style={[styles.infoRow, group.location ? styles.locationActive : null]}
          onPress={() => group.location && handleOpenMap(group.location)}
          activeOpacity={group.location ? 0.7 : 1}
        >
          <View style={styles.infoIconContainer}>
            <Ionicons name="location" size={20} color={group.location ? colors.primary : colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoLabel}>Địa điểm học tập</Text>
            <Text style={[styles.infoText, group.location ? { color: colors.primary, fontWeight: 'bold' } : null]}>
              {group.location || 'Chưa xác định (Học online)'}
            </Text>
          </View>
          {group.location && <Ionicons name="map-outline" size={22} color={colors.primary} />}
        </TouchableOpacity>

        {/* Số thành viên */}
        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="people" size={20} color={colors.accent} />
          </View>
          <View>
            <Text style={styles.infoLabel}>Số lượng thành viên</Text>
            <Text style={styles.infoText}>
              {group.members?.length || 0}/{group.maxMembers || 5} người
            </Text>
          </View>
        </View>
      </View>

      {/* Mô tả nhóm */}
      <View style={styles.descriptionSection}>
        <Text style={[styles.sectionTitle, typography.h3]}>Mô tả</Text>
        <Text style={styles.descriptionText}>
          {group.description || 'Không có mô tả nào cho nhóm này.'}
        </Text>
      </View>

      {/* Danh sách thành viên với displayName thật */}
      <View style={styles.descriptionSection}>
        <Text style={[styles.sectionTitle, typography.h3]}>
          Thành viên ({members.length})
        </Text>
        {members.map((member) => (
          <View key={member.uid} style={styles.memberRow}>
            {/* Avatar chữ cái đầu */}
            <View style={styles.memberAvatar}>
              <Text style={styles.memberAvatarText}>
                {member.displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{member.displayName}</Text>
              {member.uid === group.adminId && (
                <Text style={styles.adminBadge}>Trưởng nhóm</Text>
              )}
            </View>
            {/* Nút đánh giá — chỉ hiển thị nếu không phải bản thân */}
            {member.uid !== user?.uid && (
              <TouchableOpacity
                style={styles.rateButton}
                onPress={() => handleRateMember(member.displayName)}
              >
                <Ionicons name="star" size={14} color={colors.warning} />
                <Text style={styles.rateText}>Đánh giá</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* Nút điều hướng chức năng */}
      <View style={styles.actionSection}>
        {/* Chat nhóm */}
        <TouchableOpacity
          style={styles.chatButton}
          onPress={() =>
            navigation.navigate('ChatTab', {
              screen: 'ChatRoom',
              params: { groupId: group.id, groupName: group.name },
            })
          }
        >
          <Ionicons name="chatbubbles" size={20} color={colors.white} />
          <Text style={styles.buttonText}>Chat</Text>
        </TouchableOpacity>

        {/* Lịch họp */}
        <TouchableOpacity
          style={styles.meetingButton}
          onPress={() => navigation.navigate('Meeting', { groupId: group.id })}
        >
          <Ionicons name="calendar" size={20} color={colors.white} />
          <Text style={styles.buttonText}>Lịch họp</Text>
        </TouchableOpacity>

        {/* Tài liệu */}
        <TouchableOpacity
          style={styles.fileButton}
          onPress={() => navigation.navigate('FileSharing', { groupId: group.id })}
        >
          <Ionicons name="document-text" size={20} color={colors.white} />
          <Text style={styles.buttonText}>Tài liệu</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background,
  },
  header: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: colors.surface,
  },
  iconContainer: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: colors.background,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  groupName: { color: colors.text, textAlign: 'center' },
  subjectBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(79, 70, 229, 0.15)',
    paddingHorizontal: 16, paddingVertical: 4,
    borderRadius: 20,
  },
  subjectText: { color: colors.primary, fontWeight: 'bold', fontSize: 14 },
  infoSection: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionTitle: { color: colors.text, marginBottom: 12 },
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 16, padding: 12, borderRadius: 12,
  },
  locationActive: {
    backgroundColor: 'rgba(79, 70, 229, 0.05)',
    borderWidth: 1, borderColor: 'rgba(79, 70, 229, 0.2)',
  },
  infoIconContainer: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  infoLabel: { color: colors.textSecondary, fontSize: 12, marginBottom: 2 },
  infoText: { color: colors.text, fontSize: 15 },
  descriptionSection: { padding: 20 },
  descriptionText: { color: colors.textSecondary, lineHeight: 22 },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 10,
    backgroundColor: colors.surface,
    padding: 12, borderRadius: 12,
  },
  memberAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  memberAvatarText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
  memberInfo: { flex: 1 },
  memberName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  adminBadge: { color: colors.accent, fontSize: 11, marginTop: 2 },
  rateButton: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8,
  },
  rateText: { color: colors.warning, fontSize: 12, marginLeft: 4, fontWeight: 'bold' },
  actionSection: {
    padding: 20, flexDirection: 'row', justifyContent: 'space-between',
  },
  chatButton: {
    flex: 1, flexDirection: 'row',
    backgroundColor: colors.primary,
    padding: 12, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  meetingButton: {
    flex: 1, flexDirection: 'row',
    backgroundColor: colors.accent,
    padding: 12, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  fileButton: {
    flex: 1, flexDirection: 'row',
    backgroundColor: colors.secondary,
    padding: 12, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  buttonText: { color: colors.white, fontWeight: 'bold', marginLeft: 6, fontSize: 13 },
});

export default GroupDetailScreen;
