// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD1Tw2HCKbB81A53KJyVTeDAkY6Fp4rEAE",
  authDomain: "finance-tracker-d6537.firebaseapp.com",
  projectId: "finance-tracker-d6537",
  storageBucket: "finance-tracker-d6537.firebasestorage.app",
  messagingSenderId: "258320383087",
  appId: "1:258320383087:web:b86857e3eee54a0382219a",
  measurementId: "G-8W8RB5L1H0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);
export const auth = getAuth(app);