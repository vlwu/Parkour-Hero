import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { formatTime } from '../ui-utils.js';
import './bitmap-text.js';
import './animated-sprite-card.js';

export class PauseModal extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 500px;
    }
    .title-container {
      margin: 0 0 10px 0;
      display: flex;
      justify-content: center;
    }
    .subtitle-container {
      margin: 0 0 20px 0;
      display: flex;
      justify-content: center;
    }
    .coin-display {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      background: rgba(0,0,0,0.4); padding: 8px 15px;
      border: 2px solid #ffcf69; margin: 0 auto 20px auto; width: fit-content;
    }
    .stats-container {
        display: flex; flex-direction: column; align-items: center;
        gap: 12px; margin-bottom: 25px; padding: 15px;
        background-color: #211e3b;
    }

  `];

  static properties = {
    stats: { type: Object },
    fontRenderer: { type: Object },
    assets: { type: Object },
  };

  constructor() {
    super();
    this.stats = { collectedFruits: 0, totalFruits: 0, deathCount: 0, levelTime: 0, fruitCoins: 0 };
  }

  _dispatch(eventName) {
    this.dispatchEvent(new CustomEvent(eventName, { bubbles: true, composed: true }));
  }
  
  _dispatchOpen(modalName) {
      this.dispatchEvent(new CustomEvent('open-modal', { detail: { modal: modalName }, bubbles: true, composed: true }));
  }

  render() {
    return html`
      <div class="modal-overlay">
        <div class="modal-content">
          <div class="title-container">
            <bitmap-text
              .fontRenderer=${this.fontRenderer}
              text="Game Paused"
              scale="3"
              outlineColor="black"
              outlineWidth="2"
            ></bitmap-text>
          </div>

          <div class="subtitle-container">
            <bitmap-text
                .fontRenderer=${this.fontRenderer}
                text="Press ESC to resume"
                scale="1.5"
                color="#ccc"
              ></bitmap-text>
          </div>

          <div class="coin-display">
            <animated-sprite-card bare scaleToFit style="width:32px; height:32px;" .sprite=${this.assets?.coin_icon} .frameCount=${14} .frameSpeed=${0.05}></animated-sprite-card>
            <bitmap-text .fontRenderer=${this.fontRenderer} text="${this.stats.fruitCoins || 0}" scale="2" color="#f1c40f"></bitmap-text>
          </div>

          <div class="stats-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Fruits: ${this.stats.collectedFruits}/${this.stats.totalFruits}" scale="1.8"></bitmap-text>
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Deaths: ${this.stats.deathCount}" scale="1.8"></bitmap-text>
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Time: ${formatTime(this.stats.levelTime)}" scale="1.8"></bitmap-text>
          </div>

          <div class="button-container">
            <button class="modal-image-button" title="Levels Menu" @click=${() => this._dispatchOpen('levels')}>
              <img src="/assets/Menu/Buttons/Levels.png" alt="Levels">
            </button>
            <button class="modal-image-button" title="Restart" @click=${() => this._dispatch('restart-level')}>
              <img src="/assets/Menu/Buttons/Restart.png" alt="Restart">
            </button>
            <button class="modal-image-button" title="Resume" @click=${() => this._dispatch('resume-game')}>
              <img src="/assets/Menu/Buttons/Play.png" alt="Resume">
            </button>
          </div>
          
          <div class="button-container" style="margin-top: 15px;">
            <button class="modal-image-button" title="Character Selection" @click=${() => this._dispatchOpen('character')}>
              <img src="/assets/Menu/Buttons/Character.png" alt="Character">
            </button>
            <button class="modal-image-button" title="Cosmetics Shop" @click=${() => this._dispatchOpen('shop')}>
              <img src="/assets/Menu/Buttons/Shop.png" alt="Shop">
            </button>
            <button class="modal-image-button" title="Settings" @click=${() => this._dispatchOpen('settings')}>
              <img src="/assets/Menu/Buttons/Settings.png" alt="Settings">
            </button>
            <button class="modal-image-button" title="How to Play" @click=${() => this._dispatchOpen('info')}>
              <img src="/assets/Menu/Buttons/Info.png" alt="Info">
            </button>
          </div>

          <div class="exit-button-container">
            <button class="exit-button" @click=${() => this._dispatch('exit-to-menu')}>
              <bitmap-text .fontRenderer=${this.fontRenderer} text="Exit to Main Menu" scale="1.8"></bitmap-text>
            </button>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('pause-modal', PauseModal);