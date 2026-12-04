import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDb4-l1WO97bSewfC6NUXsGUKINZ_g1-bY",
  authDomain: "wardrobe-app-f0720.firebaseapp.com",
  projectId: "wardrobe-app-f0720",
  storageBucket: "wardrobe-app-f0720.firebasestorage.app",
  messagingSenderId: "716289937247",
  appId: "1:716289937247:web:da2f1b9983fe9e3c66f0ea",
  measurementId: "G-V37QME2PWY"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
