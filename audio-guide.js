(function () {
  'use strict';

  if (window.AudioGuide && window.AudioGuide.__initialized) return;

  var voiceEnabled = true;
  var lastText = '';
  var lastAt = 0;
  var lastKey = '';
  var lastKeyAt = 0;
  var currentAudio = null;
  var voicesReady = false;
  var audioCtx = null;
  var activeNodes = [];

  var FALLBACK_AUDIO = {
    entrance: './assets/audio/entrance.mp3',
    judge_id: './assets/audio/judge_id.mp3',
    judge_roll: './assets/audio/judge_roll.mp3',
    booth_vote: './assets/audio/booth_vote.mp3',
    box_drop: './assets/audio/box_drop.mp3',
    ink_dip: './assets/audio/ink_dip.mp3',
    return_id: './assets/audio/return_id.mp3',
    exit: './assets/audio/exit.mp3'
  };

  // صوت الإرشاد: male أو female
  var voiceGender = 'male';
  try {
    if (localStorage.getItem('voiceGender') === 'female') voiceGender = 'female';
  } catch (_) {}

  function hasSpeech() {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  function getAudioContext() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function stopWebAudio() {
    var list = activeNodes.slice();
    activeNodes = [];
    list.forEach(function (item) {
      try {
        if (item.osc) {
          item.osc.stop();
          item.osc.disconnect();
        }
        if (item.gain) item.gain.disconnect();
      } catch (_) {}
    });
  }

  function playWebAudioCue(kind) {
    try {
      var ctx = getAudioContext();
      if (!ctx) return false;

      stopWebAudio();

      var now = ctx.currentTime;
      var notes = kind === 'error' ? [330, 247] : [523.25, 659.25];

      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var startAt = now + idx * 0.14;
        var endAt = startAt + 0.19;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startAt);
        osc.stop(endAt + 0.02);

        var entry = { osc: osc, gain: gain };
        activeNodes.push(entry);

        osc.onended = function () {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch (_) {}
          activeNodes = activeNodes.filter(function (n) {
            return n !== entry;
          });
        };
      });

      return true;
    } catch (_) {
      return false;
    }
  }

  function stopAll() {
    try {
      if (hasSpeech()) window.speechSynthesis.cancel();
    } catch (_) {}

    try {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
      }
    } catch (_) {}

    stopWebAudio();
  }

  function playFallback(stepKey) {
    var src = stepKey && FALLBACK_AUDIO[stepKey] &&
      './assets/audio/' + stepKey + '_' + voiceGender + '.mp3';
    if (!src) return playWebAudioCue('cue');

    try {
      stopAll();
      var audio = new Audio(src);
      audio.volume = 1;
      currentAudio = audio;
      var cuePlayed = false;

      function triggerCueOnce() {
        if (cuePlayed || currentAudio !== audio) return;
        cuePlayed = true;
        if (currentAudio === audio) currentAudio = null;
        playWebAudioCue('error');
      }

      audio.addEventListener('error', triggerCueOnce);

      var p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(triggerCueOnce);
      }
      return true;
    } catch (_) {
      return playWebAudioCue('error');
    }
  }

  function pickArabicVoice() {
    try {
      if (!hasSpeech()) return null;
      var voices = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (/^ar[-_]eg/i.test(voices[i].lang)) return voices[i];
      }
      for (var j = 0; j < voices.length; j++) {
        if (/^ar/i.test(voices[j].lang)) return voices[j];
      }
    } catch (_) {}
    return null;
  }

  function isVisualModeActive(force) {
    if (force) return true;
    if (typeof window.isVisualImpairmentMode === 'function') {
      return Boolean(window.isVisualImpairmentMode());
    }
    var ch = window.selectedChar;
    return Boolean(
      ch &&
      (ch.isVisualImpaired ||
        ch.isVisualImpairment ||
        ch.id === 'blind' ||
        ch.id === 'visual-impairment')
    );
  }

  var AudioGuide = {
    __initialized: true,

    init: function () {
      if (!hasSpeech()) return;
      try {
        var list = window.speechSynthesis.getVoices() || [];
        if (list.length > 0) voicesReady = true;
        window.speechSynthesis.onvoiceschanged = function () {
          voicesReady = true;
          pickArabicVoice();
        };
      } catch (_) {}
    },

    stopAll: stopAll,

    getGender: function () {
      return voiceGender;
    },

    setGender: function (gender) {
      var wasPlaying = currentAudio && !currentAudio.paused;
      voiceGender = gender === 'female' ? 'female' : 'male';
      try {
        localStorage.setItem('voiceGender', voiceGender);
      } catch (_) {}
      stopAll();
      if (wasPlaying && voiceEnabled) playFallback(lastKey);
    },

    setEnabled: function (enabled) {
      voiceEnabled = Boolean(enabled);
      if (!voiceEnabled) stopAll();
    },

    isEnabled: function () {
      return voiceEnabled;
    },

    hasArabicVoice: function () {
      return Boolean(pickArabicVoice());
    },

    speak: function (text, opts) {
      opts = opts || {};
      var stepKey = opts.stepKey || opts.audioKey || null;
      if (!voiceEnabled || !text) return;
      if (!isVisualModeActive(opts.force)) return;

      var clean = String(text).trim();
      if (!clean) return;

      var now = Date.now();
      if (!opts.force) {
        if (stepKey && stepKey === lastKey && (now - lastKeyAt) < 1500) return;
        if (clean === lastText && (now - lastAt) < 1200) return;
      }
      lastKey = stepKey || '';
      lastKeyAt = now;
      lastText = clean;
      lastAt = now;

      try {
        // الملفات المسجلة أولًا، وصوت المتصفح للنصوص اللي ملهاش ملف
        if (stepKey && FALLBACK_AUDIO[stepKey]) {
          playFallback(stepKey);
          return;
        }

        if (!hasSpeech()) {
          playFallback(stepKey);
          return;
        }

        var arVoice = pickArabicVoice();

        if (!arVoice) {
          playFallback(stepKey);
          return;
        }

        if (opts.interrupt !== false) stopAll();

        var utter = new window.SpeechSynthesisUtterance(clean);
        utter.lang = arVoice.lang;
        utter.rate = 0.96;
        utter.pitch = 1;
        utter.volume = 1;
        utter.voice = arVoice;

        var fallbackTriggered = false;
        utter.onerror = function () {
          if (!fallbackTriggered) {
            fallbackTriggered = true;
            playFallback(stepKey);
          }
        };

        setTimeout(function () {
          try {
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
            window.speechSynthesis.speak(utter);
          } catch (_) {
            playFallback(stepKey);
          }
        }, opts.interrupt === false ? 0 : 90);
      } catch (_) {
        playFallback(stepKey);
      }
    }
  };

  window.AudioGuide = AudioGuide;

  window.speakGuide = function (text, interrupt, stepKey) {
    AudioGuide.speak(text, {
      interrupt: interrupt !== false,
      stepKey: stepKey || null,
      audioKey: stepKey || null
    });
  };

  AudioGuide.init();
})();