import { LitElement, html, css } from 'lit';
import { map } from 'lit/directives/map.js';
import { eventBus } from '../../utils/event-bus.js';
import { GameState } from '../../managers/game-state.js';
import { StorageManager } from '../../managers/storage-manager.js';
import './settings-modal.js';
import './pause-modal.js';
import './levels-modal.js';
import './character-modal.js';
import './info-modal.js';
import './level-complete-modal.js';
import './stats-modal.js';
import './tutorial-modal.js';
import './enemy-catalogue-modal.js';
import './character-unlock-modal.js';
import './shop-modal.js';
import './bitmap-text.js';

export class ParkourHeroUI extends LitElement {
  static styles = css`
    .main-menu-overlay {
      position: absolute;
      inset: 0;
      z-index: 500;
      background: #29254b url('/assets/Background/Main Menu.png') center / cover;
      display: grid;
      place-items: center;
    }
    .main-menu-container {
      zoom: var(--menu-scale);
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 720px;
    }
    h1 {
      margin: 70px 0 60px;
      text-align: center;
      line-height: 0;
      filter: drop-shadow(0 8px #19162f);
    }
    .hero {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 34px;
      filter: drop-shadow(0 5px #ba4154);
    }
    .hero::before, .hero::after {
      content: "";
      width: 52px;
      height: 10px;
      background: #ffdb69;
      box-shadow: 0 0 0 5px #201b3c, 8px -24px #ffdb69, 8px -24px 0 5px #201b3c,
                  16px 24px #ff9b4b, 16px 24px 0 5px #201b3c;
    }
    .hero::after { transform: scaleX(-1); }
    button {
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      line-height: 0;
    }
    button:focus-visible { outline: 4px solid #fff; outline-offset: 5px; }
    .start {
      gap: 18px;
      padding: 20px 32px;
      background: #ffce54;
      border: 6px solid #211a39;
      box-shadow: inset 0 6px #fff1a5, inset 0 -6px #f89942, 0 7px #b54543, 0 13px #211a39;
    }
    .start::before {
      content: "";
      width: 20px;
      height: 28px;
      background: #211a39;
      clip-path: polygon(0 0, 25% 0, 25% 14%, 50% 14%, 50% 28%, 75% 28%, 75% 42%, 100% 42%, 100% 58%, 75% 58%, 75% 72%, 50% 72%, 50% 86%, 25% 86%, 25% 100%, 0 100%);
    }
    .start:hover { background: #ffe584; transform: translateY(-3px); }
    .start:active { transform: translateY(7px); box-shadow: inset 0 5px #f89942, 0 6px #211a39; }
    nav {
      display: flex;
      margin: auto 0 54px;
      padding: 10px;
      background: #211d3d;
      border: 4px solid #100f27;
      box-shadow: inset 0 4px #625680, 0 6px #100f27;
    }
    nav button {
      flex-direction: column;
      gap: 10px;
      width: 136px;
      padding: 12px 0;
      background: transparent;
    }
    nav button + button { border-left: 2px solid #494367; }
    nav img { width: 40px; height: 42px; image-rendering: pixelated; }
    nav button:is(:hover, :focus-visible) { background: #51466f; box-shadow: inset 0 -4px #ffce54; }
    nav button:is(:hover, :focus-visible) img { transform: translateY(-4px); }
    nav button:active img { transform: translateY(2px); }
    .loading-container {
      color: #ffe695;
      font: bold 24px monospace;
      letter-spacing: 4px;
      background: #211d3d;
      padding: 18px 24px;
      border-bottom: 5px solid #ff9954;
    }
  `;

  static properties = {
    activeModal: { type: String, state: true },
    gameHasStarted: { type: Boolean, state: true },
    keybinds: { type: Object, state: true },
    soundSettings: { type: Object, state: true },
    gameplaySettings: { type: Object, state: true },
    currentStats: { type: Object, state: true },
    gameState: { type: Object, state: true },
    assets: { type: Object, state: true },
    fontRenderer: { type: Object },
    levelCompleteStats: { type: Object, state: true },
    previewMode: { type: Boolean },
    newlyUnlockedCharacterId: { type: String, state: true },
  };

