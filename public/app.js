import * as THREE from '/vendor/three.module.js';

const state = {
  mode: 'register',
  status: null,
  game: null,
  mystery: null,
  adventure: null,
  potion: null,
  constellation: null,
  racer: null,
  questionIndex: 0,
  loadingMoreQuestions: false,
  timerId: null,
};

const QUESTION_SECONDS = 60;
const MAX_POTION_INGREDIENTS = 3;
const MAX_CONSTELLATION_STARS = 7;
const MIN_CONSTELLATION_STARS = 3;
const RACE_TRACK_LENGTH = 240;
const RACE_SPEED = 15;
const RACE_WIDTH = 5.2;

const authPanel = document.querySelector('.auth-panel');
const homePanel = document.querySelector('#home-panel');
const gamePanel = document.querySelector('#game-panel');
const form = document.querySelector('#auth-form');
const displayNameField = document.querySelector('#display-name');
const usernameField = document.querySelector('#username');
const passwordField = document.querySelector('#password');
const message = document.querySelector('#message');
const statusStrip = document.querySelector('#status-strip');
const submitButton = document.querySelector('#submit-button');
const formNote = document.querySelector('#form-note');
const welcomeHeading = document.querySelector('#welcome-heading');
const roleCopy = document.querySelector('#role-copy');
const logoutButton = document.querySelector('#logout-button');
const tabs = Array.from(document.querySelectorAll('.tab'));
const startGameButton = document.querySelector('#start-game-button');
const startMysteryButton = document.querySelector('#start-mystery-button');
const startAdventureButton = document.querySelector('#start-adventure-button');
const startPotionButton = document.querySelector('#start-potion-button');
const startConstellationButton = document.querySelector('#start-constellation-button');
const startRacerButton = document.querySelector('#start-racer-button');
const loadingView = document.querySelector('#loading-view');
const loadingCopy = document.querySelector('#loading-copy');
const topicsView = document.querySelector('#topics-view');
const topicGrid = document.querySelector('#topic-grid');
const questionsView = document.querySelector('#questions-view');
const topicLabel = document.querySelector('#topic-label');
const questionTitle = document.querySelector('#question-title');
const questionCounter = document.querySelector('#question-counter');
const questionTimer = document.querySelector('#question-timer');
const answersList = document.querySelector('#answers-list');
const revealCopy = document.querySelector('#reveal-copy');
const questionStatus = document.querySelector('#question-status');
const nextQuestionButton = document.querySelector('#next-question-button');
const revealAnswerButton = document.querySelector('#reveal-answer-button');
const backHomeButton = document.querySelector('#back-home-button');
const errorHomeButton = document.querySelector('#error-home-button');
const gameError = document.querySelector('#game-error');
const gameMessage = document.querySelector('#game-message');
const mysterySetupView = document.querySelector('#mystery-setup-view');
const mysteryPlayView = document.querySelector('#mystery-play-view');
const mysteryCategoryGrid = document.querySelector('#mystery-category-grid');
const mysteryCategoryLabel = document.querySelector('#mystery-category-label');
const mysteryCounter = document.querySelector('#mystery-counter');
const mysteryClue = document.querySelector('#mystery-clue');
const mysteryHistory = document.querySelector('#mystery-history');
const mysteryForm = document.querySelector('#mystery-form');
const mysteryQuestion = document.querySelector('#mystery-question');
const mysteryAskButton = document.querySelector('#mystery-ask-button');
const mysteryResult = document.querySelector('#mystery-result');
const mysteryHomeButton = document.querySelector('#mystery-home-button');
const mysteryNewButton = document.querySelector('#mystery-new-button');
const adventureSetupView = document.querySelector('#adventure-setup-view');
const adventurePlayView = document.querySelector('#adventure-play-view');
const adventureSetupForm = document.querySelector('#adventure-setup-form');
const adventureThemeGrid = document.querySelector('#adventure-theme-grid');
const adventureTheme = document.querySelector('#adventure-theme');
const adventureName = document.querySelector('#adventure-name');
const adventureCharacter = document.querySelector('#adventure-character');
const adventureStartButton = document.querySelector('#adventure-start-button');
const adventureThemeLabel = document.querySelector('#adventure-theme-label');
const adventureTitle = document.querySelector('#adventure-title');
const adventureCounter = document.querySelector('#adventure-counter');
const adventureStory = document.querySelector('#adventure-story');
const adventureChoices = document.querySelector('#adventure-choices');
const adventureResult = document.querySelector('#adventure-result');
const adventureHomeButton = document.querySelector('#adventure-home-button');
const adventureNewButton = document.querySelector('#adventure-new-button');
const potionLabView = document.querySelector('#potion-lab-view');
const potionCounter = document.querySelector('#potion-counter');
const potionCanvas = document.querySelector('#potion-canvas');
const ingredientGrid = document.querySelector('#ingredient-grid');
const potionResult = document.querySelector('#potion-result');
const potionCompanionStatus = document.querySelector('#potion-companion-status');
const potionHomeButton = document.querySelector('#potion-home-button');
const potionRandomButton = document.querySelector('#potion-random-button');
const potionTestButton = document.querySelector('#potion-test-button');
const potionMixButton = document.querySelector('#potion-mix-button');
const constellationView = document.querySelector('#constellation-view');
const constellationCounter = document.querySelector('#constellation-counter');
const constellationCanvas = document.querySelector('#constellation-canvas');
const constellationThemeGrid = document.querySelector('#constellation-theme-grid');
const constellationTitle = document.querySelector('#constellation-title');
const constellationStory = document.querySelector('#constellation-story');
const constellationMessage = document.querySelector('#constellation-message');
const constellationHomeButton = document.querySelector('#constellation-home-button');
const constellationClearButton = document.querySelector('#constellation-clear-button');
const constellationStoryButton = document.querySelector('#constellation-story-button');
const racerView = document.querySelector('#racer-view');
const racerCounter = document.querySelector('#racer-counter');
const racerCanvas = document.querySelector('#racer-canvas');
const racerThemeGrid = document.querySelector('#racer-theme-grid');
const racerStatus = document.querySelector('#racer-status');
const racerInstructions = document.querySelector('#racer-instructions');
const racerHomeButton = document.querySelector('#racer-home-button');
const racerTiltButton = document.querySelector('#racer-tilt-button');
const racerResetButton = document.querySelector('#racer-reset-button');
const racerLeftButton = document.querySelector('#racer-left-button');
const racerRightButton = document.querySelector('#racer-right-button');

await refreshStatus();
await refreshSession();

