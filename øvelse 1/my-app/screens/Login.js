import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { globalStyles } from '../globalstyle';
import { migrateFavoritesToDevice, migrateFavoritesFallbackToOwner } from '../storage/database';

// Login-skærm: Log ind, opret konto eller fortsæt som gæst
export default function Login({ navigation }) {
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleAuth = async () => {
    if (!email || !pwd) {
      return Alert.alert('Manglende info', 'Skriv email og kodeord.');
    }
    // log ind eller opret bruger
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, pwd);
        Alert.alert('Succes', 'Bruger oprettet!');
      } else {
        await signInWithEmailAndPassword(auth, email, pwd);
      }
      // migrate any local favorites to this signed-in user
      try { await migrateFavoritesToDevice(); } catch (e) { console.warn(e); }
      try { await migrateFavoritesFallbackToOwner(); } catch (e) { console.warn(e); }
        // migrate reviews created as guest/device to this owner as well
        try { await migrateReviewsToDevice(); } catch (e) { console.warn(e); }
        try { await migrateReviewsFallbackToOwner(); } catch (e) { console.warn(e); }
      // go to main app
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Fejl', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    // continue as guest into main app
    navigation.replace('Main');
  };

  // if user already logged in, skip login screen
  React.useEffect(() => {
    const unsub = auth.onAuthStateChanged(user => {
      if (user) navigation.replace('Main');
    });
    return unsub;
  }, []);

  // render login/signup form with guest option 
  return (
    <View style={globalStyles.containerCentered}>
      <Text style={globalStyles.title}>{isSignUp ? 'Opret konto' : 'Log ind'}</Text>

      <TextInput
        style={globalStyles.input}
        placeholder="Email"
        placeholderTextColor="#999"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        editable={!loading}
      />
      <TextInput
        style={globalStyles.input}
        placeholder="Kodeord"
        placeholderTextColor="#999"
        secureTextEntry
        value={pwd}
        onChangeText={setPwd}
        editable={!loading}
      />

      {loading ? <ActivityIndicator size="large" /> : (
        <>
          <Pressable style={globalStyles.btn} onPress={handleAuth}>
            <Text style={globalStyles.btnText}>
              {isSignUp ? 'Opret konto' : 'Log ind'}
            </Text>
          </Pressable>

          <Pressable onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={{ textAlign: 'center', color: '#666' }}>
              {isSignUp ? 'Har du en konto? Log ind' : 'Opret ny konto'}
            </Text>
          </Pressable>
        </>
      )}

      <Pressable 
        style={[globalStyles.btn, globalStyles.btnSecondary]} 
        onPress={handleGuest}
        disabled={loading}
      >
        <Text style={[globalStyles.btnText, globalStyles.btnTextSecondary]}>
          Fortsæt som gæst
        </Text>
      </Pressable>
    </View>
  );
}