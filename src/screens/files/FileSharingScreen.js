import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, Linking } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { collection, addDoc, query, onSnapshot, serverTimestamp, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';

const FileSharingScreen = ({ route }) => {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, `groups/${groupId}/files`), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setFiles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return unsubscribe;
  }, [groupId]);

  const uploadFile = async (file) => {
    const response = await fetch(file.uri);
    const blob = await response.blob();
    const storagePath = `groupFiles/${groupId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, storagePath);

    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, blob, {
        contentType: file.mimeType || 'application/octet-stream',
      });

      uploadTask.on(
        'state_changed',
        null,
        (error) => reject(error),
        async () => {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ downloadUrl, storagePath });
        }
      );
    });
  };

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (result.type === 'cancel') return;
      setUploading(true);

      const file = result;
      const { downloadUrl, storagePath } = await uploadFile(file);

      await addDoc(collection(db, `groups/${groupId}/files`), {
        fileName: file.name,
        fileUrl: downloadUrl,
        storagePath,
        fileType: file.mimeType || 'application/octet-stream',
        fileSize: file.size || 0,
        uploaderId: user.uid,
        uploaderName: user.displayName || 'Unknown',
        createdAt: serverTimestamp(),
      });

      setUploading(false);
      Alert.alert('Thành công', 'Tập tin đã được tải lên Firebase Storage');
    } catch (error) {
      console.error('Upload error:', error);
      setUploading(false);
      Alert.alert('Lỗi', 'Không thể tải lên tập tin. Vui lòng thử lại.');
    }
  };

  const handleDelete = async (fileId, storagePath, uploaderId) => {
    if (user.uid !== uploaderId) {
      Alert.alert('Lỗi', 'Bạn chỉ có thể xóa tập tin do chính bạn tải lên');
      return;
    }

    try {
      await deleteDoc(doc(db, `groups/${groupId}/files`, fileId));
      // Nếu cần xoá luôn Storage, thêm logic xóa storage path
      // const storageRef = ref(storage, storagePath);
      // await deleteObject(storageRef);
      Alert.alert('Thành công', 'Đã xóa tập tin');
    } catch (error) {
      console.error('Delete file error:', error);
      Alert.alert('Lỗi', 'Không thể xóa tập tin');
    }
  };

  const openFile = (fileUrl, fileType) => {
    const isImage = fileType?.startsWith('image/');
    const url = isImage ? fileUrl : `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`;
    Linking.openURL(url);
  };

  const renderItem = ({ item }) => (
    <View style={styles.fileCard}>
      <Ionicons name={item.fileType?.startsWith('image/') ? 'image-outline' : 'document-text-outline'} size={28} color={colors.primary} />
      <View style={styles.fileMeta}>
        <Text style={styles.fileName}>{item.fileName}</Text>
        <Text style={styles.fileInfo}>{item.uploaderName}</Text>
      </View>
      <TouchableOpacity style={styles.viewButton} onPress={() => openFile(item.fileUrl, item.fileType)}>
        <Ionicons name="eye-outline" size={22} color={colors.accent} />
      </TouchableOpacity>
      {item.uploaderId === user.uid && (
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id, item.storagePath, item.uploaderId)}>
          <Ionicons name="trash-outline" size={22} color={colors.error} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={files}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />

      <TouchableOpacity style={styles.uploadButton} onPress={handleUpload} disabled={uploading}>
        <Ionicons name="cloud-upload-outline" size={22} color={colors.white} />
        <Text style={styles.uploadText}>{uploading ? 'Đang tải lên...' : 'Tải lên tài liệu'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16 },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fileMeta: { flex: 1, marginLeft: 12 },
  fileName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  fileInfo: { color: colors.textSecondary, marginTop: 4 },
  viewButton: { padding: 8, marginRight: 8 },
  deleteButton: { padding: 8 },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    margin: 16,
    padding: 16,
    borderRadius: 14,
  },
  uploadText: { color: colors.white, marginLeft: 10, fontSize: 16, fontWeight: '600' },
});

export default FileSharingScreen;