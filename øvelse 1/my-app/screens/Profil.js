import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';         // <- rettet sti
import { useFocusEffect } from '@react-navigation/native';
import { getMyReviewsCount, getFavoritesCount } from '../storage/database';
import { globalStyles } from '../globalstyle';

// Profil-skærm: Vis brugerinfo, mine reviews, favoritter og log ud
export default function Profile({ navigation }) {
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState({ reviews: 0, favorites: 0 });

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return unsub;
  }, []);
// Load counts of reviews and favorites when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      (async () => {
        try {
          const [rCount, fCount] = await Promise.all([getMyReviewsCount(), getFavoritesCount()]);
          if (mounted) setCounts({ reviews: rCount, favorites: fCount });
        } catch (e) {
          console.error('Could not load counts', e);
        }
      })();
      return () => { mounted = false; };
    }, [])
  );
// Handle user logout and navigate to Login screen 
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.replace('Login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };
// Render profile screen with user info and navigation options
  return (
    <View style={globalStyles.container}>
      <Text style={globalStyles.title}>Min profil</Text>
      
      {user ? (
        <>
          <Text style={globalStyles.subtitle}>{user.email}</Text>

          <Pressable style={[globalStyles.btn, styles.navButton]} onPress={() => navigation.navigate('MyReviews')}>
            <Text style={globalStyles.btnText}>📝 Mine reviews</Text>
            <Text style={[globalStyles.listMeta, { marginLeft: 8 }]}>{counts.reviews}</Text>
          </Pressable>

          <Pressable style={[globalStyles.btn, styles.navButton]} onPress={() => navigation.navigate('Favorites')}>
            <Text style={globalStyles.btnText}>⭐ Favoritter</Text>
            <Text style={[globalStyles.listMeta, { marginLeft: 8 }]}>{counts.favorites}</Text>
          </Pressable>

          {/* Dev debug button removed */}

          <Pressable style={[globalStyles.btnDanger, { marginTop: 12 }]} onPress={handleLogout}>
            <Text style={globalStyles.btnText}>Log ud</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={globalStyles.subtitle}>Gæst bruger</Text>
          <Pressable style={globalStyles.btn} onPress={() => navigation.navigate('Login')}>
            <Text style={globalStyles.btnText}>Log ind / Opret konto</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  navButton: {
    marginTop: 12,
  },
});