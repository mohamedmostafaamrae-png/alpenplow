// Main-menu soundtrack: loops the bundled alpine theme while the title screen is shown.
// Respects the game's mute / music / volume settings and pauses when the app is backgrounded.
const TRACK_URL = `${import.meta.env.BASE_URL}audio/alpenplow-alpine-main-theme.wav`;

class MenuMusic {
  private audio: HTMLAudioElement | null = null;
  private wanted = false;
  private gestureArmed = false;

  private ensure(): HTMLAudioElement {
    if (!this.audio) {
      const a = new Audio(TRACK_URL);
      a.loop = true;
      a.preload = 'auto';
      this.audio = a;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) a.pause();
        else this.tryPlay();
      });
    }
    return this.audio;
  }

  /** active = title screen visible and music not muted/disabled; volume01 = final 0..1 level. */
  public update(active: boolean, volume01: number): void {
    this.wanted = active && volume01 > 0;
    const a = this.ensure();
    a.volume = Math.max(0, Math.min(1, volume01));
    if (this.wanted) this.tryPlay();
    else a.pause();
  }

  private tryPlay(): void {
    if (!this.wanted || !this.audio || document.hidden) return;
    this.audio.play().catch(() => {
      // Autoplay blocked until the first user gesture.
      if (this.gestureArmed) return;
      this.gestureArmed = true;
      const resume = () => {
        this.gestureArmed = false;
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
        this.tryPlay();
      };
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
    });
  }
}

export const menuMusic = new MenuMusic();
