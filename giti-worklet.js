/*
 * GITI WEB CORE — source-mapped browser preview.
 * This is a deliberately separate Web Audio implementation, not the native JUCE C++ engine.
 * Parameter IDs and architecture are aligned with GITI's APVTS layout.
 */
class GitiWebCore extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = {
      osc1_on:1, osc2_on:1, osc3_on:1,
      osc1_level:0.85, osc2_level:0, osc3_level:0,
      osc1_table:0, osc2_table:0, osc3_table:0,
      osc1_warp:0, osc2_warp:0, osc3_warp:0,
      osc1_fold:0, osc2_fold:0, osc3_fold:0,
      osc1_drive:0, osc2_drive:0, osc3_drive:0,
      osc1_octave:0, osc2_octave:0, osc3_octave:0,
      osc1_semi:0, osc2_semi:0, osc3_semi:0,
      osc1_coarse:0, osc2_coarse:0, osc3_coarse:0,
      osc1_fine:0, osc2_fine:0, osc3_fine:0,
      osc1_detune:0, osc2_detune:0, osc3_detune:0,
      unison_voices:1, unison_detune:12, unison_spread:0.7,
      fm_2to1:0, fm_3to1:0, fm_3to2:0, pm_2to1:0, am_2to1:0, rm_2to1:0,
      filter_cutoff:12000, filter_reso:0, filter_drive:0, filter_mode:0,
      filter2_cutoff:8000, filter2_reso:0.25, filter2_mix:1,
      amp_attack:0.005, amp_decay:0.12, amp_sustain:1, amp_release:0.22,
      lfo_rate:1, lfo_amount:0, lfo_wave:0,
      lfo2_rate:0.5, lfo2_amount:0, lfo2_wave:0,
      lfo3_rate:2, lfo3_amount:0, lfo3_wave:0,
      delay_mix:0, delay_time:280, delay_fb:0.35,
      reverb_mix:0.2, reverb_decay:0.55,
      dist_mix:0, dist_drive:0.3, master_drive:0, master_gain:0.8,
      seq_on:0, seq_rate:4, seq_length:16, seq_gate:1, seq_swing:0,
      arp_on:0, arp_rate:4, arp_octaves:1, arp_gate:0.72, arp_swing:0,
      noise_level:0, sub_level:0, bassify:0
    };
    this.phases = Array.from({length:3}, () => new Float64Array(7));
    this.lfoPhases = [0,0,0];
    this.lfoHold = [0,0,0];
    this.lfoLast = [0,0,0];
    this.noiseSeed = 0x4a91d2b7;
    this.held = new Set();
    this.note = 60;
    this.velocity = 0.85;
    this.gate = false;
    this.running = false;
    this.env = 0;
    this.envStage = 'idle';
    this.envReleaseStep = 0;
    this.seq = [1,0,0,1,0,1,0,0,1,0,0,1,0,1,0,0];
    this.seqStep = -1;
    this.samplesToStep = 0;
    this.gateSamples = 0;
    this.sampleCounter = 0;
    this.meterCounter = 0;
    this.lastStepSent = -1;
    this.filterState = [{ic1:0,ic2:0},{ic1:0,ic2:0}];
    this.delayL = new Float32Array(Math.max(2048, Math.floor(sampleRate * 0.9)));
    this.delayR = new Float32Array(this.delayL.length);
    this.delayIndex = 0;
    this.combs = [
      {buf:new Float32Array(1493),i:0},
      {buf:new Float32Array(1601),i:0},
      {buf:new Float32Array(1877),i:0}
    ];
    this.port.onmessage = (event) => this.onMessage(event.data || {});
  }
  onMessage(m) {
    if (m.type === 'params') {
      for (const [k,v] of Object.entries(m.values || {})) this.p[k] = Number(v);
    } else if (m.type === 'sequence' && Array.isArray(m.steps)) {
      this.seq = m.steps.slice(0,16).map(Boolean);
      while (this.seq.length < 16) this.seq.push(false);
    } else if (m.type === 'noteOn') {
      const n = Math.max(0, Math.min(127, Number(m.note) || 60));
      this.held.add(n); this.note = n; this.velocity = Math.max(0.01, Math.min(1, Number(m.velocity) || 0.82));
      this.gate = true; this.running = true; this.triggerEnvelope();
    } else if (m.type === 'noteOff') {
      const n = Number(m.note);
      this.held.delete(n);
      if (this.held.size) this.note = [...this.held].at(-1);
      else if (!this.p.seq_on && !this.p.arp_on) this.releaseEnvelope();
    } else if (m.type === 'start') {
      this.running = true;
      if (m.note != null) { this.note = Number(m.note); this.held.add(this.note); this.gate = true; this.triggerEnvelope(); }
      this.samplesToStep = 0;
    } else if (m.type === 'stop') {
      this.running = false; this.gate = false; this.held.clear(); this.releaseEnvelope();
      this.seqStep = -1; this.samplesToStep = 0;
    }
  }
  triggerEnvelope() { this.envStage = 'attack'; this.gate = true; }
  releaseEnvelope() { if (this.envStage !== 'idle') { this.envStage = 'release'; this.envReleaseStep = this.env; } this.gate = false; }
  rand() { this.noiseSeed = (this.noiseSeed * 1664525 + 1013904223) >>> 0; return this.noiseSeed / 4294967296; }
  lfo(shape, phase, index) {
    const p = phase - Math.floor(phase);
    switch (Math.max(0,Math.min(11,Math.round(shape)))) {
      case 1: return 1 - 4 * Math.abs(p - 0.5);
      case 2: return 2*p - 1;
      case 3: return p < 0.5 ? 1 : -1;
      case 4: return this.lfoHold[index];
      case 5: return Math.sin(p * Math.PI*2) * 0.72 + Math.sin(p * Math.PI*6) * 0.2;
      case 6: return this.lfoLast[index] * 0.92 + (this.rand()*2-1)*0.08;
      case 7: return Math.tanh(Math.sin(p*6.28318 + Math.sin(p*18.849)*1.6)*2.1);
      case 8: return p < 0.18 ? 1 : -0.22;
      case 9: return 2*Math.pow(p,2)-1;
      case 10: return Math.sin(p*6.28318)*Math.sin(p*18.849);
      case 11: return Math.tanh(Math.sin(p*6.28318)*2.8);
      default: return Math.sin(p*6.28318530718);
    }
  }
  oscWave(phase, tablePos, warp, fold, drive) {
    const p = (phase - Math.floor(phase + warp * Math.sin(phase*6.28318)*0.18) + 1) % 1;
    const sine = Math.sin(p*6.2831853);
    const tri = 2/Math.PI * Math.asin(sine);
    const saw = 2*p - 1;
    const sq = p < 0.5 ? 1 : -1;
    const pos = Math.max(0,Math.min(1,tablePos))*2.999;
    const idx = Math.min(2,Math.floor(pos));
    const blend = pos-idx;
    const waves = [sine,tri,saw,sq];
    let sample = waves[idx]*(1-blend) + waves[idx+1]*blend;
    if (fold > 0.001) sample = Math.sin(sample * (1 + fold*8) * 1.5707963);
    if (warp > 0.001) sample = Math.tanh(sample * (1 + warp*5));
    if (drive > 0.001) sample = Math.tanh(sample * (1 + drive*9));
    return sample;
  }
  svf(sample, cutoff, resonance, state, mode) {
    const f = Math.max(0.001,Math.min(0.45, 2*Math.sin(Math.PI*Math.min(18000,Math.max(20,cutoff))/sampleRate)));
    const q = Math.max(0.5, 1 + resonance*18);
    const damping = 1/q;
    const v3 = sample - state.ic2;
    const v1 = (state.ic1 + f*v3) / (1 + f*(f+damping));
    const v2 = state.ic2 + f*v1;
    state.ic1 = 2*v1 - state.ic1;
    state.ic2 = 2*v2 - state.ic2;
    const low=v2, band=v1, high=sample-damping*band-low;
    switch (Math.round(mode)) {
      case 2: case 3: return high;
      case 4: case 20: return band;
      case 5: case 12: case 22: return low+high;
      case 6: return low-high;
      case 7: return high+low-band;
      default: return low;
    }
  }
  updateEnvelope() {
    const a = Math.max(0.0005,Number(this.p.amp_attack)||0.005);
    const d = Math.max(0.003,Number(this.p.amp_decay)||0.12);
    const s = Math.max(0,Math.min(1,Number(this.p.amp_sustain)||0));
    const r = Math.max(0.003,Number(this.p.amp_release)||0.22);
    if (this.envStage === 'attack') {
      this.env += 1/(a*sampleRate);
      if (this.env >= 1) { this.env = 1; this.envStage = 'decay'; }
    } else if (this.envStage === 'decay') {
      this.env += (s-this.env)/(d*sampleRate*0.18);
      if (Math.abs(this.env-s) < 0.001) { this.env=s; this.envStage='sustain'; }
    } else if (this.envStage === 'sustain') this.env=s;
    else if (this.envStage === 'release') {
      this.env += (0-this.env)/(r*sampleRate*0.24);
      if (this.env < 0.00035) { this.env=0; this.envStage='idle'; }
    }
    return this.env;
  }
  renderSample() {
    const p=this.p;
    const bpm=Math.max(40,Math.min(260,Number(p._tempo)||148));
    if (this.running && p.seq_on > 0.5) {
      if (this.samplesToStep <= 0) {
        const len=Math.max(1,Math.min(16,Math.round(p.seq_length||16)));
        this.seqStep=(this.seqStep+1)%len;
        const active=!!this.seq[this.seqStep];
        if (active) {
          this.note=60+([0,3,7,10,12,7,3,5,0,2,7,10,12,10,7,2][this.seqStep]||0);
          this.velocity=0.76; this.gate=true; this.triggerEnvelope();
        } else this.releaseEnvelope();
        const rate=Math.max(1,Math.min(8,Number(p.seq_rate)||4));
        const swing=Math.max(0,Math.min(.75,Number(p.seq_swing)||0));
        const base=60/bpm/rate;
        const duration=base*(this.seqStep%2===1 ? 1+swing*0.5 : 1-swing*0.5);
        this.samplesToStep=Math.max(16,Math.floor(duration*sampleRate));
        this.gateSamples=active?Math.max(1,Math.floor(this.samplesToStep*Math.max(.05,Math.min(1,Number(p.seq_gate)||1)))):0;
        if (this.seqStep!==this.lastStepSent) { this.lastStepSent=this.seqStep; this.port.postMessage({type:'step',step:this.seqStep,active}); }
      }
      this.samplesToStep--;
    } else if (this.running && p.arp_on > 0.5) {
      if (this.samplesToStep <= 0) {
        const held=this.held.size?[...this.held].sort((a,b)=>a-b):[this.note||60];
        const rate=Math.max(1,Math.min(16,Number(p.arp_rate)||4));
        const idx=this.sampleCounter % held.length;
        const octave=Math.floor(this.sampleCounter/Math.max(1,held.length))%Math.max(1,Math.round(p.arp_octaves)||1);
        this.note=held[idx]+octave*12; this.velocity=.8; this.gate=true; this.triggerEnvelope();
        const swing=Math.max(0,Math.min(.75,Number(p.arp_swing)||0));
        const beat=60/bpm/rate*(this.sampleCounter%2===1?1+swing*.5:1-swing*.5);
        this.samplesToStep=Math.max(16,Math.floor(beat*sampleRate));
        this.gateSamples=Math.max(1,Math.floor(this.samplesToStep*Math.max(.05,Math.min(1,Number(p.arp_gate)||.72))));
        this.sampleCounter++;
      }
      this.samplesToStep--;
    }

    if (this.gateSamples > 0) {
      this.gateSamples--;
      if (this.gateSamples === 0 && (p.seq_on > 0.5 || p.arp_on > 0.5)) this.releaseEnvelope();
    }

    const lfoRates=[p.lfo_rate,p.lfo2_rate,p.lfo3_rate];
    const lfoAmounts=[p.lfo_amount,p.lfo2_amount,p.lfo3_amount];
    const lfoWaves=[p.lfo_wave,p.lfo2_wave,p.lfo3_wave];
    const lfoValues=[];
    for(let i=0;i<3;i++) {
      this.lfoPhases[i]=(this.lfoPhases[i]+Math.max(.01,Math.min(160,Number(lfoRates[i])||1))/sampleRate)%1;
      const phase=this.lfoPhases[i];
      if (phase < (lfoRates[i]||1)/sampleRate*1.1) this.lfoHold[i]=this.rand()*2-1;
      const value=this.lfo(lfoWaves[i],phase,i);
      this.lfoLast[i]=value; lfoValues.push(value*(Number(lfoAmounts[i])||0));
    }

    const baseHz=440*Math.pow(2,((this.note||60)-69)/12);
    const fm21=Number(p.fm_2to1)||0, fm31=Number(p.fm_3to1)||0, fm32=Number(p.fm_3to2)||0;
    const pm21=Number(p.pm_2to1)||0, am21=Number(p.am_2to1)||0, rm21=Number(p.rm_2to1)||0;
    const levels=[p.osc1_level,p.osc2_level,p.osc3_level];
    const enabled=[p.osc1_on,p.osc2_on,p.osc3_on];
    const tables=[p.osc1_table,p.osc2_table,p.osc3_table];
    const warps=[p.osc1_warp,p.osc2_warp,p.osc3_warp];
    const folds=[p.osc1_fold,p.osc2_fold,p.osc3_fold];
    const drives=[p.osc1_drive,p.osc2_drive,p.osc3_drive];
    const octs=[p.osc1_octave,p.osc2_octave,p.osc3_octave];
    const semis=[p.osc1_semi,p.osc2_semi,p.osc3_semi];
    const coarse=[p.osc1_coarse,p.osc2_coarse,p.osc3_coarse];
    const fine=[p.osc1_fine,p.osc2_fine,p.osc3_fine];
    const detune=[p.osc1_detune,p.osc2_detune,p.osc3_detune];
    const unison=Math.max(1,Math.min(7,Math.round(p.unison_voices||1)));
    let osc=[0,0,0], panL=0,panR=0;
    for(let o=0;o<3;o++) {
      if (!enabled[o] || levels[o] < 0.0001) continue;
      const semitone=(Number(octs[o])||0)*12+(Number(semis[o])||0)+(Number(coarse[o])||0)+(Number(fine[o])||0)/100+(Number(detune[o])||0)/100;
      const hz=baseHz*Math.pow(2,semitone/12);
      for(let u=0;u<unison;u++) {
        const spread=(unison<=1?0:(u/(unison-1)-.5));
        const cents=(spread*(Number(p.unison_detune)||0));
        const freq=hz*Math.pow(2,cents/1200);
        const mod = o===0 ? (fm21*Math.sin(this.phases[1][u]*6.28318*2)+fm31*Math.sin(this.phases[2][u]*6.28318*2)+pm21*Math.sin(this.phases[1][u]*6.28318)*0.3) : (o===1?fm32*Math.sin(this.phases[2][u]*6.28318)*0.15:0);
        const phase=this.phases[o][u];
        let sample=this.oscWave(phase+mod,Number(tables[o])||0,Math.max(0,Math.min(1,(Number(warps[o])||0)+lfoValues[1]*.45)),Number(folds[o])||0,Number(drives[o])||0);
        if(o===0 && am21>0) sample *= 1-am21+am21*(.5+.5*Math.sin(this.phases[1][u]*6.28318));
        if(o===0 && rm21>0) sample = sample*(1-rm21)+sample*Math.sin(this.phases[1][u]*6.28318)*rm21;
        const pan=spread*(Number(p.unison_spread)||0.7);
        panL += sample*levels[o]/unison*Math.sqrt((1-pan)*.5);
        panR += sample*levels[o]/unison*Math.sqrt((1+pan)*.5);
        this.phases[o][u]=(phase+freq/sampleRate)%1;
      }
      osc[o]=(panL+panR)*.5;
    }
    let mono=(panL+panR)*.5;
    const subLevel=Number(p.sub_level)||0;
    if(subLevel>0.001) mono+=Math.sin(this.phases[0][0]*Math.PI*2*.5)*subLevel*.6;
    if((p.noise_level||0)>0.001) mono+=(this.rand()*2-1)*(p.noise_level||0)*.12;

    const env=this.updateEnvelope();
    const cutoff=Math.max(20,Math.min(18000,(Number(p.filter_cutoff)||12000)*Math.pow(2,lfoValues[0]*2.2)));
    const res=Math.max(0,Math.min(1,(Number(p.filter_reso)||0)+Math.abs(lfoValues[2])*.15));
    mono=this.svf(mono,cutoff,res,this.filterState[0],Number(p.filter_mode)||0);
    if(Number(p.filter2_mix)>0.001) {
      const f2=this.svf(mono,Number(p.filter2_cutoff)||8000,Number(p.filter2_reso)||0,this.filterState[1],0);
      mono=mono*(1-p.filter2_mix)+f2*p.filter2_mix;
    }
    mono*=env*this.velocity;

    const distMix=Math.max(0,Math.min(1,Number(p.dist_mix)||0));
    const drive=1+(Number(p.dist_drive)||0)*15+(Number(p.master_drive)||0)*5;
    const saturated=Math.tanh(mono*drive);
    mono=mono*(1-distMix)+saturated*distMix;
    mono=Math.tanh(mono*(1+(Number(p.master_drive)||0)*3));

    // Stereo feedback delay, with bounded feedback and a smooth wet/dry blend.
    const delaySamples=Math.max(1,Math.min(this.delayL.length-1,Math.floor((Number(p.delay_time)||280)*sampleRate/1000)));
    const read=(this.delayIndex-delaySamples+this.delayL.length)%this.delayL.length;
    const dl=this.delayL[read], dr=this.delayR[read];
    const fb=Math.max(0,Math.min(.95,Number(p.delay_fb)||0));
    const dm=Math.max(0,Math.min(1,Number(p.delay_mix)||0));
    const inputL=mono+dr*fb, inputR=mono+dl*fb;
    this.delayL[this.delayIndex]=inputL; this.delayR[this.delayIndex]=inputR;
    let left=mono*(1-dm)+(dl*.5+mono*.08)*dm;
    let right=mono*(1-dm)+(dr*.5+mono*.08)*dm;
    this.delayIndex=(this.delayIndex+1)%this.delayL.length;

    // Three short modulated combs form a modest web preview reverb bus.
    const rm=Math.max(0,Math.min(1,Number(p.reverb_mix)||0));
    if(rm>0.001) {
      let wet=0;
      const feedback=Math.min(.91,Math.max(.1,Number(p.reverb_decay)||.55));
      for(const comb of this.combs) {
        const tap=comb.buf[comb.i];
        comb.buf[comb.i]=mono+tap*feedback;
        comb.i=(comb.i+1)%comb.buf.length;
        wet+=tap/this.combs.length;
      }
      left=left*(1-rm)+wet*rm;
      right=right*(1-rm)+wet*rm;
    }
    const rawMasterGain=Number(p.master_gain);
    const masterGain=Math.max(0,Math.min(1.2,Number.isFinite(rawMasterGain)?rawMasterGain:0.8));
    return [Math.tanh(left*masterGain),Math.tanh(right*masterGain),env,Math.max(Math.abs(left),Math.abs(right))];
  }
  process(_inputs, outputs) {
    const out=outputs[0];
    if(!out || !out.length) return true;
    const L=out[0], R=out[1]||out[0];
    let sum=0, peak=0;
    for(let i=0;i<L.length;i++) {
      const s=this.renderSample();
      L[i]=s[0]; if(R!==L) R[i]=s[1];
      sum+=((s[0]*s[0]+s[1]*s[1])*.5); peak=Math.max(peak,s[3]);
      this.meterCounter++;
      if(this.meterCounter>=2048) {
        this.port.postMessage({type:'meter',rms:Math.sqrt(sum/this.meterCounter),peak,env:s[2],lfo:this.lfoLast.slice(),step:this.seqStep});
        this.meterCounter=0; sum=0; peak=0;
      }
    }
    return true;
  }
}
registerProcessor('giti-web-core', GitiWebCore);
