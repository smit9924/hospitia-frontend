import { TestBed } from '@angular/core/testing';
import { MediaDeviceError, MediaDevices } from './media-devices';

describe('MediaDevices', () => {
  let service: MediaDevices;
  const getUserMedia = vi.fn();
  const enumerateDevices = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia, enumerateDevices },
    });
    service = TestBed.inject(MediaDevices);
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
  });

  it('opens the camera facing the requested way, without audio', async () => {
    const stream = { getTracks: () => [] } as unknown as MediaStream;
    getUserMedia.mockResolvedValue(stream);

    await expect(service.openCamera({ facingMode: 'environment' })).resolves.toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
  });

  it.each([
    ['NotAllowedError', 'permissionDenied'],
    ['NotFoundError', 'notFound'],
    ['NotReadableError', 'unavailable'],
  ])('reports %s as %s', async (name, reason) => {
    getUserMedia.mockRejectedValue(new DOMException('denied', name));

    await expect(service.openCamera()).rejects.toMatchObject({ reason });
  });

  it('reports a browser without media devices as not supported', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });

    expect(service.isSupported()).toBe(false);
    await expect(service.openCamera()).rejects.toBeInstanceOf(MediaDeviceError);
  });

  it('lists only cameras and stops every track of a stream', async () => {
    enumerateDevices.mockResolvedValue([
      { kind: 'videoinput', deviceId: 'cam-1' },
      { kind: 'audioinput', deviceId: 'mic-1' },
    ]);
    const stop = vi.fn();

    expect((await service.listCameras()).map((device) => device.deviceId)).toEqual(['cam-1']);
    service.stop({ getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream);
    expect(stop).toHaveBeenCalledTimes(2);
  });
});
