import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { characterConfig } from '../../entities/level-definitions.js';
import { eventBus } from '../../utils/event-bus.js';
import './bitmap-text.js';
import './character-card.js';

export class CharacterUnlockModal extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 450px;
      display: flex; flex-direction: column; align-items: center;
    }
    .title-container { margin-bottom: 20px; }
    .card-container {
        width: 100%;
        margin-bottom: 20px;
    }
    .footer-actions {
        display: flex; gap: 15px; width: 100%; justify-content: center;
    }
    .action-button {
      background-color: #6050ae; color: #fff; border: 2px solid #7763c8;
      padding: 10px 20px; cursor: pointer;
      font-size: 1.2em; font-weight: bold;
    }
    .action-button:hover { background-color: #7763c8; }

    .equip-button {
        background-color: #207565; border-color: #278978;
    }
    .equip-button:hover { background-color: #278978; }
  `];

  static properties = {
    characterId: { type: String },
    assets: { type: Object },
    fontRenderer: { type: Object },
  };

  _handleEquip() {
      eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
      eventBus.publish('characterUpdated', this.characterId);
      this._handleClose();
  }

  _handleClose() {
      eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
      this.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, composed: true }));
  }

  render() {
    if (!this.characterId || !this.assets || !this.fontRenderer) return html``;

    const charSprite = this.assets.characters[this.characterId]?.playerIdle;

    return html`
      <div class="modal-overlay">
        <div class="modal-content">
          <div class="title-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="New Hero Unlocked!" scale="3" color="#FFD700" outlineColor="black" outlineWidth="2"></bitmap-text>
          </div>
          
          <div class="card-container">
             <character-card
                .characterId=${this.characterId}
                .idleSprite=${charSprite}
                .isLocked=${false}
                .isSelected=${false}
                .fontRenderer=${this.fontRenderer}
             ></character-card>
          </div>

          <div class="footer-actions">
            <button class="action-button equip-button" @click=${this._handleEquip}>Equip</button>
            <button class="action-button" @click=${this._handleClose}>Close</button>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('character-unlock-modal', CharacterUnlockModal);