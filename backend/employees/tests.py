from datetime import date
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Allocation, Department, Employee, EmployeeSkill, Leave, Project, Skills
from .allocation import AllocationSerializer
from .employee import EmployeeSerializer
from .leave import LeaveSerializer
from .project import ProjectSerializer

User = get_user_model()


class ModelStrAndConstraintTests(APITestCase):
    def setUp(self):
        self.dept = Department.objects.create(name="Engineering", description="Tech team")
        self.employee = Employee.objects.create(
            name="Jane Doe",
            email="jane.doe@example.com",
            salary=Decimal("95000.00"),
            department=self.dept,
            joining_date=date(2023, 1, 15),
        )
        self.project = Project.objects.create(
            name="Core Platform",
            start_date=date(2023, 2, 1),
            status="ACTIVE",
        )
        self.skill = Skills.objects.create(name="Python")

    def test_model_str_representations(self):
        self.assertEqual(str(self.dept), "Engineering")
        self.assertEqual(str(self.employee), "Jane Doe")
        self.assertEqual(str(self.project), "Core Platform")
        self.assertEqual(str(self.skill), "Python")

        allocation = Allocation.objects.create(
            employee=self.employee,
            project=self.project,
            allocation_percentage=60,
            start_date=date(2023, 2, 1),
        )
        self.assertEqual(str(allocation), "Jane Doe -> Core Platform (60%)")


class SerializerValidationTests(APITestCase):
    def setUp(self):
        self.dept = Department.objects.create(name="Human Resources")
        self.employee = Employee.objects.create(
            name="John Smith",
            email="john.smith@example.com",
            salary=Decimal("60000.00"),
            department=self.dept,
            joining_date=date(2022, 5, 1),
        )
        self.project = Project.objects.create(
            name="Onboarding Portal",
            start_date=date(2023, 1, 1),
            status="ACTIVE",
        )

    def test_employee_salary_validation(self):
        # Salary <= 0 should fail validation
        data = {
            "name": "Invalid Emp",
            "email": "invalid@example.com",
            "salary": "-100.00",
            "department": self.dept.id,
            "joining_date": "2023-01-01",
            "status": "ACTIVE",
        }
        serializer = EmployeeSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("salary", serializer.errors)

    def test_project_date_validation(self):
        # End date preceding start date should fail
        data = {
            "name": "Invalid Project Dates",
            "start_date": "2023-06-01",
            "end_date": "2023-05-01",
            "status": "planned",
        }
        serializer = ProjectSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("end_date", serializer.errors)

    def test_leave_date_validation(self):
        # Leave end date preceding start date should fail
        data = {
            "employee": self.employee.id,
            "start_date": "2023-08-10",
            "end_date": "2023-08-05",
            "reason": "Vacation",
        }
        serializer = LeaveSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("end_date", serializer.errors)

    def test_allocation_percentage_exceeding_hundred_fails(self):
        Allocation.objects.create(
            employee=self.employee,
            project=self.project,
            allocation_percentage=70,
            start_date=date(2023, 1, 1),
            is_active=True,
        )
        another_project = Project.objects.create(
            name="Second Project",
            start_date=date(2023, 1, 1),
        )
        data = {
            "employee": self.employee.id,
            "project": another_project.id,
            "allocation_percentage": 40,  # 70 + 40 = 110%
            "start_date": "2023-01-01",
            "is_active": True,
        }
        serializer = AllocationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("allocation_percentage", serializer.errors)


class EmployeeApiEndpointsTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="adminuser", email="admin@example.com", password="password123")
        self.client.force_authenticate(user=self.user)

        self.dept = Department.objects.create(name="Design")
        self.employee = Employee.objects.create(
            name="Alice Walker",
            email="alice@example.com",
            salary=Decimal("80000.00"),
            department=self.dept,
            joining_date=date(2021, 3, 10),
            status="ACTIVE",
        )

    def test_department_list_includes_annotated_employee_count(self):
        url = reverse("department-list")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get("results", response.data) if isinstance(response.data, dict) else response.data
        dept_data = next((d for d in results if d["id"] == self.dept.id), None)
        self.assertIsNotNone(dept_data)
        self.assertEqual(dept_data["employee_count"], 1)

    def test_create_employee(self):
        url = reverse("employee-list")
        data = {
            "name": "Bob Martin",
            "email": "bob@example.com",
            "salary": "72000.00",
            "department": self.dept.id,
            "joining_date": "2023-04-01",
            "status": "ACTIVE",
        }
        response = self.client.post(url, data=data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["name"], "Bob Martin")
        self.assertEqual(response.data["department_name"], "Design")

    def test_leave_approve_and_reject_actions(self):
        leave = Leave.objects.create(
            employee=self.employee,
            start_date=date(2023, 9, 1),
            end_date=date(2023, 9, 5),
            reason="Personal Leave",
            status="PENDING",
        )

        approve_url = reverse("leave-approve", kwargs={"pk": leave.pk})
        approve_res = self.client.post(approve_url)
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        leave.refresh_from_db()
        self.assertEqual(leave.status, "APPROVED")
        self.assertEqual(leave.reviewed_by, self.user)

        # Approving already approved leave should return bad request
        repeat_approve_res = self.client.post(approve_url)
        self.assertEqual(repeat_approve_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Test reject on a fresh pending leave
        leave_to_reject = Leave.objects.create(
            employee=self.employee,
            start_date=date(2023, 10, 1),
            end_date=date(2023, 10, 3),
            reason="Conference",
            status="PENDING",
        )
        reject_url = reverse("leave-reject", kwargs={"pk": leave_to_reject.pk})
        reject_res = self.client.post(reject_url)
        self.assertEqual(reject_res.status_code, status.HTTP_200_OK)
        leave_to_reject.refresh_from_db()
        self.assertEqual(leave_to_reject.status, "REJECTED")
        self.assertEqual(leave_to_reject.reviewed_by, self.user)

    def test_leave_creation_with_employee_payload(self):
        url = reverse("leave-list")
        data = {
            "employee": self.employee.id,
            "start_date": "2023-11-01",
            "end_date": "2023-11-03",
            "reason": "Medical",
        }
        response = self.client.post(url, data=data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "PENDING")

    def test_dashboard_endpoint_statistics(self):
        # Create active project and pending leave
        Project.objects.create(
            name="Metrics Dashboard",
            start_date=date(2023, 1, 1),
            status="ACTIVE",
        )
        Leave.objects.create(
            employee=self.employee,
            start_date=date(2023, 12, 1),
            end_date=date(2023, 12, 5),
            reason="Vacation",
            status="PENDING",
        )

        url = reverse("dashboard")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_employees"], 1)
        self.assertEqual(response.data["active_employees"], 1)
        self.assertEqual(response.data["total_departments"], 1)
        self.assertEqual(response.data["total_projects"], 1)
        self.assertEqual(response.data["active_projects"], 1)
        self.assertEqual(response.data["pending_leaves"], 1)

    def test_dashboard_unauthenticated_forbidden(self):
        self.client.force_authenticate(user=None)
        url = reverse("dashboard")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
