import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { formatKeyForDisplay } from '../ui-utils.js';
import { eventBus } from '../../utils/event-bus.js';
import './bitmap-text.js';

export class InfoModal extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 600px;
      display: flex; flex-direction: column;
    }
    .scrollable-content {
        flex-grow: 1;
        overflow-y: auto;
        padding-right: 15px; /* For scrollbar */
        margin-right: -15px; /* For scrollbar */
    }
    .title-container, .subtitle-container {
        display: flex;
        justify-content: center;
        margin-bottom: 10px;
    }
    .subtitle-container {
        border-bottom: 2px solid #584e7d;
        padding-bottom: 10px;
        margin-bottom: 20px;
    }
    .settings-section { padding: 20px; background-color: #211e3b; border: 1px solid #443c68; margin-bottom: 20px; }
    .how-to-play p { line-height: 1.6; margin-bottom: 20px; text-align: left; }
    .keybind-list { display: flex; flex-direction: column; gap: 15px; }
    .keybind-item {
        display: flex; justify-content: space-between; align-items: center;
        background-color: #443c68; padding: 12px 15px;
    }
    .keybind-item label { text-align: left; flex-grow: 1; }
    .key-display-container { display: flex; gap: 5px; align-items: center; }
    .key-display {
      background-color: #584e7d; color: #fff; border: 1px solid #8576aa;
      text-align: center;
      min-width: 20px;

      display: flex;
      justify-content: center;
      align-items: center;
      padding: 5px 8px;
    }
    .footer-actions {
        flex-shrink: 0;
        padding-top: 20px;
        display: flex;
        justify-content: center;
        align-items: center;
        border-top: 1px solid #211e3b;
    }
    .footer-button {
      background-color: #6050ae; color: #fff; border: 2px solid #7763c8;
      padding: 10px 20px; cursor: pointer;
      display: flex; justify-content: center; align-items: center;
    }
    .footer-button:hover {
      background-color: #7763c8;
    }

  `];

  static properties = {
    keybinds: { type: Object },
    fontRenderer: { type: Object },
  };

  _dispatchClose() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    this.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, composed: true }));
  }

  _openEnemyCatalogue() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    eventBus.publish('ui_button_clicked', { buttonId: 'enemy-catalogue' });
  }

  render() {
    if (!this.keybinds) return html``;

    return html`
      <div class="modal-overlay" @click=${this._dispatchClose}>
        <div class="modal-content" @click=${e => e.stopPropagation()}>
          <button class="close-button" aria-label="Close" @click=${this._dispatchClose}></button>

          <div class="title-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Info Section" scale="3" outlineColor="black" outlineWidth="2"></bitmap-text>
          </div>

          <div class="scrollable-content">
            <div class="settings-section">
              <div class="subtitle-container">
                  <bitmap-text .fontRenderer=${this.fontRenderer} text="How to Play" scale="2"></bitmap-text>
              </div>

              <div class="how-to-play">
                <p>Use the controls to navigate the world, collect all the fruit, and reach the trophy!</p>
                <p>You can also jump off of most walls! While in the air, move against a wall to slide down it, then press the jump key again to wall jump away.</p>
                <p>Beware of traps and enemies—an unknown world is full of hidden dangers.</p>
                <p><strong>Note:</strong> You cannot cling to special surfaces like sand, mud, or ice.</p>
                <div class="keybind-list">

                  <div class="keybind-item">
                    <label>Move Left / Right:</label>
                    <div class="key-display-container">
                      <div class="key-display">
                          <bitmap-text .fontRenderer=${this.fontRenderer} text=${formatKeyForDisplay(this.keybinds.moveLeft)} scale="1.5"></bitmap-text>
                      </div>
                      <span>/</span>
                      <div class="key-display">
                          <bitmap-text .fontRenderer=${this.fontRenderer} text=${formatKeyForDisplay(this.keybinds.moveRight)} scale="1.5"></bitmap-text>
                      </div>
                    </div>
                  </div>

                  <div class="keybind-item">
                    <label>Jump / Double Jump / Wall Jump:</label>
                    <div class="key-display">
                      <bitmap-text .fontRenderer=${this.fontRenderer} text=${formatKeyForDisplay(this.keybinds.jump)} scale="1.5"></bitmap-text>
                    </div>
                  </div>

                  <div class="keybind-item">
                    <label>Dash:</label>
                    <div class="key-display">
                      <bitmap-text .fontRenderer=${this.fontRenderer} text=${formatKeyForDisplay(this.keybinds.dash)} scale="1.5"></bitmap-text>
                    </div>
                  </div>

                  <div class="keybind-item">
                    <label>Pause Game:</label>
                    <div class="key-display">
                      <bitmap-text .fontRenderer=${this.fontRenderer} text="ESC" scale="1.5"></bitmap-text>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

          <div class="footer-actions">
            <button class="footer-button" @click=${this._openEnemyCatalogue}>
                <bitmap-text .fontRenderer=${this.fontRenderer} text="Enemy Behavior" scale="1.8"></bitmap-text>
            </button>
          </div>

        </div>
      </div>
    `;
  }
}

customElements.define('info-modal', InfoModal);