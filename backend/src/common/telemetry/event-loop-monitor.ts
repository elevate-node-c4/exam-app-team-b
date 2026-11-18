import {
  monitorEventLoopDelay,
  type IntervalHistogram,
} from "node:perf_hooks";

export interface EventLoopMetrics {
  meanDelayMs: number;
  maxDelayMs: number;
  p99DelayMs: number;
}

const NS_PER_MS = 1_000_000;

let histogram: IntervalHistogram | null = null;

function nsToMs(nanoseconds: number): number {
  if (!Number.isFinite(nanoseconds) || nanoseconds <= 0) {
    return 0;
  }
  return Number((nanoseconds / NS_PER_MS).toFixed(3));
}

export function enableEventLoopMonitor(): void {
  if (histogram !== null) {
    return;
  }
  histogram = monitorEventLoopDelay({ resolution: 10 });
  histogram.enable();
}

export function disableEventLoopMonitor(): void {
  if (histogram === null) {
    return;
  }
  histogram.disable();
  histogram = null;
}

export function getEventLoopMetrics(): EventLoopMetrics {
  if (histogram === null) {
    return { meanDelayMs: 0, maxDelayMs: 0, p99DelayMs: 0 };
  }
  return {
    meanDelayMs: nsToMs(histogram.mean),
    maxDelayMs: nsToMs(histogram.max),
    p99DelayMs: nsToMs(histogram.percentile(99)),
  };
}