tabs.forEach((tab) => {
  tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  submitButton.disabled = true;

  try {
    const endpoint = state.mode === 'register' ? '/api/register' : '/api/login';
    const body = {
      username: usernameField.value,
      password: passwordField.value,
    };

    if (state.mode === 'register') {
      body.displayName = displayNameField.value;
    }

    const result = await api(endpoint, { method: 'POST', body });
    form.reset();
    await refreshStatus();
    showHome(result.user);
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  stopQuestionTimer();
  showAuth();
});

startGameButton.addEventListener('click', startWrongAnswersOnly);
startMysteryButton.addEventListener('click', showMysterySetup);
startAdventureButton.addEventListener('click', showAdventureSetup);
startPotionButton.addEventListener('click', showPotionLab);
startConstellationButton.addEventListener('click', showConstellationStories);
startRacerButton.addEventListener('click', showMotionRacer);
mysteryCategoryGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (button) {
    void startMysteryObject(button.dataset.category);
  }
});
mysteryForm.addEventListener('submit', askMysteryQuestion);
mysteryHomeButton.addEventListener('click', showHomeFromGame);
mysteryNewButton.addEventListener('click', showMysterySetup);
adventureThemeGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-theme]');
  if (button) {
    selectAdventureTheme(button.dataset.theme);
  }
});
adventureSetupForm.addEventListener('submit', startTextAdventure);
adventureChoices.addEventListener('click', (event) => {
  const button = event.target.closest('[data-choice-id]');
  if (button) {
    void chooseAdventureAction(button.dataset.choiceId);
  }
});
adventureHomeButton.addEventListener('click', showHomeFromGame);
adventureNewButton.addEventListener('click', showAdventureSetup);
potionHomeButton.addEventListener('click', showHomeFromGame);
potionRandomButton.addEventListener('click', randomizePotionIngredients);
potionTestButton.addEventListener('click', testPotion);
potionMixButton.addEventListener('click', mixPotion);
ingredientGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-ingredient-id]');
  if (button) {
    togglePotionIngredient(button.dataset.ingredientId);
  }
});
constellationHomeButton.addEventListener('click', showHomeFromGame);
constellationClearButton.addEventListener('click', clearConstellationStars);
constellationStoryButton.addEventListener('click', tellConstellationStory);
constellationThemeGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-constellation-theme]');
  if (button) {
    selectConstellationTheme(button.dataset.constellationTheme);
  }
});
constellationCanvas.addEventListener('pointerdown', handleConstellationPointer);
racerHomeButton.addEventListener('click', showHomeFromGame);
racerTiltButton.addEventListener('click', enableRacerTilt);
racerResetButton.addEventListener('click', resetMotionRace);
racerThemeGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-racer-theme]');
  if (button) {
    selectRacerTheme(button.dataset.racerTheme);
  }
});
racerLeftButton.addEventListener('pointerdown', () => setRacerTouchSteer(-1));
racerLeftButton.addEventListener('pointerup', () => setRacerTouchSteer(0));
racerLeftButton.addEventListener('pointercancel', () => setRacerTouchSteer(0));
racerRightButton.addEventListener('pointerdown', () => setRacerTouchSteer(1));
racerRightButton.addEventListener('pointerup', () => setRacerTouchSteer(0));
racerRightButton.addEventListener('pointercancel', () => setRacerTouchSteer(0));
window.addEventListener('keydown', handleRacerKeyDown);
window.addEventListener('keyup', handleRacerKeyUp);
revealAnswerButton.addEventListener('click', () => {
  const question = state.game?.questions[state.questionIndex];
  if (question) {
    revealAnswer(question);
  }
});
nextQuestionButton.addEventListener('click', async () => {
  if (!state.game) {
    return;
  }

  if (state.questionIndex >= state.game.questions.length - 1) {
    await loadMoreQuestions();
    if (state.questionIndex >= state.game.questions.length - 1) {
      return;
    }
  }

  state.questionIndex += 1;
  renderQuestion();
});
backHomeButton.addEventListener('click', () => {
  showHomeFromGame();
});
errorHomeButton.addEventListener('click', () => {
  showHomeFromGame();
});

function showHomeFromGame() {
  stopQuestionTimer();
  stopMotionRacer();
  gamePanel.hidden = true;
  homePanel.hidden = false;
}

function setMode(mode) {
  state.mode = mode;
  tabs.forEach((tab) => tab.classList.toggle('is-active', tab.dataset.mode === mode));

  const isRegister = mode === 'register';
  displayNameField.closest('label').hidden = !isRegister;
  displayNameField.disabled = !isRegister;
  passwordField.autocomplete = isRegister ? 'new-password' : 'current-password';
  submitButton.textContent = isRegister ? 'Create account' : 'Log in';
  formNote.textContent = isRegister
    ? state.status?.registrationMode === 'first-admin'
      ? 'The first account registered on this computer becomes the admin.'
      : 'New accounts are created as users.'
    : 'Use an account registered on this computer.';
  message.textContent = '';
}

async function refreshStatus() {
  state.status = await api('/api/status');
  const copy = state.status.registrationMode === 'first-admin'
    ? 'Ready for first admin setup'
    : 'Ready to log in';
  statusStrip.textContent = copy;
  setMode(state.status.registrationMode === 'first-admin' ? 'register' : state.mode);
}

async function refreshSession() {
  const { user } = await api('/api/me');
  if (user) {
    showHome(user);
  }
}

function showHome(user) {
  stopQuestionTimer();
  stopMotionRacer();
  authPanel.hidden = true;
  homePanel.hidden = false;
  gamePanel.hidden = true;
  statusStrip.textContent = `Signed in as ${user.displayName}`;
  welcomeHeading.textContent = `Welcome, ${user.displayName}`;
  roleCopy.textContent = user.role === 'admin'
    ? 'You are the local admin for this GamesAtHome table.'
    : 'You are ready to join the next game night.';
}

function showAuth() {
  stopQuestionTimer();
  stopMotionRacer();
  authPanel.hidden = false;
  homePanel.hidden = true;
  gamePanel.hidden = true;
  void refreshStatus();
}

async function startWrongAnswersOnly() {
  homePanel.hidden = true;
  gamePanel.hidden = false;
  showLoading('loading...');
  gameMessage.textContent = '';

  try {
    const { topics } = await api('/api/games/wrong-answers-only/topics', { method: 'POST' });
    renderTopics(topics);
  } catch (error) {
    showGameError(error.message);
  }
}

function showLoading(copy) {
  loadingCopy.textContent = copy;
  loadingView.hidden = false;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = true;
}

function renderTopics(topics) {
  loadingView.hidden = true;
  topicsView.hidden = false;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = true;
  topicGrid.replaceChildren(
    ...topics.map((topic) => {
      const button = document.createElement('button');
      button.className = 'topic-button';
      button.type = 'button';
      button.textContent = topic;
      button.addEventListener('click', () => loadQuestions(topic));
      return button;
    }),
  );
}

async function loadQuestions(topic) {
  showLoading("We're getting your game ready!");
  gameMessage.textContent = '';

  try {
    state.game = await api('/api/games/wrong-answers-only/questions', {
      method: 'POST',
      body: { topic, existingPrompts: [] },
    });
    initializeQuestions(state.game.questions);
    state.questionIndex = 0;
    state.loadingMoreQuestions = false;
    loadingView.hidden = true;
    questionsView.hidden = false;
    mysterySetupView.hidden = true;
    mysteryPlayView.hidden = true;
    adventureSetupView.hidden = true;
    adventurePlayView.hidden = true;
    potionLabView.hidden = true;
    constellationView.hidden = true;
    racerView.hidden = true;
    gameError.hidden = true;
    renderQuestion();
  } catch (error) {
    showGameError(error.message);
  }
}

function renderQuestion() {
  stopQuestionTimer();
  const question = state.game.questions[state.questionIndex];
  initializeQuestion(question);
  topicLabel.textContent = question.topic ?? state.game.topic;
  questionTitle.textContent = question.prompt;
  questionCounter.textContent = `${state.questionIndex + 1} / ${state.game.questions.length}`;
  nextQuestionButton.textContent = state.questionIndex === state.game.questions.length - 1 ? 'Loading more...' : 'Next question';
  nextQuestionButton.disabled = state.questionIndex === state.game.questions.length - 1 && state.loadingMoreQuestions;
  revealAnswerButton.disabled = question.revealed;
  questionStatus.textContent = state.loadingMoreQuestions ? 'Getting more questions ready...' : '';
  revealCopy.textContent = revealText(question);
  questionTimer.textContent = `${question.remainingSeconds}s`;
  questionTimer.classList.toggle('is-low', question.remainingSeconds <= 10 && !question.revealed);
  questionTimer.classList.toggle('is-done', question.revealed);
  answersList.replaceChildren(
    ...question.displayAnswers.map((answer, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'answer-button';
      button.type = 'button';
      button.disabled = question.revealed;
      button.dataset.rank = String(answer.rank);
      button.innerHTML = '<span class="choice-letter"></span><span class="answer-text"></span>';
      button.querySelector('.choice-letter').textContent = answerLetter(index);
      button.querySelector('.answer-text').textContent = answer.text;
      button.classList.toggle('is-selected', question.selectedRank === answer.rank);
      button.classList.toggle('is-revealed', question.revealed && answer.rank === 1);
      button.classList.toggle('is-missed', question.revealed && question.selectedRank === answer.rank && answer.rank !== 1);
      button.addEventListener('click', () => selectAnswer(answer.rank));
      item.append(button);
      return item;
    }),
  );

  if (!question.revealed) {
    startQuestionTimer(question);
  }

  if (state.game.questions.length - state.questionIndex <= 2) {
    void loadMoreQuestions();
  }
}

function showGameError(copy) {
  stopQuestionTimer();
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = false;
  gameMessage.textContent = copy;
}

function showMysterySetup() {
  stopQuestionTimer();
  state.mystery = null;
  homePanel.hidden = true;
  gamePanel.hidden = false;
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = false;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = true;
  gameMessage.textContent = '';
}

