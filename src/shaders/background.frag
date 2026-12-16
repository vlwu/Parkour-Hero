#version 300 es
precision highp float;

uniform sampler2D u_texture;
uniform sampler2D u_clouds;
uniform sampler2D u_horizons;
uniform vec2 u_resolution;
uniform vec2 u_camera_offset;
uniform vec2 u_cloud_offset;
uniform vec2 u_cloud_size;
uniform float u_camera_zoom;
uniform vec2 u_texture_size;
uniform vec2 u_horizon_size;
uniform float u_horizon_row;
uniform vec2 u_camera_position;

in vec2 v_position;
out vec4 outColor;

void main() {
    vec2 screen = v_position * 0.5 + 0.5;
    vec2 pixels = screen * u_resolution / u_camera_zoom;
    vec2 topDown = vec2(pixels.x, u_resolution.y / u_camera_zoom - pixels.y);
    vec3 sky = texture(u_texture, vec2(0.25)).rgb;
    if (u_horizon_size.x == 0.0) {
        outColor = texture(u_texture, (pixels + u_camera_offset) / u_texture_size);
        return;
    }

    float altitude = floor(screen.y * 20.0) / 20.0;
    vec3 haze = mix(sky, vec3(1.0, 0.93, 0.87), 0.48);
    vec3 zenith = sky * vec3(0.72, 0.79, 0.9);
    vec3 color = mix(haze, zenith, altitude);

    vec2 daylight = (screen - vec2(0.73 - u_horizon_row * 0.13, 0.73)) * u_resolution / u_resolution.y;
    float sunDistance = length(floor(daylight * 115.0) / 115.0);
    vec3 sunlight = mix(vec3(1.0, 0.91, 0.74), haze, u_horizon_row == 3.0 ? 0.46 : 0.08);
    if (sunDistance < 0.13) color = mix(color, sunlight, 0.11);
    if (sunDistance < 0.075) color = mix(color, sunlight, 0.84);

    if (u_cloud_size.x > 0.0) {
        vec2 cloudUV = (topDown * 1.12 + floor(u_cloud_offset) + vec2(13.0 + u_horizon_row * 163.0, 18.0 + u_horizon_row * 24.0)) / u_cloud_size;
        vec4 cloud = texture(u_clouds, cloudUV);
        vec3 cloudColor = mix(sky * 0.92, sunlight, cloud.r * 0.9);
        color = mix(color, cloudColor, cloud.a * 0.55);
    }

    // These layers move at different speeds while the horizon stays in view.
    float rowHeight = u_horizon_size.y / 4.0;
    float rise = clamp(u_camera_position.y * 0.00014, 0.0, 0.14);
    float farY = (1.0 - screen.y - 0.38 - rise) * 2.05;
    float nearY = (1.0 - screen.y - 0.52 - rise) * 2.55;
    float farU = (topDown.x * 0.62 + u_camera_position.x * 0.12) / u_horizon_size.x;
    float nearU = (topDown.x * 0.74 + u_camera_position.x * 0.26 + 100.0) / u_horizon_size.x;
    float farV = (u_horizon_row * rowHeight + clamp(floor(farY * rowHeight), 0.0, rowHeight - 1.0) + 0.5) / u_horizon_size.y;
    float nearV = (u_horizon_row * rowHeight + clamp(floor(nearY * rowHeight), 0.0, rowHeight - 1.0) + 0.5) / u_horizon_size.y;

    float farLand = texture(u_horizons, vec2(farU, farV)).r * step(0.0, farY);
    float nearLand = texture(u_horizons, vec2(nearU, nearV)).g * step(0.0, nearY);
    vec3 terrain = mix(sky * 0.56, zenith, 0.20);
    if (farLand > 0.0) color = mix(color, mix(terrain, haze, farLand * 0.75), 0.86);
    if (nearLand > 0.0) color = mix(terrain, haze, nearLand * 0.48);

    outColor = vec4(color, 1.0);
}
