/**
 * FileSharingScreen.js
 * Màn hình chia sẻ tài liệu trong nhóm học.
 *
 * Tính năng:
 * - Upload tài liệu (PDF, Word, ảnh...) lên Cloudinary (miễn phí, không giới hạn như Firebase Storage)
 * - Lưu metadata (tên file, URL, người upload...) vào Firestore subcollection groups/{groupId}/files
 * - Xem tài liệu trực tiếp bằng expo-web-browser (in-app browser)
 * - Tải tài liệu về máy (Download) sử dụng expo-file-system và expo-sharing
 * - Xóa tài liệu (chỉ người upload mới có quyền xóa)
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';
import {
  collection,
  addDoc,
  query,
  onSnapshot,
  serverTimestamp,
  orderBy,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import * as DocumentPicker from 'expo-document-picker';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';

// ── Cấu hình Cloudinary ────────────────────────────────────────────
// Sử dụng Cloudinary thay Firebase Storage vì Cloudinary có free tier 25GB
// và không yêu cầu plan trả phí như Firebase Storage (Blaze plan)
const CLOUDINARY_PRESET = 'studybuddy_preset';  // Upload preset được cấu hình trong Cloudinary dashboard
const CLOUDINARY_NAME   = 'dpa2f90cz';          // Cloud name của tài khoản Cloudinary

/**
 * Định dạng dung lượng file từ bytes sang chuỗi dễ đọc.
 */
const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Lấy icon phù hợp theo loại MIME của file.
 */
const getFileIcon = (mimeType) => {
  if (!mimeType) return 'document-outline';
  if (mimeType.includes('image')) return 'image-outline';
  if (mimeType.includes('pdf')) return 'document-text-outline';
  if (mimeType.includes('word') || mimeType.includes('msword')) return 'document-outline';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'grid-outline';
  return 'attach-outline';
};

