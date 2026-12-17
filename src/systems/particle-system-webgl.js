import { eventBus } from '../utils/event-bus.js';
import { TextureAtlas } from '../core/gl-utils.js';
import vertexShaderSource from '../shaders/particle.vert?raw';
import fragmentShaderSource from '../shaders/particle.frag?raw';
import { PARTICLE_CONFIGS } from '../utils/constants.js';
import { cosmeticEffects } from './cosmetic-effects.js';

export class ParticleSystemWebGL {
    constructor(gl, assets) {
        this.gl = gl;
        this.assets = assets;

        this.activeParticles = [];
        this.inactivePool = [];
        this.poolSize = 1000;
        this.pixelData = new Float32Array(this.poolSize * 13);

        for (let i = 0; i < this.poolSize; i++) {
            this.inactivePool.push({});
        }

        this.program = null;
        this.uniformLocations = {};
        this.quadBuffer = null;
        this.texCoordBuffer = null;
        this.particleBuffer = null;
        this.vao = null;
        this.textures = {};

        this._setupWebGLResources();
        this.syncTextures();

        eventBus.subscribe('createParticles', (data) => this.create(data));
        eventBus.subscribe('resetEffects', () => this.reset());
    }

    _compileShader(source, type) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('An error occurred compiling the shaders: ' + gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    _createProgram(vsSource, fsSource) {
        const gl = this.gl;
        const vertexShader = this._compileShader(vsSource, gl.VERTEX_SHADER);
        const fragmentShader = this._compileShader(fsSource, gl.FRAGMENT_SHADER);

        const shaderProgram = gl.createProgram();
        gl.attachShader(shaderProgram, vertexShader);
        gl.attachShader(shaderProgram, fragmentShader);
        gl.linkProgram(shaderProgram);

        if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
            console.error('Unable to initialize the shader program: ' + gl.getProgramInfoLog(shaderProgram));
            return null;
        }
        return shaderProgram;
    }

    _setupWebGLResources() {
        const gl = this.gl;
        this.program = this._createProgram(vertexShaderSource, fragmentShaderSource);

        this.uniformLocations = {
            projection: gl.getUniformLocation(this.program, 'u_projection'),
            texture: gl.getUniformLocation(this.program, 'u_texture'),
        };

        const quadVertices = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
        const texCoords = new Float32Array([0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 1.0, 1.0]); // Fixed Y-axis inversion mapping

        this.quadBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

        this.texCoordBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);

        this.particleBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
        
        // Stride: pos(2) + size(1) + alpha(1) + tex(4) + color(4) + shape(1) = 13 floats
        const strideBytes = 13 * Float32Array.BYTES_PER_ELEMENT;
        gl.bufferData(gl.ARRAY_BUFFER, this.poolSize * strideBytes, gl.DYNAMIC_DRAW);

