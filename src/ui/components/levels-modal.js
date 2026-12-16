import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { map } from 'lit/directives/map.js';
import { levelSections } from '../../entities/level-definitions.js';
import { eventBus } from '../../utils/event-bus.js';
import { formatTime } from '../ui-utils.js';
import './bitmap-text.js';

export class LevelsMenu extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 600px;
      display: flex; flex-direction: column;
    }

    .scrollable-content {
      flex-grow: 1;
      overflow-y: auto;
      padding: 10px 5px;
      margin: 0 -5px;
    }

    .footer-actions {
        flex-shrink: 0;
        padding-top: 20px;
        display: flex;
        justify-content: center;
        align-items: center;
        border-top: 1px solid #211e3b;
    }

    .title-container {
      display: flex;
      justify-content: center;
      margin-bottom: 25px;
      flex-shrink: 0;
    }

    #level-selection-container {
      display: flex; flex-direction: column; gap: 20px;
    }

    .level-section-menu {
      background-color: #211e3b; padding: 15px; border: 1px solid #544975;
    }

    /* DIY Section Specific Styling */
    .level-section-menu.diy-section {
        background-color: #1e2a38;
        border: 2px dashed #3498db;
        background-image:
            linear-gradient(rgba(52, 152, 219, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(52, 152, 219, 0.05) 1px, transparent 1px);
        background-size: 20px 20px;
    }

    .section-title-container {
      margin: 0 0 15px 0;
      border-bottom: 2px solid #443c68;
      padding-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }

    .level-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 15px;
    }

    .level-button {
      background-color: #443c68; color: #fff; border: 2px solid #8576aa;
      padding: 15px 10px; cursor: pointer;
      font-size: 1.2em; font-weight: bold;
      display: flex; justify-content: center; align-items: center;
      min-height: 53px; box-sizing: border-box;
      aspect-ratio: 1 / 1;
      width: 100%;
      height: 100%;
      box-shadow: inset 0 4px #ffffff25, 0 4px #13122d;
    }
    .level-button.completed { background: #246562; border-color: #78e3b0; }
    .level-button.next-unlocked { background: #514485; border-color: #a495ff; }
    .level-button.current { background: #953e50; border-color: #ffda69; }
    .level-button:not(:disabled):hover { border-color: #fff4dd; transform: translateY(-3px); }
    .level-button.locked { background: #292642; border-color: #443e65; cursor: not-allowed; box-shadow: none; }
    .level-button.locked svg { fill: #8880aa; width: 24px; height: 24px; }

    .level-button.add-level {
        background-color: #211e3b;
        border-style: dashed;
        font-size: 2em;
        box-shadow: none;
        animation: none;
        filter: none;
    }
    .level-button.add-level:hover {
        background-color: #443c68;
        border-color: #888;
    }

    .footer-button {
      background-color: #6050ae; color: #fff; border: 2px solid #7763c8;
      padding: 10px 20px; cursor: pointer;
      display: flex; justify-content: center; align-items: center;
    }
    .footer-button:hover {
      background-color: #7763c8;
    }

    .level-button-container {
      position: relative;
      aspect-ratio: 1 / 1;
      display: flex;
    }
    .level-button-container:hover {
      z-index: 20;
    }

    .menu-button {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 24px;
      height: 24px;
      background: rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.3);

      color: white;
      cursor: pointer;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 0;
      line-height: 1;
      font-size: 18px;
      z-index: 5;
    }
    .menu-button:hover {
      background: rgba(0,0,0,0.8);
    }

    .context-menu {
      position: absolute;
      top: 32px;
      right: 2px;
      background-color: #211e3b;
      border: 1px solid #443c68;

      box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      z-index: 10;
      width: 100px;
    }
    .context-menu button {
      display: block;
      width: 100%;
      padding: 10px;
      background: none;
      border: none;
      color: #eee;
      text-align: left;
      cursor: pointer;
    }
    .context-menu button:hover {
      background-color: #443c68;
    }

    /* Tooltip styles */
    .tooltip {
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      background-color: rgba(0, 0, 0, 0.95);
      color: #fff;
      padding: 10px;

      font-size: 14px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;

      z-index: 100;
      border: 1px solid #207565;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 4px 8px rgba(0,0,0,0.5);
    }
    .level-button-container:hover .tooltip {
      opacity: 1;
      transform: translateX(-50%) translateY(-5px);
    }
    .tooltip::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border-width: 6px;
      border-style: solid;
      border-color: #207565 transparent transparent transparent;
    }

    /* Prevent Tooltip Clipping for Edge Columns */
    .level-button-container:nth-child(5n + 1) .tooltip {
      left: 0;
      transform: translateX(0) translateY(-10px);
    }
    .level-button-container:nth-child(5n + 1):hover .tooltip {
      transform: translateX(0) translateY(-5px);
    }
    .level-button-container:nth-child(5n + 1) .tooltip::after {
      left: 25%;
      transform: translateX(-50%);
    }

    .level-button-container:nth-child(5n) .tooltip {
      left: auto;
      right: 0;
      transform: translateX(0) translateY(-10px);
    }
    .level-button-container:nth-child(5n):hover .tooltip {
      transform: translateX(0) translateY(-5px);
    }
    .level-button-container:nth-child(5n) .tooltip::after {
      left: auto;
      right: 25%;
      transform: translateX(50%);
    }

    .stat-line {
        display: flex;
        justify-content: space-between;
        gap: 15px;
    }
    .stat-label { color: #aaa; }
    .stat-value { color: #fff; font-weight: bold; text-align: right; }

  `];

  static properties = {
    gameState: { type: Object },
    fontRenderer: { type: Object },
    activeMenuIndex: { type: String, state: true },
  };

  constructor() {
    super();
    this.activeMenuIndex = null;
    document.addEventListener('click', this._handleGlobalClick, true);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('click', this._handleGlobalClick, true);
  }

  _handleGlobalClick = (e) => {
    if (this.activeMenuIndex && !e.composedPath().some(el => el.classList?.contains('context-menu-container'))) {
      this.activeMenuIndex = null;
    }
  }

  _dispatchClose() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    this.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, composed: true }));
  }

  _selectLevel(sectionIndex, levelIndex) {
    this.dispatchEvent(new CustomEvent('level-selected', {
      detail: { sectionIndex, levelIndex },
      bubbles: true,
      composed: true
    }));
  }

  _openStatsModal() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    eventBus.publish('ui_button_clicked', { buttonId: 'stats' });
  }

  _goToEditor() {
    window.location.href = 'editor.html';
  }

  _handleMenuClick(e, sectionIndex, levelIndex) {
    e.stopPropagation();
    const menuId = `${sectionIndex}-${levelIndex}`;
    this.activeMenuIndex = this.activeMenuIndex === menuId ? null : menuId;
  }

  _handleEditLevel(sectionIndex, levelIndex) {
    const levelData = levelSections[sectionIndex].levels[levelIndex];
    sessionStorage.setItem('editingLevelData', JSON.stringify(levelData));
    sessionStorage.setItem('editingLevelIndex', levelIndex.toString());
    window.location.href = 'editor.html';
  }

  _handleDeleteLevel(sectionIndex, levelIndex) {
    if (confirm(`Are you sure you want to delete "${levelSections[sectionIndex].levels[levelIndex].name}"? This action cannot be undone.`)) {
        eventBus.publish('deleteDIYLevel', { levelIndex });
    }
    this.activeMenuIndex = null;
  }

  _getLevelContent(sectionName, levelIndex, isUnlocked) {
    if (!isUnlocked) {
      return html`
        <svg viewBox="0 0 12 12" role="img" aria-label="Locked">
          <path fill-rule="evenodd" d="M4 0h4v1h1v1h1v3h1v7H1V5h1V2h1V1h1z M4 2v3h4V2z M5 7v3h2V7z"/>
        </svg>
      `;
    }
    
    if (sectionName !== 'DIY' && levelIndex < 10) {
      const imgName = levelIndex === 9 ? 'final.png' : `0${levelIndex + 1}.png`;
      return html`<img src="/assets/Menu/Levels/${imgName}" style="width: 34px; height: 38px; image-rendering: pixelated;" alt="${levelIndex + 1}">`;
    }
    return html`${levelIndex + 1}`;
  }

  _renderLevelButton(section, sectionIndex, levelIndex, isUnlocked, isCompleted, isCurrent, isNextUnlocked) {
    const classes = `level-button ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${!isUnlocked ? 'locked' : ''} ${isNextUnlocked ? 'next-unlocked' : ''}`;
    const stats = this.gameState.levelStats[`${sectionIndex}-${levelIndex}`];

    const tooltipHtml = (isCompleted && stats) ? html`
        <div class="tooltip">
            <div class="stat-line"><span class="stat-label">Best Time:</span> <span class="stat-value">${stats.fastestTime !== null ? formatTime(stats.fastestTime) : '--:--.--'}</span></div>
            <div class="stat-line"><span class="stat-label">Min Deaths:</span> <span class="stat-value">${stats.lowestDeaths !== null ? stats.lowestDeaths : '-'}</span></div>
        </div>
    ` : '';

    if (section.name === 'DIY') {
        const menuId = `${sectionIndex}-${levelIndex}`;
        return html`
          <div class="level-button-container context-menu-container">
            <button class=${classes} @click=${() => this._selectLevel(sectionIndex, levelIndex)}>${this._getLevelContent(section.name, levelIndex, true)}</button>
            ${tooltipHtml}
            <button class="menu-button" @click=${(e) => this._handleMenuClick(e, sectionIndex, levelIndex)}>⋮</button>
            ${this.activeMenuIndex === menuId ? html`
              <div class="context-menu">
                <button @click=${() => this._handleEditLevel(sectionIndex, levelIndex)}>Edit</button>
                <button @click=${() => this._handleDeleteLevel(sectionIndex, levelIndex)}>Delete</button>
              </div>
            ` : ''}
          </div>
        `;
    }

    return html`
        <div class="level-button-container">
            <button class=${classes} ?disabled=${!isUnlocked} @click=${() => this._selectLevel(sectionIndex, levelIndex)}>
                ${this._getLevelContent(section.name, levelIndex, isUnlocked)}
            </button>
            ${tooltipHtml}
        </div>
    `;
  }

  render() {
    if (!this.gameState) {
      return html``;
    }

    return html`
      <div class="modal-overlay" @click=${this._dispatchClose}>
        <div class="modal-content" @click=${e => e.stopPropagation()}>
          <button class="close-button" aria-label="Close" @click=${this._dispatchClose}></button>

          <div class="title-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Levels Menu" scale="3" outlineColor="black" outlineWidth="2"></bitmap-text>
          </div>

          <div class="scrollable-content">
            <div id="level-selection-container">
              ${map(levelSections, (section, sectionIndex) => {
                const isDIY = section.name === 'DIY';
                const sectionClasses = `level-section-menu ${isDIY ? 'diy-section' : ''}`;
                const completedCount = section.levels.filter((_, lIdx) => this.gameState.isLevelCompleted(sectionIndex, lIdx)).length;

                return html`
                  <div class="${sectionClasses}">
                    <div class="section-title-container">
                      <bitmap-text .fontRenderer=${this.fontRenderer} text=${section.name} scale="2"></bitmap-text>
                      ${!isDIY ? html`
                        <bitmap-text .fontRenderer=${this.fontRenderer} text="${completedCount}/${section.levels.length}" scale="1.5" color="#aaa"></bitmap-text>
                      ` : html`
                        <bitmap-text .fontRenderer=${this.fontRenderer} text="${section.levels.length} Levels" scale="1.5" color="#aaa"></bitmap-text>
                      `}
                    </div>
                    <div class="level-grid">
                      ${map(section.levels, (_, levelIndex) => {
                        const isUnlocked = this.gameState.isLevelUnlocked(sectionIndex, levelIndex);
                        const isCompleted = this.gameState.isLevelCompleted(sectionIndex, levelIndex);
                        const isCurrent = this.gameState.currentSection === sectionIndex && this.gameState.currentLevelIndex === levelIndex;
                        const isNextUnlocked = isUnlocked && !isCompleted;

                        return this._renderLevelButton(section, sectionIndex, levelIndex, isUnlocked, isCompleted, isCurrent, isNextUnlocked);
                      })}
                      ${isDIY ? html`
                        <div class="level-button-container">
                            <button class="level-button add-level" @click=${this._goToEditor} title="Create New Level">+</button>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `;
              })}
            </div>
          </div>

          <div class="footer-actions">
            <button class="footer-button" @click=${this._openStatsModal}>
                <bitmap-text .fontRenderer=${this.fontRenderer} text="View Stats" scale="1.8"></bitmap-text>
            </button>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('levels-menu', LevelsMenu);