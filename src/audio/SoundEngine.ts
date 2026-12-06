import { clamp } from '../engine/math';

export interface SoundChannels {
  fountain: number;
  bubbles: number;
  rain: number;
}

/**
 * Web Audio API 기반 절차적 수조 사운드 엔진.
 * 분수, 기포, 빗소리(비 표시 시에만 활성), 유리 두드리기 소리를 부드러운 필터와
 * 느린 볼륨 모듈레이션으로 합성해 거친 화이트 노이즈 느낌을 배제한다.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private bubbleAmbientGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private bubbleIntervalId: number | null = null;

  private unlocked = false;
  private muted = false;
  private rainActive = false;
  private channels: SoundChannels = {
    fountain: 0.45,
    bubbles: 0.5,
    rain: 0.55,
  };

  private onStateChange?: (running: boolean) => void;

  constructor(onStateChange?: (running: boolean) => void) {
    this.onStateChange = onStateChange;
  }

  public isRunning(): boolean {
    return this.ctx?.state === 'running';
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
    };
    this.applyGains();
  }

  public setRainActive(active: boolean): void {
    this.rainActive = active;
    this.applyGains();
  }

  /**
   * 첫 사용자 제스처에서 AudioContext를 생성·해제하고 루프 노드를 연결한다.
   */
  public async unlockAndResume(): Promise<boolean> {
    this.unlocked = true;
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
      this.applyGains();
      const running = this.ctx.state === 'running';
      this.onStateChange?.(running);
      return running;
    } catch {
      this.onStateChange?.(false);
      return false;
    }
  }

  /**
   * 화면 복귀(visibilitychange -> visible) 시 중단된 AudioContext를 재개한다.
   */
  public async handleVisibilityResume(): Promise<void> {
    if (!this.unlocked || !this.ctx) return;
    try {
      if (this.ctx.state !== 'running') {
        await this.ctx.resume();
      }
      this.applyGains();
      this.onStateChange?.(this.ctx.state === 'running');
    } catch {
      // 자동재생 제한 등 일시적 실패는 무시
    }
  }

  /**
   * 유리 두드리기 시 짧고 부드러운 수조 유리 "톡" 공명음을 재생한다.
   */
  public playGlassTap(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const tapGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(510, now);
    osc1.frequency.exponentialRampToValueAtTime(340, now + 0.065);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1140, now);
    osc2.frequency.exponentialRampToValueAtTime(760, now + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.Q.setValueAtTime(1.8, now);

    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(tapGain);
    tapGain.connect(this.masterGain ?? ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.095);
    osc2.stop(now + 0.095);
  }

  public dispose(): void {
    if (this.bubbleIntervalId !== null) {
      window.clearInterval(this.bubbleIntervalId);
      this.bubbleIntervalId = null;
    }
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
    this.masterGain = null;
    this.fountainGain = null;
    this.bubbleAmbientGain = null;
    this.rainGain = null;
  }

  private setupGraph(ctx: AudioContext): void {
    this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 3);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(ctx.destination);

    // 1. 분수 물줄기 채널 (밴드패스 2중 필터 + 느린 LFO 모듈레이션)
    this.fountainGain = ctx.createGain();
    this.fountainGain.gain.value = 0;

    const fountainMod = ctx.createGain();
    fountainMod.gain.value = 0.82;
    const fountainLfo = ctx.createOscillator();
    fountainLfo.type = 'sine';
    fountainLfo.frequency.value = 0.19;
    const fountainLfoDepth = ctx.createGain();
    fountainLfoDepth.gain.value = 0.14;
    fountainLfo.connect(fountainLfoDepth);
    fountainLfoDepth.connect(fountainMod.gain);
    fountainLfo.start();
    this.activeSources.push(fountainLfo);

    const fountainSrc = ctx.createBufferSource();
    fountainSrc.buffer = this.noiseBuffer;
    fountainSrc.loop = true;

    const fBp1 = ctx.createBiquadFilter();
    fBp1.type = 'bandpass';
    fBp1.frequency.value = 860;
    fBp1.Q.value = 1.35;

    const fBp2 = ctx.createBiquadFilter();
    fBp2.type = 'bandpass';
    fBp2.frequency.value = 2050;
    fBp2.Q.value = 2.1;

    const fBp2Gain = ctx.createGain();
    fBp2Gain.gain.value = 0.42;

    fountainSrc.connect(fBp1);
    fountainSrc.connect(fBp2);
    fBp1.connect(fountainMod);
    fBp2.connect(fBp2Gain);
    fBp2Gain.connect(fountainMod);
    fountainMod.connect(this.fountainGain);
    this.fountainGain.connect(this.masterGain);
    fountainSrc.start();
    this.activeSources.push(fountainSrc);

    // 2. 기포 채널 (잔잔한 수중 저역 앰비언스 + 절차적 기포 보글음)
    this.bubbleAmbientGain = ctx.createGain();
    this.bubbleAmbientGain.gain.value = 0;

    const bubbleSrc = ctx.createBufferSource();
    bubbleSrc.buffer = this.noiseBuffer;
    bubbleSrc.loop = true;

    const bLp = ctx.createBiquadFilter();
    bLp.type = 'lowpass';
    bLp.frequency.value = 310;
    bLp.Q.value = 0.7;

    bubbleSrc.connect(bLp);
    bLp.connect(this.bubbleAmbientGain);
    this.bubbleAmbientGain.connect(this.masterGain);
    bubbleSrc.start();
    this.activeSources.push(bubbleSrc);

    this.bubbleIntervalId = window.setInterval(() => {
      if (
        !this.ctx ||
        this.ctx.state !== 'running' ||
        this.muted ||
        this.channels.bubbles <= 0.01
      ) {
        return;
      }
      if (Math.random() < 0.72) {
        this.triggerBubblePop();
      }
    }, 520);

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
      this.onStateChange?.(ctx.state === 'running');
    };
  }

  private triggerBubblePop(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const startFreq = 240 + Math.random() * 190;
    const endFreq = startFreq * (1.7 + Math.random() * 0.55);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.085);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(860, now);

    const peak = 0.036 * this.channels.bubbles;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  private applyGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.06);
    }
    if (this.fountainGain) {
      this.fountainGain.gain.setTargetAtTime(
        this.channels.fountain * 0.15,
        now,
        0.12
      );
    }
    if (this.bubbleAmbientGain) {
      this.bubbleAmbientGain.gain.setTargetAtTime(
        this.channels.bubbles * 0.12,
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
