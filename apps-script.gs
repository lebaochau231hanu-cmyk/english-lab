// Dán toàn bộ đoạn này vào Google Apps Script (Tiện ích mở rộng → Apps Script) của Google Sheet nhận kết quả,
// rồi Triển khai → Quản lý các bản triển khai → sửa (biểu tượng bút chì) → Phiên bản: Phiên bản mới → Triển khai.
var HEADERS = ['Thời gian', 'Họ và tên', 'Khối', 'Phần', 'Điểm', 'Tổng số câu', 'Số câu đã làm', 'Câu sai', 'Bài viết', 'Số lần thoát', 'Chi tiết thoát'];
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Kết quả') || ss.insertSheet('Kết quả');
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);   // luôn cập nhật hàng tiêu đề khi có cột mới
  sheet.setFrozenRows(1);
  sheet.appendRow([new Date(), data.name, data.grade, data.part, data.score, data.total, data.done, data.wrong,
    data.writing || '', data.exits === undefined ? '' : data.exits, data.exitLog || '']);
  return ContentService.createTextOutput('ok');
}
