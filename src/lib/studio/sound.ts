// A quiet breeze with distant, slowly beating notes. No audio resources are
// loaded and no AudioContext exists until the listener asks for sound.
export function roomTone() {
  const audio = new AudioContext();
  const volume = audio.createGain();
  volume.gain.value = 0;
  volume.connect(audio.destination);

  const air = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate);
  const noise = air.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = air;
  source.loop = true;
  const wind = audio.createBiquadFilter();
  wind.type = "lowpass";
  wind.frequency.value = 465;
  source.connect(wind).connect(volume);
  source.start();
  [146.83, 220, 293.66, 369.99, 440.4].forEach((frequency, i) => {
    const tone = audio.createOscillator();
    tone.frequency.value = frequency;
    const breath = audio.createOscillator();
    breath.frequency.value = 0.047 + i * 0.013;
    const depth = audio.createGain();
    depth.gain.value = 0.036 / (i + 1);
    const level = audio.createGain();
    level.gain.value = depth.gain.value;
    breath.connect(depth).connect(level.gain);
    tone.connect(level).connect(volume);
    tone.start();
    breath.start();
  });
  volume.gain.setTargetAtTime(0.16, audio.currentTime, 0.35);
  return {
    async play() {
      await audio.resume();
    },
    pause() {
      void audio.suspend();
    },
    stop() {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.024);
      setTimeout(() => void audio.close(), 160);
    },
  };
}
