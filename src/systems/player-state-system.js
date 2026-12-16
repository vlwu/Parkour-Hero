import { PLAYER_CONSTANTS, EVENTS, COSMETICS } from '../utils/constants.js';
import { eventBus } from '../utils/event-bus.js';
import { PlayerControlledComponent } from '../components/PlayerControlledComponent.js';
import { PositionComponent } from '../components/PositionComponent.js';
import { VelocityComponent } from '../components/VelocityComponent.js';
import { CollisionComponent } from '../components/CollisionComponent.js';
import { RenderableComponent } from '../components/RenderableComponent.js';
import { InputComponent } from '../components/InputComponent.js';
import { StateComponent } from '../components/StateComponent.js';
import { CharacterComponent } from '../components/CharacterComponent.js';
import { AuraComponent } from '../components/AuraComponent.js';

import { SpawnState } from '../states/player/SpawnState.js';
import { IdleState } from '../states/player/IdleState.js';
import { JumpState } from '../states/player/JumpState.js';
import { DoubleJumpState } from '../states/player/DoubleJumpState.js';
import { DashState } from '../states/player/DashState.js';
import { HitState } from '../states/player/HitState.js';

export class PlayerStateSystem {
    constructor() {
        eventBus.subscribe('playerTookDamage', (e) => this.handleDamageTaken(e));
        eventBus.subscribe('playerRespawned', () => {
            this.clearDamageEvents();
            this.clearKnockbackEvents();
            this.clearStompEvents();
        });
        eventBus.subscribe('playerKnockback', (e) => this.handleKnockback(e));
        eventBus.subscribe('enemyStomped', (e) => this.handleEnemyStomped(e));

        this.damageEvents = [];
        this.knockbackEvents = [];
        this.stompEvents = [];
    }

    clearDamageEvents() { this.damageEvents = []; }
    clearKnockbackEvents() { this.knockbackEvents = []; }
    clearStompEvents() { this.stompEvents = []; }

    handleDamageTaken(event) { this.damageEvents.push(event); }
    handleKnockback(event) { this.knockbackEvents.push(event); }
    handleEnemyStomped(event) { this.stompEvents.push(event); }

    _transitionTo(entityId, newState, entityManager) {
        const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
        if (ctrl.currentState) {
            if (ctrl.chargeDuration && entityManager.getComponent(entityId, StateComponent).currentState === 'fall'
                && entityManager.getComponent(entityId, CollisionComponent).isGrounded) {
                const land = PLAYER_CONSTANTS.ANIMATIONS.land;
                ctrl.landingTimer = land.speed * land.frameCount;
            }
            ctrl.currentState.exit();
        }
        ctrl.currentState = newState;
        ctrl.currentState.enter();
    }

    update(dt, { entityManager, gameState }) {

        this._processDamageEvents(entityManager);
        this._processKnockbackEvents(entityManager);
        this._processStompEvents(entityManager);

        const entities = entityManager.query([ PlayerControlledComponent, StateComponent ]);

        for (const entityId of entities) {
            const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
            const vel = entityManager.getComponent(entityId, VelocityComponent);
            const col = entityManager.getComponent(entityId, CollisionComponent);
            const pos = entityManager.getComponent(entityId, PositionComponent);

            if (ctrl.jumpedFromMud && !ctrl.isInMud) {
                ctrl.jumpedFromMud = false;
            }

            if (!ctrl.currentState) {
                this._transitionTo(entityId, new SpawnState(entityId, entityManager), entityManager);
            }

            // Reset Dash Count if Grounded
            if (col.isGrounded) {
                ctrl.currentDashCount = 0;
            }

            this._updateTimers(dt, ctrl);
            this._handleGlobalInputLogic(dt, entityId, entityManager, gameState);


            if (ctrl.currentState) {
                const nextState = ctrl.currentState.update(dt);
                if (nextState) {
                    this._transitionTo(entityId, nextState, entityManager);
                }
            }

            if (ctrl.isInMud && ctrl.currentState.constructor !== IdleState) {
                this._transitionTo(entityId, new IdleState(entityId, entityManager), entityManager);
            }

            this._updateAnimation(dt, entityId, entityManager);
            this._handleJumpTrail(dt, entityId, entityManager);
            this._handleAura(dt, entityId, pos, col, ctrl, entityManager);

            // Continuous Dash trail
            if (ctrl.isDashing && gameState && gameState.equippedCosmetics) {
                ctrl.dashParticleTimer = (ctrl.dashParticleTimer || 0) + dt;
                if (ctrl.dashParticleTimer > 0.06) {
                    ctrl.dashParticleTimer = 0;
                    const renderable = entityManager.getComponent(entityId, RenderableComponent);
                    
                    const dashId = gameState.equippedCosmetics.dash;
                    const dashDef = COSMETICS.dash.find(d => d.id === dashId);
                    
                    if (dashDef && dashDef.preview && dashDef.preview.ghost) {
                        const charComp = entityManager.getComponent(entityId, CharacterComponent);
                        eventBus.publish(EVENTS.SPAWN_GHOST_TRAIL, {
                            x: pos.x,
                            y: pos.y,
                            renderable: { 
                                width: renderable.width,
                                height: renderable.height,
                                animationState: renderable.animationState,
                                animationFrame: renderable.animationFrame,
                                direction: renderable.direction,
                                rotation: renderable.rotation
                            },
                            col: { width: col.width, height: col.height },
                            charId: charComp.characterId
                        });
                    } else {
                        eventBus.publish('createParticles', { 
                            x: pos.x + col.width / 2, 
                            y: pos.y + col.height / 2, 
                            type: dashId, 
                            direction: renderable.direction 
                        });
                    }
                }
            }

            if (col.isGrounded) {
                ctrl.coyoteTimer = PLAYER_CONSTANTS.COYOTE_TIME;
            }
        }
    }
    
