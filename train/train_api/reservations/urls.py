from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TrainViewSet, ReservationViewSet

router = DefaultRouter()
router.register(r'trains', TrainViewSet)
router.register(r'reservations', ReservationViewSet)

urlpatterns = [
    path('', include(router.urls)),
]