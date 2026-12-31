/** What a stored media file is for; decides the allowed file types (booking service `MediaCategory`). */
export enum MediaCategory {
  GUEST_PHOTO = 'guest_photo',
  ID_PROOF = 'id_proof',
}

/** How a media file reached the system (booking service `MediaSource`). */
export enum MediaSource {
  CAMERA = 'camera',
  UPLOAD = 'upload',
}

/** Lifecycle of a media file (booking service `MediaStatus`). */
export enum MediaStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  REPLACED = 'replaced',
  DELETED = 'deleted',
}

/** Role of a media file for a booking guest (booking service `GuestMediaType`). */
export enum GuestMediaType {
  GUEST_PHOTO = 'guest_photo',
  ID_PROOF_FRONT = 'id_proof_front',
  ID_PROOF_BACK = 'id_proof_back',
}