async function startMysteryObject(category) {
  showLoading('Choosing a mystery object...');
  gameMessage.textContent = '';

  try {
    state.mystery = await api('/api/games/mystery-object/start', {
      method: 'POST',
      body: { category },
    });
    loadingView.hidden = true;
    mysteryPlayView.hidden = false;
    adventureSetupView.hidden = true;
    adventurePlayView.hidden = true;
    potionLabView.hidden = true;
    constellationView.hidden = true;
    racerView.hidden = true;
    gameError.hidden = true;
    renderMysteryObject();
  } catch (error) {
    showGameError(error.message);
  }
}

function showAdventureSetup() {
  stopQuestionTimer();
  state.adventure = null;
  homePanel.hidden = true;
  gamePanel.hidden = false;
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = false;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = true;
  gameMessage.textContent = '';
  selectAdventureTheme(adventureTheme.value || 'Enchanted forest');
  adventureName.focus();
}

function selectAdventureTheme(theme) {
  adventureTheme.value = theme;
  Array.from(adventureThemeGrid.querySelectorAll('[data-theme]')).forEach((button) => {
    button.classList.toggle('is-selected', button.dataset.theme === theme);
  });
}

async function startTextAdventure(event) {
  event.preventDefault();
  adventureStartButton.disabled = true;
  showLoading('Opening your story...');
  gameMessage.textContent = '';

  try {
    state.adventure = await api('/api/games/text-adventure/start', {
      method: 'POST',
      body: {
        theme: adventureTheme.value,
        adventurerName: adventureName.value,
        characterType: adventureCharacter.value,
      },
    });
    loadingView.hidden = true;
    adventureSetupView.hidden = true;
    adventurePlayView.hidden = false;
    potionLabView.hidden = true;
    constellationView.hidden = true;
    racerView.hidden = true;
    gameError.hidden = true;
    renderTextAdventure();
  } catch (error) {
    showGameError(error.message);
  } finally {
    adventureStartButton.disabled = false;
  }
}

async function chooseAdventureAction(choiceId) {
  if (!state.adventure || state.adventure.ended) {
    return;
  }

  setAdventureChoicesDisabled(true);
  adventureResult.textContent = 'Turning the page...';

  try {
    state.adventure = await api('/api/games/text-adventure/choose', {
      method: 'POST',
      body: {
        gameId: state.adventure.gameId,
        choiceId,
      },
    });
    renderTextAdventure();
  } catch (error) {
    adventureResult.textContent = error.message;
    setAdventureChoicesDisabled(false);
  }
}

function renderTextAdventure() {
  const adventure = state.adventure;
  adventureThemeLabel.textContent = adventure.theme;
  adventureTitle.textContent = `${adventure.adventurerName} the ${adventure.characterType}`;
  adventureCounter.textContent = adventure.ended ? 'The end' : `${adventure.turnsRemaining} turns`;
  adventureStory.textContent = adventure.story;
  adventureChoices.replaceChildren(
    ...adventure.choices.map((choice) => {
      const button = document.createElement('button');
      button.className = 'choice-card';
      button.type = 'button';
      button.dataset.choiceId = choice.id;
      button.textContent = choice.text;
      return button;
    }),
  );
  adventureResult.textContent = adventure.ended ? 'The adventure is complete.' : 'Choose what happens next.';
}

function setAdventureChoicesDisabled(disabled) {
  Array.from(adventureChoices.querySelectorAll('button')).forEach((button) => {
    button.disabled = disabled;
  });
}

async function showPotionLab() {
  stopQuestionTimer();
  state.potion = {
    ingredients: [],
    selectedIds: new Set(),
    result: null,
    reaction: null,
    scene: state.potion?.scene ?? null,
  };
  if (state.potion.scene) {
    state.potion.scene.reaction = null;
    state.potion.scene.reactionUntil = 0;
  }
  homePanel.hidden = true;
  gamePanel.hidden = false;
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = false;
  constellationView.hidden = true;
  racerView.hidden = true;
  gameError.hidden = true;
  potionResult.textContent = 'Loading the ingredient shelf...';
  potionCompanionStatus.textContent = 'The lab frog is waiting patiently.';
  potionMixButton.disabled = true;
  potionTestButton.disabled = true;

  try {
    const { ingredients } = await api('/api/games/potion-lab/ingredients');
    state.potion.ingredients = ingredients;
    renderPotionLab();
    initPotionScene();
    updatePotionScene();
  } catch (error) {
    showGameError(error.message);
  }
}

function renderPotionLab() {
  const selectedCount = state.potion.selectedIds.size;
  potionCounter.textContent = `${selectedCount} / ${MAX_POTION_INGREDIENTS}`;
  potionMixButton.disabled = selectedCount < 2;
  potionTestButton.disabled = !state.potion.result;
  ingredientGrid.replaceChildren(
    ...state.potion.ingredients.map((ingredient) => {
      const button = document.createElement('button');
      button.className = 'ingredient-button';
      button.type = 'button';
      button.dataset.ingredientId = ingredient.id;
      button.classList.toggle('is-selected', state.potion.selectedIds.has(ingredient.id));
      button.innerHTML = '<span class="ingredient-swatch"></span><span class="ingredient-name"></span><span class="ingredient-description"></span>';
      button.querySelector('.ingredient-swatch').style.background = ingredient.color;
      button.querySelector('.ingredient-name').textContent = ingredient.name;
      button.querySelector('.ingredient-description').textContent = ingredient.description;
      return button;
    }),
  );

  if (state.potion.result) {
    potionResult.textContent = `${state.potion.result.name}: ${state.potion.result.description} Effect: ${state.potion.result.effect}`;
    if (!state.potion.reaction) {
      potionCompanionStatus.textContent = 'The lab frog is ready for a tiny test.';
    }
    return;
  }

  potionResult.textContent = selectedCount < 2
    ? 'Pick at least two ingredients from the shelf.'
    : 'Ready to mix.';
  potionCompanionStatus.textContent = 'The lab frog is watching the cauldron.';
}

function togglePotionIngredient(ingredientId) {
  if (!state.potion) {
    return;
  }

  state.potion.result = null;
  state.potion.reaction = null;
  if (state.potion.selectedIds.has(ingredientId)) {
    state.potion.selectedIds.delete(ingredientId);
  } else if (state.potion.selectedIds.size < MAX_POTION_INGREDIENTS) {
    state.potion.selectedIds.add(ingredientId);
  }

  renderPotionLab();
  updatePotionScene();
}

function randomizePotionIngredients() {
  if (!state.potion?.ingredients.length) {
    return;
  }

  const shuffled = [...state.potion.ingredients].sort(() => Math.random() - 0.5);
  const count = Math.random() > 0.35 ? MAX_POTION_INGREDIENTS : 2;
  state.potion.selectedIds = new Set(shuffled.slice(0, count).map((ingredient) => ingredient.id));
  state.potion.result = null;
  state.potion.reaction = null;
  renderPotionLab();
  updatePotionScene();
}

async function mixPotion() {
  if (!state.potion || state.potion.selectedIds.size < 2) {
    return;
  }

  potionMixButton.disabled = true;
  potionTestButton.disabled = true;
  potionResult.textContent = 'Mixing...';
  potionCompanionStatus.textContent = 'The lab frog is peeking over the rim.';

  try {
    const { potion } = await api('/api/games/potion-lab/mix', {
      method: 'POST',
      body: { ingredients: [...state.potion.selectedIds] },
    });
    state.potion.result = potion;
    state.potion.reaction = null;
    renderPotionLab();
    updatePotionScene(potion.color);
  } catch (error) {
    potionResult.textContent = error.message;
    potionMixButton.disabled = false;
    potionTestButton.disabled = true;
  }
}

function testPotion() {
  if (!state.potion?.result) {
    return;
  }

  const reaction = createPotionReaction(state.potion.result);
  state.potion.reaction = reaction;
  potionCompanionStatus.textContent = reaction.copy;
  potionTestButton.disabled = true;

  const sceneState = state.potion.scene;
  if (sceneState) {
    sceneState.reaction = reaction;
    sceneState.reactionStartedAt = performance.now();
    sceneState.reactionUntil = sceneState.reactionStartedAt + 4600;
  }

  window.setTimeout(() => {
    if (state.potion?.reaction === reaction) {
      state.potion.reaction = null;
      potionCompanionStatus.textContent = 'The lab frog is ready for another tiny test.';
      potionTestButton.disabled = !state.potion.result;
    }
  }, 4700);
}

