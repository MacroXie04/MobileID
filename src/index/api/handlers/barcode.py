import logging

from index.repositories.facades import SettingsRepository
from index.services.barcode.engine import generate_barcode
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)


class ActiveProfileAPIView(APIView):
    """Get the active profile info based on user settings"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        logger.info("ActiveProfileAPIView called by user: %s", request.user.username)

        settings = SettingsRepository.get(request.user.id)
        if not settings:
            logger.info("UserBarcodeSettings does not exist")
            logger.info("Returning None for profile_info")
            return Response({"profile_info": None})

        logger.info(
            "User settings found: associate_user_profile_with_barcode=%s, "
            "barcode=%s",
            settings.get("associate_user_profile_with_barcode"),
            settings.get("active_barcode_uuid"),
        )

        active_uuid = settings.get("active_barcode_uuid")
        if settings.get("associate_user_profile_with_barcode") and active_uuid:
            barcode = SettingsRepository.get_active_barcode(request.user.id, settings)

            if barcode and barcode.get("profile_name"):
                logger.info("BarcodeUserProfile found: %s", barcode.get("profile_name"))

                profile_data = {
                    "name": barcode.get("profile_name"),
                    "information_id": barcode.get("profile_info_id"),
                    "has_avatar": bool(barcode.get("profile_avatar")),
                }
                # Add avatar data if exists
                if barcode.get("profile_avatar"):
                    img_data = barcode["profile_avatar"]
                    if not img_data.startswith("data:image"):
                        img_data = f"data:image/png;base64,{img_data}"
                    profile_data["avatar_data"] = img_data

                logger.info("Returning profile data for: %s", profile_data["name"])
                return Response({"profile_info": profile_data})
            else:
                logger.info("BarcodeUserProfile does not exist for selected barcode")

        logger.info("Returning None for profile_info")
        return Response({"profile_info": None})


class GenerateBarcodeAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        result = generate_barcode(request.user)
        http_status = status.HTTP_200_OK

        if result.get("status") == "error":
            message = result.get("message", "")
            if message == "Permission Denied.":
                http_status = status.HTTP_403_FORBIDDEN
            elif "usage limit" in message.lower():
                http_status = status.HTTP_409_CONFLICT
            else:
                http_status = status.HTTP_400_BAD_REQUEST

        return Response(result, status=http_status)
