/**
 * DashboardScreen.js
 * Màn hình trang chủ — trung tâm điều hướng của StudyBuddy.
 *
 * Tính năng:
 * - Hiển thị "Nhóm của tôi" — các nhóm user đang tham gia (real-time)
 * - Hiển thị "Khám phá nhóm mới" — sắp xếp ưu tiên nhóm trùng môn học (matching)
 * - Skeleton Loading animation khi đang tải dữ liệu
 * - Fade-in animation khi dữ liệu đã sẵn sàng
 * - Tìm kiếm nhóm theo tên hoặc môn học
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, TextInput, Animated,
} from 'react-native';
import {
  collection, query, where, onSnapshot,
  limit, doc, updateDoc, arrayUnion, deleteDoc, getDoc,
} from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);         // Nhóm user đang tham gia
  const [allGroups, setAllGroups] = useState([]);    // Nhóm có thể tham gia
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const skeletonAnim = useRef(new Animated.Value(0.3)).current;

  /**
   * Hiệu ứng nhấp nháy (pulse) cho Skeleton Loading.
   * Chạy khi đang tải dữ liệu, dừng khi tải xong.
   */
  useEffect(() => {
    if (loading) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(skeletonAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(skeletonAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [loading]);

  /**
   * Hiệu ứng fade-in sau khi dữ liệu tải xong.
   */
  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [loading]);

  /**
   * Lấy dữ liệu nhóm từ Firestore với logic matching thông minh.
   *
   * Logic matching:
   * 1. Lấy danh sách môn học của user từ Firestore
   * 2. Query tất cả nhóm (giới hạn 20)
   * 3. Lọc ra nhóm user chưa tham gia
   * 4. Sắp xếp: nhóm có subject trùng với môn học của user → ưu tiên lên đầu
   */
  useEffect(() => {
    if (!user) return;

    let unsubAll;
    
    // 1. Lắng nghe Profile của chính User để cập nhật tiêu chí matching ngay lập tức
    const unsubUser = onSnapshot(doc(db, 'users', user.uid), (userSnap) => {
      let userSubjects = [];
      let userSchedule = '';
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        // Chuyển môn học về chữ thường để matching không phân biệt hoa thường
        userSubjects = (userData.subjects || []).map(s => s.toLowerCase());
        userSchedule = (userData.schedule || '').toLowerCase();
      }

      // 2. Mỗi khi Profile thay đổi, cập nhật lại cách sắp xếp danh sách nhóm
      const qAll = query(collection(db, 'groups'), limit(20));
      
      // Hủy listener cũ nếu có trước khi tạo listener mới cho groups
      if (unsubAll) unsubAll();
      
      unsubAll = onSnapshot(qAll, (snapshot) => {
        const all = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Lọc nhóm user chưa là thành viên
        const others = all.filter((g) => !g.members.includes(user.uid));

        // Thuật toán Matching thông minh (Case-insensitive):
        const sorted = others.sort((a, b) => {
          let scoreA = 0;
          let scoreB = 0;

          const subjectA = (a.subject || '').toLowerCase();
          const subjectB = (b.subject || '').toLowerCase();
          const scheduleA = (a.schedule || '').toLowerCase();
          const scheduleB = (b.schedule || '').toLowerCase();

          // Tính điểm cho nhóm A
          if (userSubjects.includes(subjectA)) scoreA += 2;
          if (userSchedule && scheduleA && (scheduleA.includes(userSchedule) || userSchedule.includes(scheduleA))) scoreA += 1;

          // Tính điểm cho nhóm B
          if (userSubjects.includes(subjectB)) scoreB += 2;
          if (userSchedule && scheduleB && (scheduleB.includes(userSchedule) || userSchedule.includes(scheduleB))) scoreB += 1;

          return scoreB - scoreA; // Sắp xếp giảm dần theo điểm
        });

        setAllGroups(sorted);
      });
    });

    // 3. Listener cho nhóm của user (My Groups)
    const qMy = query(
      collection(db, 'groups'),
      where('members', 'array-contains', user.uid)
    );
    const unsubMy = onSnapshot(qMy, (snapshot) => {
      setGroups(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    // Cleanup: hủy tất cả listener
    return () => {
      unsubUser();
      unsubMy();
      if (unsubAll) unsubAll();
    };
  }, [user]);

  /**
   * Tham gia nhóm học — thêm user.uid vào mảng members của nhóm.
   * @param {string} groupId - ID của nhóm cần tham gia
   */
  const handleJoinGroup = async (groupId) => {
    try {
      const groupRef = doc(db, 'groups', groupId);
      await updateDoc(groupRef, { members: arrayUnion(user.uid) });
      Alert.alert('Thành công', 'Bạn đã tham gia nhóm!');
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tham gia nhóm');
    }
  };

  /**
   * Xóa nhóm học — chỉ admin (người tạo) mới có quyền xóa.
   * @param {string} groupId - ID của nhóm cần xóa
   */
  const handleDeleteGroup = async (groupId) => {
    Alert.alert(
      'Xóa nhóm',
      'Bạn có chắc chắn muốn xóa nhóm này? Toàn bộ dữ liệu sẽ mất.',
      [
        { text: 'Hủy' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'groups', groupId));
              Alert.alert('Thành công', 'Đã xóa nhóm');
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể xóa nhóm');
            }
          },
        },
      ]
    );
  };

  // Filter nhóm theo từ khóa tìm kiếm (tên nhóm hoặc môn học)
  const filteredMyGroups = groups.filter(
    (g) =>
      g.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.subject?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredExplore = allGroups.filter(
    (g) =>
      g.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.subject?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /** Skeleton card — placeholder khi đang tải dữ liệu */
  const SkeletonCard = () => (
    <Animated.View style={[styles.groupCard, { opacity: skeletonAnim }]}>
      <View style={[styles.groupIconContainer, { backgroundColor: colors.border }]} />
      <View style={styles.groupInfo}>
        <View style={{ height: 16, backgroundColor: colors.border, width: '70%', borderRadius: 4, marginBottom: 8 }} />
        <View style={{ height: 12, backgroundColor: colors.border, width: '40%', borderRadius: 4 }} />
      </View>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      {/* Header chào mừng */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.welcomeText, typography.body]}>Xin chào,</Text>
          <Text style={[styles.userName, typography.h2]}>{user?.displayName || 'Người dùng'} 👋</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle-outline" size={42} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Thanh tìm kiếm */}
      <View style={styles.searchSection}>
        <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm nhóm hoặc môn học..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Nội dung chính */}
      {loading ? (
        // Hiển thị Skeleton khi đang tải
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, typography.h3]}>Đang tải...</Text>
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </ScrollView>
      ) : (
        // Fade-in khi đã tải xong
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ScrollView showsVerticalScrollIndicator={false}>

            {/* Section: Nhóm của tôi */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, typography.h3]}>Nhóm của tôi</Text>
              {filteredMyGroups.length > 0 ? (
                filteredMyGroups.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.groupCard}
                    onPress={() => navigation.navigate('GroupDetail', { groupId: item.id })}
                  >
                    <View style={styles.groupIconContainer}>
                      <Ionicons name="people" size={24} color={colors.primary} />
                    </View>
                    <View style={styles.groupInfo}>
                      <Text style={[styles.groupName, typography.h3]}>{item.name}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="book-outline" size={12} color={colors.textSecondary} />
                        <Text style={styles.groupSubject}> {item.subject}</Text>
                        <Text style={styles.memberCountBadge}>
                          {item.members?.length || 0}/{item.maxMembers || 5}
                        </Text>
                      </View>
                      {item.schedule && (
                        <Text style={styles.groupScheduleMini} numberOfLines={1}>
                          🕒 {item.schedule}
                        </Text>
                      )}
                    </View>
                    {/* Nút xóa nhóm — chỉ admin thấy */}
                    {item.adminId === user.uid && (
                      <TouchableOpacity
                        onPress={() => handleDeleteGroup(item.id)}
                        style={styles.deleteBtn}
                      >
                        <Ionicons name="trash-outline" size={20} color={colors.error} />
                      </TouchableOpacity>
                    )}
                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="people-outline" size={48} color={colors.border} />
                  <Text style={styles.emptyText}>
                    {searchQuery ? 'Không tìm thấy nhóm nào' : 'Bạn chưa tham gia nhóm nào'}
                  </Text>
                </View>
              )}
            </View>

            {/* Section: Khám phá nhóm mới */}
            <View style={[styles.section, { marginTop: 24 }]}>
              <Text style={[styles.sectionTitle, typography.h3]}>Khám phá nhóm mới</Text>
              {filteredExplore.length > 0 ? (
                filteredExplore.map((item) => (
                  <View key={item.id} style={styles.groupCard}>
                    <View style={[styles.groupIconContainer, { backgroundColor: 'rgba(99,102,241,0.1)' }]}>
                      <Ionicons name="search" size={24} color={colors.accent} />
                    </View>
                    <View style={styles.groupInfo}>
                      <Text style={[styles.groupName, typography.h3]}>{item.name}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="book-outline" size={12} color={colors.textSecondary} />
                        <Text style={styles.groupSubject}> {item.subject}</Text>
                        <Text style={styles.memberCountBadge}>
                          {item.members?.length || 0}/{item.maxMembers || 5}
                        </Text>
                      </View>
                      {item.schedule && (
                        <Text style={styles.groupScheduleMini} numberOfLines={1}>
                          🕒 {item.schedule}
                        </Text>
                      )}
                    </View>
                    {/* Nút tham gia nhóm */}
                    <TouchableOpacity
                      style={styles.joinButton}
                      onPress={() => handleJoinGroup(item.id)}
                    >
                      <Text style={styles.joinButtonText}>Tham gia</Text>
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    {searchQuery ? 'Không tìm thấy nhóm mới nào' : 'Không có nhóm mới nào'}
                  </Text>
                </View>
              )}
            </View>

            <View style={{ height: 100 }} />
          </ScrollView>
        </Animated.View>
      )}

      {/* FAB — Nút tạo nhóm mới */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateGroup')}
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  header: {
    marginTop: 40, marginBottom: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  welcomeText: { color: colors.textSecondary },
  userName: { color: colors.text },
  searchSection: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: 12,
    paddingHorizontal: 12, marginBottom: 24,
    borderWidth: 1, borderColor: colors.border,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, height: 48 },
  section: { flex: 1 },
  sectionTitle: { color: colors.text, marginBottom: 16 },
  groupCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, padding: 16,
    borderRadius: 16, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  groupIconContainer: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: colors.background,
    justifyContent: 'center', alignItems: 'center', marginRight: 16,
  },
  groupInfo: { flex: 1 },
  groupName: { color: colors.text },
  groupSubject: { color: colors.textSecondary, fontSize: 12 },
  memberCountBadge: {
    marginLeft: 8,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    color: colors.primary,
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  groupScheduleMini: {
    color: colors.accent,
    fontSize: 11,
    marginTop: 4,
  },
  deleteBtn: { padding: 8, marginRight: 4 },
  emptyContainer: { alignItems: 'center', marginTop: 40, marginBottom: 16 },
  emptyText: { color: colors.textSecondary, marginTop: 12 },
  joinButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8,
  },
  joinButtonText: { color: colors.white, fontSize: 12, fontWeight: 'bold' },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    backgroundColor: colors.primary,
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4,
  },
});

export default DashboardScreen;
