// Chạy ngay ở đầu trang: đặt màu nền khách đã chọn và các cờ hiệu ứng trước khi vẽ,
// để trang không loé đỏ rồi mới đổi màu, và trình duyệt khỏi tính kiểu lại cả trang khi app.js, cho.js chạy.
{
    const data = document.documentElement.dataset, saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
    const light = saved('lixi-nhe') === 'yes';
    data.theme = saved('lixi-theme') || 'classic';
    data.motion = light || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'full';
    data.performance = light ? 'lite' : 'full';
    data.canh = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 ? 'it' : 'du';
}
