
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCqjMQBTQX-oCQRZ2uaue0MmvvPx8Tm6VQ",
  authDomain: "jlohv-church-database.firebaseapp.com",
  projectId: "jlohv-church-database",
  storageBucket: "jlohv-church-database.firebasestorage.app",
  messagingSenderId: "169153598153",
  appId: "1:169153598153:web:ac4e4e631508effd4f7318",
  measurementId: "G-83WK6WPMCR"
};
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
