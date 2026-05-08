import { useEffect, useState } from 'react';
import {
  Text, View, FlatList, StyleSheet, TouchableOpacity,
  Modal, ScrollView, RefreshControl, ActivityIndicator, Platform
} from 'react-native';
import API_URL from '../../constants/api';

interface Reservation {
  id: number;
  nom_client: string;
  email: string;
  train: number;
  nombre_places: number;
  date_reservation: string;
}

interface Train {
  id: number;
  nom: string;
  depart: string;
  destination: string;
  heure_depart: string;
  heure_arrivee: string;
}

export default function BilletsScreen() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [trains, setTrains] = useState<{ [key: number]: Train }>({});
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [emailAnnulLoading, setEmailAnnulLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchData = async () => {
    try {
      const [resRes, trainRes] = await Promise.all([
        fetch(`${API_URL}/api/reservations/`),
        fetch(`${API_URL}/api/trains/`),
      ]);
      const resData: Reservation[] = await resRes.json();
      const trainData: Train[] = await trainRes.json();
      const trainMap: { [key: number]: Train } = {};
      trainData.forEach(t => { trainMap[t.id] = t; });
      setReservations(resData.reverse());
      setTrains(trainMap);
    } catch (e) {
      console.error("Erreur fetch:", e);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const demanderConfirmation = () => setConfirmVisible(true);

  const confirmerAnnulation = async () => {
    if (!selected) return;
    setConfirmVisible(false);
    setDeleting(true);

    setEmailAnnulLoading(true);
    try {
      await fetch(`${API_URL}/api/reservations/${selected.id}/envoyer-email-annulation/`, {
        method: "POST",
        headers: { "Accept": "application/json" },
      });
    } catch (emailErr) {
      console.warn("Email non envoyé, on continue:", emailErr);
    } finally {
      setEmailAnnulLoading(false);
    }

    try {
      const url = `${API_URL}/api/reservations/${selected.id}/`;
      const response = await fetch(url, { method: "DELETE" });

      if (response.status === 204 || response.ok) {
        setModalVisible(false);
        setMessage({
          text: `✅ Billet #${selected.id} annulé — email envoyé à ${selected.email}`,
          type: 'success'
        });
        setSelected(null);
        await fetchData();
      } else {
        setMessage({ text: `❌ Erreur ${response.status}`, type: 'error' });
      }
    } catch (e) {
      setMessage({ text: "❌ Erreur réseau.", type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  // ✅ GÉNÉRATION PDF
 const genererPDF = async (reservation: Reservation) => {
  setPdfLoading(true);
  setMessage(null);

  const pdfUrl = `${API_URL}/api/reservations/${reservation.id}/pdf/`;

  try {
    if (Platform.OS === 'web') {
      // ── WEB : ouvrir dans un nouvel onglet
      window.open(pdfUrl, '_blank');
      setMessage({ text: "📄 PDF ouvert dans un nouvel onglet !", type: 'success' });

    } else {
      // ── MOBILE : nouvelle API expo-file-system
      const FileSystem = require('expo-file-system/legacy');
      const Sharing = require('expo-sharing');

      const fileName = `billet_${reservation.id}_${reservation.nom_client.replace(/\s+/g, '_')}.pdf`;
      const fileUri = FileSystem.documentDirectory + fileName;

      console.log("📥 Téléchargement PDF →", pdfUrl);
      console.log("📁 Destination →", fileUri);

      const downloadResult = await FileSystem.downloadAsync(pdfUrl, fileUri);

      console.log("✅ Résultat download:", downloadResult.status);

      if (downloadResult.status === 200) {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(downloadResult.uri, {
            mimeType: 'application/pdf',
            dialogTitle: `Billet #${reservation.id} — ${reservation.nom_client}`,
          });
          setMessage({ text: "📄 PDF prêt ! Choisissez comment l'ouvrir.", type: 'success' });
        } else {
          setMessage({ text: `📄 PDF sauvegardé sur votre téléphone.`, type: 'success' });
        }
      } else {
        setMessage({ text: `❌ Erreur téléchargement (status: ${downloadResult.status}).`, type: 'error' });
      }
    }
  } catch (e: any) {
    console.error("Erreur PDF:", e);
    setMessage({ text: `❌ Erreur : ${e?.message || 'Impossible de générer le PDF.'}`, type: 'error' });
  } finally {
    setPdfLoading(false);
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mes Billets 🎫</Text>

      {message && (
        <View style={[styles.msgBox, message.type === 'success' ? styles.msgSuccess : styles.msgError]}>
          <Text style={styles.msgText}>{message.text}</Text>
          <TouchableOpacity onPress={() => setMessage(null)}>
            <Text style={styles.msgClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={reservations}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎟️</Text>
            <Text style={styles.emptyText}>Aucune réservation</Text>
            <Text style={styles.emptyHint}>Réservez depuis l'onglet Trains</Text>
          </View>
        }
        renderItem={({ item }) => {
          const train = trains[item.train];
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => { setSelected(item); setModalVisible(true); setMessage(null); }}
            >
              <View style={styles.cardTop}>
                <Text style={styles.cardId}>Billet #{item.id}</Text>
                <Text style={styles.cardDate}>
                  {new Date(item.date_reservation).toLocaleDateString('fr-FR')}
                </Text>
              </View>
              <Text style={styles.cardNom}>👤 {item.nom_client}</Text>
              {train ? (
                <>
                  <Text style={styles.cardTrain}>🚆 {train.nom}</Text>
                  <Text style={styles.cardTrain}>📍 {train.depart} → {train.destination}</Text>
                  <Text style={styles.cardTrain}>
                    🕐 {new Date(train.heure_depart).toLocaleString('fr-FR')}
                  </Text>
                </>
              ) : (
                <Text style={styles.cardTrain}>🚆 Train #{item.train}</Text>
              )}
              <View style={styles.cardBottom}>
                <Text style={styles.cardPlaces}>💺 {item.nombre_places} place(s)</Text>
                <Text style={styles.cardDetail}>Voir détail →</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* ===== MODAL DÉTAIL ===== */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selected && (() => {
              const train = trains[selected.train];
              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Billet #{selected.id}</Text>
                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                      <Text style={styles.modalClose}>✕</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.ticketCard}>
                    <Text style={styles.ticketLabel}>👤 CLIENT</Text>
                    <Text style={styles.ticketValue}>{selected.nom_client}</Text>

                    <Text style={styles.ticketLabel}>📧 EMAIL</Text>
                    <Text style={styles.ticketValue}>{selected.email}</Text>

                    <View style={styles.divider} />

                    <Text style={styles.ticketLabel}>🚆 TRAIN</Text>
                    <Text style={styles.ticketValue}>{train ? train.nom : `#${selected.train}`}</Text>

                    {train && (
                      <>
                        <Text style={styles.ticketLabel}>📍 TRAJET</Text>
                        <Text style={styles.ticketValue}>{train.depart} → {train.destination}</Text>
                        <Text style={styles.ticketLabel}>🕐 DÉPART</Text>
                        <Text style={styles.ticketValue}>{new Date(train.heure_depart).toLocaleString('fr-FR')}</Text>
                        <Text style={styles.ticketLabel}>🕐 ARRIVÉE</Text>
                        <Text style={styles.ticketValue}>{new Date(train.heure_arrivee).toLocaleString('fr-FR')}</Text>
                      </>
                    )}

                    <View style={styles.divider} />

                    <Text style={styles.ticketLabel}>💺 PLACES RÉSERVÉES</Text>
                    <Text style={styles.ticketValueBig}>{selected.nombre_places}</Text>

                    <Text style={styles.ticketLabel}>📅 DATE DE RÉSERVATION</Text>
                    <Text style={styles.ticketValue}>
                      {new Date(selected.date_reservation).toLocaleString('fr-FR')}
                    </Text>
                  </View>

                  {/* ✅ BOUTON PDF */}
                  {pdfLoading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="large" color="#007AFF" />
                      <Text style={styles.loadingText}>Génération du PDF...</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.pdfBtn}
                      onPress={() => genererPDF(selected)}
                    >
                      <Text style={styles.pdfBtnText}>📄 Télécharger le PDF</Text>
                    </TouchableOpacity>
                  )}

                  {/* BOUTON ANNULER */}
                  {(deleting || emailAnnulLoading) ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="large" color="#cc0000" />
                      <Text style={[styles.loadingText, { color: '#cc0000' }]}>
                        {emailAnnulLoading ? "📧 Envoi email annulation..." : "🗑️ Annulation en cours..."}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.deleteBtn} onPress={demanderConfirmation}>
                      <Text style={styles.deleteBtnText}>🗑️ Annuler cette réservation</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}>
                    <Text style={styles.closeModalBtnText}>Fermer</Text>
                  </TouchableOpacity>
                  <View style={{ height: 30 }} />
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* ===== POPUP CONFIRMATION ANNULATION ===== */}
      <Modal visible={confirmVisible} animationType="fade" transparent onRequestClose={() => setConfirmVisible(false)}>
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <Text style={styles.confirmIcon}>⚠️</Text>
            <Text style={styles.confirmTitle}>Confirmer l'annulation</Text>
            <Text style={styles.confirmMsg}>
              Voulez-vous vraiment annuler le billet{'\n'}
              <Text style={styles.confirmBold}>#{selected?.id} — {selected?.nom_client}</Text> ?{'\n\n'}
              Un email sera envoyé à{'\n'}
              <Text style={styles.confirmBold}>{selected?.email}</Text>.{'\n\n'}
              Cette action est irréversible.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity style={styles.confirmNon} onPress={() => setConfirmVisible(false)}>
                <Text style={styles.confirmNonText}>Non, garder</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmOui} onPress={confirmerAnnulation}>
                <Text style={styles.confirmOuiText}>Oui, annuler</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 12, color: '#1a1a2e' },

  msgBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 12, borderRadius: 10, marginBottom: 12 },
  msgSuccess: { backgroundColor: '#e6f9f0', borderWidth: 1, borderColor: '#a3e4c1' },
  msgError: { backgroundColor: '#fff0f0', borderWidth: 1, borderColor: '#ffaaaa' },
  msgText: { flex: 1, fontSize: 14, color: '#333' },
  msgClose: { fontSize: 18, color: '#999', paddingLeft: 8 },

  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#555', fontSize: 17, fontWeight: '600' },
  emptyHint: { color: '#999', fontSize: 14, marginTop: 6 },

  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#eee' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardId: { fontWeight: '700', color: '#007AFF', fontSize: 14 },
  cardDate: { color: '#999', fontSize: 13 },
  cardNom: { fontSize: 16, fontWeight: '600', color: '#1a1a2e', marginBottom: 4 },
  cardTrain: { color: '#555', fontSize: 13, marginBottom: 2 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  cardPlaces: { color: '#007AFF', fontWeight: '600' },
  cardDetail: { color: '#007AFF', fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a2e' },
  modalClose: { fontSize: 22, color: '#999' },

  ticketCard: { backgroundColor: '#f8f9ff', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#e0e7ff' },
  ticketLabel: { fontSize: 11, color: '#888', marginTop: 10, letterSpacing: 0.8 },
  ticketValue: { fontSize: 15, color: '#1a1a2e', fontWeight: '500', marginTop: 2 },
  ticketValueBig: { fontSize: 32, color: '#007AFF', fontWeight: '800', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#e0e7ff', marginVertical: 10 },

  loadingBox: { alignItems: 'center', padding: 16, marginBottom: 10 },
  loadingText: { marginTop: 8, fontSize: 14, color: '#007AFF' },

  // ✅ Bouton PDF
  pdfBtn: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pdfBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  deleteBtn: { backgroundColor: '#fff0f0', borderWidth: 1.5, borderColor: '#ffaaaa', borderRadius: 12, padding: 15, alignItems: 'center', marginBottom: 10 },
  deleteBtnText: { color: '#cc0000', fontWeight: '700', fontSize: 15 },
  closeModalBtn: { backgroundColor: '#f0f4ff', borderRadius: 12, padding: 15, alignItems: 'center' },
  closeModalBtnText: { color: '#007AFF', fontWeight: '600', fontSize: 15 },

  confirmOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 30 },
  confirmBox: { backgroundColor: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 380, alignItems: 'center' },
  confirmIcon: { fontSize: 40, marginBottom: 12 },
  confirmTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 12 },
  confirmMsg: { fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  confirmBold: { fontWeight: '700', color: '#1a1a2e' },
  confirmButtons: { flexDirection: 'row', gap: 12, width: '100%' },
  confirmNon: { flex: 1, backgroundColor: '#f0f4ff', borderRadius: 12, padding: 14, alignItems: 'center' },
  confirmNonText: { color: '#007AFF', fontWeight: '700', fontSize: 15 },
  confirmOui: { flex: 1, backgroundColor: '#cc0000', borderRadius: 12, padding: 14, alignItems: 'center' },
  confirmOuiText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});