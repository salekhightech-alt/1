# Native GITI engine integration — implementation contract

## Goal

The long-term target is one DSP source shared by the Windows VST3 and the website's WebAssembly/AudioWorklet runtime. The website preview in v3 is explicitly temporary and is not the native engine.

## Source modules to isolate

- `Synth/SynthEngine` / `SynthVoice`
- `Oscillators/WavetableOscillator` and shared wavetable
- `Filters/StateVariableFilter` and filter routing
- `Modulation/LFO` and `Modulation/ModMatrix`
- `Sequencer/StepSequencer` / `Arpeggiator`
- effect processors: delay, chorus, reverb, compressor, EQ, spatial, phaser, distortion, Magic, granular
- SHAE safety stage and output monitoring

## Browser ABI proposal

Keep the APVTS parameter IDs as the stable wire protocol. Add a thin C ABI around a portable render core:

```cpp
extern "C" {
  void* giti_create(double sampleRate, int maxBlockSize);
  void  giti_destroy(void* instance);
  void  giti_set_parameter(void* instance, const char* id, float value);
  void  giti_note_on(void* instance, int note, float velocity, int channel);
  void  giti_note_off(void* instance, int note, int channel);
  void  giti_all_notes_off(void* instance);
  void  giti_render(void* instance, float* left, float* right, int frames);
  void  giti_copy_visuals(void* instance, float* mono, int frames, float* meters);
}
```

The AudioWorklet should own the WASM instance, render fixed-size blocks, use preallocated linear-memory buffers, avoid heap allocation and locks in the audio callback, and send parameter updates through a message queue. JUCE host/UI wrappers must not be pulled into the browser binary.

## Required validation before replacing the browser preview

1. Build the isolated DSP target with Emscripten and test the WASM exports.
2. Compare native and WASM offline renders from identical parameter snapshots and MIDI events.
3. Confirm oscillator, dual-filter, envelope, LFO, FM/PM/AM/RM, unison, SEQ/ARP, FX, SHAE and state restore parity.
4. Measure AudioWorklet callback time at 44.1/48/96 kHz and 64/128/256-frame blocks.
5. Test Chrome, Edge, Firefox and Safari where AudioWorklet support permits; test iOS restrictions and HTTPS.
6. Keep the C++ VST and browser build on one parameter-ID/version manifest.

## Not done in the v3 package

No C++ source was recompiled, no WASM binary was created, and no claim of native-core parity is made. The v3 AudioWorklet exists only as a separate browser preview that maps the real parameter names and a subset of the architecture.
