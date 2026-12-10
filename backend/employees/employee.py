from rest_framework import serializers
from .models import Employee


class EmployeeSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = Employee
        fields = [
            "id", "name", "email", "salary", "department", "department_name",
            "status", "joining_date", "created_at", "updated_at"
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_salary(self, value):
        if value <= 0:
            raise serializers.ValidationError("Salary must be greater than zero.")
        return value