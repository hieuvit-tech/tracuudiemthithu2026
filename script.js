document.addEventListener('DOMContentLoaded', () => {
    const sbdInput = document.getElementById('sbdInput');
    const phoneInput = document.getElementById('phoneInput');
    const searchBtn = document.getElementById('searchBtn');
    const resultContainer = document.getElementById('resultContainer');
    let studentData = [];

    const sheetUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSBgI1s6EH_HiZatrI8K9RPcoqMNFYxcASo0HsNtXvC4mUF0NlFpekrfQ8rXIoApbQA17CNCGKgWNMu/pub?output=csv';
    const logApiUrl = 'https://script.google.com/macros/s/AKfycbyXHUquYZEjgTK_9rPCEjyqhiLAoOGDg-YH88WOaOBIUsemOc2HRxbEWSg3hW3ygdH0/exec';

    // Hàm gửi log dữ liệu
    async function sendLog(student, phone) {
        const payload = {
            sbd: student['SBD'],
            name: student['HỌ VÀ TÊN'],
            phone: phone || "N/V"
        };
        try {
            await fetch(logApiUrl, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload)
            });
        } catch (e) { console.error("Lỗi gửi log:", e); }
    }

    function formatEmpty(value) {
        return (!value || value.trim() === "") ? "N/V" : value;
    }

    function parseScore(score) {
        if (!score) return 0;
        let s = String(score).replace(',', '.').trim();
        if (s.toUpperCase().includes('VẮNG') || s === '' || s.toUpperCase() === 'N/V') return 0;
        const num = parseFloat(s);
        return isNaN(num) ? 0 : num;
    }

    async function loadStudentData() {
        try {
            const response = await fetch(sheetUrl);
            const text = await response.text();
            studentData = parseCSV(text);
        } catch (e) { resultContainer.innerHTML = '<p style="color:red;">Lỗi tải dữ liệu.</p>'; }
    }

    function parseCSV(text) {
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].replace(/^\uFEFF/, '').split(',').map(h => h.trim().toUpperCase());
        return lines.slice(1).map(line => {
            const values = line.split(',');
            const obj = {};
            headers.forEach((h, i) => { obj[h] = values[i] ? values[i].trim() : ''; });
            return obj;
        });
    }

    searchBtn.addEventListener('click', async () => {
        const sbd = sbdInput.value.trim();
        const phone = phoneInput.value.trim();
        if (!sbd || !phone) return alert('Vui lòng nhập đầy đủ SBD và Số điện thoại');

        await loadStudentData();
        const student = studentData.find(std => String(std['SBD']).trim() === sbd);
        
        if (!student) {
            resultContainer.innerHTML = `<p style="color:red; text-align:center;">Không tìm thấy SBD: ${sbd}</p>`;
        } else {
            sendLog(student, phone);
            displayStudent(student);
        }
    });

    function displayStudent(data) {
        const total = (parseScore(data['TOÁN']) + parseScore(data['TIẾNG ANH']) + parseScore(data['NGỮ VĂN'])).toFixed(2);
        
        // Logic ẩn cột Ghi chú nếu không có dữ liệu
        const ghiChuRaw = data['GHI CHÚ LỖI'] || "";
        const hasGhiChu = ghiChuRaw.trim() !== "" && ghiChuRaw.toUpperCase() !== "N/V";

        resultContainer.innerHTML = `
        <div class="student-info">
            <h2>Thông tin tra cứu</h2>
            <table class="info-table">
                <tr><th>SỐ BÁO DANH:</th><td>${formatEmpty(data['SBD'])}</td></tr>
                <tr><th>HỌ VÀ TÊN:</th><td>${formatEmpty(data['HỌ VÀ TÊN'])}</td></tr>
                <tr><th>ĐIỂM THI:</th><td>${formatEmpty(data['ĐIỂM THI'])}</td></tr>
                ${hasGhiChu ? `<tr><th>GHI CHÚ:</th><td>${ghiChuRaw}</td></tr>` : ''}
            </table>
        </div>
        <div class="total-score-wrapper" style="text-align:center; margin:30px 0;">
            <div style="color: #0f62fe; font-weight: 800; font-size: 22px;">TỔNG ĐIỂM</div>
            <div style="border: 2px solid #0f62fe; border-radius: 50px; display: inline-block; padding: 10px 50px; margin-top:10px;">
                <span style="font-size: 40px; font-weight: bold; color: #0f62fe;">${total}</span>
            </div>
        </div>
        <div class="score-info">
            <table class="score-table">
                <thead><tr><th>TOÁN</th><th>TIẾNG ANH</th><th>NGỮ VĂN</th></tr></thead>
                <tbody><tr>
                    <td>${formatEmpty(data['TOÁN'])}</td>
                    <td>${formatEmpty(data['TIẾNG ANH'])}</td>
                    <td>${formatEmpty(data['NGỮ VĂN'])}</td>
                </tr></tbody>
            </table>
        </div>`;
    }
});