const FileItem = ({ item, user, onDelete }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleViewFile = async () => {
    try {
      await WebBrowser.openBrowserAsync(item.fileUrl, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      });
    } catch (error) {
      Linking.openURL(item.fileUrl).catch(() =>
        Alert.alert('Lỗi', 'Không thể mở file.')
      );
    }
  };

  const handleDownloadFile = async () => {
    try {
      setIsDownloading(true);
      
      const sanitizedFileName = item.fileName.replace(/\s+/g, '_');
      const fileUri = `${FileSystem.cacheDirectory}${sanitizedFileName}`;
      
      const downloadResult = await FileSystem.downloadAsync(item.fileUrl, fileUri, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Mobile; rv:94.0) Gecko/94.0 Firefox/94.0',
        },
      });
      
      if (downloadResult.status === 200) {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(downloadResult.uri, {
            mimeType: item.fileType,
            dialogTitle: `Tải file: ${item.fileName}`,
            UTI: item.fileType,
          });
        } else {
          Linking.openURL(item.fileUrl);
        }
      } else {
        throw new Error(`Server Cloudinary từ chối (Status: ${downloadResult.status}). File có thể đang ở chế độ riêng tư hoặc URL hết hạn.`);
      }
    } catch (error) {
      console.error('Download Error:', error, 'URL:', item.fileUrl);
      Alert.alert(
        'Lỗi tải về', 
        `Không thể tải file về máy. Chi tiết: ${error.message || 'Lỗi mạng hoặc file không tồn tại.'}`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={styles.fileCard}>
      <View style={styles.fileIconContainer}>
        <Ionicons name={getFileIcon(item.fileType)} size={28} color={colors.primary} />
      </View>

      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{item.fileName}</Text>
        <Text style={styles.fileMeta}>
          {item.uploaderName}
          {item.fileSize ? ` • ${formatFileSize(item.fileSize)}` : ''}
        </Text>
        <Text style={styles.fileDate}>
          {item.createdAt ? new Date(item.createdAt.toDate()).toLocaleDateString('vi-VN') : 'Vừa xong'}
        </Text>
      </View>

      {/* Nút xem file */}
      <TouchableOpacity style={styles.actionBtn} onPress={handleViewFile}>
        <Ionicons name="eye-outline" size={22} color={colors.primary} />
        <Text style={[styles.actionText, { color: colors.primary }]}>Xem</Text>
      </TouchableOpacity>

      {/* Nút tải về */}
      <TouchableOpacity style={styles.actionBtn} onPress={handleDownloadFile} disabled={isDownloading}>
        {isDownloading ? (
          <ActivityIndicator size="small" color={colors.accent} />
        ) : (
          <>
            <Ionicons name="download-outline" size={22} color={colors.accent} />
            <Text style={[styles.actionText, { color: colors.accent }]}>Tải về</Text>
          </>
        )}
      </TouchableOpacity>

      {user.uid === item.uploaderId && (
        <TouchableOpacity style={styles.actionBtn} onPress={() => onDelete(item.id, item.uploaderId)}>
          <Ionicons name="trash-outline" size={22} color={colors.error} />
          <Text style={[styles.actionText, { color: colors.error }]}>Xóa</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const FileSharingScreen = ({ route }) => {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  /**
   * Lắng nghe danh sách file trong nhóm theo real-time từ Firestore.
   * Subcollection: groups/{groupId}/files, sắp xếp theo thời gian upload mới nhất.
   */
  useEffect(() => {
    const q = query(
      collection(db, `groups/${groupId}/files`),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const filesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setFiles(filesData);
    });

    // Hủy listener khi component bị unmount để tránh memory leak
    return unsubscribe;
  }, [groupId]);

  /**
   * Xử lý xóa tài liệu.
   * Chỉ người upload (uploaderId) mới có quyền xóa file của mình.
   * @param {string} fileId - ID document trong Firestore
   * @param {string} uploaderId - UID người đã upload file
   */
  const handleDelete = async (fileId, uploaderId) => {
    if (user.uid !== uploaderId) {
      Alert.alert('Thông báo', 'Bạn chỉ có thể xóa tài liệu do chính mình tải lên');
      return;
    }

    Alert.alert(
      'Xác nhận xóa',
      'Bạn có chắc chắn muốn xóa tài liệu này không?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              // Xóa document metadata khỏi Firestore
              // (File trên Cloudinary vẫn còn nhưng không còn hiển thị trong app)
              await deleteDoc(doc(db, `groups/${groupId}/files`, fileId));
              Alert.alert('Thành công', 'Đã xóa tài liệu');
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể xóa tài liệu');
            }
          },
        },
      ]
    );
  };

  /**
   * Xử lý upload tài liệu lên Cloudinary.
   * Quy trình:
   * 1. Mở Document Picker để người dùng chọn file
   * 2. Xác định loại upload (image hoặc raw) dựa trên MIME type
   * 3. Gửi file lên Cloudinary API bằng FormData
   * 4. Lưu URL và metadata vào Firestore
   */
  const handleUpload = async () => {
    try {
      // Mở Document Picker — cho phép chọn mọi loại file
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      setUploading(true);
      const file = result.assets[0];

      // Cloudinary có 2 endpoint khác nhau: 'image' cho ảnh, 'raw' cho tài liệu
      const isImage = file.mimeType?.includes('image');
      const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_NAME}/${isImage ? 'image' : 'raw'}/upload`;

      // Chuẩn bị FormData để gửi file theo chuẩn multipart/form-data
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.mimeType || 'application/octet-stream',
        name: file.name,
      });
      formData.append('upload_preset', CLOUDINARY_PRESET);

      // Gửi request upload lên Cloudinary
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' },
      });

      const data = await response.json();

      if (data.secure_url) {
        // Upload thành công — lưu metadata vào Firestore để hiển thị trong danh sách
        await addDoc(collection(db, `groups/${groupId}/files`), {
          fileName:     file.name,
          fileUrl:      data.secure_url,                                          // URL HTTPS của file trên Cloudinary
          fileType:     file.mimeType || (isImage ? 'image/jpeg' : 'application/octet-stream'),
          fileSize:     file.size,
          uploaderId:   user.uid,
          uploaderName: user.displayName,
          createdAt:    serverTimestamp(),
        });

        setUploading(false);
        Alert.alert('Thành công', 'Đã tải lên tài liệu thành công!');
      } else {
        // Cloudinary trả về lỗi — ném exception để catch xử lý
        const errorMsg = data.error?.message || 'Upload failed';
        throw new Error(errorMsg);
      }
    } catch (error) {
      setUploading(false);
      Alert.alert('Lỗi', 'Không thể tải lên tài liệu. Hãy kiểm tra kết nối mạng.');
    }
  };

  // Loại bỏ renderFileItem cũ vì đã chuyển sang Component FileItem
  const renderFileItem = ({ item }) => (
    <FileItem 
      item={item} 
      user={user} 
      onDelete={handleDelete} 
    />
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={files}
        renderItem={renderFileItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={64} color={colors.border} />
            <Text style={styles.emptyTitle}>Chưa có tài liệu nào</Text>
            <Text style={styles.emptyText}>
              Nhấn nút bên dưới để chia sẻ tài liệu với nhóm
            </Text>
          </View>
        }
      />

      {/* Nút upload tài liệu */}
      <TouchableOpacity
        style={[styles.uploadButton, uploading && styles.uploadButtonDisabled]}
        onPress={handleUpload}
        disabled={uploading}
      >
        {uploading ? (
          <>
            <ActivityIndicator color={colors.white} size="small" />
            <Text style={styles.uploadButtonText}>Đang tải lên...</Text>
          </>
        ) : (
          <>
            <Ionicons name="cloud-upload-outline" size={24} color={colors.white} />
            <Text style={styles.uploadButtonText}>Tải lên tài liệu</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fileIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileInfo: {
    flex: 1,
    marginRight: 8,
  },
  fileName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  fileMeta: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  fileDate: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  uploadButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    margin: 16,
    padding: 16,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  uploadButtonDisabled: {
    backgroundColor: colors.textSecondary,
  },
  uploadButtonText: {
    color: colors.white,
    fontWeight: 'bold',
    marginLeft: 10,
    fontSize: 16,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: 'bold',
  },
});

export default FileSharingScreen;
