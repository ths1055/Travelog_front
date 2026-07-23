// Google Maps 스크립트가 로드되기 전에는 window.google이 없을 수 있다.
declare global {
  interface Window {
    google?: typeof google;
  }
}

export {};
