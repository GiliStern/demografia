/** Small square specks thrown out when an enemy dies. */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds lived and seconds to live. */
  age: number;
  life: number;
  size: number;
  color: string;
}

export interface BurstOptions {
  count: number;
  speed: number;
  size: number;
  life: number;
  colors: readonly string[];
}

export const PARTICLES = {
  /** The most specks alive at once; the oldest make room for new ones. */
  max: 600,
  /** Share of speed kept after one second. */
  drag: 0.05,
  death: {
    count: 6,
    speed: 4,
    size: 0.16,
    life: 0.45,
    colors: ["#f6edd3", "#e5484d", "#8f1f2b"],
  },
  bigDeath: {
    count: 40,
    speed: 9,
    size: 0.28,
    life: 0.9,
    colors: ["#ffeaa6", "#ffc83d", "#e5484d", "#f6edd3"],
  },
} as const;

export interface ParticleManager {
  burst(
    position: { x: number; y: number },
    options: BurstOptions,
    random?: () => number,
  ): void;
  tick(delta: number): void;
  getParticles(): readonly Particle[];
  clear(): void;
}

export function createParticleManager(
  max: number = PARTICLES.max,
): ParticleManager {
  let particles: Particle[] = [];

  return {
    burst(position, options, random = Math.random) {
      for (let i = 0; i < options.count; i++) {
        const angle = random() * Math.PI * 2;
        const speed = options.speed * (0.4 + random() * 0.6);
        particles.push({
          x: position.x,
          y: position.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: options.life * (0.6 + random() * 0.4),
          size: options.size,
          color:
            options.colors[Math.floor(random() * options.colors.length)] ??
            "#ffffff",
        });
      }
      if (particles.length > max) {
        particles = particles.slice(particles.length - max);
      }
    },

    tick(delta) {
      if (particles.length === 0) return;
      const keep = Math.pow(PARTICLES.drag, delta);
      for (const particle of particles) {
        particle.age += delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vx *= keep;
        particle.vy *= keep;
      }
      particles = particles.filter((particle) => particle.age < particle.life);
    },

    getParticles() {
      return particles;
    },

    clear() {
      particles = [];
    },
  };
}

let instance: ParticleManager | null = null;

export function getParticleManager(): ParticleManager {
  instance ??= createParticleManager();
  return instance;
}
