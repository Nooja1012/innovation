import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getFavorites, removeFavorite } from '../storage/database';
import { globalStyles } from '../globalstyle';

// Favoritter-skærm: Vis og fjern favoritter
export default function Favorites() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      loadFavorites();
    }, [])
  );
// Load favorites from database and handle errors appropriately
  const loadFavorites = async () => {
    try {
      setLoading(true);
      const data = await getFavorites();
      setItems(data);
    } catch (error) {
      console.error('Error loading favorites:', error);
      Alert.alert('Fejl', 'Kunne ikke hente favoritter');
    } finally {
      setLoading(false);
    }
  };
// Handle removal of a favorite with confirmation alert 
  const handleRemove = (id) => {
    Alert.alert('Fjern fra favoritter', 'Er du sikker?', [
      { text: 'Annuller', onPress: () => {} },
      {
        text: 'Fjern',
        onPress: async () => {
          try {
            await removeFavorite(id);
            loadFavorites();
          } catch (error) {
            Alert.alert('Fejl', 'Kunne ikke fjerne fra favoritter');
          }
        },
      },
    ]);
  };

  // Render the list of favorites or loading/empty states
  return (
    <View style={globalStyles.container}>
      <Text style={globalStyles.titleLarge}>Favoritter</Text>
      {loading ? (
        <Text style={styles.emptyText}>Indlæser...</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id || item.reviewId)}
          ListEmptyComponent={<Text style={styles.emptyText}>Ingen favoritter endnu.</Text>}
          renderItem={({ item }) => (
            <View style={globalStyles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listTitle}>{item.title} · {item.countryId}</Text>
                <Text style={[globalStyles.listMeta, { marginTop: 6 }]}>Af {item.userName}</Text>
                <Text style={{ marginTop: 8 }}>{item.text}</Text>
                <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center' }}>
                  <Text style={styles.rating}>🎓 {item.uniRating}/5</Text>
                  <Text style={[styles.rating, { marginLeft: 12 }]}>🌍 {item.countryRating}/5</Text>
                </View>
              </View>
              <Pressable style={globalStyles.btnDanger} onPress={() => handleRemove(item.id || item.reviewId)}>
                <Text style={globalStyles.btnText}>Fjern</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rating: {
    color: '#FF9529',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    opacity: 0.6,
  },
});