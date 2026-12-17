'use strict';
/* Shared synthetic calculations. Inputs are nonnegative integer won and percent with up to two decimals. */
const DemoReview = (() => {
  const basePoints = rate => Math.round(rate * 100);
  const interest = (won, rate) => won === 0 ? 0 : won == null || rate == null ? null : Math.round(won * basePoints(rate) / 10000);
  const principal = (won, percent) => won == null || percent == null ? null : Math.ceil(won * basePoints(percent) / 10000);
  const averageQuarter = annual => annual == null ? null : Math.round(annual / 4);
  const quarter = (annual, index) => {
    if (annual == null) return null;
    const q = index % 4;
    return Math.round((q + 1) * annual / 4) - Math.round(q * annual / 4);
  };
  // Only two fixed synthetic choices travel between same-browser tabs. No user-entered amounts, network, or storage.
  function mountBudgetDrill() {
    const drill = document.getElementById('budgetDrill');
    const status = document.getElementById('drillStatus');
    const math = document.getElementById('drillMath');
    const confirm = document.getElementById('drillConfirm');
    const connection = document.getElementById('drillConnection');
    const buttons = [...drill.querySelectorAll('[data-budget-choice]')];
    const role = drill.dataset.role;
    const staff = role === 'staff';
    let selection = null, key = null, confirmed = false, channel = null;
    const format = value => value.toLocaleString('ko-KR') + '원';
    const budget = 200000000, cost = 15000000 + 8000000 + 1000000, originalTotal = budget + cost;
    function render() {
      if (confirm) confirm.disabled = !selection || confirmed || !channel;
      for (const button of buttons) button.setAttribute('aria-pressed', String(selection === button.dataset.budgetChoice));
      if (!selection) return;
      const total = selection === 'total';
      status.textContent = (confirmed ? '직원 재확인 완료 (가상 시연)' : '잠정 결과 · 직원 재확인 대기') + ' | ' + (total ? '총예산 2억 원' : '상환 원금 2억 원, 비용 별도');
      math.textContent = total
        ? '기존 총소요액 ' + format(originalTotal) + ' 대비 ' + format(cost) + ' 부족. 비용 가정을 유지하면 원금 ' + format(budget - cost) + '은 검토용 후보입니다. 새 상환 조건은 승인되지 않았습니다.'
        : '상환 원금 ' + format(budget) + ' + 가상 비용 ' + format(cost) + ' = 총소요액 ' + format(originalTotal) + '.';
    }
    function send(message) { if (channel) channel.postMessage(message); }
    function state() { send({type:'state', key, selection, confirmed}); }
    try {
      if (!/^https?:$/.test(location.protocol)) throw new Error('Same-origin HTTP required');
      channel = new BroadcastChannel('yudongpodong-demo-budget-200m-v1');
    } catch {
      connection.textContent = '두 화면 연결을 사용할 수 없습니다. 이 화면에서 가상 예시를 볼 수 있지만 직원 재확인 상태는 동기화되지 않습니다.';
    }
    if (channel) channel.onmessage = ({data}) => {
      if (!data || typeof data !== 'object') return;
      if (staff && data.type === 'hello') {
        if (selection) state();
        else send({type:'staff-ready'});
        return;
      }
      if (!staff && data.type === 'staff-ready' && selection && !confirmed) {
        send({type:'choose',key,selection});
        return;
      }
      if (!['principal','total'].includes(data.selection) || typeof data.key !== 'string' || !/^[a-z0-9-]{1,64}$/.test(data.key)) return;
      if (staff && data.type === 'choose') {
        if (key === data.key && selection === data.selection) { state(); return; }
        ({key,selection}=data);
        confirmed=false;
        render();
        state();
      } else if (!staff && data.type === 'state' && (key == null || data.key === key)) {
        ({key,selection}=data);
        confirmed = data.confirmed === true;
        render();
      }
    };
    for (const button of buttons) button.onclick = () => {
      selection = button.dataset.budgetChoice;
      key = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
      confirmed = false;
      render();
      send({type:'choose',key,selection});
    };
    if (confirm) confirm.onclick = () => {
      if (!selection || !channel) return;
      confirmed = true;
      render();
      state();
    };
    if (staff) send({type:'staff-ready'});
    else send({type:'hello'});
  }
  return {interest, principal, averageQuarter, quarter, mountBudgetDrill};
})();
