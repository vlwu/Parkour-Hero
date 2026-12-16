import { characterConfig } from '../../entities/level-definitions.js';
import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { formatTime } from '../ui-utils.js';
import { eventBus } from '../../utils/event-bus.js';
import './bitmap-text.js';
import './animated-sprite-card.js';

export class LevelCompleteModal extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 500px;
    }
    .title-container { display: flex; justify-content: center; margin-bottom: 25px; }

    .coin-display {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      background: rgba(0,0,0,0.4); padding: 8px 15px;
      border: 2px solid #ffcf69; margin: 0 auto 20px auto; width: fit-content;
    }

    .new-record {
      margin-bottom: 10px;
    }

    .stats-container {
      display: flex; flex-direction: column; align-items: center;
      gap: 12px; margin-bottom: 25px; padding: 15px;
      background-color: #211e3b;
    }

    .hero-unlock {
      display: flex; align-items: center; justify-content: space-evenly;
      flex-wrap: wrap; padding: 6px; margin-bottom: 12px;
      background: #211e3b; border: 2px solid #ffbd69;
    }
    .equip-btn {
        background-color: #207565;
        border: 2px solid #278978;
        color: white;
        padding: 5px 15px;
        cursor: pointer;
        font-family: inherit;
        font-weight: bold;
    }
    .equip-btn:hover:not(:disabled) { background-color: #278978; }
    .equip-btn:disabled {
        background-color: #443c68;
        border-color: #584e7d;
        cursor: default;
        opacity: 0.8;
    }

  `];

  static properties = {
    stats: { type: Object },
    hasNextLevel: { type: Boolean },
    hasPreviousLevel: { type: Boolean },
    fontRenderer: { type: Object },
    equippedId: { state: true },
    assets: { type: Object }
  };

  constructor() {
    super();
    this.equippedId = null;
  }

  _dispatch(eventName) {
    this.dispatchEvent(new CustomEvent(eventName));
  }

  _handleEquip(id) {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    eventBus.publish('characterUpdated', id);
    this.equippedId = id;
  }

  render() {
    if (!this.stats) return html``;

    return html`
      <div class="modal-overlay">
        <div class="modal-content">
          <div class="title-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Level Complete!" scale="3" outlineColor="black" outlineWidth="2"></bitmap-text>
          </div>

          <div class="coin-display">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="+" scale="2" color="#2ecc71"></bitmap-text>
            <animated-sprite-card bare scaleToFit style="width:32px; height:32px;" .sprite=${this.assets?.coin_icon} .frameCount=${14} .frameSpeed=${0.05}></animated-sprite-card>
            <bitmap-text .fontRenderer=${this.fontRenderer} text="${this.stats.fruitsCollected || 0}" scale="2" color="#f1c40f"></bitmap-text>
          </div>

          <div class="stats-container">
            ${this.stats.isNewRecord ? html`
              <div class="new-record">
                <bitmap-text .fontRenderer=${this.fontRenderer} text="New Record!" scale="2" color="#FFD700"></bitmap-text>
              </div>
            ` : ''}
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Deaths: ${this.stats.deaths}" scale="1.8"></bitmap-text>
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Time: ${formatTime(this.stats.time)}" scale="1.8"></bitmap-text>
          </div>
          
          ${this.stats.unlockedHeroes?.map(id => html`
            <div class="hero-unlock">
              <animated-sprite-card bare scaleToFit style="width:48px; height:48px;" .sprite=${this.assets.characters[id].playerIdle} .frameCount=${11} .frameSpeed=${0.08}></animated-sprite-card>
              <bitmap-text .fontRenderer=${this.fontRenderer} text="${characterConfig[id].name} Unlocked!" scale="1.5" color="#FFD700"></bitmap-text>
              <button class="equip-btn" ?disabled=${this.equippedId === id} @click=${() => this._handleEquip(id)}>
                ${this.equippedId === id ? 'Equipped!' : 'Equip'}
              </button>
            </div>
          `)}

          <div class="button-container">
            <button class="modal-image-button" title="Previous Level" ?disabled=${!this.hasPreviousLevel} @click=${() => this._dispatch('previous-level')}>
              <img src="/assets/Menu/Buttons/Previous.png" alt="Previous">
            </button>
            <button class="modal-image-button" title="Restart Level" @click=${() => this._dispatch('restart-level')}>
              <img src="/assets/Menu/Buttons/Restart.png" alt="Restart">
            </button>
            ${this.hasNextLevel ? html`
            <button class="modal-image-button" title="Next Level" @click=${() => this._dispatch('next-level')}>
              <img src="/assets/Menu/Buttons/Next.png" alt="Next">
            </button>
            ` : ''}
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

customElements.define('level-complete-modal', LevelCompleteModal);