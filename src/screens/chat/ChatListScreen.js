/**
 * ChatListScreen.js
 * Danh sách phòng chat — hiển thị các nhóm học mà user đang tham gia.
 * Hiển thị tin nhắn cuối của mỗi nhóm để người dùng biết nhóm nào đang hoạt động.
 */
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import {
  collection, query, where, onSnapshot,
  orderBy, limit, getDocs,
} from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const ChatListScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);

  /**
   * Lấy danh sách nhóm user đang tham gia (real-time).
   * Với mỗi nhóm, lấy thêm tin nhắn cuối từ subcollection messages.
   */
  useEffect(() => {
    if (!user) return;

    // Query nhóm mà user là thành viên
    const q = query(
      collection(db, 'groups'),
      where('members', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatsWithLastMsg = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const group = { id: docSnap.id, ...docSnap.data() };

          try {
            // Lấy 1 tin nhắn mới nhất từ subcollection messages
            const msgQuery = query(
              collection(db, `groups/${group.id}/messages`),
              orderBy('createdAt', 'desc'),
              limit(1)
            );
            const msgSnap = await getDocs(msgQuery);
            if (!msgSnap.empty) {
              const lastMsg = msgSnap.docs[0].data();
              group.lastMessage = lastMsg.text || 'Đã gửi một file';
              group.lastSender = lastMsg.senderName || '';
            } else {
              group.lastMessage = 'Chưa có tin nhắn';
              group.lastSender = '';
            }
          } catch {
            group.lastMessage = 'Nhấn để vào chat';
            group.lastSender = '';
          }
          return group;
        })
      );
      setChats(chatsWithLastMsg);
    });

    return unsubscribe; // Hủy listener khi unmount
  }, [user]);

  /** Render từng item phòng chat */
  const renderChatItem = ({ item }) => (
    <TouchableOpacity
      style={styles.chatCard}
      onPress={() => navigation.navigate('ChatRoom', { groupId: item.id, groupName: item.name })}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.chatInfo}>
        <Text style={[styles.chatName, typography.h3]}>{item.name}</Text>
        <Text style={styles.subjectText}>{item.subject}</Text>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastSender ? `${item.lastSender}: ${item.lastMessage}` : item.lastMessage}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={chats}
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.border} />
            <Text style={styles.emptyTitle}>Chưa có cuộc hội thoại nào</Text>
            <Text style={styles.emptyText}>Tham gia hoặc tạo nhóm để bắt đầu chat</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  chatCard: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: 'bold' },
  chatInfo: { flex: 1 },
  chatName: { color: colors.text, marginBottom: 2 },
  subjectText: { color: colors.accent, fontSize: 12, marginBottom: 3 },
  lastMessage: { color: colors.textSecondary, fontSize: 13 },
  emptyContainer: { alignItems: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
  emptyText: { color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
});

export default ChatListScreen;
