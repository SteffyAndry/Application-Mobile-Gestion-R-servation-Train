from django.db import models

class Train(models.Model):
    nom = models.CharField(max_length=100)
    depart = models.CharField(max_length=100)
    destination = models.CharField(max_length=100)
    heure_depart = models.DateTimeField()
    heure_arrivee = models.DateTimeField()
    places_disponibles = models.IntegerField()

    def __str__(self):
        return self.nom


class Reservation(models.Model):
    nom_client = models.CharField(max_length=100)
    email = models.EmailField()
    train = models.ForeignKey(Train, on_delete=models.CASCADE)
    nombre_places = models.IntegerField()
    date_reservation = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.nom_client} - {self.train.nom}"