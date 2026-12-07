import { clamp } from '../engine/math';

export interface SoundChannels {
  fountain: number;
  bubbles: number;
  rain: number;
  tap: number;
}

const AUDIO_BASE = `${import.meta.env.BASE_URL}audio/`;
const FOUNTAIN_AUDIO_URLS = [
  `${AUDIO_BASE}fountain.mp3`,
  `${AUDIO_BASE}fountain-2.mp3`,
  `${AUDIO_BASE}fountain-3.mp3`,
];
const BUBBLE_AUDIO_URLS = [
  `${AUDIO_BASE}bubble-1.mp3`,
  `${AUDIO_BASE}bubble-2.mp3`,
  `${AUDIO_BASE}bubble-3.mp3`,
  `${AUDIO_BASE}bubble-4.mp3`,
];

/**
 * Web Audio API 기반 수조 사운드 엔진.
 * 분수(기본 물소리 3종)와 기포(수면 도달 시 4종 공기 방울 소리)는 실제 MP3 음원을
 * 크로스페이드 랜덤 순환 및 랜덤 배분으로 재생하고, 빗소리·유리 두드리기는 절차적으로 합성한다.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private bubbleGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private fountainBuffers: AudioBuffer[] = [];
  private activeFountainSources = new Set<AudioBufferSourceNode>();
  private activeFountainGains = new Set<GainNode>();
  private fountainRotationTimer: number | null = null;
  private lastFountainIndex = -1;
  private fountainLoopRunning = false;
  private bubbleBuffers: AudioBuffer[] = [];
  private lastBubbleIndex = -1;
  private audioAssetsLoading = false;
  private disposed = false;

  private activeSources: AudioScheduledSourceNode[] = [];
  private nextBubblePopTime = 0;

  private unlocked = false;
  private backgroundSuspended = false;
  private muted = false;
  private rainActive = false;
  private channels: SoundChannels = {
    fountain: 0.45,
    bubbles: 0.5,
    rain: 0.55,
    tap: 0.35,
  };

  private onStateChange?: (running: boolean) => void;

  constructor(onStateChange?: (running: boolean) => void) {
    this.onStateChange = onStateChange;
  }

  public isRunning(): boolean {
    return !this.backgroundSuspended && this.ctx?.state === 'running';
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public setMasterMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  public setChannelVolumes(channels: SoundChannels): void {
    this.channels = {
      fountain: clamp(channels.fountain, 0, 1),
      bubbles: clamp(channels.bubbles, 0, 1),
      rain: clamp(channels.rain, 0, 1),
      tap: clamp(channels.tap, 0, 1),
    };
    this.applyGains();
  }

  public setRainActive(active: boolean): void {
    this.rainActive = active;
    this.applyGains();
  }

  /**
   * 앱이 백그라운드(홈화면/라이브 배경화면/다른 앱)로 이동할 때 즉시 무음화하고 AudioContext를 일시중지한다.
   */
  public suspendForBackground(): void {
    this.backgroundSuspended = true;
    this.clearFountainPlayback();
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0, now);
      }
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    }
    this.onStateChange?.(false);
  }

  /**
   * 첫 사용자 제스처에서 AudioContext를 생성·해제하고 MP3 음원 및 오디오 그래프를 초기화한다.
   */
  public async unlockAndResume(): Promise<boolean> {
    if (
      this.backgroundSuspended ||
      (typeof document !== 'undefined' && document.visibilityState === 'hidden')
    ) {
      return false;
    }
    this.unlocked = true;
    this.disposed = false;
    try {
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtor) {
          this.onStateChange?.(false);
          return false;
        }
        this.ctx = new AudioCtor();
        this.setupGraph(this.ctx);
      }

      if (this.ctx.state !== 'running') {
        await this.ctx.resume();
      }
      if (
        this.backgroundSuspended ||
        (typeof document !== 'undefined' && document.visibilityState === 'hidden')
      ) {
        this.suspendForBackground();
        return false;
      }
      this.applyGains();
      void this.loadAudioAssets(this.ctx);
      if (
        this.fountainBuffers.length > 0 &&
        (!this.fountainLoopRunning || this.activeFountainSources.size === 0)
      ) {
        this.startFountainRotation(this.ctx);
      }
      const running = !this.backgroundSuspended && this.ctx.state === 'running';
      this.onStateChange?.(running);
      return running;
    } catch {
      this.onStateChange?.(false);
      return false;
    }
  }

  /**
   * 화면 복귀(visibilitychange -> visible 또는 앱 포그라운드 복귀) 시 중단된 AudioContext를 재개한다.
   */
  public async handleVisibilityResume(): Promise<void> {
    this.backgroundSuspended = false;
    if (
      this.disposed ||
      !this.unlocked ||
      !this.ctx ||
      (typeof document !== 'undefined' && document.visibilityState === 'hidden')
    ) {
      return;
    }
    try {
      if (this.ctx.state !== 'running') {
        await this.ctx.resume();
      }
      if (
        this.disposed ||
        this.backgroundSuspended ||
        (typeof document !== 'undefined' && document.visibilityState === 'hidden')
      ) {
        return;
      }
      this.applyGains();
      if (
        this.fountainBuffers.length > 0 &&
        (!this.fountainLoopRunning || this.activeFountainSources.size === 0)
      ) {
        this.startFountainRotation(this.ctx);
      }
      this.onStateChange?.(!this.backgroundSuspended && this.ctx.state === 'running');
    } catch {
      // 자동재생 제한 등 일시적 실패는 무시
    }
  }

  /**
   * 유리 두드리기 시 짧고 부드러운 수조 유리 "톡" 공명음을 재생한다.
   */
  public playGlassTap(): void {
    if (
      this.backgroundSuspended ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      this.muted ||
      this.channels.tap <= 0.01
    ) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const tapGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(510, now);
    osc1.frequency.exponentialRampToValueAtTime(340, now + 0.065);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1140, now);
    osc2.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    osc2Gain.gain.value = 0.35;

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(580, now);
    filter.Q.setValueAtTime(1.6, now);

    const peak = 0.055 * this.channels.tap;
    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(peak, now + 0.004);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(tapGain);
    tapGain.connect(this.masterGain ?? ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.095);
    osc2.stop(now + 0.095);
  }

  /**
   * 상승 기포가 수면에 닿는 순간에만 호출되며, 긴 쿨다운으로 빈도를 낮춰 4종 공기 방울 소리를 랜덤 재생한다.
   */
  public playSurfaceBubblePop(_radius = 2.5): void {
    if (
      this.backgroundSuspended ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.bubbleGain ||
      this.muted ||
      this.channels.bubbles <= 0.01 ||
      this.bubbleBuffers.length === 0
    ) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now < this.nextBubblePopTime) {
      return;
    }

    const count = this.bubbleBuffers.length;
    let idx = 0;
    if (count > 1) {
      idx = Math.floor(Math.random() * count);
      if (idx === this.lastBubbleIndex) {
        idx = (idx + 1 + Math.floor(Math.random() * (count - 1))) % count;
      }
    }
    this.lastBubbleIndex = idx;

    const chosen = this.bubbleBuffers[idx];
    const cooldown = Math.max(chosen.duration + 2.5, 4.5 + Math.random() * 2.5);
    this.nextBubblePopTime = now + cooldown;

    const src = ctx.createBufferSource();
    src.buffer = chosen;
    src.playbackRate.value = 0.96 + Math.random() * 0.08;

    const hitGain = ctx.createGain();
    hitGain.gain.value = 0.85 + Math.random() * 0.2;

    src.connect(hitGain);
    hitGain.connect(this.bubbleGain);
    src.start(now);
  }

  private clearFountainPlayback(): void {
    if (this.fountainRotationTimer !== null) {
      window.clearTimeout(this.fountainRotationTimer);
      this.fountainRotationTimer = null;
    }
    this.fountainLoopRunning = false;
    for (const src of this.activeFountainSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // 이미 정지된 노드 무시
      }
    }
    this.activeFountainSources.clear();
    for (const g of this.activeFountainGains) {
      try {
        g.disconnect();
      } catch {
        // 이미 해제된 노드 무시
      }
    }
    this.activeFountainGains.clear();
  }

  public dispose(): void {
    this.disposed = true;
    this.nextBubblePopTime = 0;
    this.audioAssetsLoading = false;
    this.lastBubbleIndex = -1;
    this.lastFountainIndex = -1;
    this.clearFountainPlayback();

    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // 이미 정지된 노드 무시
      }
    }
    this.activeSources = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.noiseBuffer = null;
    this.fountainBuffers = [];
    this.bubbleBuffers = [];
    this.masterGain = null;
    this.fountainGain = null;
    this.bubbleGain = null;
    this.rainGain = null;
  }

  private setupGraph(ctx: AudioContext): void {
    this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 3);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted || this.backgroundSuspended ? 0 : 1;
    this.masterGain.connect(ctx.destination);

    // 1. 분수(기본 물소리) 채널
    this.fountainGain = ctx.createGain();
    this.fountainGain.gain.value = 0;
    this.fountainGain.connect(this.masterGain);

    // 2. 공기 방울(물방울) 채널
    this.bubbleGain = ctx.createGain();
    this.bubbleGain.gain.value = 0;
    this.bubbleGain.connect(this.masterGain);

    // 3. 빗소리 채널 (비 표시 중일 때만 페이드인, 평상시 게인 0)
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;

    const rainMod = ctx.createGain();
    rainMod.gain.value = 0.85;
    const rainLfo = ctx.createOscillator();
    rainLfo.type = 'sine';
    rainLfo.frequency.value = 0.13;
    const rainLfoDepth = ctx.createGain();
    rainLfoDepth.gain.value = 0.12;
    rainLfo.connect(rainLfoDepth);
    rainLfoDepth.connect(rainMod.gain);
    rainLfo.start();
    this.activeSources.push(rainLfo);

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;

    const rBp1 = ctx.createBiquadFilter();
    rBp1.type = 'bandpass';
    rBp1.frequency.value = 620;
    rBp1.Q.value = 0.85;

    const rBp2 = ctx.createBiquadFilter();
    rBp2.type = 'bandpass';
    rBp2.frequency.value = 1420;
    rBp2.Q.value = 1.15;

    const rBp2Gain = ctx.createGain();
    rBp2Gain.gain.value = 0.45;

    rainSrc.connect(rBp1);
    rainSrc.connect(rBp2);
    rBp1.connect(rainMod);
    rBp2.connect(rBp2Gain);
    rBp2Gain.connect(rainMod);
    rainMod.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();
    this.activeSources.push(rainSrc);

    ctx.onstatechange = () => {
      this.onStateChange?.(!this.backgroundSuspended && ctx.state === 'running');
    };
  }

  private async loadAudioAssets(ctx: AudioContext): Promise<void> {
    if (this.audioAssetsLoading) return;
    if (
      this.fountainBuffers.length > 0 &&
      this.bubbleBuffers.length === BUBBLE_AUDIO_URLS.length
    ) {
      return;
    }

    this.audioAssetsLoading = true;
    try {
      const fetchAndDecode = async (url: string): Promise<AudioBuffer | null> => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const arr = await res.arrayBuffer();
          if (this.disposed || this.ctx !== ctx) return null;
          return await ctx.decodeAudioData(arr);
        } catch {
          return null;
        }
      };

      const needsFountain = this.fountainBuffers.length === 0;
      const needsBubbles = this.bubbleBuffers.length === 0;

      const [fountainDecodedList, bubbleDecodedList] = await Promise.all([
        needsFountain
          ? Promise.all(FOUNTAIN_AUDIO_URLS.map((u) => fetchAndDecode(u)))
          : Promise.resolve([]),
        needsBubbles
          ? Promise.all(BUBBLE_AUDIO_URLS.map((u) => fetchAndDecode(u)))
          : Promise.resolve([]),
      ]);

      if (this.disposed || this.ctx !== ctx) return;

      if (needsFountain && fountainDecodedList.length > 0) {
        const validFountains: AudioBuffer[] = [];
        for (const buf of fountainDecodedList) {
          if (buf) {
            validFountains.push(this.trimEdgePadding(ctx, buf, 0.06));
          }
        }
        if (validFountains.length === 1) {
          this.fountainBuffers = [
            this.makeSeamlessLoopBuffer(ctx, validFountains[0]),
          ];
          if (!this.backgroundSuspended && ctx.state === 'running') {
            this.startFountainRotation(ctx);
          }
        } else if (validFountains.length >= 2) {
          this.fountainBuffers = validFountains;
          if (!this.backgroundSuspended && ctx.state === 'running') {
            this.startFountainRotation(ctx);
          }
        }
      }

      if (needsBubbles && bubbleDecodedList.length > 0) {
        const trimmed: AudioBuffer[] = [];
        for (const buf of bubbleDecodedList) {
          if (buf) {
            trimmed.push(this.trimEdgePadding(ctx, buf, 0.04));
          }
        }
        if (trimmed.length > 0) {
          this.bubbleBuffers = trimmed;
        }
      }
    } finally {
      this.audioAssetsLoading = false;
    }
  }

  private startFountainRotation(ctx: AudioContext): void {
    if (
      this.disposed ||
      this.backgroundSuspended ||
      this.ctx !== ctx ||
      !this.fountainGain ||
      this.fountainBuffers.length === 0
    ) {
      return;
    }
    this.clearFountainPlayback();
    this.fountainLoopRunning = true;
    this.scheduleNextFountainTrack(ctx, true);
  }

  private scheduleNextFountainTrack(
    ctx: AudioContext,
    isFirstTrack: boolean
  ): void {
    if (
      this.disposed ||
      this.backgroundSuspended ||
      this.ctx !== ctx ||
      !this.fountainGain ||
      this.fountainBuffers.length === 0
    ) {
      this.fountainLoopRunning = false;
      return;
    }
    if (ctx.state !== 'running') {
      this.fountainLoopRunning = false;
      return;
    }

    const count = this.fountainBuffers.length;
    if (count === 1) {
      const trackGain = ctx.createGain();
      trackGain.gain.value = 1;
      trackGain.connect(this.fountainGain);
      const src = ctx.createBufferSource();
      src.buffer = this.fountainBuffers[0];
      src.loop = true;
      src.connect(trackGain);
      this.activeFountainSources.add(src);
      this.activeFountainGains.add(trackGain);
      src.start();
      return;
    }

    let idx = 0;
    if (this.lastFountainIndex < 0) {
      idx = Math.floor(Math.random() * count);
    } else {
      idx =
        (this.lastFountainIndex + 1 + Math.floor(Math.random() * (count - 1))) %
        count;
    }
    this.lastFountainIndex = idx;

    const buf = this.fountainBuffers[idx];
    const now = ctx.currentTime;
    const fadeSec = Math.min(2.4, Math.max(0.6, buf.duration * 0.12));
    const fadeInSec = isFirstTrack ? 0.8 : fadeSec;
    const fadeOutStart = now + Math.max(fadeInSec + 0.5, buf.duration - fadeSec);
    const stopAt = fadeOutStart + fadeSec + 0.06;

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + fadeInSec);
    trackGain.gain.setValueAtTime(1.0, fadeOutStart);
    trackGain.gain.linearRampToValueAtTime(0.0001, fadeOutStart + fadeSec);
    trackGain.connect(this.fountainGain);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = false;
    src.connect(trackGain);

    this.activeFountainSources.add(src);
    this.activeFountainGains.add(trackGain);
    src.onended = () => {
      try {
        src.disconnect();
        trackGain.disconnect();
      } catch {
        // 무시
      }
      this.activeFountainSources.delete(src);
      this.activeFountainGains.delete(trackGain);
    };

    src.start(now);
    src.stop(stopAt);

    const delayMs = Math.max(
      1000,
      Math.round((fadeOutStart - now) * 1000)
    );
    this.fountainRotationTimer = window.setTimeout(() => {
      this.fountainRotationTimer = null;
      this.scheduleNextFountainTrack(ctx, false);
    }, delayMs);
  }

  /**
   * MP3 디코딩 앞뒤 패딩을 잘라내고 꼬리 1.2초를 머리에 equal-power 크로스페이드하여
   * 이음새 없는 무한 루프 AudioBuffer를 생성한다.
   */
  private makeSeamlessLoopBuffer(
    ctx: AudioContext,
    decoded: AudioBuffer
  ): AudioBuffer {
    const sr = decoded.sampleRate;
    const chCount = decoded.numberOfChannels;
    const trimSamples = Math.min(
      Math.floor(sr * 0.06),
      Math.floor(decoded.length * 0.08)
    );
    const usableLen = decoded.length - trimSamples * 2;
    if (usableLen < sr * 2) {
      return decoded;
    }

    const fadeSamples = Math.min(
      Math.floor(sr * 1.2),
      Math.floor(usableLen * 0.15)
    );
    const outLen = usableLen - fadeSamples;
    const outBuf = ctx.createBuffer(chCount, outLen, sr);

    for (let ch = 0; ch < chCount; ch++) {
      const src = decoded.getChannelData(ch);
      const dst = outBuf.getChannelData(ch);

      for (let i = fadeSamples; i < outLen; i++) {
        dst[i] = src[trimSamples + i];
      }

      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const fadeIn = Math.sin(t * Math.PI * 0.5);
        const fadeOut = Math.cos(t * Math.PI * 0.5);
        dst[i] =
          src[trimSamples + i] * fadeIn +
          src[trimSamples + outLen + i] * fadeOut;
      }
    }

    return outBuf;
  }

  /**
   * 원샷 공기 방울 MP3의 앞뒤 디코더 패딩을 제거하고 끝단 클릭 방지 미세 페이드를 적용한다.
   */
  private trimEdgePadding(
    ctx: AudioContext,
    decoded: AudioBuffer,
    padSec = 0.04
  ): AudioBuffer {
    const sr = decoded.sampleRate;
    const chCount = decoded.numberOfChannels;
    const trimSamples = Math.min(
      Math.floor(sr * padSec),
      Math.floor(decoded.length * 0.08)
    );
    const outLen = decoded.length - trimSamples * 2;
    if (outLen < Math.floor(sr * 0.1)) {
      return decoded;
    }

    const outBuf = ctx.createBuffer(chCount, outLen, sr);
    const fadeInSamples = Math.min(Math.floor(sr * 0.002), outLen);
    const fadeOutSamples = Math.min(Math.floor(sr * 0.006), outLen);

    for (let ch = 0; ch < chCount; ch++) {
      const src = decoded.getChannelData(ch);
      const dst = outBuf.getChannelData(ch);
      for (let i = 0; i < outLen; i++) {
        let s = src[trimSamples + i];
        if (i < fadeInSamples) {
          s *= i / fadeInSamples;
        }
        const tailRem = outLen - 1 - i;
        if (tailRem < fadeOutSamples) {
          s *= tailRem / fadeOutSamples;
        }
        dst[i] = s;
      }
    }

    return outBuf;
  }

  private applyGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted || this.backgroundSuspended ? 0 : 1,
        now,
        0.06
      );
    }
    if (this.fountainGain) {
      this.fountainGain.gain.setTargetAtTime(
        this.channels.fountain * 0.55,
        now,
        0.12
      );
    }
    if (this.bubbleGain) {
      this.bubbleGain.gain.setTargetAtTime(
        this.channels.bubbles * 0.65,
        now,
        0.12
      );
    }
    if (this.rainGain) {
      const targetRain = this.rainActive ? this.channels.rain * 0.21 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
    }
  }

  /**
   * 끝과 시작이 매끄럽게 이어지는 핑크 노이즈 루프 버퍼를 생성한다.
   */
  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
      data[i] = clamp(pink, -1, 1);
    }

    // 루프 경계 크로스페이드 처리로 이음새 잡음 제거
    const fadeLen = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      const tailIdx = length - fadeLen + i;
      data[i] = data[i] * t + data[tailIdx] * (1 - t);
    }

    return buffer;
  }
}
