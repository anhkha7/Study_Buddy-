import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
 apiKey: "AIzaSyAp8oKTN9DrPpgo0BW5Uq2kiSiypMWjUNY",
  authDomain: "studybuddy-7d632.firebaseapp.com",
  projectId: "studybuddy-7d632",
  storageBucket: "studybuddy-7d632.firebasestorage.app",
  messagingSenderId: "1096771462616",
  appId: "1:1096771462616:web:37e2905949d480d161fead"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;