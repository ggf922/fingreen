// 공통 관리자 스크립트
// 숫자 콤마 포맷
function fmt(n) {
  if (n === null || n === undefined || n === '') return '0';
  return Number(n).toLocaleString('ko-KR');
}

// axios 401 처리 -> 로그인 페이지로
if (window.axios) {
  axios.interceptors.response.use(
    (r) => r,
    (err) => {
      if (err.response && err.response.status === 401) {
        alert('세션이 만료되었습니다. 다시 로그인해주세요.');
        location.href = '/';
      }
      return Promise.reject(err);
    }
  );
}

// 삭제 확인 후 폼 submit
function confirmDelete(url, msg) {
  if (!confirm(msg || '정말 삭제하시겠습니까?')) return;
  axios.post(url).then(() => { alert('삭제되었습니다.'); location.reload(); })
    .catch((e) => alert('삭제 실패: ' + (e.response?.data?.error || e.message)));
}
