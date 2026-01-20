// c:\Users\nooja\inno\innovation\øvelse 1\my-app\screens\MyReviews.js
import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllMyReviews, deleteReview, removeAllFavoritesByReviewId } from '../storage/database';
import { globalStyles } from '../globalstyle';

export default function MyReviews() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      loadReviews();
    }, [])
  );
// Load reviews from database and handle errors appropriately
  const loadReviews = async () => {
    try {
      setLoading(true);
      const data = await getAllMyReviews();
      setItems(data);
    } catch (error) {
      console.error('Error loading reviews:', error);
      Alert.alert('Fejl', 'Kunne ikke hente reviews');
    } finally {
      setLoading(false);
    }
  };
  // Handle deletion of a review with confirmation alert
  const handleDelete = (item) => {
    Alert.alert('Slet review', 'Er du sikker?', [
      { text: 'Annuller', onPress: () => {} },
      {
        text: 'Slet',
            onPress: async () => {
          try {
            await deleteReview(item.countryId, item.id);
            // Fjern alle favoritter tilknyttet dette review
            await removeAllFavoritesByReviewId(item.id);
            loadReviews();
          } catch (error) {
            Alert.alert('Fejl', error.message || 'Kunne ikke slette review');
          }
        },
      },
    ]);
  };
// Render the list of reviews or loading/empty states
  return (
    <View style={globalStyles.container}>
      <Text style={globalStyles.titleLarge}>Mine reviews</Text>
      {loading ? (
        <Text style={styles.emptyText}>Indlæser...</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(r) => String(r.id)}
          ListEmptyComponent={<Text style={styles.emptyText}>Du har ikke skrevet nogen reviews endnu.</Text>}
          renderItem={({ item }) => (
            <View style={globalStyles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listTitle}>{item.title} · {item.countryId}</Text>
                <Text style={{ marginTop: 6 }}>{item.text}</Text>
                <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center' }}>
                  <Text style={styles.rating}>🎓 {item.uniRating}/5</Text>
                  <Text style={[styles.rating, { marginLeft: 12 }]}>🌍 {item.countryRating}/5</Text>
                  <Text style={[globalStyles.listMeta, { marginLeft: 12 }]}>
                    {item.createdAt ? new Date(Number(item.createdAt)).toLocaleString('da-DK') : ''}
                  </Text>
                </View>
              </View>
              <Pressable style={globalStyles.btnDanger} onPress={() => handleDelete(item)}>
                <Text style={globalStyles.btnText}>Slet</Text>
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