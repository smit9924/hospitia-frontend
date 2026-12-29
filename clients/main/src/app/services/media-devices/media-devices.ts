import { Injectable } from '@angular/core';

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

/** Thrown when a device can't be opened; `reason` says why. */
export class MediaDeviceError extends Error {
  constructor(readonly reason: MediaDeviceErrorReason) {
    super(`Media device unavailable: ${reason}`);
    this.name = 'MediaDeviceError';
  }
}

export interface CameraOptions {
  /** A specific camera from `listCameras()`. */
  deviceId?: string;
  /** Which way the camera should face when no `deviceId` is given. */
  facingMode?: 'user' | 'environment';
}

/**
 * Access to the user's media devices (camera today). Components ask this
 * service for a stream and always hand it back to `stop()`; they never call
 * `navigator.mediaDevices` themselves. Other devices (e.g. a microphone) are
 * added here as new methods without changing existing callers.
 */
@Injectable({
  providedIn: 'root',
})
export class MediaDevices {
  /** Whether this browser (and page origin) can open devices; HTTPS or localhost is required. */
  isSupported(): boolean {
    return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  }

  /** Current permission for a device kind, without asking the user. */
  async getPermission(kind: MediaDeviceKind): Promise<MediaPermission> {
    try {
      const status = await navigator.permissions.query({ name: kind as PermissionName });
      return status.state;
    } catch {
      return 'unknown';
    }
  }

  /** Cameras the browser reports (labels only appear once permission is granted). */
  async listCameras(): Promise<MediaDeviceInfo[]> {
    if (!this.isSupported()) {
      return [];
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((device) => device.kind === 'videoinput');
  }

  /**
   * Opens a camera (asking for permission if needed).
   *
   * @throws {MediaDeviceError} when the camera can't be opened.
   */
  async openCamera(options: CameraOptions = {}): Promise<MediaStream> {
    if (!this.isSupported()) {
      throw new MediaDeviceError('notSupported');
    }
    const video: MediaTrackConstraints = options.deviceId
      ? { deviceId: { exact: options.deviceId } }
      : { facingMode: { ideal: options.facingMode ?? 'user' } };
    try {
      return await navigator.mediaDevices.getUserMedia({ video, audio: false });
    } catch (error) {
      throw new MediaDeviceError(this.toErrorReason(error));
    }
  }

  /** Releases a stream so the device (and its indicator light) turns off. */
  stop(stream: MediaStream | null): void {
    stream?.getTracks().forEach((track) => track.stop());
  }

  private toErrorReason(error: unknown): MediaDeviceErrorReason {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'permissionDenied';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'notFound';
    }
    return 'unavailable';
  }
}
