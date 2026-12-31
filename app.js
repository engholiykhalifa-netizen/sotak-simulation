let soundEnabled = true;
    function playClickTone(freq = 520) {
      if (!soundEnabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
      } catch (_) {}
    }

    function toggleSound() {
      soundEnabled = !soundEnabled;
      document.getElementById('btn-sound').textContent = soundEnabled ? '🔊' : '🔇';
      showToast(soundEnabled ? 'تم تشغيل الصوت الخفيف.' : 'تم كتم الصوت.', '🔊', 'info');
    }

    const DEFAULT_LOGO_FALLBACK = window.DEFAULT_LOGO_SRC || './assets/nea-logo.png';
    function renderAllLogos() {
      document.querySelectorAll('.nea-logo-slot').forEach((slot) => {
        const existingImg = slot.querySelector('img');
        const isSmall = slot.classList.contains('w-8');
        const fitClass = isSmall ? 'object-contain p-0.5' : 'object-contain';
        const nextClass = `w-full h-full ${fitClass} rounded-full`;

        if (existingImg) {
          if (existingImg.getAttribute('src') !== DEFAULT_LOGO_FALLBACK) {
            existingImg.src = DEFAULT_LOGO_FALLBACK;
          }
          existingImg.className = nextClass;
          return;
        }
        slot.innerHTML = `<img src="${DEFAULT_LOGO_FALLBACK}" alt="شعار الهيئة الوطنية للانتخابات" class="${nextClass}" />`;
      });
    }

    function normalizeImageToDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
          const img = new Image();
          img.onload = function() {
            const maxDim = 360;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            let hasAlpha = false;
            try {
              const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              for (let i = 3; i < pixels.length; i += 16) {
                if (pixels[i] < 250) { hasAlpha = true; break; }
              }
            } catch (_) {}

            resolve(hasAlpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88));
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    let selectedChar = null;
    let steps = [];
    let currentStepIdx = 0;
    let currentScene = 'outside';
    let isWalking = false;
    let elderlySeated = false;
    let hasBallot = false;
    let hasInk = false;
    let voteResult = { valid: true, reason: '' };
    let toastTimer = null;
    let judgeBubbleTimer = null;
    let companionEscortActive = false;
    let judgeEscortActive = false;

    function isVisualImpairmentMode() {
      return Boolean(
        selectedChar && (
          selectedChar.isVisualImpaired ||
          selectedChar.id === 'blind' ||
          selectedChar.category === 'visual_impairment'
        )
      );
    }

    function isEscortMode() {
      return Boolean(
        selectedChar && (
          selectedChar.isPriority ||
          selectedChar.isAccessible ||
          selectedChar.isVisualImpaired ||
          selectedChar.needsCompanion ||
          selectedChar.id === 'blind'
        )
      );
    }

    function currentPlayerSvg() {
      if (selectedChar && selectedChar.id === 'elderly' && elderlySeated) return ELDERLY_WHEELCHAIR_SVG;
      return selectedChar ? selectedChar.fullSvg : '';
    }

    function buildSteps(charObj) {
      const vi = Boolean(
        charObj && (
          charObj.isVisualImpaired ||
          charObj.id === 'blind' ||
          charObj.category === 'visual_impairment'
        )
      );
      const escort = isEscortMode();

      const list = [
        {
          id: 'outside_org', scene: 'outside', spot: 'organizer', short: 'التنظيم بالخارج',
          hint: vi
            ? 'اضغط على «منظم الطابور» ليرافقك من الخارج حتى بوابة المقر الانتخابي ويدخلك اللجنة.'
            : charObj.id === 'elderly'
              ? 'اضغط على «منظم اللجنة» ليساعدك على كرسي متحرك وتتجاوز الطابور من اليمين!'
              : charObj.isAccessible
                ? 'اضغط على «منظم اللجنة» لمرافقتك عبر مسار الإتاحة وتجاوز الطابور.'
                : 'اضغط على «منظم اللجنة» للتأكد من مكانك والانتظار في الطابور أولاً.'
        },
        {
          id: 'school_gate', scene: 'outside', spot: 'school_gate', short: 'بوابة المقر الانتخابي',
          hint: vi
            ? 'منسق الطابور يوصّلك إلى «بوابة المقر الانتخابي» تمهيداً لإدخالك إلى اللجنة.'
            : 'اضغط على «بوابة المقر الانتخابي» للدخول إلى داخل اللجنة الانتخابية.'
        },
        {
          id: 'entrance', scene: 'inside', spot: 'entrance', short: 'باب اللجنة',
          hint: vi
            ? 'اضغط على «باب اللجنة»؛ هنا ينتهي دور منسق الطابور ويقوم رئيس اللجنة ليرافقك في كل الإجراءات.'
            : escort
              ? 'اضغط على «باب اللجنة» ليستقبلك رئيس اللجنة ويرافقك.'
              : 'اضغط على «باب اللجنة» للدخول إلى قاعة الاقتراع.'
        },
        {
          id: 'judge_id', scene: 'inside', spot: 'judge', short: 'الهوية',
          hint: vi
            ? 'يُسلّم رئيس اللجنة بطاقة الرقم القومي للتحقق من قيدك في الكشف.'
            : 'تحرك إلى «مكتب رئيس اللجنة» وأظهر بطاقة الرقم القومي للتحقق.'
        }
      ];
      if (charObj.isNiqabi) {
        list.push({ id: 'female_verify', scene: 'inside', spot: 'female', short: 'التحقق النسائي', hint: 'خاص بالمنتقبة: اضغطي على «ركن التحقق النسائي» عند أمين اللجنة.' });
      }
      list.push(
        {
          id: 'judge_roll', scene: 'inside', spot: 'judge', short: 'الكشف والورقة',
          hint: vi
            ? 'رئيس اللجنة يرافقك للتوقيع بالكشف واستلام بطاقة الاقتراع.'
            : 'اضغط على «مكتب رئيس اللجنة والكشوفات» للتوقيع واستلام ورقة الاقتراع.'
        },
        {
          id: 'booth_vote', scene: 'inside', spot: 'booth', short: 'خلف الساتر',
          hint: vi
            ? 'رئيس اللجنة يساعدك في الاختيار خلف الساتر.'
            : 'ادخل خلف «ساتر التصويت السري» لاختيار مرشحك وطي الورقة.'
        },
        {
          id: 'box_drop', scene: 'inside', spot: 'box', short: 'الصندوق',
          hint: vi
            ? 'رئيس اللجنة يساعدك في وضع البطاقة المطوية داخل صندوق الاقتراع.'
            : 'توجّه إلى «صندوق الاقتراع» وأسقط الورقة المطوية بداخله.'
        },
        {
          id: 'ink_dip', scene: 'inside', spot: 'ink', short: 'الحبر',
          hint: 'عُد إلى مكتب رئيس اللجنة واضغط على «الحبر الفسفوري» (الانتخابات الرئاسية أو الاستفتاء على الدستور).'
        },
        {
          id: 'return_id', scene: 'inside', spot: 'judge', short: 'استلام البطاقة',
          hint: 'ارجع إلى «مكتب رئيس اللجنة» لاستلام بطاقة الرقم القومي قبل الخروج.'
        },
        {
          id: 'exit', scene: 'inside', spot: 'exit', short: 'الخروج',
          hint: vi
            ? 'أحسنت! يرافقك رئيس اللجنة حتى «باب الخروج» لإنهاء الجولة.'
            : 'أحسنت! اضغط على «باب الخروج» لإنهاء جولتك وعرض النتيجة.'
        }
      );
      return list;
    }

    function renderCharGrid() {
      const grid = document.getElementById('character-grid');
      if (!grid) {
        console.warn('لم يتم العثور على العنصر #character-grid في index.html');
        return;
      }

      const sourceList = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : (typeof CHARACTERS !== 'undefined' ? CHARACTERS : null);
      if (!Array.isArray(sourceList)) {
        console.warn('المصفوفة CHARACTERS غير محمّلة بعد في data.js');
        return;
      }

      grid.innerHTML = sourceList.map(c => `
        <button type="button" onclick="startWithCharacter('${c.id}')" class="group text-right bg-white rounded-2xl border-2 border-slate-200 hover:border-[#0f2942] hover:shadow-xl transition p-4 flex items-center gap-3.5 cursor-pointer">
          <div class="w-20 h-28 rounded-xl bg-slate-50 border border-slate-200 group-hover:border-amber-400 flex items-end justify-center shrink-0 overflow-hidden p-1 transition">${c.fullSvg}</div>
          <div class="flex-1 min-w-0">
            <h3 class="text-lg font-black text-[#0f2942] mb-1">${c.name}</h3>
            <span class="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full border mb-1.5 ${c.tagClass}">${c.tag}</span>
            <p class="text-xs text-slate-600 font-semibold leading-relaxed">${c.desc}</p>
          </div>
        </button>`).join('');
    }

    const STEP_AUDIO_KEYS = {
      entrance: 'entrance',
      judge_id: 'judge_id',
      judge_roll: 'judge_roll',
      booth_vote: 'booth_vote',
      box_drop: 'box_drop',
      ink_dip: 'ink_dip',
      return_id: 'return_id',
      exit: 'exit'
    };

    function getCurrentStepAudioKey() {
      if (typeof steps !== 'undefined' && Array.isArray(steps) && steps[currentStepIdx]) {
        const id = steps[currentStepIdx].id;
        return STEP_AUDIO_KEYS[id] || id || null;
      }
      return null;
    }

    function speakGuide(text, interrupt = true, audioKey = '') {
      const cleanText = String(text || '').trim();
      if (!cleanText) return;

      const resolvedKey = STEP_AUDIO_KEYS[audioKey] || audioKey || getCurrentStepAudioKey() || null;
      const guide = window.AudioGuide;
      if (guide && typeof guide.speak === 'function') {
        if (interrupt && typeof guide.stopAll === 'function') {
          guide.stopAll();
        }
        guide.speak(cleanText, { interrupt, stepKey: resolvedKey, audioKey: resolvedKey });
      }
    }

    let __lastCompanionCall = { id: '', at: 0 };
    let __lastNarratedStepKey = '';

    function resetAudioGuards() {
      __lastCompanionCall = { id: '', at: 0 };
      __lastNarratedStepKey = '';
    }

    function narrateCompanionStep(stepId, extraText = '') {
      const now = Date.now();
      if (stepId === __lastCompanionCall.id && now - __lastCompanionCall.at < 1200) {
        return;
      }
      __lastCompanionCall = { id: stepId, at: now };

      const baseText = (typeof COMPANION_NARRATION !== 'undefined' && COMPANION_NARRATION[stepId]) || '';
      const fullText = extraText ? `${baseText} ${extraText}`.trim() : baseText;
      if (!fullText) return;
      if (typeof showCompanionBubble === 'function') showCompanionBubble(fullText, 6000);
      const audioKey = STEP_AUDIO_KEYS[stepId] || stepId || null;
      speakGuide(fullText, true, audioKey);
    }

    function narrateNextStepBeforeClick(step) {
      if (!step || !isVisualImpairmentMode()) return;
      const mapToAudioKey = {
        judge_id: 'judge_id',
        judge_roll: 'judge_roll',
        booth_vote: 'booth_vote',
        box_drop: 'box_drop',
        ink_dip: 'ink_dip',
        return_id: 'return_id',
        exit: 'exit'
      };
      const key = mapToAudioKey[step.id];
      if (!key) return;

      const guardId = `${step.id}:${currentStepIdx}`;
      if (__lastNarratedStepKey === guardId) return;
      __lastNarratedStepKey = guardId;

      const text = COMPANION_NARRATION[key] || step.hint || '';
      if (!text) return;
      if (typeof showJudgeBubble === 'function') showJudgeBubble(text, 5500);
      speakGuide(text, true, key);
    }

    function syncAudioHudControls() {
      const box = document.getElementById('hud-audio-controls');
      const replayBtn = document.getElementById('btn-replay-hint');
      const toggleBtn = document.getElementById('btn-toggle-audio');
      if (!box) return;

      const ch = (typeof selectedChar !== 'undefined' && selectedChar) || window.selectedChar || null;
      const byFn = typeof isVisualImpairmentMode === 'function' ? Boolean(isVisualImpairmentMode()) : false;
      const byChar = Boolean(
        ch && (
          ch.isVisualImpaired ||
          ch.isVisualImpairment ||
          ch.id === 'blind' ||
          ch.id === 'visual-impairment' ||
          /بصر|كفيف|مكفوف/i.test(String(ch.name || '') + ' ' + String(ch.tag || ''))
        )
      );
      const active = byFn || byChar;

      box.classList.toggle('hidden', !active);
      box.style.display = active ? 'flex' : 'none';

      if (replayBtn && !replayBtn.dataset.audioBound) {
        replayBtn.dataset.audioBound = '1';
        replayBtn.addEventListener('click', () => {
          const hint = document.getElementById('hud-hint-text')?.textContent?.trim() || '';
          const key = getCurrentStepAudioKey() || 'entrance';
          if (hint && typeof speakGuide === 'function') {
            speakGuide(hint, true, key);
          }
        });
      }

      if (toggleBtn && !toggleBtn.dataset.audioBound) {
        toggleBtn.dataset.audioBound = '1';
        toggleBtn.addEventListener('click', () => {
          const guide = window.AudioGuide;
          if (!guide) return;
          const nextState = !guide.isEnabled();
          guide.setEnabled(nextState);
          toggleBtn.setAttribute('aria-pressed', String(!nextState));
          toggleBtn.textContent = nextState ? 'الصوت: يعمل' : 'الصوت: مكتوم';
        });
      }
    }

    function startWithCharacter(charId) {
      playClickTone(620);
      const sourceList = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : CHARACTERS;
      selectedChar = sourceList.find(c => c.id === charId);
      window.selectedChar = selectedChar;
      if (!selectedChar) return;
      syncAudioHudControls();
      resetAudioGuards();

      steps = buildSteps(selectedChar);
      currentStepIdx = 0;
      currentScene = 'outside';
      isWalking = false;
      elderlySeated = false;
      hasBallot = false;
      hasInk = false;
      voteResult = { valid: true, reason: '' };
      companionEscortActive = false;
      judgeEscortActive = false;

      document.getElementById('screen-select').classList.add('hidden');
      document.getElementById('screen-summary').classList.add('hidden');
      document.getElementById('screen-game').classList.remove('hidden');
      document.getElementById('btn-change-char').classList.remove('hidden');
      document.getElementById('btn-restart').classList.remove('hidden');
      document.getElementById('scene-outside').classList.remove('hidden');
      document.getElementById('scene-inside').classList.add('hidden');
      document.getElementById('hud-char-badge').innerHTML = selectedChar.fullSvg;
      document.getElementById('hud-char-name').textContent = selectedChar.name;
      const tagEl = document.getElementById('hud-char-tag');
      tagEl.textContent = selectedChar.tag;
      tagEl.className = `text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${selectedChar.tagClass}`;
      document.getElementById('outside-player-body').innerHTML = currentPlayerSvg();
      document.getElementById('outside-player-nametag').textContent = selectedChar.name;
      document.getElementById('organizer-escort').classList.add('hidden');
      document.getElementById('organizer-speech').classList.add('hidden');
      const startCoord = isEscortMode() ? OUTSIDE_COORDS.start : OUTSIDE_COORDS.startQueue;
      moveActor('outside-player-avatar', startCoord, true);
      document.getElementById('floor-ramp').classList.toggle('hidden', !isEscortMode());
      document.getElementById('player-svg-container').innerHTML = currentPlayerSvg();
      document.getElementById('player-nametag').textContent = selectedChar.name;
      document.getElementById('held-ballot-icon').classList.add('hidden');
      document.getElementById('inked-finger-badge').classList.add('hidden');
      hideCompanionEscort();
      moveActor('player-avatar', INSIDE_COORDS.start, true);

      updateHUD();
      const toastMsg = isVisualImpairmentMode()
        ? 'أنت الآن أمام بوابة المقر الانتخابي؛ منسق الطابور سيرافقك حتى إدخالك اللجنة.'
        : `أنت الآن أمام بوابة المقر الانتخابي بشخصية «${selectedChar.name}»!`;
      showToast(toastMsg, '🏫', 'success');

      if (isVisualImpairmentMode()) {
        const fallbackMsg = selectedChar.startHint || selectedChar.hint || toastMsg;
        const introText = selectedChar.welcomeText
          ? `${selectedChar.welcomeText} ${fallbackMsg}`.trim()
          : fallbackMsg;
        setTimeout(() => {
          if (introText && typeof speakGuide === 'function') {
            __lastNarratedStepKey = 'entrance:0';
            speakGuide(introText, true, 'entrance');
          }
        }, 250);
      }
    }

    function replayCurrentCharacter() {
      resetAudioGuards();
      if (selectedChar) startWithCharacter(selectedChar.id);
    }

    function resetToCharacterSelect() {
      if (window.AudioGuide && typeof window.AudioGuide.stopAll === 'function') {
        window.AudioGuide.stopAll();
      }
      resetAudioGuards();

      selectedChar = null;
      window.selectedChar = null;
      syncAudioHudControls();
      isWalking = false;
      elderlySeated = false;
      hasBallot = false;
      hasInk = false;
      companionEscortActive = false;
      judgeEscortActive = false;
      hideCompanionEscort();

      document.getElementById('screen-game').classList.add('hidden');
      document.getElementById('screen-summary').classList.add('hidden');
      document.getElementById('screen-select').classList.remove('hidden');
      document.getElementById('btn-change-char').classList.add('hidden');
      document.getElementById('btn-restart').classList.add('hidden');
    }

    function updateHUD() {
      const cur = steps[currentStepIdx];
      document.getElementById('hud-progress-pill').textContent = `${currentStepIdx} / ${steps.length}`;
      document.getElementById('hud-hint-text').textContent = cur ? cur.hint : 'اكتملت جميع الخطوات!';
      document.getElementById('hud-scene-badge').textContent = currentScene === 'outside' ? 'المشهد 1: خارج المقر الانتخابي' : 'المشهد 2: داخل اللجنة';

      document.getElementById('step-bar').innerHTML = steps.map((st, idx) => {
        if (idx < currentStepIdx) return `<span class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">✅ ${st.short}</span>`;
        if (idx === currentStepIdx) return `<span class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-[#0f2942] border-2 border-amber-500">🔄 ${st.short}</span>`;
        return `<span class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-400 border border-slate-200">🔒 ${st.short}</span>`;
      }).join('');

      ['organizer', 'school_gate', 'entrance', 'judge', 'female', 'booth', 'box', 'ink', 'exit'].forEach(id => {
        const el = document.getElementById(`spot-${id}`);
        if (!el) return;
        el.classList.remove('active-spot', 'locked-spot');
        if (cur && cur.spot === id) el.classList.add('active-spot');
        else el.classList.add('locked-spot');
      });
      syncAudioHudControls();
      renderCompanionStatus(selectedChar, { step: cur ? cur.id : 'done' });

if (cur && currentStepIdx > 0 && cur.id !== 'judge_id') {
        narrateNextStepBeforeClick(cur);
      }
    }

    function moveActor(elId, coords, instant = false) {
      const el = document.getElementById(elId);
      if (!el) return;
      if (instant) {
        el.style.transition = 'none';
        el.style.left = coords.left;
        el.style.top = coords.top;
        void el.offsetWidth;
        el.style.transition = '';
        return;
      }
      el.classList.add('walking');
      el.style.left = coords.left;
      el.style.top = coords.top;
      setTimeout(() => el.classList.remove('walking'), 880);
    }

    function handleSpotClick(spotId) {
      if (isWalking) return;
      const cur = steps[currentStepIdx];
      if (!cur) return;

      if (spotId !== cur.spot) {
        playClickTone(260);
        if (spotId === 'female' && !selectedChar.isNiqabi) {
          showToast('ركن التحقق النسائي الخاص مخصص للناخبة المنتقبة للحفاظ على الخصوصية.', '🔒', 'info');
          return;
        }
        showToast(`لا يمكن تجاوز الترتيب! ${cur.hint}`, '🔒', 'warning');
        return;
      }

      playClickTone(580);
      isWalking = true;
      if (currentScene === 'outside') {
        moveActor('outside-player-avatar', OUTSIDE_COORDS[spotId]);
        if (isEscortMode() && !document.getElementById('organizer-escort').classList.contains('hidden')) {
          const dest = OUTSIDE_COORDS[spotId];
          moveActor('organizer-escort', { left: (parseFloat(dest.left) - 10) + '%', top: dest.top });
        }
      } else {
        moveActor('player-avatar', INSIDE_COORDS[spotId]);
        if (isVisualImpairmentMode() && judgeEscortActive) {
          moveJudgeEscortTo(cur.id || spotId, false);
        } else if (companionEscortActive) {
          moveCompanionTo(cur.id || spotId, false);
        }
      }

      setTimeout(() => {
        isWalking = false;

        if (cur.id === 'return_id') {
          playClickTone(680);
          if (isVisualImpairmentMode()) {
            showJudgeBubble('سلّمتك بطاقة الرقم القومي بعد التحقق من الحبر الفسفوري؛ سأرافقك حتى باب الخروج.', 5500);
          } else if (typeof showCompanionBubble === 'function') {
            showCompanionBubble('تم تسليم بطاقة الرقم القومي للناخب بعد التحقق من أثر الحبر الفسفوري.');
          }
          showToast('استلمت بطاقة الرقم القومي من رئيس اللجنة؛ يمكنك الآن التوجه لباب الخروج.', '🪪', 'success');
          advanceStep();
          return;
        }

        triggerStepAction(cur.id);
      }, 900);
    }

    function advanceStep() {
      currentStepIdx++;
      if (currentStepIdx >= steps.length) showSummary();
      else updateHUD();
    }

    const COMPANION_NARRATION = {
      entrance: 'أهلاً بك؛ أنا رئيس اللجنة وسأرافقك في كل خطوة حتى الخروج، ونبدأ بالتحقق من بطاقة الرقم القومي.',
      judge_id: 'أتحقق الآن من بطاقة الرقم القومي وأطابق قيدك في الكشف الانتخابي.',
      judge_roll: 'أساعدك في التوقيع بالكشف واستلام بطاقة الاقتراع المختومة.',
      booth_vote: 'أرافقك خلف الساتر وأساعدك في الاختيار.',
      box_drop: 'أساعدك في وضع بطاقة الاقتراع المطوية داخل صندوق الاقتراع الشفاف.',
      ink_dip: 'نمر الآن على الحبر الفسفوري لإتمام الإجراء القانوني.',
      return_id: 'أُسلّمك بطاقة الرقم القومي الآن قبل التوجه للخروج.',
      exit: 'أتممنا التصويت بنجاح؛ أرافقك حتى باب الخروج.'
    };

    function showCompanionBubble(text, duration = 4500) {
      const bubble = document.getElementById('inside-companion-speech');
      if (!bubble) return;
      bubble.textContent = text;
      bubble.classList.remove('hidden');
      clearTimeout(judgeBubbleTimer);
      judgeBubbleTimer = setTimeout(() => bubble.classList.add('hidden'), duration);
    }

    function showJudgeBubble(text, duration = 5000) {
      const bubble = document.getElementById('judge-speech-bubble');
      if (!bubble) return;
      bubble.textContent = text;
      bubble.classList.remove('hidden');
      clearTimeout(judgeBubbleTimer);
      judgeBubbleTimer = setTimeout(() => bubble.classList.add('hidden'), duration);
    }

    function activateJudgeEscort(spotKey = 'entrance', instant = false) {
      judgeEscortActive = true;
      companionEscortActive = false;

      document.getElementById('inside-companion-avatar')?.classList.add('hidden');
      document.getElementById('inside-companion-speech')?.classList.add('hidden');

      const seated = document.getElementById('seated-judge-figure');
      if (seated) seated.style.opacity = '0.25';

      const escortEl = document.getElementById('judge-escort-avatar');
      if (escortEl) escortEl.classList.remove('hidden');
      document.getElementById('judge-privacy-badge')?.classList.add('hidden');

      moveJudgeEscortTo(spotKey, instant);
    }

    function moveJudgeEscortTo(spotKey, instant = false) {
      const base = INSIDE_COORDS[spotKey] || INSIDE_COORDS.judge;
      let target = {
        left: Math.max(8, Math.min(92, parseFloat(base.left) - 8)) + '%',
        top: Math.max(20, Math.min(94, parseFloat(base.top) - 2)) + '%'
      };

      if (spotKey === 'entrance') {
        target = {
          left: Math.min(92, parseFloat(INSIDE_COORDS.entrance.left) + 7) + '%',
          top: INSIDE_COORDS.entrance.top
        };
      } else if (spotKey === 'booth' || spotKey === 'booth_vote') {
        target = { left: '33%', top: '65%' };
      } else if (spotKey === 'box' || spotKey === 'box_drop') {
        target = { left: '61%', top: '80%' };
      } else if (spotKey === 'ink_dip' || spotKey === 'ink') {
        target = { left: '41%', top: '49%' };
      } else if (spotKey === 'return_id') {
        target = { left: '47%', top: '46%' };
      } else if (spotKey === 'exit') {
        target = { left: '21%', top: '86%' };
      }

      moveActor('judge-escort-avatar', target, instant);
    }

    function hideCompanionEscort() {
      companionEscortActive = false;
      judgeEscortActive = false;
      document.getElementById('inside-companion-avatar')?.classList.add('hidden');
      document.getElementById('inside-companion-speech')?.classList.add('hidden');
      document.getElementById('judge-escort-avatar')?.classList.add('hidden');
      document.getElementById('judge-speech-bubble')?.classList.add('hidden');
      document.getElementById('judge-privacy-badge')?.classList.add('hidden');
      const seated = document.getElementById('seated-judge-figure');
      if (seated) seated.style.opacity = '1';
    }

    function moveCompanionTo(spotKey, instant = false) {
      const base = INSIDE_COORDS[spotKey] || INSIDE_COORDS.judge;
      let target = {
        left: Math.max(8, Math.min(92, parseFloat(base.left) - 9)) + '%',
        top: Math.max(20, Math.min(94, parseFloat(base.top) - 2)) + '%'
      };

      if (spotKey === 'entrance') {
        target = {
          left: Math.min(92, parseFloat(INSIDE_COORDS.entrance.left) + 8) + '%',
          top: INSIDE_COORDS.entrance.top
        };
      } else if (spotKey === 'booth' || spotKey === 'booth_vote') {
        target = { left: '35%', top: '64%' };
      } else if (spotKey === 'box' || spotKey === 'box_drop') {
        target = { left: '65%', top: '76%' };
      } else if (spotKey === 'ink_dip' || spotKey === 'ink') {
        target = { left: '42%', top: '48%' };
      } else if (spotKey === 'return_id') {
        target = { left: '46%', top: '44%' };
      } else if (spotKey === 'exit') {
        target = { left: '18%', top: '86%' };
      }

      moveActor('inside-companion-avatar', target, instant);
    }

    function triggerStepAction(stepId) {
      const vi = isVisualImpairmentMode();

      switch (stepId) {
        case 'outside_org':
          if (vi) {
            const org = document.getElementById('organizer-escort');
            org.classList.remove('hidden');
            moveActor('organizer-escort', { left: '36%', top: '80%' }, true);
            const speech = document.getElementById('organizer-speech');
            speech.textContent = 'أهلاً بحضرتك؛ سأرافقك من الطابور حتى بوابة المقر الانتخابي وأدخلك اللجنة.';
            speech.classList.remove('hidden');
            showToast('منسق الطابور يرافقك حتى بوابة المقر الانتخابي لإدخالك اللجنة.', '🤝', 'success');
          } else if (selectedChar.id === 'elderly') {
            elderlySeated = true;
            document.getElementById('outside-player-body').innerHTML = currentPlayerSvg();
            document.getElementById('player-svg-container').innerHTML = currentPlayerSvg();
            const org = document.getElementById('organizer-escort');
            org.classList.remove('hidden');
            moveActor('organizer-escort', { left: '36%', top: '80%' }, true);
            const speech = document.getElementById('organizer-speech');
            speech.textContent = 'أهلاً بحضرتك يا حاج! تفضّل على الكرسي المتحرك وسنتجاوز الطابور فوراً لبوابة المقر الانتخابي.';
            speech.classList.remove('hidden');
            showToast('تم وضع الرجل المسن على كرسي متحرك لتجاوز الطابور بمساعدة المنظم! ♿', '✅', 'success');
          } else if (selectedChar.isAccessible) {
            const org = document.getElementById('organizer-escort');
            org.classList.remove('hidden');
            moveActor('organizer-escort', { left: '36%', top: '80%' }, true);
            const speech = document.getElementById('organizer-speech');
            speech.textContent = 'مسار الإتاحة جاهز لك! تفضّل سنتجاوز الطابور مباشرة إلى بوابة المقر الانتخابي.';
            speech.classList.remove('hidden');
            showToast('توجيه مباشر عبر مسار الإتاحة لتجاوز الطابور! ♿', '✅', 'success');
          } else {
            showToast('تم التحقق من رقمك بالكشف الخارجي وجاء دورك! اضغط الآن على بوابة المقر الانتخابي.', '✅', 'success');
          }
          advanceStep();
          break;

        case 'school_gate':
          currentScene = 'inside';
          document.getElementById('scene-outside').classList.add('hidden');
          document.getElementById('scene-inside').classList.remove('hidden');

          if (vi) {
            document.getElementById('organizer-escort').classList.add('hidden');
            document.getElementById('organizer-speech').classList.add('hidden');
            hideCompanionEscort();
            showToast('أدخلك منسق الطابور إلى اللجنة؛ اضغط على «باب اللجنة» ليستقبلك رئيس اللجنة.', '🚪', 'success');
          } else if (isEscortMode()) {
            const seated = document.getElementById('seated-judge-figure');
            if (seated) seated.style.opacity = '1';
            document.getElementById('judge-escort-avatar')?.classList.add('hidden');
            document.getElementById('inside-companion-avatar')?.classList.remove('hidden');
            moveCompanionTo('entrance', true);
            companionEscortActive = true;
            showToast('دخلت حرم المقر الانتخابي! اضغط الآن على «باب اللجنة» لدخول قاعة التصويت.', '🏫', 'success');
          } else {
            showToast('دخلت حرم المقر الانتخابي! اضغط الآن على «باب اللجنة» لدخول قاعة التصويت.', '🏫', 'success');
          }
          advanceStep();
          break;

case 'entrance':
          if (vi) {
            activateJudgeEscort('entrance', false);
            showJudgeBubble(COMPANION_NARRATION.entrance, 6500);
            speakGuide(COMPANION_NARRATION.entrance, true, 'judge_id');
            showToast('رئيس اللجنة قام من مقعده ليرافقك في كل إجراءاتك داخل اللجنة.', '⚖️', 'success');
          } else if (isEscortMode()) {
            const seated = document.getElementById('seated-judge-figure');
            if (seated) seated.style.opacity = '1';
            document.getElementById('judge-escort-avatar')?.classList.add('hidden');
            document.getElementById('inside-companion-avatar')?.classList.remove('hidden');
            moveCompanionTo('entrance', false);
            companionEscortActive = true;
            showCompanionBubble('تفضّل معي، سأرافقك من الباب في كل خطوة حتى الخروج.', 5000);
            showToast('مرافقك يرافقك من الباب حتى الخروج بكل سرية! 🤝', '✅', 'success');
          } else {
            showToast('دخلت اللجنة! توجّه الآن إلى مكتب رئيس اللجنة.', '✅', 'success');
          }
          advanceStep();
          break;

case 'judge_id':
          if (vi) {
            activateJudgeEscort('judge_id', false);
            showJudgeBubble(COMPANION_NARRATION.judge_id, 5500);
          }
          openIdModal();
          break;


        case 'female_verify': openFemaleModal(); break;
        case 'judge_roll':
          if (vi) {
            activateJudgeEscort('judge_roll', false);
            showJudgeBubble(COMPANION_NARRATION.judge_roll, 5500);
          }
          openRollModal();
          break;

        case 'booth_vote':
          if (vi) {
            activateJudgeEscort('booth_vote', false);
            showJudgeBubble(COMPANION_NARRATION.booth_vote, 5500);
          } else if (companionEscortActive) {
            moveCompanionTo('booth', false);
            showCompanionBubble('سأنتظر هنا بعيداً عن الساتر لضمان السرية التامة. خذ وقتك ولا أرى اختيارك.', 5500);
          }
          openBallotModal();
          break;
        case 'box_drop':
          if (vi) {
            activateJudgeEscort('box_drop', false);
            showJudgeBubble(COMPANION_NARRATION.box_drop, 5500);
          } else if (companionEscortActive) {
            moveCompanionTo('box', false);
            showCompanionBubble('تفضّل ضع البطاقة المطوية هنا في الصندوق — اختيارك سري تماماً ولا أطلع عليه.', 5500);
          }
          openBoxModal();
          break;
        case 'ink_dip':
          if (vi && judgeEscortActive) moveJudgeEscortTo('ink_dip', false);
          openInkModal();
          break;
        case 'exit':
          if (vi) {
            moveJudgeEscortTo('exit', false);
            showJudgeBubble(COMPANION_NARRATION.exit, 4000);
          } else if (companionEscortActive) {
            moveCompanionTo('exit', false);
            showCompanionBubble('شكراً لمشاركتك! تم الإدلاء بصوتك بنجاح وبكل سرية.', 3500);
          }
          advanceStep();
          break;
      }
    }

    function openModal(html) {
      document.getElementById('modal-content').innerHTML = html;
      document.getElementById('modal-overlay').classList.remove('hidden');
    }

    function closeModal() {
      document.getElementById('modal-overlay').classList.add('hidden');
    }

    function openIdModal() {
      openModal(`
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-lg font-black text-[#0f2942]">⚖️ فحص البطاقة عند رئيس اللجنة</h3>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">الهوية</span>
          </div>
          <div class="rounded-2xl p-4 bg-gradient-to-br from-sky-50 to-amber-50 border-2 border-sky-200 shadow-inner mb-4 text-right">
            <div class="flex items-center justify-between text-[10px] font-black text-[#0f2942] border-b border-sky-200 pb-1 mb-2">
              <span>جمهورية مصر العربية</span>
              <span class="text-amber-700">بطاقة رقم قومي (تجريبية)</span>
            </div>
            <div class="flex items-center gap-3">
              <div class="w-14 h-16 rounded-lg bg-white border border-sky-300 overflow-hidden flex items-end justify-center shrink-0">${selectedChar.fullSvg}</div>
              <div class="text-xs space-y-1">
                <div class="font-black text-[#0f2942]">اسم تجريبي: مواطن مصري</div>
                <div class="text-slate-600 font-bold">الفئة: ${selectedChar.name}</div>
                <div class="font-mono text-slate-600 font-bold">29901010000000</div>
                <div class="text-emerald-700 font-extrabold text-[11px]">● بطاقة سارية ومقيد بالكشف</div>
              </div>
            </div>
          </div>
          <button onclick="closeModal(); showToast('${selectedChar.isNiqabi ? 'توجّهي إلى ركن التحقق النسائي الخاص 🔒' : 'تم التحقق! اضغط على الكشوفات للتوقيع واستلام الورقة.'}', '✅', 'success'); advanceStep();" class="w-full py-3 rounded-xl bg-[#0f2942] hover:bg-[#1e4268] text-white font-extrabold text-sm shadow cursor-pointer">
            سلّم البطاقة لرئيس اللجنة
          </button>
        </div>`);
    }

    function openFemaleModal() {
      openModal(`
        <div class="p-6 text-center">
          <div class="w-16 h-16 mx-auto mb-3 rounded-full bg-purple-100 border-2 border-purple-300 flex items-center justify-center text-3xl">🔒</div>
          <h3 class="text-xl font-black text-purple-950 mb-1">ركن التحقق النسائي الخاص</h3>
          <span class="inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 mb-3">مع أمين لجنة (المشرفة المختصة)</span>
          <p class="text-sm text-slate-600 font-semibold leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200 mb-5">
            تتحقق أمين لجنة المختصة من مطابقة الوجه لصورة بطاقة الرقم القومي خلف فاصل الخصوصية بعيداً عن باقي الناخبين، ثم تعودين لمكتب رئيس اللجنة لاستلام الورقة.
          </p>
          <button onclick="closeModal(); showToast('تم التحقق في خصوصية! عودي لمكتب رئيس اللجنة للتوقيع واستلام الورقة.', '✅', 'success'); advanceStep();" class="w-full py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-sm shadow cursor-pointer">
            ✅ تأكيد التحقق والعودة للمكتب
          </button>
        </div>`);
    }

    function openRollModal() {
      openModal(`
        <div class="p-6 text-center">
          <div class="w-16 h-16 mx-auto mb-3 rounded-full bg-emerald-100 border-2 border-emerald-300 flex items-center justify-center text-3xl">✍️</div>
          <h3 class="text-xl font-black text-[#0f2942] mb-1">التوقيع بالكشف واستلام الورقة</h3>
          <p class="text-xs text-slate-500 font-bold mb-4">عند أمين اللجنة — كشوفات الناخبين المفتوحة</p>
          <div class="text-right bg-amber-50 border border-amber-200 rounded-2xl p-3.5 mb-5 text-xs space-y-1.5 font-bold text-[#0f2942]">
            <div>✅ مراجعة الاسم في الكشف الورقي المفتوح</div>
            <div>✅ التوقيع / البصمة أمام الاسم</div>
            <div>📄 استلام بطاقة اقتراع مختومة (ستظهر في يد الشخصية)</div>
          </div>
          <button onclick="confirmReceiveBallot()" class="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow cursor-pointer">
            وقّع في الكشف واستلم ورقة الاقتراع
          </button>
        </div>`);
    }

    function confirmReceiveBallot() {
      hasBallot = true;
      document.getElementById('held-ballot-icon').classList.remove('hidden');
      closeModal();
      showToast(
        isVisualImpairmentMode()
          ? 'استلمت الورقة برفقة رئيس اللجنة؛ ادخل الآن خلف الساتر للمساعدة في الاختيار.'
          : 'استلمت الورقة! ادخل الآن خلف ساتر التصويت السري.',
        '📄',
        'success'
      );
      advanceStep();
    }

    const CANDIDATES = [
      { id: 'a', name: 'مرشح افتراضي (أ)', symbol: '⭐', label: 'النجمة' },
      { id: 'b', name: 'مرشح افتراضي (ب)', symbol: '🔺', label: 'المثلث' },
      { id: 'c', name: 'مرشح افتراضي (ج)', symbol: '🌙', label: 'الهلال' },
      { id: 'd', name: 'مرشح افتراضي (د)', symbol: '🔷', label: 'المعين' }
    ];
    let chosenCands = [];

    function openBallotModal() {
      chosenCands = [];
      const vi = isVisualImpairmentMode();
      openModal(`
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-lg font-black text-[#0f2942]">🗳️ خلف الساتر — ورقة الاقتراع</h3>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800">سري</span>
          </div>
          <div class="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mb-3">
            المطلوب: <strong>اختيار مرشح واحد فقط</strong>. (ترك الورقة فارغة أو اختيار أكثر من مرشح يُبطل الصوت).
          </div>
          ${vi ? `
          <div class="text-[11px] font-bold text-indigo-950 bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 mb-3 flex items-start gap-2">
            <span class="text-base shrink-0">⚖️</span>
            <span><strong>مرافقة رئيس اللجنة:</strong> رئيس اللجنة يساعدك في الاختيار خلف الساتر وفق ما تحدده أنت.</span>
          </div>` : isEscortMode() ? `
          <div class="text-[11px] font-bold text-rose-900 bg-rose-50 border border-rose-200 rounded-xl p-2.5 mb-3 flex items-start gap-2">
            <span class="text-base shrink-0">🔒</span>
            <span><strong>مسافة سرية تامة:</strong> المرافق <strong>ينتظر بالخارج بعيداً عن الساتر</strong> ولا يدخل معك أبداً، لضمان أن يكون اختيارك سرياً تماماً ولا يطلع عليه أحد.</span>
          </div>` : ''}
          <div id="ballot-paper-box" class="ballot-paper bg-[#fffdf8] border-2 border-slate-300 rounded-2xl p-3 space-y-2 mb-4">
            ${CANDIDATES.map((c, idx) => `
              <div onclick="toggleCand('${c.id}', this)" class="flex items-center justify-between p-2.5 rounded-xl border-2 border-slate-200 hover:border-[#0f2942] bg-white cursor-pointer transition">
                <div class="flex items-center gap-2.5">
                  <span class="text-2xl">${c.symbol}</span>
                  <div>
                    <div class="text-sm font-black text-[#0f2942]">${idx + 1}. ${c.name}</div>
                    <div class="text-[10px] font-bold text-slate-500">رمز: ${c.label}</div>
                  </div>
                </div>
                <div class="cb w-7 h-7 rounded-lg border-2 border-slate-300 flex items-center justify-center text-sm font-black text-emerald-700 bg-slate-50"></div>
              </div>`).join('')}
          </div>
          <button id="btn-fold" onclick="foldBallot()" class="w-full py-3 rounded-xl bg-[#0f2942] hover:bg-[#1e4268] text-white font-extrabold text-sm shadow cursor-pointer">
            📁 اطوِ الورقة لحفظ السرية
          </button>
        </div>`);
    }

    function toggleCand(id, row) {
      playClickTone(680);
      const cb = row.querySelector('.cb');
      if (chosenCands.includes(id)) {
        chosenCands = chosenCands.filter(x => x !== id);
        row.classList.remove('border-emerald-500', 'bg-emerald-50');
        cb.textContent = '';
      } else {
        chosenCands.push(id);
        row.classList.add('border-emerald-500', 'bg-emerald-50');
        cb.textContent = '✔';
      }
    }

    function foldBallot() {
      if (chosenCands.length === 1) voteResult = { valid: true, reason: 'اخترت مرشحاً واحداً فقط وطويت الورقة بشكل صحيح يحفظ سرية التصويت.' };
      else if (chosenCands.length === 0) voteResult = { valid: false, reason: 'الورقة فارغة (لم تختر أي مرشح)، لذلك يُعد الصوت باطلاً.' };
      else voteResult = { valid: false, reason: `اخترت (${chosenCands.length}) مرشحين والمطلوب واحد فقط، مما يُبطل الصوت.` };

      document.getElementById('ballot-paper-box').classList.add('ballot-folded');
      document.getElementById('btn-fold').disabled = true;
      setTimeout(() => {
        closeModal();
        showToast(
          isVisualImpairmentMode()
            ? 'تم طي الورقة؛ رئيس اللجنة سيساعدك في وضعها داخل صندوق الاقتراع.'
            : 'تم طي الورقة! توجّه إلى صندوق الاقتراع الشفاف.',
          '📦',
          'success'
        );
        advanceStep();
      }, 720);
    }

    function openBoxModal() {
      const vi = isVisualImpairmentMode();
      openModal(`
        <div class="p-6 text-center">
          <h3 class="text-xl font-black text-[#0f2942] mb-1">📦 صندوق الاقتراع الشفاف</h3>
          <p class="text-xs text-slate-500 font-bold mb-3">أسقط بطاقتك المطوية داخل الصندوق</p>
          ${vi ? `
          <div class="text-[11px] font-bold text-indigo-950 bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 mb-3 flex items-start gap-2 text-right">
            <span class="text-base shrink-0">⚖️</span>
            <span><strong>مساعدة رئيس اللجنة:</strong> رئيس اللجنة يساعدك في وضع البطاقة المطوية داخل الصندوق.</span>
          </div>` : isEscortMode() ? `
          <div class="text-[11px] font-bold text-sky-900 bg-sky-50 border border-sky-200 rounded-xl p-2.5 mb-3 flex items-start gap-2 text-right">
            <span class="text-base shrink-0">⚖️</span>
            <span><strong>توجيه رئيس اللجنة من مسافة محترمة:</strong> «تفضّل ضع البطاقة المطوية هنا في الصندوق — اختيارك سري تماماً ولا أطلع عليه».</span>
          </div>` : ''}
          <div class="relative h-48 flex flex-col items-center justify-end bg-slate-50 rounded-2xl border border-slate-200 p-4 mb-4 overflow-hidden">
            <div id="drop-paper" class="w-20 h-10 bg-amber-100 border-2 border-amber-500 rounded-md shadow flex items-center justify-center text-[10px] font-black text-amber-900 mb-2">بطاقة مطوية</div>
            <div class="w-40 h-24 bg-emerald-100/80 border-4 border-emerald-600 rounded-xl relative shadow-inner flex items-center justify-center">
              <div class="absolute -top-2 w-24 h-2 bg-[#0f2942] rounded-full"></div>
              <span class="text-xs font-black text-emerald-950">صندوق الاقتراع</span>
            </div>
          </div>
          <button id="btn-drop" onclick="doDropBallot()" class="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow cursor-pointer">
            ${vi ? '⬇️ ضع الورقة في الصندوق بمساعدة رئيس اللجنة' : '⬇️ أسقط الورقة في الصندوق'}
          </button>
        </div>`);
    }

    function doDropBallot() {
      document.getElementById('btn-drop').disabled = true;
      document.getElementById('drop-paper').classList.add('ballot-dropping');
      setTimeout(() => {
        hasBallot = false;
        document.getElementById('held-ballot-icon').classList.add('hidden');
        document.getElementById('box-papers-inside').innerHTML += `<div class="w-5 h-3 bg-amber-100 border border-amber-400 rotate-6 rounded-[2px]"></div>`;
        closeModal();
        showToast('أحسنت! عُد الآن لمكتب رئيس اللجنة لغمس إصبعك في الحبر الفسفوري.', '🫙', 'success');
        advanceStep();
      }, 1150);
    }

    function openInkModal() {
      openModal(`
        <div class="p-6 text-center">
          <h3 class="text-xl font-black text-[#0f2942] mb-1">🫙 الحبر الفسفوري</h3>
          <p class="text-xs text-slate-500 font-bold mb-3">اغمس إصبعك لإتمام الإجراء القانوني</p>
          <div class="text-xs font-extrabold text-amber-900 bg-amber-50 border border-amber-300 rounded-xl p-2.5 mb-3">
            يُطبَّق هذا الإجراء في <strong>الانتخابات الرئاسية أو الاستفتاء على الدستور</strong>.
          </div>
          <div class="relative h-48 flex flex-col items-center justify-end bg-fuchsia-50/70 rounded-2xl border border-fuchsia-200 p-4 mb-4 overflow-hidden">
            <div id="dip-finger" class="text-5xl mb-1" style="transform: translateY(-20px);">👇</div>
            <div class="w-28 h-20 bg-fuchsia-700 border-4 border-fuchsia-950 rounded-2xl relative shadow-lg flex items-center justify-center">
              <div class="absolute -top-3 w-16 h-4 bg-slate-900 rounded-t-md"></div>
              <span class="text-[11px] font-black text-fuchsia-100">حبر فسفوري</span>
            </div>
          </div>
          <button id="btn-ink" onclick="doInkDip()" class="w-full py-3 rounded-xl bg-fuchsia-700 hover:bg-fuchsia-800 text-white font-extrabold text-sm shadow cursor-pointer">
            🟣 اغمس إصبعك في الحبر
          </button>
        </div>`);
    }

    function doInkDip() {
      document.getElementById('btn-ink').disabled = true;
      document.getElementById('dip-finger').classList.add('finger-dipping');
      setTimeout(() => {
        hasInk = true;
        document.getElementById('inked-finger-badge').classList.remove('hidden');
        closeModal();

        if (isVisualImpairmentMode()) {
          showJudgeBubble('تم التحقق من الحبر الفسفوري؛ تفضل باستلام بطاقة الرقم القومي.', 5000);
        } else if (typeof showCompanionBubble === 'function') {
          showCompanionBubble('تم التحقق من الحبر الفسفوري؛ تفضل باستلام بطاقة الرقم القومي.');
        }

        showToast(
          'تم وضع الحبر الفسفوري؛ ارجع الآن إلى رئيس اللجنة لاستلام بطاقة الرقم القومي قبل الخروج.',
          '🪪',
          'info'
        );

        advanceStep();
      }, 1250);
    }

    function showSummary() {
      hideCompanionEscort();
      document.getElementById('screen-game').classList.add('hidden');
      document.getElementById('screen-summary').classList.remove('hidden');
      document.getElementById('summary-subtitle').textContent = `أتممت الجولة كاملة بشخصية «${selectedChar.name}»` + (isVisualImpairmentMode() ? ' (منسق الطابور للخارج ثم مرافقة رئيس اللجنة داخل اللجنة).' : isEscortMode() ? ' بمرافقة رئيس اللجنة مع حفظ السرية التامة.' : '.');
      document.getElementById('summary-char-svg').innerHTML = currentPlayerSvg();
      document.getElementById('summary-badge-title').textContent = selectedChar.badgeTitle;
      document.getElementById('summary-badge-desc').textContent = selectedChar.badgeDesc;

      const card = document.getElementById('summary-validity-card');
      const badge = document.getElementById('summary-validity-badge');
      if (voteResult.valid) {
        card.className = 'p-4 rounded-2xl border-2 text-right bg-emerald-50 border-emerald-300 text-emerald-950';
        badge.className = 'text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white';
        badge.textContent = '✅ صوت صحيح';
      } else {
        card.className = 'p-4 rounded-2xl border-2 text-right bg-rose-50 border-rose-300 text-rose-950';
        badge.className = 'text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white';
        badge.textContent = '⚠️ صوت باطل';
      }
      document.getElementById('summary-validity-reason').textContent = voteResult.reason;
    }

    function showToast(msg, icon = '🔒', type = 'warning') {
      const toast = document.getElementById('toast-msg');
      const inner = document.getElementById('toast-inner');
      const iconEl = document.getElementById('toast-icon') || document.querySelector('#toast-msg [data-toast-icon]');
      const textEl = document.getElementById('toast-text') || document.querySelector('#toast-msg [data-toast-text]');

      if (iconEl) iconEl.textContent = icon;
      if (textEl) textEl.textContent = msg;

      if (inner) {
        if (type === 'success') inner.className = 'flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-bold bg-emerald-800 text-white border-emerald-400';
        else if (type === 'info') inner.className = 'flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-bold bg-purple-900 text-white border-purple-400';
        else inner.className = 'flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border text-sm font-bold bg-[#0f2942] text-white border-amber-400';
      }

      if (!toast) return;
      toast.style.opacity = '1';
      toast.style.transform = 'translate(-50%, 0)';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translate(-50%, -16px)';
      }, 5000);
    }

    function setSocialDockOpen(open) {
      const dock = document.getElementById('social-dock');
      const links = document.getElementById('social-dock-links');
      const btn = document.getElementById('social-dock-toggle');
      if (!dock || !links || !btn) return;

      const isOpen = Boolean(open);
      dock.dataset.open = isOpen ? 'true' : 'false';
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? '❮' : '❯';
    }

    function toggleSocialDock(e) {
      if (e) e.stopPropagation();
      const dock = document.getElementById('social-dock');
      if (!dock) return;
      const isOpen = dock.dataset.open === 'true';
      setSocialDockOpen(!isOpen);
    }

    document.addEventListener('click', (e) => {
      const dock = document.getElementById('social-dock');
      if (!dock) return;
      if (dock.dataset.open === 'true' && !dock.contains(e.target)) {
        setSocialDockOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setSocialDockOpen(false);
      }
    });

    const PRIORITY_COMPANION_ROLES = new Set(['elderly', 'disability', 'special_needs']);

    function resolveCompanionState(character, state) {
      const isVI = Boolean(
        character?.isVisualImpaired ||
        character?.id === 'blind' ||
        character?.category === 'visual_impairment'
      );
      if (isVI) {
        const inside = currentScene === 'inside';
        return {
          judgeStaysPut: !inside,
          companionActive: !inside,
          companionSource: inside ? 'committee_chair' : 'queue_coordinator',
          companionLabel: inside ? 'رئيس اللجنة' : 'منسق الطابور',
          accompaniesThroughExit: inside,
          escortPhase: !inside
            ? 'outside_queue'
            : state?.step === 'exit'
              ? 'exited_with_voter'
              : 'inside_committee'
        };
      }

      const isPriority = Boolean(
        character?.isPriority ||
        character?.needsCompanion ||
        PRIORITY_COMPANION_ROLES.has(character?.category)
      );

      return {
        judgeStaysPut: true,
        companionActive: isPriority,
        companionSource: isPriority ? 'external_escort' : 'none',
        companionLabel: isPriority ? 'مرافق المقر الانتخابي' : null,
        accompaniesThroughExit: isPriority && state?.step !== 'idle',
        escortPhase: !isPriority
          ? 'none'
          : state?.step === 'exit'
            ? 'exited_with_voter'
            : 'inside_committee'
      };
    }

    function renderCompanionStatus(character, state) {
      const info = resolveCompanionState(character, state);
      const judgeBadge = document.getElementById('judge-status-badge');
      const companionBadge = document.getElementById('companion-status-badge');

      if (judgeBadge) {
        judgeBadge.textContent = info.judgeStaysPut
          ? 'رئيس اللجنة: ثابت في مقعده'
          : 'رئيس اللجنة: يرافق ذوي الإعاقة البصرية';
      }

      if (!companionBadge) return;

      if (!info.companionActive && info.companionSource !== 'committee_chair') {
        companionBadge.textContent = '';
        companionBadge.classList.add('hidden');
        return;
      }

      companionBadge.classList.remove('hidden');
      if (info.companionSource === 'committee_chair') {
        companionBadge.textContent = state?.step === 'exit'
          ? 'يرافقه رئيس اللجنة حتى الخروج'
          : 'مرافقة رئيس اللجنة داخل اللجنة';
      } else {
        companionBadge.textContent = info.escortPhase === 'exited_with_voter'
          ? `خرج مع الناخب (${info.companionLabel})`
          : `مرافق داخل اللجنة حتى الخروج (${info.companionLabel})`;
      }
    }

    document.addEventListener('DOMContentLoaded', () => {
      if (typeof renderAllLogos === 'function') {
        renderAllLogos();
      }
      if (typeof renderCharGrid === 'function') {
        renderCharGrid();
      }
    });