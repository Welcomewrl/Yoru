type PanelEntry = {
  trigger: HTMLElement;
  panel: HTMLElement;
};

export class PanelManager {
  private entries: PanelEntry[] = [];
  private signal: AbortSignal;

  constructor(signal: AbortSignal) {
    this.signal = signal;
    this.initGlobalListeners();
  }

  register(trigger: HTMLElement, panel: HTMLElement) {
    this.entries.push({ trigger, panel });

    // 点击触发器时切换面板
    trigger.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        const isOpen = panel.classList.contains('open');
        // 关闭其他面板
        this.entries.forEach(({ panel: other }) => {
          if (other !== panel) other.classList.remove('open');
        });
        // 切换当前面板
        panel.classList.toggle('open', !isOpen);
      },
      { signal: this.signal }
    );

    // 点击面板内链接时自动关闭
    panel.querySelectorAll('a').forEach((link) => {
      link.addEventListener(
        'click',
        () => panel.classList.remove('open'),
        { signal: this.signal }
      );
    });
  }

  private initGlobalListeners() {
    // 外部点击关闭所有面板
    document.addEventListener(
      'click',
      (event) => {
        const path = event.composedPath();
        this.entries.forEach(({ trigger, panel }) => {
          if (panel.classList.contains('open') &&
              !path.includes(panel) &&
              !path.includes(trigger)) {
            panel.classList.remove('open');
          }
        });
      },
      { signal: this.signal }
    );

    // ESC 键关闭所有面板
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          this.entries.forEach(({ panel }) => panel.classList.remove('open'));
        }
      },
      { signal: this.signal }
    );
  }

  closeAll() {
    this.entries.forEach(({ panel }) => panel.classList.remove('open'));
  }
}