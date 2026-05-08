import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, Alert, StyleSheet,
  TouchableOpacity, ActivityIndicator, ScrollView, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import API_URL from '../constants/api';

interface Train {
  id: number;
  nom: string;
  depart: string;
  destination: string;
  places_disponibles: number;
}

export default function Reserver() {
  const router = useRouter();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [places, setPlaces] = useState('');
  const [trainId, setTrainId] = useState('');
  const [loading, setLoading] = useState(false);
  const [trains, setTrains] = useState<Train[]>([]);
  const [errorDetail, setErrorDetail] = useState('');

  // Charger la liste des trains pour aider l'utilisateur à choisir l'ID
  useEffect(() => {
    fetch(`${API_URL}/api/trains/`)
      .then(res => res.json())
      .then(data => setTrains(data))
      .catch(() => {});
  }, []);

  const handleReservation = async () => {
    setErrorDetail('');

    if (!nom.trim() || !email.trim() || !places.trim() || !trainId.trim()) {
      Alert.alert("Erreur", "Tous les champs sont obligatoires.");
      return;
    }

    const trainIdInt = parseInt(trainId);
    const placesInt = parseInt(places);

    if (isNaN(trainIdInt) || isNaN(placesInt) || placesInt <= 0) {
      Alert.alert("Erreur", "L'ID du train et le nombre de places doivent être des nombres valides.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        nom_client: nom.trim(),
        email: email.trim(),
        train: trainIdInt,
        nombre_places: placesInt,
      };

      console.log("📤 Envoi payload:", JSON.stringify(payload));
      console.log("📡 URL:", `${API_URL}/api/reservations/`);

      const response = await fetch(`${API_URL}/api/reservations/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("📥 Réponse Django:", JSON.stringify(data));

      if (response.ok) {
        Alert.alert(
          "✅ Succès",
          `Réservation confirmée !\nID : ${data.id}\nClient : ${data.nom_client}`,
          [{ text: "OK", onPress: () => router.push('/') }]
        );
        setNom(''); setEmail(''); setPlaces(''); setTrainId('');
      } else {
        // Afficher l'erreur détaillée de Django
        const errors = Object.entries(data)
          .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
          .join('\n');
        setErrorDetail(errors);
        Alert.alert("❌ Erreur serveur", errors);
      }
    } catch (error) {
      console.error("Erreur réseau:", error);
      Alert.alert("Erreur", `Impossible de contacter le serveur.\nURL utilisée : ${API_URL}\n\nVérifiez que Django tourne avec :\npython manage.py runserver 0.0.0.0:8000`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Réserver un train 🎫</Text>

      {/* Liste rapide des trains disponibles */}
      {trains.length > 0 && (
        <View style={styles.trainHint}>
          <Text style={styles.hintTitle}>Trains disponibles :</Text>
          {trains.map(t => (
            <TouchableOpacity key={t.id} onPress={() => setTrainId(t.id.toString())}
              style={[styles.trainRow, trainId === t.id.toString() && styles.trainRowSelected]}>
              <Text style={styles.trainRowText}>
                #{t.id} — {t.nom} ({t.depart} → {t.destination}) — {t.places_disponibles} places
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Nom complet"
        value={nom}
        onChangeText={setNom}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={[styles.input, trainId ? styles.inputFilled : null]}
        placeholder="ID du train (appuyez sur un train ci-dessus)"
        value={trainId}
        onChangeText={setTrainId}
        keyboardType="numeric"
      />
      <TextInput
        style={styles.input}
        placeholder="Nombre de places"
        value={places}
        onChangeText={setPlaces}
        keyboardType="numeric"
      />

      {errorDetail ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {errorDetail}</Text>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={handleReservation}>
          <Text style={styles.buttonText}>Confirmer la réservation</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.backButton} onPress={() => router.push('/')}>
        <Text style={styles.backText}>← Retour à la liste</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  trainHint: {
    backgroundColor: '#f0f4ff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  hintTitle: { fontWeight: '700', marginBottom: 8, color: '#333' },
  trainRow: {
    padding: 8,
    borderRadius: 6,
    marginBottom: 4,
    backgroundColor: '#e8eeff',
  },
  trainRowSelected: { backgroundColor: '#007AFF' },
  trainRowText: { fontSize: 13, color: '#333' },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  inputFilled: { borderColor: '#007AFF', borderWidth: 2 },
  errorBox: {
    backgroundColor: '#fff0f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ffcccc',
  },
  errorText: { color: '#cc0000', fontSize: 13 },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  backButton: { alignItems: 'center', marginTop: 20, marginBottom: 40 },
  backText: { color: '#007AFF', fontSize: 15 },
});