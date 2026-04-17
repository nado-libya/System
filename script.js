let inventoryData = [];

window.onload = () => {
    setTimeout(() => {
        const screen = document.getElementById('welcome-screen');
        if(screen) {
            screen.style.opacity = '0';
            setTimeout(() => screen.style.display = 'none', 600);
        }
    }, 1500);
    loadSavedData();
};

function addToInventory() {
    const code = document.getElementById('itemCode').value.trim();
    const name = document.getElementById('itemName').value.trim();
    const price = parseFloat(document.getElementById('itemPrice').value) || 0;
    const sQty = parseInt(document.getElementById('sysQty').value) || 0;
    const pQty = parseInt(document.getElementById('phyQty').value) || 0;

    if (!code || !name) {
        alert("يرجى إدخال الكود والاسم ⚠️");
        return;
    }

    // التحقق من تكرار الكود
    const existingIndex = inventoryData.findIndex(item => item.code === code);
    if (existingIndex !== -1) {
        document.getElementById('alertSound').play();
        alert("تنبيه: هذا الكود مكرر وموجود مسبقاً في القائمة!");
        
        // الانتقال إلى السجل الموجود (تغيير لون الصف مؤقتاً)
        const rows = document.querySelectorAll('#inventoryBody tr');
        rows[existingIndex].style.backgroundColor = "#fff3cd";
        rows[existingIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    const variance = pQty - sQty;
    const financialLoss = variance < 0 ? Math.abs(variance * price) : 0;

    inventoryData.push({ code, name, price, sQty, pQty, variance, financialLoss });
    inventoryData.sort((a, b) => a.variance - b.variance);

    updateDisplay();
    saveData();

    if (document.getElementById('autoClear').checked) {
        ['itemCode', 'itemName', 'itemPrice', 'sysQty', 'phyQty'].forEach(id => document.getElementById(id).value = '');
        document.getElementById('itemCode').focus();
    }
}

function updateDisplay() {
    const body = document.getElementById('inventoryBody');
    const foot = document.getElementById('inventoryFoot');
    
    document.getElementById('displayTitle').innerText = document.getElementById('inventoryTitle').value || "تقرير جرد المخزون";
    const branch = (document.getElementById('branchSelect').value === 'custom') 
                 ? document.getElementById('customBranch').value 
                 : document.getElementById('branchSelect').value;
    document.getElementById('displayBranch').innerText = "الفرع: " + (branch || "غير محدد");
    document.getElementById('displayDate').innerText = "التاريخ: " + new Date().toLocaleDateString('ar-LY');

    body.innerHTML = inventoryData.map((item, index) => `
        <tr id="row-${index}">
            <td>${item.code}</td>
            <td style="text-align:right;">${item.name}</td>
            <td>${item.price.toFixed(2)}</td>
            <td>${item.sQty}</td>
            <td>${item.pQty}</td>
            <td class="${item.variance < 0 ? 'variance-neg' : 'variance-pos'}">
                ${item.variance > 0 ? '+' : ''}${item.variance}
            </td>
            <td class="${item.financialLoss > 0 ? 'variance-neg' : ''}">
                ${item.financialLoss.toFixed(2)} د.ل
            </td>
            <td class="no-print">
                <button onclick="removeItem(${index})" class="btn-delete">✕</button>
            </td>
        </tr>
    `).join('');

    const totalSys = inventoryData.reduce((sum, item) => sum + item.sQty, 0);
    const totalPhy = inventoryData.reduce((sum, item) => sum + item.pQty, 0);
    const totalLoss = inventoryData.reduce((sum, item) => sum + item.financialLoss, 0);
    const missingPieces = inventoryData.reduce((sum, item) => sum + (item.variance < 0 ? Math.abs(item.variance) : 0), 0);

    foot.innerHTML = `
        <tr>
            <td colspan="3">الإجمالي العام</td>
            <td>${totalSys}</td>
            <td>${totalPhy}</td>
            <td>${totalPhy - totalSys}</td>
            <td>${totalLoss.toFixed(2)} د.ل</td>
            <td class="no-print"></td>
        </tr>
    `;

    // تحديث بطاقات الملخص
    document.getElementById('summaryCards').innerHTML = `
        <div class="card"><span>عدد القطع الناقصة:</span> <strong>${missingPieces}</strong></div>
        <div class="card danger"><span>إجمالي العجز المالي:</span> <strong>${totalLoss.toFixed(2)} د.ل</strong></div>
    `;
}

function changeTemplate() {
    const selected = document.getElementById('templateSelect').value;
    const reportArea = document.getElementById('reportArea');
    reportArea.className = 'report-wrapper ' + selected;
}

function removeItem(index) {
    if(confirm("حذف السجل؟")) {
        inventoryData.splice(index, 1);
        updateDisplay();
        saveData();
    }
}

function saveData() {
    const session = {
        title: document.getElementById('inventoryTitle').value,
        branch: document.getElementById('branchSelect').value,
        custom: document.getElementById('customBranch').value,
        template: document.getElementById('templateSelect').value,
        items: inventoryData
    };
    localStorage.setItem('nado_v2_storage', JSON.stringify(session));
}

function loadSavedData() {
    const saved = localStorage.getItem('nado_v2_storage');
    if (saved) {
        const data = JSON.parse(saved);
        document.getElementById('inventoryTitle').value = data.title || "";
        document.getElementById('branchSelect').value = data.branch || "بنغازي";
        document.getElementById('customBranch').value = data.custom || "";
        document.getElementById('templateSelect').value = data.template || "tpl-formal";
        inventoryData = data.items || [];
        toggleCustomBranch();
        changeTemplate();
        updateDisplay();
    }
}

function toggleCustomBranch() {
    const isCustom = document.getElementById('branchSelect').value === 'custom';
    document.getElementById('customBranch').style.display = isCustom ? 'inline-block' : 'none';
}

function clearAllData() {
    if (confirm("سيتم حذف كل البيانات، هل أنت متأكد؟")) {
        localStorage.removeItem('nado_v2_storage');
        inventoryData = [];
        location.reload();
    }
}

function generatePDF() {
    const element = document.getElementById('reportArea');
    const opt = {
        margin: [10, 5, 10, 5],
        filename: 'NADO_Inventory_Report.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
}