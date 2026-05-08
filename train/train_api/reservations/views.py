from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.mail import send_mail
from django.conf import settings
from django.http import HttpResponse
from .models import Train, Reservation
from .serializers import TrainSerializer, ReservationSerializer

# ReportLab pour PDF
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
import io


class TrainViewSet(viewsets.ModelViewSet):
    queryset = Train.objects.all()
    serializer_class = TrainSerializer


class ReservationViewSet(viewsets.ModelViewSet):
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer

    # ─── EMAIL CONFIRMATION ───────────────────────────────────────
    @action(detail=True, methods=['post'], url_path='envoyer-email')
    def envoyer_email(self, request, pk=None):
        try:
            reservation = self.get_object()
            train = reservation.train

            sujet = f"✅ Confirmation de votre réservation #{reservation.id} — {train.nom}"
            message = f"""
Bonjour {reservation.nom_client},

Votre réservation a été confirmée avec succès !

═══════════════════════════════════
        BILLET DE TRAIN
═══════════════════════════════════

🎫  Billet N°  : #{reservation.id}
👤  Client     : {reservation.nom_client}
📧  Email      : {reservation.email}

🚆  Train      : {train.nom}
📍  Trajet     : {train.depart} → {train.destination}
🕐  Départ     : {train.heure_depart.strftime('%d/%m/%Y à %H:%M')}
🕐  Arrivée    : {train.heure_arrivee.strftime('%d/%m/%Y à %H:%M')}

💺  Places réservées  : {reservation.nombre_places}
📅  Date réservation  : {reservation.date_reservation.strftime('%d/%m/%Y à %H:%M')}

═══════════════════════════════════

Merci d'avoir choisi nos services !
Bon voyage 🚆

— L'équipe Trains Madagascar
            """.strip()

            send_mail(
                subject=sujet,
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[reservation.email],
                fail_silently=False,
            )
            return Response({'success': True, 'message': f'Email envoyé à {reservation.email}'}, status=status.HTTP_200_OK)

        except Exception as e:
            print(f"Erreur email: {e}")
            return Response({'success': False, 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # ─── EMAIL ANNULATION ─────────────────────────────────────────
    @action(detail=True, methods=['post'], url_path='envoyer-email-annulation')
    def envoyer_email_annulation(self, request, pk=None):
        try:
            reservation = self.get_object()
            train = reservation.train

            sujet = f"❌ Annulation de votre réservation #{reservation.id} — {train.nom}"
            message = f"""
Bonjour {reservation.nom_client},

Votre réservation a été annulée.

═══════════════════════════════════
        AVIS D'ANNULATION
═══════════════════════════════════

🎫  Billet N°  : #{reservation.id}
👤  Client     : {reservation.nom_client}
🚆  Train      : {train.nom}
📍  Trajet     : {train.depart} → {train.destination}
🕐  Départ     : {train.heure_depart.strftime('%d/%m/%Y à %H:%M')}
💺  Places     : {reservation.nombre_places}

═══════════════════════════════════

— L'équipe Trains Madagascar
            """.strip()

            send_mail(
                subject=sujet,
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[reservation.email],
                fail_silently=False,
            )
            return Response({'success': True, 'message': f'Email annulation envoyé à {reservation.email}'}, status=status.HTTP_200_OK)

        except Exception as e:
            print(f"Erreur email annulation: {e}")
            return Response({'success': False, 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # ─── GÉNÉRATION PDF ───────────────────────────────────────────
    @action(detail=True, methods=['get'], url_path='pdf')
    def generer_pdf(self, request, pk=None):
        try:
            reservation = self.get_object()
            train = reservation.train

            buffer = io.BytesIO()
            doc = SimpleDocTemplate(
                buffer,
                pagesize=A4,
                rightMargin=2*cm,
                leftMargin=2*cm,
                topMargin=2*cm,
                bottomMargin=2*cm,
            )

            styles = getSampleStyleSheet()
            elements = []

            # ── Style personnalisés
            style_title = ParagraphStyle(
                'CustomTitle',
                parent=styles['Title'],
                fontSize=24,
                textColor=colors.HexColor('#1a1a2e'),
                spaceAfter=6,
                alignment=TA_CENTER,
                fontName='Helvetica-Bold',
            )
            style_subtitle = ParagraphStyle(
                'Subtitle',
                parent=styles['Normal'],
                fontSize=12,
                textColor=colors.HexColor('#007AFF'),
                spaceAfter=20,
                alignment=TA_CENTER,
            )
            style_label = ParagraphStyle(
                'Label',
                parent=styles['Normal'],
                fontSize=9,
                textColor=colors.HexColor('#888888'),
                spaceBefore=8,
                fontName='Helvetica',
            )
            style_value = ParagraphStyle(
                'Value',
                parent=styles['Normal'],
                fontSize=13,
                textColor=colors.HexColor('#1a1a2e'),
                fontName='Helvetica-Bold',
                spaceAfter=2,
            )
            style_footer = ParagraphStyle(
                'Footer',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor('#888888'),
                alignment=TA_CENTER,
                spaceBefore=10,
            )

            # ── EN-TÊTE
            elements.append(Paragraph("🚆 Trains Madagascar", style_title))
            elements.append(Paragraph("Billet de Réservation Officiel", style_subtitle))
            elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#007AFF')))
            elements.append(Spacer(1, 0.4*cm))

            # ── NUMÉRO BILLET (grand)
            style_billet = ParagraphStyle(
                'Billet',
                parent=styles['Normal'],
                fontSize=18,
                textColor=colors.HexColor('#007AFF'),
                alignment=TA_CENTER,
                fontName='Helvetica-Bold',
                spaceBefore=10,
                spaceAfter=10,
            )
            elements.append(Paragraph(f"BILLET N° #{reservation.id}", style_billet))
            elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e0e7ff')))
            elements.append(Spacer(1, 0.4*cm))

            # ── TABLEAU INFORMATIONS CLIENT
            data_client = [
                ['INFORMATIONS CLIENT', ''],
                ['Nom complet', reservation.nom_client],
                ['Email', reservation.email],
                ['Date de réservation', reservation.date_reservation.strftime('%d/%m/%Y à %H:%M')],
            ]

            table_client = Table(data_client, colWidths=[5*cm, 11*cm])
            table_client.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#007AFF')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('SPAN', (0, 0), (-1, 0)),
                ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 1), (-1, -1), 11),
                ('TEXTCOLOR', (0, 1), (0, -1), colors.HexColor('#555555')),
                ('TEXTCOLOR', (1, 1), (1, -1), colors.HexColor('#1a1a2e')),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8f9ff')),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#f8f9ff'), colors.HexColor('#eef4ff')]),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e0e7ff')),
                ('PADDING', (0, 0), (-1, -1), 8),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(table_client)
            elements.append(Spacer(1, 0.5*cm))

            # ── TABLEAU INFORMATIONS TRAIN
            data_train = [
                ['INFORMATIONS DU TRAIN', ''],
                ['Nom du train', train.nom],
                ['Ville de départ', train.depart],
                ['Destination', train.destination],
                ['Heure de départ', train.heure_depart.strftime('%d/%m/%Y à %H:%M')],
                ['Heure d\'arrivée', train.heure_arrivee.strftime('%d/%m/%Y à %H:%M')],
                ['Places réservées', str(reservation.nombre_places)],
            ]

            table_train = Table(data_train, colWidths=[5*cm, 11*cm])
            table_train.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a1a2e')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('SPAN', (0, 0), (-1, 0)),
                ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 1), (-1, -1), 11),
                ('TEXTCOLOR', (0, 1), (0, -1), colors.HexColor('#555555')),
                ('TEXTCOLOR', (1, 1), (1, -1), colors.HexColor('#1a1a2e')),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#f8f9ff'), colors.HexColor('#eef4ff')]),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e0e7ff')),
                ('PADDING', (0, 0), (-1, -1), 8),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(table_train)
            elements.append(Spacer(1, 0.8*cm))

            # ── LIGNE DE SÉPARATION POINTILLÉE
            elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#007AFF'), dash=(4, 4)))
            elements.append(Spacer(1, 0.4*cm))

            # ── FOOTER
            elements.append(Paragraph("Merci d'avoir choisi Trains Madagascar !", style_footer))
            elements.append(Paragraph("Bon voyage 🚆 — Conservez ce billet pour votre voyage.", style_footer))
            elements.append(Spacer(1, 0.3*cm))
            elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e0e7ff')))
            elements.append(Paragraph(
                f"Document généré le {reservation.date_reservation.strftime('%d/%m/%Y')} — Trains Madagascar",
                style_footer
            ))

            # ── GÉNÉRATION
            doc.build(elements)
            buffer.seek(0)

            response = HttpResponse(buffer, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="billet_{reservation.id}_{reservation.nom_client.replace(" ", "_")}.pdf"'
            response['Access-Control-Allow-Origin'] = '*'
            return response

        except Exception as e:
            print(f"Erreur PDF: {e}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)