function initPotionScene() {
  if (state.potion.scene) {
    resizePotionRenderer();
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17202c');

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 2.8, 6.2);
  camera.lookAt(0, 0.7, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: potionCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const lab = new THREE.Group();
  scene.add(lab);

  const ambient = new THREE.HemisphereLight('#fff2cc', '#203045', 2);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.28, 48),
    new THREE.MeshStandardMaterial({ color: '#7b5134', roughness: 0.65 }),
  );
  table.position.y = -0.58;
  lab.add(table);

  const cauldron = new THREE.Mesh(
    new THREE.SphereGeometry(1.36, 48, 24, 0, Math.PI * 2, 0.35, Math.PI * 0.82),
    new THREE.MeshStandardMaterial({ color: '#2b2d35', roughness: 0.42, metalness: 0.15 }),
  );
  cauldron.scale.y = 0.82;
  cauldron.position.y = 0.12;
  lab.add(cauldron);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.12, 18, 72),
    new THREE.MeshStandardMaterial({ color: '#1d2028', roughness: 0.35 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.9;
  lab.add(rim);

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 0.1, 64),
    new THREE.MeshStandardMaterial({ color: '#7a4dd8', emissive: '#32125f', emissiveIntensity: 0.45, roughness: 0.2 }),
  );
  liquid.position.y = 0.9;
  lab.add(liquid);

  const bubbles = Array.from({ length: 18 }, (_, index) => {
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.045 + (index % 3) * 0.018, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#fff6c7', emissive: '#f4c542', emissiveIntensity: 0.35 }),
    );
    bubble.userData.angle = index * 1.9;
    bubble.userData.radius = 0.25 + (index % 5) * 0.14;
    bubble.userData.speed = 0.55 + (index % 4) * 0.18;
    lab.add(bubble);
    return bubble;
  });

  const companion = createFrogCompanion();
  companion.position.set(2.05, -0.16, 0.52);
  companion.userData.baseY = companion.position.y;
  companion.userData.baseScale = 1;
  lab.add(companion);

  state.potion.scene = {
    scene,
    camera,
    renderer,
    lab,
    liquid,
    bubbles,
    companion,
    ingredientGroup: new THREE.Group(),
    reaction: null,
    reactionStartedAt: 0,
    reactionUntil: 0,
    startedAt: performance.now(),
  };
  lab.add(state.potion.scene.ingredientGroup);
  window.addEventListener('resize', resizePotionRenderer);
  resizePotionRenderer();
  animatePotionScene();
}

function resizePotionRenderer() {
  const sceneState = state.potion?.scene;
  if (!sceneState) {
    return;
  }

  const bounds = potionCanvas.parentElement.getBoundingClientRect();
  const width = Math.max(320, Math.floor(bounds.width));
  const height = Math.max(320, Math.floor(bounds.height));
  sceneState.camera.aspect = width / height;
  const halfFov = Math.tan((sceneState.camera.fov * Math.PI) / 360);
  sceneState.camera.position.z = Math.max(8.2, 4.2 / (halfFov * sceneState.camera.aspect), 3 / halfFov);
  sceneState.camera.lookAt(0, 0, 0);
  sceneState.camera.updateProjectionMatrix();
  sceneState.renderer.setSize(width, height, false);
}

function animatePotionScene() {
  const sceneState = state.potion?.scene;
  if (!sceneState) {
    return;
  }

  const elapsed = (performance.now() - sceneState.startedAt) / 1000;
  sceneState.lab.rotation.y = Math.sin(elapsed * 0.26) * 0.08;
  sceneState.liquid.rotation.y = elapsed * 0.9;
  sceneState.bubbles.forEach((bubble, index) => {
    const lift = (elapsed * bubble.userData.speed + index * 0.13) % 1;
    const angle = bubble.userData.angle + elapsed * 0.8;
    bubble.position.set(
      Math.cos(angle) * bubble.userData.radius,
      0.94 + lift * 0.92,
      Math.sin(angle) * bubble.userData.radius,
    );
    bubble.scale.setScalar(0.75 + lift * 0.9);
  });
  sceneState.ingredientGroup.children.forEach((mesh, index) => {
    mesh.rotation.x += 0.01 + index * 0.002;
    mesh.rotation.y += 0.016;
    mesh.position.y = mesh.userData.baseY + Math.sin(elapsed * 1.6 + index) * 0.08;
  });
  animatePotionCompanion(sceneState, elapsed);
  sceneState.renderer.render(sceneState.scene, sceneState.camera);
  window.requestAnimationFrame(animatePotionScene);
}

function createFrogCompanion() {
  const frog = new THREE.Group();
  const frogGreen = new THREE.MeshStandardMaterial({ color: '#64b65f', roughness: 0.45 });
  const bellyGreen = new THREE.MeshStandardMaterial({ color: '#b7e58b', roughness: 0.5 });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: '#fffdf4', roughness: 0.4 });
  const eyeBlack = new THREE.MeshStandardMaterial({ color: '#17202c', roughness: 0.35 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 18), frogGreen);
  body.scale.set(1.12, 0.82, 0.92);
  frog.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 14), bellyGreen);
  belly.scale.set(1, 0.62, 0.32);
  belly.position.set(0, -0.03, 0.26);
  frog.add(belly);

  [-0.14, 0.14].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), eyeWhite);
    eye.position.set(x, 0.28, 0.22);
    frog.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), eyeBlack);
    pupil.position.set(x, 0.28, 0.29);
    frog.add(pupil);
  });

  [-0.22, 0.22].forEach((x) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), frogGreen);
    foot.scale.set(1.45, 0.42, 0.72);
    foot.position.set(x, -0.27, 0.18);
    frog.add(foot);
  });

  return frog;
}

function animatePotionCompanion(sceneState, elapsed) {
  const frog = sceneState.companion;
  const now = performance.now();
  const active = sceneState.reaction && now < sceneState.reactionUntil;
  const reactionElapsed = active ? (now - sceneState.reactionStartedAt) / 1000 : 0;
  frog.rotation.set(0, Math.sin(elapsed * 0.8) * 0.16, Math.sin(elapsed * 1.4) * 0.05);
  frog.position.y = frog.userData.baseY + Math.sin(elapsed * 1.8) * 0.025;
  frog.scale.setScalar(1);

  if (!active) {
    sceneState.reaction = null;
    return;
  }

  if (sceneState.reaction.type === 'hop') {
    frog.position.y = frog.userData.baseY + Math.abs(Math.sin(reactionElapsed * 8)) * 0.48;
    frog.rotation.z = Math.sin(reactionElapsed * 10) * 0.16;
  } else if (sceneState.reaction.type === 'spin') {
    frog.rotation.y = reactionElapsed * 7;
    frog.scale.setScalar(1 + Math.sin(reactionElapsed * 12) * 0.08);
  } else if (sceneState.reaction.type === 'puff') {
    frog.scale.set(1.18 + Math.sin(reactionElapsed * 10) * 0.14, 0.82, 1.18 + Math.cos(reactionElapsed * 8) * 0.08);
    frog.position.y = frog.userData.baseY + 0.06;
  } else if (sceneState.reaction.type === 'snooze') {
    frog.rotation.z = -0.42 + Math.sin(reactionElapsed * 3) * 0.04;
    frog.position.y = frog.userData.baseY - 0.08;
  } else {
    frog.scale.setScalar(0.82 + Math.abs(Math.sin(reactionElapsed * 6)) * 0.42);
    frog.position.y = frog.userData.baseY + Math.sin(reactionElapsed * 5) * 0.18;
  }
}

