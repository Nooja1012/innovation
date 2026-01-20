import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Koden forbinder appen til Firebase og gør bruger-login og databasen klar til brug i resten af projektet.
const firebaseConfig = {
  apiKey: "AIzaSyBzprzwzriufPA1yPktxw_yAwi4ITrjU_E",
  authDomain: "knowbeforeyougo-801cd.firebaseapp.com",
  projectId: "knowbeforeyougo-801cd",
  storageBucket: "knowbeforeyougo-801cd.firebasestorage.app",
  messagingSenderId: "344125033634",
  appId: "1:344125033634:web:d3fab368e7e235f3021bfb",
  measurementId: "G-592EMWP4XY"
};

// auth → bruges til login, signup, logout, brugerstatus
// db → bruges til at læse/skrive data i Firestore
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

