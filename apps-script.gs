// Dán toàn bộ đoạn này vào Google Apps Script (Tiện ích mở rộng → Apps Script) của Google Sheet nhận kết quả.
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Kết quả') || ss.insertSheet('Kết quả');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Thời gian', 'Họ và tên', 'Khối', 'Phần', 'Điểm', 'Tổng số câu', 'Số câu đã làm', 'Câu sai', 'Bài viết']);
    sheet.setFrozenRows(1);
  }
  sheet.appendRow([new Date(), data.name, data.grade, data.part, data.score, data.total, data.done, data.wrong, data.writing || '']);
  return ContentService.createTextOutput('ok');
}
