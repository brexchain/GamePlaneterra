import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type GyroPermissionState = 'idle' | 'granted' | 'denied' | 'unsupported';

export interface MobileFlightGyroState {
  supported: boolean;
  enabled: boolean;
  permission: GyroPermissionState;
  orientationMode: 'portrait' | 'landscape';
  steer: number;
  pitch: number;
  bankDeg: number;
  pitchDeg: number;
  statusNote: string | null;
  toggleGyro: () => Promise<void>;
  recenter: () => void;
  disable: () => void;
}

interface UseMobileFlightGyroOptions {
  active: boolean;
  paused: boolean;
  defaultEnabled?: boolean;
  onGyroInput: (input: { steer: number; pitch: number }) => void;
}

export async function requestFlightGyroPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return 'unsupported';
  }
  const DevOrient = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof DevOrient?.requestPermission === 'function') {
    try {
      const res = (await DevOrient.requestPermission()) as string;
      return res === 'denied' ? 'denied' : 'granted';
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}

// Pre-allocated math objects to avoid GC churn on 60Hz sensor events
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _qScreen = new THREE.Quaternion();
const _qCamMount = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _worldUp = new THREE.Vector3(0, 1, 0);
const _upLocal = new THREE.Vector3();

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function getScreenOrientationAngleRad(): number {
  if (typeof window === 'undefined') return 0;
  const rawAngle =
    typeof window.screen?.orientation?.angle === 'number'
      ? window.screen.orientation.angle
      : typeof (window as unknown as { orientation?: number }).orientation === 'number'
        ? Number((window as unknown as { orientation?: number }).orientation)
        : 0;
  return rawAngle * DEG2RAD;
}

function getViewportOrientationMode(): 'portrait' | 'landscape' {
  if (typeof window === 'undefined') return 'portrait';
  if (typeof window.screen?.orientation?.type === 'string') {
    return window.screen.orientation.type.startsWith('landscape')
      ? 'landscape'
      : 'portrait';
  }
  return window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
}

function wrapAngleRad(rad: number): number {
  let r = rad;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function mapTiltToAxis(deg: number, deadzoneDeg: number, maxDeg: number): number {
  const abs = Math.abs(deg);
  if (abs <= deadzoneDeg) return 0;
  const t = Math.min(1, (abs - deadzoneDeg) / Math.max(1, maxDeg - deadzoneDeg));
  // Smooth blend of linear + quadratic curve for fine center precision & crisp full turns
  const curved = t * (0.45 + 0.55 * t);
  return Math.sign(deg) * curved;
}

export function useMobileFlightGyro({
  active,
  paused,
  defaultEnabled = false,
  onGyroInput,
}: UseMobileFlightGyroOptions): MobileFlightGyroState {
  const hasDeviceOrientation =
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

  const [enabled, setEnabled] = useState(() => Boolean(defaultEnabled && active && hasDeviceOrientation));
  const autoStartAppliedRef = useRef(false);
  const manualToggleRef = useRef(false);
  const [permission, setPermission] = useState<GyroPermissionState>(
    hasDeviceOrientation ? 'idle' : 'unsupported'
  );
  const [orientationMode, setOrientationMode] = useState<'portrait' | 'landscape'>(
    getViewportOrientationMode
  );
  const [telemetry, setTelemetry] = useState<{
    steer: number;
    pitch: number;
    bankDeg: number;
    pitchDeg: number;
  }>({ steer: 0, pitch: 0, bankDeg: 0, pitchDeg: 0 });
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const onInputRef = useRef(onGyroInput);
  onInputRef.current = onGyroInput;

  const activeRef = useRef(active);
  activeRef.current = active;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const neutralRef = useRef<{ bankRad: number; pitchRad: number } | null>(null);
  const smoothRef = useRef<{ steer: number; pitch: number }>({ steer: 0, pitch: 0 });
  const gotSampleRef = useRef(false);
  const rezeroTimerRef = useRef<number | null>(null);

  const resetInputs = useCallback(() => {
    smoothRef.current = { steer: 0, pitch: 0 };
    setTelemetry({ steer: 0, pitch: 0, bankDeg: 0, pitchDeg: 0 });
    onInputRef.current({ steer: 0, pitch: 0 });
  }, []);

  const disable = useCallback(() => {
    setEnabled(false);
    setStatusNote(null);
    neutralRef.current = null;
    gotSampleRef.current = false;
    resetInputs();
  }, [resetInputs]);

  const recenter = useCallback(() => {
    neutralRef.current = null;
    smoothRef.current = { steer: 0, pitch: 0 };
    setTelemetry({ steer: 0, pitch: 0, bankDeg: 0, pitchDeg: 0 });
    onInputRef.current({ steer: 0, pitch: 0 });
  }, []);

  const toggleGyro = useCallback(async () => {
    if (enabled) {
      disable();
      return;
    }
    if (!hasDeviceOrientation) {
      setPermission('unsupported');
      setStatusNote('Motion sensors unavailable in this browser');
      return;
    }

    setStatusNote(null);

    // iOS 13+ requires explicit permission requested synchronously from user tap
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const res = (await DevOrient.requestPermission()) as string;
        if (res === 'denied') {
          setPermission('denied');
          setStatusNote('Allow Motion & Orientation access to steer by tilt');
          return;
        }
      } catch {
        setPermission('denied');
        setStatusNote('Motion permission was blocked or requires HTTPS');
        return;
      }
    }

    manualToggleRef.current = true;
    setPermission('granted');
    neutralRef.current = null;
    gotSampleRef.current = false;
    setOrientationMode(getViewportOrientationMode());
    setEnabled(true);
  }, [disable, enabled, hasDeviceOrientation]);

  // Auto-enable gyroscope when entering GTAiroplane 6 if requested
  useEffect(() => {
    if (!active) {
      autoStartAppliedRef.current = false;
      manualToggleRef.current = false;
      if (enabled) {
        disable();
      }
      return;
    }
    if (defaultEnabled && hasDeviceOrientation && !autoStartAppliedRef.current) {
      autoStartAppliedRef.current = true;
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DevOrient?.requestPermission === 'function') {
        void DevOrient.requestPermission()
          .then((res) => {
            if ((res as string) !== 'denied') {
              setPermission('granted');
              neutralRef.current = null;
              gotSampleRef.current = false;
              setOrientationMode(getViewportOrientationMode());
              setEnabled(true);
            } else {
              setPermission('denied');
              setStatusNote('Allow Motion & Orientation access to steer by tilt');
            }
          })
          .catch(() => {
            // Permission may require direct tap inside Gyro button on iOS Safari
            setStatusNote('Tap Gyro button to enable phone tilt steering');
          });
      } else {
        setPermission('granted');
        neutralRef.current = null;
        gotSampleRef.current = false;
        setOrientationMode(getViewportOrientationMode());
        setEnabled(true);
      }
    }
  }, [active, defaultEnabled, disable, enabled, hasDeviceOrientation]);

  // Zero steering while paused, and re-capture comfortable grip when unpaused
  useEffect(() => {
    if (!enabled) return;
    if (paused) {
      resetInputs();
    } else {
      neutralRef.current = null;
    }
  }, [enabled, paused, resetInputs]);

  // Attach DeviceOrientation + OrientationChange listeners when Gyro is enabled
  useEffect(() => {
    if (!enabled || !active || typeof window === 'undefined') return;

    const isCoarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const noSensorTimeout = window.setTimeout(() => {
      if (!gotSampleRef.current && (isCoarsePointer || manualToggleRef.current)) {
        setStatusNote('No gyroscope signal yet — tilt phone or check sensor permissions');
      }
    }, 1100);

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.beta === null || ev.gamma === null) return;
      gotSampleRef.current = true;
      setStatusNote((prev) => (prev ? null : prev));

      const alphaRad = (ev.alpha ?? 0) * DEG2RAD;
      const betaRad = ev.beta * DEG2RAD;
      const gammaRad = ev.gamma * DEG2RAD;
      const screenAngleRad = getScreenOrientationAngleRad();

      // Standard W3C -> Three.js camera-basis quaternion aligned to current screen orientation
      // Works identically in Portrait (0° / 180°) and Landscape (90° / 270°)
      _euler.set(betaRad, alphaRad, -gammaRad, 'YXZ');
      _quat.setFromEuler(_euler);
      _quat.multiply(_qCamMount);
      _qScreen.setFromAxisAngle(_zAxis, -screenAngleRad);
      _quat.multiply(_qScreen);

      // Transform world gravity UP (0,1,0) into screen-local coordinates (+X right, +Y top, +Z out)
      // Completely immune to compass (alpha) drift and independent of user facing direction
      _upLocal.copy(_worldUp).applyQuaternion(_quat.invert());

      const bankRad = Math.atan2(
        -_upLocal.x,
        Math.max(0.0001, Math.hypot(_upLocal.y, _upLocal.z))
      );
      const pitchRad = Math.atan2(_upLocal.z, _upLocal.y);

      if (!neutralRef.current) {
        neutralRef.current = { bankRad, pitchRad };
      }

      if (!activeRef.current || pausedRef.current) {
        return;
      }

      const dBankDeg = wrapAngleRad(bankRad - neutralRef.current.bankRad) * RAD2DEG;
      // Pull top toward user (-dPitch) -> climb (+pitch); tilt top away (+dPitch) -> descend (-pitch)
      const dPitchDeg = wrapAngleRad(pitchRad - neutralRef.current.pitchRad) * RAD2DEG;

      const rawSteer = mapTiltToAxis(dBankDeg, 4.0, 34.0);
      const rawPitch = mapTiltToAxis(-dPitchDeg, 5.0, 32.0);

      // Low-pass filter for crisp yet jitter-free wing control
      const alphaSmooth = 0.28;
      const nextSteer =
        Math.abs(rawSteer) < 0.001 && Math.abs(smoothRef.current.steer) < 0.02
          ? 0
          : smoothRef.current.steer + (rawSteer - smoothRef.current.steer) * alphaSmooth;
      const nextPitch =
        Math.abs(rawPitch) < 0.001 && Math.abs(smoothRef.current.pitch) < 0.02
          ? 0
          : smoothRef.current.pitch + (rawPitch - smoothRef.current.pitch) * alphaSmooth;

      smoothRef.current = { steer: nextSteer, pitch: nextPitch };
      setTelemetry({
        steer: nextSteer,
        pitch: nextPitch,
        bankDeg: dBankDeg,
        pitchDeg: -dPitchDeg,
      });
      onInputRef.current({ steer: nextSteer, pitch: nextPitch });
    };

    const handleScreenChange = () => {
      setOrientationMode(getViewportOrientationMode());
      // Allow browser orientation angle to settle before capturing the new portrait/landscape neutral grip
      if (rezeroTimerRef.current !== null) {
        window.clearTimeout(rezeroTimerRef.current);
      }
      neutralRef.current = null;
      smoothRef.current = { steer: 0, pitch: 0 };
      onInputRef.current({ steer: 0, pitch: 0 });
      rezeroTimerRef.current = window.setTimeout(() => {
        neutralRef.current = null;
        setOrientationMode(getViewportOrientationMode());
      }, 140);
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('orientationchange', handleScreenChange);
    window.addEventListener('resize', handleScreenChange);
    window.screen?.orientation?.addEventListener?.('change', handleScreenChange);

    return () => {
      window.clearTimeout(noSensorTimeout);
      if (rezeroTimerRef.current !== null) {
        window.clearTimeout(rezeroTimerRef.current);
        rezeroTimerRef.current = null;
      }
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('orientationchange', handleScreenChange);
      window.removeEventListener('resize', handleScreenChange);
      window.screen?.orientation?.removeEventListener?.('change', handleScreenChange);
      onInputRef.current({ steer: 0, pitch: 0 });
    };
  }, [active, enabled]);

  return {
    supported: hasDeviceOrientation,
    enabled,
    permission,
    orientationMode,
    steer: telemetry.steer,
    pitch: telemetry.pitch,
    bankDeg: telemetry.bankDeg,
    pitchDeg: telemetry.pitchDeg,
    statusNote,
    toggleGyro,
    recenter,
    disable,
  };
}
