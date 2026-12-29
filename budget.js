// Only proposes the amounts before room creation. The draw remains independent.
const Budget = {
    maxPrize: 1_000_000_000,
    parse(text) {
        const value = text.trim();
        if (!/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/.test(value)) return NaN;
        return Number(value.replace(/[., ]/g, ''));
    },
    split(total, count, mode) {
        if (!Number.isInteger(count) || count < 2 || count > 12 ||
            !Number.isInteger(total) || total < count || total > count * this.maxPrize) return [];

        // Keep common amounts round, and use single đồng for uneven budgets.
        const unit = mode === 'equal' ? 1 : [50000, 20000, 10000, 5000, 1000, 500, 100, 10, 1]
            .find(step => total % step === 0 && total >= count * step * 8 &&
                count * this.maxPrize - total >= (count - 1) * step) || 1;
        const units = total / unit, cap = this.maxPrize / unit;
        const even = (sum, n) => Array.from({ length: n }, (_, i) => Math.floor(sum / n) + Number(i < sum % n));
        let values = even(units, count);
        if (mode === 'big') {
            const share = count === 2 ? .65 : count === 3 ? .5 : .4;
            const top = Math.min(cap, units - count + 1, Math.max(values[0] + 1, Math.round(units * share)));
            values = [top, ...even(units - top, count - 1)];
        } else if (mode === 'mix') {
            // Move whole units between pairs. Transfers never mint a đồng or exceed the cap.
            for (let i = 0; i < Math.floor(count / 2); i++) {
                const j = count - i - 1;
                const room = Math.min(cap - values[i], Math.floor(values[j] * .75));
                if (room > 0) {
                    const delta = 1 + Math.floor(Math.random() * room);
                    values[i] += delta;
                    values[j] -= delta;
                }
            }
        }
        return values.map(v => v * unit).sort((a, b) => b - a);
    },
    init() {
        const $ = id => document.getElementById(id);
        const presets = document.querySelector('#screen-host-create .prize-presets');
        if (!presets || $('budget-planner')) return;
        const panel = document.createElement('details');
        panel.id = 'budget-planner';
        panel.innerHTML = `
            <summary>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 9V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2M4 5l10-3a2 2 0 0 1 2 2v1"/>
                    <path d="M22 10h-6a3 3 0 0 0 0 6h6zM16 13h.5"/>
                </svg>
                Chia ngân sách lì xì
            </summary>
            <div class="budget-body">
                <div class="budget-fields">
                    <label for="budget-amount">Tổng tiền (₫)
                        <input id="budget-amount" class="input-field" type="text" inputmode="numeric" value="500.000"
                            autocomplete="off" maxlength="18" aria-describedby="budget-status">
                    </label>
                    <label for="budget-count">Số bao
                        <select id="budget-count" class="input-field">
                            ${Array.from({length: 11}, (_, i) => '<option>' + (i + 2) + '</option>').join('')}
                        </select>
                    </label>
                </div>
                <fieldset class="budget-modes">
                    <legend>Cách chia</legend>
                    <label><input type="radio" name="budget-mode" value="mix" checked><span>Bất ngờ</span></label>
                    <label><input type="radio" name="budget-mode" value="equal"><span>Chia đều</span></label>
                    <label><input type="radio" name="budget-mode" value="big"><span>1 giải lớn</span></label>
                </fieldset>
                <div aria-live="polite" aria-atomic="true">
                    <p id="budget-status"></p>
                    <ul id="budget-preview"></ul>
                </div>
                <p>Áp dụng sẽ thay danh sách giải, đặt 1 lượt mỗi người và loại từng bao đã mở. Bạn có thể sửa trước khi tạo phòng.</p>
                <div class="budget-actions">
                    <button type="button" class="btn btn-sm btn-outline" id="budget-reroll">Chia lại</button>
                    <button type="button" class="btn btn-sm btn-gold" id="budget-apply">Áp dụng</button>
                </div>
            </div>`;
        $('pn-ngan-sach').append(panel);

        const amount = $('budget-amount'), count = $('budget-count'), preview = $('budget-preview');
        const status = $('budget-status'), reroll = $('budget-reroll'), apply = $('budget-apply');
        const turns = $('host-max-turns'), remove = $('host-remove-prize');
        const note = document.createElement('p');
        note.id = 'budget-note';
        note.role = 'status';
        note.hidden = true;
        remove.closest('.toggle-row').after(note);
        count.value = '6';
        let values = [], appliedTotal = 0;

        const render = () => {
            const total = this.parse(amount.value), n = Number(count.value);
            const mode = panel.querySelector('input:checked').value;
            values = this.split(total, n, mode);
            preview.replaceChildren();
            apply.disabled = reroll.disabled = !values.length;
            reroll.textContent = mode === 'mix' ? 'Chia lại' : 'Chia bất ngờ';
            amount.setAttribute('aria-invalid', String(!values.length));
            if (!values.length) {
                status.textContent = 'Nhập số tiền nguyên từ ' + App.formatMoney(n) + ' đến ' +
                    App.formatMoney(n * this.maxPrize) + ' (tối đa 1 tỷ đồng mỗi bao).';
                return;
            }
            status.textContent = n + ' bao · ' + App.formatMoney(total);
            if (mode === 'big' && values[0] === values[1]) {
                status.textContent += ' · Ngân sách này không thể tách riêng một giải lớn.';
            }
            const groups = new Map();
            for (const v of values) groups.set(v, (groups.get(v) || 0) + 1);
            for (const [v, quantity] of groups) {
                const item = document.createElement('li');
                item.textContent = (quantity > 1 ? quantity + ' × ' : '') + App.formatMoney(v);
                preview.append(item);
            }
        };
        const review = () => {
            if (!appliedTotal) return;
            const prizes = App.readPrizes('prize-list');
            const sum = prizes.reduce((s, p) => s + Math.max(p.value, 0), 0);
            const changed = sum !== appliedTotal || !remove.checked || turns.value !== '1' ||
                prizes.some(p => p.value <= 0);
            note.hidden = !changed;
            if (changed) note.textContent = !remove.checked
                ? 'Bao đã mở có thể trúng lại. Tổng tiền phát có thể vượt ngân sách đã chia.'
                : 'Bạn đã sửa cấu hình. Kiểm tra lại số lượt và tổng tiền hiện tại ' + App.formatMoney(sum) + '.';
        };
        amount.addEventListener('input', render);
        amount.addEventListener('blur', () => {
            if (values.length) amount.value = this.parse(amount.value).toLocaleString('vi-VN');
        });
        panel.addEventListener('change', e => { if (e.target !== amount) render(); });
        reroll.addEventListener('click', () => {
            panel.querySelector('input[value="mix"]').checked = true;
            render();
        });
        apply.addEventListener('click', () => {
            const n = values.length;
            if (!n) return;
            App.defaultPrizes = values.map((value, i) => ({
                name: App.formatMoney(value), value,
                weight: (Math.floor(10000 / n) + Number(i < 10000 % n)) / 100
            }));
            appliedTotal = values.reduce((a, b) => a + b, 0);
            remove.checked = true;
            remove.dataset.tu = 'quy'; // chọn mức có sẵn thì tự bỏ tích này, khỏi dính sang cấu hình khác
            turns.value = '1';
            presets.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
            App.renderPrizeList(App.defaultPrizes);
            panel.open = false;
            panel.querySelector('summary').focus();
            App.showToast('Đã chia ' + App.formatMoney(appliedTotal) + ' thành ' + n + ' bao.', 'success');
        });
        for (const target of [$('prize-list'), remove, turns]) target.addEventListener('input', review);
        new MutationObserver(review).observe($('prize-list'), {childList: true});
        render();
    }
};
