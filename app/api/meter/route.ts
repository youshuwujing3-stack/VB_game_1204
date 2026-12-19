import { NextResponse } from 'next/server';
import { calculateMatchBalance } from '@/lib/teamPower';

export interface MeterState {
  powerA: number | null;
  powerB: number | null;
  rateA: number;
  rateB: number;
  angle: number;
  hasAnyTeam: boolean;
  arduinoSynced: boolean;
  updatedAt: number;
}

// Arduino UNO R4 WiFi（APモード）の固定IP
const ARDUINO_BASE_URL = process.env.ARDUINO_URL || 'http://192.168.4.1';

const DEFAULT_STATE: MeterState = {
  powerA: null,
  powerB: null,
  rateA: 50,
  rateB: 50,
  angle: 90,
  hasAnyTeam: false,
  arduinoSynced: false,
  updatedAt: Date.now(),
};

const globalForMeter = globalThis as typeof globalThis & {
  __spikeMeterState?: MeterState;
};

function getMeterState(): MeterState {
  if (!globalForMeter.__spikeMeterState) {
    globalForMeter.__spikeMeterState = { ...DEFAULT_STATE };
  }
  return globalForMeter.__spikeMeterState;
}

/**
 * Arduino UNO R4 WiFi（192.168.4.1）へ角度と勝率を即時送信する
 */
async function sendToArduino(angle: number, rateA: number, hasAnyTeam: boolean): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const url = `${ARDUINO_BASE_URL}/meter?angle=${angle}&rateA=${rateA}&active=${hasAnyTeam ? 1 : 0}`;
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  return NextResponse.json(getMeterState(), {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const powerA =
      typeof body.powerA === 'number' && Number.isFinite(body.powerA)
        ? Math.max(0, Math.round(body.powerA))
        : null;
    const powerB =
      typeof body.powerB === 'number' && Number.isFinite(body.powerB)
        ? Math.max(0, Math.round(body.powerB))
        : null;

    const hasAnyTeam =
      typeof body.hasAnyTeam === 'boolean'
        ? body.hasAnyTeam
        : powerA !== null || powerB !== null;

    const computed = calculateMatchBalance(powerA, powerB);
    const angle =
      typeof body.angle === 'number' && Number.isFinite(body.angle)
        ? Math.min(180, Math.max(0, Math.round(body.angle)))
        : computed.angle;
    const rateA =
      typeof body.rateA === 'number' && Number.isFinite(body.rateA)
        ? Math.min(100, Math.max(0, Math.round(body.rateA)))
        : computed.rateA;
    const rateB = 100 - rateA;

    const arduinoSynced = await sendToArduino(angle, rateA, hasAnyTeam);

    const nextState: MeterState = {
      powerA,
      powerB,
      rateA,
      rateB,
      angle,
      hasAnyTeam,
      arduinoSynced,
      updatedAt: Date.now(),
    };

    globalForMeter.__spikeMeterState = nextState;

    return NextResponse.json(nextState, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload' },
      { status: 400 }
    );
  }
}