  constructor() {
    super();
    this.activeModal = 'main-menu';
    this.gameHasStarted = false;

    this.keybinds = null;
    this.soundSettings = null;
    this.gameplaySettings = null;

    this.currentStats = {};
    this.gameState = null;
    this.assets = null;
    this.fontRenderer = null;
    this.levelCompleteStats = null;
    this.previewMode = false;
    this.newlyUnlockedCharacterId = null;

    if (window.location.hash === '#levels') {
      this.activeModal = 'levels';
      history.pushState("", document.title, window.location.pathname + window.location.search);
    }
  }

  connectedCallback() {
    super.connectedCallback();
    eventBus.subscribe('soundSettingsChanged', this._handleSoundUpdate);
    eventBus.subscribe('keybindsUpdated', this._handleKeybindsUpdate);
    eventBus.subscribe('setMinimapSize', this._handleMinimapSizeUpdate);
    eventBus.subscribe('ui_button_clicked', this._handleUIButtonClick);
    eventBus.subscribe('statsUpdated', this._handleStatsUpdate);
    eventBus.subscribe('action_escape_pressed', this._handleEscapePress);
    eventBus.subscribe('levelLoaded', this._handleLevelLoad);
    eventBus.subscribe('gameStateUpdated', this._handleGameStateUpdate);
    eventBus.subscribe('assetsLoaded', (assets) => this.assets = assets);
    eventBus.subscribe('levelComplete', (stats) => this.levelCompleteStats = stats);
    eventBus.subscribe('characterUnlocked', (charId) => this.newlyUnlockedCharacterId = charId);
    
    if (this.previewMode) {
        this.gameHasStarted = true;
        this.activeModal = null;
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    eventBus.unsubscribe('soundSettingsChanged', this._handleSoundUpdate);
    eventBus.unsubscribe('keybindsUpdated', this._handleKeybindsUpdate);
    eventBus.unsubscribe('setMinimapSize', this._handleMinimapSizeUpdate);
    eventBus.unsubscribe('ui_button_clicked', this._handleUIButtonClick);
    eventBus.unsubscribe('statsUpdated', this._handleStatsUpdate);
    eventBus.unsubscribe('action_escape_pressed', this._handleEscapePress);
    eventBus.unsubscribe('levelLoaded', this._handleLevelLoad);
    eventBus.unsubscribe('gameStateUpdated', this._handleGameStateUpdate);
    eventBus.unsubscribe('assetsLoaded', (assets) => this.assets = assets);
    eventBus.unsubscribe('levelComplete', (stats) => this.levelCompleteStats = stats);
    eventBus.unsubscribe('characterUnlocked', (charId) => this.newlyUnlockedCharacterId = charId);
  }

  _handleGameStateUpdate = (gameState) => {
    this.gameState = gameState;
    StorageManager.saveProgress(gameState);
  }

  _handleLevelLoad = ({ gameState }) => {
      this.gameState = gameState;
      this.levelCompleteStats = null;
      this.newlyUnlockedCharacterId = null;
      if (!this.gameHasStarted) {
          this.gameHasStarted = true;
      }
      this.activeModal = null;

      const isFirstLevel = gameState.currentSection === 0 && gameState.currentLevelIndex === 0;
      if (isFirstLevel && !gameState.tutorialShown && !this.previewMode) {
          this.activeModal = 'tutorial';
          eventBus.publish('menuOpened');
      }
  }

  _handleSoundUpdate = (settings) => { this.soundSettings = { ...settings }; };
  _handleKeybindsUpdate = (keybinds) => { this.keybinds = { ...keybinds }; };
  
  _handleMinimapSizeUpdate = async ({ size }) => {
    this.gameplaySettings = { ...this.gameplaySettings, minimapSize: size };
    const currentSettings = await StorageManager.loadSettings();
    currentSettings.gameplay = this.gameplaySettings;
    await StorageManager.saveSettings(currentSettings);
    eventBus.publish('gameplaySettingsChanged', this.gameplaySettings);
  };
  
  _handleStatsUpdate = (stats) => { this.currentStats = { ...stats }; };

  _handleUIButtonClick = ({ buttonId }) => {
    if (buttonId === 'pause') {
      if (this.activeModal) { this._resumeGame(); }
      else if (this.gameHasStarted) { this.activeModal = 'pause'; eventBus.publish('menuOpened'); }
    } else if (buttonId === 'stats') {
        this.activeModal = 'stats';
        eventBus.publish('menuOpened');
    } else if (buttonId === 'enemy-catalogue') {
        this.activeModal = 'enemy-catalogue';
        eventBus.publish('menuOpened');
    } else {
      this.activeModal = buttonId;
      eventBus.publish('menuOpened');
    }
  };

  _handleEscapePress = () => {
    if (this.levelCompleteStats) return;
    if (this.newlyUnlockedCharacterId) return;
    if (this.activeModal) { this._closeModal(); }
    else if (this.gameHasStarted) { this.activeModal = 'pause'; eventBus.publish('menuOpened'); }
  };

  _handleKeybindChange = async (e) => {
    const { action, newKey } = e.detail;
    const newKeybinds = { ...this.keybinds, [action]: newKey };
    this.keybinds = newKeybinds;
    const currentSettings = await StorageManager.loadSettings();
    currentSettings.keybinds = newKeybinds;
    await StorageManager.saveSettings(currentSettings);
    eventBus.publish('keybindsUpdated', newKeybinds);
  };

  _closeModal = () => {
    const wasOpen = this.activeModal !== null;
    const modalThatWasClosed = this.activeModal;
    
    if (this.gameHasStarted && !this.previewMode) {
        const pauseSubModals = ['settings', 'shop', 'character', 'info', 'levels', 'enemy-catalogue', 'stats'];
        if (pauseSubModals.includes(modalThatWasClosed)) {
            this.activeModal = 'pause';
            return;
        } else {
            this.activeModal = null;
        }
    } else {
        this.activeModal = 'main-menu';
    }

    if (this.previewMode) this.activeModal = null;

    if (wasOpen && this.gameHasStarted) {
        if (modalThatWasClosed === 'tutorial') {
            const newGameState = this.gameState.markTutorialAsShown();
            if (newGameState !== this.gameState) {
                this.gameState = newGameState;
                eventBus.publish('gameStateUpdated', this.gameState);
            }
        }
        eventBus.publish('allMenusClosed');
    }
  }

  _resumeGame = () => {
      this.activeModal = null;
      eventBus.publish('allMenusClosed');
  }
  
  _closeUnlockModal = () => {
      this.newlyUnlockedCharacterId = null;
  }

  _openModalFromMenu = (e) => {
      let modalName = typeof e === 'string' ? e : e.detail.modal;
      eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
      if (modalName === 'editor') {
          window.location.href = 'editor.html';
      } else {
          this.activeModal = modalName;
          eventBus.publish('menuOpened');
      }
  }

  _handleRestart = () => { this._resumeGame(); eventBus.publish('requestLevelRestart'); }
  
  _handleExitToMenu = () => {
    this.levelCompleteStats = null;
    this.newlyUnlockedCharacterId = null;
    this.gameHasStarted = false;
    this.activeModal = 'main-menu';
    eventBus.publish('exitToMenu');
  };

  _handleLevelSelected(e) {
    const { sectionIndex, levelIndex } = e.detail;
    this.activeModal = 'main-menu';
    eventBus.publish('allMenusClosed');
    requestAnimationFrame(() => {
        eventBus.publish('requestLevelLoad', { sectionIndex, levelIndex });
    });
  }

  _handleCharacterSelected(e) {
    const { characterId } = e.detail;
    
    const isMidLevel = this.gameHasStarted && !this.previewMode && !this.levelCompleteStats;

    if (isMidLevel) {
        if (!window.confirm("Switching characters will restart the current level. Are you sure?")) {
            return;
        }
    }

    const newGameState = this.gameState.setSelectedCharacter(characterId);
    if (newGameState !== this.gameState) {
      eventBus.publish('gameStateUpdated', newGameState);
    }
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    
    if (isMidLevel) {
        this._resumeGame();
        eventBus.publish('requestLevelRestart');
    } else {
        eventBus.publish('characterUpdated', characterId);
    }
  }

  _handleLevelAction(action) {
      this.levelCompleteStats = null;
      this.newlyUnlockedCharacterId = null;
      
      if (action === 'restart') { eventBus.publish('requestLevelRestart'); }
      else if (action === 'next') { eventBus.publish('requestNextLevel'); }
      else if (action === 'previous') { eventBus.publish('requestPreviousLevel'); }
  }

  render() {
    if (this.levelCompleteStats) {
        return html`
            <level-complete-modal
            .stats=${this.levelCompleteStats}
            .hasNextLevel=${this.levelCompleteStats.hasNextLevel}
            .hasPreviousLevel=${this.levelCompleteStats.hasPreviousLevel}
            .fontRenderer=${this.fontRenderer}
            .unlockedCharacterId=${this.newlyUnlockedCharacterId}
            .assets=${this.assets}
            @next-level=${() => this._handleLevelAction('next')}
            @restart-level=${() => this._handleLevelAction('restart')}
            @previous-level=${() => this._handleLevelAction('previous')}
            @exit-to-menu=${this._handleExitToMenu}
            ></level-complete-modal>
        `;
    }

    if (this.newlyUnlockedCharacterId) {
         return html`
            <character-unlock-modal
                .characterId=${this.newlyUnlockedCharacterId}
                .assets=${this.assets}
                .fontRenderer=${this.fontRenderer}
                @close-modal=${this._closeUnlockModal}
            ></character-unlock-modal>
        `;
    }

    const isLoading = !this.assets || !this.fontRenderer || !this.gameState || !this.keybinds || !this.soundSettings || !this.gameplaySettings;
    if (!this.gameHasStarted && !this.previewMode) {
      return html`
        <div class="main-menu-overlay">
          ${isLoading
            ? this.renderLoadingScreen()
            : this.activeModal === 'main-menu'
            ? this.renderMainMenuContent()
            : this.renderActiveModal()}
        </div>
      `;
    }

    return this.renderActiveModal();
  }

  renderLoadingScreen() {
      return html`
        <div role="status" class="loading-container">LOADING...</div>
      `;
  }

  renderMainMenuContent() {
    const hasProgress = this.gameState && (this.gameState.levelProgress.completedLevels.length > 0 || this.gameState.levelProgress.unlockedLevels[0] > 1);
    const startButtonText = hasProgress ? 'Continue' : 'Start Game';

    const iconButtons = [
        { id: 'levels', title: 'Levels', icon: 'Levels' },
        { id: 'character', title: 'Character', icon: 'Character' },
        { id: 'shop', title: 'Shop', icon: 'Shop' },
        { id: 'editor', title: 'Level Editor', icon: 'Editor' },
        { id: 'settings', title: 'Settings', icon: 'Settings' },
        { id: 'info', title: 'Info', icon: 'Info' },
    ];

    return html`
      <div class="main-menu-container">
        <h1 aria-label="Parkour Hero">
          <bitmap-text .fontRenderer=${this.fontRenderer} text="Parkour" scale="10" color="#fff7df" outlineColor="#201b3c" outlineWidth="7"></bitmap-text>
          <div class="hero">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Hero" scale="12" color="#ffda69" outlineColor="#201b3c" outlineWidth="7"></bitmap-text>
          </div>
        </h1>
        <button class="start" aria-label=${startButtonText} @click=${() => { eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' }); eventBus.publish('requestStartGame'); }}>
          <bitmap-text .fontRenderer=${this.fontRenderer} text=${startButtonText} scale="3" color="#211a39"></bitmap-text>
        </button>
        <nav aria-label="Main menu">
          ${map(iconButtons, (btn) => html`
            <button aria-label=${btn.title} title=${btn.title} @click=${() => this._openModalFromMenu(btn.id)}>
              <img src="/assets/Menu/Buttons/${btn.icon}.png" alt=${btn.title}>
              <bitmap-text .fontRenderer=${this.fontRenderer} text=${btn.icon} scale="1.5" color="#fff4da"></bitmap-text>
            </button>
          `)}
        </nav>
      </div>
    `;
  }

  renderActiveModal() {
    switch (this.activeModal) {
      case 'tutorial':
        return html`
          <tutorial-modal
            .keybinds=${this.keybinds}
            .assets=${this.assets}
            .fontRenderer=${this.fontRenderer}
            @keybind-changed=${this._handleKeybindChange}
            @close-modal=${this._closeModal}
          ></tutorial-modal>
        `;
      case 'settings':
        return html`
          <settings-menu
            .keybinds=${this.keybinds}
            .soundSettings=${this.soundSettings}
            .gameplaySettings=${this.gameplaySettings}
            .fontRenderer=${this.fontRenderer}
            @close-modal=${this._closeModal}
            @keybind-changed=${this._handleKeybindChange}
          ></settings-menu>
        `;
      case 'pause':
        return html`
          <pause-modal
            .stats=${this.currentStats}
            .fontRenderer=${this.fontRenderer}
            .assets=${this.assets}
            @resume-game=${this._resumeGame}
            @restart-level=${this._handleRestart}
            @open-modal=${this._openModalFromMenu}
            @exit-to-menu=${this._handleExitToMenu}
          ></pause-modal>
        `;
      case 'levels':
        return html`
          <levels-menu
            .gameState=${this.gameState}
            .fontRenderer=${this.fontRenderer}
            @close-modal=${this._closeModal}
            @level-selected=${this._handleLevelSelected}
          ></levels-menu>
        `;
      case 'character':
        return html`
          <character-menu
            .gameState=${this.gameState}
            .assets=${this.assets}
            .fontRenderer=${this.fontRenderer}
            @close-modal=${this._closeModal}
            @character-selected=${this._handleCharacterSelected}
            @open-modal=${this._openModalFromMenu}
          ></character-menu>
        `;
       case 'shop':
        const isMidLevel = this.gameHasStarted && !this.previewMode && !this.levelCompleteStats;
        return html`
          <shop-modal
            .gameState=${this.gameState}
            .assets=${this.assets}
            .fontRenderer=${this.fontRenderer}
            .isMidLevel=${isMidLevel}
            @close-modal=${this._closeModal}
            @restart-level-request=${() => { this._resumeGame(); eventBus.publish('requestLevelRestart'); }}
          ></shop-modal>
        `;
      case 'info':
        return html`
          <info-modal
            .keybinds=${this.keybinds}
            .fontRenderer=${this.fontRenderer}
            @close-modal=${this._closeModal}
          ></info-modal>
        `;
      case 'stats':
        return html`
          <stats-modal
            .gameState=${this.gameState}
            .fontRenderer=${this.fontRenderer}
            @close-modal=${this._closeModal}
          ></stats-modal>
        `;
      case 'enemy-catalogue':
        return html`
          <enemy-catalogue-modal
            .fontRenderer=${this.fontRenderer}
            .assets=${this.assets}
            @close-modal=${this._closeModal}
          ></enemy-catalogue-modal>
        `;
      default:
        return html``;
    }
  }
}

customElements.define('parkour-hero-ui', ParkourHeroUI);