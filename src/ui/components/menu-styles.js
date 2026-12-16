import { css } from 'lit';

export const menuStyles = css`
  :host {
    color: #fff4dd;
    font-family: 'Segoe UI', sans-serif;
    image-rendering: pixelated;
    scrollbar-color: #9b89bf #19182e;
    scrollbar-width: thin;
  }
  .modal-overlay {
    position: absolute;
    inset: 0;
    z-index: 400;
    background: #100f27a8;
    display: grid;
    place-items: center;
    grid-template-columns: 100%;
    grid-template-rows: 100%;
  }
  .modal-content {
    zoom: min(1, calc(var(--menu-scale) * 1.25));
    box-sizing: border-box;
    position: relative;
    width: 94%;
    max-height: calc(100% - 44px);
    overflow: auto;
    padding: 26px;
    background: #302c50;
    border: 4px solid #ffbd69;
    box-shadow: 0 0 0 5px #17152e, 0 9px #17152e, inset 0 4px #66577e, inset 0 -5px #211d3d;
    text-align: center;
  }
  .title-container, .header { filter: drop-shadow(0 3px #17152e); }
  .close-button {
    position: absolute;
    top: 15px;
    right: 15px;
    z-index: 10;
    width: 32px;
    height: 34px;
    background: transparent url('/assets/Menu/Buttons/Close.png') center / contain no-repeat;
    border: none;
    cursor: pointer;
  }
  button:focus-visible { outline: 3px solid #ffdc7c; outline-offset: 2px; }
  :is(.close-button, .modal-image-button):hover:not(:disabled) { transform: translateY(-3px); }
  :is(.action-button, .footer-button, .exit-button, .shop-button, .buy-button, .select-button, .toggle-button, .equip-btn) {
    box-shadow: inset 0 3px #ffffff38, inset 0 -3px #16132c40, 0 3px #15132e;
  }
  button:active:not(:disabled) { transform: translateY(2px); }
  .section, .settings-section, .level-section-menu, .level-section-stats, .stats-container {
    box-shadow: inset 0 3px #17152e;
  }
  .button-container { display: flex; justify-content: center; gap: 15px; }
  .modal-image-button {
    background: transparent; border: none; padding: 0;
    cursor: pointer; width: 48px; height: 48px;
  }
  .modal-image-button:disabled { cursor: not-allowed; filter: grayscale(1); opacity: 0.6; }
  .modal-image-button img { width: 100%; height: 100%; }
  .exit-button-container {
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid #443c68;
  }
  .exit-button {
    background-color: #aa4055;
    color: #fff;
    border: 2px solid #c24d56;
    padding: 10px 20px;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    box-sizing: border-box;
  }
  .exit-button:hover { background-color: #c24d56; }
`;