function updatePotionScene(forcedColor) {
  const sceneState = state.potion?.scene;
  if (!sceneState) {
    return;
  }

  const selected = state.potion.ingredients.filter((ingredient) => state.potion.selectedIds.has(ingredient.id));
  const potionColor = forcedColor ?? blendColors(selected.map((ingredient) => ingredient.color)) ?? '#7a4dd8';
  sceneState.liquid.material.color.set(potionColor);
  sceneState.liquid.material.emissive.set(potionColor);
  sceneState.ingredientGroup.clear();

  selected.forEach((ingredient, index) => {
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.2, 1),
      new THREE.MeshStandardMaterial({ color: ingredient.color, emissive: ingredient.color, emissiveIntensity: 0.2, roughness: 0.25 }),
    );
    const angle = (Math.PI * 2 * index) / Math.max(selected.length, 1) + 0.4;
    mesh.position.set(Math.cos(angle) * 1.85, 1.35, Math.sin(angle) * 1.85);
    mesh.userData.baseY = mesh.position.y;
    sceneState.ingredientGroup.add(mesh);
  });
}

function blendColors(colors) {
  if (!colors.length) {
    return null;
  }

  const totals = colors.reduce((channels, color) => {
    const rgb = color.replace('#', '').match(/.{1,2}/g).map((channel) => Number.parseInt(channel, 16));
    return [channels[0] + rgb[0], channels[1] + rgb[1], channels[2] + rgb[2]];
  }, [0, 0, 0]);

  return `#${totals.map((channel) => Math.round(channel / colors.length).toString(16).padStart(2, '0')).join('')}`;
}

function createPotionReaction(potion) {
  const seed = potion.ingredients.map((ingredient) => ingredient.id).join('|') + potion.name;
  const hash = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  const reactions = [
    { type: 'hop', copy: 'The lab frog bounces in three proud hops.' },
    { type: 'spin', copy: 'The lab frog twirls like it heard tiny dance music.' },
    { type: 'puff', copy: 'The lab frog puffs up like a very pleased balloon.' },
    { type: 'snooze', copy: 'The lab frog takes a cozy two-second pretend nap.' },
    { type: 'spark', copy: 'The lab frog sparkles, shrinks, and pops back to normal.' },
  ];

  return reactions[hash % reactions.length];
}

async function showMotionRacer() {
  stopQuestionTimer();
  state.racer = {
    themes: [],
    theme: null,
    scene: state.racer?.scene ?? null,
    selectedThemeId: state.racer?.selectedThemeId ?? null,
    running: false,
    finished: false,
    distance: 0,
    kartX: 0,
    tiltX: 0,
    keyX: 0,
    touchX: 0,
    obstacles: [],
    penaltyUntil: 0,
    lastFrameAt: performance.now(),
    animationId: state.racer?.animationId ?? null,
    tiltEnabled: state.racer?.tiltEnabled ?? false,
  };
  homePanel.hidden = true;
  gamePanel.hidden = false;
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = true;
  racerView.hidden = false;
  gameError.hidden = true;
  racerStatus.textContent = 'Loading race tracks...';
  racerInstructions.textContent = 'Pick a track, then race to the finish. On iPad, tap Enable tilt to steer by leaning.';
  racerTiltButton.disabled = state.racer.tiltEnabled;

  try {
    const { themes } = await api('/api/games/motion-racer/themes');
    state.racer.themes = themes;
    state.racer.theme = themes.find((theme) => theme.id === state.racer.selectedThemeId) ?? themes[0];
    state.racer.selectedThemeId = state.racer.theme.id;
    renderMotionRacerThemes();
    initMotionRacerScene();
    resetMotionRace();
  } catch (error) {
    showGameError(error.message);
  }
}

function renderMotionRacerThemes() {
  racerThemeGrid.replaceChildren(
    ...state.racer.themes.map((theme) => {
      const button = document.createElement('button');
      button.className = 'topic-button';
      button.type = 'button';
      button.dataset.racerTheme = theme.id;
      button.classList.toggle('is-selected', theme.id === state.racer.selectedThemeId);
      button.textContent = theme.name;
      return button;
    }),
  );
}

function selectRacerTheme(themeId) {
  if (!state.racer) {
    return;
  }

  state.racer.theme = state.racer.themes.find((theme) => theme.id === themeId) ?? state.racer.themes[0];
  state.racer.selectedThemeId = state.racer.theme.id;
  renderMotionRacerThemes();
  applyRacerTheme();
  resetMotionRace();
}

function resetMotionRace() {
  if (!state.racer?.theme) {
    return;
  }

  state.racer.running = true;
  state.racer.finished = false;
  state.racer.distance = 0;
  state.racer.kartX = 0;
  state.racer.keyX = 0;
  state.racer.touchX = 0;
  state.racer.penaltyUntil = 0;
  state.racer.lastFrameAt = performance.now();
  state.racer.obstacles = createRacerObstacles(state.racer.theme.id);
  racerCounter.textContent = '0%';
  racerStatus.textContent = `${state.racer.theme.name}: lean, tap, or use arrow keys to steer.`;
  racerResetButton.textContent = 'Race again';
  applyRacerTheme();
  updateMotionRacerScene();
  if (!state.racer.animationId) {
    state.racer.animationId = window.requestAnimationFrame(animateMotionRacer);
  }
}

async function enableRacerTilt() {
  if (!state.racer) {
    return;
  }

  try {
    if (globalThis.DeviceOrientationEvent?.requestPermission) {
      const permission = await globalThis.DeviceOrientationEvent.requestPermission();
      if (permission !== 'granted') {
        racerInstructions.textContent = 'Tilt permission was not granted. Touch buttons and arrow keys still work.';
        return;
      }
    }

    window.addEventListener('deviceorientation', handleRacerTilt);
    state.racer.tiltEnabled = true;
    racerTiltButton.disabled = true;
    racerInstructions.textContent = 'Tilt steering is on. Hold the iPad like a steering wheel and lean gently.';
  } catch (error) {
    racerInstructions.textContent = 'Tilt steering is not available here. Touch buttons and arrow keys still work.';
  }
}

function handleRacerTilt(event) {
  if (!state.racer?.tiltEnabled) {
    return;
  }

  const rawTilt = Number.isFinite(event.gamma) ? event.gamma : 0;
  state.racer.tiltX = clamp(rawTilt / 24, -1, 1);
}

function setRacerTouchSteer(value) {
  if (state.racer) {
    state.racer.touchX = value;
  }
}

function handleRacerKeyDown(event) {
  if (!state.racer || racerView.hidden) {
    return;
  }

  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
    state.racer.keyX = -1;
    event.preventDefault();
  } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
    state.racer.keyX = 1;
    event.preventDefault();
  }
}

function handleRacerKeyUp(event) {
  if (!state.racer) {
    return;
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key.toLowerCase() === 'a' || event.key.toLowerCase() === 'd') {
    state.racer.keyX = 0;
  }
}

function initMotionRacerScene() {
  if (state.racer.scene) {
    resizeMotionRacerRenderer();
    applyRacerTheme();
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 360);
  camera.position.set(0, 4.3, 7.4);
  camera.lookAt(0, 0.35, -5.5);

  const renderer = new THREE.WebGLRenderer({ canvas: racerCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ambient = new THREE.HemisphereLight('#fff7d6', '#26354f', 1.7);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(3, 7, 4);
  scene.add(sun);

  const roadMaterial = new THREE.MeshStandardMaterial({ color: '#4f7f58', roughness: 0.82 });
  const railMaterial = new THREE.MeshStandardMaterial({ color: '#f4c542', roughness: 0.45 });
  const kartMaterial = new THREE.MeshStandardMaterial({ color: '#e4567a', roughness: 0.4 });
  const markerMaterial = new THREE.MeshStandardMaterial({ color: '#fffdf9', roughness: 0.65 });
  const obstacleMaterial = new THREE.MeshStandardMaterial({ color: '#c95d45', roughness: 0.55 });

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(RACE_WIDTH + 0.9, 0.12, RACE_TRACK_LENGTH + 60),
    roadMaterial,
  );
  road.position.set(0, -0.08, -RACE_TRACK_LENGTH / 2 + 2);
  scene.add(road);

  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, RACE_TRACK_LENGTH + 60), railMaterial);
    rail.position.set(side * (RACE_WIDTH / 2 + 0.58), 0.08, -RACE_TRACK_LENGTH / 2 + 2);
    scene.add(rail);
  });

  const laneMarkers = new THREE.Group();
  for (let index = 0; index < 36; index += 1) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 2.4), markerMaterial);
    marker.position.set(0, 0.02, 2 - index * 8);
    laneMarkers.add(marker);
  }
  scene.add(laneMarkers);

  const kart = createRacerKart(kartMaterial);
  kart.position.set(0, 0.35, 2);
  scene.add(kart);

  const obstacleGroup = new THREE.Group();
  const obstacleMeshes = Array.from({ length: 22 }, () => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.86, 18), obstacleMaterial);
    cone.visible = false;
    obstacleGroup.add(cone);
    return cone;
  });
  scene.add(obstacleGroup);

  const finishGate = new THREE.Group();
  const gateMaterial = new THREE.MeshStandardMaterial({ color: '#fffdf9', roughness: 0.4 });
  [-1, 1].forEach((side) => {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), gateMaterial);
    pole.position.set(side * 2.4, 1.05, -RACE_TRACK_LENGTH + 2);
    finishGate.add(pole);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.16), gateMaterial);
  banner.position.set(0, 2.22, -RACE_TRACK_LENGTH + 2);
  finishGate.add(banner);
  scene.add(finishGate);

  state.racer.scene = {
    scene,
    camera,
    renderer,
    roadMaterial,
    railMaterial,
    kartMaterial,
    obstacleMaterial,
    laneMarkers,
    kart,
    obstacleGroup,
    obstacleMeshes,
    finishGate,
  };
  window.addEventListener('resize', resizeMotionRacerRenderer);
  resizeMotionRacerRenderer();
  applyRacerTheme();
}

