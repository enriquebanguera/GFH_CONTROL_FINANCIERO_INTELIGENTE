// services/firebase.js
//Archivo de configuración e inicialización de Firebase. 
// Se espera que exporte auth y db para que RegisterScreen los use.

import { initializeApp } from "firebase/app";
import { initializeAuth,getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyAOVy0WuUInFi938w_Z_YVB4XAJU4zM2Q4",
  authDomain: "gfh-app-f6ba6.firebaseapp.com",
  projectId: "gfh-app-f6ba6",
  storageBucket: "gfh-app-f6ba6.firebasestorage.app",
  messagingSenderId: "547202820252",
  appId: "1:547202820252:web:09bea21dcecd92e3d82559"
};

const app = initializeApp(firebaseConfig);

// ✅ Auth con persistencia (CORRECTO)
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// ✅ Firestore y Storage
const db = getFirestore(app);
const storage = getStorage(app);

// ✅ Exportaciones ÚNICAS
export { auth, db, storage };