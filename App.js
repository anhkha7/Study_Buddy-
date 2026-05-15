import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthProvider, useAuth } from './src/context/AuthContext';

// Import các màn hình bạn đã tạo
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import ChatRoomScreen from './src/screens/chat/ChatRoomScreen';
import FileSharingScreen from './src/screens/files/FileSharingScreen';

const Stack = createStackNavigator();

// Component điều hướng chính (Kiểm tra trạng thái đăng nhập)
const AppNavigator = () => {
  const { user } = useAuth(); // Lấy thông tin user từ Firebase Auth

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {/* Nếu chưa đăng nhập -> Hiện màn hình Login/Register */}
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : (
          /* Nếu đã đăng nhập -> Hiện các tính năng chính */
          <>
            {/* Lưu ý: Theo task list, bạn sẽ cần một màn hình Dashboard ở đây để chọn Group. 
                Tạm thời mình để ChatRoom hiện ra đầu tiên để bạn test code nhé. */}
            <Stack.Screen 
              name="ChatRoom" 
              component={ChatRoomScreen} 
              initialParams={{ groupId: 'demo-group-1', groupName: 'Nhóm Lập trình' }} // Truyền param mẫu để không bị lỗi
            />
            <Stack.Screen name="FileSharing" component={FileSharingScreen} options={{ title: 'Tài liệu nhóm' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// Bọc toàn bộ App bằng AuthProvider để quản lý state đăng nhập
export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}