/** Device kinds the app may ask permission for. Add 'microphone' (and its opener) when needed. */
export type MediaDeviceKind = 'camera';

/** Browser permission state of a device; 'unknown' when the browser can't tell. */
export type MediaPermission = 'granted' | 'denied' | 'prompt' | 'unknown';

/** Why a device couldn't be opened, for a matching message. */
export type MediaDeviceErrorReason =
  | 'notSupported'
  | 'permissionDenied'
  | 'notFound'
  | 'unavailable';

export interface CameraOptions {
  /** A specific camera from `listCameras()`. */
  deviceId?: string;
  /** Which way the camera should face when no `deviceId` is given. */
  facingMode?: 'user' | 'environment';
}
