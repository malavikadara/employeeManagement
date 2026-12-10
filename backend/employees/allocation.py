from rest_framework import serializers
from django.db.models import Sum
from .models import Allocation


class AllocationSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.name", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = Allocation
        fields = "__all__"

    def validate(self, attrs):
        employee = attrs.get("employee", getattr(self.instance, "employee", None))
        percentage = attrs.get("allocation_percentage", getattr(self.instance, "allocation_percentage", 0))
        is_active = attrs.get("is_active", getattr(self.instance, "is_active", True))
        if employee and is_active:
            existing = Allocation.objects.filter(employee=employee, is_active=True)
            if self.instance:
                existing = existing.exclude(pk=self.instance.pk)
            current_total = existing.aggregate(total=Sum("allocation_percentage"))["total"] or 0
            if current_total + percentage > 100:
                raise serializers.ValidationError(
                    {"allocation_percentage": "An employee's active allocation cannot exceed 100%."}
                )
        return attrs