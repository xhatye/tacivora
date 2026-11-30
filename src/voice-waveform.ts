export const waveformSize = 48;

function level(samples: Float32Array, start = 0, end = samples.length) {
  let energy = 0;
  for (let index = start; index < end; index++) {
    energy += samples[index] ** 2;
  }
  const decibels = 10 * Math.log10(energy / (end - start));
  return Math.max(0, Math.min(1, (decibels + 54) / 35));
}

export function summarizeWaveform(samples: Float32Array) {
  return Array.from({length: waveformSize}, (_, index) => {
    const start = Math.floor(samples.length * index / waveformSize);
    const end = Math.floor(samples.length * (index + 1) / waveformSize);
    return level(samples, start, end);
  });
}

export function createMicrophoneMeter() {
  const context = new AudioContext();
  void context.resume().catch(() => {});
  let source: MediaStreamAudioSourceNode | undefined;
  let interval: number | undefined;

  return {
    connect(stream: MediaStream, onLevel: (sample: number) => void) {
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      const samples = new Float32Array(analyser.fftSize);
      source = context.createMediaStreamSource(stream);
      // Leave the analyser disconnected from the speakers.
      source.connect(analyser);
      interval = window.setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        onLevel(level(samples));
      }, 60);
    },
    close() {
      window.clearInterval(interval);
      source?.disconnect();
      if (context.state !== 'closed') void context.close().catch(() => {});
    },
  };
}
