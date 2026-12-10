from rest_framework import serializers
from .models import Skills, EmployeeSkill


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skills
        fields = "__all__"


class EmployeeSkillSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.name", read_only=True)
    skill_name = serializers.CharField(source="skill.name", read_only=True)

    class Meta:
        model = EmployeeSkill
        fields = "__all__"

    def to_internal_value(self, data):
        data = data.copy() if hasattr(data, "copy") else dict(data)
        if "proficiency" in data and isinstance(data["proficiency"], str):
            data["proficiency"] = data["proficiency"].upper()
        if "skill" in data and isinstance(data["skill"], str) and not data["skill"].isdigit():
            skill_obj = Skills.objects.filter(name__iexact=data["skill"]).first()
            if skill_obj:
                data["skill"] = skill_obj.pk
            else:
                raise serializers.ValidationError({"skill": f"Skill '{data['skill']}' does not exist."})
        return super().to_internal_value(data)