    _handleAura(dt, entityId, pos, col, ctrl, entityManager) {
        if (!ctrl.spawnComplete || ctrl.isSpawning || ctrl.isDespawning || ctrl.isHit || ctrl.isDead) return;
        const aura = entityManager.getComponent(entityId, AuraComponent);
        if (!aura) return;

        aura.timer += dt;
        if (aura.timer >= aura.emitRate) {
            aura.timer = 0;
            if (aura.particleType) {
                eventBus.publish('createParticles', { type: aura.particleType, x: pos.x + col.width/2, y: pos.y + col.height });
            } else if (aura.ghostTrail) {
                const renderable = entityManager.getComponent(entityId, RenderableComponent);
                const charComp = entityManager.getComponent(entityId, CharacterComponent);
                eventBus.publish(EVENTS.SPAWN_GHOST_TRAIL, {
                    x: pos.x + (Math.random() - 0.5) * 4,
                    y: pos.y + (Math.random() - 0.5) * 4,
                    vx: (Math.random() - 0.5) * 10,
                    vy: -15,
                    renderable: { 
                        width: renderable.width,
                        height: renderable.height,
                        animationState: renderable.animationState,
                        animationFrame: renderable.animationFrame,
                        direction: renderable.direction,
                        rotation: renderable.rotation
                    },
                    col: { width: col.width, height: col.height },
                    charId: charComp.characterId,
                    color: [0.1, 0.0, 0.2, 0.7],
                    maxLife: 0.5
                });
            } else if (aura.orbiting) {
                const angle1 = performance.now() / 300;
                const angle2 = angle1 + Math.PI;
                const radius = 20;
                eventBus.publish('createParticles', { type: 'orbit_node', x: pos.x + col.width/2 + Math.cos(angle1)*radius, y: pos.y + col.height/2 + Math.sin(angle1)*radius });
                eventBus.publish('createParticles', { type: 'orbit_node', x: pos.x + col.width/2 + Math.cos(angle2)*radius, y: pos.y + col.height/2 + Math.sin(angle2)*radius });
            } else if (aura.bubbleShield) {
                eventBus.publish('createParticles', { type: 'bubble_shield_base', x: pos.x + col.width/2, y: pos.y + col.height/2 });
                const vel = entityManager.getComponent(entityId, VelocityComponent);
                if (vel && Math.abs(vel.vx) > 100 && Math.random() < 0.5) {
                    eventBus.publish('createParticles', { type: 'bubble_trail', x: pos.x + col.width/2, y: pos.y + col.height/2 });
                }
            } else if (aura.radiantGlow) {
                eventBus.publish('createParticles', { type: 'radiant_ray', x: pos.x + col.width/2, y: pos.y + col.height/2 });
            }
        }
    }

