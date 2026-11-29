/**
 * 📄 [당잠사 글로벌마켓 리포트] Google Drive → GitHub Actions 24시간 클라우드 브릿지
 *
 * [1분 설정 방법]
 * 1. https://script.google.com 접속 → [새 프로젝트] 클릭
 * 2. 이 파일 내용을 전부 복사해 붙여넣기
 * 3. 왼쪽 [서비스 +] → "Drive API" 선택 → [추가] 클릭 (PDF 텍스트 자동 추출용)
 * 4. 오른쪽 상단 [배포] → [새 배포] → 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나 (내 구글 계정)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포] 클릭 후 생성된 웹 앱 URL 복사
 * 5. GitHub 저장소 Settings → Secrets and variables → Actions
 *    → New repository secret → Name: DANGJAMSA_BRIDGE_URL / Value: 복사한 URL 저장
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
      if (!/\.pdf$/i.test(name) && f.getMimeType() !== MimeType.GOOGLE_DOCS) continue;
      const m = name.match(/(\d{4}-\d{2}-\d{2})/);
      const key = m ? m[1] : Utilities.formatDate(f.getLastUpdated(), 'Asia/Seoul', 'yyyy-MM-dd');
      if (key >= latestKey) {
        latestKey = key;
        latest = f;
      }
    }

    if (!latest) {
      return jsonOut({ ok: false, error: '폴더에 리포트 파일이 없습니다.' });
    }

    let text = '';
    if (latest.getMimeType() === MimeType.GOOGLE_DOCS) {
      text = DocumentApp.openById(latest.getId()).getBody().getText();
    } else {
      // PDF를 임시 Google Docs로 변환해 텍스트 추출 후 즉시 휴지통 삭제
      const blob = latest.getBlob();
      const tempDoc = Drive.Files.create(
        { name: '__tmp_dangjamsa_ocr__', mimeType: MimeType.GOOGLE_DOCS },
        blob,
        { ocrLanguage: 'ko' }
      );
      try {
        text = DocumentApp.openById(tempDoc.id).getBody().getText();
      } finally {
        DriveApp.getFileById(tempDoc.id).setTrashed(true);
      }
    }

    return jsonOut({
      ok: true,
      date: latestKey,
      fileName: latest.getName(),
      fileId: latest.getId(),
      updatedAt: Utilities.formatDate(latest.getLastUpdated(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'),
      text: text
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
