try {
  const SUPABASE_URL = 'TU_SUPABASE_URL'; 
  const SUPABASE_KEY = 'TU_SUPABASE_ANON_KEY'; 

  function safeLocalStorageGet(key) { try { return localStorage.getItem(key); } catch(e) { return null; } }
  function safeLocalStorageSet(key, val) { try { localStorage.setItem(key, val); } catch(e) {} }

  let analytics = {
    user_id: 'user_' + Math.random().toString(36).substr(2, 9),
    name: '', age: null, device: /Mobi|Android/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
    playtime: 0, correct_answers: 0, wrong_answers: 0,
    games_played: {}, pet_actions: {}, ai_questions: [], gamex: null
  };
  
  const savedId = safeLocalStorageGet('mathLiveUserId');
  if (savedId) analytics.user_id = savedId;
  else safeLocalStorageSet('mathLiveUserId', analytics.user_id);

  // OCULTAR VENTANA SI YA SE REGISTRÓ
  const savedName = safeLocalStorageGet('mathLiveUserName');
  const savedAge = safeLocalStorageGet('mathLiveUserAge');
  if (savedName && savedAge) {
    analytics.name = savedName;
    analytics.age = parseInt(savedAge);
    const regOverlay = document.getElementById('registerOverlay');
    if (regOverlay) regOverlay.classList.remove('active');
  }

  async function syncAnalytics() {
    if (!SUPABASE_URL || SUPABASE_URL === 'TU_SUPABASE_URL') return; 
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/user_stats?user_id=eq.${analytics.user_id}`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
        body: JSON.stringify(analytics)
      });
    } catch (e) { console.error("Error sync", e); }
  }

  setInterval(() => { analytics.playtime += 30; syncAnalytics(); }, 30000); 
  window.addEventListener('beforeunload', syncAnalytics); 

  const toast = document.getElementById('toast');
  function showToast(message) { if (!toast) return; toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3000); }

  // --- CONSENTIMIENTO PARENTAL ---
  const consentOverlay = document.getElementById('consentOverlay');
  const consentCheck = document.getElementById('consentCheck');
  const btnAcceptConsent = document.getElementById('btnAcceptConsent');
  const alreadyConsented = safeLocalStorageGet('mathLiveConsentAccepted');
  if (alreadyConsented && consentOverlay) {
    consentOverlay.classList.remove('active');
  }
  if (consentCheck && btnAcceptConsent) {
    consentCheck.addEventListener('change', () => {
      btnAcceptConsent.disabled = !consentCheck.checked;
      btnAcceptConsent.style.opacity = consentCheck.checked ? '1' : '0.5';
    });
    btnAcceptConsent.addEventListener('click', () => {
      if (!consentCheck.checked) { showToast("Por favor, marca la casilla de aceptación."); return; }
      safeLocalStorageSet('mathLiveConsentAccepted', 'true');
      consentOverlay.classList.remove('active');
    });
  }

  const registerOverlay = document.getElementById('registerOverlay');
  const btnRegister = document.getElementById('btnRegister');
  if (btnRegister) {
    btnRegister.addEventListener('click', () => {
      const name = document.getElementById('regName').value.trim();
      const age = document.getElementById('regAge').value.trim();
      if (!name || !age) { 
        showToast("Por favor, ingresa tu nombre y edad."); 
        return; 
      }
      analytics.name = name; analytics.age = parseInt(age);
      safeLocalStorageSet('mathLiveUserName', name);
      safeLocalStorageSet('mathLiveUserAge', age);
      registerOverlay.classList.remove('active');
      syncAnalytics();
      showToast("¡Bienvenido, " + name + "! 🎉");
    });
  }

  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navMenu = document.getElementById('navMenu');
  if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('open'));
  if (navMenu) navMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => navMenu.classList.remove('open')));

  // --- MODO NOCTURNO ---
  const darkModeToggle = document.getElementById('darkModeToggle');
  if (darkModeToggle) {
    const savedDark = safeLocalStorageGet('mathLiveDarkMode');
    if (savedDark === 'true') { document.body.classList.add('dark-mode'); darkModeToggle.textContent = '☀️'; }
    darkModeToggle.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      const isDark = document.body.classList.contains('dark-mode');
      darkModeToggle.textContent = isDark ? '☀️' : '🌙';
      safeLocalStorageSet('mathLiveDarkMode', isDark ? 'true' : 'false');
    });
  }

  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.activity-panel').forEach(panel => panel.classList.remove('active'));
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      analytics.games_played[btn.dataset.tab] = (analytics.games_played[btn.dataset.tab] || 0) + 1;
      syncAnalytics();
    });
  });

  let petData = { name: '', model: '', points: 10, xp: 0, level: 1, hunger: 80, happy: 80, health: 100, sleep: 100 };
  try { 
    const savedData = safeLocalStorageGet('matePetData'); 
    if (savedData) {
      petData = JSON.parse(savedData);
      if (petData.xp === undefined) petData.xp = 0;
      if (petData.level === undefined) petData.level = 1;
    } 
  } catch (e) {}
  
  function savePetData() { safeLocalStorageSet('matePetData', JSON.stringify(petData)); }

  const petWidget = document.getElementById('petWidget');
  const widgetToggleBtn = document.getElementById('widgetToggleBtn');
  const petNameInput = document.getElementById('petNameInput');
  const petPointsEl = document.getElementById('petPoints');
  const petLevelEl = document.getElementById('petLevel');
  const xpBar = document.getElementById('xpBar');
  const hungerBar = document.getElementById('hungerBar');
  const happyBar = document.getElementById('happyBar');
  const healthBar = document.getElementById('healthBar');
  const sleepBar = document.getElementById('sleepBar');

  if (petNameInput) {
    if (petData.name) petNameInput.value = petData.name;
    petNameInput.addEventListener('input', (e) => { petData.name = e.target.value; savePetData(); });
  }
  if (petWidget) {
    petWidget.addEventListener('click', (e) => {
      if (petWidget.classList.contains('collapsed') || e.target === widgetToggleBtn || e.target.closest('#widgetToggleBtn')) {
        petWidget.classList.toggle('collapsed');
      }
    });
  }

  function updateHUD() {
    if (petPointsEl) petPointsEl.textContent = petData.points;
    if (petLevelEl) petLevelEl.textContent = petData.level || 1;
    if (xpBar) {
      const currentLevelXp = (petData.level - 1) * 1000;
      const progress = ((petData.xp - currentLevelXp) / 1000) * 100;
      xpBar.style.width = Math.max(1, Math.min(100, progress)) + '%';
    }
    if (hungerBar) hungerBar.style.width = petData.hunger + '%';
    if (happyBar) happyBar.style.width = petData.happy + '%';
    if (healthBar) { healthBar.style.width = petData.health + '%'; healthBar.style.opacity = petData.health < 50 ? '0.6' : '1'; }
    if (sleepBar) sleepBar.style.width = petData.sleep + '%';
  }

  const widgetViewer = document.getElementById('modelViewer3D');
  const heroViewer = document.getElementById('heroModelViewer');
  const viewers = [widgetViewer, heroViewer].filter(v => v !== null);
  let idleAnimName, eatAnimName, playAnimName, sleepAnimName, jumpAnimName, hitAnimName, climbAnimName, fallAnimName;
  let isBusy = false, isPetSick = false, actionTimeout = null;

  function getEvolvedModelUrl() {
    if (!petData.model) return '';
    if (petData.level === 1) return petData.model;
    return petData.model.replace('.glb', `-${petData.level}.glb`);
  }

  async function doesModelExist(url) {
    try { const res = await fetch(url, { method: 'HEAD' }); return res.ok; } catch (e) { return true; }
  }

  function loadPetModel(src) { viewers.forEach(v => v.src = src); }
  function setAllViewersAnimation(animName) { viewers.forEach(v => { if (v && v.availableAnimations && v.availableAnimations.length > 0) v.animationName = animName; }); }

  viewers.forEach(v => {
    if (!v) return;
    v.addEventListener('load', () => {
      const errMsg = v.parentElement.querySelector('.model-error-msg');
      if (errMsg) errMsg.classList.add('hide');
      const animations = v.availableAnimations;
      if (animations && animations.length > 0) {
        if (!idleAnimName) { 
          idleAnimName = animations.find(a => a.toLowerCase().includes('idle')) || animations[0];
          eatAnimName = animations.find(a => a.toLowerCase().includes('eat'));
          sleepAnimName = animations.find(a => a.toLowerCase().includes('sleep'));
          playAnimName = animations.find(a => a.toLowerCase().includes('run'));
          jumpAnimName = animations.find(a => a.toLowerCase().includes('jump'));
          hitAnimName = animations.find(a => a.toLowerCase().includes('hit'));
          climbAnimName = animations.find(a => a.toLowerCase().includes('climb'));
          fallAnimName = animations.find(a => a.toLowerCase().includes('fall') || a.toLowerCase().includes('drop'));
        }
        if (!isBusy && idleAnimName) v.animationName = idleAnimName;
      }
    });
    v.addEventListener('error', () => {
      const errMsg = v.parentElement.querySelector('.model-error-msg');
      if (errMsg) {
        errMsg.innerHTML = '<div class="font-display text-xl italic font-light">Error al cargar</div><p class="text-sm">Falta el archivo 3D.</p>';
        errMsg.classList.remove('hide');
      }
    });
  });

  function playAction(animName, duration, force = false) {
    if (!animName) return;
    if (isBusy && !force) return;
    isBusy = true;
    setAllViewersAnimation(animName);
    clearTimeout(actionTimeout);
    actionTimeout = setTimeout(() => { 
      isBusy = false; 
      if (isPetSick && sleepAnimName) setAllViewersAnimation(sleepAnimName);
      else if (idleAnimName) setAllViewersAnimation(idleAnimName); 
    }, duration);
  }

  async function checkPetEvolution() {
    const newLevel = Math.floor(petData.xp / 1000) + 1;
    if (newLevel > (petData.level || 1)) {
      const newModelUrl = (newLevel === 1) ? petData.model : petData.model.replace('.glb', `-${newLevel}.glb`);
      const exists = await doesModelExist(newModelUrl);
      if (exists) {
        petData.level = newLevel;
        loadPetModel(newModelUrl);
        showToast("¡EVOLUCIÓN! Tu compañero ha subido al Nivel " + newLevel + " 🎉");
        if (jumpAnimName) playAction(jumpAnimName, 3000);
      }
      savePetData(); updateHUD();
    }
  }

  function checkPetStatus() {
    if (petData.health < 50) {
      if (!isPetSick) { isPetSick = true; showToast("Tu compañero se siente débil... ¡Resuelve retos!"); }
      if (!isBusy && sleepAnimName) setAllViewersAnimation(sleepAnimName);
    } else {
      if (isPetSick) { isPetSick = false; showToast("¡Tu compañero se siente mucho mejor!"); if (!isBusy && idleAnimName) setAllViewersAnimation(idleAnimName); }
    }
  }

  setInterval(() => {
    petData.health = Math.max(0, petData.health - 3);
    petData.hunger = Math.max(0, petData.hunger - 1);
    petData.sleep = Math.max(0, petData.sleep - 1);
    checkPetStatus(); savePetData(); updateHUD();
  }, 5000);

  const availablePets = [
    { id: 'modelo', name: 'Compañero 1', src: 'modelo.glb' }, { id: 'modelo1', name: 'Compañero 2', src: 'modelo1.glb' },
    { id: 'modelo2', name: 'Compañero 3', src: 'modelo2.glb' }, { id: 'modelo4', name: 'Compañero 4', src: 'modelo4.glb' },
    { id: 'modelo5', name: 'Compañero 5', src: 'modelo5.glb' }, { id: 'modelo6', name: 'Compañero 6', src: 'modelo6.glb' },
    { id: 'modelo7', name: 'Compañero 7', src: 'modelo7.glb' }, { id: 'modelo8', name: 'Compañero 8', src: 'modelo8.glb' }
  ];
  const selectionOverlay = document.getElementById('selectionOverlay');
  const petGrid = document.getElementById('petGrid');
  const btnSelectPet = document.getElementById('btnSelectPet');
  const closeSelection = document.getElementById('closeSelection');

  function initPetSelection() {
    if (!petGrid) return; petGrid.innerHTML = '';
    availablePets.forEach(pet => {
      const card = document.createElement('div');
      card.className = 'pet-card interactive';
      if (petData.model === pet.src) card.classList.add('selected');
      card.innerHTML = `<model-viewer src="${pet.src}" alt="${pet.name}" style="background: var(--bg); border-radius: 8px;"></model-viewer><h3 class="font-display text-xl mt-2">${pet.name}</h3>`;
      card.addEventListener('click', () => selectPet(pet));
      petGrid.appendChild(card);
    });
  }
  function selectPet(pet) { 
    petData.model = pet.src; petData.level = 1; petData.xp = 0; savePetData(); loadPetModel(pet.src); initPetSelection(); 
    showToast("¡Has elegido a " + pet.name + "!"); updateHUD();
  }
  if (btnSelectPet) btnSelectPet.addEventListener('click', () => { selectionOverlay.classList.add('active'); initPetSelection(); });
  if (closeSelection) closeSelection.addEventListener('click', () => selectionOverlay.classList.remove('active'));
  
  if (!petData.model || !availablePets.some(p => p.src === petData.model)) { 
    petData.model = availablePets[0].src; savePetData(); 
  }
  if (petData.model) loadPetModel(getEvolvedModelUrl());

  const btnFeed = document.getElementById('btnFeed'), btnPlay = document.getElementById('btnPlay'), btnSleep = document.getElementById('btnSleep');
  if (btnFeed) btnFeed.addEventListener('click', () => {
    if (isBusy) return;
    if (petData.points < 2) { showToast("¡Necesitas más puntos! Resuelve un reto."); if (hitAnimName) playAction(hitAnimName, 2000); return; }
    petData.points -= 2; petData.hunger = Math.min(100, petData.hunger + 15); petData.health = Math.min(100, petData.health + 5); petData.sleep = Math.max(0, petData.sleep - 5); 
    if (eatAnimName) playAction(eatAnimName, 3000);
    updateHUD(); savePetData(); showToast("¡" + (petData.name || "Tu compañero") + " está comiendo!");
    analytics.pet_actions.feed = (analytics.pet_actions.feed || 0) + 1; syncAnalytics();
  });
  if (btnPlay) btnPlay.addEventListener('click', () => {
    if (isBusy) return;
    if (petData.points < 2) { showToast("¡Necesitas más puntos! Resuelve un reto."); if (hitAnimName) playAction(hitAnimName, 2000); return; }
    petData.points -= 2; petData.happy = Math.min(100, petData.happy + 15); petData.hunger = Math.max(0, petData.hunger - 10); petData.sleep = Math.max(0, petData.sleep - 15); 
    if (playAnimName) playAction(playAnimName, 3000);
    updateHUD(); savePetData(); showToast("¡Jugando con " + (petData.name || "tu compañero") + "!");
    analytics.pet_actions.play = (analytics.pet_actions.play || 0) + 1; syncAnalytics();
  });
  if (btnSleep) btnSleep.addEventListener('click', () => {
    if (isBusy) return;
    if (petData.points < 2) { showToast("¡Necesitas más puntos! Resuelve un reto."); if (hitAnimName) playAction(hitAnimName, 2000); return; }
    petData.points -= 2; petData.sleep = Math.min(100, petData.sleep + 40); petData.health = Math.min(100, petData.health + 15); petData.hunger = Math.max(0, petData.hunger - 5); 
    if (sleepAnimName) playAction(sleepAnimName, 4000);
    updateHUD(); savePetData(); showToast((petData.name || "Tu compañero") + " está descansando...");
    analytics.pet_actions.sleep = (analytics.pet_actions.sleep || 0) + 1; syncAnalytics();
  });

  let currentDifficulty = 1, currentAnswer = 0;
  const difficultyBtns = document.querySelectorAll('.difficulty-btn');
  const mathQuestionEl = document.getElementById('mathQuestion');
  const mathOptionsContainer = document.getElementById('mathOptionsContainer');
  difficultyBtns.forEach(btn => btn.addEventListener('click', () => { difficultyBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active'); currentDifficulty = parseInt(btn.dataset.diff); generateQuestion(); }));
  
  function generateQuestion() {
    if (!mathQuestionEl || !mathOptionsContainer) return;
    let num1, num2, big, small;
    if (currentDifficulty === 1) { num1 = Math.floor(Math.random() * 10) + 1; num2 = Math.floor(Math.random() * 10) + 1; if (Math.random() > 0.5) { currentAnswer = num1 + num2; mathQuestionEl.textContent = `${num1} + ${num2} = ?`; } else { big = Math.max(num1, num2); small = Math.min(num1, num2); currentAnswer = big - small; mathQuestionEl.textContent = `${big} - ${small} = ?`; } } 
    else if (currentDifficulty === 2) { num1 = Math.floor(Math.random() * 5) + 2; num2 = Math.floor(Math.random() * 5) + 2; currentAnswer = num1 * num2; mathQuestionEl.textContent = `${num1} × ${num2} = ?`; } 
    else { num2 = Math.floor(Math.random() * 4) + 2; const result = Math.floor(Math.random() * 5) + 2; num1 = num2 * result; currentAnswer = result; mathQuestionEl.textContent = `${num1} ÷ ${num2} = ?`; }
    const options = [currentAnswer];
    while (options.length < 4) { let wrong = currentAnswer + (Math.floor(Math.random() * 7) - 3); if (wrong !== currentAnswer && wrong >= 0 && !options.includes(wrong)) options.push(wrong); }
    options.sort(() => Math.random() - 0.5); mathOptionsContainer.innerHTML = '';
    options.forEach(opt => { const btn = document.createElement('button'); btn.className = 'math-option interactive'; btn.textContent = opt; btn.addEventListener('click', () => checkAnswer(opt, btn)); mathOptionsContainer.appendChild(btn); });
  }
  function checkAnswer(selected, btn) {
    if (selected === currentAnswer) {
      btn.classList.add('correct'); petData.points += 10; petData.xp += 10; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 5); 
      showToast("¡Correcto! +10 puntos y +10 XP."); if (jumpAnimName) playAction(jumpAnimName, 2000); updateHUD(); savePetData(); checkPetEvolution(); setTimeout(generateQuestion, 1500);
      analytics.correct_answers++; syncAnalytics();
    } else { btn.classList.add('wrong'); showToast("¡Casi! Inténtalo de nuevo."); if (hitAnimName) playAction(hitAnimName, 1500); analytics.wrong_answers++; syncAnalytics(); }
  }

  const contactForm = document.getElementById('contactForm'), submitBtn = document.getElementById('submitBtn'), submitBtnText = document.getElementById('submitBtnText');
  if (contactForm) contactForm.addEventListener('submit', async (e) => {
    e.preventDefault(); if (submitBtnText) submitBtnText.textContent = "Enviando..."; if (submitBtn) submitBtn.disabled = true;
    const formData = new FormData(contactForm); const object = Object.fromEntries(formData); const json = JSON.stringify(object);
    try { const response = await fetch(contactForm.action, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: json }); const result = await response.json(); if (result.success) { showToast("¡Mensaje enviado con éxito!"); contactForm.reset(); } else { showToast("Hubo un error. Intenta de nuevo."); } } catch (error) { contactForm.submit(); }
    if (submitBtnText) submitBtnText.textContent = "Enviar mensaje"; if (submitBtn) submitBtn.disabled = false;
  });

  const aiBubble = document.getElementById('aiBubble'), aiChatWindow = document.getElementById('aiChatWindow'), closeAiChat = document.getElementById('closeAiChat'), aiMessages = document.getElementById('aiMessages'), aiInput = document.getElementById('aiInput'), aiSendBtn = document.getElementById('aiSendBtn');
  if (aiBubble) aiBubble.addEventListener('click', () => aiChatWindow.classList.add('open'));
  if (closeAiChat) closeAiChat.addEventListener('click', () => aiChatWindow.classList.remove('open'));
  async function sendAiMessage() {
    if (!aiInput || !aiMessages) return; const userText = aiInput.value.trim(); if (!userText) return;
    const userMsgEl = document.createElement('div'); userMsgEl.className = 'ai-msg user'; userMsgEl.textContent = userText; aiMessages.appendChild(userMsgEl); aiInput.value = ''; aiMessages.scrollTop = aiMessages.scrollHeight;
    const typingEl = document.createElement('div'); typingEl.className = 'ai-msg bot typing-indicator'; typingEl.textContent = "Escribiendo..."; aiMessages.appendChild(typingEl); aiMessages.scrollTop = aiMessages.scrollHeight;
    try { const systemPrompt = "Eres un profesor de matemáticas amigable para niños de 5 a 12 años. Explicas sumas, restas, multiplicaciones, divisiones, fracciones, figuras geométricas, porcentajes, dinero en pesos mexicanos (monedas y billetes) y medidas (longitud cm/m/km, peso g/kg y capacidad ml/L) de forma muy sencilla, usando ejemplos visuales y muchos emojis. Tus respuestas deben ser cortas y motivadoras."; const response = await puter.ai.chat(userText, { systemPrompt: systemPrompt }); typingEl.remove(); const botMsgEl = document.createElement('div'); botMsgEl.className = 'ai-msg bot'; botMsgEl.textContent = response.message.content || response; aiMessages.appendChild(botMsgEl); aiMessages.scrollTop = aiMessages.scrollHeight; } 
    catch (error) { typingEl.remove(); const errorMsgEl = document.createElement('div'); errorMsgEl.className = 'ai-msg bot'; errorMsgEl.textContent = "¡Ups! Se me desconectó el cerebro por un segundo. Intenta preguntarme de nuevo. 🤖"; aiMessages.appendChild(errorMsgEl); }
    analytics.ai_questions.push(userText); syncAnalytics();
  }
  if (aiSendBtn) aiSendBtn.addEventListener('click', sendAiMessage);
  if (aiInput) aiInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendAiMessage(); });

  let audioCtx = null;
  function playSound(type) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain(); osc.connect(gain); gain.connect(audioCtx.destination);
      if (type === 'jump' || type === 'climb') { osc.type = 'square'; osc.frequency.value = 440; osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1); osc.start(); osc.stop(audioCtx.currentTime + 0.1); } 
      else if (type === 'coin') { osc.type = 'triangle'; osc.frequency.value = 880; osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.05); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15); osc.start(); osc.stop(audioCtx.currentTime + 0.15); } 
      else if (type === 'pop') { osc.type = 'sine'; osc.frequency.value = 600; osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.05); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05); osc.start(); osc.stop(audioCtx.currentTime + 0.05); } 
      else if (type === 'fail') { osc.type = 'sawtooth'; osc.frequency.value = 200; osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.3); gain.gain.setValueAtTime(0.15, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3); osc.start(); osc.stop(audioCtx.currentTime + 0.3); }
    } catch(e) {}
  }
  updateHUD(); generateQuestion(); 

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js').catch(err => console.error('Error SW:', err)));

  const gamexData = [
    { dim: "1. Disfrute (Enjoyment)", questions: ["Jugar el juego fue divertido.", "Me gustó jugar el juego.", "Disfruté mucho jugando el juego.", "Mi experiencia de juego fue agradable.", "Creo que jugar el juego es muy entretenido.", "Jugaría a este juego por sí mismo, no solo cuando me lo pidan."] },
    { dim: "2. Absorción (Absorption)", questions: ["Jugar el juego me hizo olvidar dónde estoy.", "Me olvidé de mi entorno inmediato mientras jugaba.", "Después de jugar, sentí como si volviera al 'mundo real' tras un viaje.", "Jugar el juego me alejó de todo.", "Mientras jugaba, era completamente ajeno/a a todo lo que me rodeaba.", "Mientras jugaba, perdí la noción del tiempo."] },
    { dim: "3. Pensamiento Creativo (Creative Thinking)", questions: ["Jugar el juego despertó mi imaginación.", "Mientras jugaba me sentí creativo/a.", "Mientras jugaba sentí que podía explorar cosas.", "Mientras jugaba me sentí aventurero/a."] },
    { dim: "4. Activación (Activation)", questions: ["Mientras jugaba me sentí activado/a.", "Mientras jugaba me sentí inquieto/a.", "Mientras jugaba me sentí frenético/a.", "Mientras jugaba me sentí emocionado/a."] },
    { dim: "5. Ausencia de Afecto Negativo (Absence of Negative Affect)", questions: ["Mientras jugaba me sentí molesto/a.", "Mientras jugaba me sentí hostil.", "Mientras jugaba me sentí frustrado/a."] },
    { dim: "6. Dominio (Dominance)", questions: ["Mientras jugaba sentía que tenía el control.", "Mientras jugaba me sentí influyente.", "Mientras jugaba me sentí autónomo/a.", "Mientras jugaba me sentí seguro/a."] }
  ];
  
  const gamexForm = document.getElementById('gamexForm');
  if (gamexForm) {
    let html = '';
    gamexData.forEach((dimData, dIndex) => {
      html += `<div class="gamex-dimension"><h3>${dimData.dim}</h3>`;
      dimData.questions.forEach((q, qIndex) => {
        const qId = `gamex_${dIndex}_${qIndex}`;
        html += `
          <div class="gamex-question">
            <p>${q}</p>
            <div class="gamex-scale">
              <label>1<input type="radio" name="${qId}" value="1" required></label>
              <label>2<input type="radio" name="${qId}" value="2"></label>
              <label>3 (Neutral)<input type="radio" name="${qId}" value="3"></label>
              <label>4<input type="radio" name="${qId}" value="4"></label>
              <label>5<input type="radio" name="${qId}" value="5"></label>
            </div>
          </div>`;
      });
      html += `</div>`;
    });
    gamexForm.innerHTML = html;
  }

  const submitGamexBtn = document.getElementById('submitGamexBtn');
  if (submitGamexBtn) {
    submitGamexBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const formData = new FormData(gamexForm);
      let responses = {};
      let allAnswered = true;
      
      gamexData.forEach((dimData, dIndex) => {
        responses[dimData.dim] = [];
        dimData.questions.forEach((q, qIndex) => {
          const qId = `gamex_${dIndex}_${qIndex}`;
          const val = formData.get(qId);
          if (!val) allAnswered = false;
          responses[dimData.dim].push(val ? parseInt(val) : null);
        });
      });

      if (!allAnswered) {
        showToast("Por favor, responde todas las preguntas.");
        return;
      }

      analytics.gamex = responses;
      syncAnalytics();
      showToast("¡Gracias por tus respuestas! 📝");
      gamexForm.reset();
      submitGamexBtn.disabled = true;
      submitGamexBtn.textContent = "Enviado ✓";
    });
  }

  const levelShapes = [{ name: 'Triángulos', sides: 3, formula: 'P=3L, A=(b*h)/2' }, { name: 'Cuadrados', sides: 4, formula: 'P=4L, A=L^2' }, { name: 'Círculos', sides: 0, formula: 'P=2πr, A=πr^2' }, { name: 'Pentágonos', sides: 5, formula: 'P=5L, A=(P*a)/2' }, { name: 'Hexágonos', sides: 6, formula: 'P=6L, A=(P*a)/2' }];
  function initMiniGame1() {
    const canvas = document.getElementById('gameCanvas'); if (!canvas) return; const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height; const GRAVITY = 0.8, GROUND_Y = H - 60, MAX_JUMPS = 3, LEVEL_WIDTH = 2400;
    const runFrames = []; ['run.png', 'run2.png', 'run3.png'].forEach(src => { const img = new Image(); img.src = src; runFrames.push(img); });
    const player = { x: 100, y: GROUND_Y, w: 60, h: 70, vx: 0, vy: 0, speed: 5, jumpPower: 13, grounded: true, jumpsLeft: MAX_JUMPS, frameCount: 0 };
    let platforms = [], coins = [], enemies = [], keys = { left: false, right: false, jump: false }; let cameraX = 0, currentGameLevel = 1, totalCoins = 0, coinsCollected = 0, isLevelTransitioning = false;
    function drawShape(x, y, w, h, sides) { ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); if (sides === 0) { ctx.arc(x + w/2, y + h/2, w/2, 0, Math.PI * 2); } else if (sides === 4) { ctx.rect(x, y, w, h); } else if (sides === 3) { ctx.moveTo(x + w/2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); } else { let cx = x + w/2, cy = y + h/2, radius = w/2; for (let i = 0; i < sides; i++) { let angle = (Math.PI * 2 * i / sides) - Math.PI / 2; let px = cx + radius * Math.cos(angle), py = cy + radius * Math.sin(angle); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); } ctx.fill(); }
    function initGame() { player.x = 100; player.y = GROUND_Y; player.vy = 0; player.grounded = true; player.jumpsLeft = MAX_JUMPS; platforms = [{ x: 0, y: GROUND_Y, w: 600, h: H - GROUND_Y }, { x: 750, y: GROUND_Y, w: 600, h: H - GROUND_Y }, { x: 1500, y: GROUND_Y, w: 900, h: H - GROUND_Y }, { x: 200, y: 280, w: 120, h: 20 }, { x: 450, y: 220, w: 120, h: 20 }, { x: 850, y: 260, w: 150, h: 20 }, { x: 1100, y: 200, w: 120, h: 20 }, { x: 1600, y: 280, w: 100, h: 20 }, { x: 1850, y: 220, w: 120, h: 20 }, { x: 2100, y: 260, w: 150, h: 20 }]; coins = [{ x: 250, y: 240, r: 10 }, { x: 500, y: 180, r: 10 }, { x: 900, y: 220, r: 10 }, { x: 1150, y: 160, r: 10 }, { x: 1650, y: 240, r: 10 }, { x: 1900, y: 180, r: 10 }, { x: 2150, y: 220, r: 10 }, { x: 2300, y: 320, r: 10 }].map(c => ({...c, collected: false})); totalCoins = coins.length; coinsCollected = 0; let speed = 1.5 + (currentGameLevel - 1) * 0.5; enemies = [{ x: 350, y: GROUND_Y - 30, w: 30, h: 30, vx: speed, rangeStart: 300, rangeEnd: 550 }, { x: 950, y: GROUND_Y - 30, w: 30, h: 30, vx: speed, rangeStart: 800, rangeEnd: 1300 }, { x: 1700, y: GROUND_Y - 30, w: 30, h: 30, vx: speed, rangeStart: 1550, rangeEnd: 1800 }, { x: 2050, y: GROUND_Y - 30, w: 30, h: 30, vx: speed, rangeStart: 1950, rangeEnd: 2300 }]; }
    function gameLoop() { try { cameraX = player.x - W / 2 + player.w / 2; if (cameraX < 0) cameraX = 0; if (cameraX > LEVEL_WIDTH - W) cameraX = LEVEL_WIDTH - W; ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#87CEEB'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(-cameraX, 0); if (!isLevelTransitioning) { if (keys.left) player.vx = -player.speed; else if (keys.right) player.vx = player.speed; else player.vx = 0; player.x += player.vx; player.y += player.vy; player.vy += GRAVITY; if (player.x < 0) player.x = 0; if (player.x + player.w > LEVEL_WIDTH) player.x = LEVEL_WIDTH - player.w; if (player.y > H + 100) { showToast("¡Caíste! Reintentando Nivel " + currentGameLevel); initGame(); } let onGround = false; platforms.forEach(p => { ctx.fillStyle = '#8B4513'; if (p.y !== GROUND_Y) ctx.fillStyle = '#2a8c4a'; ctx.fillRect(p.x, p.y, p.w, p.h); if (player.x < p.x + p.w && player.x + player.w > p.x && player.y + player.h > p.y && player.y + player.h < p.y + p.h + 15 && player.vy > 0) { player.y = p.y - player.h; player.vy = 0; player.grounded = true; player.jumpsLeft = MAX_JUMPS; onGround = true; } }); if (!onGround) player.grounded = false; if (keys.jump && player.jumpsLeft > 0) { player.vy = -player.jumpPower; player.grounded = false; player.jumpsLeft--; keys.jump = false; playSound('jump'); } let shapeInfo = levelShapes[(currentGameLevel - 1) % levelShapes.length]; enemies.forEach(e => { e.x += e.vx; if (e.x < e.rangeStart || e.x + e.w > e.rangeEnd) e.vx *= -1; drawShape(e.x, e.y, e.w, e.h, shapeInfo.sides); ctx.font = 'bold 24px Space Grotesk'; const textWidth = ctx.measureText(shapeInfo.formula).width; ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; ctx.fillRect(e.x + e.w + 10, e.y - 5, textWidth + 16, 34); ctx.fillStyle = '#1a1814'; ctx.fillText(shapeInfo.formula, e.x + e.w + 18, e.y + 20); if (player.x < e.x + e.w && player.x + player.w > e.x && player.y + player.h > e.y) { showToast("¡Te atrapó un " + shapeInfo.name.slice(0, -1) + "! Reintentando..."); playSound('jump'); initGame(); } }); coins.forEach(c => { if (!c.collected) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fillStyle = '#FFD700'; ctx.fill(); ctx.closePath(); if (player.x < c.x + c.r && player.x + player.w > c.x - c.r && player.y < c.y + c.r && player.y + player.h > c.y - c.r) { c.collected = true; coinsCollected++; petData.points += 5; petData.xp += 5; petData.happy = Math.min(100, petData.happy + 2); petData.health = Math.min(100, petData.health + 1); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Moneda! (" + coinsCollected + "/" + totalCoins + ")"); playSound('coin'); if (coinsCollected === totalCoins) { isLevelTransitioning = true; if (currentGameLevel >= 5) { petData.points += 2; petData.xp += 50; petData.happy = Math.min(100, petData.happy + 10); petData.health = Math.min(100, petData.health + 5); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡VICTORIA! Completaste los 5 niveles. ¡+2 pts y +50 XP!"); if (jumpAnimName) playAction(jumpAnimName, 3000); setTimeout(() => { currentGameLevel = 1; isLevelTransitioning = false; initGame(); }, 3000); } else { currentGameLevel++; let nextShape = levelShapes[(currentGameLevel - 1) % levelShapes.length]; showToast("¡Nivel Completado! Prepárate para " + nextShape.name); setTimeout(() => { isLevelTransitioning = false; initGame(); }, 1500); } } } } }); } player.frameCount++; let currentFrame = (player.vx !== 0 || !player.grounded) ? runFrames[Math.floor(player.frameCount / 5) % runFrames.length] : runFrames[0]; if (currentFrame && currentFrame.complete && currentFrame.naturalWidth !== 0) { ctx.drawImage(currentFrame, player.x, player.y, player.w, player.h); } else { ctx.fillStyle = '#ff4d1f'; ctx.fillRect(player.x, player.y, player.w, player.h); } ctx.restore(); ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; ctx.font = 'bold 18px Space Grotesk, sans-serif'; ctx.fillText("Nivel " + currentGameLevel + "/5: " + (levelShapes[(currentGameLevel - 1) % levelShapes.length].name), 20, 30); ctx.fillText("Monedas: " + coinsCollected + "/" + totalCoins, 20, 55); } catch (e) { console.error("Error en el game loop:", e); } requestAnimationFrame(gameLoop); }
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') keys.left = true; if (e.key === 'ArrowRight') keys.right = true; if (e.key === ' ' || e.key === 'ArrowUp') { if (!keys.jump) keys.jump = true; e.preventDefault(); } });
    document.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft') keys.left = false; if (e.key === 'ArrowRight') keys.right = false; if (e.key === ' ' || e.key === 'ArrowUp') keys.jump = false; });
    const btnLeft = document.getElementById('btnLeft'), btnRight = document.getElementById('btnRight'), btnJump = document.getElementById('btnJump');
    function setupTouch(btn, key) { if(!btn) return; btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key] = true; }); btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[key] = false; }); btn.addEventListener('mousedown', () => keys[key] = true); btn.addEventListener('mouseup', () => keys[key] = false); btn.addEventListener('mouseleave', () => keys[key] = false); }
    setupTouch(btnLeft, 'left'); setupTouch(btnRight, 'right');
    if(btnJump) { btnJump.addEventListener('touchstart', (e) => { e.preventDefault(); keys.jump = true; }); btnJump.addEventListener('touchend', (e) => { e.preventDefault(); keys.jump = false; }); btnJump.addEventListener('mousedown', () => keys.jump = true); btnJump.addEventListener('mouseup', () => keys.jump = false); }
    initGame(); gameLoop();
  }
  initMiniGame1();

  let countNum1, countNum2, countIsAddition, countTarget, countTapped;
  const objectsContainer = document.getElementById('objectsContainer'), countPrompt = document.getElementById('countPrompt'), countStatus = document.getElementById('countStatus'), resetCountBtn = document.getElementById('resetCountBtn');
  function generateCountGame() { if (!objectsContainer) return; countIsAddition = Math.random() > 0.5; countNum1 = Math.floor(Math.random() * 5) + 2; countNum2 = Math.floor(Math.random() * 5) + 1; countTapped = 0; objectsContainer.innerHTML = ''; const emojis = ['🍎', '🔵', '⭐', '🐱', '🟢']; const emoji = emojis[Math.floor(Math.random() * emojis.length)]; if (countIsAddition) { countTarget = countNum1 + countNum2; countPrompt.textContent = `${countNum1} + ${countNum2} = ?`; countStatus.textContent = `Toca ${countTarget} objetos`; for (let i = 0; i < countTarget; i++) { const obj = document.createElement('div'); obj.className = 'count-obj interactive'; obj.innerHTML = `<span>${emoji}</span>`; obj.addEventListener('click', () => handleTap(obj)); objectsContainer.appendChild(obj); } } else { if (countNum2 > countNum1) [countNum1, countNum2] = [countNum2, countNum1]; countTarget = countNum2; countPrompt.textContent = `${countNum1} - ${countNum2} = ?`; countStatus.textContent = `Quita ${countTarget} objetos (tócalos)`; for (let i = 0; i < countNum1; i++) { const obj = document.createElement('div'); obj.className = 'count-obj interactive'; obj.innerHTML = `<span>${emoji}</span>`; obj.addEventListener('click', () => handleTap(obj)); objectsContainer.appendChild(obj); } } }
  function handleTap(obj) { if (obj.classList.contains('tapped')) return; obj.classList.add('tapped'); playSound('pop'); countTapped++; if (countTapped === countTarget) { petData.points += 10; petData.xp += 10; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 5); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Excelente! +10 puntos y +10 XP."); if (jumpAnimName) playAction(jumpAnimName, 2000); setTimeout(generateCountGame, 1500); analytics.correct_answers++; syncAnalytics(); } else if (countTapped > countTarget) { showToast("¡Oops! Tocaste demasiados. Reiniciando."); setTimeout(generateCountGame, 1000); analytics.wrong_answers++; syncAnalytics(); } }
  if (resetCountBtn) resetCountBtn.addEventListener('click', generateCountGame); generateCountGame();

  let grpIsMult, grpNum1, grpNum2, grpBoxes = [], grpPileItems = [], grpDistIndex = 0;
  const grpPrompt = document.getElementById('grpPrompt'), grpStatus = document.getElementById('grpStatus'), grpPileContainer = document.getElementById('grpPileContainer'), grpBoxesContainer = document.getElementById('grpBoxesContainer'), resetGrpBtn = document.getElementById('resetGrpBtn');
  function generateGrpGame() { if (!grpBoxesContainer) return; grpIsMult = Math.random() > 0.5; grpBoxes = []; grpPileItems = []; grpDistIndex = 0; grpPileContainer.innerHTML = ''; grpBoxesContainer.innerHTML = ''; const emojis = ['🍎', '🔵', '⭐', '🐱', '🟢', '🍊']; const currentEmoji = emojis[Math.floor(Math.random() * emojis.length)]; if (grpIsMult) { grpNum1 = Math.floor(Math.random() * 4) + 2; grpNum2 = Math.floor(Math.random() * 4) + 2; grpPrompt.textContent = `${grpNum1} × ${grpNum2} = ?`; grpStatus.textContent = `Toca cada caja ${grpNum2} veces`; for (let i = 0; i < grpNum1; i++) { const box = { count: 0, full: false, element: null }; const div = document.createElement('div'); div.className = 'grp-box interactive'; div.innerHTML = `<div class="grp-box-content"></div>`; div.addEventListener('click', () => handleMultTap(box, currentEmoji)); box.element = div; grpBoxes.push(box); grpBoxesContainer.appendChild(div); } } else { grpNum2 = Math.floor(Math.random() * 3) + 2; let mult = Math.floor(Math.random() * 3) + 2; grpNum1 = grpNum2 * mult; grpPrompt.textContent = `${grpNum1} ÷ ${grpNum2} = ?`; grpStatus.textContent = `Toca los objetos para repartir en ${grpNum2} cajas`; for (let i = 0; i < grpNum2; i++) { const div = document.createElement('div'); div.className = 'grp-box'; div.innerHTML = `<div class="grp-box-content"></div>`; grpBoxesContainer.appendChild(div); } for (let i = 0; i < grpNum1; i++) { const item = document.createElement('div'); item.className = 'grp-item-pile interactive'; item.innerHTML = `<span>${currentEmoji}</span>`; item.addEventListener('click', () => handleDivTap(item, currentEmoji)); grpPileContainer.appendChild(item); grpPileItems.push(item); } } }
  function handleMultTap(box, emoji) { if (box.full) return; box.count++; playSound('pop'); const content = box.element.querySelector('.grp-box-content'); content.innerHTML += `<span style="font-size: 1.8rem">${emoji}</span>`; if (box.count === grpNum2) { box.full = true; box.element.classList.add('full'); } if (grpBoxes.every(b => b.full)) { petData.points += 10; petData.xp += 10; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 5); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Excelente! +10 puntos y +10 XP."); if (jumpAnimName) playAction(jumpAnimName, 2000); setTimeout(generateGrpGame, 1500); analytics.correct_answers++; syncAnalytics(); } }
  function handleDivTap(item, emoji) { item.style.visibility = 'hidden'; playSound('pop'); const box = grpBoxesContainer.children[grpDistIndex]; const content = box.querySelector('.grp-box-content'); content.innerHTML += `<span style="font-size: 1.8rem">${emoji}</span>`; grpDistIndex = (grpDistIndex + 1) % grpNum2; if (grpPileItems.every(i => i.style.visibility === 'hidden')) { petData.points += 10; petData.xp += 10; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 5); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Excelente! +10 puntos y +10 XP."); if (jumpAnimName) playAction(jumpAnimName, 2000); setTimeout(generateGrpGame, 1500); analytics.correct_answers++; syncAnalytics(); } }
  if (resetGrpBtn) resetGrpBtn.addEventListener('click', generateGrpGame); generateGrpGame();

  let multLevel = 1, multExercise = 1, multErrors = 0, multBaseNum = 0, multCurrentTaps = 0, multCurrentMultiple = 0, multLastTapTime = 0, multTimerInterval = null, multIsGameOver = false, multHasStarted = false;
  const multTapArea = document.getElementById('multTapArea'), multBubblesContainer = document.getElementById('multBubblesContainer'), multLevelEl = document.getElementById('multLevel'), multExerciseEl = document.getElementById('multExercise'), multErrorsEl = document.getElementById('multErrors'), multTargetText = document.getElementById('multTargetText'), multStatus = document.getElementById('multStatus'), resetMultBtn = document.getElementById('resetMultBtn'), startMultBtn = document.getElementById('startMultBtn'), multProgressDots = document.getElementById('multProgressDots');
  function resetMultGameState() { multLevel = 1; multErrors = 0; multIsGameOver = false; multHasStarted = false; multCurrentTaps = 0; multCurrentMultiple = 0; multBubblesContainer.innerHTML = ''; multProgressDots.innerHTML = ''; multLevelEl.textContent = 0; multExerciseEl.textContent = 0; multErrorsEl.textContent = 0; multTargetText.textContent = "Prepárate"; multStatus.textContent = "Pulsa 'Comenzar' cuando estés listo"; multStatus.style.color = "var(--accent-2)"; multTapArea.classList.add('disabled'); clearInterval(multTimerInterval); if(startMultBtn) startMultBtn.style.display = 'inline-flex'; }
  function startMultLevel() { multBaseNum = Math.floor(Math.random() * 10) + 1; multCurrentMultiple = 0; multExercise = 1; multCurrentTaps = 0; multBubblesContainer.innerHTML = ''; multProgressDots.innerHTML = ''; for(let i = 0; i < multBaseNum; i++) { const dot = document.createElement('div'); dot.className = 'mult-progress-dot'; multProgressDots.appendChild(dot); } updateMultUI(); multStatus.textContent = "¡Toca " + multBaseNum + " veces seguidas!"; multStatus.style.color = "var(--accent-2)"; multTapArea.classList.remove('disabled'); startMultTimer(); }
  function updateMultUI() { multLevelEl.textContent = multLevel; multExerciseEl.textContent = multExercise; multErrorsEl.textContent = multErrors; multTargetText.textContent = "Toca " + multBaseNum + " veces (" + multCurrentTaps + "/" + multBaseNum + ")"; const dots = multProgressDots.children; for(let i = 0; i < dots.length; i++) { if(i < multCurrentTaps) dots[i].classList.add('active'); else dots[i].classList.remove('active'); } }
  function handleMultTap() { if (multIsGameOver || !multHasStarted) return; if (isBusy) { triggerMultError("¡Te adelantaste! Espera a que termine de escalar."); return; } multLastTapTime = Date.now(); multCurrentTaps++; playSound('climb'); updateMultUI(); if (multCurrentTaps === multBaseNum) { multCurrentMultiple += multBaseNum; const bubble = document.createElement('div'); bubble.className = 'mult-bubble'; bubble.textContent = multCurrentMultiple; multBubblesContainer.appendChild(bubble); petData.points += 10; petData.xp += 10; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 10); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Correcto! +10 pts y +10 XP. Múltiplo: " + multCurrentMultiple); multCurrentTaps = 0; multExercise++; if (multExercise > 10) { multLevel++; if (multLevel > 10) { multStatus.textContent = "¡Juego Completado! 🏆"; multStatus.style.color = "var(--accent)"; multIsGameOver = true; multHasStarted = false; clearInterval(multTimerInterval); if (jumpAnimName) playAction(jumpAnimName, 3000); showToast("¡Felicidades! Completaste todos los niveles."); return; } showToast("¡Nivel " + (multLevel - 1) + " completado!"); setTimeout(() => startMultLevel(), 1500); } else { multStatus.textContent = "¡Excelente! Sigue tocando " + multBaseNum + " veces."; if (climbAnimName) playAction(climbAnimName, 800); } analytics.correct_answers++; syncAnalytics(); } }
  function triggerMultError(reason) { if (multIsGameOver || !multHasStarted) return; multErrors++; multCurrentTaps = 0; updateMultUI(); playSound('fail'); if (multErrors >= 5) { multIsGameOver = true; multHasStarted = false; clearInterval(multTimerInterval); multStatus.textContent = "¡Caíste! Demasiados errores. Reiniciando..."; multStatus.style.color = "#ff4d4d"; multTapArea.classList.add('disabled'); if (fallAnimName) playAction(fallAnimName, 1500); if (sleepAnimName) setTimeout(() => { playAction(sleepAnimName, 3000); }, 1500); showToast("¡Te quedaste dormido! Volviendo al inicio..."); setTimeout(() => { resetMultGameState(); }, 4000); } else { multStatus.textContent = reason + " Llevas " + multErrors + "/5 errores."; multStatus.style.color = "#ff4d4d"; showToast(reason); } analytics.wrong_answers++; syncAnalytics(); }
  function startMultTimer() { clearInterval(multTimerInterval); multLastTapTime = Date.now(); multTimerInterval = setInterval(() => { if (multIsGameOver || !multHasStarted) return; if (Date.now() - multLastTapTime > 4000) { triggerMultError("¡Muy lento! Te demoraste más de 4 segundos."); multLastTapTime = Date.now(); } }, 500); }
  if (multTapArea) { multTapArea.addEventListener('click', handleMultTap); multTapArea.addEventListener('touchstart', (e) => { e.preventDefault(); handleMultTap(); }, { passive: false }); }
  if (startMultBtn) startMultBtn.addEventListener('click', () => { multHasStarted = true; startMultBtn.style.display = 'none'; startMultLevel(); });
  if (resetMultBtn) resetMultBtn.addEventListener('click', () => { resetMultGameState(); });
  resetMultGameState();

  let fracCurrentDenom = 0, fracShadedCount = 0, fracCorrectValue = 0;
  const fracPrompt = document.getElementById('fracPrompt'), fracStatus = document.getElementById('fracStatus'), fracDenomContainer = document.getElementById('fracDenomContainer'), fracSvg = document.getElementById('fracSvg'), checkFracBtn = document.getElementById('checkFracBtn'), resetFracBtn = document.getElementById('resetFracBtn');
  function generateFractionGame() { if (!fracPrompt) return; const operations = [{ text: "1/2 + 1/4 = ?", value: 3/4 }, { text: "1/2 + 1/3 = ?", value: 5/6 }, { text: "1/4 + 1/4 = ?", value: 1/2 }, { text: "3/4 - 1/4 = ?", value: 1/2 }, { text: "1/2 - 1/4 = ?", value: 1/4 }, { text: "1/2 * 1/2 = ?", value: 1/4 }, { text: "1/3 * 1/2 = ?", value: 1/6 }, { text: "1/2 ÷ 2 = ?", value: 1/4 }, { text: "1/4 ÷ 2 = ?", value: 1/8 }, { text: "2/3 + 1/3 = ?", value: 1 }, { text: "3/4 - 1/2 = ?", value: 1/4 }, { text: "1 - 1/2 = ?", value: 1/2 }]; const op = operations[Math.floor(Math.random() * operations.length)]; fracPrompt.textContent = op.text; fracCorrectValue = op.value; fracStatus.textContent = "Divide el círculo y pinta la respuesta correcta"; fracStatus.style.color = "var(--accent-2)"; fracDenomContainer.innerHTML = ''; fracSvg.innerHTML = ''; fracCurrentDenom = 0; fracShadedCount = 0; [2, 3, 4, 5, 6, 8].forEach(d => { const btn = document.createElement('button'); btn.className = 'frac-denom-btn interactive'; btn.textContent = `÷ ${d}`; btn.dataset.denom = d; btn.addEventListener('click', () => setFractionDenominator(d, btn)); fracDenomContainer.appendChild(btn); }); }
  function setFractionDenominator(denom, btn) { fracCurrentDenom = denom; fracShadedCount = 0; document.querySelectorAll('.frac-denom-btn').forEach(b => b.classList.remove('active')); if (btn) btn.classList.add('active'); let html = ''; const r = 40, cx = 50, cy = 50; for (let i = 0; i < denom; i++) { const startAngle = (i * 2 * Math.PI / denom) - Math.PI / 2; const endAngle = ((i + 1) * 2 * Math.PI / denom) - Math.PI / 2; const x1 = cx + r * Math.cos(startAngle); const y1 = cy + r * Math.sin(startAngle); const x2 = cx + r * Math.cos(endAngle); const y2 = cy + r * Math.sin(endAngle); const largeArc = (endAngle - startAngle) > Math.PI ? 1 : 0; html += `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z" class="frac-slice interactive" data-index="${i}" />`; } fracSvg.innerHTML = html; fracSvg.querySelectorAll('.frac-slice').forEach(slice => slice.addEventListener('click', () => toggleFractionSlice(slice))); }
  function toggleFractionSlice(slice) { if (slice.classList.contains('shaded')) { slice.classList.remove('shaded'); fracShadedCount--; } else { slice.classList.add('shaded'); fracShadedCount++; playSound('pop'); } }
  if (checkFracBtn) checkFracBtn.addEventListener('click', () => { if (fracCurrentDenom === 0 || fracShadedCount === 0) { showToast("Divide y pinta el círculo primero."); return; } const userValue = fracShadedCount / fracCurrentDenom; if (Math.abs(userValue - fracCorrectValue) < 0.01) { petData.points += 15; petData.xp += 15; petData.happy = Math.min(100, petData.happy + 5); petData.health = Math.min(100, petData.health + 5); updateHUD(); savePetData(); checkPetEvolution(); showToast("¡Fracción correcta! +15 puntos y +15 XP."); if (jumpAnimName) playAction(jumpAnimName, 2000); setTimeout(generateFractionGame, 1500); analytics.correct_answers++; syncAnalytics(); } else { showToast("¡Casi! Revisa tus porciones."); if (hitAnimName) playAction(hitAnimName, 1500); analytics.wrong_answers++; syncAnalytics(); } });
  if (resetFracBtn) resetFracBtn.addEventListener('click', generateFractionGame); generateFractionGame();

  // ============================================================
  // DIDÁCTICA VISUAL: APRENDER FRACCIONES PASO A PASO
  // ============================================================
  const fractionLessons = [
    {
      id: 'sum-mismo',
      title: 'Suma con mismo denominador',
      operation: '1/4 + 2/4 = ?',
      steps: [
        {
          title: 'Mira la primera fracción',
          text: '1/4 significa 1 pedacito pintado de 4 pedacitos iguales. 🍕',
          circles: [{ denom: 4, shaded: 1, label: '1/4' }]
        },
        {
          title: 'Mira la segunda fracción',
          text: '2/4 significa 2 pedacitos pintados de 4 iguales. 🍕',
          circles: [{ denom: 4, shaded: 2, label: '2/4' }]
        },
        {
          title: '¡Los pedacitos son del mismo tamaño!',
          text: 'Como los dos tienen 4 pedacitos iguales, podemos juntarlos. 😊',
          circles: [
            { denom: 4, shaded: 1, label: '1/4', op: '+' },
            { denom: 4, shaded: 2, label: '2/4' }
          ]
        },
        {
          title: '¡La respuesta es 3/4!',
          text: '1 + 2 = 3 pedacitos pintados. ¡Tachán! 🎉',
          circles: [{ denom: 4, shaded: 3, label: '3/4', celebrate: true }],
          reward: true
        }
      ]
    },
    {
      id: 'sum-distinto',
      title: 'Suma con distinto denominador',
      operation: '1/2 + 1/4 = ?',
      steps: [
        {
          title: 'Mira la primera fracción',
          text: '1/2 significa 1 pedacito pintado de 2 pedacitos iguales. 🍕',
          circles: [{ denom: 2, shaded: 1, label: '1/2' }]
        },
        {
          title: 'Mira la segunda fracción',
          text: '1/4 significa 1 pedacito pintado de 4 pedacitos más chiquitos. 🍕',
          circles: [{ denom: 4, shaded: 1, label: '1/4' }]
        },
        {
          title: '¡Oops! Los pedacitos son de distinto tamaño',
          text: 'No podemos juntarlos así porque son de tamaños diferentes. 🤔',
          circles: [
            { denom: 2, shaded: 1, label: '1/2', op: '+' },
            { denom: 4, shaded: 1, label: '1/4', warning: true }
          ]
        },
        {
          title: 'Cortamos el 1/2 en pedacitos más chiquitos',
          text: 'Si cortamos cada mitad en 2 partes, tenemos 4 pedacitos iguales. ¡1/2 es lo mismo que 2/4!',
          circles: [{ denom: 4, shaded: 2, label: '1/2 = 2/4', highlight: true, large: true }]
        },
        {
          title: '¡Ahora sí podemos sumar!',
          text: '2/4 + 1/4 = 3 pedacitos pintados. ¡La respuesta es 3/4! 🎉',
          circles: [{ denom: 4, shaded: 3, label: '3/4', celebrate: true }],
          reward: true
        }
      ]
    },
    {
      id: 'res-mismo',
      title: 'Resta con mismo denominador',
      operation: '3/4 - 1/4 = ?',
      steps: [
        {
          title: 'Empiezas con 3/4',
          text: 'Tienes 3 pedacitos pintados de 4 iguales. 🍕',
          circles: [{ denom: 4, shaded: 3, label: '3/4' }]
        },
        {
          title: 'Vamos a quitar 1 pedacito',
          text: 'El pedacito amarillo es el que vamos a borrar. ✏️',
          circles: [{ denom: 4, shaded: 3, label: 'quitar 1', removingIdx: 2 }]
        },
        {
          title: '¡Quitamos 1 pedacito!',
          text: 'Mira cómo desaparece un pedacito pintado. 👀',
          circles: [{ denom: 4, shaded: 2, label: 'quedan 2' }]
        },
        {
          title: '¡La respuesta es 2/4!',
          text: '3 - 1 = 2 pedacitos pintados. ¡Tachán! 🎉',
          circles: [{ denom: 4, shaded: 2, label: '2/4', celebrate: true }],
          reward: true
        }
      ]
    },
    {
      id: 'res-distinto',
      title: 'Resta con distinto denominador',
      operation: '1/2 - 1/4 = ?',
      steps: [
        {
          title: 'Empiezas con 1/2',
          text: 'Tienes 1 pedacito pintado de 2 iguales. 🍕',
          circles: [{ denom: 2, shaded: 1, label: '1/2' }]
        },
        {
          title: 'Vamos a quitar 1/4',
          text: 'Queremos borrar 1 pedacito de 4 más chiquitos. ¡Pero son de distinto tamaño! 🤔',
          circles: [
            { denom: 2, shaded: 1, label: '1/2', op: '-' },
            { denom: 4, shaded: 1, label: '1/4', warning: true }
          ]
        },
        {
          title: 'Cortamos el 1/2 en pedacitos más chiquitos',
          text: 'Cortamos cada mitad en 2 partes. ¡1/2 es lo mismo que 2/4!',
          circles: [{ denom: 4, shaded: 2, label: '1/2 = 2/4', highlight: true, large: true }]
        },
        {
          title: 'Ahora sí podemos quitar 1 pedacito',
          text: 'El pedacito amarillo es el que vamos a borrar. ✏️',
          circles: [{ denom: 4, shaded: 2, label: 'quitar 1', removingIdx: 1 }]
        },
        {
          title: '¡La respuesta es 1/4!',
          text: '2 - 1 = 1 pedacito pintado. ¡Tachán! 🎉',
          circles: [{ denom: 4, shaded: 1, label: '1/4', celebrate: true }],
          reward: true
        }
      ]
    }
  ];

  let currentLessonIdx = 0;
  let currentStepIdx = 0;
  let completedFracLessons = {};
  try {
    const savedLessons = safeLocalStorageGet('mathLiveFracLessons');
    if (savedLessons) completedFracLessons = JSON.parse(savedLessons);
  } catch(e) {}

  function saveCompletedLessons() { safeLocalStorageSet('mathLiveFracLessons', JSON.stringify(completedFracLessons)); }

  const fracLessonSelector = document.getElementById('fracLessonSelector');
  const fracLessonOp = document.getElementById('fracLessonOp');
  const fracLessonTitle = document.getElementById('fracLessonTitle');
  const fracStepIndicator = document.getElementById('fracStepIndicator');
  const fracStepTitle = document.getElementById('fracStepTitle');
  const fracStepText = document.getElementById('fracStepText');
  const fracStepVisual = document.getElementById('fracStepVisual');
  const fracPrevStepBtn = document.getElementById('fracPrevStepBtn');
  const fracNextStepBtn = document.getElementById('fracNextStepBtn');
  const fracPracticeBtn = document.getElementById('fracPracticeBtn');

  function initFractionLessonSelector() {
    if (!fracLessonSelector) return;
    fracLessonSelector.innerHTML = '';
    fractionLessons.forEach((lesson, idx) => {
      const btn = document.createElement('button');
      btn.className = 'frac-lesson-btn interactive';
      if (idx === currentLessonIdx) btn.classList.add('active');
      btn.textContent = (completedFracLessons[lesson.id] ? '✓ ' : '') + lesson.title;
      btn.addEventListener('click', () => {
        currentLessonIdx = idx;
        currentStepIdx = 0;
        initFractionLessonSelector();
        renderFractionLessonStep();
      });
      fracLessonSelector.appendChild(btn);
    });
  }

  function drawLessonCircle(denom, shaded, opts) {
    opts = opts || {};
    const wrapper = document.createElement('div');
    wrapper.className = 'flex flex-col items-center';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'frac-lesson-svg' + (opts.large ? ' large' : ''));

    const r = 40, cx = 50, cy = 50;
    if (denom === 1) {
      const circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circ.setAttribute('cx', cx);
      circ.setAttribute('cy', cy);
      circ.setAttribute('r', r);
      circ.setAttribute('class', 'frac-lesson-slice' + (shaded >= 1 ? ' shaded' : ''));
      svg.appendChild(circ);
    } else {
      for (let i = 0; i < denom; i++) {
        const startAngle = (i * 2 * Math.PI / denom) - Math.PI / 2;
        const endAngle = ((i + 1) * 2 * Math.PI / denom) - Math.PI / 2;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = (endAngle - startAngle) > Math.PI ? 1 : 0;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M ' + cx + ' ' + cy + ' L ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + x2 + ' ' + y2 + ' Z');
        let cls = 'frac-lesson-slice';
        if (i < shaded) cls += ' shaded';
        if (opts.removingIdx !== undefined && i === opts.removingIdx) cls += ' removing';
        path.setAttribute('class', cls);
        svg.appendChild(path);
      }
    }

    if (opts.celebrate) svg.classList.add('frac-step-celebrate');
    if (opts.warning) svg.classList.add('frac-step-warning');
    if (opts.highlight) svg.classList.add('frac-step-highlight');

    wrapper.appendChild(svg);

    if (opts.label) {
      const lbl = document.createElement('div');
      lbl.className = 'frac-lesson-label';
      lbl.textContent = opts.label;
      wrapper.appendChild(lbl);
    }

    const result = [wrapper];
    if (opts.op) {
      const opEl = document.createElement('div');
      opEl.className = 'frac-op-symbol';
      opEl.textContent = opts.op;
      result.push(opEl);
    }
    return result;
  }

  function renderFractionLessonStep() {
    const lesson = fractionLessons[currentLessonIdx];
    if (!lesson) return;
    const step = lesson.steps[currentStepIdx];

    if (fracLessonOp) fracLessonOp.textContent = lesson.operation;
    if (fracLessonTitle) fracLessonTitle.textContent = lesson.title;
    if (fracStepTitle) fracStepTitle.textContent = step.title;
    if (fracStepText) fracStepText.textContent = step.text;

    if (fracStepIndicator) {
      fracStepIndicator.innerHTML = '';
      lesson.steps.forEach((_, i) => {
        const dot = document.createElement('div');
        dot.className = 'frac-step-dot';
        if (i < currentStepIdx) dot.classList.add('done');
        if (i === currentStepIdx) dot.classList.add('active');
        fracStepIndicator.appendChild(dot);
      });
    }

    if (fracStepVisual) {
      fracStepVisual.innerHTML = '';
      step.circles.forEach(function(c) {
        const elements = drawLessonCircle(c.denom, c.shaded, c);
        elements.forEach(function(el) { fracStepVisual.appendChild(el); });
      });
    }

    if (fracPrevStepBtn) fracPrevStepBtn.style.display = currentStepIdx > 0 ? 'inline-flex' : 'none';
    if (fracNextStepBtn) fracNextStepBtn.style.display = currentStepIdx < lesson.steps.length - 1 ? 'inline-flex' : 'none';
    if (fracPracticeBtn) fracPracticeBtn.style.display = (currentStepIdx === lesson.steps.length - 1) ? 'inline-flex' : 'none';

    // Recompensa al completar el último paso de una lección nueva
    if (step.reward && !completedFracLessons[lesson.id]) {
      completedFracLessons[lesson.id] = true;
      saveCompletedLessons();
      petData.points += 5;
      petData.xp += 5;
      petData.happy = Math.min(100, petData.happy + 3);
      updateHUD();
      savePetData();
      checkPetEvolution();
      showToast("¡Aprendiste algo nuevo! +5 puntos y +5 XP 🌟");
      if (typeof jumpAnimName !== 'undefined' && jumpAnimName) playAction(jumpAnimName, 2000);
      if (typeof playSound === 'function') playSound('coin');
      initFractionLessonSelector();
      analytics.correct_answers = (analytics.correct_answers || 0) + 1;
      analytics.games_played['aprender-frac'] = (analytics.games_played['aprender-frac'] || 0) + 1;
      syncAnalytics();
    }
  }

  if (fracPrevStepBtn) fracPrevStepBtn.addEventListener('click', function() {
    if (currentStepIdx > 0) {
      currentStepIdx--;
      renderFractionLessonStep();
      if (typeof playSound === 'function') playSound('pop');
    }
  });

  if (fracNextStepBtn) fracNextStepBtn.addEventListener('click', function() {
    const lesson = fractionLessons[currentLessonIdx];
    if (currentStepIdx < lesson.steps.length - 1) {
      currentStepIdx++;
      renderFractionLessonStep();
      if (typeof playSound === 'function') playSound('pop');
    }
  });

  if (fracPracticeBtn) fracPracticeBtn.addEventListener('click', function() {
    // Cambiar a la pestaña de Fracciones (quiz)
    document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
    const fracTab = document.querySelector('.tab-btn[data-tab="fracciones"]');
    if (fracTab) {
      fracTab.classList.add('active');
      document.querySelectorAll('.activity-panel').forEach(function(p) { p.classList.remove('active'); });
      const fracPanel = document.getElementById('tab-fracciones');
      if (fracPanel) fracPanel.classList.add('active');
      analytics.games_played['fracciones'] = (analytics.games_played['fracciones'] || 0) + 1;
      syncAnalytics();
      showToast("¡Practica dividiendo el círculo!");
    }
  });

  initFractionLessonSelector();
  renderFractionLessonStep();
  // ===== FIN DIDÁCTICA FRACCIONES =====


  // ============================================================
  // GEOMETRÍA: ÁREAS, PERÍMETROS (2D) Y VOLÚMENES (3D)
  // ============================================================
  const PI_VALUE = 3.14;

  // Definición de figuras 2D: nombre, claves de parámetros, fórmulas (texto y función), SVG generator
  // Exponer a window para depuración / testing
  window.geoFigures2D = [
    {
      id: 'circulo', name: 'Círculo', params: [{ key: 'r', label: 'radio (r)', min: 2, max: 9 }],
      perimetro: { formulaDisplay: 'P = 2 × π × r', formulaAccept: ['2πr', '2pir', '2π×r', '2*pi*r', '2pir'.replace('i','i')], calc: (p) => 2 * PI_VALUE * p.r },
      area:      { formulaDisplay: 'A = π × r²  (π × r × r)', formulaAccept: ['πr²','pir2','pir^2','pi*r*r','πr×r','π*r*r','pirr'], calc: (p) => PI_VALUE * p.r * p.r }
    },
    {
      id: 'cuadrado', name: 'Cuadrado', params: [{ key: 'L', label: 'lado (L)', min: 2, max: 11 }],
      perimetro: { formulaDisplay: 'P = 4 × L', formulaAccept: ['4l','4×l','4*l'], calc: (p) => 4 * p.L },
      area:      { formulaDisplay: 'A = L²  (L × L)', formulaAccept: ['l²','l2','l^2','l*l','l×l'], calc: (p) => p.L * p.L }
    },
    {
      id: 'triangulo', name: 'Triángulo', params: [
        { key: 'b', label: 'base (b)', min: 2, max: 10 },
        { key: 'h', label: 'altura (h)', min: 2, max: 10 },
        { key: 'l1', label: 'lado 1', min: 2, max: 10 },
        { key: 'l2', label: 'lado 2', min: 2, max: 10 }
      ],
      perimetro: { formulaDisplay: 'P = b + lado1 + lado2', formulaAccept: ['b+l1+l2','b+l1+l2'.replace('l1','l').replace('l2','l'),'l1+l2+b','b+l+l'], calc: (p) => p.b + p.l1 + p.l2 },
      area:      { formulaDisplay: 'A = (b × h) ÷ 2', formulaAccept: ['(b*h)/2','b*h/2','bh/2','(b×h)÷2','(b*h)÷2','bxh/2'], calc: (p) => (p.b * p.h) / 2 }
    },
    {
      id: 'rectangulo', name: 'Rectángulo', params: [
        { key: 'b', label: 'base (b)', min: 2, max: 12 },
        { key: 'h', label: 'altura (h)', min: 2, max: 9 }
      ],
      perimetro: { formulaDisplay: 'P = 2 × (b + h)', formulaAccept: ['2(b+h)','2*(b+h)','2×(b+h)','2b+2h'], calc: (p) => 2 * (p.b + p.h) },
      area:      { formulaDisplay: 'A = b × h', formulaAccept: ['b*h','b×h','bh'], calc: (p) => p.b * p.h }
    },
    {
      id: 'pentagono', name: 'Pentágono (5 lados)', params: [
        { key: 'L', label: 'lado (L)', min: 2, max: 9 },
        { key: 'a', label: 'apotema (a)', min: 2, max: 8 }
      ],
      perimetro: { formulaDisplay: 'P = 5 × L', formulaAccept: ['5l','5×l','5*l'], calc: (p) => 5 * p.L },
      area:      { formulaDisplay: 'A = (P × a) ÷ 2', formulaAccept: ['(p*a)/2','p*a/2','pa/2','(5l*a)/2','(5la)/2'], calc: (p) => (5 * p.L * p.a) / 2 }
    },
    {
      id: 'hexagono', name: 'Hexágono (6 lados)', params: [
        { key: 'L', label: 'lado (L)', min: 2, max: 9 },
        { key: 'a', label: 'apotema (a)', min: 2, max: 8 }
      ],
      perimetro: { formulaDisplay: 'P = 6 × L', formulaAccept: ['6l','6×l','6*l'], calc: (p) => 6 * p.L },
      area:      { formulaDisplay: 'A = (P × a) ÷ 2', formulaAccept: ['(p*a)/2','p*a/2','pa/2','(6l*a)/2','(6la)/2'], calc: (p) => (6 * p.L * p.a) / 2 }
    },
    {
      id: 'octagono', name: 'Octágono (8 lados)', params: [
        { key: 'L', label: 'lado (L)', min: 2, max: 7 },
        { key: 'a', label: 'apotema (a)', min: 2, max: 8 }
      ],
      perimetro: { formulaDisplay: 'P = 8 × L', formulaAccept: ['8l','8×l','8*l'], calc: (p) => 8 * p.L },
      area:      { formulaDisplay: 'A = (P × a) ÷ 2', formulaAccept: ['(p*a)/2','p*a/2','pa/2','(8l*a)/2','(8la)/2'], calc: (p) => (8 * p.L * p.a) / 2 }
    },
    {
      id: 'decagono', name: 'Decágono (10 lados)', params: [
        { key: 'L', label: 'lado (L)', min: 2, max: 6 },
        { key: 'a', label: 'apotema (a)', min: 2, max: 8 }
      ],
      perimetro: { formulaDisplay: 'P = 10 × L', formulaAccept: ['10l','10×l','10*l'], calc: (p) => 10 * p.L },
      area:      { formulaDisplay: 'A = (P × a) ÷ 2', formulaAccept: ['(p*a)/2','p*a/2','pa/2','(10l*a)/2','(10la)/2'], calc: (p) => (10 * p.L * p.a) / 2 }
    }
  ];

  // Definición de figuras 3D
  window.geoFigures3D = [
    {
      id: 'cubo', name: 'Cubo', params: [{ key: 'L', label: 'lado (L)', min: 2, max: 9 }],
      formulaDisplay: 'V = L³  (L × L × L)',
      formulaAccept: ['l³','l3','l^3','l*l*l','l×l×l'],
      calc: (p) => p.L * p.L * p.L
    },
    {
      id: 'prisma-cuadrangular', name: 'Prisma Cuadrangular', params: [
        { key: 'L', label: 'lado base (L)', min: 2, max: 9 },
        { key: 'h', label: 'altura (h)', min: 2, max: 10 }
      ],
      formulaDisplay: 'V = L × L × h',
      formulaAccept: ['l*l*h','l×l×h','llh','l²*h','l2*h'],
      calc: (p) => p.L * p.L * p.h
    },
    {
      id: 'prisma-triangular', name: 'Prisma Triangular', params: [
        { key: 'b', label: 'base triángulo (b)', min: 2, max: 9 },
        { key: 'h', label: 'altura triángulo (h)', min: 2, max: 9 },
        { key: 'H', label: 'altura prisma (H)', min: 2, max: 10 }
      ],
      formulaDisplay: 'V = (b × h ÷ 2) × H',
      formulaAccept: ['(b*h/2)*h','(b*h/2)*H','(bh/2)h','b*h/2*H','((b*h)/2)*h'],
      calc: (p) => ((p.b * p.h) / 2) * p.H
    },
    {
      id: 'piramide', name: 'Pirámide Cuadrada', params: [
        { key: 'L', label: 'lado base (L)', min: 2, max: 9 },
        { key: 'h', label: 'altura (h)', min: 2, max: 10 }
      ],
      formulaDisplay: 'V = (L × L × h) ÷ 3',
      formulaAccept: ['(l*l*h)/3','l*l*h/3','llh/3','l²h/3','(l×l×h)÷3','l*l*h÷3'],
      calc: (p) => (p.L * p.L * p.h) / 3
    },
    {
      id: 'cilindro', name: 'Cilindro', params: [
        { key: 'r', label: 'radio (r)', min: 2, max: 7 },
        { key: 'h', label: 'altura (h)', min: 2, max: 10 }
      ],
      formulaDisplay: 'V = π × r² × h  (π × r × r × h)',
      formulaAccept: ['πr²h','pir2h','pir^2h','pi*r*r*h','π*r*r*h','πr×r×h','pirrh','pi*r²*h'],
      calc: (p) => PI_VALUE * p.r * p.r * p.h
    },
    {
      id: 'esfera', name: 'Esfera', params: [{ key: 'r', label: 'radio (r)', min: 2, max: 6 }],
      formulaDisplay: 'V = (4 × π × r³) ÷ 3',
      formulaAccept: ['(4πr³)/3','4pir3/3','4pir^3/3','(4/3)πr³','4/3pir3','(4πr3)/3','4*pi*r^3/3','(4/3)*pi*r^3'],
      calc: (p) => (4 * PI_VALUE * p.r * p.r * p.r) / 3
    }
  ];

  // --- Generadores de SVG ---
  function geoSvgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function geoLabel(svg, x, y, text) {
    const bg = geoSvgEl('rect', { x: x - 14, y: y - 7, width: 28, height: 11, rx: 3, class: 'geo-label-bg' });
    svg.appendChild(bg);
    const t = geoSvgEl('text', { x: x, y: y + 2, class: 'geo-label-text', 'text-anchor': 'middle' });
    t.textContent = text;
    svg.appendChild(t);
  }

  function geoPolygonPoints(cx, cy, r, sides, rotation) {
    rotation = rotation || -Math.PI / 2;
    let pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i * 2 * Math.PI / sides);
      pts.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
    }
    return pts.join(' ');
  }

  function buildGeoSVG2D(figure, params, mode) {
    const svg = geoSvgEl('svg', { viewBox: '0 0 120 120' });
    const cx = 60, cy = 60;
    let highlightClass = (mode === 'area') ? ' area-highlight' : '';

    switch (figure.id) {
      case 'circulo': {
        const r = 32;
        svg.appendChild(geoSvgEl('circle', { cx, cy, r, class: 'geo-shape-fill' + highlightClass }));
        if (mode === 'perimetro') {
          svg.appendChild(geoSvgEl('circle', { cx, cy, r, class: 'geo-perim-line' }));
        }
        // línea del radio
        svg.appendChild(geoSvgEl('line', { x1: cx, y1: cy, x2: cx + r, y2: cy, class: 'geo-dimension-line' }));
        geoLabel(svg, cx + r/2, cy - 4, 'r=' + params.r);
        break;
      }
      case 'cuadrado': {
        const L = 56;
        const x0 = cx - L/2, y0 = cy - L/2;
        svg.appendChild(geoSvgEl('rect', { x: x0, y: y0, width: L, height: L, class: 'geo-shape-fill' + highlightClass }));
        if (mode === 'perimetro') {
          svg.appendChild(geoSvgEl('rect', { x: x0, y: y0, width: L, height: L, class: 'geo-perim-line' }));
        }
        geoLabel(svg, cx, y0 + L + 8, 'L=' + params.L);
        geoLabel(svg, x0 - 14, cy, 'L=' + params.L);
        break;
      }
      case 'triangulo': {
        // triángulo isósceles simple: base b, lados l1, l2 (escalamos a la viewBox)
        const baseScale = 56 / params.b;
        const hScale = 48 / params.h;
        const bw = params.b * baseScale;
        const hh = params.h * hScale;
        const x0 = cx - bw/2, y0 = cy + hh/2;
        const x1 = cx + bw/2, y1 = cy + hh/2;
        const x2 = cx, y2 = cy - hh/2;
        const pts = x0+','+y0+' '+x1+','+y1+' '+x2+','+y2;
        svg.appendChild(geoSvgEl('polygon', { points: pts, class: 'geo-shape-fill' + highlightClass }));
        if (mode === 'perimetro') {
          svg.appendChild(geoSvgEl('polygon', { points: pts, class: 'geo-perim-line' }));
        }
        // línea de altura
        svg.appendChild(geoSvgEl('line', { x1: cx, y1: cy + hh/2, x2: cx, y2: cy - hh/2, class: 'geo-dimension-line' }));
        geoLabel(svg, cx, y0 + 10, 'b=' + params.b);
        geoLabel(svg, cx + 16, cy, 'h=' + params.h);
        geoLabel(svg, (x0+x2)/2 - 14, (y0+y2)/2, 'l=' + params.l1);
        geoLabel(svg, (x1+x2)/2 + 8, (y1+y2)/2, 'l=' + params.l2);
        break;
      }
      case 'rectangulo': {
        const baseScale = 70 / params.b;
        const hScale = 44 / params.h;
        const bw = params.b * baseScale;
        const hh = params.h * hScale;
        const x0 = cx - bw/2, y0 = cy - hh/2;
        svg.appendChild(geoSvgEl('rect', { x: x0, y: y0, width: bw, height: hh, class: 'geo-shape-fill' + highlightClass }));
        if (mode === 'perimetro') {
          svg.appendChild(geoSvgEl('rect', { x: x0, y: y0, width: bw, height: hh, class: 'geo-perim-line' }));
        }
        geoLabel(svg, cx, y0 + hh + 8, 'b=' + params.b);
        geoLabel(svg, x0 - 14, cy, 'h=' + params.h);
        break;
      }
      case 'pentagono': case 'hexagono': case 'octagono': case 'decagono': {
        const sidesMap = { pentagono: 5, hexagono: 6, octagono: 8, decagono: 10 };
        const sides = sidesMap[figure.id];
        const r = 38;
        const pts = geoPolygonPoints(cx, cy, r, sides);
        svg.appendChild(geoSvgEl('polygon', { points: pts, class: 'geo-shape-fill' + highlightClass }));
        if (mode === 'perimetro') {
          svg.appendChild(geoSvgEl('polygon', { points: pts, class: 'geo-perim-line' }));
        }
        // etiqueta de un lado (entre el primer y segundo vértice)
        const v = pts.split(' ');
        const p1 = v[0].split(',').map(Number);
        const p2 = v[1].split(',').map(Number);
        geoLabel(svg, (p1[0]+p2[0])/2, (p1[1]+p2[1])/2 + 6, 'L=' + params.L);
        // línea de apotema
        svg.appendChild(geoSvgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy + r * Math.cos(Math.PI/sides), class: 'geo-dimension-line' }));
        geoLabel(svg, cx + 14, cy + r * 0.5, 'a=' + params.a);
        break;
      }
    }
    return svg;
  }

  function buildGeoSVG3D(figure, params) {
    const svg = geoSvgEl('svg', { viewBox: '0 0 140 120' });
    const cx = 70, cy = 60;

    switch (figure.id) {
      case 'cubo': {
        const s = 38;
        const dx = 18, dy = -14;
        // cara frontal
        svg.appendChild(geoSvgEl('rect', { x: cx - s/2, y: cy - s/2 + 6, width: s, height: s, class: 'geo-shape-fill' }));
        // cara superior (paralelogramo)
        svg.appendChild(geoSvgEl('polygon', {
          points: (cx-s/2)+','+(cy-s/2+6)+' '+(cx-s/2+dx)+','+(cy-s/2+6+dy)+' '+(cx+s/2+dx)+','+(cy-s/2+6+dy)+' '+(cx+s/2)+','+(cy-s/2+6),
          class: 'geo-shape-fill', opacity: '0.7'
        }));
        // cara lateral
        svg.appendChild(geoSvgEl('polygon', {
          points: (cx+s/2)+','+(cy-s/2+6)+' '+(cx+s/2+dx)+','+(cy-s/2+6+dy)+' '+(cx+s/2+dx)+','+(cy+s/2+6+dy)+' '+(cx+s/2)+','+(cy+s/2+6),
          class: 'geo-shape-fill', opacity: '0.5'
        }));
        // aristas visibles
        svg.appendChild(geoSvgEl('line', { x1: cx-s/2, y1: cy-s/2+6, x2: cx-s/2+dx, y2: cy-s/2+6+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: cx+s/2, y1: cy-s/2+6, x2: cx+s/2+dx, y2: cy-s/2+6+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: cx+s/2+dx, y1: cy-s/2+6+dy, x2: cx+s/2+dx, y2: cy+s/2+6+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        geoLabel(svg, cx, cy + s/2 + 16, 'L=' + params.L);
        break;
      }
      case 'prisma-cuadrangular': {
        const w = 44, h = 32;
        const dx = 16, dy = -12;
        svg.appendChild(geoSvgEl('rect', { x: cx - w/2, y: cy - h/2 + 4, width: w, height: h, class: 'geo-shape-fill' }));
        svg.appendChild(geoSvgEl('polygon', {
          points: (cx-w/2)+','+(cy-h/2+4)+' '+(cx-w/2+dx)+','+(cy-h/2+4+dy)+' '+(cx+w/2+dx)+','+(cy-h/2+4+dy)+' '+(cx+w/2)+','+(cy-h/2+4),
          class: 'geo-shape-fill', opacity: '0.7'
        }));
        svg.appendChild(geoSvgEl('polygon', {
          points: (cx+w/2)+','+(cy-h/2+4)+' '+(cx+w/2+dx)+','+(cy-h/2+4+dy)+' '+(cx+w/2+dx)+','+(cy+h/2+4+dy)+' '+(cx+w/2)+','+(cy+h/2+4),
          class: 'geo-shape-fill', opacity: '0.5'
        }));
        svg.appendChild(geoSvgEl('line', { x1: cx+w/2, y1: cy-h/2+4, x2: cx+w/2+dx, y2: cy-h/2+4+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: cx+w/2+dx, y1: cy-h/2+4+dy, x2: cx+w/2+dx, y2: cy+h/2+4+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        geoLabel(svg, cx, cy + h/2 + 14, 'L=' + params.L);
        geoLabel(svg, cx + w/2 + 12, cy + 2, 'h=' + params.h);
        break;
      }
      case 'prisma-triangular': {
        const bw = 50, hh = 28, H = 38;
        const dx = 14, dy = -10;
        const x0 = cx - bw/2, y0 = cy + hh/2;
        const x1 = cx + bw/2, y1 = cy + hh/2;
        const x2 = cx, y2 = cy - hh/2 + 4;
        const pts = x0+','+y0+' '+x1+','+y1+' '+x2+','+y2;
        // cara triangular frontal
        svg.appendChild(geoSvgEl('polygon', { points: pts, class: 'geo-shape-fill' }));
        // cara superior
        svg.appendChild(geoSvgEl('polygon', {
          points: x0+','+y0+' '+(x0+dx)+','+(y0+dy)+' '+(x2+dx)+','+(y2+dy)+' '+x2+','+y2,
          class: 'geo-shape-fill', opacity: '0.6'
        }));
        // aristas traseras
        svg.appendChild(geoSvgEl('line', { x1: x0, y1: y0, x2: x0+dx, y2: y0+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: x2, y1: y2, x2: x2+dx, y2: y2+dy, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: x0+dx, y1: y0+dy, x2: x2+dx, y2: y2+dy, class: 'geo-perim-line', 'stroke-width': 1, 'stroke-dasharray': '2,1.5' }));
        geoLabel(svg, cx, y0 + 12, 'b=' + params.b);
        geoLabel(svg, cx + 18, cy - 4, 'h=' + params.h);
        geoLabel(svg, cx + bw/2 + 16, cy + 2, 'H=' + params.H);
        break;
      }
      case 'piramide': {
        const baseW = 50;
        const x0 = cx - baseW/2, y0 = cy + 18;
        const x1 = cx + baseW/2, y1 = cy + 18;
        const apexX = cx, apexY = cy - 30;
        const dx = 14, dy = -8;
        // base frontal
        svg.appendChild(geoSvgEl('polygon', { points: x0+','+y0+' '+x1+','+y1+' '+(x1+dx)+','+(y1+dy)+' '+(x0+dx)+','+(y0+dy), class: 'geo-shape-fill', opacity: '0.5' }));
        // cara frontal (triángulo)
        svg.appendChild(geoSvgEl('polygon', { points: x0+','+y0+' '+x1+','+y1+' '+apexX+','+apexY, class: 'geo-shape-fill' }));
        // cara lateral
        svg.appendChild(geoSvgEl('polygon', { points: x1+','+y1+' '+(x1+dx)+','+(y1+dy)+' '+apexX+','+apexY, class: 'geo-shape-fill', opacity: '0.7' }));
        // arista trasera
        svg.appendChild(geoSvgEl('line', { x1: x0+dx, y1: y0+dy, x2: apexX, y2: apexY, class: 'geo-perim-line', 'stroke-width': 1, 'stroke-dasharray': '2,1.5' }));
        geoLabel(svg, cx, y0 + 12, 'L=' + params.L);
        geoLabel(svg, cx + 16, cy - 6, 'h=' + params.h);
        break;
      }
      case 'cilindro': {
        const r = 24, h = 50;
        const topY = cy - h/2, botY = cy + h/2;
        // cuerpo
        svg.appendChild(geoSvgEl('rect', { x: cx - r, y: topY, width: r*2, height: h, class: 'geo-shape-fill' }));
        // tapa superior (elipse)
        svg.appendChild(geoSvgEl('ellipse', { cx, cy: topY, rx: r, ry: 7, class: 'geo-shape-fill', opacity: '0.8' }));
        // tapa inferior (semi-elipse)
        svg.appendChild(geoSvgEl('path', {
          d: 'M ' + (cx - r) + ' ' + botY + ' A ' + r + ' 7 0 0 0 ' + (cx + r) + ' ' + botY,
          class: 'geo-perim-line', 'stroke-width': 1.5
        }));
        // líneas laterales
        svg.appendChild(geoSvgEl('line', { x1: cx - r, y1: topY, x2: cx - r, y2: botY, class: 'geo-perim-line', 'stroke-width': 1 }));
        svg.appendChild(geoSvgEl('line', { x1: cx + r, y1: topY, x2: cx + r, y2: botY, class: 'geo-perim-line', 'stroke-width': 1 }));
        // radio
        svg.appendChild(geoSvgEl('line', { x1: cx, y1: topY, x2: cx + r, y2: topY, class: 'geo-dimension-line' }));
        geoLabel(svg, cx + r/2, topY - 4, 'r=' + params.r);
        geoLabel(svg, cx + r + 12, cy, 'h=' + params.h);
        break;
      }
      case 'esfera': {
        const r = 40;
        svg.appendChild(geoSvgEl('circle', { cx, cy, r, class: 'geo-shape-fill' }));
        // ecuador
        svg.appendChild(geoSvgEl('ellipse', { cx, cy, rx: r, ry: 10, class: 'geo-perim-line', 'stroke-width': 1, opacity: '0.6' }));
        // meridiano
        svg.appendChild(geoSvgEl('ellipse', { cx, cy, rx: 10, ry: r, class: 'geo-perim-line', 'stroke-width': 1, opacity: '0.6' }));
        // radio
        svg.appendChild(geoSvgEl('line', { x1: cx, y1: cy, x2: cx + r * 0.7, y2: cy - r * 0.7, class: 'geo-dimension-line' }));
        geoLabel(svg, cx + r * 0.45, cy - r * 0.45, 'r=' + params.r);
        break;
      }
    }
    return svg;
  }

  // --- Generación de ejercicios 2D ---
  let geo2dDifficulty = 'perimetro';
  let geo2dCurrent = null;
  let geo2dStreak = 0, geo2dCorrect = 0, geo2dTotal = 0;
  let geo3dStreak = 0, geo3dCorrect = 0, geo3dTotal = 0;
  let geo3dCurrent = null;
  window.geo2dCurrent = null; window.geo3dCurrent = null;

  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

  function generateParams(paramDefs) {
    const p = {};
    paramDefs.forEach(def => { p[def.key] = randInt(def.min, def.max); });
    return p;
  }

  function normalizeFormula(s) {
    if (!s) return '';
    return s.toLowerCase().replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/²/g, '2').replace(/³/g, '3');
  }

  function generateGeo2DExercise() {
    const figure = pickRandom(geoFigures2D);
    const params = generateParams(figure.params);
    let mode;
    if (geo2dDifficulty === 'mixto') mode = Math.random() < 0.5 ? 'perimetro' : 'area';
    else mode = geo2dDifficulty;
    const formulaDef = figure[mode];
    const correctValue = formulaDef.calc(params);
    // Redondear a 2 decimales para círculo
    const rounded = Math.round(correctValue * 100) / 100;
    geo2dCurrent = { figure, params, mode, formulaDef, correctValue: rounded };
    window.geo2dCurrent = geo2dCurrent;
    renderGeo2DExercise();
  }

  function renderGeo2DExercise() {
    const container = document.getElementById('geo2dExercise');
    if (!container || !geo2dCurrent) return;
    const { figure, params, mode, formulaDef } = geo2dCurrent;
    const opLabel = mode === 'perimetro' ? 'Perímetro' : 'Área';
    const unit = mode === 'perimetro' ? 'cm' : 'cm²';

    container.innerHTML = '';
    const visual = document.createElement('div');
    visual.className = 'geo-visual';
    const figName = document.createElement('div');
    figName.className = 'geo-figure-name';
    figName.textContent = figure.name;
    visual.appendChild(figName);
    visual.appendChild(buildGeoSVG2D(figure, params, mode));

    const form = document.createElement('div');
    form.className = 'geo-form';
    const question = document.createElement('div');
    question.className = 'geo-question';
    question.textContent = 'Calcula el ' + opLabel.toLowerCase() + ' de este ' + figure.name.toLowerCase();
    form.appendChild(question);

    // Campo fórmula
    const fField = document.createElement('div');
    fField.className = 'geo-field';
    const fLabel = document.createElement('label');
    fLabel.textContent = '1. Escribe la fórmula';
    fField.appendChild(fLabel);
    const fHint = document.createElement('div');
    fHint.className = 'geo-formula-hint';
    fHint.textContent = 'Pista: ' + formulaDef.formulaDisplay;
    fField.appendChild(fHint);
    const fInput = document.createElement('input');
    fInput.type = 'text';
    fInput.className = 'geo-input interactive';
    fInput.id = 'geo2dFormulaInput';
    fInput.placeholder = 'ej: ' + formulaDef.formulaAccept[0];
    fField.appendChild(fInput);
    form.appendChild(fField);

    // Campo valor
    const vField = document.createElement('div');
    vField.className = 'geo-field';
    const vLabel = document.createElement('label');
    vLabel.textContent = '2. Escribe el resultado (en ' + unit + ')';
    vField.appendChild(vLabel);
    const vInput = document.createElement('input');
    vInput.type = 'number';
    vInput.className = 'geo-input interactive';
    vInput.id = 'geo2dValueInput';
    vInput.placeholder = '?';
    vField.appendChild(vInput);
    form.appendChild(vField);

    container.appendChild(visual);
    container.appendChild(form);

    const feedback = document.getElementById('geo2dFeedback');
    if (feedback) { feedback.textContent = ''; feedback.className = 'geo-feedback'; }
  }

  function checkGeo2D() {
    if (!geo2dCurrent) return;
    const fInput = document.getElementById('geo2dFormulaInput');
    const vInput = document.getElementById('geo2dValueInput');
    const feedback = document.getElementById('geo2dFeedback');
    if (!fInput || !vInput) return;

    const userFormula = normalizeFormula(fInput.value);
    const userValue = parseFloat(vInput.value);
    const accepted = geo2dCurrent.formulaDef.formulaAccept.map(normalizeFormula);
    const formulaOk = accepted.includes(userFormula);
    const valueOk = !isNaN(userValue) && Math.abs(userValue - geo2dCurrent.correctValue) < 0.5;

    geo2dTotal++;
    if (formulaOk && valueOk) {
      geo2dCorrect++;
      geo2dStreak++;
      fInput.classList.add('correct');
      vInput.classList.add('correct');
      feedback.textContent = '¡Correcto! ' + geo2dCurrent.formulaDef.formulaDisplay + ' = ' + geo2dCurrent.correctValue + ' cm' + (geo2dCurrent.mode === 'area' ? '²' : '');
      feedback.className = 'geo-feedback ok';
      petData.points += 10;
      petData.xp += 10;
      petData.happy = Math.min(100, petData.happy + 5);
      petData.health = Math.min(100, petData.health + 5);
      updateHUD(); savePetData(); checkPetEvolution();
      showToast('¡Bien hecho! +10 pts y +10 XP');
      if (typeof jumpAnimName !== 'undefined' && jumpAnimName) playAction(jumpAnimName, 2000);
      if (typeof playSound === 'function') playSound('coin');
      analytics.correct_answers++;
      analytics.games_played['geometria-2d'] = (analytics.games_played['geometria-2d'] || 0) + 1;
      syncAnalytics();
      setTimeout(generateGeo2DExercise, 1800);
    } else {
      geo2dStreak = 0;
      if (!formulaOk) fInput.classList.add('wrong');
      if (!valueOk) vInput.classList.add('wrong');
      let msg = '';
      if (!formulaOk && !valueOk) msg = 'Revisa la fórmula y el cálculo.';
      else if (!formulaOk) msg = 'La fórmula no es correcta. Pista: ' + geo2dCurrent.formulaDef.formulaDisplay;
      else msg = 'Cálculo incorrecto. Vuelve a multiplicar/sumar.';
      feedback.textContent = msg + ' (Respuesta: ' + geo2dCurrent.correctValue + ')';
      feedback.className = 'geo-feedback err';
      if (typeof hitAnimName !== 'undefined' && hitAnimName) playAction(hitAnimName, 1500);
      if (typeof playSound === 'function') playSound('fail');
      analytics.wrong_answers++;
      syncAnalytics();
      setTimeout(() => { fInput.classList.remove('wrong'); vInput.classList.remove('wrong'); }, 600);
    }
    updateGeo2DStats();
  }

  function updateGeo2DStats() {
    const s = document.getElementById('geo2dStreak');
    const c = document.getElementById('geo2dCorrect');
    const t = document.getElementById('geo2dTotal');
    if (s) s.textContent = geo2dStreak;
    if (c) c.textContent = geo2dCorrect;
    if (t) t.textContent = geo2dTotal;
  }

  // --- Generación de ejercicios 3D ---
  function generateGeo3DExercise() {
    const figure = pickRandom(geoFigures3D);
    const params = generateParams(figure.params);
    const correctValue = figure.calc(params);
    const rounded = Math.round(correctValue * 100) / 100;
    geo3dCurrent = { figure, params, correctValue: rounded };
    window.geo3dCurrent = geo3dCurrent;
    renderGeo3DExercise();
  }

  function renderGeo3DExercise() {
    const container = document.getElementById('geo3dExercise');
    if (!container || !geo3dCurrent) return;
    const { figure, params } = geo3dCurrent;

    container.innerHTML = '';
    const visual = document.createElement('div');
    visual.className = 'geo-visual';
    const figName = document.createElement('div');
    figName.className = 'geo-figure-name';
    figName.textContent = figure.name;
    visual.appendChild(figName);
    visual.appendChild(buildGeoSVG3D(figure, params));

    const form = document.createElement('div');
    form.className = 'geo-form';
    const question = document.createElement('div');
    question.className = 'geo-question';
    question.textContent = 'Calcula el volumen del ' + figure.name.toLowerCase();
    form.appendChild(question);

    const fField = document.createElement('div');
    fField.className = 'geo-field';
    const fLabel = document.createElement('label');
    fLabel.textContent = '1. Escribe la fórmula';
    fField.appendChild(fLabel);
    const fHint = document.createElement('div');
    fHint.className = 'geo-formula-hint';
    fHint.textContent = 'Pista: ' + figure.formulaDisplay;
    fField.appendChild(fHint);
    const fInput = document.createElement('input');
    fInput.type = 'text';
    fInput.className = 'geo-input interactive';
    fInput.id = 'geo3dFormulaInput';
    fInput.placeholder = 'ej: ' + figure.formulaAccept[0];
    fField.appendChild(fInput);
    form.appendChild(fField);

    const vField = document.createElement('div');
    vField.className = 'geo-field';
    const vLabel = document.createElement('label');
    vLabel.textContent = '2. Escribe el resultado (en cm³)';
    vField.appendChild(vLabel);
    const vInput = document.createElement('input');
    vInput.type = 'number';
    vInput.className = 'geo-input interactive';
    vInput.id = 'geo3dValueInput';
    vInput.placeholder = '?';
    vField.appendChild(vInput);
    form.appendChild(vField);

    container.appendChild(visual);
    container.appendChild(form);

    const feedback = document.getElementById('geo3dFeedback');
    if (feedback) { feedback.textContent = ''; feedback.className = 'geo-feedback'; }
  }

  function checkGeo3D() {
    if (!geo3dCurrent) return;
    const fInput = document.getElementById('geo3dFormulaInput');
    const vInput = document.getElementById('geo3dValueInput');
    const feedback = document.getElementById('geo3dFeedback');
    if (!fInput || !vInput) return;

    const userFormula = normalizeFormula(fInput.value);
    const userValue = parseFloat(vInput.value);
    const accepted = geo3dCurrent.figure.formulaAccept.map(normalizeFormula);
    const formulaOk = accepted.includes(userFormula);
    const valueOk = !isNaN(userValue) && Math.abs(userValue - geo3dCurrent.correctValue) < 0.5;

    geo3dTotal++;
    if (formulaOk && valueOk) {
      geo3dCorrect++;
      geo3dStreak++;
      fInput.classList.add('correct');
      vInput.classList.add('correct');
      feedback.textContent = '¡Correcto! ' + geo3dCurrent.figure.formulaDisplay + ' = ' + geo3dCurrent.correctValue + ' cm³';
      feedback.className = 'geo-feedback ok';
      petData.points += 10;
      petData.xp += 10;
      petData.happy = Math.min(100, petData.happy + 5);
      petData.health = Math.min(100, petData.health + 5);
      updateHUD(); savePetData(); checkPetEvolution();
      showToast('¡Bien hecho! +10 pts y +10 XP');
      if (typeof jumpAnimName !== 'undefined' && jumpAnimName) playAction(jumpAnimName, 2000);
      if (typeof playSound === 'function') playSound('coin');
      analytics.correct_answers++;
      analytics.games_played['geometria-3d'] = (analytics.games_played['geometria-3d'] || 0) + 1;
      syncAnalytics();
      setTimeout(generateGeo3DExercise, 1800);
    } else {
      geo3dStreak = 0;
      if (!formulaOk) fInput.classList.add('wrong');
      if (!valueOk) vInput.classList.add('wrong');
      let msg = '';
      if (!formulaOk && !valueOk) msg = 'Revisa la fórmula y el cálculo.';
      else if (!formulaOk) msg = 'La fórmula no es correcta. Pista: ' + geo3dCurrent.figure.formulaDisplay;
      else msg = 'Cálculo incorrecto. Vuelve a revisar las operaciones.';
      feedback.textContent = msg + ' (Respuesta: ' + geo3dCurrent.correctValue + ' cm³)';
      feedback.className = 'geo-feedback err';
      if (typeof hitAnimName !== 'undefined' && hitAnimName) playAction(hitAnimName, 1500);
      if (typeof playSound === 'function') playSound('fail');
      analytics.wrong_answers++;
      syncAnalytics();
      setTimeout(() => { fInput.classList.remove('wrong'); vInput.classList.remove('wrong'); }, 600);
    }
    updateGeo3DStats();
  }

  function updateGeo3DStats() {
    const s = document.getElementById('geo3dStreak');
    const c = document.getElementById('geo3dCorrect');
    const t = document.getElementById('geo3dTotal');
    if (s) s.textContent = geo3dStreak;
    if (c) c.textContent = geo3dCorrect;
    if (t) t.textContent = geo3dTotal;
  }

  // --- Listeners de Geometría ---
  // Sub-tabs 2D/3D/Aprender
  document.querySelectorAll('.geo-subtab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.geo-subtab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const sub = btn.dataset.geoSub;
      document.getElementById('geoPanel2d').classList.toggle('active', sub === '2d');
      document.getElementById('geoPanel3d').classList.toggle('active', sub === '3d');
      const aprenderPanel = document.getElementById('geoPanelAprender');
      if (aprenderPanel) aprenderPanel.classList.toggle('active', sub === 'aprender');
    });
  });

  // Dificultades 2D
  document.querySelectorAll('.geo-diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.geo-diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      geo2dDifficulty = btn.dataset.geoDiff;
      generateGeo2DExercise();
    });
  });

  // Botones 2D
  const geo2dCheckBtn = document.getElementById('geo2dCheckBtn');
  const geo2dNextBtn = document.getElementById('geo2dNextBtn');
  if (geo2dCheckBtn) geo2dCheckBtn.addEventListener('click', checkGeo2D);
  if (geo2dNextBtn) geo2dNextBtn.addEventListener('click', () => {
    geo2dStreak = 0;
    updateGeo2DStats();
    generateGeo2DExercise();
  });

  // Botones 3D
  const geo3dCheckBtn = document.getElementById('geo3dCheckBtn');
  const geo3dNextBtn = document.getElementById('geo3dNextBtn');
  if (geo3dCheckBtn) geo3dCheckBtn.addEventListener('click', checkGeo3D);
  if (geo3dNextBtn) geo3dNextBtn.addEventListener('click', () => {
    geo3dStreak = 0;
    updateGeo3DStats();
    generateGeo3DExercise();
  });

  // Enter para comprobar
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const active2d = document.getElementById('geoPanel2d') && document.getElementById('geoPanel2d').classList.contains('active');
    const active3d = document.getElementById('geoPanel3d') && document.getElementById('geoPanel3d').classList.contains('active');
    const geoTabActive = document.getElementById('tab-geometria') && document.getElementById('tab-geometria').classList.contains('active');
    if (!geoTabActive) return;
    if (active2d && (e.target.id === 'geo2dFormulaInput' || e.target.id === 'geo2dValueInput')) {
      e.preventDefault();
      checkGeo2D();
    } else if (active3d && (e.target.id === 'geo3dFormulaInput' || e.target.id === 'geo3dValueInput')) {
      e.preventDefault();
      checkGeo3D();
    }
  });

  // Generar primeros ejercicios
  generateGeo2DExercise();
  generateGeo3DExercise();
  // ===== FIN GEOMETRÍA =====


  // ============================================================
  // APRENDER GEOMETRÍA: LECCIONES PASO A PASO (14 figuras)
  // ============================================================

  // Función para crear elementos SVG con etiquetas
  function geoLessonSvgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function geoLessonLabel(svg, x, y, text) {
    const bg = geoLessonSvgEl('rect', { x: x - 16, y: y - 8, width: 32, height: 12, rx: 3, class: 'geo-label-bg' });
    svg.appendChild(bg);
    const t = geoLessonSvgEl('text', { x: x, y: y + 2, class: 'geo-label-text', 'text-anchor': 'middle' });
    t.textContent = text;
    svg.appendChild(t);
  }

  function geoLessonPolygonPoints(cx, cy, r, sides, rotation) {
    rotation = rotation || -Math.PI / 2;
    let pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i * 2 * Math.PI / sides);
      pts.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
    }
    return pts.join(' ');
  }

  // Construye un SVG de figura 2D con opciones: mode='static'|'area'|'perimetro'
  function buildGeoLessonSVG2D(figureId, params, mode) {
    const svg = geoLessonSvgEl('svg', { viewBox: '0 0 140 140', class: 'geo-lesson-svg' });
    const cx = 70, cy = 70;

    const addShapeAndTrace = function(shapeEl, traceEl) {
      // shape (relleno)
      shapeEl.setAttribute('class', 'geo-shape-fill' + (mode === 'area' ? ' area-fill' : ''));
      svg.appendChild(shapeEl);
      // trace de perímetro
      if (mode === 'perimetro') {
        const trace = traceEl.cloneNode(true);
        trace.setAttribute('class', 'perim-trace');
        trace.removeAttribute('fill');
        svg.appendChild(trace);
      }
    };

    switch (figureId) {
      case 'circulo': {
        const r = 44;
        const shape = geoLessonSvgEl('circle', { cx, cy, r });
        const trace = geoLessonSvgEl('circle', { cx, cy, r });
        addShapeAndTrace(shape, trace);
        // radio
        svg.appendChild(geoLessonSvgEl('line', { x1: cx, y1: cy, x2: cx + r, y2: cy, class: 'geo-dimension-line' }));
        geoLessonLabel(svg, cx + r/2, cy - 5, 'r=' + params.r);
        break;
      }
      case 'cuadrado': {
        const L = 64;
        const x0 = cx - L/2, y0 = cy - L/2;
        const shape = geoLessonSvgEl('rect', { x: x0, y: y0, width: L, height: L });
        const trace = geoLessonSvgEl('rect', { x: x0, y: y0, width: L, height: L });
        addShapeAndTrace(shape, trace);
        geoLessonLabel(svg, cx, y0 + L + 10, 'L=' + params.L);
        geoLessonLabel(svg, x0 - 16, cy, 'L=' + params.L);
        break;
      }
      case 'triangulo': {
        const bw = 70, hh = 56;
        const x0 = cx - bw/2, y0 = cy + hh/2;
        const x1 = cx + bw/2, y1 = cy + hh/2;
        const x2 = cx, y2 = cy - hh/2;
        const pts = x0+','+y0+' '+x1+','+y1+' '+x2+','+y2;
        const shape = geoLessonSvgEl('polygon', { points: pts });
        const trace = geoLessonSvgEl('polygon', { points: pts });
        addShapeAndTrace(shape, trace);
        svg.appendChild(geoLessonSvgEl('line', { x1: cx, y1: cy + hh/2, x2: cx, y2: cy - hh/2, class: 'geo-dimension-line' }));
        geoLessonLabel(svg, cx, y0 + 12, 'b=' + params.b);
        geoLessonLabel(svg, cx + 18, cy, 'h=' + params.h);
        geoLessonLabel(svg, (x0+x2)/2 - 16, (y0+y2)/2, 'l=' + params.l1);
        geoLessonLabel(svg, (x1+x2)/2 + 8, (y1+y2)/2, 'l=' + params.l2);
        break;
      }
      case 'rectangulo': {
        const bw = 84, hh = 52;
        const x0 = cx - bw/2, y0 = cy - hh/2;
        const shape = geoLessonSvgEl('rect', { x: x0, y: y0, width: bw, height: hh });
        const trace = geoLessonSvgEl('rect', { x: x0, y: y0, width: bw, height: hh });
        addShapeAndTrace(shape, trace);
        geoLessonLabel(svg, cx, y0 + hh + 10, 'b=' + params.b);
        geoLessonLabel(svg, x0 - 16, cy, 'h=' + params.h);
        break;
      }
      case 'pentagono': case 'hexagono': case 'octagono': case 'decagono': {
        const sidesMap = { pentagono: 5, hexagono: 6, octagono: 8, decagono: 10 };
        const sides = sidesMap[figureId];
        const r = 46;
        const pts = geoLessonPolygonPoints(cx, cy, r, sides);
        const shape = geoLessonSvgEl('polygon', { points: pts });
        const trace = geoLessonSvgEl('polygon', { points: pts });
        addShapeAndTrace(shape, trace);
        // etiqueta de un lado
        const v = pts.split(' ');
        const p1 = v[0].split(',').map(Number);
        const p2 = v[1].split(',').map(Number);
        geoLessonLabel(svg, (p1[0]+p2[0])/2, (p1[1]+p2[1])/2 + 8, 'L=' + params.L);
        // apotema
        svg.appendChild(geoLessonSvgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy + r * Math.cos(Math.PI/sides), class: 'geo-dimension-line' }));
        geoLessonLabel(svg, cx + 16, cy + r * 0.55, 'a=' + params.a);
        break;
      }
    }
    return svg;
  }

  function buildGeoLessonSVG3D(figureId, params) {
    const svg = geoLessonSvgEl('svg', { viewBox: '0 0 160 140', class: 'geo-lesson-svg' });
    const cx = 80, cy = 70;

    switch (figureId) {
      case 'cubo': {
        const s = 50;
        const dx = 20, dy = -16;
        svg.appendChild(geoLessonSvgEl('rect', { x: cx - s/2, y: cy - s/2 + 8, width: s, height: s, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('polygon', {
          points: (cx-s/2)+','+(cy-s/2+8)+' '+(cx-s/2+dx)+','+(cy-s/2+8+dy)+' '+(cx+s/2+dx)+','+(cy-s/2+8+dy)+' '+(cx+s/2)+','+(cy-s/2+8),
          class: 'geo-shape-fill area-fill', opacity: '0.7'
        }));
        svg.appendChild(geoLessonSvgEl('polygon', {
          points: (cx+s/2)+','+(cy-s/2+8)+' '+(cx+s/2+dx)+','+(cy-s/2+8+dy)+' '+(cx+s/2+dx)+','+(cy+s/2+8+dy)+' '+(cx+s/2)+','+(cy+s/2+8),
          class: 'geo-shape-fill area-fill', opacity: '0.5'
        }));
        geoLessonLabel(svg, cx, cy + s/2 + 18, 'L=' + params.L);
        break;
      }
      case 'prisma-cuadrangular': {
        const w = 56, h = 40;
        const dx = 18, dy = -14;
        svg.appendChild(geoLessonSvgEl('rect', { x: cx - w/2, y: cy - h/2 + 6, width: w, height: h, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('polygon', {
          points: (cx-w/2)+','+(cy-h/2+6)+' '+(cx-w/2+dx)+','+(cy-h/2+6+dy)+' '+(cx+w/2+dx)+','+(cy-h/2+6+dy)+' '+(cx+w/2)+','+(cy-h/2+6),
          class: 'geo-shape-fill area-fill', opacity: '0.7'
        }));
        svg.appendChild(geoLessonSvgEl('polygon', {
          points: (cx+w/2)+','+(cy-h/2+6)+' '+(cx+w/2+dx)+','+(cy-h/2+6+dy)+' '+(cx+w/2+dx)+','+(cy+h/2+6+dy)+' '+(cx+w/2)+','+(cy+h/2+6),
          class: 'geo-shape-fill area-fill', opacity: '0.5'
        }));
        geoLessonLabel(svg, cx, cy + h/2 + 16, 'L=' + params.L);
        geoLessonLabel(svg, cx + w/2 + 14, cy + 2, 'h=' + params.h);
        break;
      }
      case 'prisma-triangular': {
        const bw = 60, hh = 34, H = 46;
        const dx = 16, dy = -12;
        const x0 = cx - bw/2, y0 = cy + hh/2;
        const x1 = cx + bw/2, y1 = cy + hh/2;
        const x2 = cx, y2 = cy - hh/2 + 4;
        const pts = x0+','+y0+' '+x1+','+y1+' '+x2+','+y2;
        svg.appendChild(geoLessonSvgEl('polygon', { points: pts, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('polygon', {
          points: x0+','+y0+' '+(x0+dx)+','+(y0+dy)+' '+(x2+dx)+','+(y2+dy)+' '+x2+','+y2,
          class: 'geo-shape-fill area-fill', opacity: '0.6'
        }));
        geoLessonLabel(svg, cx, y0 + 14, 'b=' + params.b);
        geoLessonLabel(svg, cx + 20, cy - 4, 'h=' + params.h);
        geoLessonLabel(svg, cx + bw/2 + 18, cy + 2, 'H=' + params.H);
        break;
      }
      case 'piramide': {
        const baseW = 60;
        const x0 = cx - baseW/2, y0 = cy + 22;
        const x1 = cx + baseW/2, y1 = cy + 22;
        const apexX = cx, apexY = cy - 36;
        const dx = 16, dy = -10;
        svg.appendChild(geoLessonSvgEl('polygon', { points: x0+','+y0+' '+x1+','+y1+' '+(x1+dx)+','+(y1+dy)+' '+(x0+dx)+','+(y0+dy), class: 'geo-shape-fill area-fill', opacity: '0.5' }));
        svg.appendChild(geoLessonSvgEl('polygon', { points: x0+','+y0+' '+x1+','+y1+' '+apexX+','+apexY, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('polygon', { points: x1+','+y1+' '+(x1+dx)+','+(y1+dy)+' '+apexX+','+apexY, class: 'geo-shape-fill area-fill', opacity: '0.7' }));
        geoLessonLabel(svg, cx, y0 + 14, 'L=' + params.L);
        geoLessonLabel(svg, cx + 18, cy - 8, 'h=' + params.h);
        break;
      }
      case 'cilindro': {
        const r = 30, h = 58;
        const topY = cy - h/2, botY = cy + h/2;
        svg.appendChild(geoLessonSvgEl('rect', { x: cx - r, y: topY, width: r*2, height: h, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('ellipse', { cx, cy: topY, rx: r, ry: 9, class: 'geo-shape-fill area-fill', opacity: '0.8' }));
        svg.appendChild(geoLessonSvgEl('path', {
          d: 'M ' + (cx - r) + ' ' + botY + ' A ' + r + ' 9 0 0 0 ' + (cx + r) + ' ' + botY,
          stroke: 'var(--accent)', 'stroke-width': 2, fill: 'none'
        }));
        geoLessonLabel(svg, cx + r/2, topY - 5, 'r=' + params.r);
        geoLessonLabel(svg, cx + r + 14, cy, 'h=' + params.h);
        break;
      }
      case 'esfera': {
        const r = 48;
        svg.appendChild(geoLessonSvgEl('circle', { cx, cy, r, class: 'geo-shape-fill area-fill' }));
        svg.appendChild(geoLessonSvgEl('ellipse', { cx, cy, rx: r, ry: 12, class: 'geo-dimension-line', opacity: '0.6' }));
        svg.appendChild(geoLessonSvgEl('ellipse', { cx, cy, rx: 12, ry: r, class: 'geo-dimension-line', opacity: '0.6' }));
        geoLessonLabel(svg, cx + r * 0.4, cy - r * 0.4, 'r=' + params.r);
        break;
      }
    }
    return svg;
  }

  // Definición de las 14 lecciones
  const geoLessons = [
    // === 2D ===
    {
      id: 'circulo', name: 'Círculo', group: '2d', params: { r: 5 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el círculo 🍕', text: 'El perímetro es el contorno: lo que mide todo el borde redondito.', svgMode: 'static' },
            { title: 'La fórmula mágica', text: 'Para el círculo: P = 2 × π × r. π es como un pedacito mágico que vale 3.14.', formula: 'P = 2 × π × r' },
            { title: 'Ponemos los números', text: 'Si r = 5, entonces: 2 × 3.14 × 5', substitute: 'P = 2 × 3.14 × 5' },
            { title: '¡El resultado!', text: '2 × 3.14 × 5 = 31.4. ¡El contorno mide 31.4 cm!', result: '31.4 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el círculo 🍕', text: 'El área es lo que ocupa por dentro: toda la superficie pintada.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = π × r × r. Multiplicamos π por el radio dos veces.', formula: 'A = π × r²' },
            { title: 'Ponemos los números', text: 'Si r = 5: 3.14 × 5 × 5', substitute: 'A = 3.14 × 5 × 5' },
            { title: '¡El resultado!', text: '3.14 × 25 = 78.5. ¡El círculo ocupa 78.5 cm² por dentro!', result: '78.5 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'cuadrado', name: 'Cuadrado', group: '2d', params: { L: 6 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el cuadrado ⬜', text: 'El perímetro es el contorno: sumar los 4 lados.', svgMode: 'static' },
            { title: 'La fórmula', text: 'Como los 4 lados son iguales: P = 4 × L', formula: 'P = 4 × L' },
            { title: 'Ponemos los números', text: 'Si L = 6: 4 × 6', substitute: 'P = 4 × 6' },
            { title: '¡El resultado!', text: '4 × 6 = 24. ¡El contorno mide 24 cm!', result: '24 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el cuadrado ⬜', text: 'El área es lo que ocupa por dentro: todo el relleno.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = L × L. Multiplicamos lado por lado.', formula: 'A = L × L' },
            { title: 'Ponemos los números', text: 'Si L = 6: 6 × 6', substitute: 'A = 6 × 6' },
            { title: '¡El resultado!', text: '6 × 6 = 36. ¡El cuadrado ocupa 36 cm² por dentro!', result: '36 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'triangulo', name: 'Triángulo', group: '2d', params: { b: 6, h: 4, l1: 5, l2: 5 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el triángulo 🔺', text: 'El perímetro es sumar los 3 lados.', svgMode: 'static' },
            { title: 'La fórmula', text: 'P = lado 1 + lado 2 + lado 3 (la base es uno de los lados).', formula: 'P = l1 + l2 + b' },
            { title: 'Ponemos los números', text: '5 + 5 + 6', substitute: 'P = 5 + 5 + 6' },
            { title: '¡El resultado!', text: '5 + 5 + 6 = 16. ¡El contorno mide 16 cm!', result: '16 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el triángulo 🔺', text: 'El área es lo que ocupa por dentro.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = (base × altura) ÷ 2. Es como medio rectángulo.', formula: 'A = (b × h) ÷ 2' },
            { title: 'Ponemos los números', text: '(6 × 4) ÷ 2', substitute: 'A = (6 × 4) ÷ 2' },
            { title: '¡El resultado!', text: '24 ÷ 2 = 12. ¡El triángulo ocupa 12 cm² por dentro!', result: '12 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'rectangulo', name: 'Rectángulo', group: '2d', params: { b: 8, h: 5 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el rectángulo ▭', text: 'El perímetro es el contorno: sumar los 4 lados.', svgMode: 'static' },
            { title: 'La fórmula', text: 'Como hay 2 lados largos y 2 cortos: P = 2 × (b + h)', formula: 'P = 2 × (b + h)' },
            { title: 'Ponemos los números', text: '2 × (8 + 5)', substitute: 'P = 2 × (8 + 5)' },
            { title: '¡El resultado!', text: '2 × 13 = 26. ¡El contorno mide 26 cm!', result: '26 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el rectángulo ▭', text: 'El área es lo que ocupa por dentro.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = base × altura. Es como contar cuadraditos.', formula: 'A = b × h' },
            { title: 'Ponemos los números', text: '8 × 5', substitute: 'A = 8 × 5' },
            { title: '¡El resultado!', text: '8 × 5 = 40. ¡El rectángulo ocupa 40 cm² por dentro!', result: '40 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'pentagono', name: 'Pentágono', group: '2d', params: { L: 4, a: 3 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el pentágono ⬠', text: 'Tiene 5 lados iguales. El perímetro es sumarlos todos.', svgMode: 'static' },
            { title: 'La fórmula', text: 'Como los 5 lados son iguales: P = 5 × L', formula: 'P = 5 × L' },
            { title: 'Ponemos los números', text: '5 × 4', substitute: 'P = 5 × 4' },
            { title: '¡El resultado!', text: '5 × 4 = 20. ¡El contorno mide 20 cm!', result: '20 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el pentágono ⬠', text: 'El área es lo que ocupa por dentro. La "a" es la apotema: del centro al medio de un lado.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = (Perímetro × apotema) ÷ 2', formula: 'A = (P × a) ÷ 2' },
            { title: 'Ponemos los números', text: 'Si P = 20 y a = 3: (20 × 3) ÷ 2', substitute: 'A = (20 × 3) ÷ 2' },
            { title: '¡El resultado!', text: '60 ÷ 2 = 30. ¡El pentágono ocupa 30 cm² por dentro!', result: '30 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'hexagono', name: 'Hexágono', group: '2d', params: { L: 4, a: 3 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el hexágono ⬡', text: 'Tiene 6 lados iguales (como un panal de abejas 🐝).', svgMode: 'static' },
            { title: 'La fórmula', text: 'P = 6 × L', formula: 'P = 6 × L' },
            { title: 'Ponemos los números', text: '6 × 4', substitute: 'P = 6 × 4' },
            { title: '¡El resultado!', text: '6 × 4 = 24. ¡El contorno mide 24 cm!', result: '24 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el hexágono ⬡', text: 'El área es lo que ocupa por dentro. La apotema "a" va del centro al medio de un lado.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = (Perímetro × apotema) ÷ 2', formula: 'A = (P × a) ÷ 2' },
            { title: 'Ponemos los números', text: 'Si P = 24 y a = 3: (24 × 3) ÷ 2', substitute: 'A = (24 × 3) ÷ 2' },
            { title: '¡El resultado!', text: '72 ÷ 2 = 36. ¡El hexágono ocupa 36 cm² por dentro!', result: '36 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'octagono', name: 'Octágono', group: '2d', params: { L: 3, a: 4 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el octágono 🛑', text: 'Tiene 8 lados iguales (como una señal de STOP).', svgMode: 'static' },
            { title: 'La fórmula', text: 'P = 8 × L', formula: 'P = 8 × L' },
            { title: 'Ponemos los números', text: '8 × 3', substitute: 'P = 8 × 3' },
            { title: '¡El resultado!', text: '8 × 3 = 24. ¡El contorno mide 24 cm!', result: '24 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el octágono 🛑', text: 'El área es lo que ocupa por dentro.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = (Perímetro × apotema) ÷ 2', formula: 'A = (P × a) ÷ 2' },
            { title: 'Ponemos los números', text: 'Si P = 24 y a = 4: (24 × 4) ÷ 2', substitute: 'A = (24 × 4) ÷ 2' },
            { title: '¡El resultado!', text: '96 ÷ 2 = 48. ¡El octágono ocupa 48 cm² por dentro!', result: '48 cm²', reward: true }
          ]
        }
      ]
    },
    {
      id: 'decagono', name: 'Decágono', group: '2d', params: { L: 3, a: 5 },
      subtopics: [
        {
          id: 'perimetro', label: 'Perímetro', operation: 'P = ?',
          steps: [
            { title: 'Mira el decágono 🔟', text: 'Tiene 10 lados iguales. ¡Casi parece un círculo!', svgMode: 'static' },
            { title: 'La fórmula', text: 'P = 10 × L', formula: 'P = 10 × L' },
            { title: 'Ponemos los números', text: '10 × 3', substitute: 'P = 10 × 3' },
            { title: '¡El resultado!', text: '10 × 3 = 30. ¡El contorno mide 30 cm!', result: '30 cm', reward: true }
          ]
        },
        {
          id: 'area', label: 'Área', operation: 'A = ?',
          steps: [
            { title: 'Mira el decágono 🔟', text: 'El área es lo que ocupa por dentro.', svgMode: 'area' },
            { title: 'La fórmula', text: 'A = (Perímetro × apotema) ÷ 2', formula: 'A = (P × a) ÷ 2' },
            { title: 'Ponemos los números', text: 'Si P = 30 y a = 5: (30 × 5) ÷ 2', substitute: 'A = (30 × 5) ÷ 2' },
            { title: '¡El resultado!', text: '150 ÷ 2 = 75. ¡El decágono ocupa 75 cm² por dentro!', result: '75 cm²', reward: true }
          ]
        }
      ]
    },
    // === 3D ===
    {
      id: 'cubo', name: 'Cubo (3D)', group: '3d', params: { L: 4 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira el cubo 🎲', text: 'El volumen es cuánto cabe por dentro. ¡Como llenarlo de cubitos chiquitos!' },
            { title: 'La fórmula', text: 'V = L × L × L (multiplicamos el lado 3 veces).', formula: 'V = L × L × L' },
            { title: 'Ponemos los números', text: 'Si L = 4: 4 × 4 × 4', substitute: 'V = 4 × 4 × 4' },
            { title: '¡El resultado!', text: '4 × 4 × 4 = 64. ¡Caben 64 cubitos chiquitos!', result: '64 cm³', reward: true }
          ]
        }
      ]
    },
    {
      id: 'prisma-cuadrangular', name: 'Prisma Cuadrangular', group: '3d', params: { L: 3, h: 6 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira el prisma 📦', text: 'Es como una caja: la base es un cuadrado y tiene altura.' },
            { title: 'La fórmula', text: 'V = L × L × h. El área de la base por la altura.', formula: 'V = L × L × h' },
            { title: 'Ponemos los números', text: 'Si L = 3 y h = 6: 3 × 3 × 6', substitute: 'V = 3 × 3 × 6' },
            { title: '¡El resultado!', text: '9 × 6 = 54. ¡Caben 54 cubitos!', result: '54 cm³', reward: true }
          ]
        }
      ]
    },
    {
      id: 'prisma-triangular', name: 'Prisma Triangular', group: '3d', params: { b: 4, h: 3, H: 6 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira el prisma triangular 🔺', text: 'La base es un triángulo. ¡Como una tienda de campaña!' },
            { title: 'La fórmula', text: 'V = (base × altura del triángulo ÷ 2) × altura del prisma.', formula: 'V = (b × h ÷ 2) × H' },
            { title: 'Ponemos los números', text: 'Si b=4, h=3, H=6: (4×3÷2)×6', substitute: 'V = (4 × 3 ÷ 2) × 6' },
            { title: '¡El resultado!', text: '(12÷2)×6 = 6×6 = 36. ¡Caben 36 cubitos!', result: '36 cm³', reward: true }
          ]
        }
      ]
    },
    {
      id: 'piramide', name: 'Pirámide', group: '3d', params: { L: 4, h: 6 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira la pirámide 🔺', text: '¡Como las de Egipto! Termina en puntita arriba.' },
            { title: 'La fórmula', text: 'V = (L × L × h) ÷ 3. Es como un tercio del prisma.', formula: 'V = (L × L × h) ÷ 3' },
            { title: 'Ponemos los números', text: 'Si L=4 y h=6: (4×4×6)÷3', substitute: 'V = (4 × 4 × 6) ÷ 3' },
            { title: '¡El resultado!', text: '(16×6)÷3 = 96÷3 = 32. ¡Caben 32 cubitos!', result: '32 cm³', reward: true }
          ]
        }
      ]
    },
    {
      id: 'cilindro', name: 'Cilindro', group: '3d', params: { r: 3, h: 6 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira el cilindro 🥫', text: '¡Como una lata de atún! Tiene dos círculos y un tubo.' },
            { title: 'La fórmula', text: 'V = π × r × r × h. El área del círculo por la altura.', formula: 'V = π × r² × h' },
            { title: 'Ponemos los números', text: 'Si r=3 y h=6: 3.14×3×3×6', substitute: 'V = 3.14 × 3 × 3 × 6' },
            { title: '¡El resultado!', text: '3.14 × 9 × 6 = 169.56. ¡Caben 169.56 cubitos!', result: '169.56 cm³', reward: true }
          ]
        }
      ]
    },
    {
      id: 'esfera', name: 'Esfera', group: '3d', params: { r: 3 },
      subtopics: [
        {
          id: 'volumen', label: 'Volumen', operation: 'V = ?',
          steps: [
            { title: 'Mira la esfera ⚽', text: '¡Como una pelota! Redonda por todos lados.' },
            { title: 'La fórmula', text: 'V = (4 × π × r × r × r) ÷ 3. Multiplicamos el radio 3 veces.', formula: 'V = (4 × π × r³) ÷ 3' },
            { title: 'Ponemos los números', text: 'Si r=3: (4×3.14×3×3×3)÷3', substitute: 'V = (4 × 3.14 × 27) ÷ 3' },
            { title: '¡El resultado!', text: '(4×84.78)÷3 = 339.12÷3 = 113.04. ¡Caben 113.04 cubitos!', result: '113.04 cm³', reward: true }
          ]
        }
      ]
    }
  ];

  let currentGeoLessonIdx = 0;
  let currentGeoSubtopicIdx = 0;
  let currentGeoStepIdx = 0;
  let completedGeoLessons = {};
  try {
    const saved = safeLocalStorageGet('mathLiveGeoLessons');
    if (saved) completedGeoLessons = JSON.parse(saved);
  } catch(e) {}
  function saveCompletedGeoLessons() { safeLocalStorageSet('mathLiveGeoLessons', JSON.stringify(completedGeoLessons)); }

  const geoLessonSelector = document.getElementById('geoLessonSelector');
  const geoLessonSubtopics = document.getElementById('geoLessonSubtopics');
  const geoLessonOp = document.getElementById('geoLessonOp');
  const geoLessonTitle = document.getElementById('geoLessonTitle');
  const geoLessonStepIndicator = document.getElementById('geoLessonStepIndicator');
  const geoLessonStepTitle = document.getElementById('geoLessonStepTitle');
  const geoLessonStepText = document.getElementById('geoLessonStepText');
  const geoLessonStepVisual = document.getElementById('geoLessonStepVisual');
  const geoLessonPrevBtn = document.getElementById('geoLessonPrevBtn');
  const geoLessonNextBtn = document.getElementById('geoLessonNextBtn');
  const geoLessonPracticeBtn = document.getElementById('geoLessonPracticeBtn');

  function initGeoLessonSelector() {
    if (!geoLessonSelector) return;
    geoLessonSelector.innerHTML = '';
    geoLessons.forEach((lesson, idx) => {
      const btn = document.createElement('button');
      btn.className = 'geo-lesson-btn interactive';
      if (idx === currentGeoLessonIdx) btn.classList.add('active');
      btn.textContent = (completedGeoLessons[lesson.id + '-' + (lesson.subtopics[0] ? lesson.subtopics[currentGeoSubtopicIdx].id : '')] ? '✓ ' : '') + lesson.name;
      btn.addEventListener('click', () => {
        currentGeoLessonIdx = idx;
        currentGeoSubtopicIdx = 0;
        currentGeoStepIdx = 0;
        initGeoLessonSelector();
        renderGeoLessonStep();
      });
      geoLessonSelector.appendChild(btn);
    });
  }

  function initGeoLessonSubtopics() {
    if (!geoLessonSubtopics) return;
    geoLessonSubtopics.innerHTML = '';
    const lesson = geoLessons[currentGeoLessonIdx];
    if (!lesson || lesson.subtopics.length <= 1) return;
    lesson.subtopics.forEach((sub, idx) => {
      const btn = document.createElement('button');
      btn.className = 'geo-lesson-sub interactive';
      if (idx === currentGeoSubtopicIdx) btn.classList.add('active');
      btn.textContent = sub.label;
      btn.addEventListener('click', () => {
        currentGeoSubtopicIdx = idx;
        currentGeoStepIdx = 0;
        initGeoLessonSubtopics();
        renderGeoLessonStep();
      });
      geoLessonSubtopics.appendChild(btn);
    });
  }

  function renderGeoLessonStep() {
    const lesson = geoLessons[currentGeoLessonIdx];
    if (!lesson) return;
    const subtopic = lesson.subtopics[currentGeoSubtopicIdx];
    const step = subtopic.steps[currentGeoStepIdx];

    if (geoLessonOp) geoLessonOp.textContent = subtopic.operation;
    if (geoLessonTitle) geoLessonTitle.textContent = lesson.name + ' — ' + subtopic.label;
    if (geoLessonStepTitle) geoLessonStepTitle.textContent = step.title;
    if (geoLessonStepText) geoLessonStepText.textContent = step.text;

    // Indicador de pasos
    if (geoLessonStepIndicator) {
      geoLessonStepIndicator.innerHTML = '';
      subtopic.steps.forEach((_, i) => {
        const dot = document.createElement('div');
        dot.className = 'frac-step-dot';
        if (i < currentGeoStepIdx) dot.classList.add('done');
        if (i === currentGeoStepIdx) dot.classList.add('active');
        geoLessonStepIndicator.appendChild(dot);
      });
    }

    // Visual
    if (geoLessonStepVisual) {
      geoLessonStepVisual.innerHTML = '';
      const wrapper = document.createElement('div');
      wrapper.className = 'flex flex-col items-center';

      // SVG
      if (lesson.group === '2d') {
        wrapper.appendChild(buildGeoLessonSVG2D(lesson.id, lesson.params, step.svgMode || 'static'));
      } else {
        wrapper.appendChild(buildGeoLessonSVG3D(lesson.id, lesson.params));
      }

      // Fórmula / sustitución / resultado
      if (step.formula) {
        const f = document.createElement('div');
        f.className = 'geo-lesson-formula';
        f.textContent = step.formula;
        wrapper.appendChild(f);
      }
      if (step.substitute) {
        const s = document.createElement('div');
        s.className = 'geo-lesson-substitute';
        s.textContent = step.substitute;
        wrapper.appendChild(s);
      }
      if (step.result) {
        const r = document.createElement('div');
        r.className = 'geo-lesson-result celebrate';
        r.textContent = '✨ ' + step.result + ' ✨';
        wrapper.appendChild(r);
      }

      geoLessonStepVisual.appendChild(wrapper);
    }

    // Botones
    if (geoLessonPrevBtn) geoLessonPrevBtn.style.display = currentGeoStepIdx > 0 ? 'inline-flex' : 'none';
    if (geoLessonNextBtn) geoLessonNextBtn.style.display = currentGeoStepIdx < subtopic.steps.length - 1 ? 'inline-flex' : 'none';
    if (geoLessonPracticeBtn) geoLessonPracticeBtn.style.display = (currentGeoStepIdx === subtopic.steps.length - 1) ? 'inline-flex' : 'none';

    // Recompensa al completar
    const lessonKey = lesson.id + '-' + subtopic.id;
    if (step.reward && !completedGeoLessons[lessonKey]) {
      completedGeoLessons[lessonKey] = true;
      saveCompletedGeoLessons();
      petData.points += 5;
      petData.xp += 5;
      petData.happy = Math.min(100, petData.happy + 3);
      updateHUD();
      savePetData();
      checkPetEvolution();
      showToast('¡Aprendiste algo nuevo! +5 puntos y +5 XP 🌟');
      if (typeof jumpAnimName !== 'undefined' && jumpAnimName) playAction(jumpAnimName, 2000);
      if (typeof playSound === 'function') playSound('coin');
      analytics.correct_answers = (analytics.correct_answers || 0) + 1;
      analytics.games_played['geometria-aprender'] = (analytics.games_played['geometria-aprender'] || 0) + 1;
      syncAnalytics();
    }
  }

  if (geoLessonPrevBtn) geoLessonPrevBtn.addEventListener('click', () => {
    if (currentGeoStepIdx > 0) {
      currentGeoStepIdx--;
      renderGeoLessonStep();
      if (typeof playSound === 'function') playSound('pop');
    }
  });

  if (geoLessonNextBtn) geoLessonNextBtn.addEventListener('click', () => {
    const lesson = geoLessons[currentGeoLessonIdx];
    const subtopic = lesson.subtopics[currentGeoSubtopicIdx];
    if (currentGeoStepIdx < subtopic.steps.length - 1) {
      currentGeoStepIdx++;
      renderGeoLessonStep();
      if (typeof playSound === 'function') playSound('pop');
    }
  });

  if (geoLessonPracticeBtn) geoLessonPracticeBtn.addEventListener('click', () => {
    // Cambiar a la sub-pestaña correspondiente (2d o 3d) según el grupo de la lección
    const lesson = geoLessons[currentGeoLessonIdx];
    const targetSub = lesson.group; // '2d' o '3d'
    document.querySelectorAll('.geo-subtab').forEach(b => b.classList.remove('active'));
    const subBtn = document.querySelector('.geo-subtab[data-geo-sub="' + targetSub + '"]');
    if (subBtn) {
      subBtn.classList.add('active');
      document.getElementById('geoPanel2d').classList.toggle('active', targetSub === '2d');
      document.getElementById('geoPanel3d').classList.toggle('active', targetSub === '3d');
      document.getElementById('geoPanelAprender').classList.remove('active');
      // Forzar generación de un ejercicio del mismo tipo de figura (si es posible)
      // Forzar figura específica
      try {
        if (targetSub === '2d') {
          const fig = geoFigures2D.find(f => f.id === lesson.id);
          if (fig) {
            const mode = subtopic.id === 'perimetro' ? 'perimetro' : (subtopic.id === 'area' ? 'area' : 'mixto');
            geo2dDifficulty = mode;
            document.querySelectorAll('.geo-diff-btn').forEach(b => b.classList.toggle('active', b.dataset.geoDiff === mode));
            const params = {};
            fig.params.forEach(p => { params[p.key] = lesson.params[p.key] !== undefined ? lesson.params[p.key] : Math.floor(Math.random() * (p.max - p.min + 1)) + p.min; });
            const formulaDef = fig[mode];
            const correctValue = formulaDef.calc(params);
            geo2dCurrent = { figure: fig, params, mode, formulaDef, correctValue: Math.round(correctValue * 100) / 100 };
            window.geo2dCurrent = geo2dCurrent;
            renderGeo2DExercise();
          }
        } else {
          const fig = geoFigures3D.find(f => f.id === lesson.id);
          if (fig) {
            const params = {};
            fig.params.forEach(p => { params[p.key] = lesson.params[p.key] !== undefined ? lesson.params[p.key] : Math.floor(Math.random() * (p.max - p.min + 1)) + p.min; });
            const correctValue = fig.calc(params);
            geo3dCurrent = { figure: fig, params, correctValue: Math.round(correctValue * 100) / 100 };
            window.geo3dCurrent = geo3dCurrent;
            renderGeo3DExercise();
          }
        }
      } catch(e) { console.error('Error al preparar práctica:', e); }
      showToast('¡Practica esta figura!');
    }
  });

  initGeoLessonSelector();
  initGeoLessonSubtopics();
  renderGeoLessonStep();
  // ===== FIN APRENDER GEOMETRÍA =====

  // LÓGICA AR PURO
  const btnAR = document.getElementById('btnAR');
  const pureArOverlay = document.getElementById('pureArOverlay');
  const arVideoBg = document.getElementById('arVideoBg');
  const arModelViewer = document.getElementById('arModelViewer');
  const exitPureAR = document.getElementById('exitPureAR');
  let arBgStream = null;
  let arAnimations = [];
  let isArBusy = false;
  let arActionTimeout = null;

  if (arModelViewer) {
    arModelViewer.addEventListener('load', () => {
      arAnimations = arModelViewer.availableAnimations || [];
      const idle = arAnimations.find(a => a.toLowerCase().includes('idle')) || arAnimations[0];
      if (idle) arModelViewer.animationName = idle;
    });
  }

  function playArAnim(animKey) {
    if (!arModelViewer || arAnimations.length === 0 || isArBusy) return;
    
    let targetAnim = null;
    if (animKey === 'idle') targetAnim = arAnimations.find(a => a.toLowerCase().includes('idle')) || arAnimations[0];
    if (animKey === 'eat') targetAnim = arAnimations.find(a => a.toLowerCase().includes('eat'));
    if (animKey === 'play') targetAnim = arAnimations.find(a => a.toLowerCase().includes('run'));
    if (animKey === 'jump') targetAnim = arAnimations.find(a => a.toLowerCase().includes('jump'));
    if (animKey === 'sleep') targetAnim = arAnimations.find(a => a.toLowerCase().includes('sleep'));
    
    if (targetAnim) {
      isArBusy = true;
      arModelViewer.animationName = targetAnim;
      clearTimeout(arActionTimeout);
      arActionTimeout = setTimeout(() => { 
        isArBusy = false; 
        const idle = arAnimations.find(a => a.toLowerCase().includes('idle')) || arAnimations[0];
        if (idle) arModelViewer.animationName = idle; 
      }, animKey === 'sleep' ? 4000 : 3000);
    } else {
      showToast("El modelo 3D no tiene esta animación.");
    }
  }

  if (btnAR) {
    btnAR.addEventListener('click', async () => {
      try {
        arBgStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        arVideoBg.srcObject = arBgStream;
        arModelViewer.src = getEvolvedModelUrl();
        // Resetear posición al entrar al AR
        currentX = 0; currentY = 0;
        arModelViewer.style.transform = 'translate(0px, 0px)';
        pureArOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
      } catch (err) {
        console.error("Error AR:", err);
        showToast("No se pudo acceder a la cámara. Revisa los permisos.");
      }
    });
  }

  if (exitPureAR) {
    exitPureAR.addEventListener('click', () => {
      pureArOverlay.classList.remove('active');
      document.body.style.overflow = 'auto';
      if (arBgStream) {
        arBgStream.getTracks().forEach(track => track.stop());
        arBgStream = null;
      }
    });
  }

  document.querySelectorAll('.ar-btn[data-ar-anim]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      playArAnim(btn.dataset.arAnim);
    });
  });

  if (arModelViewer) {
    let touchStartX = 0, touchStartY = 0;
    arModelViewer.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    
    arModelViewer.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1) {
        const dx = Math.abs(e.changedTouches[0].clientX - touchStartX);
        const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
        if (dx < 10 && dy < 10) { 
          playArAnim('jump');
        }
      }
    }, { passive: true });

    let mouseStartX = 0, mouseStartY = 0;
    arModelViewer.addEventListener('mousedown', (e) => {
      mouseStartX = e.clientX;
      mouseStartY = e.clientY;
    });
    arModelViewer.addEventListener('mouseup', (e) => {
      const dx = Math.abs(e.clientX - mouseStartX);
      const dy = Math.abs(e.clientY - mouseStartY);
      if (dx < 5 && dy < 5) { 
        playArAnim('jump');
      }
    });
  }

  /* ============================================================
     MÓDULO NUEVO: PORCENTAJES, DINERO (MXN) Y MEDIDAS
     Se inserta dentro del try principal: usa petData, updateHUD,
     savePetData, checkPetEvolution, playAction, playSound,
     showToast, analytics y syncAnalytics del script original.
     ============================================================ */
  (function topicsModule() {

    const $id = (id) => document.getElementById(id);
    const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

    function reward(gameKey, msg) {
      petData.points += 10; petData.xp += 10;
      petData.happy = Math.min(100, petData.happy + 5);
      petData.health = Math.min(100, petData.health + 5);
      updateHUD(); savePetData(); checkPetEvolution();
      if (typeof playAction === 'function' && jumpAnimName) playAction(jumpAnimName, 2000);
      analytics.correct_answers++;
      if (gameKey) analytics.games_played[gameKey] = (analytics.games_played[gameKey] || 0) + 1;
      syncAnalytics();
      showToast(msg || '¡Excelente! +10 puntos y +10 XP.');
    }
    function wrongAnswer() {
      analytics.wrong_answers++; syncAnalytics();
      if (typeof playAction === 'function' && hitAnimName) playAction(hitAnimName, 1500);
      playSound('fail');
    }
    function parseNum(s) {
      if (s === null || s === undefined) return null;
      const v = parseFloat(String(s).trim().replace(',', '.'));
      return isNaN(v) ? null : v;
    }
    function fmtNum(n) { return String(Math.round(n * 100) / 100); }
    function setFeedback(el, ok, text) { if (!el) return; el.className = 'geo-feedback ' + (ok ? 'ok' : 'err'); el.textContent = text; }
    function clearFeedback(el) { if (!el) return; el.className = 'geo-feedback'; el.textContent = ''; }
    function showExplain(el, html) { if (!el) return; el.innerHTML = html; el.style.display = 'block'; }
    function hideExplain(el) { if (!el) return; el.style.display = 'none'; el.innerHTML = ''; }

    /* ---------- Sub-pestañas genéricas ---------- */
    function bindSubtabs(attr, prefix) {
      const btns = document.querySelectorAll('[' + attr + ']');
      btns.forEach(btn => btn.addEventListener('click', () => {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.getAttribute(attr);
        document.querySelectorAll('.topic-panel[data-topic="' + prefix + '"]').forEach(p => p.classList.remove('active'));
        const target = $id(prefix + 'Panel' + sub.charAt(0).toUpperCase() + sub.slice(1));
        if (target) target.classList.add('active');
      }));
    }
    bindSubtabs('data-pct-sub', 'pct');
    bindSubtabs('data-money-sub', 'money');
    bindSubtabs('data-med-sub', 'med');

    /* ============================================================
       PORCENTAJES
       ============================================================ */

    /* --- Cuadrícula de 100 (demo interactiva) --- */
    (function initPctDemo() {
      const grid = $id('pctDemoGrid'); if (!grid) return;
      const label = $id('pctDemoLabel');
      const cells = [];
      for (let i = 0; i < 100; i++) { const c = document.createElement('div'); c.className = 'pct-cell'; grid.appendChild(c); cells.push(c); }
      let timers = [];
      function paint(n) {
        timers.forEach(clearTimeout); timers = [];
        cells.forEach(c => c.classList.remove('on'));
        for (let i = 0; i < n; i++) timers.push(setTimeout(() => cells[i].classList.add('on'), i * 12));
        if (label) label.textContent = n + ' de 100 cuadros = ' + n + '%';
      }
      document.querySelectorAll('[data-pct-fill]').forEach(btn => btn.addEventListener('click', () => {
        paint(parseInt(btn.dataset.pctFill, 10));
        analytics.games_played['porcentajes-aprender'] = (analytics.games_played['porcentajes-aprender'] || 0) + 1;
        syncAnalytics();
      }));
    })();

    /* --- Pinta el % (de cantidad a porcentaje) --- */
    (function initPctPinta() {
      const grid = $id('pctPintaGrid'); if (!grid) return;
      const input = $id('pctPintaInput'), qEl = $id('pctPintaQuestion'),
            fb = $id('pctPintaFeedback'), ex = $id('pctPintaExplain'),
            checkBtn = $id('pctPintaCheckBtn'), nextBtn = $id('pctPintaNextBtn');
      const cells = [];
      for (let i = 0; i < 100; i++) { const c = document.createElement('div'); c.className = 'pct-cell'; grid.appendChild(c); cells.push(c); }
      let target = 0, answered = false;
      function generate() {
        answered = false;
        target = rnd([5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 65, 70, 75, 80, 90]);
        cells.forEach(c => c.classList.remove('on'));
        for (let i = 0; i < target; i++) setTimeout(() => cells[i].classList.add('on'), 200 + i * 8);
        qEl.textContent = 'Se pintaron ' + target + ' cuadros de 100. ¿Qué porcentaje representan?';
        input.value = ''; input.classList.remove('correct', 'wrong');
        clearFeedback(fb); hideExplain(ex);
      }
      function check() {
        if (answered) return;
        const v = parseNum(input.value);
        if (v === null) { showToast('Escribe el porcentaje primero.'); return; }
        if (Math.abs(v - target) < 0.01) {
          answered = true;
          input.classList.add('correct');
          setFeedback(fb, true, '¡Correcto! ' + target + ' de 100 = ' + target + '%');
          showExplain(ex, 'Cada cuadro vale 1%. <span class="step">' + target + ' cuadros × 1% = ' + target + '%</span>');
          reward('porcentajes-pinta');
        } else {
          input.classList.add('wrong');
          setTimeout(() => input.classList.remove('wrong'), 500);
          setFeedback(fb, false, '¡Casi! Cuenta bien: cada cuadro vale 1%.');
          wrongAnswer();
        }
      }
      checkBtn.addEventListener('click', check);
      nextBtn.addEventListener('click', generate);
      input.addEventListener('keypress', (e) => { if (e.key === 'Enter') check(); });
      generate();
    })();

    /* --- % de una cantidad (barra animada) --- */
    (function initPctCantidad() {
      const qEl = $id('pctCantidadQuestion'); if (!qEl) return;
      const optsBox = $id('pctCantidadOptions'), fb = $id('pctCantidadFeedback'), ex = $id('pctCantidadExplain');
      const bar = $id('pctCantidadBar'), countEl = $id('pctCantidadCount'), totalEl = $id('pctCantidadTotal');
      let base = 0, pct = 0, answer = 0, answered = false;
      function generate() {
        answered = false;
        do { base = rnd([20, 40, 60, 80, 100, 120, 150, 200, 300]); pct = rnd([10, 20, 25, 30, 50, 60, 75, 80]); } while ((base * pct) % 100 !== 0);
        answer = base * pct / 100;
        qEl.textContent = '¿Cuánto es ' + pct + '% de ' + base + '?';
        totalEl.textContent = base;
        countEl.textContent = '';
        bar.style.width = '0%';
        clearFeedback(fb); hideExplain(ex);
        const options = [answer];
        while (options.length < 4) {
          const alt = answer + rnd([-20, -15, -10, -8, -5, 5, 8, 10, 15, 20]);
          if (alt > 0 && !options.includes(alt)) options.push(alt);
        }
        options.sort(() => Math.random() - 0.5);
        optsBox.innerHTML = '';
        options.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'math-option interactive';
          btn.textContent = opt;
          btn.addEventListener('click', () => check(opt, btn));
          optsBox.appendChild(btn);
        });
      }
      function check(sel, btn) {
        if (answered) return;
        if (sel === answer) {
          answered = true;
          btn.classList.add('correct');
          bar.style.width = pct + '%';
          countEl.textContent = answer;
          setFeedback(fb, true, '¡Correcto! ' + pct + '% de ' + base + ' = ' + fmtNum(answer));
          showExplain(ex, '<span class="step">' + base + ' ÷ 100 = ' + fmtNum(base / 100) + ' (el 1%)</span> <span class="step">' + fmtNum(base / 100) + ' × ' + pct + ' = ' + fmtNum(answer) + '</span>');
          reward('porcentajes-cantidad');
        } else {
          btn.classList.add('wrong');
          setFeedback(fb, false, '¡Casi! Recuerda: divide entre 100 y multiplica.');
          wrongAnswer();
        }
      }
      generate();
    })();

    /* --- Descuentos en tienda --- */
    (function initPctDescuentos() {
      const qEl = $id('pctDescQuestion'); if (!qEl) return;
      const prodBox = $id('pctDescProduct'), optsBox = $id('pctDescOptions'),
            fb = $id('pctDescFeedback'), ex = $id('pctDescExplain');
      const PRODUCTS = [
        { e: '⚽', n: 'Pelota' }, { e: '🧸', n: 'Osito' }, { e: '🚗', n: 'Carrito' },
        { e: '🎨', n: 'Colores' }, { e: '📚', n: 'Libro' }, { e: '🧩', n: 'Rompecabezas' },
        { e: '🪁', n: 'Cometa' }, { e: '🎸', n: 'Guitarra' }
      ];
      let price = 0, disc = 0, amount = 0, final = 0, answered = false;
      function generate() {
        answered = false;
        const prod = rnd(PRODUCTS);
        price = rnd([40, 60, 80, 100, 120, 140, 160, 180, 200]);
        disc = rnd([10, 20, 25, 50]);
        amount = price * disc / 100;
        final = price - amount;
        prodBox.innerHTML = '<span class="prod-emoji">' + prod.e + '</span><span class="prod-name">' + prod.n + '</span><br>' +
          '<span class="price-tag strike">$' + price + '</span> <span class="discount-badge">-' + disc + '%</span>';
        qEl.textContent = '¿Cuánto pagarás por el/la ' + prod.n + '?';
        clearFeedback(fb); hideExplain(ex);
        const options = [final];
        const cands = [amount, price - disc, final + 10, final - 10, final + 20, price, Math.round(final / 2)];
        cands.sort(() => Math.random() - 0.5);
        for (const c of cands) { if (options.length >= 4) break; if (c > 0 && !options.includes(c)) options.push(c); }
        while (options.length < 4) { const c = final + randInt(-15, 15); if (c > 0 && !options.includes(c)) options.push(c); }
        options.sort(() => Math.random() - 0.5);
        optsBox.innerHTML = '';
        options.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'math-option interactive';
          btn.textContent = '$' + opt;
          btn.addEventListener('click', () => check(opt, btn));
          optsBox.appendChild(btn);
        });
      }
      function check(sel, btn) {
        if (answered) return;
        if (sel === final) {
          answered = true;
          btn.classList.add('correct');
          setFeedback(fb, true, '¡Correcto! Pagarás $' + final);
          showExplain(ex, '<span class="step">$' + price + ' − ' + disc + '%</span> <span class="step">$' + price + ' − $' + fmtNum(amount) + ' = $' + final + '</span>');
          reward('porcentajes-descuentos');
        } else {
          btn.classList.add('wrong');
          setFeedback(fb, false, '¡Casi! El descuento son $' + fmtNum(amount) + '.');
          wrongAnswer();
        }
      }
      generate();
    })();

    /* ============================================================
       DINERO (pesos mexicanos)
       ============================================================ */

    const BILL_CLASS = { 20: 'b20', 50: 'b50', 100: 'b100', 200: 'b200', 500: 'b500', 1000: 'b1000' };
    function coinEl(v, mini) {
      const d = document.createElement('div');
      d.className = 'coin ' + (v >= 5 ? 'v-gold' : 'v-silver') + (mini ? ' mini' : '');
      d.textContent = '$' + v; d.dataset.value = v;
      return d;
    }
    function billEl(v, mini) {
      const d = document.createElement('div');
      d.className = 'bill ' + (BILL_CLASS[v] || 'b100') + (mini ? ' mini' : '');
      d.innerHTML = '<span class="bill-emoji">💵</span>$' + v;
      d.dataset.value = v;
      return d;
    }
    function moneyEl(v, mini) { return v <= 10 ? coinEl(v, mini) : billEl(v, mini); }

    /* --- Conocer dinero (galería + reto de valor) --- */
    (function initMoneyConocer() {
      const gallery = $id('moneyGallery'); if (!gallery) return;
      const info = $id('moneyInfoBox');
      const DESC = {
        1: '🪙 Moneda de $1 peso — plateada y la más pequeña. Con dos de ellas tienes $2.',
        2: '🪙 Moneda de $2 pesos — plateada, un poco más grande que la de $1.',
        5: '🪙 Moneda de $5 pesos — dorada con centro plateado.',
        10: '🪙 Moneda de $10 pesos — dorada; la más grande de las monedas.',
        20: '💵 Billete de $20 pesos — el billete más pequeño, de tono azul.',
        50: '💵 Billete de $50 pesos — de tono violeta.',
        100: '💵 Billete de $100 pesos — de tono rojo. ¡Se usa mucho!',
        200: '💵 Billete de $200 pesos — de tono verde.',
        500: '💵 Billete de $500 pesos — de tono café-dorado.',
        1000: '💵 Billete de $1000 pesos — de tono morado; el de mayor valor.'
      };
      const ALL = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
      ALL.forEach(v => {
        const m = moneyEl(v, false);
        m.addEventListener('click', () => {
          info.textContent = DESC[v] + ' Vale $' + v + ' pesos.';
          playSound('pop');
        });
        gallery.appendChild(m);
      });

      const quizBtn = $id('moneyQuizBtn'), quizArea = $id('moneyQuizArea');
      const quizMoney = $id('moneyQuizMoney'), quizOpts = $id('moneyQuizOptions'), quizFb = $id('moneyQuizFeedback');
      let quizValue = 0, quizAnswered = false, quizTimer = null;
      function genQuiz() {
        quizAnswered = false;
        quizValue = rnd([1, 2, 5, 10, 20, 50, 100, 200]);
        quizMoney.innerHTML = '';
        quizMoney.appendChild(moneyEl(quizValue, false));
        const options = [quizValue];
        const pool = [1, 2, 5, 10, 20, 50, 100, 200].filter(v => v !== quizValue);
        while (options.length < 3) {
          const c = rnd(pool);
          if (!options.includes(c)) options.push(c);
        }
        options.sort(() => Math.random() - 0.5);
        quizOpts.innerHTML = '';
        clearFeedback(quizFb);
        options.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'math-option interactive';
          btn.textContent = '$' + opt;
          btn.addEventListener('click', () => {
            if (quizAnswered) return;
            if (opt === quizValue) {
              quizAnswered = true;
              btn.classList.add('correct');
              setFeedback(quizFb, true, '¡Correcto! Vale $' + quizValue);
              reward('dinero-conocer');
              clearTimeout(quizTimer);
              quizTimer = setTimeout(genQuiz, 1800);
            } else {
              btn.classList.add('wrong');
              setFeedback(quizFb, false, '¡Casi! Mira bien la cantidad.');
              wrongAnswer();
            }
          });
          quizOpts.appendChild(btn);
        });
      }
      quizBtn.addEventListener('click', () => {
        const visible = quizArea.style.display !== 'none';
        quizArea.style.display = visible ? 'none' : 'block';
        if (!visible) genQuiz();
      });
    })();

    /* --- Armar cantidades exactas --- */
    (function initArmar() {
      const tray = $id('armarTray'), zone = $id('armarPayZone'); if (!tray || !zone) return;
      const qEl = $id('armarQuestion'), counter = $id('armarCounter'), fb = $id('armarFeedback');
      const resetBtn = $id('resetArmarBtn'), nextBtn = $id('nextArmarBtn');
      const DENOMS = [1, 2, 5, 10, 20, 50, 100];
      let target = 0, paid = 0, done = false;
      function updateCounter() {
        const missing = target - paid;
        counter.innerHTML = 'Llevas: <b>$' + paid + '</b> de <b>$' + target + '</b>' +
          (missing > 0 ? ' — te faltan <b>$' + missing + '</b>' : (missing < 0 ? ' — ¡te pasaste! quita una ficha' : ' — ¡exacto!'));
      }
      function addMoney(v) {
        if (done) return;
        paid += v;
        const chip = moneyEl(v, true);
        chip.classList.add('pay-chip');
        chip.addEventListener('click', () => removeMoney(chip, v));
        zone.appendChild(chip);
        zone.classList.remove('over', 'done');
        playSound('coin');
        checkDone();
      }
      function removeMoney(chip, v) {
        if (done) return;
        chip.remove();
        paid -= v;
        zone.classList.remove('over');
        updateCounter();
      }
      function checkDone() {
        updateCounter();
        if (paid === target) {
          done = true;
          zone.classList.add('done');
          setFeedback(fb, true, '¡Exacto! Armaste $' + target + ' 🎉');
          reward('dinero-armar');
        } else if (paid > target) {
          zone.classList.add('over');
          setTimeout(() => zone.classList.remove('over'), 600);
          setFeedback(fb, false, 'Te pasaste por $' + (paid - target) + '. Toca una ficha para quitarla.');
          wrongAnswer();
        } else {
          clearFeedback(fb);
        }
      }
      function generate() {
        done = false; paid = 0;
        target = randInt(8, 95);
        qEl.textContent = 'Arma la cantidad de $' + target;
        zone.innerHTML = '';
        zone.classList.remove('over', 'done');
        updateCounter();
        clearFeedback(fb);
      }
      function buildTray() {
        tray.innerHTML = '';
        DENOMS.forEach(v => {
          const m = moneyEl(v, false);
          m.addEventListener('click', () => addMoney(v));
          tray.appendChild(m);
        });
      }
      resetBtn.addEventListener('click', () => { paid = 0; done = false; zone.innerHTML = ''; zone.classList.remove('over', 'done'); updateCounter(); clearFeedback(fb); });
      nextBtn.addEventListener('click', generate);
      buildTray(); generate();
    })();

    /* --- Caja registradora (devolver cambio) --- */
    (function initCaja() {
      const tray = $id('cajaTray'), zone = $id('cajaChangeZone'); if (!tray || !zone) return;
      const prodBox = $id('cajaProduct'), paysBox = $id('cajaPaysWith'), label = $id('cajaChangeLabel'), fb = $id('cajaFeedback');
      const drawer = $id('cajaDrawer'), resetBtn = $id('resetCajaBtn'), nextBtn = $id('nextCajaBtn');
      const PRODUCTS = [
        { e: '🍫', n: 'Chocolates' }, { e: '🥤', n: 'Refresco' }, { e: '🍿', n: 'Palomitas' },
        { e: '🧃', n: 'Jugo' }, { e: '🍪', n: 'Galletas' }, { e: '🍦', n: 'Helado' },
        { e: '🎮', n: 'Videojuego' }, { e: '🎧', n: 'Audífonos' }
      ];
      let price = 0, bill = 0, change = 0, given = 0, done = false;
      function updateLabel() {
        const missing = change - given;
        label.innerHTML = 'Cambio a devolver: <b>$' + change + '</b>' +
          (missing > 0 ? ' — te faltan <b>$' + missing + '</b>' : (missing < 0 ? ' — ¡demasiado! quita una ficha' : ' — ¡exacto!'));
      }
      function giveChange(v) {
        if (done) return;
        given += v;
        const chip = moneyEl(v, true);
        chip.classList.add('pay-chip');
        chip.addEventListener('click', () => { if (done) return; chip.remove(); given -= v; zone.classList.remove('over'); updateLabel(); });
        zone.appendChild(chip);
        zone.classList.remove('over', 'done');
        playSound('coin');
        checkDone();
      }
      function checkDone() {
        updateLabel();
        if (given === change) {
          done = true;
          zone.classList.add('done');
          drawer.classList.add('open');
          setFeedback(fb, true, '¡Cambio exacto! Devolviste $' + change + ' 🧾');
          reward('dinero-cambio');
        } else if (given > change) {
          zone.classList.add('over');
          setTimeout(() => zone.classList.remove('over'), 600);
          setFeedback(fb, false, 'Te sobran $' + (given - change) + '. Toca una ficha para quitarla.');
          wrongAnswer();
        } else {
          clearFeedback(fb);
        }
      }
      function buildTray() {
        tray.innerHTML = '';
        const denoms = [1, 2, 5, 10, 20, 50];
        if (change >= 100) denoms.push(100);
        denoms.forEach(v => {
          const m = moneyEl(v, false);
          m.addEventListener('click', () => giveChange(v));
          tray.appendChild(m);
        });
      }
      function generate() {
        done = false; given = 0;
        const prod = rnd(PRODUCTS);
        price = randInt(6, 85);
        const bills = [20, 50, 100, 200].filter(b => b > price + 4);
        bill = rnd(bills);
        change = bill - price;
        prodBox.innerHTML = '<span class="prod-emoji">' + prod.e + '</span><span class="prod-name">' + prod.n + '</span><br><span class="price-tag">$' + price + '</span>';
        paysBox.innerHTML = '';
        paysBox.appendChild(document.createTextNode('El cliente paga con:'));
        const payBill = billEl(bill, false);
        payBill.style.cursor = 'default';
        paysBox.appendChild(payBill);
        zone.innerHTML = '';
        zone.classList.remove('over', 'done');
        drawer.classList.remove('open');
        updateLabel();
        clearFeedback(fb);
        buildTray();
      }
      resetBtn.addEventListener('click', () => { given = 0; done = false; zone.innerHTML = ''; zone.classList.remove('over', 'done'); drawer.classList.remove('open'); updateLabel(); clearFeedback(fb); });
      nextBtn.addEventListener('click', generate);
      generate();
    })();

    /* --- Ofertas (comparar precios con descuento) --- */
    (function initOfertas() {
      const cardsBox = $id('ofertaCards'); if (!cardsBox) return;
      const prodBox = $id('ofertaProduct'), fb = $id('ofertaFeedback'), ex = $id('ofertaExplain'), nextBtn = $id('nextOfertaBtn');
      const PRODUCTS = [
        { e: '🎒', n: 'Mochila' }, { e: '⚽', n: 'Pelota' }, { e: '🚲', n: 'Bicicleta' },
        { e: '🎲', n: 'Juego de mesa' }, { e: '🛹', n: 'Patín' }, { e: '🎨', n: 'Set de pinturas' }
      ];
      let answered = false, best = null;
      function makeOffer(tag) {
        const price = rnd([40, 60, 80, 100, 120, 160, 200]);
        const disc = rnd([10, 20, 25, 50]);
        return { tag, price, disc, amount: price * disc / 100, final: price - price * disc / 100 };
      }
      function generate() {
        answered = false;
        const prod = rnd(PRODUCTS);
        let a = makeOffer('A'), b = makeOffer('B');
        while (a.final === b.final) b = makeOffer('B');
        best = a.final < b.final ? a : b;
        prodBox.innerHTML = '<span class="prod-emoji">' + prod.e + '</span><span class="prod-name">' + prod.n + '</span>';
        cardsBox.innerHTML = '';
        [a, b].forEach(offer => {
          const card = document.createElement('div');
          card.className = 'offer-card interactive';
          card.innerHTML = '<span class="store-name">🏪 Tienda ' + offer.tag + '</span><br>' +
            '<span class="price-tag strike">$' + offer.price + '</span> <span class="discount-badge">-' + offer.disc + '%</span>' +
            '<div class="offer-final">$' + offer.final + '</div>';
          card.addEventListener('click', () => choose(offer, card, a, b));
          cardsBox.appendChild(card);
        });
        clearFeedback(fb); hideExplain(ex);
      }
      function choose(offer, card, a, b) {
        if (answered) return;
        answered = true;
        const cards = cardsBox.querySelectorAll('.offer-card');
        cards.forEach(c => c.classList.add('revealed'));
        if (offer === best) {
          card.classList.add('correct');
          setFeedback(fb, true, '¡Bien pensado! Conviene comprar en la Tienda ' + best.tag + ' por $' + best.final);
          reward('dinero-ofertas');
        } else {
          card.classList.add('wrong');
          setFeedback(fb, false, 'Cuidado: la Tienda ' + best.tag + ' sale más barata ($' + best.final + ').');
          wrongAnswer();
        }
        showExplain(ex,
          'Tienda A: <span class="step">$' + a.price + ' − ' + a.disc + '% = $' + a.final + '</span><br>' +
          'Tienda B: <span class="step">$' + b.price + ' − ' + b.disc + '% = $' + b.final + '</span>');
      }
      nextBtn.addEventListener('click', generate);
      generate();
    })();

    /* ============================================================
       MEDIDAS Y CONVERSIÓN DE UNIDADES
       ============================================================ */

    /* --- Motor genérico de ejercicios de conversión --- */
    function makeConversionGame(cfg) {
      const q = $id(cfg.questionEl), input = $id(cfg.inputEl),
            checkBtn = $id(cfg.checkBtn), nextBtn = $id(cfg.nextBtn),
            fb = $id(cfg.feedbackEl), ex = $id(cfg.explainEl);
      if (!q || !input || !checkBtn || !nextBtn) return { refresh() {} };
      let item = null, answered = false;
      function next() {
        item = cfg.gen();
        answered = false;
        q.textContent = item.text;
        input.value = ''; input.classList.remove('correct', 'wrong'); input.disabled = false;
        clearFeedback(fb); hideExplain(ex);
        if (cfg.onGen) cfg.onGen(item);
      }
      function check() {
        if (answered || !item) return;
        const v = parseNum(input.value);
        if (v === null) { showToast('Escribe tu respuesta primero.'); return; }
        if (Math.abs(v - item.ans) < 0.011) {
          answered = true;
          input.classList.add('correct'); input.disabled = true;
          setFeedback(fb, true, '¡Correcto! ' + (item.resultText || ('= ' + fmtNum(item.ans))));
          showExplain(ex, item.explain || '');
          reward(cfg.gameKey);
          if (cfg.onCorrect) cfg.onCorrect(item);
        } else {
          input.classList.add('wrong');
          setTimeout(() => input.classList.remove('wrong'), 500);
          setFeedback(fb, false, '¡Casi! Pista: ' + (item.hint || 'recuerda la equivalencia.'));
          wrongAnswer();
        }
      }
      checkBtn.addEventListener('click', check);
      nextBtn.addEventListener('click', next);
      input.addEventListener('keypress', (e) => { if (e.key === 'Enter') check(); });
      next();
      return { refresh: next };
    }

    /* --- Generadores de ejercicios --- */
    const LON_OBJECTS = [{ e: '✏️', n: 'lápiz', a: 'El' }, { e: '🖍️', n: 'crayón', a: 'El' }, { e: '🥄', n: 'cuchara', a: 'La' }, { e: '🪥', n: 'cepillo', a: 'El' }];
    const PESO_OBJECTS = [{ e: '🍎', n: 'manzana', a: 'La' }, { e: '🍌', n: 'plátano', a: 'El' }, { e: '🍉', n: 'sandía', a: 'La' }, { e: '📚', n: 'libro', a: 'El' }];
    const M2CM_CTX = [{ e: '🚪', n: 'puerta', a: 'La' }, { e: '🛏️', n: 'cama', a: 'La' }, { e: '🪟', n: 'ventana', a: 'La' }];

    function genLongitud() {
      const type = rnd(['cm2m', 'cm2m', 'm2cm', 'm2km', 'km2m']);
      if (type === 'cm2m') {
        const obj = rnd(LON_OBJECTS);
        const cm = rnd([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95]);
        return { type, cm, obj,
          text: (obj.a || 'El') + ' ' + obj.n + ' mide ' + cm + ' cm. ¿Cuántos metros son?',
          ans: cm / 100, unit: 'm',
          resultText: cm + ' cm = ' + fmtNum(cm / 100) + ' m',
          hint: '1 m = 100 cm',
          explain: '<span class="step">' + cm + ' cm ÷ 100 = ' + fmtNum(cm / 100) + ' m</span>' };
      }
      if (type === 'm2cm') {
        const m = rnd([0.5, 1, 1.5, 2, 2.5, 3]);
        const ctx = rnd(M2CM_CTX);
        return { type,
          text: 'La ' + ctx.n + ' mide ' + fmtNum(m) + ' m. ¿Cuántos centímetros son?',
          ans: m * 100, unit: 'cm',
          resultText: fmtNum(m) + ' m = ' + fmtNum(m * 100) + ' cm',
          hint: '1 m = 100 cm',
          explain: '<span class="step">' + fmtNum(m) + ' m × 100 = ' + fmtNum(m * 100) + ' cm</span>' };
      }
      if (type === 'm2km') {
        const m = rnd([500, 1000, 1500, 2000, 3000, 5000]);
        return { type,
          text: 'La pista mide ' + m + ' m. ¿Cuántos kilómetros son?',
          ans: m / 1000, unit: 'km',
          resultText: m + ' m = ' + fmtNum(m / 1000) + ' km',
          hint: '1 km = 1000 m',
          explain: '<span class="step">' + m + ' m ÷ 1000 = ' + fmtNum(m / 1000) + ' km</span>' };
      }
      const km = rnd([1, 2, 3, 5, 10]);
      return { type: 'km2m',
        text: 'De tu casa a la escuela hay ' + km + ' km. ¿Cuántos metros son?',
        ans: km * 1000, unit: 'm',
        resultText: km + ' km = ' + (km * 1000) + ' m',
        hint: '1 km = 1000 m',
        explain: '<span class="step">' + km + ' km × 1000 = ' + (km * 1000) + ' m</span>' };
    }

    function genPeso() {
      const obj = rnd(PESO_OBJECTS);
      const type = rnd(['g2kg', 'g2kg', 'kg2g']);
      if (type === 'g2kg') {
        const g = rnd([500, 750, 1000, 1500, 2000, 2500, 3000]);
        return { type, g, obj,
          text: (obj.a || 'La') + ' ' + obj.n + ' pesa ' + g + ' g. ¿Cuántos kilogramos son?',
          ans: g / 1000, unit: 'kg',
          resultText: g + ' g = ' + fmtNum(g / 1000) + ' kg',
          hint: '1 kg = 1000 g',
          explain: '<span class="step">' + g + ' g ÷ 1000 = ' + fmtNum(g / 1000) + ' kg</span>' };
      }
      const kg = rnd([0.5, 1, 1.5, 2, 2.5]);
      return { type, kg, obj, g: kg * 1000,
        text: (obj.a || 'La') + ' ' + obj.n + ' pesa ' + fmtNum(kg) + ' kg. ¿Cuántos gramos son?',
        ans: kg * 1000, unit: 'g',
        resultText: fmtNum(kg) + ' kg = ' + fmtNum(kg * 1000) + ' g',
        hint: '1 kg = 1000 g',
        explain: '<span class="step">' + fmtNum(kg) + ' kg × 1000 = ' + fmtNum(kg * 1000) + ' g</span>' };
    }

    function genCapacidad() {
      const type = rnd(['ml2l', 'ml2l', 'l2ml']);
      if (type === 'ml2l') {
        const ml = rnd([250, 500, 750, 1000]);
        return { type, ml,
          text: 'La jarra tiene ' + ml + ' ml. ¿Cuántos litros son?',
          ans: ml / 1000, unit: 'L',
          resultText: ml + ' ml = ' + fmtNum(ml / 1000) + ' L',
          hint: '1 L = 1000 ml',
          explain: '<span class="step">' + ml + ' ml ÷ 1000 = ' + fmtNum(ml / 1000) + ' L</span>' };
      }
      const l = rnd([0.25, 0.5, 0.75, 1]);
      return { type, ml: l * 1000,
        text: 'La botella tiene ' + fmtNum(l) + ' L. ¿Cuántos mililitros son?',
        ans: l * 1000, unit: 'ml',
        resultText: fmtNum(l) + ' L = ' + fmtNum(l * 1000) + ' ml',
        hint: '1 L = 1000 ml',
        explain: '<span class="step">' + fmtNum(l) + ' L × 1000 = ' + fmtNum(l * 1000) + ' ml</span>' };
    }

    /* --- Longitud: regla animada --- */
    (function initMedLongitud() {
      const ticks = $id('medRulerTicks'); if (!ticks) return;
      let html = '';
      for (let cm = 0; cm <= 100; cm += 5) {
        const x = cm * 3;
        html += '<div class="ruler-tick' + (cm % 10 === 0 ? ' big' : '') + '" style="left:' + x + 'px"></div>';
        if (cm % 10 === 0) html += '<div class="ruler-num" style="left:' + x + 'px">' + cm + '</div>';
      }
      ticks.innerHTML = html;

      const bar = $id('medPencilBar'), lenLabel = $id('medPencilLen'),
            fill = $id('medMeasureFill'), readout = $id('medRulerReadout'), measureBtn = $id('medMeasureBtn');
      let pencilCm = 45, countTimer = null;
      function setPencil(cm) {
        pencilCm = cm;
        bar.style.width = (cm * 3) + 'px';
        lenLabel.textContent = cm + ' cm';
        fill.style.width = '0%';
        readout.textContent = 'Pulsa "Medir" con la regla';
      }
      function animateCount(target) {
        clearInterval(countTimer);
        let current = 0;
        const step = Math.max(1, Math.round(target / 30));
        countTimer = setInterval(() => {
          current += step;
          if (current >= target) {
            current = target;
            clearInterval(countTimer);
            readout.textContent = 'Mide ' + target + ' cm = ' + fmtNum(target / 100) + ' m';
          } else {
            readout.textContent = 'Midiendo... ' + current + ' cm';
          }
        }, 30);
      }
      measureBtn.addEventListener('click', () => {
        fill.style.width = '0%';
        readout.textContent = 'Midiendo... 0 cm';
        setTimeout(() => {
          fill.style.width = (pencilCm * 3) + 'px';
          animateCount(pencilCm);
          playSound('pop');
        }, 100);
      });

      makeConversionGame({
        gameKey: 'medidas-longitud',
        questionEl: 'medLonQuestion', inputEl: 'medLonInput',
        checkBtn: 'medLonCheckBtn', nextBtn: 'medLonNextBtn',
        feedbackEl: 'medLonFeedback', explainEl: 'medLonExplain',
        gen: genLongitud,
        onGen: (item) => setPencil(item.type === 'cm2m' ? item.cm : rnd([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80]))
      });
    })();

    /* --- Peso: balanza animada --- */
    (function initMedPeso() {
      const beam = $id('balBeam'), objText = $id('balObject'),
            weights = $id('balWeights'), readout = $id('balReadout'), weighBtn = $id('balWeighBtn');
      if (!beam || !weighBtn) return;
      let currentG = 500;
      function setObject(item) {
        currentG = item.type === 'g2kg' ? item.g : item.ans;
        objText.textContent = item.obj ? item.obj.e : '🍎';
        weights.innerHTML = '';
        beam.style.transform = 'rotate(0deg)';
        readout.textContent = 'Pulsa "Pesar" para usar la balanza';
      }
      function drawWeights(g) {
        let html = '';
        const chunks = [];
        let rest = g;
        while (rest >= 500) { chunks.push(500); rest -= 500; }
        if (rest > 0) chunks.push(rest);
        chunks.slice(0, 4).forEach((c, i) => {
          const y = 86 - i * 9;
          html += '<rect x="203" y="' + y + '" width="14" height="8" rx="2" fill="#3d3d3d" stroke="#111" stroke-width="1"/>';
        });
        html += '<text x="210" y="121" font-size="9" text-anchor="middle" fill="var(--fg)" font-weight="700">' + g + ' g</text>';
        weights.innerHTML = html;
      }
      weighBtn.addEventListener('click', () => {
        weights.innerHTML = '';
        beam.style.transform = 'rotate(-7deg)';
        readout.textContent = 'Pesando... el objeto baja el plato';
        playSound('pop');
        setTimeout(() => {
          drawWeights(currentG);
          beam.style.transform = 'rotate(0deg)';
          readout.textContent = '⚖️ ¡Equilibrada! Pesa ' + currentG + ' g = ' + fmtNum(currentG / 1000) + ' kg';
        }, 1000);
      });

      makeConversionGame({
        gameKey: 'medidas-peso',
        questionEl: 'medPesoQuestion', inputEl: 'medPesoInput',
        checkBtn: 'medPesoCheckBtn', nextBtn: 'medPesoNextBtn',
        feedbackEl: 'medPesoFeedback', explainEl: 'medPesoExplain',
        gen: genPeso,
        onGen: setObject,
        onCorrect: () => { if (weights && !weights.innerHTML) weighBtn.click(); }
      });
    })();

    /* --- Capacidad: jarra animada --- */
    (function initMedCapacidad() {
      const liquid = $id('jarLiquid'), readout = $id('jarReadout'), fillBtn = $id('jarFillBtn');
      if (!liquid || !fillBtn) return;
      let targetMl = 500, countTimer = null;
      function setTarget(item) {
        targetMl = item.type === 'ml2l' ? item.ml : item.ans;
        liquid.style.transform = 'scaleY(0)';
        readout.textContent = 'Pulsa "Llenar" para ver el líquido';
      }
      function animateCount(target) {
        clearInterval(countTimer);
        let current = 0;
        const step = Math.max(25, Math.round(target / 30));
        countTimer = setInterval(() => {
          current += step;
          if (current >= target) {
            current = target;
            clearInterval(countTimer);
            readout.textContent = 'La jarra tiene ' + target + ' ml = ' + fmtNum(target / 1000) + ' L';
          } else {
            readout.textContent = 'Llenando... ' + current + ' ml';
          }
        }, 40);
      }
      fillBtn.addEventListener('click', () => {
        liquid.style.transform = 'scaleY(0)';
        readout.textContent = 'Llenando... 0 ml';
        setTimeout(() => {
          liquid.style.transform = 'scaleY(' + (targetMl / 1000) + ')';
          animateCount(targetMl);
          playSound('pop');
        }, 100);
      });

      makeConversionGame({
        gameKey: 'medidas-capacidad',
        questionEl: 'medCapQuestion', inputEl: 'medCapInput',
        checkBtn: 'medCapCheckBtn', nextBtn: 'medCapNextBtn',
        feedbackEl: 'medCapFeedback', explainEl: 'medCapExplain',
        gen: genCapacidad,
        onGen: setTarget
      });
    })();

    /* --- Tabla y reto mixto --- */
    (function initMedReto() {
      if (!$id('medRetoQuestion')) return;
      makeConversionGame({
        gameKey: 'medidas-reto',
        questionEl: 'medRetoQuestion', inputEl: 'medRetoInput',
        checkBtn: 'medRetoCheckBtn', nextBtn: 'medRetoNextBtn',
        feedbackEl: 'medRetoFeedback', explainEl: 'medRetoExplain',
        gen: () => rnd([genLongitud, genPeso, genCapacidad])()
      });
    })();

  })();

} catch (globalError) { console.error("Error global inicializando la app:", globalError); }
