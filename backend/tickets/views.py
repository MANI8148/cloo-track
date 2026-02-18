from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .llm import classify_ticket
from .models import Ticket
from .serializers import TicketSerializer


class TicketListCreateView(APIView):
    def get(self, request):
        qs = Ticket.objects.all()

        # Field filters
        for field in ("category", "priority", "status"):
            value = request.query_params.get(field)
            if value:
                qs = qs.filter(**{field: value})

        # Full-text search across title + description
        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))

        serializer = TicketSerializer(qs, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = TicketSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TicketDetailView(APIView):
    def get_object(self, pk):
        try:
            return Ticket.objects.get(pk=pk)
        except Ticket.DoesNotExist:
            return None

    def patch(self, request, pk):
        ticket = self.get_object(pk)
        if not ticket:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = TicketSerializer(ticket, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StatsView(APIView):
    def get(self, request):
        total = Ticket.objects.count()
        open_count = Ticket.objects.filter(status="open").count()

        # Average tickets per day — use DB-level aggregation
        daily_counts = (
            Ticket.objects.annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(count=Count("id"))
        )
        if daily_counts:
            avg_per_day = round(
                sum(d["count"] for d in daily_counts) / len(daily_counts), 1
            )
        else:
            avg_per_day = 0.0

        # Priority breakdown via ORM annotate
        priority_qs = Ticket.objects.values("priority").annotate(count=Count("id"))
        priority_breakdown = {row["priority"]: row["count"] for row in priority_qs}
        for p in ("low", "medium", "high", "critical"):
            priority_breakdown.setdefault(p, 0)

        # Category breakdown via ORM annotate
        category_qs = Ticket.objects.values("category").annotate(count=Count("id"))
        category_breakdown = {row["category"]: row["count"] for row in category_qs}
        for c in ("billing", "technical", "account", "general"):
            category_breakdown.setdefault(c, 0)

        return Response(
            {
                "total_tickets": total,
                "open_tickets": open_count,
                "avg_tickets_per_day": avg_per_day,
                "priority_breakdown": priority_breakdown,
                "category_breakdown": category_breakdown,
            }
        )


class ClassifyView(APIView):
    def post(self, request):
        description = request.data.get("description", "").strip()
        if not description:
            return Response(
                {"error": "description is required"}, status=status.HTTP_400_BAD_REQUEST
            )
        result = classify_ticket(description)
        return Response(result, status=status.HTTP_200_OK)
