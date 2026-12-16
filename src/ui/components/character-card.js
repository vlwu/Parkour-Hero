import { LitElement, html, css } from 'lit';
import { formatKeyForDisplay } from '../ui-utils.js';
import { characterConfig } from '../../entities/level-definitions.js';
import './bitmap-text.js';

export class CharacterCard extends LitElement {
  static styles = css`
    :host {
      display: flex;
    }
    .character-card {
      background-color: #443c68; border: 2px solid #8576aa;
      padding: 15px; display: flex; flex-direction: column;
      align-items: center; gap: 10px;
      position: relative;
      width: 100%;
      box-sizing: border-box;
    }
    .character-card:not(.locked):hover { border-color: #6050ae; transform: translateY(-3px); }
    .character-card.locked { opacity: 0.6; cursor: not-allowed; }
    .character-card.selected { border-color: #78e3b0; }

    .char-canvas {
      width: 64px; height: 64px; background-color: #211e3b;
      image-rendering: pixelated;
      flex-shrink: 0;
    }
    .char-name-container {
      margin-top: 5px;
    }
    .char-unlock-container {
      display: flex; flex-direction: column;
      justify-content: center; align-items: center;
      flex-grow: 1;
      padding: 5px 0;
    }

    .description-text {
        font-size: 0.9em;
        color: #ddd;
        margin-top: 5px;
        text-align: center;
        line-height: 1.3;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .select-button {
      background-color: #6050ae; color: #fff; border: none; padding: 10px 15px;
      cursor: pointer; width: 100%;

      display: flex; justify-content: center; align-items: center;
      margin-top: auto;
      flex-shrink: 0;
    }
    .select-button:hover:not(:disabled) { background-color: #7763c8; }

    .selected .select-button { background-color: #207565; cursor: default; }
    .locked .select-button { background-color: #584e7d; cursor: not-allowed; }
  `;

  static properties = {
    characterId: { type: String },
    keybinds: { type: Object },
    progress: { type: Number },
    idleSprite: { type: Object },
    isLocked: { type: Boolean },
    isSelected: { type: Boolean },
    fontRenderer: { type: Object },
  };

  constructor() {
    super();
    this.animationFrameId = null;
    this.animState = { frame: 0, timer: 0, lastTime: 0 };
  }

  connectedCallback() {
    super.connectedCallback();
    this.animationFrameId = requestAnimationFrame(this._animatePreview);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  _animatePreview = (timestamp) => {
    const canvas = this.shadowRoot.querySelector('.char-canvas');
    if (!canvas || !this.idleSprite) {
      this.animationFrameId = requestAnimationFrame(this._animatePreview);
      return;
    };

    if (this.animState.lastTime === 0) this.animState.lastTime = timestamp;
    
    const deltaTime = (timestamp - this.animState.lastTime) / 1000;
    this.animState.lastTime = timestamp;
    this.animState.timer += deltaTime;

    const animationSpeed = 0.08, frameCount = 11;
    const frameWidth = this.idleSprite.width / frameCount;

    if (this.animState.timer >= animationSpeed) {
      this.animState.timer = 0;
      this.animState.frame = (this.animState.frame + 1) % frameCount;
      
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        this.idleSprite,
        this.animState.frame * frameWidth, 0, frameWidth, this.idleSprite.height,
        0, 0, canvas.width, canvas.height
      );
    }
    this.animationFrameId = requestAnimationFrame(this._animatePreview);
  }
  
  _handleSelect() {
      if (this.isLocked || this.isSelected) return;
      this.dispatchEvent(new CustomEvent('character-selected', {
          detail: { characterId: this.characterId },
          bubbles: true,
          composed: true
      }));
  }

  render() {
    const config = characterConfig[this.characterId];
    const classes = `character-card ${this.isLocked ? 'locked' : ''} ${this.isSelected ? 'selected' : ''}`;
    const buttonText = this.isLocked ? 'Locked' : (this.isSelected ? 'Selected' : 'Select');

    return html`
      <div class=${classes}>
        <canvas class="char-canvas" width="64" height="64"></canvas>
        <div class="char-name-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} .text=${config.name} scale="2"></bitmap-text>
        </div>
        <div class="char-unlock-container">
          ${this.isLocked 
            ? html`
                <bitmap-text .fontRenderer=${this.fontRenderer} text=${config.challenge || "Levels completed"} scale="1.4" color="#ccc"></bitmap-text>
                <bitmap-text .fontRenderer=${this.fontRenderer} text="${this.progress} / ${config.unlockRequirement}" scale="1.5" color="#ccc"></bitmap-text>
              `
            : html`
                <div class="description-text">${config.description.replace('{charge}', formatKeyForDisplay(this.keybinds?.charge ?? 's'))}</div>
            `
          }
        </div>
        <button class="select-button" @click=${this._handleSelect} ?disabled=${this.isLocked || this.isSelected}>
          <bitmap-text .fontRenderer=${this.fontRenderer} .text=${buttonText} scale="1.8"></bitmap-text>
        </button>
      </div>
    `;
  }
}

customElements.define('character-card', CharacterCard);