/**
 * 教学系统 - 引导新手了解麻将
 */
export class Tutorial {
  constructor() {
    this.currentStep = 0;
    this.steps = this.createSteps();
    this.overlay = document.getElementById('tutorial-overlay');
    this.content = document.getElementById('tutorial-content');
    this.progress = document.getElementById('tutorial-progress');
    this.onNext = null;
    this.onSkip = null;

    this.setupButtons();
  }

  createSteps() {
    return [
      {
        title: '欢迎来到麻将！',
        content: `
          <p>麻将是一种经典的中国策略游戏，4人对战，使用144张牌。</p>
          <p>在这个教程中，你将学习：</p>
          <ul>
            <li>认识各种麻将牌</li>
            <li>基本游戏规则</li>
            <li>如何胡牌获胜</li>
          </ul>
          <div class="tip">准备好了吗？让我们开始吧！</div>
        `
      },
      {
        title: '认识麻将牌 - 数牌',
        content: `
          <p>麻将有三种<span class="highlight">数牌</span>，每种有1-9，各4张：</p>
          <div class="example-tiles" id="tutorial-number-tiles"></div>
          <ul>
            <li><span style="color:#cc0000">万子</span>（红色）：一万到九万</li>
            <li><span style="color:#228b22">条子</span>（绿色）：一条到九条</li>
            <li><span style="color:#1a5fb4">筒子</span>（蓝色）：一筒到九筒</li>
          </ul>
          <p>数牌可以组成<span class="highlight">顺子</span>（连续3张同花色）或<span class="highlight">刻子</span>（3张相同）。</p>
        `
      },
      {
        title: '认识麻将牌 - 字牌',
        content: `
          <p>还有两种<span class="highlight">字牌</span>：</p>
          <p><strong>风牌</strong>（各4张 = 16张）：</p>
          <div class="example-tiles" id="tutorial-wind-tiles"></div>
          <p><strong>箭牌</strong>（各4张 = 12张）：</p>
          <div class="example-tiles" id="tutorial-dragon-tiles"></div>
          <p>字牌只能组成<span class="highlight">刻子</span>（3张相同），不能组成顺子。</p>
          <div class="tip">中、发、白是最容易认的牌，记住它们！</div>
        `
      },
      {
        title: '基本规则',
        content: `
          <p>游戏开始时每人13张牌，庄家多1张（14张）。</p>
          <p>每回合你需要：</p>
          <ul>
            <li><strong>摸牌</strong>：从牌墙摸1张牌</li>
            <li><strong>出牌</strong>：选择1张不需要的牌打出</li>
          </ul>
          <p>当别人出牌时，你可以：</p>
          <ul>
            <li><strong>吃</strong>：用手中2张牌与打出的牌组成顺子（只有下家可以吃）</li>
            <li><strong>碰</strong>：手中有2张相同的牌，可以碰</li>
            <li><strong>杠</strong>：手中有3张相同的牌，可以杠</li>
            <li><strong>胡</strong>：牌型满足条件，直接获胜！</li>
          </ul>
          <div class="tip">吃碰杠后需要再打出一张牌。</div>
        `
      },
      {
        title: '胡牌条件',
        content: `
          <p>当你手中的牌满足以下条件之一，就可以<span class="highlight">胡牌</span>获胜：</p>
          <h3>基本胡牌</h3>
          <p>4组面子 + 1对将（对子）</p>
          <p>面子可以是：</p>
          <ul>
            <li><strong>顺子</strong>：同花色连续3张（如 一二三万）</li>
            <li><strong>刻子</strong>：3张相同（如 三个东）</li>
          </ul>
          <h3>特殊牌型</h3>
          <ul>
            <li><strong>七对</strong>：7个对子（不需要面子）</li>
            <li><strong>碰碰胡</strong>：全是刻子，没有顺子</li>
            <li><strong>清一色</strong>：全部是同一花色的数牌</li>
          </ul>
          <div class="tip">最简单的胡牌方式：收集顺子和对子！</div>
        `
      },
      {
        title: '游戏界面说明',
        content: `
          <p>游戏界面各部分：</p>
          <ul>
            <li><strong>下方</strong>：你的手牌（可以点击查看和出牌）</li>
            <li><strong>上方/左/右</strong>：AI对手的牌（背面）</li>
            <li><strong>中央</strong>：弃牌池（所有人打出的牌）</li>
            <li><strong>左上角</strong>：剩余牌数和当前回合</li>
          </ul>
          <p><strong>操作方式</strong>：</p>
          <ul>
            <li>点击一张牌选中，再点一次打出</li>
            <li>当可以吃/碰/杠/胡时，底部会出现操作按钮</li>
            <li>点击"过"跳过操作</li>
          </ul>
          <div class="tip">准备好了吗？开始你的第一局麻将吧！</div>
        `
      }
    ];
  }

