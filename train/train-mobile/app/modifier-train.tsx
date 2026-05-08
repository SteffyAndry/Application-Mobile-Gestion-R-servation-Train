import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import API_URL from '../constants/api';

interface Train {
  id: number;
  nom: string;
  depart: string;
  destination: string;
  heure_depart: string;
  heure_arrivee: string;
  places_disponibles: number;
}

export default function ModifierTrain() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [nom, setNom] = useState('');
  const [depart, setDepart] = useState('');
  const [destination, setDestination] = useState('');
  const [departDate, setDepartDate] = useState('');
  const [departHeure, setDepartHeure] = useState('');
  const [arriveeDate, setArriveeDate] = useState('');
  const [arriveeHeure, setArriveeHeure] = useState('');
  const [places, setPlaces] = useState('');

  const splitDateTime = (iso: string) => {
    const dt = iso.substring(0, 16);
    const [date, heure] = dt.split('T');
    return { date, heure };
  };

  const buildISO = (date: string, heure: string) => {
    const h = heure.includes(':') ? heure : `${heure}:00`;
    const heureComplete = h.split(':').length === 2 ? `${h}:00` : h;
    return `${date}T${heureComplete}`;
  };

  useEffect(() => {
    fetch(`${API_URL}/api/trains/${id}/`)
      .then(res => res.json())
      .then((data: Train) => {
        setNom(data.nom);
        setDepart(data.depart);
        setDestination(data.destination);
        setPlaces(data.places_disponibles.toString());
        const dep = splitDateTime(data.heure_depart);
        const arr = splitDateTime(data.heure_arrivee);
        setDepartDate(dep.date);
        setDepartHeure(dep.heure);
        setArriveeDate(arr.date);
        setArriveeHeure(arr.heure);
      })
      .catch(err => {
        console.error(err);
        setMessage({ text: "Impossible de charger le train.", type: 'error' });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleModifier = async () => {
    setMessage(null);

    if (!nom.trim() || !depart.trim() || !destination.trim() ||
        !departDate || !departHeure || !arriveeDate || !arriveeHeure || !places.trim()) {
      setMessage({ text: "❌ Tous les champs sont obligatoires.", type: 'error' });
      return;
    }

    const placesInt = parseInt(places);
    if (isNaN(placesInt) || placesInt < 0) {
      setMessage({ text: "❌ Nombre de places invalide.", type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nom: nom.trim(),
        depart: depart.trim(),
        destination: destination.trim(),
        heure_depart: buildISO(departDate, departHeure),
        heure_arrivee: buildISO(arriveeDate, arriveeHeure),
        places_disponibles: placesInt,
      };

      console.log("📤 Modification train:", JSON.stringify(payload));

      const response = await fetch(`${API_URL}/api/trains/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setMessage({ text: "✅ Train modifié avec succès !", type: 'success' });
        setTimeout(() => router.back(), 1500);
      } else {
        const errorData = await response.json();
        const errors = Object.entries(errorData)
          .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(', ') : m}`)
          .join('\n');
        setMessage({ text: `❌ ${errors}`, type: 'error' });
      }
    } catch (error) {
      console.error(error);
      setMessage({ text: "❌ Erreur réseau. Impossible de modifier.", type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10, color: '#555' }}>Chargement du train...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>✏️ Modifier le train</Text>

      {message && (
        <View style={[styles.msgBox, message.type === 'success' ? styles.msgSuccess : styles.msgError]}>
          <Text style={styles.msgText}>{message.text}</Text>
        </View>
      )}

      <View style={styles.form}>
        <Text style={styles.label}>🚆 Nom du train</Text>
        <TextInput style={styles.input} value={nom} onChangeText={setNom} placeholder="ex: TGV" />

        <Text style={styles.label}>📍 Ville de départ</Text>
        <TextInput style={styles.input} value={depart} onChangeText={setDepart} placeholder="ex: Antananarivo" />

        <Text style={styles.label}>📍 Destination</Text>
        <TextInput style={styles.input} value={destination} onChangeText={setDestination} placeholder="ex: Mahajanga" />

        <Text style={styles.label}>💺 Nombre de places</Text>
        <TextInput
          style={styles.input}
          value={places}
          onChangeText={setPlaces}
          keyboardType="numeric"
          placeholder="ex: 100"
        />

        <View style={styles.dateSection}>
          <Text style={styles.dateSectionTitle}>🕐 Heure de départ</Text>
          <View style={styles.dateRow}>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Date</Text>
              <TextInput
                style={styles.input}
                value={departDate}
                onChangeText={setDepartDate}
                placeholder="2026-04-18"
                maxLength={10}
              />
              <Text style={styles.hint}>AAAA-MM-JJ</Text>
            </View>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Heure</Text>
              <TextInput
                style={styles.input}
                value={departHeure}
                onChangeText={setDepartHeure}
                placeholder="09:00"
                maxLength={5}
              />
              <Text style={styles.hint}>HH:MM</Text>
            </View>
          </View>
        </View>

        <View style={styles.dateSection}>
          <Text style={styles.dateSectionTitle}>🕐 Heure d'arrivée</Text>
          <View style={styles.dateRow}>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Date</Text>
              <TextInput
                style={styles.input}
                value={arriveeDate}
                onChangeText={setArriveeDate}
                placeholder="2026-04-19"
                maxLength={10}
              />
              <Text style={styles.hint}>AAAA-MM-JJ</Text>
            </View>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Heure</Text>
              <TextInput
                style={styles.input}
                value={arriveeHeure}
                onChangeText={setArriveeHeure}
                placeholder="09:00"
                maxLength={5}
              />
              <Text style={styles.hint}>HH:MM</Text>
            </View>
          </View>
        </View>

        {saving ? (
          <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
        ) : (
          <TouchableOpacity style={styles.saveBtn} onPress={handleModifier}>
            <Text style={styles.saveBtnText}>💾 Enregistrer les modifications</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelBtnText}>Annuler</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: '#1a1a2e' },

  msgBox: { padding: 14, borderRadius: 10, marginBottom: 16 },
  msgSuccess: { backgroundColor: '#e6f9f0', borderWidth: 1, borderColor: '#a3e4c1' },
  msgError: { backgroundColor: '#fff0f0', borderWidth: 1, borderColor: '#ffaaaa' },
  msgText: { fontSize: 14, color: '#333', lineHeight: 20 },

  form: { backgroundColor: '#fff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#eee' },
  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 6, marginTop: 8 },

  dateSection: { marginTop: 8, marginBottom: 4 },
  dateSectionTitle: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 8 },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateHalf: { flex: 1 },
  dateLabel: { fontSize: 12, color: '#888', marginBottom: 4 },
  hint: { fontSize: 11, color: '#aaa', marginTop: -4, marginBottom: 8 },

  input: {
    height: 48, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 14, marginBottom: 4, fontSize: 15, backgroundColor: '#fafafa',
  },

  saveBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancelBtn: { backgroundColor: '#f0f0f0', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  cancelBtnText: { color: '#555', fontWeight: '600', fontSize: 15 },
});