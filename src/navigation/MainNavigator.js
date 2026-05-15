import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import GroupDetailScreen from '../screens/dashboard/GroupDetailScreen';
import CreateGroupScreen from '../screens/dashboard/CreateGroupScreen';
import MeetingScreen from '../screens/dashboard/MeetingScreen';
import ChatListScreen from '../screens/chat/ChatListScreen';
import ChatRoomScreen from '../screens/chat/ChatRoomScreen';
import FileSharingScreen from '../screens/files/FileSharingScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const DashboardStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text }}>
      <Stack.Screen name="DashboardMain" component={DashboardScreen} options={{ title: 'Khám phá' }} />
      <Stack.Screen name="GroupDetail" component={GroupDetailScreen} options={{ title: 'Chi tiết nhóm' }} />
      <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: 'Tạo nhóm mới' }} />
      <Stack.Screen name="Meeting" component={MeetingScreen} options={{ title: 'Lịch họp nhóm' }} />
      <Stack.Screen name="FileSharing" component={FileSharingScreen} options={{ title: 'Tài liệu' }} />
    </Stack.Navigator>
  );
};

const ChatStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text }}>
      <Stack.Screen name="ChatList" component={ChatListScreen} options={{ title: 'Trò chuyện' }} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} options={{ title: 'Phòng chat' }} />
    </Stack.Navigator>
  );
};

const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'DashboardTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'ChatTab') iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 60, paddingBottom: 10 },
        headerShown: false,
      })}
    >
      <Tab.Screen name="DashboardTab" component={DashboardStack} options={{ tabBarLabel: 'Trang chủ' }} />
      <Tab.Screen name="ChatTab" component={ChatStack} options={{ tabBarLabel: 'Chat' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: 'Cá nhân', headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text }} />
    </Tab.Navigator>
  );
};

export default MainNavigator;