  setupButtons() {
    document.getElementById('btn-tutorial-next').addEventListener('click', () => this.next());
    document.getElementById('btn-tutorial-skip').addEventListener('click', () => this.skip());
  }

  /**
   * 开始教学
   */
  start() {
    this.currentStep = 0;
    this.overlay.style.display = 'flex';
    this.renderStep();
    this.renderProgress();
  }

  /**
   * 渲染当前步骤
   */
  renderStep() {
    const step = this.steps[this.currentStep];
    this.content.innerHTML = `
      <h2>${step.title}</h2>
      ${step.content}
    `;

    // 渲染步骤中的示例牌
    this.renderStepTiles();

    // 更新按钮文字
    const nextBtn = document.getElementById('btn-tutorial-next');
    nextBtn.textContent = this.currentStep === this.steps.length - 1 ? '开始游戏' : '下一步';
  }

  /**
   * 渲染教学步骤中的示例牌
   */
  renderStepTiles() {
    // 数牌示例
    const numberContainer = document.getElementById('tutorial-number-tiles');
    if (numberContainer) {
      const suits = [
        { name: 'wan', label: '万', color: '#cc0000' },
        { name: 'tiao', label: '条', color: '#228b22' },
        { name: 'tong', label: '筒', color: '#1a5fb4' }
      ];

      for (const suit of suits) {
        for (let v = 1; v <= 9; v++) {
          const tile = document.createElement('div');
          tile.className = `tile small ${suit.name}`;
          tile.innerHTML = `<span class="tile-value">${v}</span><span class="tile-suit">${suit.label}</span>`;
          numberContainer.appendChild(tile);
        }
      }
    }

    // 风牌示例
    const windContainer = document.getElementById('tutorial-wind-tiles');
    if (windContainer) {
      const winds = ['东', '南', '西', '北'];
      for (const w of winds) {
        const tile = document.createElement('div');
        tile.className = 'tile small feng';
        tile.innerHTML = `<span class="tile-value">${w}</span>`;
        windContainer.appendChild(tile);
      }
    }

    // 箭牌示例
    const dragonContainer = document.getElementById('tutorial-dragon-tiles');
    if (dragonContainer) {
      const dragons = [
        { name: '中', cls: 'zhong' },
        { name: '发', cls: 'fa' },
        { name: '白', cls: 'bai' }
      ];
      for (const d of dragons) {
        const tile = document.createElement('div');
        tile.className = `tile small jian ${d.cls}`;
        tile.innerHTML = `<span class="tile-value">${d.name}</span>`;
        dragonContainer.appendChild(tile);
      }
    }
  }

  /**
   * 渲染进度指示器
   */
  renderProgress() {
    this.progress.innerHTML = '';
    for (let i = 0; i < this.steps.length; i++) {
      const dot = document.createElement('div');
      dot.className = 'progress-dot';
      if (i === this.currentStep) dot.classList.add('active');
      else if (i < this.currentStep) dot.classList.add('completed');
      this.progress.appendChild(dot);
    }
  }

  /**
   * 下一步
   */
  next() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this.renderStep();
      this.renderProgress();
    } else {
      // 教学完成
      this.complete();
    }
  }

  /**
   * 跳过教学
   */
  skip() {
    this.complete();
  }

  /**
   * 完成教学
   */
  complete() {
    this.overlay.style.display = 'none';
    if (this.onSkip) this.onSkip();
  }
}