    _processDamageEvents(entityManager) {
        if (this.damageEvents.length === 0) return;
        const entities = entityManager.query([PlayerControlledComponent]);
        for (const entityId of entities) {
            const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
            if (ctrl.isHit || ctrl.isSpawning) continue;

            ctrl.isHit = true;
            ctrl.hitStunTimer = PLAYER_CONSTANTS.HIT_STUN_DURATION;
            this._transitionTo(entityId, new HitState(entityId, entityManager), entityManager);
            eventBus.publish('playSound', { key: 'hit', volume: 0.5, channel: 'SFX' });
        }
        this.damageEvents = [];
    }

    _processKnockbackEvents(entityManager) {
        if (this.knockbackEvents.length === 0) return;
        for (const event of this.knockbackEvents) {
            const { entityId, vx, vy } = event;
            const vel = entityManager.getComponent(entityId, VelocityComponent);
            if (vel) {
                vel.vx = vx;
                vel.vy = vy;
            }
        }
        this.knockbackEvents = [];
    }

    _processStompEvents(entityManager) {
        if (this.stompEvents.length === 0) return;
        const entities = entityManager.query([PlayerControlledComponent, VelocityComponent]);
        for (const event of this.stompEvents) {
            for (const entityId of entities) {
                const vel = entityManager.getComponent(entityId, VelocityComponent);
                const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
                vel.vy = -event.stompBounceVelocity;
                ctrl.jumpCount = 1;
                // Reset dashes on stomp
                ctrl.currentDashCount = 0;
            }
        }
        this.stompEvents = [];
    }

    _updateTimers(dt, ctrl) {
        if (ctrl.jumpBufferTimer > 0) ctrl.jumpBufferTimer -= dt;
        if (ctrl.coyoteTimer > 0) ctrl.coyoteTimer -= dt;
        if (ctrl.dashCooldownTimer > 0) ctrl.dashCooldownTimer -= dt;

        if (ctrl.isHit) {
            ctrl.hitStunTimer -= dt;
            if (ctrl.hitStunTimer <= 0) ctrl.isHit = false;
        }

        if (ctrl.isDashing) {
            ctrl.dashTimer -= dt;
            if (ctrl.dashTimer <= 0) ctrl.isDashing = false;
        }
    }