function createRacerKart(material) {
  const kart = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.34, 1.1), material);
  body.position.y = 0.08;
  kart.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.28, 0.48),
    new THREE.MeshStandardMaterial({ color: '#fff6c7', roughness: 0.35 }),
  );
  cabin.position.set(0, 0.38, -0.08);
  kart.add(cabin);

  [-0.42, 0.42].forEach((x) => {
    [-0.36, 0.36].forEach((z) => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: '#17202c', roughness: 0.5 }),
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, -0.12, z);
      kart.add(wheel);
    });
  });

  return kart;
}

function resizeMotionRacerRenderer() {
  const sceneState = state.racer?.scene;
  if (!sceneState) {
    return;
  }

  const bounds = racerCanvas.parentElement.getBoundingClientRect();
  const width = Math.max(320, Math.floor(bounds.width));
  const height = Math.max(360, Math.floor(bounds.height));
  sceneState.camera.aspect = width / height;
  sceneState.camera.updateProjectionMatrix();
  sceneState.renderer.setSize(width, height, false);
}

function applyRacerTheme() {
  const sceneState = state.racer?.scene;
  const theme = state.racer?.theme;
  if (!sceneState || !theme) {
    return;
  }

  sceneState.scene.background = new THREE.Color(theme.sky);
  sceneState.scene.fog = new THREE.Fog(theme.sky, 40, 175);
  sceneState.roadMaterial.color.set(theme.road);
  sceneState.railMaterial.color.set(theme.rail);
  sceneState.kartMaterial.color.set(theme.kart);
  sceneState.obstacleMaterial.color.set(theme.rail);
}

function animateMotionRacer(frameAt) {
  const racer = state.racer;
  if (!racer?.scene) {
    return;
  }

  const delta = Math.min(0.05, Math.max(0.001, (frameAt - racer.lastFrameAt) / 1000));
  racer.lastFrameAt = frameAt;

  if (racer.running) {
    const steer = Math.abs(racer.touchX) > 0 ? racer.touchX : Math.abs(racer.keyX) > 0 ? racer.keyX : racer.tiltX;
    racer.kartX = clamp(racer.kartX + steer * delta * 4.4, -RACE_WIDTH / 2, RACE_WIDTH / 2);
    const speed = performance.now() < racer.penaltyUntil ? RACE_SPEED * 0.48 : RACE_SPEED;
    racer.distance = Math.min(RACE_TRACK_LENGTH, racer.distance + speed * delta);
    checkRacerCollisions();
    if (racer.distance >= RACE_TRACK_LENGTH) {
      racer.running = false;
      racer.finished = true;
      racerStatus.textContent = 'Finish! Great driving.';
    }
  }

  updateMotionRacerScene();
  racer.animationId = window.requestAnimationFrame(animateMotionRacer);
}

function updateMotionRacerScene() {
  const racer = state.racer;
  const sceneState = racer?.scene;
  if (!racer || !sceneState) {
    return;
  }

  const percent = Math.min(100, Math.round((racer.distance / RACE_TRACK_LENGTH) * 100));
  racerCounter.textContent = `${percent}%`;
  sceneState.kart.position.x = racer.kartX;
  sceneState.kart.rotation.z = -racer.kartX * 0.08;
  sceneState.kart.rotation.y = -getRacerSteer() * 0.22;
  sceneState.laneMarkers.children.forEach((marker, index) => {
    const markerDistance = index * 8;
    marker.position.z = 2 - ((markerDistance - (racer.distance % 8) + RACE_TRACK_LENGTH) % RACE_TRACK_LENGTH);
  });
  sceneState.finishGate.position.z = racer.distance;

  sceneState.obstacleMeshes.forEach((mesh) => {
    mesh.visible = false;
  });
  racer.obstacles.forEach((obstacle, index) => {
    const relativeZ = 2 - (obstacle.distance - racer.distance);
    if (relativeZ > 8 || relativeZ < -80) {
      return;
    }

    const cone = sceneState.obstacleMeshes[index];
    cone.position.set(obstacle.x, 0.36, relativeZ);
    cone.rotation.y = obstacle.spin;
    cone.visible = true;
  });

  sceneState.renderer.render(sceneState.scene, sceneState.camera);
}

function checkRacerCollisions() {
  const racer = state.racer;
  const now = performance.now();
  if (!racer || now < racer.penaltyUntil) {
    return;
  }

  const hit = racer.obstacles.find((obstacle) => !obstacle.hit
    && Math.abs(obstacle.distance - racer.distance) < 0.92
    && Math.abs(obstacle.x - racer.kartX) < 0.62);

  if (hit) {
    hit.hit = true;
    racer.penaltyUntil = now + 1200;
    racerStatus.textContent = `Bumped a ${racer.theme.obstacle.toLowerCase()} marker. Keep going!`;
  } else if (racer.running && Math.round(racer.distance) % 40 < 2) {
    racerStatus.textContent = `${racer.theme.name}: ${Math.round((RACE_TRACK_LENGTH - racer.distance) / RACE_SPEED)} seconds to the finish.`;
  }
}

function stopMotionRacer() {
  if (state.racer) {
    state.racer.running = false;
    state.racer.touchX = 0;
    state.racer.keyX = 0;
  }
}

function getRacerSteer() {
  const racer = state.racer;
  if (!racer) {
    return 0;
  }

  return Math.abs(racer.touchX) > 0 ? racer.touchX : Math.abs(racer.keyX) > 0 ? racer.keyX : racer.tiltX;
}

function createRacerObstacles(themeId) {
  const seed = [...themeId].reduce((total, character) => total + character.charCodeAt(0), 0);
  let value = seed || 7;
  const random = () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };

  return Array.from({ length: 22 }, (_, index) => {
    const lane = Math.floor(random() * 5) - 2;
    return {
      distance: 18 + index * 9.4 + random() * 3,
      x: lane * 1.05,
      spin: random() * Math.PI,
      hit: false,
    };
  });
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

async function showConstellationStories() {
  stopQuestionTimer();
  state.constellation = {
    themes: [],
    theme: null,
    stars: createConstellationStars(),
    selectedIds: [],
    result: null,
    scene: state.constellation?.scene ?? null,
  };
  homePanel.hidden = true;
  gamePanel.hidden = false;
  loadingView.hidden = true;
  topicsView.hidden = true;
  questionsView.hidden = true;
  mysterySetupView.hidden = true;
  mysteryPlayView.hidden = true;
  adventureSetupView.hidden = true;
  adventurePlayView.hidden = true;
  potionLabView.hidden = true;
  constellationView.hidden = false;
  racerView.hidden = true;
  gameError.hidden = true;
  constellationTitle.textContent = 'Waiting for stars';
  constellationStory.textContent = 'Loading the night sky...';
  constellationMessage.textContent = '';
  constellationStoryButton.disabled = true;

  try {
    const { themes } = await api('/api/games/constellation-stories/themes');
    state.constellation.themes = themes;
    state.constellation.theme = themes[0] ?? 'Brave helpers';
    renderConstellationStories();
    initConstellationScene();
    updateConstellationScene();
  } catch (error) {
    showGameError(error.message);
  }
}

