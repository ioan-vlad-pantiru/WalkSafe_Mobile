from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import ListAPIView, CreateAPIView, get_object_or_404, RetrieveAPIView, RetrieveUpdateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.status import HTTP_201_CREATED
import json
import datetime
import requests
from route_backend.app import a_star_module

from .models import Route
from .route_simplifier import simplify_route
from .serializers import RouteListSerializer, PhotoSerializer, RouteSerializer, CreateRouteSerializer


class CreateRouteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CreateRouteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        start_latitude = serializer.validated_data['start_latitude']
        start_longitude = serializer.validated_data['start_longitude']
        end_latitude = serializer.validated_data['end_latitude']
        end_longitude = serializer.validated_data['end_longitude']
        tags = serializer.validated_data.get('tag_ids', [])
        route_backend_tags = ["Nature", "Shadow", "Water", "No Pollution"]
        tag_names = [tag.name for tag in tags if tag.name in route_backend_tags]
        title = serializer.validated_data.get('title', 'Untitled route')

        # Call local A* implementation directly instead of separate FastAPI backend
        a_star_result = a_star_module.a_star(
            (start_latitude, start_longitude),
            (end_latitude, end_longitude),
            1,
            tag_names,
        )

        points = json.dumps(a_star_result['routes'][0]['overview_polyline']['points'])

        simplified_route = simplify_route(points)

        new_route = Route.objects.create(
            user=request.user,
            title=title,
            distance=simplified_route.distance_in_km,
            estimated_time=datetime.timedelta(hours=int(simplified_route.estimated_time.hours),
                                              minutes=int(simplified_route.estimated_time.minutes)),
            maximum_elevation_degree=simplified_route.maximum_elevation_degree,
            description='',
            route=json.dumps([point.model_dump() for point in simplified_route.points]),
            visibility=Route.PRIVATE
        )
        new_route.tags.add(*tags)
        new_route.save()

        route_response = RouteSerializer(new_route, context={"request": request}).data

        return Response(route_response, status=HTTP_201_CREATED)


class RoutesListView(ListAPIView):
    serializer_class = RouteListSerializer
    permission_classes = [IsAuthenticated]


class PublicRoutesListView(RoutesListView):
    def get_queryset(self):
        return Route.objects.filter(visibility='public').order_by('-created_at')


class CurrentUserRoutesListView(RoutesListView):
    def get_queryset(self):
        return Route.objects.filter(user=self.request.user).order_by('-created_at')


class RouteDetailsView(RetrieveUpdateAPIView):
    queryset = Route.objects.all()
    serializer_class = RouteSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    lookup_url_kwarg = 'route_id'

    def get_object(self):
        route = super().get_object()

        if route.visibility == 'public' or self.request.user == route.user:
            return route
        else:
            raise PermissionDenied("You do not have permission to access this route.")

    def perform_update(self, serializer):
        route = self.get_object()
        # Ensure only the owner can update
        if self.request.user != route.user:
            raise PermissionDenied("You do not have permission to edit this route.")
        serializer.save()


class UploadRoutePhotoAPIView(CreateAPIView):
    serializer_class = PhotoSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['route'] = get_object_or_404(Route, id=self.kwargs['route_id'])
        return context

    def perform_create(self, serializer):
        route = self.get_serializer_context()['route']
        if self.request.user != route.user:
            raise PermissionDenied("You do not have permission to upload a photo to this route.")
        serializer.save()