    _handleGlobalInputLogic(dt, entityId, entityManager, gameState) {
        const input = entityManager.getComponent(entityId, InputComponent);
        const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
        const renderable = entityManager.getComponent(entityId, RenderableComponent);
        const vel = entityManager.getComponent(entityId, VelocityComponent);
        const col = entityManager.getComponent(entityId, CollisionComponent);
        const pos = entityManager.getComponent(entityId, PositionComponent);
        const state = entityManager.getComponent(entityId, StateComponent);

        if (ctrl.chargeDuration) {
            const canCharge = input.charge && col.isGrounded && !ctrl.isInMud && !ctrl.inputLocked
                && !ctrl.isHit && !ctrl.needsRespawn && !input.dashPressedThisFrame
                && (state.currentState === 'idle' || state.currentState === 'run');
            const wasFull = ctrl.charge === 1;
            ctrl.charge = canCharge ? Math.min(1, ctrl.charge + dt / ctrl.chargeDuration) : 0;
            if (ctrl.charge === 1) {
                const x = pos.x + col.width / 2;
                const y = pos.y + col.height / 2;
                if (!wasFull) ctrl.chargeSparkTimer = 0;
                ctrl.chargeSparkTimer -= dt;
                if (ctrl.chargeSparkTimer <= 0) {
                    ctrl.chargeSparkTimer = 0.14;
                    for (const side of [-1, 1]) {
                        eventBus.publish('createParticles', { x: x + side * 13, y: y + 6, type: 'bolt_charge' });
                    }
                }
            }
        }

        if (state.currentState === 'spawn' || state.currentState === 'despawn' || state.currentState === 'hit' || ctrl.inputLocked || ctrl.needsRespawn) {
            return;
        }

        if (ctrl.isInMud) {
            input.moveLeft = false;
            input.moveRight = false;
            if (input.jumpPressedThisFrame) {
                vel.vy = -ctrl.jumpForce;
                ctrl.jumpCount = 1;
                ctrl.isInMud = false;
                ctrl.jumpedFromMud = true;
                eventBus.publish('playSound', { key: 'jump', volume: 0.8, channel: 'SFX' });
                this._transitionTo(entityId, new JumpState(entityId, entityManager), entityManager);
            }
            return;
        }

        if (ctrl.jumpedFromMud) {
            input.moveLeft = false;
            input.moveRight = false;
        }

        if (!ctrl.isDashing && state.currentState !== 'cling') {
            if (input.moveLeft) {
                renderable.direction = 'left';
            } else if (input.moveRight) {
                renderable.direction = 'right';
            }
        }

        if (state.currentState === 'dash') {
            return;
        }

        if (!ctrl.vLock) {
            // Holding glide through a landing must not queue another jump.
            if (ctrl.glideSpeed ? input.jumpPressedThisFrame : input.jump) {
                ctrl.jumpBufferTimer = PLAYER_CONSTANTS.JUMP_BUFFER_TIME;
            }

            const justPressedJump = input.jumpPressedThisFrame;

            if (ctrl.jumpBufferTimer > 0 && (col.isGrounded || ctrl.coyoteTimer > 0) && ctrl.jumpCount === 0) {
                // Jump height scales with the square of launch speed.
                vel.vy = -ctrl.jumpForce * Math.sqrt(1 + ctrl.charge);
                if (ctrl.charge > 0) {
                    ctrl.launchTrailTime = 0.08 + ctrl.charge * 0.18;
                    ctrl.jumpParticleTimer = 0;
                    eventBus.publish(EVENTS.CAMERA_SHAKE_REQUESTED, {
                        intensity: 2 + 4 * ctrl.charge, duration: 0.06 + 0.08 * ctrl.charge
                    });
                    eventBus.publish('createParticles', {
                        x: pos.x + col.width / 2, y: pos.y + col.height - 4, type: 'bolt_launch'
                    });
                }
                const charge = ctrl.charge;
                ctrl.charge = 0;
                ctrl.jumpCount = 1;
                ctrl.jumpBufferTimer = 0;
                ctrl.coyoteTimer = 0;
                eventBus.publish('playSound', {
                    key: charge > 0 ? 'bolt_jump' : 'jump',
                    playbackRate: charge > 0 ? 0.85 + 0.15 * charge : 1,
                    channel: 'SFX'
                });
                this._transitionTo(entityId, new JumpState(entityId, entityManager), entityManager);
            } else if (justPressedJump && col.isAgainstWall && !col.isGrounded) {
                // Wall Jump
                vel.vx = (renderable.direction === 'left' ? 1 : -1) * ctrl.speed;
                renderable.direction = renderable.direction === 'left' ? 'right' : 'left';
                vel.vy = -ctrl.jumpForce;
                // Wall jump doesn't consume multi-jump counters if standard wall jump
                ctrl.jumpCount = 1; 
                this._transitionTo(entityId, new JumpState(entityId, entityManager), entityManager);
                eventBus.publish('playSound', { key: 'jump', volume: 0.8, channel: 'SFX' });
            } else if (justPressedJump && ctrl.jumpCount > 0 && ctrl.jumpCount < ctrl.maxJumps && !col.isGrounded && !col.isAgainstWall) {
                // Multi Jump (Double/Triple)
                vel.vy = -ctrl.jumpForce;
                ctrl.jumpCount++;
                ctrl.jumpBufferTimer = 0;
                eventBus.publish('playSound', { key: 'double_jump', volume: 0.6, channel: 'SFX' });
                eventBus.publish('createParticles', { x: pos.x + col.width / 2, y: pos.y + col.height, type: 'double_jump' });
                this._transitionTo(entityId, new DoubleJumpState(entityId, entityManager), entityManager);
            }
        }
        ctrl.vLock = false;

        // Multi Dash Logic
        if (input.dashPressedThisFrame && ctrl.dashCooldownTimer <= 0 && ctrl.currentDashCount < ctrl.maxDashes) {
            ctrl.isDashing = true;
            ctrl.currentDashCount++;
            ctrl.dashTimer = ctrl.dashDuration;
            vel.vx = renderable.direction === 'right' ? ctrl.dashSpeed : -ctrl.dashSpeed;
            vel.vy = 0;
            ctrl.dashCooldownTimer = PLAYER_CONSTANTS.DASH_COOLDOWN * ctrl.dashCooldownMult;
            eventBus.publish('playSound', { key: 'dash', volume: 0.7, channel: 'SFX' });
            
            const dashType = gameState.equippedCosmetics ? gameState.equippedCosmetics.dash : 'default_dash';
            const dashDef = COSMETICS.dash.find(d => d.id === dashType);
            
            if (!(dashDef && dashDef.preview && dashDef.preview.ghost)) {
                eventBus.publish('createParticles', { x: pos.x + col.width / 2, y: pos.y + col.height / 2, type: dashType, direction: renderable.direction });
            }
            
            this._transitionTo(entityId, new DashState(entityId, entityManager), entityManager);
        }

        if (input.quickRespawnPressedThisFrame) {
            eventBus.publish(EVENTS.QUICK_RESPAWN_REQUESTED);
        }
    }

