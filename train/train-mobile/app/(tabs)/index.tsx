import { useEffect, useState, useCallback } from 'react';
import {
  Text, View, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, ScrollView, Platform
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import API_URL from '../../constants/api';

interface Train {
  id: number;
  nom: string;
  depart: string;
  destination: string;
  heure_depart: string;
  heure_arrivee: string;
  places_disponibles: number;
}

export default function HomeScreen() {
  const [trains, setTrains] = useState<Train[]>([]);
  const [openFormTrainId, setOpenFormTrainId] = useState<number | null>(null);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [places, setPlaces] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const router = useRouter();

  const [dernierBillet, setDernierBillet] = useState<{ id: number; email: string; nom: string } | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const [trainASupprimer, setTrainASupprimer] = useState<Train | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchTrains = async () => {
    try {
      const response = await fetch(`${API_URL}/api/trains/`);
      const data = await response.json();
      setTrains(data);
    } catch (err) {
      console.error("Erreur trains:", err);
    } finally {
      setLoadingList(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTrains();
    }, [])
  );

  const toggleFormulaire = (trainId: number) => {
    if (openFormTrainId === trainId) {
      setOpenFormTrainId(null);
    } else {
      setOpenFormTrainId(trainId);
      setNom(''); setEmail(''); setPlaces('');
    }
  };

  const handleReservation = async (train: Train) => {
    if (!nom.trim() || !email.trim() || !places.trim()) {
      setDeleteMsg({ text: "❌ Tous les champs sont obligatoires.", type: 'error' });
      return;
    }
    const placesInt = parseInt(places);
    if (isNaN(placesInt) || placesInt <= 0) {
      setDeleteMsg({ text: "❌ Nombre de places invalide.", type: 'error' });
      return;
    }
    if (placesInt > train.places_disponibles) {
      setDeleteMsg({ text: `❌ Seulement ${train.places_disponibles} places disponibles.`, type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/reservations/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          nom_client: nom.trim(),
          email: email.trim(),
          train: train.id,
          nombre_places: placesInt,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setDernierBillet({ id: data.id, email: data.email, nom: data.nom_client });
        setEmailMsg(null);
        setOpenFormTrainId(null);
        fetchTrains();
      } else {
        const errors = Object.entries(data)
          .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(', ') : m}`)
          .join('\n');
        setDeleteMsg({ text: `❌ ${errors}`, type: 'error' });
      }
    } catch (e) {
      setDeleteMsg({ text: "❌ Erreur réseau.", type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const envoyerEmailConfirmation = async () => {
    if (!dernierBillet) return;
    setEmailLoading(true);
    setEmailMsg(null);
    try {
      const response = await fetch(
        `${API_URL}/api/reservations/${dernierBillet.id}/envoyer-email/`,
        { method: "POST", headers: { "Accept": "application/json" } }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setEmailMsg({ text: `✅ Email envoyé à ${dernierBillet.email} !`, type: 'success' });
      } else {
        setEmailMsg({ text: `❌ Erreur : ${data.error || "Impossible d'envoyer"}`, type: 'error' });
      }
    } catch (e) {
      setEmailMsg({ text: "❌ Erreur réseau.", type: 'error' });
    } finally {
      setEmailLoading(false);
    }
  };

  const demanderSuppression = (train: Train) => {
    setTrainASupprimer(train);
    setConfirmDeleteVisible(true);
  };

  const confirmerSuppression = async () => {
    if (!trainASupprimer) return;
    setConfirmDeleteVisible(false);
    setDeleting(true);
    try {
      const res = await fetch(`${API_URL}/api/trains/${trainASupprimer.id}/`, { method: 'DELETE' });
      if (res.status === 204 || res.ok) {
        setDeleteMsg({ text: `✅ Train "${trainASupprimer.nom}" supprimé avec succès.`, type: 'success' });
        setTrainASupprimer(null);
        fetchTrains();
      } else {
        setDeleteMsg({ text: "❌ Échec de la suppression.", type: 'error' });
      }
    } catch (e) {
      setDeleteMsg({ text: "❌ Erreur réseau.", type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (train: Train) => {
    router.push(`/modifier-train?id=${train.id}`);
  };

  if (loadingList) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10, color: '#555' }}>Chargement des trains...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Trains disponibles 🚆</Text>

        {deleteMsg && (
          <View style={[styles.msgBox, deleteMsg.type === 'success' ? styles.msgSuccess : styles.msgError]}>
            <Text style={styles.msgText}>{deleteMsg.text}</Text>
            <TouchableOpacity onPress={() => setDeleteMsg(null)}>
              <Text style={styles.msgClose}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {trains.length === 0 && (
          <Text style={styles.empty}>Aucun train disponible</Text>
        )}

        {trains.map(train => (
          <View key={train.id}>
            <View style={styles.trainCard}>
              <View style={styles.trainHeader}>
                <Text style={styles.trainName}>{train.nom}</Text>
                <View style={[styles.badge, train.places_disponibles === 0 && styles.badgeFull]}>
                  <Text style={[styles.badgeText, train.places_disponibles === 0 && styles.badgeFullText]}>
                    {train.places_disponibles > 0 ? `💺 ${train.places_disponibles} places` : '🚫 Complet'}
                  </Text>
                </View>
              </View>

              <Text style={styles.trajet}>📍 {train.depart} → {train.destination}</Text>
              <Text style={styles.horaire}>
                🕐 {new Date(train.heure_depart).toLocaleString('fr-FR')} → {new Date(train.heure_arrivee).toLocaleString('fr-FR')}
              </Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => handleEdit(train)}
                >
                  <Text style={styles.actionBtnText}>✏️ Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.supprimerBtn]}
                  onPress={() => demanderSuppression(train)}
                >
                  <Text style={styles.actionBtnText}>🗑️ Supprimer</Text>
                </TouchableOpacity>
              </View>

              {train.places_disponibles > 0 && (
                <TouchableOpacity
                  style={[styles.reserverBtn, openFormTrainId === train.id && styles.reserverBtnOpen]}
                  onPress={() => toggleFormulaire(train.id)}
                >
                  <Text style={styles.reserverBtnText}>
                    {openFormTrainId === train.id ? '✕ Fermer' : '🎫 Réserver ce train'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {openFormTrainId === train.id && (
              <View style={styles.formContainer}>
                <Text style={styles.formTitle}>Formulaire de réservation</Text>
                <Text style={styles.formSubtitle}>
                  {train.nom} · {train.depart} → {train.destination}
                </Text>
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
                  style={styles.input}
                  placeholder={`Nombre de places (max ${train.places_disponibles})`}
                  value={places}
                  onChangeText={setPlaces}
                  keyboardType="numeric"
                />
                {loading ? (
                  <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 12 }} />
                ) : (
                  <TouchableOpacity style={styles.confirmBtn} onPress={() => handleReservation(train)}>
                    <Text style={styles.confirmBtnText}>✅ Confirmer la réservation</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        ))}

        {dernierBillet && (
          <View style={styles.emailBox}>
            <Text style={styles.emailTitle}>
              🎫 Billet #{dernierBillet.id} créé pour {dernierBillet.nom} !
            </Text>
            <Text style={styles.emailSubtitle}>
              Voulez-vous envoyer une confirmation par email à {dernierBillet.email} ?
            </Text>

            {emailMsg && (
              <View style={[styles.emailMsgBox, emailMsg.type === 'success' ? styles.emailMsgSuccess : styles.emailMsgError]}>
                <Text style={styles.emailMsgText}>{emailMsg.text}</Text>
              </View>
            )}

            {emailLoading ? (
              <ActivityIndicator size="small" color="#007AFF" style={{ marginTop: 10 }} />
            ) : emailMsg?.type === 'success' ? (
              <TouchableOpacity
                style={styles.emailBtnDone}
                onPress={() => { setDernierBillet(null); setEmailMsg(null); }}
              >
                <Text style={styles.emailBtnDoneText}>✓ Fermer</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.emailButtons}>
                <TouchableOpacity style={styles.emailBtnOui} onPress={envoyerEmailConfirmation}>
                  <Text style={styles.emailBtnOuiText}>📧 Oui, envoyer</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.emailBtnNon}
                  onPress={() => { setDernierBillet(null); setEmailMsg(null); }}
                >
                  <Text style={styles.emailBtnNonText}>Non merci</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ✅ POPUP SUPPRESSION — View absolue au lieu de Modal (fix erreur web) */}
      {confirmDeleteVisible && (
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <Text style={styles.confirmIcon}>⚠️</Text>
            <Text style={styles.confirmTitle}>Supprimer ce train ?</Text>
            <Text style={styles.confirmMsg}>
              Voulez-vous vraiment supprimer{'\n'}
              <Text style={styles.confirmBold}>"{trainASupprimer?.nom}"</Text> ?{'\n\n'}
              Toutes les réservations associées{'\n'}seront également supprimées.{'\n'}
              Cette action est irréversible.
            </Text>

            {deleting ? (
              <ActivityIndicator size="large" color="#FF3B30" />
            ) : (
              <View style={styles.confirmButtons}>
                <TouchableOpacity
                  style={styles.confirmNon}
                  onPress={() => setConfirmDeleteVisible(false)}
                >
                  <Text style={styles.confirmNonText}>Non, garder</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmOui} onPress={confirmerSuppression}>
                  <Text style={styles.confirmOuiText}>Oui, supprimer</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f5f7fa' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: '#1a1a2e' },
  empty: { textAlign: 'center', color: '#999', marginTop: 40 },

  msgBox: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', padding: 12, borderRadius: 10, marginBottom: 12,
  },
  msgSuccess: { backgroundColor: '#e6f9f0', borderWidth: 1, borderColor: '#a3e4c1' },
  msgError: { backgroundColor: '#fff0f0', borderWidth: 1, borderColor: '#ffaaaa' },
  msgText: { flex: 1, fontSize: 14, color: '#333' },
  msgClose: { fontSize: 18, color: '#999', paddingLeft: 8 },

  trainCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: '#eee',
  },
  trainHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  trainName: { fontSize: 17, fontWeight: '700', color: '#1a1a2e', flex: 1 },
  badge: { backgroundColor: '#e8f4fd', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeFull: { backgroundColor: '#ffe0e0' },
  badgeText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },
  badgeFullText: { color: '#cc0000' },
  trajet: { color: '#555', marginBottom: 4, fontSize: 14 },
  horaire: { color: '#888', fontSize: 13, marginBottom: 12 },

  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10, gap: 8 },
  actionBtn: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 8 },
  editBtn: { backgroundColor: '#007AFF' },
  supprimerBtn: { backgroundColor: '#FF3B30' },
  actionBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  reserverBtn: { backgroundColor: '#34C759', borderRadius: 8, padding: 11, alignItems: 'center' },
  reserverBtnOpen: { backgroundColor: '#555' },
  reserverBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  formContainer: {
    backgroundColor: '#eef4ff', borderLeftWidth: 4, borderLeftColor: '#007AFF',
    borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
    padding: 16, marginBottom: 10, marginTop: -10,
  },
  formTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  formSubtitle: { color: '#007AFF', fontSize: 13, marginBottom: 14 },
  input: {
    height: 48, borderWidth: 1, borderColor: '#ccd6f6', borderRadius: 8,
    paddingHorizontal: 14, marginBottom: 10, fontSize: 15, backgroundColor: '#fff',
  },
  confirmBtn: {
    backgroundColor: '#007AFF', padding: 13, borderRadius: 8,
    alignItems: 'center', marginTop: 4,
  },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  emailBox: {
    backgroundColor: '#fff', borderRadius: 16, padding: 20,
    marginBottom: 16, borderWidth: 2, borderColor: '#007AFF',
  },
  emailTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  emailSubtitle: { fontSize: 14, color: '#555', marginBottom: 12 },
  emailMsgBox: { borderRadius: 8, padding: 10, marginBottom: 10 },
  emailMsgSuccess: { backgroundColor: '#e6f9f0', borderWidth: 1, borderColor: '#a3e4c1' },
  emailMsgError: { backgroundColor: '#fff0f0', borderWidth: 1, borderColor: '#ffaaaa' },
  emailMsgText: { fontSize: 13, color: '#333' },
  emailButtons: { flexDirection: 'row', gap: 10 },
  emailBtnOui: {
    flex: 1, backgroundColor: '#007AFF', borderRadius: 10,
    padding: 12, alignItems: 'center',
  },
  emailBtnOuiText: { color: '#fff', fontWeight: '700' },
  emailBtnNon: {
    flex: 1, backgroundColor: '#f0f0f0', borderRadius: 10,
    padding: 12, alignItems: 'center',
  },
  emailBtnNonText: { color: '#555', fontWeight: '600' },
  emailBtnDone: { backgroundColor: '#e6f9f0', borderRadius: 10, padding: 12, alignItems: 'center' },
  emailBtnDoneText: { color: '#2e7d5e', fontWeight: '700' },

  // ✅ Popup suppression — position absolute pour éviter erreur web
  confirmOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    zIndex: 999,
  },
  confirmBox: {
    backgroundColor: '#fff', borderRadius: 20, padding: 28,
    width: '100%', maxWidth: 380, alignItems: 'center',
  },
  confirmIcon: { fontSize: 40, marginBottom: 12 },
  confirmTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 12 },
  confirmMsg: {
    fontSize: 15, color: '#555', textAlign: 'center',
    lineHeight: 22, marginBottom: 24,
  },
  confirmBold: { fontWeight: '700', color: '#1a1a2e' },
  confirmButtons: { flexDirection: 'row', gap: 12, width: '100%' },
  confirmNon: {
    flex: 1, backgroundColor: '#f0f4ff', borderRadius: 12,
    padding: 14, alignItems: 'center',
  },
  confirmNonText: { color: '#007AFF', fontWeight: '700', fontSize: 15 },
  confirmOui: {
    flex: 1, backgroundColor: '#FF3B30', borderRadius: 12,
    padding: 14, alignItems: 'center',
  },
  confirmOuiText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});