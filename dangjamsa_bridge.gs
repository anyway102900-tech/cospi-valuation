/**
 * 📄 [당잠사 글로벌마켓 리포트] Google Drive → GitHub Actions 24시간 클라우드 브릿지 (PDF Base64 전송)
 */
const FOLDER_ID = '1K7P9NCetdsQShXaq_gCaBy6Gtoco-nd_';

function doGet(e) {
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const files = folder.getFiles();
    let latest = null;
    let latestKey = '';

    while (files.hasNext()) {
      const f = files.next();
      const name = f.getName();
      const m = name.match(/(\d{4}[-_.]\d{2}[-_.]\d{2})/);
      const key = m ? m[1].replace(/[-_.]/g, '') : Utilities.formatDate(f.getLastUpdated(), 'Asia/Seoul', 'yyyyMMdd');
      if (key >= latestKey) {
        latestKey = key;
        latest = f;
      }
    }

    if (!latest) {
      return jsonOut({ ok: false, error: '폴더에 리포트 파일이 없습니다.' });
    }

    const name = latest.getName();
    const dateMatch = name.match(/(\d{4}[-_.]\d{2}[-_.]\d{2})/);
    const reportDate = dateMatch ? dateMatch[1].replace(/[_.]/g, '-') : Utilities.formatDate(latest.getLastUpdated(), 'Asia/Seoul', 'yyyy-MM-dd');

    let text = '';
    let b64 = '';
    if (latest.getMimeType() === MimeType.GOOGLE_DOCS) {
      text = DocumentApp.openById(latest.getId()).getBody().getText();
    } else {
      text = latest.getDescription() || '';
      b64 = Utilities.base64Encode(latest.getBlob().getBytes());
    }

    return jsonOut({
      ok: true,
      date: reportDate,
      fileName: name,
      fileId: latest.getId(),
      updatedAt: Utilities.formatDate(latest.getLastUpdated(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'),
      text: text,
      pdfBase64: b64
    });
  } catch (err) {
    return jsonOut({ ok: false, error: err.toString() });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
