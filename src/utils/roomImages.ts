import type { RoomImageKey } from "../types/api";

const roomImageAssets: Record<RoomImageKey, string> = {
  ROOM_PLACEHOLDER: "/room-images/room-placeholder.svg",
  PVT_SD: "/room-images/pvt-sd.jpg",
  PVT_ST: "/room-images/pvt-st.jpg",
  PVT_DLX: "/room-images/pvt-dlx.jpg",
  PVT_FAM: "/room-images/pvt-fam.jpg",
  DRM_4M: "/room-images/drm-4m.jpg",
  DRM_6M: "/room-images/drm-6m.jpg",
  DRM_6F: "/room-images/drm-6f.jpg",
  DRM_8M: "/room-images/drm-8m.jpg",
};

export function getRoomImageUrl(imageKey: RoomImageKey): string {
  return roomImageAssets[imageKey];
}
