from django.contrib import admin
from .models import Department, Employee, Project, Allocation, Skills, EmployeeSkill, Leave

@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "created_at")
    search_fields = ("name",)

@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display=("id","name","email","salary","department","status")
    list_filter = ("status", "department")
    search_fields = ("name", "email")

admin.site.register(Project)
admin.site.register(Allocation)
admin.site.register(Skills)
admin.site.register(EmployeeSkill)
admin.site.register(Leave)