        this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
        const instanceStride = 13 * 4;

        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 2, gl.FLOAT, false, instanceStride, 0);
        gl.vertexAttribDivisor(2, 1);

        gl.enableVertexAttribArray(3);
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, instanceStride, 8);
        gl.vertexAttribDivisor(3, 1);

        gl.enableVertexAttribArray(4);
        gl.vertexAttribPointer(4, 1, gl.FLOAT, false, instanceStride, 12);
        gl.vertexAttribDivisor(4, 1);

        gl.enableVertexAttribArray(5);
        gl.vertexAttribPointer(5, 4, gl.FLOAT, false, instanceStride, 16);
        gl.vertexAttribDivisor(5, 1);
        
        gl.enableVertexAttribArray(6);
        gl.vertexAttribPointer(6, 4, gl.FLOAT, false, instanceStride, 32);
        gl.vertexAttribDivisor(6, 1);

        gl.enableVertexAttribArray(7);
        gl.vertexAttribPointer(7, 1, gl.FLOAT, false, instanceStride, 48);
        gl.vertexAttribDivisor(7, 1);

        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }

    syncTextures() {
        this.atlas = new TextureAtlas(this.gl, 4096);
        this.textures = {};

        const textureKeys = [
            'dust_particle', 'sand_particle', 'mud_particle', 'ice_particle', 
            'slime_particles', 'snail_die', 'radish_leaves', 'bee_bullet_pieces', 
            'plant_bullet_pieces', 'trunk_bullet_pieces', 'ghost_particles',
            'bolt_kick', 'impact_yellow', 'lightning_burst_violet', 'sparkle_burst_blue',
            'spark_burst_yellow', 'skull_burst_white', 'smoke_burst_brown', 'spell_death_red'
        ];
        
        for (const key of textureKeys) {
            if (this.assets[key]) {
                this.atlas.pack(key, this.assets[key]);
                this.textures[key] = {
                    width: this.assets[key].width,
                    height: this.assets[key].height,
                    isAtlas: true,
                    atlasRegion: this.atlas.regions[key]
                };
            }
        }
        this.atlas.finalize();
    }

    create({ x, y, type, direction = 'right', particleSpeed = null, leafIndex = 0 }) {
        const config = PARTICLE_CONFIGS[type];
        if (!config) return;

        const effect = cosmeticEffects[type];
        if (effect) {
            // Refresh a single shield rim so its outline stays crisp during movement.
            if (type === 'bubble_shield_base') {
                const rim = this.activeParticles.find(p => p.effect === effect);
                if (rim) {
                    rim.x = x;
                    rim.y = y;
                    rim.life = rim.maxLife;
                    return;
                }
            }
            const p = this.inactivePool.pop();
            if (!p) return;
            Object.assign(p, { x, y, effect, life: config.life, maxLife: config.life,
                phase: Math.random() * Math.PI * 2, dir: direction === 'right' ? 1 : -1 });
            this.activeParticles.push(p);
            return;
        }

        for (let i = 0; i < config.count; i++) {
            if (this.inactivePool.length === 0) break;

            const p = this.inactivePool.pop();
            p.effect = null;

            let angle;
            const currentBaseSpeed = particleSpeed || config.baseSpeed;
            let speed = currentBaseSpeed * (0.8 + Math.random() * 0.4);

            if (type === 'ice') {
                const baseAngle = direction === 'right' ? -(3 * Math.PI / 4) : -(Math.PI / 4);
                angle = baseAngle + (Math.random() - 0.5) * (Math.PI / 5);
            }
            else if (type === 'ghost_particles') {
                angle = (direction === 'right' ? Math.PI : 0) + (Math.random() - 0.5) * (Math.PI / 4);
                speed *= 0.5;
            }
            else if (type === 'wing_flap' || type === 'bolt_trail') {
                angle = (Math.PI / 2) + (Math.random() - 0.5) * (Math.PI / 3);
            }
            else if (type.includes('death') || type === 'radish_leaf' || type === 'bee_bullet_pieces' || type === 'plant_bullet_pieces' || type === 'trunk_bullet_pieces') angle = Math.random() * Math.PI * 2;
            else if (type.includes('dash')) angle = (direction === 'right' ? Math.PI : 0) + (Math.random() - 0.5) * (Math.PI / 2);
            else if (type === 'double_jump') angle = (Math.PI / 2) + (Math.random() - 0.5) * (Math.PI * 0.8);
            else if (type === 'mud_splash') angle = -(Math.PI / 2) + (Math.random() - 0.5) * (Math.PI * 0.8);
            else if (type === 'jump_trail') { angle = (Math.random() * Math.PI * 2); speed *= (Math.random() * 0.5); }
            else if (type === 'fan_push') {
                let baseAngle = 0;
                switch (direction) {
                    case 'up': baseAngle = -Math.PI / 2; break;
                    case 'left': baseAngle = Math.PI; break;
                    case 'down': baseAngle = Math.PI / 2; break;
                    case 'right': default: baseAngle = 0; break;
                }
                angle = baseAngle + (Math.random() - 0.5) * (Math.PI / 6);
            } else if (type === 'snail_flee') {
                angle = -Math.PI / 2 + (Math.random() - 0.5) * (Math.PI / 4);
            } else angle = - (Math.PI / 2) + (Math.random() - 0.5) * (Math.PI / 4);

            p.x = x; 
            p.y = y;
            
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
            p.life = config.life + Math.random() * (config.lifeVariance ?? 0.3);
            p.maxLife = p.life;
            
            p.size = config.size || (type === 'slime_puddle' ? 16 : 10 + Math.random() * 6);
            
            p.alpha = 1.0;
            p.spriteKey = config.spriteKey;
            p.gravity = config.gravity;
            p.shape = config.shape || 0.0;
            p.fadeOut = config.fadeOut !== undefined ? config.fadeOut : true;
            p.animation = config.animation ? { ...config.animation, frameTimer: 0, currentFrame: 0 } : null;

            if (type === 'radish_leaf' || type === 'bee_bullet_pieces' || type === 'plant_bullet_pieces' || type === 'trunk_bullet_pieces') {
                p.leafIndex = leafIndex;
            } else if (config.spriteKey === 'radish_leaves' || config.spriteKey === 'bee_bullet_pieces' || config.spriteKey === 'plant_bullet_pieces' || config.spriteKey === 'trunk_bullet_pieces') {
                p.leafIndex = Math.random() > 0.5 ? 0 : 1;
            }

            p.color = config.color ? [...config.color] : [1.0, 1.0, 1.0, 1.0];

            this.activeParticles.push(p);
        }
    }

    update(dt) {
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const p = this.activeParticles[i];
            p.life -= dt;

            if (p.life <= 0) {
                const last = this.activeParticles.pop();
                if (i < this.activeParticles.length) {
                    this.activeParticles[i] = last;
                }
                this.inactivePool.push(p);
            } else if (!p.effect) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.gravity * dt;
                
                if (p.fadeOut) {
                    p.alpha = Math.min(1.0, p.life / 1.5);
                }

                if (p.animation) {
                    p.animation.frameTimer += dt;
                    if (p.animation.frameTimer >= p.animation.frameSpeed) {
                        p.animation.frameTimer = 0;
                        p.animation.currentFrame = p.spriteKey === 'bolt_kick'
                            ? Math.min(p.animation.currentFrame + 1, p.animation.frameCount - 1)
                            : (p.animation.currentFrame + 1) % p.animation.frameCount;
                    }
                }
            }
        }
    }

    render(camera) {
        const gl = this.gl;
        if (this.activeParticles.length === 0) return;

        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        gl.useProgram(this.program);
        gl.bindVertexArray(this.vao);

        gl.uniformMatrix4fv(this.uniformLocations.projection, false, camera.getProjectionMatrix());

        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(this.uniformLocations.texture, 0);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        const particlesByTexture = new Map();
        for (const p of this.activeParticles) {
            if (p.effect) continue;
            const textureInfo = this.textures[p.spriteKey];
            if (!textureInfo) continue;
            
            const texKey = textureInfo.isAtlas ? this.atlas.glTexture : textureInfo.glTexture;
            
            if (!particlesByTexture.has(texKey)) {
                particlesByTexture.set(texKey, { glTexture: texKey, instances: [] });
            }
            particlesByTexture.get(texKey).instances.push(p);
        }

        const stride = 13;

        for (const [_, batch] of particlesByTexture.entries()) {
            const particles = batch.instances;
            const count = particles.length;
            if (count === 0) continue;

            const instanceData = new Float32Array(count * stride);
            for (let i = 0; i < count; i++) {
                const p = particles[i];
                const offset = i * stride;
                instanceData[offset] = p.x;
                instanceData[offset + 1] = p.y;
                instanceData[offset + 2] = p.size;
                instanceData[offset + 3] = p.alpha;

                const tInfo = this.textures[p.spriteKey];
                const atlasX = tInfo.isAtlas ? tInfo.atlasRegion.x : 0;
                const atlasY = tInfo.isAtlas ? tInfo.atlasRegion.y : 0;
                const texW = tInfo.isAtlas ? this.atlas.size : tInfo.width;
                const texH = tInfo.isAtlas ? this.atlas.size : tInfo.height;

                if (p.animation) {
                    instanceData[offset + 4] = (atlasX + p.animation.currentFrame * (tInfo.width / p.animation.frameCount)) / texW;
                    instanceData[offset + 5] = atlasY / texH;
                    instanceData[offset + 6] = (tInfo.width / p.animation.frameCount) / texW;
                    instanceData[offset + 7] = tInfo.height / texH;
                } else if (p.spriteKey === 'radish_leaves' || p.spriteKey === 'bee_bullet_pieces' || p.spriteKey === 'plant_bullet_pieces' || p.spriteKey === 'trunk_bullet_pieces') {
                    instanceData[offset + 4] = (atlasX + (p.leafIndex === 0 ? 0 : tInfo.width / 2)) / texW;
                    instanceData[offset + 5] = atlasY / texH;
                    instanceData[offset + 6] = (tInfo.width / 2) / texW;
                    instanceData[offset + 7] = tInfo.height / texH;
                } else {
                    instanceData[offset + 4] = atlasX / texW;
                    instanceData[offset + 5] = atlasY / texH;
                    instanceData[offset + 6] = tInfo.width / texW;
                    instanceData[offset + 7] = tInfo.height / texH;
                }
                
                // Color Tint
                instanceData[offset + 8] = p.color[0];
                instanceData[offset + 9] = p.color[1];
                instanceData[offset + 10] = p.color[2];
                instanceData[offset + 11] = p.color[3];
                
                // Shape Toggle
                instanceData[offset + 12] = p.shape;
            }

            gl.bindTexture(gl.TEXTURE_2D, batch.glTexture);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceData);

            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
        }

        this._renderCosmetics();
        gl.bindVertexArray(null);
        gl.disable(gl.BLEND);
    }

    _renderCosmetics() {
        // Stream pixel art in bounded batches using the existing solid-square shader.
        const gl = this.gl;
        const data = this.pixelData;
        let count = 0;
        let originX, originY;
        const flush = () => {
            if (!count) return;
            gl.bindTexture(gl.TEXTURE_2D, this.atlas.glTexture);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * 13);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
            count = 0;
        };
        const dot = (x, y, size, color, alpha) => {
            if (size < 0.5 || alpha <= 0) return;
            const offset = count * 13;
            data[offset] = Math.round(originX + x);
            data[offset + 1] = Math.round(originY + y);
            data[offset + 2] = Math.round(size);
            data[offset + 3] = alpha;
            // Texture coordinates (4..7) are unused for solid squares.
            data[offset + 8] = (color >> 16) / 255;
            data[offset + 9] = ((color >> 8) & 255) / 255;
            data[offset + 10] = (color & 255) / 255;
            data[offset + 11] = 1;
            data[offset + 12] = 1;
            if (++count === this.poolSize) flush();
        };
        for (const p of this.activeParticles) {
            if (!p.effect) continue;
            originX = p.x;
            originY = p.y;
            p.effect(dot, 1 - p.life / p.maxLife, p.phase, p.dir);
        }
        flush();
    }

    reset() {
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const recycledParticle = this.activeParticles.pop();
            this.inactivePool.push(recycledParticle);
        }
    }
}