function renderConstellationStories() {
  const selectedCount = state.constellation.selectedIds.length;
  constellationCounter.textContent = `${selectedCount} / ${MAX_CONSTELLATION_STARS}`;
  constellationStoryButton.disabled = selectedCount < MIN_CONSTELLATION_STARS;
  constellationThemeGrid.replaceChildren(
    ...state.constellation.themes.map((theme) => {
      const button = document.createElement('button');
      button.className = 'topic-button';
      button.type = 'button';
      button.dataset.constellationTheme = theme;
      button.textContent = theme;
      button.classList.toggle('is-selected', state.constellation.theme === theme);
      return button;
    }),
  );

  if (state.constellation.result) {
    constellationTitle.textContent = state.constellation.result.title;
    constellationStory.textContent = state.constellation.result.story;
    constellationMessage.textContent = state.constellation.result.message;
    return;
  }

  constellationTitle.textContent = selectedCount >= MIN_CONSTELLATION_STARS ? 'Ready for a story' : 'Waiting for stars';
  constellationStory.textContent = selectedCount
    ? 'Keep drawing, or tell the story when your shape is ready.'
    : 'Pick a theme and draw a shape in the sky.';
  constellationMessage.textContent = '';
}

function selectConstellationTheme(theme) {
  if (!state.constellation) {
    return;
  }

  state.constellation.theme = theme;
  state.constellation.result = null;
  renderConstellationStories();
}

function clearConstellationStars() {
  if (!state.constellation) {
    return;
  }

  state.constellation.selectedIds = [];
  state.constellation.result = null;
  renderConstellationStories();
  updateConstellationScene();
}

async function tellConstellationStory() {
  if (!state.constellation || state.constellation.selectedIds.length < MIN_CONSTELLATION_STARS) {
    return;
  }

  constellationStoryButton.disabled = true;
  constellationStory.textContent = 'Reading the stars...';
  constellationMessage.textContent = '';

  const selectedStars = state.constellation.selectedIds.map((starId) => {
    const star = state.constellation.stars.find((candidate) => candidate.id === starId);
    return { id: star.id, x: star.x, y: star.y };
  });

  try {
    const { story } = await api('/api/games/constellation-stories/story', {
      method: 'POST',
      body: {
        theme: state.constellation.theme,
        stars: selectedStars,
      },
    });
    state.constellation.result = story;
    renderConstellationStories();
  } catch (error) {
    constellationStory.textContent = error.message;
    constellationStoryButton.disabled = false;
  }
}

function handleConstellationPointer(event) {
  const sceneState = state.constellation?.scene;
  if (!sceneState) {
    return;
  }

  const bounds = constellationCanvas.getBoundingClientRect();
  const hit = nearestConstellationStar(event.clientX - bounds.left, event.clientY - bounds.top, bounds, sceneState.camera);
  const starId = hit?.star.id;
  if (!starId) {
    return;
  }

  toggleConstellationStar(starId);
}

function nearestConstellationStar(pointerX, pointerY, bounds, camera) {
  return state.constellation.stars
    .map((star) => {
      const projected = new THREE.Vector3(star.x, star.y, star.z).project(camera);
      const screenX = ((projected.x + 1) / 2) * bounds.width;
      const screenY = ((1 - projected.y) / 2) * bounds.height;
      return {
        star,
        distance: Math.hypot(pointerX - screenX, pointerY - screenY),
      };
    })
    .sort((left, right) => left.distance - right.distance)[0];
}

function toggleConstellationStar(starId) {
  const selectedIds = state.constellation.selectedIds;
  state.constellation.result = null;
  if (selectedIds.includes(starId)) {
    state.constellation.selectedIds = selectedIds.filter((id) => id !== starId);
  } else if (selectedIds.length < MAX_CONSTELLATION_STARS) {
    selectedIds.push(starId);
  }

  renderConstellationStories();
  updateConstellationScene();
}

function initConstellationScene() {
  if (state.constellation.scene) {
    resizeConstellationRenderer();
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07111f');
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 8.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: constellationCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ambient = new THREE.AmbientLight('#d9e8ff', 1.3);
  scene.add(ambient);
  const glow = new THREE.PointLight('#b9dcff', 28, 18);
  glow.position.set(0, 0, 3);
  scene.add(glow);

  const starGroup = new THREE.Group();
  const backgroundGroup = new THREE.Group();
  scene.add(backgroundGroup);
  scene.add(starGroup);

  createBackgroundStars().forEach((star) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(star.size, 10, 8),
      new THREE.MeshBasicMaterial({ color: star.color }),
    );
    mesh.position.set(star.x, star.y, star.z);
    backgroundGroup.add(mesh);
  });

  state.constellation.stars.forEach((star) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.115 + star.brightness * 0.035, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#fff7bf', emissive: '#f6d77a', emissiveIntensity: 0.8 + star.brightness * 0.5 }),
    );
    mesh.position.set(star.x, star.y, star.z);
    mesh.userData.starId = star.id;
    mesh.userData.baseScale = 1;
    starGroup.add(mesh);
  });

  const line = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#9edcff', transparent: true, opacity: 0.9 }),
  );
  scene.add(line);

  state.constellation.scene = {
    scene,
    camera,
    renderer,
    starGroup,
    backgroundGroup,
    line,
    raycaster: new THREE.Raycaster(),
    pointer: new THREE.Vector2(),
    startedAt: performance.now(),
  };
  window.addEventListener('resize', resizeConstellationRenderer);
  resizeConstellationRenderer();
  animateConstellationScene();
}

function resizeConstellationRenderer() {
  const sceneState = state.constellation?.scene;
  if (!sceneState) {
    return;
  }

  const bounds = constellationCanvas.parentElement.getBoundingClientRect();
  const width = Math.max(320, Math.floor(bounds.width));
  const height = Math.max(320, Math.floor(bounds.height));
  sceneState.camera.aspect = width / height;
  sceneState.camera.updateProjectionMatrix();
  sceneState.renderer.setSize(width, height, false);
}

function animateConstellationScene() {
  const sceneState = state.constellation?.scene;
  if (!sceneState) {
    return;
  }

  const elapsed = (performance.now() - sceneState.startedAt) / 1000;
  sceneState.backgroundGroup.rotation.z = elapsed * 0.006;
  sceneState.starGroup.children.forEach((mesh, index) => {
    const selected = state.constellation.selectedIds.includes(mesh.userData.starId);
    const pulse = selected ? 1.3 + Math.sin(elapsed * 3 + index) * 0.18 : 1 + Math.sin(elapsed * 1.6 + index) * 0.08;
    mesh.scale.setScalar(pulse);
  });
  sceneState.renderer.render(sceneState.scene, sceneState.camera);
  window.requestAnimationFrame(animateConstellationScene);
}

function updateConstellationScene() {
  const sceneState = state.constellation?.scene;
  if (!sceneState) {
    return;
  }

  const selected = new Set(state.constellation.selectedIds);
  sceneState.starGroup.children.forEach((mesh) => {
    const isSelected = selected.has(mesh.userData.starId);
    mesh.material.color.set(isSelected ? '#8ee7ff' : '#fff7bf');
    mesh.material.emissive.set(isSelected ? '#48c6ff' : '#f6d77a');
    mesh.material.emissiveIntensity = isSelected ? 1.5 : 0.85;
  });

  const points = state.constellation.selectedIds
    .map((starId) => state.constellation.stars.find((star) => star.id === starId))
    .filter(Boolean)
    .map((star) => new THREE.Vector3(star.x, star.y, star.z));
  sceneState.line.geometry.dispose();
  sceneState.line.geometry = new THREE.BufferGeometry().setFromPoints(points);
}

