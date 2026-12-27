// 날짜 계산은 한국 시간대에서 가장 잘 틀리므로 시간대를 고정한다.
process.env.TZ = 'Asia/Seoul';

module.exports = {
  preset: 'react-native',
  // 기본값에 date-fns, 달력 등 ESM 으로 배포되는 패키지를 더한다.
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?react-native|@react-native(-community)?|date-fns)',
  ],
  setupFiles: ['./jest/setup.js'],
};
