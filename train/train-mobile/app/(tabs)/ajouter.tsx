import { useState } from 'react';
import {
  Text, View, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator
} from 'react-native';
import API_URL from '../../constants/api';

export default function AjouterTrain() {
  const [nom, setNom] = useState('');
  const [depart, setDepart] = useState('');
  const [destination, setDestination] = useState('');
  const [places, setPlaces] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // ✅ Dates séparées en parties pour éviter les erreurs de format
  const [departDate, setDepartDate] = useState('');   // ex: 2026-04-18
  const [departHeure, setDepartHeure] = useState(''); // ex: 09:00
  const [arriveeDate, setArriveeDate] = useState('');
  const [arriveeHeure, setArriveeHeure] = useState('');

  // ✅ Construire le format ISO correct : 2026-04-18T09:00:00
  const buildISO = (date: string, heure: string) => {
    const h = heure.includes(':') ? heure : `${heure}:00`;
    const heureComplete = h.split(':').length === 2 ? `${h}:00` : h;
    return `${date}T${heureComplete}`;
  };

  const apercu = nom || depart || destination;

  const handleAjouter = async () => {
    setMessage(null);

    if (!nom.trim() || !depart.trim() || !destination.trim() ||
        !places.trim() || !departDate || !departHeure || !arriveeDate || !arriveeHeure) {
      setMessage({ text: "❌ Tous les champs sont obligatoires.", type: 'error' });
      return;
    }

    const placesInt = parseInt(places);
    if (isNaN(placesInt) || placesInt <= 0) {
      setMessage({ text: "❌ Le nombre de places doit être un entier positif.", type: 'error' });
      return;
    }

    const heure_depart = buildISO(departDate.trim(), departHeure.trim());
    const heure_arrivee = buildISO(arriveeDate.trim(), arriveeHeure.trim());

    setLoading(true);
    try {
      const payload = {
        nom: nom.trim(),
        depart: depart.trim(),
        destination: destination.trim(),
        heure_depart,
        heure_arrivee,
        places_disponibles: placesInt,
      };

      console.log("📤 Ajout train:", JSON.stringify(payload));

      const response = await fetch(`${API_URL}/api/trains/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("📥 Réponse:", JSON.stringify(data));

      if (response.ok) {
        setMessage({ text: `✅ Train "${data.nom}" ajouté ! (ID: ${data.id})`, type: 'success' });
        setNom(''); setDepart(''); setDestination(''); setPlaces('');
        setDepartDate(''); setDepartHeure(''); setArriveeDate(''); setArriveeHeure('');
      } else {
        const errors = Object.entries(data)
          .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(', ') : m}`)
          .join('\n');
        setMessage({ text: `❌ ${errors}`, type: 'error' });
      }
    } catch (e) {
      setMessage({ text: "❌ Erreur réseau. Vérifiez que Django tourne.", type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Ajouter un Train 🚆</Text>

      {message && (
        <View style={[styles.msgBox, message.type === 'success' ? styles.msgSuccess : styles.msgError]}>
          <Text style={styles.msgText}>{message.text}</Text>
          <TouchableOpacity onPress={() => setMessage(null)}>
            <Text style={styles.msgClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Aperçu live */}
      {apercu ? (
        <View style={styles.apercu}>
          <Text style={styles.apercuLabel}>APERÇU</Text>
          <Text style={styles.apercuNom}>{nom || '—'}</Text>
          <Text style={styles.apercuInfo}>💺 {places || '?'} places</Text>
          <Text style={styles.apercuInfo}>📍 {depart || '?'} → {destination || '?'}</Text>
          <Text style={styles.apercuInfo}>
            🕐 {departDate && departHeure ? `${departDate} ${departHeure}` : '?'} → {arriveeDate && arriveeHeure ? `${arriveeDate} ${arriveeHeure}` : '?'}
          </Text>
        </View>
      ) : null}

      <View style={styles.form}>

        <Text style={styles.label}>🚆 Nom du train</Text>
        <TextInput style={styles.input} placeholder="ex: TGV, Express Côte Est..." value={nom} onChangeText={setNom} />

        <Text style={styles.label}>📍 Ville de départ</Text>
        <TextInput style={styles.input} placeholder="ex: Antananarivo" value={depart} onChangeText={setDepart} />

        <Text style={styles.label}>📍 Destination</Text>
        <TextInput style={styles.input} placeholder="ex: Mahajanga" value={destination} onChangeText={setDestination} />

        <Text style={styles.label}>💺 Nombre de places</Text>
        <TextInput style={styles.input} placeholder="ex: 100" value={places} onChangeText={setPlaces} keyboardType="numeric" />

        {/* Départ */}
        <View style={styles.dateSection}>
          <Text style={styles.dateSectionTitle}>🕐 Heure de départ</Text>
          <View style={styles.dateRow}>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Date</Text>
              <TextInput
                style={styles.input}
                placeholder="2026-04-18"
                value={departDate}
                onChangeText={setDepartDate}
                maxLength={10}
              />
              <Text style={styles.hint}>AAAA-MM-JJ</Text>
            </View>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Heure</Text>
              <TextInput
                style={styles.input}
                placeholder="09:00"
                value={departHeure}
                onChangeText={setDepartHeure}
                maxLength={5}
                keyboardType="numeric"
              />
              <Text style={styles.hint}>HH:MM</Text>
            </View>
          </View>
        </View>

        {/* Arrivée */}
        <View style={styles.dateSection}>
          <Text style={styles.dateSectionTitle}>🕐 Heure d'arrivée</Text>
          <View style={styles.dateRow}>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Date</Text>
              <TextInput
                style={styles.input}
                placeholder="2026-04-19"
                value={arriveeDate}
                onChangeText={setArriveeDate}
                maxLength={10}
              />
              <Text style={styles.hint}>AAAA-MM-JJ</Text>
            </View>
            <View style={styles.dateHalf}>
              <Text style={styles.dateLabel}>Heure</Text>
              <TextInput
                style={styles.input}
                placeholder="09:00"
                value={arriveeHeure}
                onChangeText={setArriveeHeure}
                maxLength={5}
                keyboardType="numeric"
              />
              <Text style={styles.hint}>HH:MM</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
        ) : (
          <TouchableOpacity style={styles.btn} onPress={handleAjouter}>
            <Text style={styles.btnText}>➕ Ajouter ce train</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: '#1a1a2e' },

  msgBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: 14, borderRadius: 10, marginBottom: 16,
  },
  msgSuccess: { backgroundColor: '#e6f9f0', borderWidth: 1, borderColor: '#a3e4c1' },
  msgError: { backgroundColor: '#fff0f0', borderWidth: 1, borderColor: '#ffaaaa' },
  msgText: { flex: 1, fontSize: 14, color: '#333', lineHeight: 20 },
  msgClose: { fontSize: 18, color: '#999', paddingLeft: 8 },

  apercu: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#007AFF',
    borderWidth: 1, borderColor: '#e0e7ff',
  },
  apercuLabel: { fontSize: 11, color: '#888', letterSpacing: 1, marginBottom: 8 },
  apercuNom: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  apercuInfo: { fontSize: 14, color: '#555', marginBottom: 3 },

  form: { backgroundColor: '#fff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#eee' },
  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 6, marginTop: 8 },

  dateSection: { marginTop: 8, marginBottom: 4 },
  dateSectionTitle: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 8 },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateHalf: { flex: 1 },
  dateLabel: { fontSize: 12, color: '#888', marginBottom: 4 },
  hint: { fontSize: 11, color: '#aaa', marginTop: -8, marginBottom: 8 },

  input: {
    height: 48, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 14, marginBottom: 4, fontSize: 15, backgroundColor: '#fafafa',
  },
  btn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});