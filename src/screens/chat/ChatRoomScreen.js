/**
 * ChatRoomScreen.js
 * Màn hình phòng chat nhóm học theo real-time.
 *
 * Sử dụng Firestore onSnapshot để lắng nghe tin nhắn mới ngay lập tức.
 * Tin nhắn được lưu trong subcollection: groups/{groupId}/messages
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import {
  collection, addDoc, query,
  orderBy, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

const ChatRoomScreen = ({ route, navigation }) => {
  const { groupId, groupName } = route.params;
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef();

  /**
   * Đặt tiêu đề màn hình và lắng nghe tin nhắn real-time.
   * Sắp xếp theo thời gian tăng dần (tin cũ lên trên, tin mới xuống dưới).
   */
  useEffect(() => {
    navigation.setOptions({ title: groupName });

    const q = query(
      collection(db, `groups/${groupId}/messages`),
      orderBy('createdAt', 'asc')
    );

    // onSnapshot — tự động cập nhật khi có tin nhắn mới
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMessages(msgs);
    });

    return unsubscribe; // Hủy listener khi rời màn hình
  }, [groupId]);

  /**
   * Gửi tin nhắn mới vào Firestore.
   * Xóa input ngay lập tức để UX mượt mà, không chờ server phản hồi.
   */
  const handleSend = async () => {
    if (inputText.trim() === '') return;

    const messageText = inputText;
    setInputText(''); // Xóa input ngay để tránh gửi nhiều lần

    try {
      await addDoc(collection(db, `groups/${groupId}/messages`), {
        text: messageText,
        senderId: user.uid,
        senderName: user.displayName || 'Người dùng',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      // Khôi phục lại text nếu gửi thất bại
      setInputText(messageText);
    }
  };

  /**
   * Định dạng timestamp Firestore thành giờ:phút.
   * @param {Timestamp} timestamp - Firestore Timestamp object
   * @returns {string} Chuỗi giờ:phút
   */
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  /** Render từng tin nhắn — phân biệt tin của mình và của người khác */
  const renderMessageItem = ({ item }) => {
    const isMe = item.senderId === user.uid;

    return (
      <View style={[styles.messageWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
        {/* Tên người gửi — chỉ hiển thị cho tin nhắn của người khác */}
        {!isMe && <Text style={styles.senderName}>{item.senderName}</Text>}

        {/* Bubble tin nhắn */}
        <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
          <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.theirMessageText]}>
            {item.text}
          </Text>
        </View>

        {/* Thời gian gửi */}
        <Text style={[styles.timeText, isMe ? styles.myTime : styles.theirTime]}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Danh sách tin nhắn — tự động cuộn xuống khi có tin mới */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessageItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubble-ellipses-outline" size={48} color={colors.border} />
            <Text style={styles.emptyText}>Hãy là người gửi tin nhắn đầu tiên!</Text>
          </View>
        }
      />

      {/* Input gửi tin nhắn */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Nhập tin nhắn..."
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={500}
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim()}
        >
          <Ionicons name="send" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  messageList: { padding: 16, paddingBottom: 8 },
  messageWrapper: { marginBottom: 12 },
  myWrapper: { alignItems: 'flex-end' },
  theirWrapper: { alignItems: 'flex-start' },
  senderName: {
    fontSize: 12, color: colors.accent,
    marginBottom: 3, fontWeight: 'bold', marginLeft: 4,
  },
  messageBubble: {
    maxWidth: '80%', padding: 12,
    borderRadius: 16,
  },
  myMessage: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageText: { fontSize: 15, lineHeight: 22 },
  myMessageText: { color: colors.white },
  theirMessageText: { color: colors.text },
  timeText: { fontSize: 11, color: colors.textSecondary, marginTop: 3 },
  myTime: { marginRight: 4 },
  theirTime: { marginLeft: 4 },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyText: { color: colors.textSecondary, marginTop: 12 },
  inputContainer: {
    flexDirection: 'row', padding: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.border,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1, backgroundColor: colors.background,
    color: colors.text,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 24, marginRight: 10,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: colors.primary,
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: colors.textSecondary },
});

export default ChatRoomScreen;
