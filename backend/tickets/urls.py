from django.urls import path
from .views import ClassifyView, StatsView, TicketDetailView, TicketListCreateView

urlpatterns = [
    path("tickets/", TicketListCreateView.as_view()),
    path("tickets/stats/", StatsView.as_view()),
    path("tickets/classify/", ClassifyView.as_view()),
    path("tickets/<int:pk>/", TicketDetailView.as_view()),
]
