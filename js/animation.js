/**
 * 动画模块 - 管理各种游戏动画效果
 */

/**
 * 创建飘落的彩纸效果（胡牌时）
 */
export function createConfetti(count = 50) {
  for (let i = 0; i < count; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = `${Math.random() * 100}vw`;
    confetti.style.animationDelay = `${Math.random() * 2}s`;
    confetti.style.animationDuration = `${2 + Math.random() * 2}s`;
    document.body.appendChild(confetti);

    // 动画结束后移除
    setTimeout(() => {
      if (confetti.parentNode) {
        confetti.parentNode.removeChild(confetti);
      }
    }, 4000);
  }
}

/**
 * 摸牌动画
 */
export function animateDraw(tileElement) {
  tileElement.classList.add('animate-draw');
  tileElement.addEventListener('animationend', () => {
    tileElement.classList.remove('animate-draw');
  }, { once: true });
}

/**
 * 出牌动画
 */
export function animateDiscard(tileElement) {
  tileElement.classList.add('animate-discard');
  tileElement.addEventListener('animationend', () => {
    tileElement.classList.remove('animate-discard');
  }, { once: true });
}

/**
 * 副露动画（碰/杠）
 */
export function animateMeld(meldElement) {
  meldElement.classList.add('animate-meld');
  meldElement.addEventListener('animationend', () => {
    meldElement.classList.remove('animate-meld');
  }, { once: true });
}

/**
 * 胡牌庆祝动画
 */
export function animateWin() {
  createConfetti(60);
}

/**
 * 延时执行
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
