from rest_framework import status, viewsets
from .models import Department, Employee, Project, Allocation, Skills, EmployeeSkill, Leave
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db import transaction
from .department import DepartmentSerializer
from .employee import EmployeeSerializer
from .project import ProjectSerializer
from .allocation import AllocationSerializer
from .skill import SkillSerializer, EmployeeSkillSerializer
from .leave import LeaveSerializer
from django.db.models import Count

class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.annotate(
        employee_count=Count("employees")
    ).order_by("id")
    serializer_class = DepartmentSerializer

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.select_related(
        "department"
    ).all()

    serializer_class = EmployeeSerializer

    filterset_fields = ["department", "status"]

    search_fields = ["name", "email", "department__name"]

    ordering_fields = ["name", "joining_date", "salary"]

class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    filterset_fields = ["status"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "start_date", "end_date"]

class AllocationViewSet(viewsets.ModelViewSet):
    queryset = Allocation.objects.select_related("employee", "project").all()
    serializer_class = AllocationSerializer
    filterset_fields = ["employee", "project", "is_active"]

class SkillViewSet(viewsets.ModelViewSet):
    queryset=Skills.objects.all()
    serializer_class=SkillSerializer
    search_fields = ["name"]

class EmployeeSkillViewSet(viewsets.ModelViewSet):
    queryset=EmployeeSkill.objects.select_related("employee","skill").all()
    serializer_class=EmployeeSkillSerializer
    filterset_fields = ["employee", "skill", "proficiency"]

class LeaveViewSet(viewsets.ModelViewSet):
    queryset = Leave.objects.select_related("employee", "reviewed_by").all()
    serializer_class = LeaveSerializer

    def perform_create(self, serializer):
        employee = None
        emp_id = self.request.data.get("employee") or self.request.data.get("employee_id")
        if emp_id:
            try:
                employee = Employee.objects.get(id=emp_id)
            except (Employee.DoesNotExist, ValueError):
                raise ValidationError({"employee": "Invalid employee ID provided."})
        elif hasattr(self.request.user, "employee"):
            employee = self.request.user.employee
        else:
            employee = Employee.objects.filter(user=self.request.user).first() if hasattr(Employee, "user") else None
            if not employee and self.request.user.email:
                employee = Employee.objects.filter(email=self.request.user.email).first()

        if not employee:
            raise ValidationError(
                {"employee": "Could not determine employee profile. Please provide an 'employee' ID."}
            )

        serializer.save(employee=employee)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def approve(self, request, pk=None):
        leave = self.get_object()
        if leave.status != "PENDING":
            return Response(
                {"detail": "Only pending leaves can be approved."},
                status=status.HTTP_400_BAD_REQUEST
            )
        leave.status = "APPROVED"
        leave.reviewed_by = request.user
        leave.save(update_fields=["status", "reviewed_by"])
        return Response(self.get_serializer(leave).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def reject(self, request, pk=None):
        leave = self.get_object()
        if leave.status != "PENDING":
            return Response(
                {"detail": "Only pending leaves can be rejected."},
                status=status.HTTP_400_BAD_REQUEST
            )
        leave.status = "REJECTED"
        leave.reviewed_by = request.user
        leave.save(update_fields=["status", "reviewed_by"])
        return Response(self.get_serializer(leave).data)



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard(request):
    return Response({
        "total_employees":Employee.objects.count(),
        "active_employees": Employee.objects.filter(status="ACTIVE").count(),
        "total_departments": Department.objects.count(),
        "total_projects": Project.objects.count(),
        "active_projects": Project.objects.filter(status="ACTIVE").count(),
        "pending_leaves": Leave.objects.filter(status="PENDING").count(),

    })