function createConstellationStars() {
  return [
    { id: 'Lyra', x: -3.2, y: 1.75, z: 0, brightness: 0.9 },
    { id: 'Pip', x: -2.25, y: 2.25, z: 0.12, brightness: 0.7 },
    { id: 'Mira', x: -1.15, y: 1.55, z: -0.08, brightness: 0.95 },
    { id: 'Talo', x: 0.2, y: 2.05, z: 0.05, brightness: 0.65 },
    { id: 'Nomi', x: 1.45, y: 1.55, z: -0.04, brightness: 0.82 },
    { id: 'Vega', x: 2.9, y: 1.9, z: 0.1, brightness: 1 },
    { id: 'Bram', x: -3.45, y: 0.45, z: -0.02, brightness: 0.55 },
    { id: 'Ora', x: -2.05, y: 0.65, z: 0.08, brightness: 0.78 },
    { id: 'Jun', x: -0.75, y: 0.3, z: 0, brightness: 0.68 },
    { id: 'Kite', x: 0.75, y: 0.75, z: -0.1, brightness: 0.86 },
    { id: 'Luma', x: 2.0, y: 0.35, z: 0.04, brightness: 0.72 },
    { id: 'Sora', x: 3.25, y: 0.72, z: -0.04, brightness: 0.64 },
    { id: 'Fenn', x: -2.85, y: -0.75, z: 0.05, brightness: 0.73 },
    { id: 'Ari', x: -1.55, y: -0.55, z: -0.06, brightness: 0.93 },
    { id: 'Tess', x: -0.2, y: -1.05, z: 0.03, brightness: 0.6 },
    { id: 'Rook', x: 1.25, y: -0.65, z: 0.1, brightness: 0.8 },
    { id: 'Ember', x: 2.55, y: -0.95, z: -0.05, brightness: 0.88 },
    { id: 'Nova', x: -3.3, y: -1.9, z: 0.08, brightness: 0.58 },
    { id: 'Wisp', x: -1.95, y: -2.05, z: 0, brightness: 0.76 },
    { id: 'Ollo', x: -0.65, y: -2.28, z: -0.08, brightness: 0.66 },
    { id: 'Zin', x: 0.85, y: -2.0, z: 0.04, brightness: 0.82 },
    { id: 'Bela', x: 2.25, y: -2.2, z: 0.08, brightness: 0.7 },
  ];
}

function createBackgroundStars() {
  return Array.from({ length: 90 }, (_, index) => {
    const column = index % 15;
    const row = Math.floor(index / 15);
    return {
      x: -4.25 + column * 0.62 + ((index * 37) % 17) * 0.012,
      y: -2.7 + row * 0.9 + ((index * 19) % 13) * 0.012,
      z: -1.2 - ((index * 11) % 9) * 0.08,
      size: 0.014 + ((index * 7) % 4) * 0.006,
      color: index % 5 === 0 ? '#b8d8ff' : '#f8fbff',
    };
  });
}

async function askMysteryQuestion(event) {
  event.preventDefault();
  if (!state.mystery || mysteryAskButton.disabled) {
    return;
  }

  const question = mysteryQuestion.value;
  mysteryAskButton.disabled = true;
  mysteryResult.textContent = 'Thinking...';

  try {
    state.mystery = await api('/api/games/mystery-object/ask', {
      method: 'POST',
      body: {
        gameId: state.mystery.gameId,
        question,
      },
    });
    mysteryQuestion.value = '';
    renderMysteryObject();
  } catch (error) {
    mysteryResult.textContent = error.message;
  } finally {
    const done = state.mystery?.solved || state.mystery?.questionsRemaining <= 0;
    mysteryAskButton.disabled = Boolean(done);
  }
}

function renderMysteryObject() {
  const mystery = state.mystery;
  const done = mystery.solved || mystery.questionsRemaining <= 0;
  mysteryCategoryLabel.textContent = mystery.category;
  mysteryCounter.textContent = `${mystery.questionsRemaining} left`;
  mysteryClue.textContent = mystery.openingClue;
  mysteryHistory.replaceChildren(
    ...mystery.history.map((entry) => {
      const item = document.createElement('li');
      item.className = 'mystery-entry';
      item.innerHTML = '<span class="mystery-question"></span><span class="mystery-answer"></span>';
      item.querySelector('.mystery-question').textContent = entry.question;
      item.querySelector('.mystery-answer').textContent = entry.answer;
      item.classList.toggle('is-solved', entry.solved);
      return item;
    }),
  );
  mysteryResult.textContent = mysteryResultText(mystery);
  mysteryQuestion.disabled = done;
  mysteryAskButton.disabled = done;
  mysteryNewButton.textContent = done ? 'New mystery' : 'Start over';
  if (!done) {
    mysteryQuestion.focus();
  }
}

function mysteryResultText(mystery) {
  if (mystery.solved) {
    return `You got it. The mystery object was ${mystery.object}.`;
  }

  if (mystery.questionsRemaining <= 0) {
    return `Out of questions. The mystery object was ${mystery.object}.`;
  }

  if (mystery.history.length === 0) {
    return 'Ask your first question.';
  }

  return 'Keep narrowing it down.';
}

async function loadMoreQuestions() {
  if (!state.game || state.loadingMoreQuestions) {
    return;
  }

  state.loadingMoreQuestions = true;
  questionStatus.textContent = 'Getting more questions ready...';
  nextQuestionButton.disabled = state.questionIndex === state.game.questions.length - 1;

  try {
    const nextBatch = await api('/api/games/wrong-answers-only/questions', {
      method: 'POST',
      body: {
        topic: state.game.topic,
        existingPrompts: state.game.questions.map((question) => question.prompt),
      },
    });
    const offset = state.game.questions.length;
    const incoming = nextBatch.questions.map((question, index) => ({
      ...question,
      id: `q-${offset + index + 1}`,
    }));
    initializeQuestions(incoming);
    state.game.questions.push(...incoming);
    questionStatus.textContent = '';
  } catch (error) {
    questionStatus.textContent = error.message;
  } finally {
    state.loadingMoreQuestions = false;
    nextQuestionButton.disabled = false;
    if (state.game) {
      nextQuestionButton.textContent = state.questionIndex === state.game.questions.length - 1 ? 'Try again' : 'Next question';
      questionCounter.textContent = `${state.questionIndex + 1} / ${state.game.questions.length}`;
    }
  }
}

function initializeQuestions(questions) {
  questions.forEach(initializeQuestion);
}

function initializeQuestion(question) {
  if (typeof question.remainingSeconds !== 'number') {
    question.remainingSeconds = QUESTION_SECONDS;
  }

  question.displayAnswers ??= shuffleAnswers(question.answers);
  question.selectedRank ??= null;
  question.revealed ??= false;
}

function selectAnswer(rank) {
  const question = state.game?.questions[state.questionIndex];
  if (!question || question.revealed) {
    return;
  }

  question.selectedRank = rank;
  renderQuestion();
}

function startQuestionTimer(question) {
  stopQuestionTimer();
  state.timerId = window.setInterval(() => {
    question.remainingSeconds = Math.max(0, question.remainingSeconds - 1);
    questionTimer.textContent = `${question.remainingSeconds}s`;
    questionTimer.classList.toggle('is-low', question.remainingSeconds <= 10);

    if (question.remainingSeconds === 0) {
      revealAnswer(question);
    }
  }, 1000);
}

function stopQuestionTimer() {
  if (state.timerId) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

function revealAnswer(question) {
  stopQuestionTimer();
  question.revealed = true;
  question.remainingSeconds = 0;
  renderQuestion();
}

function revealText(question) {
  if (!question.revealed) {
    return question.selectedRank ? `Locked in ${selectedLetter(question)}.` : 'Pick the one false answer before time runs out.';
  }

  const rightWrongAnswer = question.displayAnswers.find((answer) => answer.rank === 1);
  if (!rightWrongAnswer) {
    return 'Time is up.';
  }

  return `The false answer was ${selectedLetter(question, 1)}: ${rightWrongAnswer.text}`;
}

function shuffleAnswers(answers) {
  const shuffled = [...answers];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function answerLetter(index) {
  return ['A', 'B', 'C', 'D'][index] ?? '?';
}

function selectedLetter(question, rank = question.selectedRank) {
  const index = question.displayAnswers.findIndex((answer) => answer.rank === rank);
  return index === -1 ? 'that answer' : answerLetter(index);
}

async function api(endpoint, { method = 'GET', body } = {}) {
  const response = await fetch(endpoint, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error ?? 'Something went wrong.');
  }

  return result;
}
