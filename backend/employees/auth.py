import base64
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework import exceptions

class DecodedTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        encoded_password = attrs.get("password")
        if encoded_password:
            try:
                # Decode the base64 string back to plaintext
                decoded_bytes = base64.b64decode(encoded_password.encode("utf-8"))
                attrs["password"] = decoded_bytes.decode("utf-8")
            except Exception:
                raise exceptions.AuthenticationFailed("Invalid password encoding.")
        return super().validate(attrs)

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = DecodedTokenObtainPairSerializer