    _handleJumpTrail(dt, entityId, entityManager) {
        const state = entityManager.getComponent(entityId, StateComponent);
        const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);
        const pos = entityManager.getComponent(entityId, PositionComponent);
        const col = entityManager.getComponent(entityId, CollisionComponent);

        if (state.currentState === 'jump' && ctrl.jumpCount === 1) {
            ctrl.jumpParticleTimer -= dt;
            if (ctrl.jumpParticleTimer <= 0) {
                const boosted = ctrl.launchTrailTime > 0;
                ctrl.jumpParticleTimer = boosted ? 0.025 : 0.05;
                eventBus.publish('createParticles', {
                    x: pos.x + col.width / 2, y: pos.y + col.height,
                    type: boosted ? 'bolt_trail' : 'jump_trail'
                });
            }
            ctrl.launchTrailTime = Math.max(0, ctrl.launchTrailTime - dt);
        } else {
            ctrl.launchTrailTime = 0;
            ctrl.jumpParticleTimer = 0;
        }
    }

    _updateAnimation(dt, entityId, entityManager) {
        const renderable = entityManager.getComponent(entityId, RenderableComponent);
        const ctrl = entityManager.getComponent(entityId, PlayerControlledComponent);

        if (ctrl.glideSpeed || ctrl.chargeDuration) {
            const state = entityManager.getComponent(entityId, StateComponent).currentState;
            const input = entityManager.getComponent(entityId, InputComponent);
            ctrl.isGliding = Boolean(ctrl.glideSpeed && state === 'fall' && input.jump && !ctrl.inputLocked
                && entityManager.getComponent(entityId, VelocityComponent).vy >= 0);
            const grounded = state === 'idle' || state === 'run';
            const charge = ctrl.charge > 0 && grounded;
            if (!grounded || charge) ctrl.landingTimer = 0;
            let animation = state;
            if (ctrl.isGliding) animation = 'glide';
            if (charge) animation = 'charge';
            if (ctrl.landingTimer > 0) {
                animation = 'land';
                ctrl.landingTimer -= dt;
            }
            if (animation !== renderable.animationState) {
                renderable.animationState = animation;
                renderable.animationFrame = 0;
                renderable.animationTimer = 0;
            }
            if (charge) {
                renderable.animationFrame = Math.floor(ctrl.charge * (PLAYER_CONSTANTS.ANIMATIONS.charge.frameCount - 1));
                return;
            }
        }

        renderable.animationTimer += dt;
        const stateName = renderable.animationState;
        const animDef = PLAYER_CONSTANTS.ANIMATIONS[stateName];
        if (!animDef) return;

        if (renderable.animationTimer < animDef.speed) return;

        renderable.animationTimer -= animDef.speed;
        renderable.animationFrame++;

        if (stateName === 'spawn' || stateName === 'despawn' || stateName === 'hit') {
            if (renderable.animationFrame >= animDef.frameCount) {
                renderable.animationFrame = animDef.frameCount - 1;
                if (stateName === 'spawn') {
                    ctrl.isSpawning = false;
                    ctrl.spawnComplete = true;
                    renderable.width = PLAYER_CONSTANTS.SPRITE_WIDTH;
                    renderable.height = PLAYER_CONSTANTS.SPRITE_HEIGHT;
                    eventBus.publish('playSound', { key: 'spawned', volume: 0.8, channel: 'SFX' });
                }
                if (stateName === 'despawn') {
                    ctrl.despawnAnimationFinished = true;
                }
            }
        } else {
            renderable.animationFrame %= animDef.frameCount;
        }
    }
}