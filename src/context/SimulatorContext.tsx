import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import {
  GRANDVALIRA_ROUTES,
  interpolateRoute,
  type GeoPoint,
  type SkiRoute,
} from "../lib/grandvaliraRoutes";
import type { LocationPing, PingSource } from "../types";
import { useAuth } from "./AuthContext";

export interface SimLogEntry {
  id: number;
  time: string;
  deviceId: string;
  lat: number;
  lng: number;
  batteryPct: number;
  source: PingSource;
}

interface SimulatorContextValue {
  selectedDeviceId: string;
  setSelectedDeviceId: (id: string) => void;
  routeId: string;
  selectedRoute: SkiRoute;
  smoothPoints: GeoPoint[];
  speedMs: number;
  setSpeedMs: (ms: number) => void;
  isRunning: boolean;
  stepIndex: number;
  simBattery: number;
  logs: SimLogEntry[];
  lastPingSeq: number;
  lastPing: LocationPing | null;
  selectRoute: (nextRouteId: string) => void;
  toggleRun: () => void;
  stopSimulation: () => void;
  resetRoute: () => void;
  emitPing: (
    lat: number,
    lng: number,
    source: PingSource,
    batteryPct?: number,
    accuracyM?: number
  ) => Promise<LocationPing | null>;
}

const SimulatorContext = createContext<SimulatorContextValue | null>(null);

export function SimulatorProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [selectedDeviceId, setSelectedDeviceIdState] = useState<string>("");
  const [routeId, setRouteId] = useState<string>(GRANDVALIRA_ROUTES[0].id);
  const [speedMs, setSpeedMs] = useState<number>(1400);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [simBattery, setSimBattery] = useState<number>(96);
  const [logs, setLogs] = useState<SimLogEntry[]>([]);
  const [lastPingSeq, setLastPingSeq] = useState<number>(0);
  const [lastPing, setLastPing] = useState<LocationPing | null>(null);

  const selectedRoute = useMemo(
    () =>
      GRANDVALIRA_ROUTES.find((r) => r.id === routeId) ?? GRANDVALIRA_ROUTES[0],
    [routeId]
  );

  const smoothPoints = useMemo(
    () => interpolateRoute(selectedRoute.points, 3),
    [selectedRoute]
  );

  const stepRef = useRef(stepIndex);
  stepRef.current = stepIndex;
  const batteryRef = useRef(simBattery);
  batteryRef.current = simBattery;
  const deviceIdRef = useRef(selectedDeviceId);
  deviceIdRef.current = selectedDeviceId;

  // Stop simulation cleanly if user logs out
  useEffect(() => {
    if (!user) {
      setIsRunning(false);
      setSelectedDeviceIdState("");
      setLogs([]);
    }
  }, [user]);

  const setSelectedDeviceId = useCallback((id: string) => {
    if (id !== deviceIdRef.current) {
      setIsRunning(false);
      setSelectedDeviceIdState(id);
    }
  }, []);

  const emitPing = useCallback(
    async (
      lat: number,
      lng: number,
      source: PingSource,
      batteryPct?: number,
      accuracyM = 12
    ): Promise<LocationPing | null> => {
      const targetId = deviceIdRef.current;
      if (!targetId) return null;

      const bat = batteryPct ?? batteryRef.current;
      const res = await api.pings.send({
        deviceId: targetId,
        lat,
        lng,
        accuracyM,
        batteryPct: bat,
        source,
      });

      const created: LocationPing = {
        ...res.ping,
        id: Date.now(),
      };

      setLastPing(created);
      setLastPingSeq((n) => n + 1);
      setLogs((prev) =>
        [
          {
            id: Date.now() + Math.random(),
            time: new Date().toLocaleTimeString("es-ES"),
            deviceId: targetId,
            lat: res.ping.lat,
            lng: res.ping.lng,
            batteryPct: res.ping.batteryPct,
            source: res.ping.source,
          },
          ...prev,
        ].slice(0, 20)
      );

      return created;
    },
    []
  );

  // Persistent background simulation timer across route navigation
  useEffect(() => {
    if (!isRunning || !selectedDeviceId) return;

    const tick = async () => {
      const idx = stepRef.current;
      if (idx >= smoothPoints.length) {
        setIsRunning(false);
        return;
      }

      const pt = smoothPoints[idx];
      const nextBattery = Math.max(
        15,
        batteryRef.current - (idx % 2 === 0 ? 1 : 0)
      );
      setSimBattery(nextBattery);

      try {
        await emitPing(pt.lat, pt.lng, "simulator", nextBattery, 10);
      } catch {
        setIsRunning(false);
        return;
      }

      const nextIdx = idx + 1;
      setStepIndex(nextIdx);
      if (nextIdx >= smoothPoints.length) {
        setIsRunning(false);
      }
    };

    const timer = window.setInterval(() => {
      void tick();
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [isRunning, selectedDeviceId, smoothPoints, speedMs, emitPing]);

  const selectRoute = useCallback((nextRouteId: string) => {
    setIsRunning(false);
    setRouteId(nextRouteId);
    setStepIndex(0);
  }, []);

  const toggleRun = useCallback(() => {
    if (!deviceIdRef.current) return;
    if (stepRef.current >= smoothPoints.length) {
      setStepIndex(0);
    }
    setIsRunning((prev) => !prev);
  }, [smoothPoints.length]);

  const stopSimulation = useCallback(() => {
    setIsRunning(false);
  }, []);

  const resetRoute = useCallback(() => {
    setIsRunning(false);
    setStepIndex(0);
    setSimBattery(96);
  }, []);

  return (
    <SimulatorContext.Provider
      value={{
        selectedDeviceId,
        setSelectedDeviceId,
        routeId,
        selectedRoute,
        smoothPoints,
        speedMs,
        setSpeedMs,
        isRunning,
        stepIndex,
        simBattery,
        logs,
        lastPingSeq,
        lastPing,
        selectRoute,
        toggleRun,
        stopSimulation,
        resetRoute,
        emitPing,
      }}
    >
      {children}
    </SimulatorContext.Provider>
  );
}

export function useSimulator() {
  const ctx = useContext(SimulatorContext);
  if (!ctx) {
    throw new Error("useSimulator debe usarse dentro de SimulatorProvider");
  }
  return ctx;
}

